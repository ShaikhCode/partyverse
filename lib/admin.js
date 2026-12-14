import "server-only";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
export function admin() {
  if (
    process.env.FIREBASE_AUTH_EMULATOR_HOST ||
    process.env.FIRESTORE_EMULATOR_HOST
  ) {
    if (
      process.env.VERCEL ||
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID !== "demo-partyverse" ||
      process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099" ||
      process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080"
    )
      throw Error("Local test configuration required");
    const app = getApps()[0] || initializeApp({ projectId: "demo-partyverse" });
    return { auth: getAuth(app), db: getFirestore(app) };
  }
  const existing = getApps()[0];
  if (existing) return { auth: getAuth(existing), db: getFirestore(existing) };
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error("Missing FIREBASE_SERVICE_ACCOUNT_JSON");
  const account = JSON.parse(raw);
  if (!account.project_id || !account.client_email || !account.private_key)
    throw new Error("Invalid service account");
  if (
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
    account.project_id !== process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
  )
    throw new Error("Firebase project mismatch");
  const app = initializeApp({ credential: cert(account) });
  return { auth: getAuth(app), db: getFirestore(app) };
}
