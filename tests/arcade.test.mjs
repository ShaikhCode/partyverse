import test from "node:test";
import assert from "node:assert/strict";
import { arcade, evaluate } from "../lib/arcade.mjs";
import { makeRoom, applyAction } from "../lib/engine.mjs";
import { GAMES } from "../lib/catalog.mjs";
const base = 1000000;
function play(state, uid, action, data = {}, now = base + 1) {
  return applyAction(
    state.room,
    state.secret,
    uid,
    action,
    { seq: state.room.phaseSeq, ...data },
    now,
    () => 0,
  );
}
function setup(game, n = 3) {
  let s = makeRoom("ABC234", "a", "A", game, base);
  for (let i = 1; i < n; i++)
    s = play(s, String.fromCharCode(97 + i), "join", { name: "name" + i });
  return s;
}
const host = (s, action, data) => play(s, "a", action, data);
const expire = (s) => play(s, "b", "advance", {}, s.room.deadline);
test("exact catalog and scalar game identifiers", () => {
  assert.equal(Object.keys(GAMES).length, 21);
  assert.throws(() => setup(["bid"]));
  assert.throws(() => setup("__proto__"));
});
for (const id of Object.keys(arcade)) {
  test(id + " resolves, locks submissions, times out and resets", () => {
    let s = host(setup(id), "start");
    if (id === "memory") {
      s = expire(s);
      assert.ok(!JSON.stringify(s.room).includes(s.secret.solution));
    }
    const answers = {
      pairs: ["cat", "cat", "dog"],
      crowd: ["20", "30", "40"],
      wrong: ["a", "b", "c"],
      bluff: ["aa", "bb", "cc"],
      either: ["Speak only in song", "Speak only in song", "Dance everywhere"],
      caption: ["one", "two", "three"],
      category: ["red", "blue", "green"],
      likely: ["b", "a", "a"],
      minority: ["Sunrise", "Sunset", "Sunset"],
      bid: ["1", "2", "2"],
      consensus: ["Blue", "blue", "red"],
    };
    const submit = (s, i) =>
      play(s, s.room.order[i], "submit", {
        text: answers[id]?.[i] ?? s.secret.solution,
      });
    const first = submit(s, 0);
    assert.throws(() => submit(first, 0));
    assert.throws(() => play(s, "b", "submit", { text: "1" }, s.room.deadline));
    assert.equal(expire(s).room.phase, "finished");
    s = submit(submit(first, 1), 2);
    if (["wrong", "bluff", "caption", "category"].includes(id)) {
      assert.equal(s.room.phase, "judge");
      assert.throws(() =>
        host(s, "submit", { text: String(s.privateViews.a.ownEntry) }),
      );
      for (const uid of s.room.order) {
        const choice = s.secret.entries.indexOf(uid === "a" ? "b" : "a");
        s = play(s, uid, "submit", { text: String(choice) });
      }
    }
    assert.equal(s.room.phase, "finished");
    if (id === "likely") assert.deepEqual(s.room.result.responses, []);
    assert.equal(s.room.players.a.score, 1);
    assert.equal(host(s, "reset").room.phase, "lobby");
  });
}
test("tie and collision policies", () => {
  assert.deepEqual(evaluate("category", { a: "Cat", b: "cat", c: "Dog" }), [
    "c",
  ]);
  assert.deepEqual(evaluate("minority", { a: "x", b: "y" }), []);
  assert.deepEqual(evaluate("consensus", { a: "x", b: "z" }), []);
  assert.deepEqual(evaluate("bid", { a: "1", b: "1", c: "2" }), ["c"]);
  assert.deepEqual(evaluate("closest", { a: "11", b: "9" }, "10"), ["a", "b"]);
});
test("host takeover, stale commands, block and rejoin", () => {
  let s = setup("bid");
  assert.throws(() => play(s, "b", "claim"));
  s = play(s, "b", "claim", {}, base + 150001);
  assert.equal(s.room.host, "b");
  assert.throws(() => host(s, "start"));
  assert.throws(() => play(s, "b", "kick", { target: "a", seq: -1 }));
  s = play(s, "b", "kick", { target: "a", block: true });
  assert.throws(() => host(s, "join", { name: "A" }));
});
test("private custom packs, session and cup scores cross game changes", () => {
  let s = host(setup("scramble"), "cup");
  assert.throws(() => host(s, "pack", { items: ["no", "no"] }));
  assert.throws(() => play(s, "b", "pack", { items: ["valid"] }));
  s = host(s, "pack", { items: ["rainbow"] });
  assert.ok(!JSON.stringify(s.room).includes("rainbow"));
  for (const game of ["scramble", "math", "trivia"]) {
    if (game !== s.room.game) s = host(s, "game", { game });
    s = host(s, "start");
    s = host(s, "submit", { text: s.secret.solution });
    s = expire(s);
    s = host(s, "reset");
  }
  assert.equal(s.room.cup.left, 0);
  assert.equal(s.room.players.a.score, 3);
  assert.equal(s.room.cup.scores.a, 3);
});
test("unresolved night leaves public state unchanged except timestamp", () => {
  const s = host(setup("mafia", 5), "start");
  const id = s.room.order.find((x) => s.secret.roles[x] === "Doctor");
  const n = play(s, id, "night", { target: id }, base + 3000);
  assert.deepEqual({ ...n.room, updatedAt: s.room.updatedAt }, s.room);
});
test("aborted game awards nothing", () => {
  let s = host(setup("bid"), "start");
  assert.throws(() => play(s, "c", "cancel"));
  s = host(s, "cancel");
  assert.equal(s.room.result.cancelled, true);
  assert.equal(s.room.players.a.score, 0);
});
test("12-player recovery preserves seats and never converts a resume into a join", () => {
  const state = host(setup("mafia", 12), "start");
  const resumed = play(state, "b", "resume");
  assert.deepEqual(resumed.privateViews.b, state.privateViews.b);
  assert.equal(resumed.room.order.length, 12);
  assert.throws(() => play(state, "z", "resume"), /not in/);
  assert.throws(
    () => play(state, "b", "resume", {}, state.room.expiresAt),
    /expired/,
  );
});
test("pair scoring normalizes case, excludes triples and rewards separate pairs", () => {
  assert.deepEqual(
    evaluate("pairs", {
      a: "Dog",
      b: "dog",
      c: "x",
      d: "X",
      e: "X",
      f: "cat",
      g: "CAT",
    }),
    ["a", "b", "f", "g"],
  );
});
test("crowd limits, exact ties and abstentions", () => {
  let state = host(setup("crowd"), "start");
  for (const text of ["101", "-1", "1.2", " 001", "1e2"])
    assert.throws(() => host(state, "submit", { text }));
  state = host(state, "submit", { text: "0" });
  assert.deepEqual(expire(state).room.result.winners, []);
  assert.deepEqual(evaluate("crowd", { a: "1", b: "3", c: "5" }), ["a", "b"]);
});
test("all challenge games handle a full table and return JSON-safe results", () => {
  for (const id of Object.keys(arcade)) {
    let state = host(setup(id, 12), "start");
    if (id === "memory") state = expire(state);
    const ids = state.room.order;
    for (const [i, uid] of ids.entries()) {
      const text =
        id === "likely"
          ? ids[(i + 1) % 12]
          : (state.room.task.options[0] ?? state.secret.solution ?? String(i));
      state = play(state, uid, "submit", { text });
    }
    if (state.room.phase === "judge") state = expire(state);
    assert.equal(state.room.phase, "finished", id);
    assert.deepEqual(JSON.parse(JSON.stringify(state.room)), state.room);
  }
});
