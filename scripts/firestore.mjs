import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import {
  doc,
  getDocFromServer,
  disableNetwork,
  enableNetwork,
  getDocs,
  collection,
  setDoc,
} from "firebase/firestore";
import { Firestore } from "firebase-admin/firestore";
import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import assert from "node:assert/strict";
import { transact } from "../lib/transaction.mjs";
import { sweep } from "../lib/cleanup.mjs";

const host = "127.0.0.1",
  port = 18584,
  projectId = "demo-partyverse";
const jar = process.env.FIRESTORE_JAR;
assert.ok(jar, "Set FIRESTORE_JAR to a local Firestore emulator jar");
process.env.FIRESTORE_EMULATOR_HOST = host + ":" + port;
const server = spawn(
  process.env.JAVA_BIN || "java",
  [
    "-jar",
    jar,
    "--host",
    host,
    "--port",
    String(port),
    "--project_id",
    projectId,
  ],
  { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] },
);
server.stderr.on("data", (chunk) => {
  if (!env && /Exception|Error/.test(String(chunk)))
    console.error(String(chunk).slice(0, 250));
});
let env, db;
try {
  for (let i = 0; i < 80; i++) {
    assert.equal(server.exitCode, null, "Emulator stopped");
    if (await fetch("http://" + host + ":" + port).catch(() => null)) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  env = await initializeTestEnvironment({
    projectId,
    firestore: { host, port, rules: await readFile("firestore.rules", "utf8") },
  });
  db = new Firestore({ projectId });
  const code = "ABC234",
    root = "rooms/" + code;
  const act = (uid, action, data = {}) => transact(db, code, uid, action, data);
  const current = async () => (await db.doc(root).get()).data();
  const nonce = crypto.randomUUID();
  await transact(
    db,
    code,
    "a",
    "create",
    { game: "caption", name: "Ada" },
    nonce,
  );
  const replay = await transact(
    db,
    "ZZZ234",
    "a",
    "create",
    { game: "caption", name: "Ada" },
    nonce,
  );
  assert.equal(replay.code, code);
  assert.equal((await db.doc("rooms/ZZZ234").get()).exists, false);
  await Promise.all(["b", "c"].map((uid) => act(uid, "join", { name: uid })));
  const alice = env.authenticatedContext("a").firestore();
  const other = env.authenticatedContext("x").firestore();
  const guest = env.unauthenticatedContext().firestore();
  const read = (client, path = root) => getDocFromServer(doc(client, path));
  await assertSucceeds(read(alice));
  assert.equal(
    (await assertSucceeds(read(alice, root + "/private/a"))).exists(),
    false,
  );
  await assertFails(read(other));
  await assertFails(read(guest));
  await assertFails(read(alice, root + "/private/b"));
  await assertFails(read(alice, root + "/internal/state"));
  await assertFails(read(alice, "rateLimits/a"));
  await assertFails(getDocs(collection(alice, "rooms")));
  await assertFails(setDoc(doc(alice, root), { phase: "finished" }));
  assert.equal((await act("unknown", "resume")).status, 403);
  await act("a", "start", { seq: 0 });
  assert.equal((await act("b", "resume")).code, code);
  assert.equal((await current()).order.length, 3);
  const responses = await Promise.all(
    ["a", "a", "b", "c"].map((uid) =>
      act(uid, "submit", { seq: 1, text: "line " + uid }),
    ),
  );
  assert.equal(responses.filter((r) => r.error).length, 1);
  assert.equal((await current()).phase, "judge");
  await act("b", "away");
  assert.equal((await read(alice, root + "/private/a")).exists(), true);
  await assertFails(read(alice, root + "/private/b"));
  const votes = await Promise.all(
    ["a", "b", "c"].map(async (uid) => {
      const view = (await db.doc(root + "/private/" + uid).get()).data();
      return act(uid, "submit", {
        seq: 2,
        text: String((view.ownEntry + 1) % 3),
      });
    }),
  );
  assert.ok(votes.every((x) => !x.error));
  assert.equal((await current()).phase, "finished");
  await act("a", "reset", { seq: 3 });
  await act("a", "kick", { seq: 4, target: "b" });
  assert.equal((await db.doc(root + "/private/b").get()).exists, false);
  await act("a", "away");
  assert.equal((await act("c", "claim", { seq: 4 })).code, code);
  assert.equal((await current()).host, "c");
  assert.equal((await act("a", "start", { seq: 4 })).status, 403);
  await db.doc(root).update({ expiresAt: Date.now() - 1 });
  assert.equal((await act("a", "resume")).status, 410);

  const fresh = env.authenticatedContext("a").firestore();
  await assertFails(read(fresh));
  await assertFails(read(fresh, root + "/private/a"));
  // Check the same authenticated client too, without rebuilding its stream.
  const existing = await read(alice).then(
    () => "served",
    (e) => e.code,
  );
  console.log("Existing client immediately after expiry:", existing);
  await new Promise((resolve) => setTimeout(resolve, 1200));
  const later = await read(alice).then(
    () => "served",
    (e) => e.code,
  );
  console.log("Existing client 1.2s later:", later);
  await disableNetwork(alice);
  await enableNetwork(alice);
  await assertFails(read(alice));
  await db.doc("rateLimits/stale").set({ updatedAt: 1 });
  await db.doc("rooms/LIVE23").set({ expiresAt: Date.now() + 60000 });
  assert.deepEqual(
    await sweep(db, Date.now(), { manual: true, dryRun: true }),
    { candidates: 2, removed: 0 },
  );
  assert.ok((await db.doc(root).get()).exists);
  assert.equal((await sweep(db)).removed, 2);
  for (const path of [
    root,
    root + "/private/a",
    root + "/internal/state",
    "rateLimits/stale",
  ])
    assert.equal((await db.doc(path).get()).exists, false);
  assert.ok((await db.doc("rooms/LIVE23").get()).exists);
  assert.equal((await sweep(db)).removed, 0);
  await act("a", "create", { name: "Ada", game: "imposter" });
  await act("b", "join", { name: "Ben" });
  await act("c", "join", { name: "Cam" });
  await act("a", "start", { seq: 0, reveal: true });
  const check = env.authenticatedContext("b").firestore();
  const privatePath = root + "/private/b";
  assert.ok((await assertSucceeds(read(check, privatePath))).data().role);
  await assertFails(read(check, root + "/private/a"));
  const seq = (await current()).phaseSeq;
  assert.equal((await act("b", "close", { seq })).status, 403);
  assert.equal((await act("a", "close", { seq })).code, code);
  for (const path of [root, privatePath, root + "/internal/state"])
    assert.equal((await db.doc(path).get()).exists, false);
  assert.equal((await act("b", "resume")).status, 404);
  console.log(
    "Private deduction cards, denied guest closure and atomic host closure passed",
  );
  console.log("Expired room, private children and stale rate cleanup passed");
  console.log(
    "Rules, private views, concurrent joins, duplicate moves, judging, removal and expiry passed",
  );
} finally {
  await env?.cleanup();
  await db?.terminate();
  server.kill();
}
