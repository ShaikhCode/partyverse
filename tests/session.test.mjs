import { GAMES } from "../lib/catalog.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { applyAction, makeRoom } from "../lib/engine.mjs";
import { transact } from "../lib/transaction.mjs";
const time = 1000000;
function move(s, action, data = {}, uid = "a", at = time) {
  return applyAction(
    s.room,
    s.secret,
    uid,
    action,
    { seq: s.room.phaseSeq, ...data },
    at,
    () => 0,
  );
}
function setup(game = "bid", opts = {}) {
  let s = makeRoom("ABC234", "a", "A", game, time);
  for (const uid of ["b", "c", "d"]) s = move(s, "join", { name: uid }, uid);
  return move(s, "options", opts);
}
test("idle windows, hard cap, bounded extension, closure and stale host", () => {
  let s = setup();
  assert.equal(s.room.expiresAt, time + 1800000);
  assert.throws(() => move(s, "close", {}, "b"));
  assert.equal(
    move(s, "pulse", {}, "a", time + 80000).room.expiresAt,
    s.room.expiresAt,
  );
  s = move(s, "longer");
  assert.equal(s.room.expiresAt, time + 2700000);
  assert.throws(() => move(s, "longer"));
  s = move(s, "start");
  assert.equal(s.room.expiresAt, time + 4500000);
  s.room.createdAt = time - 21600000 + 1000;
  s = move(s, "pause");
  assert.equal(s.room.expiresAt, time + 1000);
  s = move(s, "close");
  assert.throws(() => move(s, "resume"), /expired/);
});
test("timers freeze and resume once, stale moves fail and manual progress works", () => {
  let s = move(setup(), "start");
  const seq = s.room.phaseSeq;
  s = move(s, "pause", {}, "a", time + 5000);
  assert.throws(() => move(s, "submit", { text: "2" }, "b"), /paused/);
  s = move(s, "continue", {}, "a", time + 20000);
  assert.equal(s.room.deadline, time + 75000);
  assert.throws(() => move(s, "submit", { seq, text: "2" }, "b"), /moved on/);
  for (let i = 0; i < 3; i++) s = move(s, "more");
  assert.throws(() => move(s, "more"));
  assert.throws(() => move(s, "options", {}));
  s = move(setup("bid", { manual: true }), "start");
  assert.equal(s.room.deadline, 0);
  s = move(s, "submit", { text: "1" });
  assert.throws(() => move(s, "skip", {}, "b"));
  s = move(s, "skip");
  assert.equal(s.room.players.a.score, 1);
  assert.equal(move(s, "rematch").room.round, 2);
});
test("locked rooms preserve old seats and spectators cannot submit or win", () => {
  let s = move(setup(), "lock");
  assert.throws(() => move(s, "join", { name: "E" }, "e"));
  s = move(s, "resume", {}, "b");
  s = move(s, "seat", { watch: true }, "b");
  s = move(s, "start");
  assert.throws(() => move(s, "submit", { text: "1" }, "b"));
  for (const uid of ["a", "c", "d"])
    s = move(s, "submit", { text: uid === "a" ? "1" : "3" }, uid);
  assert.deepEqual(s.room.result.winners, ["a"]);
});
test("named voting reveals only after resolution, supports revisions and runoff", () => {
  let s = move(
    setup("imposter", { changes: true, anonymous: false, tie: "Revote" }),
    "start",
  );
  while (s.room.phase !== "vote") s = move(s, "skip");
  s = move(s, "vote", { target: "d" });
  s = move(s, "vote", { target: "b" });
  assert.deepEqual(s.room.voted, ["a"]);
  assert.equal(s.room.ballots, null);
  for (const [uid, target] of [
    ["b", "a"],
    ["c", "a"],
    ["d", "b"],
  ])
    s = move(s, "vote", { target }, uid);
  assert.deepEqual(s.room.runoff, ["a", "b"]);
  assert.throws(() => move(s, "vote", { target: "d" }, "c"));
  for (const uid of s.room.order)
    s = move(s, "vote", uid === "b" ? { pass: true } : { target: "b" }, uid);
  assert.equal(s.room.ballots.length, 4);
  assert.notEqual(s.room.phase, "vote");
});
test("packs cycle, localized choices and hard memory", () => {
  let s = setup("wrong");
  s = move(s, "pack", { items: ["a", "b", "c", "d"] });
  const seen = new Set();
  s = move(s, "start");
  for (let i = 0; i < 4; i++) {
    seen.add(s.room.task.title);
    s = move(move(s, "skip"), "rematch");
  }
  assert.equal(seen.size, 4);
  assert.ok(
    move(
      setup("either", { language: "Hindi" }),
      "start",
    ).room.task.options[0].includes("चा"),
  );
  assert.equal(
    move(setup("memory", { difficulty: "Hard" }), "start").secret.solution
      .length,
    9,
  );
});
// Count actual adapter calls without retries or network billing.
test("four-player Low Key session operation budget", async () => {
  const docs = new Map();
  let reads = 0,
    writes = 0;
  const ref = (path) => ({
    path,
    collection: (id) => ref(path + "/" + id),
    doc: (id) => ref(path + "/" + id),
  });
  const tx = {
    get(r) {
      reads++;
      return {
        exists: docs.has(r.path),
        data: () => structuredClone(docs.get(r.path)),
      };
    },
    set(r, x) {
      writes++;
      docs.set(r.path, structuredClone(x));
    },
    update(r, x) {
      this.set(r, { ...docs.get(r.path), ...x });
    },
  };
  const db = { runTransaction: (cb) => cb(tx), collection: ref };
  const call = (id, action, data) => transact(db, "ABC234", id, action, data);
  await call("a", "create", { name: "A", game: "bid" });
  for (const id of ["b", "c", "d"]) await call(id, "join", { name: id });
  await call("a", "start", { seq: 0 });
  for (const id of ["a", "b", "c", "d"])
    await call(id, "submit", { seq: 1, text: id === "a" ? "1" : "2" });
  assert.equal(docs.get("rooms/ABC234").phase, "finished");
  assert.deepEqual({ reads, writes }, { reads: 24, writes: 24 });
});
test("Near Miss gives each player exactly one word with no role label leak", () => {
  const s = move(setup("near"), "start");
  for (const [uid, view] of Object.entries(s.privateViews)) {
    assert.equal(view.role, "Your word");
    assert.equal(
      view.word,
      s.secret.roles[uid] === "Outlier" ? s.secret.other : s.secret.word,
    );
    assert.ok(!JSON.stringify(s.room).includes(view.word));
  }
  assert.equal(
    new Set(Object.values(s.privateViews).map((x) => x.word)).size,
    2,
  );
});
test("every game reaches a scored result and can be rematched without old ballots", () => {
  for (const game of Object.keys(GAMES)) {
    let s = setup(game);
    s = move(s, "join", { name: "E" }, "e");
    s = move(s, "start");
    for (let i = 0; i < 32 && s.room.phase !== "finished"; i++) {
      if (s.room.phase === "vote") {
        const suspect = s.room.order.find((x) =>
          ["Mafia", "Imposter", "Spy", "Outlier"].includes(s.secret.roles[x]),
        );
        for (const id of s.room.order)
          s = move(
            s,
            "vote",
            id === suspect ? { pass: true } : { target: suspect },
            id,
          );
      } else if (s.room.phase === "play") {
        const choices = s.room.task.options;
        for (const [i, id] of s.room.order.entries()) {
          const text =
            game === "likely"
              ? i
                ? "a"
                : "b"
              : game === "bluff"
                ? "story" + i
                : game === "bid"
                  ? String(i + 1)
                  : game === "minority"
                    ? choices[i ? 1 : 0]
                    : game === "category" ||
                        game === "caption" ||
                        game === "wrong"
                      ? "line" + i
                      : game === "pairs"
                        ? i < 2
                          ? "tea"
                          : "milk"
                        : (s.secret.solution ?? choices[0] ?? "3");
          s = move(s, "submit", { text }, id);
        }
      } else if (s.room.phase === "judge") {
        for (const uid of s.room.order) {
          const index =
            game === "bluff"
              ? s.secret.entries.indexOf(null)
              : s.secret.entries.findIndex((x) => x !== uid);
          s = move(s, "submit", { text: String(index) }, uid);
        }
      } else s = move(s, "skip");
    }
    assert.equal(s.room.phase, "finished", game);
    assert.ok(s.room.result.winners.length, game);
    const scores = s.room.order.map((id) => s.room.players[id].score);
    const next = move(s, "rematch");
    assert.equal(next.room.round, 2, game);
    assert.equal(next.room.result, null);
    assert.deepEqual(next.secret.votes, {});
    assert.deepEqual(next.room.voted, []);
    assert.deepEqual(
      next.room.order.map((id) => next.room.players[id].score),
      scores,
    );
  }
});
