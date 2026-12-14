import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  onAuthStateChanged,
  signInAnonymously,
  connectAuthEmulator,
} from "firebase/auth";
import { getFirestore, connectFirestoreEmulator } from "firebase/firestore";
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
export const configured = Boolean(
  config.apiKey && config.projectId && config.authDomain && config.appId,
);
let session;
let cached;
export function services() {
  if (!configured)
    throw new Error(
      "Firebase web configuration is missing. Follow the README.",
    );
  if (cached) return cached;
  const app = getApps().length ? getApp() : initializeApp(config);
  const auth = getAuth(app),
    db = getFirestore(app);
  if (config.projectId === "demo-partyverse") {
    if (location.hostname !== "127.0.0.1")
      throw Error("Demo builds require loopback.");
    connectAuthEmulator(auth, "http://127.0.0.1:9099", {
      disableWarnings: true,
    });
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
  }
  return (cached = { auth, db });
}
export async function userSession() {
  const { auth } = services();
  if (!session) {
    session = (async () => {
      await new Promise((resolve, reject) => {
        const stop = onAuthStateChanged(
          auth,
          () => {
            stop();
            resolve();
          },
          reject,
        );
      });
      return auth.currentUser || (await signInAnonymously(auth)).user;
    })().catch((e) => {
      session = null;
      throw e;
    });
  }
  return session;
}
