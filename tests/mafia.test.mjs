import assert from "node:assert/strict";
import test from "node:test";
import { applyAction, makeRoom } from "../lib/engine.mjs";
import { MAX_DAYS, mafiaCount, mafiaLimit } from "../lib/mafia.mjs";
import { transact } from "../lib/transaction.mjs";

const seed = () => 0;
function act(
  state,
  action,
  data = {},
  who = state.room.host,
  at = state.room.updatedAt + 1,
) {
  return applyAction(
    state.room,
    state.secret,
    who,
    action,
    { seq: state.room.phaseSeq, ...data },
    at,
    seed,
  );
}
function lobby(size, options = {}) {
  let state = makeRoom("ABC234", "p0", "Player 0", "mafia", 1_000_000);
  for (let i = 1; i < size; i++)
    state = act(state, "join", { name: "Player " + i }, "p" + i);
  return act(state, "options", options);
}
const begin = (size, options = {}) => act(lobby(size, options), "start");
const skip = (state) => act(state, "skip");
const expire = (state) =>
  act(state, "advance", {}, state.room.host, state.room.deadline);
const hasRole = (state, role) =>
  state.room.order.filter(
    (id) => state.secret.roles[id] === role && state.room.players[id].alive,
  );
const one = (state, role) => hasRole(state, role)[0];
const night = (state, who, target) => act(state, "night", { target }, who);
function evict(state, id) {
  assert.equal(state.room.phase, "vote");
  for (const who of state.room.order) {
    if (state.room.players[who].alive)
      state = act(
        state,
        "vote",
        id === who ? { pass: true } : { target: id },
        who,
      );
  }
  return state;
}

test("5–12 players, every valid faction size and all four special-role combinations can reach either victory", () => {
  for (let n = 5; n <= 12; n++) {
    for (let mafia = 0; mafia <= 3; mafia++) {
      if (mafia > mafiaLimit(n)) {
        assert.throws(() => begin(n, { mafia }), /at most/);
        continue;
      }
      for (const bodyguard of [false, true])
        for (const tracker of [false, true]) {
          const opening = begin(n, { mafia, bodyguard, tracker });
          let s = opening;
          const count = mafiaCount(n, mafia);
          assert.equal(hasRole(s, "Mafia").length, count);
          assert.equal(hasRole(s, "Doctor").length, 1);
          assert.equal(hasRole(s, "Detective").length, 1);
          assert.equal(hasRole(s, "Bodyguard").length, Number(bodyguard));
          assert.equal(hasRole(s, "Tracker").length, Number(tracker));
          assert.equal(
            hasRole(s, "Citizen").length,
            n - count - 2 - Number(bodyguard) - Number(tracker),
          );
          assert.ok(count * 2 < n - 1);
          for (let day = 1; day <= count; day++) {
            assert.equal(s.room.cycle, day);
            s = evict(skip(skip(s)), one(s, "Mafia"));
          }
          assert.equal(s.room.result.team, "town");
          assert.equal(s.room.result.winners.length, n - count);
          assert.equal(s.room.result.stats.votedOut, count);
          assert.deepEqual(s.room.result.roles, s.secret.roles);
          // Replay the same deal with the opposite strategy. Town abstains,
          // and each night all Mafia agree on the same living player.
          s = opening;
          for (let lost = 0; lost < n - 2 * count; lost++) {
            const victim = s.room.order.find(
              (id) =>
                s.room.players[id].alive && s.secret.roles[id] !== "Mafia",
            );
            for (const id of hasRole(s, "Mafia")) s = night(s, id, victim);
            if (s.room.phase === "night") s = expire(s);
            if (s.room.phase === "discussion") s = skip(skip(s));
          }
          assert.equal(s.room.result.team, "mafia");
          assert.equal(s.room.result.winners.length, count);
          assert.equal(s.room.result.stats.nightDeaths, n - 2 * count);
        }
    }
  }
});

test("spectators do not inflate faction counts or receive a role, action or point", () => {
  const seats = act(lobby(8), "seat", { watch: true }, "p7");
  let s = act(seats, "start");
  assert.equal(hasRole(s, "Mafia").length, 1);
  assert.equal(s.privateViews.p7.role, null);
  assert.throws(() => night(s, "p7", "p1"), /spectating/);
  s = evict(skip(skip(s)), one(s, "Mafia"));
  assert.equal(s.room.players.p7.score, 0);
  assert.ok(!Object.hasOwn(s.room.result.roles, "p7"));
});

test("only living teammates can see locked plans, including after a reconnect or timer extension", () => {
  let s = begin(11);
  const [a, b, c] = hasRole(s, "Mafia");
  const citizen = one(s, "Citizen");
  const before = s.room;
  s = night(s, a, citizen);
  assert.deepEqual({ ...s.room, updatedAt: before.updatedAt }, before);
  assert.throws(() => night(s, a, one(s, "Doctor")), /locked/);
  assert.throws(() => night(s, b, c), /teammates/);
  s = act(s, "resume", {}, b);
  s = act(s, "more");
  for (const id of s.room.order) {
    const view = s.privateViews[id];
    assert.deepEqual(
      view.plans,
      [b, c].includes(id) ? [{ from: a, to: citizen }] : [],
    );
    assert.equal(view.nightActed, id === a);
    assert.equal(view.nightSeq, s.room.phaseSeq);
  }
  s = evict(skip(skip(s)), a);
  assert.equal(s.room.phase, "night");
  assert.throws(() => night(s, a, b), /spectating/);
  s = night(s, b, one(s, "Doctor"));
  assert.deepEqual(s.privateViews[a].plans, []);
  assert.deepEqual(s.privateViews[a].teammates, []);
  assert.equal(s.privateViews[c].plans.length, 1);
});

test("split attacks fail, the third vote breaks the tie, no attack details before results", () => {
  const s = begin(11);
  const [a, b, c] = hasRole(s, "Mafia");
  const [x, y] = hasRole(s, "Citizen");
  const split = night(night(s, b, y), a, x);
  const tied = expire(split);
  assert.equal(tied.room.players[x].alive, true);
  assert.equal(tied.room.players[y].alive, true);
  assert.match(tied.room.notice, /Everyone survived/);
  assert.equal(tied.room.report, undefined);
  const majority = expire(night(split, c, x));
  assert.equal(majority.room.players[x].alive, false);
  assert.equal(majority.room.players[y].alive, true);
  assert.ok(majority.room.notice.includes(s.room.players[x].name));
  assert.deepEqual(majority.privateViews[c].plans, []);
});

test("night choices resolve simultaneously in either submission order, including protection chains", () => {
  const initial = begin(7, { bodyguard: true, tracker: true });
  const [mob, doc, guard, detective, tracker, victim] = [
    "Mafia",
    "Doctor",
    "Bodyguard",
    "Detective",
    "Tracker",
    "Citizen",
  ].map((role) => one(initial, role));
  for (const [protect, intercept, death] of [
    [victim, victim, null],
    [guard, victim, null],
    [doc, victim, guard],
    [doc, tracker, victim],
  ]) {
    const moves = [
      [mob, victim],
      [doc, protect],
      [guard, intercept],
      [detective, mob],
      [tracker, detective],
    ];
    const execute = (moves) =>
      moves.reduce((s, [id, x]) => night(s, id, x), initial);
    const s = execute(moves);
    assert.deepEqual(execute(moves.toReversed()), s);
    assert.equal(s.room.phase, "discussion");
    const lost = s.room.order.filter((id) => !s.room.players[id].alive);
    assert.deepEqual(lost, death ? [death] : []);
    assert.equal(s.secret.report.stats.saves, death === victim ? 0 : 1);
    assert.equal(s.privateViews[detective].intel[0].mafia, true);
    assert.deepEqual(s.privateViews[tracker].intel, [
      { cycle: 1, name: s.room.players[detective].name, active: true },
    ]);
    for (const id of s.room.order.filter(
      (id) => ![tracker, detective].includes(id),
    ))
      assert.deepEqual(s.privateViews[id].intel, []);
    assert.equal(s.room.timeline, undefined);
    assert.equal(s.room.stats, undefined);
    assert.doesNotMatch(s.room.notice, /Doctor|Bodyguard|save/);
  }
});

test("a killed investigator gets no new intel, and the Tracker sees action rather than role", () => {
  const s = begin(7, { tracker: true, bodyguard: true });
  const tracker = one(s, "Tracker"),
    detective = one(s, "Detective"),
    mafia = one(s, "Mafia");
  for (const actor of [detective, tracker]) {
    const result = skip(night(night(s, actor, mafia), mafia, actor));
    assert.equal(result.room.players[actor].alive, false);
    assert.deepEqual(result.privateViews[actor].intel, []);
    assert.equal(result.secret.intel[actor], undefined);
  }
  const result = skip(night(s, tracker, mafia));
  assert.equal(result.privateViews[tracker].intel[0].active, false);
  assert.equal(result.privateViews[tracker].intel[0].mafia, undefined);
});

test("validate self-targeting, inactive targets, deadlines and paused actions", () => {
  const s = begin(7, { bodyguard: true, tracker: true, night: 50 });
  for (const role of [
    "Mafia",
    "Bodyguard",
    "Tracker",
    "Detective",
    "Citizen",
  ]) {
    const id = one(s, role);
    assert.throws(
      () => night(s, id, id),
      /teammates|someone else|another player|sleeps/,
    );
  }
  const doc = one(s, "Doctor");
  assert.doesNotThrow(() => night(s, doc, doc));
  assert.throws(() => night(s, doc, "outsider"), /active player/);
  assert.throws(() => night(act(s, "pause"), doc, doc), /paused/);
  assert.equal(s.room.duration, 50);
  assert.throws(
    () => act(s, "night", { target: doc }, doc, s.room.deadline),
    /expired/,
  );
  const dead = one(s, "Citizen");
  const next = skip(skip(skip(night(s, one(s, "Mafia"), dead))));
  assert.throws(() => night(next, doc, dead), /active player/);
});

test("trial grants a single public defence, then an open ballot and one last statement before victory", () => {
  let s = begin(5, { trial: true, defence: 55, lastWords: 25 });
  const suspect = one(s, "Mafia"),
    citizen = one(s, "Citizen");
  const accusation = { target: suspect, text: "A suspicious alibi" };
  assert.throws(() => act(s, "nominate", accusation, citizen), /closed/);
  s = skip(s);
  assert.throws(
    () => act(s, "nominate", accusation, suspect),
    /another player/,
  );
  assert.throws(
    () => act(s, "nominate", accusation, citizen, s.room.deadline),
    /expired/,
  );
  s = act(s, "nominate", accusation, citizen);
  assert.throws(() => act(s, "nominate", accusation, citizen), /already/);
  s = skip(s);
  assert.equal(s.room.phase, "defence");
  assert.equal(s.room.turn, suspect);
  assert.equal(s.room.duration, 55);
  assert.throws(() => act(s, "speech", { pass: true }, citizen), /turn/);
  assert.throws(() => act(s, "speech", { text: " " }, suspect), /characters/);
  s = act(s, "speech", { text: "I was at home." }, suspect);
  const voting = s;
  s = evict(voting, suspect);
  assert.equal(s.room.phase, "lastWords");
  assert.equal(s.room.turn, suspect);
  assert.equal(s.room.duration, 25);
  assert.equal(s.room.players[suspect].alive, false);
  assert.equal(s.room.result, null);
  assert.throws(() => act(s, "chat", { text: "no" }, suspect), /spectating/);
  assert.throws(() => act(s, "speech", { pass: true }, citizen), /turn/);
  s = act(s, "speech", { text: "Well played!" }, suspect);
  assert.equal(s.room.result.team, "town");
  assert.equal(s.room.result.stats.votes, 4);
  assert.equal(s.room.result.stats.abstentions, 1);
  assert.match(
    s.room.result.timeline.join(" "),
    /alibi.*home.*Vote.*voted out.*Well played/,
  );
  assert.throws(() => act(s, "speech", { pass: true }, suspect), /turn/);
  const next = expire(evict(voting, citizen));
  assert.equal(next.room.phase, "night");
  assert.equal(next.room.nominee, null);
  assert.equal(next.room.turn, null);
  assert.throws(
    () => act(skip(next), "nominate", accusation, citizen),
    /spectating/,
  );
});

test("defence timeout, abstentions and no nomination all progress without a deadlock", () => {
  let s = skip(begin(5, { trial: true }));
  s = act(s, "nominate", { target: "p1" });
  s = expire(skip(s));
  assert.equal(s.room.phase, "vote");
  for (const id of s.room.order) s = act(s, "vote", { pass: true }, id);
  assert.equal(s.room.phase, "night");
  assert.equal(s.secret.report.stats.abstentions, 5);
  s = skip(skip(s));
  assert.equal(s.room.phase, "vote");
  const after = evict(s, one(s, "Mafia"));
  assert.equal(
    act(after, "speech", { pass: true }, after.room.turn).room.result.team,
    "town",
  );
  assert.equal(skip(after).room.result.team, "town");
});

test("a single runoff records only aggregate votes, and majority ignores a plurality below threshold", () => {
  let s = skip(skip(begin(5, { tie: "Revote", ballot: "Majority" })));
  for (const [uid, target] of [
    ["p0", "p1"],
    ["p1", "p0"],
    ["p2", "p0"],
    ["p3", "p1"],
    ["p4", null],
  ])
    s = act(s, "vote", target ? { target } : { pass: true }, uid);
  assert.deepEqual(s.room.runoff, ["p0", "p1"]);
  assert.throws(() => act(s, "vote", { target: "p3" }, "p1"), /finalist/);
  s = act(s, "vote", { target: "p1" }, "p0");
  s = expire(s);
  assert.equal(s.room.players.p1.alive, true);
  assert.equal(s.room.phase, "night");
  assert.equal(s.room.ballots, null);
  assert.equal(s.secret.report.stats.votes, 5);
  assert.equal(s.secret.report.stats.abstentions, 1);
  assert.match(s.secret.report.timeline.join(" "), /Vote.*Runoff/);
  assert.doesNotMatch(s.secret.report.timeline.join(" "), /→/);
});

test("parity after a trial and after a night both end the game, rematch clears private history", () => {
  let s = begin(5, { trial: true });
  const mob = one(s, "Mafia");
  s = skip(night(s, mob, one(s, "Doctor")));
  s = skip(evict(skip(s), one(s, "Citizen")));
  const dawn = skip(night(s, mob, one(s, "Citizen")));
  const day = skip(evict(skip(skip(s)), one(s, "Citizen")));
  for (const result of [day, dawn]) {
    assert.equal(result.room.result.team, "mafia");
    assert.deepEqual(result.room.result.winners, [mob]);
    assert.equal(result.room.result.stats.nights, 2);
    const again = act(result, "rematch");
    assert.equal(again.room.players[mob].score, 1);
    assert.notEqual(one(again, "Mafia"), mob);
    assert.deepEqual(again.secret.report.timeline, []);
    assert.deepEqual(again.secret.intel, {});
    assert.deepEqual(again.secret.night, {});
    assert.equal(again.room.result, null);
  }
});

test("bounded stalemate produces a full recap and no winners despite a truncated room feed", () => {
  let s = begin(5, { manual: true });
  for (let i = 0; i < MAX_DAYS; i++) s = skip(skip(skip(s)));
  assert.equal(s.room.result.team, "draw");
  assert.equal(s.room.result.stats.nights, MAX_DAYS);
  assert.deepEqual(s.room.result.winners, []);
  assert.ok(s.room.result.timeline.length > s.room.feed.length);
  assert.match(s.room.result.timeline[0], /^Night 1 /);
  assert.ok(s.room.order.every((id) => s.room.players[id].score === 0));
});

test("same-room Citizens privately check in without becoming active Tracker targets", () => {
  let s = act(
    act(lobby(6, { tracker: true }), "mode", { mode: "party" }),
    "start",
  );
  const [a, b] = hasRole(s, "Citizen");
  const mafia = one(s, "Mafia"),
    tracker = one(s, "Tracker");
  const before = s.room;
  assert.throws(() => night(s, a, mafia), /sleeps/);
  assert.throws(() => act(s, "night", { pass: true }, mafia), /active player/);
  s = act(s, "night", { pass: true }, a);
  assert.deepEqual({ ...s.room, updatedAt: before.updatedAt }, before);
  assert.equal(s.privateViews[a].nightActed, true);
  assert.throws(() => act(s, "night", { pass: true }, a), /locked/);
  for (const role of ["Mafia", "Doctor", "Detective", "Tracker"])
    s = night(s, one(s, role), a);
  assert.equal(s.room.phase, "night");
  s = act(s, "night", { pass: true }, b);
  assert.equal(s.room.phase, "discussion");
  assert.equal(s.privateViews[tracker].intel[0].active, false);
});

test("shared device hands every survivor a private morning report before starting the discussion clock", () => {
  const seats = lobby(7, { tracker: true, discussion: 70 });
  seats.room.local = true;
  seats.room.mode = "party";
  let s = act(seats, "start");
  const mafia = one(s, "Mafia"),
    doctor = one(s, "Doctor"),
    detective = one(s, "Detective"),
    tracker = one(s, "Tracker");
  const citizen = one(s, "Citizen");
  for (const [id, target] of [
    [mafia, citizen],
    [doctor, doctor],
    [detective, mafia],
    [tracker, doctor],
  ]) {
    s = night(s, id, target);
  }
  assert.equal(s.room.phase, "night");
  s = skip(s);
  assert.equal(s.room.phase, "reveal");
  assert.equal(s.room.deadline, 0);
  assert.match(s.room.notice, /eliminated overnight/);
  assert.equal(s.privateViews[detective].intel[0].mafia, true);
  assert.equal(s.privateViews[tracker].intel[0].active, true);
  assert.throws(() => act(s, "ack", {}, citizen), /spectating/);
  for (const id of s.room.order.filter((id) => id !== citizen)) {
    assert.equal(s.room.phase, "reveal");
    s = act(s, "ack", {}, id);
  }
  assert.equal(s.room.phase, "discussion");
  assert.equal(s.secret.opening, null);
  assert.equal(s.room.deadline, s.room.updatedAt + 70000);
  assert.deepEqual(s.room.voted, []);
  assert.ok(!JSON.stringify(s.room).includes("intel"));
  s = evict(skip(s), detective);
  s = skip(night(s, mafia, tracker));
  assert.equal(s.room.phase, "reveal");
  assert.equal(s.privateViews[detective].intel.length, 0);
  assert.equal(s.privateViews[tracker].intel.length, 0);
  assert.equal(skip(s).room.phase, "discussion");
});

test("adapter never signals an unresolved action to the room or a non-teammate", async () => {
  // Track every write (including writes of identical values) as it could wake
  // a listener and give away the timing of another player's private choice.
  const docs = new Map();
  const writes = [];
  const ref = (path) => ({
    path,
    collection: (name) => ref(path + "/" + name),
    doc: (name) => ref(path + "/" + name),
  });
  const tx = {
    get({ path }) {
      const value = docs.get(path);
      return {
        exists: docs.has(path),
        data: () => structuredClone(value),
      };
    },
    set({ path }, value) {
      assert.deepEqual(value, JSON.parse(JSON.stringify(value)));
      docs.set(path, structuredClone(value));
      writes.push(path);
    },
    update(key, changes) {
      this.set(key, { ...docs.get(key.path), ...changes });
    },
  };
  const db = { collection: ref, runTransaction: (callback) => callback(tx) };
  const room = "rooms/ABC234";
  const view = (id) => room + "/private/" + id;
  const call = async (who, action, data = {}, requestId = "") => {
    writes.length = 0;
    const result = await transact(
      db,
      "ABC234",
      who,
      action,
      { seq: docs.get(room)?.phaseSeq ?? 0, ...data },
      requestId,
    );
    assert.deepEqual(result, { code: "ABC234" });
  };
  await call("p0", "create", { name: "Player 0", game: "mafia" });
  for (let i = 1; i < 8; i++)
    await call("p" + i, "join", { name: "Player " + i });
  await call("p0", "start", { reveal: true });
  assert.equal(docs.get(room).phase, "reveal");
  assert.equal(docs.get(room).roles, undefined);
  const players = docs.get(room).order;
  for (const who of players) await call(who, "ack");
  assert.equal(docs.get(room).phase, "night");
  const ids = (role) =>
    players.filter((id) => docs.get(view(id)).role === role);
  const [a, b] = ids("Mafia"),
    [victim] = ids("Citizen"),
    [doctor] = ids("Doctor");
  const key = crypto.randomUUID();
  await call(a, "night", { target: victim }, key);
  assert.deepEqual(
    writes.sort(),
    ["rateLimits/" + a, room + "/internal/state", view(a), view(b)].sort(),
  );
  assert.deepEqual(docs.get(view(b)).plans, [{ from: a, to: victim }]);
  await call(a, "night", { target: victim }, key);
  assert.equal(writes.length, 0);
  await call(doctor, "night", { target: victim });
  assert.deepEqual(
    writes.sort(),
    ["rateLimits/" + doctor, room + "/internal/state", view(doctor)].sort(),
  );
  await call(b, "night", { target: victim });
  const [detective] = ids("Detective");
  await call(detective, "night", { target: a });
  assert.equal(docs.get(room).phase, "discussion");
  assert.equal(docs.get(room).players[victim].alive, true);
  assert.equal(docs.get(room).intel, undefined);
  assert.equal(docs.get(view(detective)).intel[0].mafia, true);
  assert.ok(players.every((id) => docs.get(view(id)).plans.length === 0));
});
