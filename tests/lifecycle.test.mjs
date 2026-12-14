import test from "node:test";
import assert from "node:assert/strict";
import { applyAction, makeRoom } from "../lib/engine.mjs";
import { options, timers, timing } from "../lib/party-rules.mjs";

const now = 1700000000000;
function move(s, action, data = {}, uid = "a", time = now) {
  return applyAction(
    s.room,
    s.secret,
    uid,
    action,
    { seq: s.room.phaseSeq, ...data },
    time,
    () => 0,
  );
}
function lobby(game = "imposter") {
  let s = makeRoom("ABCD23", "a", "Ada", game, now);
  for (const uid of ["b", "c", "d", "e"])
    s = move(s, "join", { name: uid }, uid);
  return s;
}
test("every phase accepts custom seconds and rejects unsafe timers", () => {
  const fail = (m) => {
    throw Error(m);
  };
  for (const phase of Object.keys(timers)) {
    for (const seconds of [5, 77, 600]) {
      const prefs = options({ [phase]: seconds }, 5, 3, fail);
      assert.equal(timing({ options: prefs }, phase, 32), seconds);
      prefs.manual = true;
      assert.equal(
        timing({ options: prefs }, phase, 32),
        phase === "study" ? seconds : 0,
      );
    }
    for (const bad of [-1, 0, 4, 5.5, 601, "60", true, [], Infinity])
      assert.throws(() => options({ [phase]: bad }, 5, 3, fail), /Invalid/);
  }
});
test("room idle preferences cover active play, timeouts, extensions and hard expiry", () => {
  let s = lobby();
  for (const idle of [-1, 20, "30", 720])
    assert.throws(() => move(s, "options", { idle }), /idle/);
  s = move(s, "options", { idle: 15 });
  s = move(s, "start", { reveal: true });
  const expiry = now + 900000;
  assert.equal(s.room.expiresAt, expiry);
  assert.equal(move(s, "resume", {}, "e", now + 180000).room.expiresAt, expiry);
  assert.equal(move(s, "longer").room.expiresAt, expiry + 900000);
  assert.throws(
    () => move(s, "advance", {}, "b", expiry),
    (e) => e.status === 410,
  );
  const late = now + 21600000 - 500;
  s.room.expiresAt = late + 300;
  assert.equal(move(s, "skip", {}, "a", late).room.expiresAt, now + 21600000);
});
test("extending a reveal preserves its step, restarts invalidate old acknowledgements", () => {
  let s = move(lobby(), "options", { reveal: 18, clue: 22 });
  s = move(s, "start", { reveal: true });
  const start = s.room,
    oldWord = s.secret.word;
  assert.equal(start.deadline, now + 18000);
  s = move(s, "ack");
  s = move(s, "more");
  assert.equal(s.room.step, start.step);
  assert.equal(s.room.deadline, now + 33000);
  assert.throws(() => move(s, "ack"), /closed/);
  assert.throws(() => move(s, "ack", { seq: start.phaseSeq }, "b"), /moved on/);
  s = move(s, "restart", { reveal: true });
  assert.equal(s.room.round, 2);
  assert.deepEqual(s.room.voted, []);
  assert.notEqual(s.secret.word, oldWord);
  const at = s.room.deadline;
  assert.throws(() => move(s, "ack", {}, "a", at), /expired/);
  s = move(s, "advance", {}, "b", at);
  assert.equal(s.room.deadline, at + 22000);
  assert.equal(s.room.phase, "clue");
});
test("manual free discussion opens only after acknowledgement and never exposes the pack", () => {
  let s = move(lobby(), "options", { manual: true, freeClues: true });
  s = move(s, "pack", {
    items: ["Jupiter", "Mercury", "Venus"],
    category: "Planets",
  });
  s = move(s, "start", { reveal: true });
  assert.equal(s.room.phase, "reveal");
  assert.equal(s.room.deadline, 0);
  assert.throws(() => move(s, "chat", { text: "Hello" }), /discussion/);
  for (const uid of s.room.order) s = move(s, "ack", {}, uid);
  assert.equal(s.room.phase, "discussion");
  assert.equal(s.room.deadline, 0);
  assert.doesNotMatch(JSON.stringify(s.room), /Jupiter|Mercury|Venus|Planets/);
  s = move(s, "advance");
  for (const uid of s.room.order) s = move(s, "vote", { pass: true }, uid);
  assert.equal(s.room.result.team, "outsider");
});
test("named ballots disappear when the lobby opens to new members", () => {
  let s = move(lobby(), "options", { freeClues: true, anonymous: false });
  s = move(move(s, "start"), "advance");
  for (const uid of s.room.order) s = move(s, "vote", { pass: true }, uid);
  assert.equal(s.room.ballots.length, 5);
  s = move(move(s, "reset"), "join", { name: "Fay" }, "f");
  assert.equal(s.room.ballots, null);
  assert.equal(s.room.result, null);
  assert.deepEqual(s.room.feed, []);
});
