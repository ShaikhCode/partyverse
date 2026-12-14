import test from "node:test";
import assert from "node:assert/strict";
import { applyAction, makeRoom } from "../lib/engine.mjs";
import { drawWord, revealsWord } from "../lib/imposter.mjs";
import { wordPool } from "../lib/words.mjs";

const first = () => 0;
const now = 1000000;
function move(s, action, data = {}, uid = "p0", rng = first, time = now) {
  return applyAction(
    s.room,
    s.secret,
    uid,
    action,
    { seq: s.room.phaseSeq, ...data },
    time,
    rng,
  );
}
function lobby(n, options = {}, game = "imposter") {
  let s = makeRoom("ABC234", "p0", "Player 0", game, now);
  for (let i = 1; i < n; i++)
    s = move(s, "join", { name: "Player " + i }, "p" + i);
  return move(s, "options", options);
}
const imposters = (s) =>
  s.room.order.filter((id) => s.secret.roles[id] === "Imposter");
const active = (s) => s.room.order.filter((id) => s.room.players[id].alive);
function accuse(s, suspect) {
  assert.equal(s.room.phase, "discussion");
  s = move(s, "advance");
  for (const uid of active(s))
    s = move(
      s,
      "vote",
      uid === suspect ? { pass: true } : { target: suspect },
      uid,
    );
  return s;
}

test("Clue guard catches split words without confusing unrelated substrings", () => {
  assert.equal(revealsWord("rain", "A long train ride"), false);
  assert.equal(revealsWord("Ice cream", "Mint I.C.E.-cream?"), true);
  assert.equal(revealsWord("Dosa", "I like dōsá!"), true);
  assert.equal(revealsWord("दाल", "दिल"), false);
  assert.equal(revealsWord("Doughnut", "Donut", "Synonyms"), true);
  assert.equal(revealsWord("Doughnut", "Donut", "Exact"), false);
});

test("Free discussion guards only a sender's own word without exposing the answer by rejection", () => {
  const s = move(lobby(4, { freeClues: true }), "start");
  const [outsider] = imposters(s);
  const insider = active(s).find((id) => id !== outsider);
  const text = "The word is " + s.secret.word;
  assert.throws(() => move(s, "chat", { text }, insider), /secret word/);
  assert.doesNotThrow(() => move(s, "chat", { text }, outsider));
});

test("Private reveal starts the right clock only after all active players are ready", () => {
  for (const freeClues of [true, false]) {
    let s = lobby(5, { freeClues, reveal: 10, clue: 25, discussion: 70 });
    s = move(s, "seat", { watch: true }, "p4");
    s = move(s, "start", { reveal: true });
    assert.equal(s.room.phase, "reveal");
    assert.equal(s.room.deadline, now + 10000);
    assert.equal(s.room.turn, null);
    assert.throws(() => move(s, "ack", {}, "p4"), /spectating/);
    s = move(s, "ack");
    assert.throws(() => move(s, "ack"), /closed/);
    assert.throws(
      () => move(s, "ack", {}, "p1", first, s.room.deadline),
      /expired/,
    );
    for (const id of ["p1", "p2", "p3"])
      s = move(s, "ack", {}, id, first, now + 5000);
    assert.equal(s.room.phase, freeClues ? "discussion" : "clue");
    assert.equal(s.room.deadline, now + 5000 + (freeClues ? 70000 : 25000));
    assert.equal(s.room.turn, freeClues ? null : s.room.clueOrder[0]);
    assert.deepEqual(s.room.voted, []);
  }
});

test("Imposter auto balance and manual limits consider active players, including after seat changes", () => {
  for (let n = 3; n <= 12; n++) {
    for (let count = 0; count <= 3; count++) {
      const s = lobby(n, { imposters: count });
      if (count * 3 > n) {
        assert.throws(() => move(s, "start"), /fewer imposters/);
        continue;
      }
      const next = move(s, "start");
      const expected = count || (n < 7 ? 1 : n < 11 ? 2 : 3);
      assert.equal(next.room.imposterCount, expected);
      assert.equal(imposters(next).length, expected);
    }
  }
  const seated = move(lobby(7), "seat", { watch: true }, "p6");
  const s = move(seated, "start");
  assert.equal(imposters(s).length, 1);
  assert.equal(s.privateViews.p6.role, null);
  assert.equal(s.privateViews.p6.word, null);
  assert.equal(s.privateViews.p6.category, null);
  assert.ok(!s.room.clueOrder.includes("p6"));
  assert.throws(() => lobby(12, { imposters: 4 }), /Invalid imposters/);
});

test("Role shuffle cannot change public order or state for Imposter, Near Miss or Spyfall", () => {
  for (const game of ["imposter", "near", "spyfall"]) {
    const s = lobby(5, { randomFirst: true }, game);
    const baseline = move(s, "start");
    for (let i = 0; i < 4; i++) {
      let calls = 0;
      const differentRoles = move(s, "start", {}, "p0", (size) =>
        calls++ < 4 ? Math.min(i + 1, size - 1) : 0,
      );
      assert.notDeepEqual(baseline.secret.roles, differentRoles.secret.roles);
      assert.deepEqual(baseline.room, differentRoles.room);
    }
    assert.deepEqual(baseline.room.order, s.room.order);
    assert.notDeepEqual(baseline.room.clueOrder, s.room.order);
    const fixed = move(lobby(5, { randomFirst: false }, game), "start");
    assert.deepEqual(fixed.room.clueOrder, fixed.room.order);
    const sequence = [];
    let state = baseline;
    while (["clue", "question"].includes(state.room.phase)) {
      sequence.push(state.room.turn);
      state = move(state, "skip");
    }
    assert.deepEqual(sequence, [
      ...baseline.room.clueOrder,
      ...baseline.room.clueOrder,
    ]);
  }
});

test("Rematch discourages consecutive outsider roles without making reassignment impossible", () => {
  const s = move(move(lobby(5), "start"), "cancel");
  assert.notDeepEqual(imposters(move(s, "rematch")), imposters(s));
  let calls = 0;
  const repeated = move(s, "rematch", {}, "p0", (size) =>
    calls++ < 4 ? 0 : size - 1,
  );
  assert.deepEqual(imposters(repeated), imposters(s));
});

test("Classic and category hint modes isolate private custom words, categories and pack", () => {
  for (const hintMode of [false, true]) {
    const category = "Road trip";
    const items = ["Luggage tag", "Train pass", "Lake house"];
    const s = move(
      move(lobby(7, { hintMode }), "pack", { items, category }),
      "start",
    );
    for (const id of s.room.order) {
      const view = s.privateViews[id];
      const hidden = imposters(s).includes(id);
      assert.equal(view.word, hidden ? null : s.secret.word);
      assert.equal(view.category, hidden && !hintMode ? null : category);
      assert.deepEqual(view.teammates, []);
    }
    for (const value of [...items, category])
      assert.ok(!JSON.stringify(s.room).includes(value));
  }
  for (const items of [
    ["...", "a", "b"],
    ["Chai", "Ch-ai", "Dosa"],
    ["a", "b"],
  ])
    assert.throws(
      () => move(lobby(4), "pack", { items }),
      /duplicate|three words/,
    );
  assert.throws(
    () => move(lobby(4), "pack", { items: ["a", "b", "c"], category: "A" }),
    /category different/,
  );
});

test("Word rotation covers the complete deck, avoids repeats on exhaustion and honors difficulty", () => {
  const deck = wordPool("Mixed", "Normal");
  let history = [];
  let previous = null;
  for (let i = 0; i < deck.length + 1; i++) {
    const draw = drawWord({}, [], history, previous, (n) => n - 1);
    assert.notEqual(draw.word, previous);
    if (i < deck.length) assert.ok(!history.includes(draw.word));
    previous = draw.word;
    history = draw.history;
  }
  for (const difficulty of ["Easy", "Normal", "Hard", "Mixed"]) {
    const s = move(lobby(4, { category: "Food", difficulty }), "start");
    assert.equal(s.secret.category, "Food");
    assert.ok(wordPool("Food", difficulty).includes(s.secret.word));
  }
});

test("Free discussion goes directly to a secret ballot. Three imposters must each be caught", () => {
  let s = move(
    lobby(9, { imposters: 3, freeClues: true, points: 2, guess: 18 }),
    "start",
  );
  assert.equal(s.room.turn, null);
  assert.throws(() => move(s, "clue", { text: "oops" }), /clue turn/);
  const team = imposters(s);
  for (const [i, suspect] of team.entries()) {
    s = accuse(s, suspect);
    assert.equal(s.room.phase, "guess");
    assert.equal(s.room.turn, suspect);
    assert.equal(s.room.duration, 18);
    const insider = active(s).find((x) => !team.includes(x));
    assert.throws(
      () => move(s, "guess", { text: s.secret.word }, insider),
      /cannot guess/,
    );
    assert.throws(
      () =>
        move(
          s,
          "guess",
          { text: s.secret.word },
          suspect,
          first,
          s.room.deadline,
        ),
      /expired/,
    );
    const wrong = "unrelated guess";
    s =
      i === 1
        ? move(s, "advance", {}, insider, first, s.room.deadline)
        : move(s, "guess", { text: wrong }, suspect);
    assert.equal(s.room.players[suspect].alive, false);
    assert.equal(s.room.remainingImposters, 2 - i);
    assert.ok(!JSON.stringify(s.room).includes(wrong));
    if (i < 2) {
      assert.equal(s.room.result, null);
      assert.equal(s.room.ballots, null);
      assert.throws(
        () => move(s, "chat", { text: "hello" }, suspect),
        /spectating/,
      );
      assert.throws(
        () => move(move(s, "advance"), "vote", { pass: true }, suspect),
        /spectating/,
      );
    }
  }
  assert.equal(s.room.result.team, "insiders");
  assert.equal(s.room.result.winners.length, 6);
  for (const id of s.room.order)
    assert.equal(s.room.players[id].score, team.includes(id) ? 0 : 2);
  const rematch = move(s, "rematch");
  assert.equal(active(rematch).length, 9);
  assert.equal(rematch.room.remainingImposters, 3);
  assert.equal(rematch.room.result, null);
});

test("One successful guess, innocent accusation or unresolved vote wins for the whole imposter team", () => {
  let s = move(lobby(8, { freeClues: true }), "start");
  const [a, b] = imposters(s);
  s = move(accuse(s, a), "skip");
  const innocent = active(s).find((id) => id !== b);
  const stolen = move(accuse(s, b), "guess", { text: s.secret.word }, b);
  const missed = accuse(s, innocent);
  const abstained = move(move(s, "advance"), "skip");
  for (const state of [stolen, missed, abstained]) {
    assert.equal(state.room.result.team, "outsider");
    assert.deepEqual(state.room.result.winners, [a, b]);
  }
});

test("Guess matching honors configured strictness, curated spellings and non-Latin vowels", () => {
  for (const [matching, word, text, team] of [
    ["Exact", "Ice cream", "ICE CREAM", "outsider"],
    ["Exact", "Ice cream", "Ice-cream", "insiders"],
    ["Normalized", "Ice cream", "Ice-cream", "outsider"],
    ["Normalized", "Donut", "Doughnut", "insiders"],
    ["Synonyms", "Donut", "Doughnut", "outsider"],
    ["Synonyms", "दाल", "दिल", "insiders"],
  ]) {
    let s = lobby(4, { freeClues: true, matching });
    s = move(s, "pack", { items: [word, "berries", "toast"] });
    s = move(s, "start");
    const [id] = imposters(s);
    assert.equal(s.secret.word, word);
    s = move(accuse(s, id), "guess", { text }, id);
    assert.equal(s.room.result.team, team);
  }
});

test("Majority requires more than half even when others pass. A second tie settles the round", () => {
  let s = move(
    lobby(4, { ballot: "Majority", tie: "Revote", freeClues: true }),
    "start",
  );
  const [suspect] = imposters(s);
  s = move(s, "advance");
  const [a, b, c] = active(s).filter((id) => id !== suspect);
  let partial = s;
  for (const id of [a, b, c, suspect])
    partial = move(
      partial,
      "vote",
      [a, b].includes(id) ? { target: suspect } : { pass: true },
      id,
    );
  assert.equal(partial.room.result.team, "outsider");
  for (let i = 0; i < 2; i++) {
    for (const id of [a, b, c, suspect])
      s = move(s, "vote", { target: [a, b].includes(id) ? suspect : a }, id);
    if (i === 0) {
      assert.deepEqual(s.room.runoff, [a, suspect].sort());
      assert.deepEqual(s.secret.votes, {});
      assert.throws(() => move(s, "vote", { target: b }, c), /finalist/);
    }
  }
  assert.equal(s.room.result.team, "outsider");
});
