let offset = 0;
export const serverNow = () => Date.now() + offset;
export async function request(action, code, data) {
  const { userSession, configured } = await import("../lib/firebase");
  if (!configured)
    throw new Error(
      "Online rooms need Firebase setup. Pass & Play works on this device.",
    );
  const user = await userSession();
  const token = await user.getIdToken();
  const start = Date.now();
  const res = await fetch("/api/game", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify({ action, code, data }),
    signal: AbortSignal.timeout(15000),
  });
  const result = await res.json();
  if (Number.isFinite(result.serverTime))
    offset = result.serverTime - (Date.now() + start) / 2;
  if (!res.ok) throw new Error(result.error || "Request failed.");
  return { ...result, uid: user.uid };
}
export async function subscribe(code, uid, onRoom, onPrivate, onError) {
  const [{ doc, onSnapshot }, { services }] = await Promise.all([
    import("firebase/firestore"),
    import("../lib/firebase"),
  ]);
  const { db } = services();
  const room = doc(db, "rooms", code);
  let privateStop;
  const stop = onSnapshot(
    room,
    { includeMetadataChanges: true },
    (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        const needsPrivate =
          data.phase === "judge" ||
          (["mafia", "imposter", "spyfall"].includes(data.game) &&
            !["finished", "lobby"].includes(data.phase));
        if (needsPrivate && !privateStop) {
          privateStop = onSnapshot(
            doc(room, "private", uid),
            (priv) => onPrivate(priv.data() || null),
            onError,
          );
        } else if (!needsPrivate && privateStop) {
          privateStop();
          privateStop = null;
          onPrivate(null);
        }
        onRoom(data, snap.metadata.fromCache);
      } else if (!snap.metadata.fromCache) onError();
    },
    onError,
  );

  return () => {
    stop();
    privateStop?.();
  };
}
const memory = new Map();
export function remember(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    if (value === undefined) return memory.get(key);
    memory.set(key, value);
  }
}
let audio;
export function tone(enabled) {
  if (!enabled || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume().catch(() => {});
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.frequency.value = 620;
    gain.gain.setValueAtTime(0.045, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.2);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + 0.21);
  } catch {
    /* Audio is optional on restricted devices. */
  }
}
