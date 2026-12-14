// Run from a trusted terminal. Dry run by default.
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { sweep } from "../lib/cleanup.mjs";

const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
if (!raw) throw Error("FIREBASE_SERVICE_ACCOUNT_JSON is required.");
const account = JSON.parse(raw);
if (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID !== account.project_id)
  throw Error("Project IDs must match.");
const db = getFirestore(initializeApp({ credential: cert(account) }));
const dryRun = !process.argv.includes("--apply");
try {
  const { candidates, removed } = await sweep(db, Date.now(), {
    manual: true,
    dryRun,
  });
  console.log(
    account.project_id,
    candidates,
    "expired rooms or stale rate entries found.",
    removed,
    "removed.",
  );
  if (dryRun) console.log("Dry run. Use --apply after reviewing.");
} finally {
  await db.terminate();
}
