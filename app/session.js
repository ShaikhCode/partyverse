let offset = 0;
export const serverNow = () => Date.now() + offset;
async function bounded(promise) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(
          () =>
            reject(new Error("Connection timed out. Retry or play offline.")),
          12000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
export async function request(action, code, data) {
  const { userSession, configured } = await import("../lib/firebase").catch(
    () => {
      throw new Error(
        "Couldn’t load online play. Check your connection or play on one device.",
      );
    },
  );
  if (!configured)
    throw new Error(
      "Online rooms need Firebase setup. Pass & Play works on this device.",
    );
  const user = await bounded(userSession());
  const token = await bounded(user.getIdToken());
  const requestId = crypto.randomUUID?.();
  let start = Date.now();
  const send = () =>
    fetch("/api/game", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({ action, code, data, requestId }),
      signal: AbortSignal.timeout(15000),
    });
  const res = await send().catch(async (err) => {
    if (
      !requestId ||
      !navigator.onLine ||
      ["pulse", "away", "advance"].includes(action)
    )
      throw err;
    start = Date.now();
    return send();
  });
  const result = await res.json().catch(() => {
    throw new Error("Service unavailable. Try again shortly.");
  });
  if (Number.isFinite(result.serverTime))
    offset = result.serverTime - (Date.now() + start) / 2;
  if (!res.ok)
    throw Object.assign(new Error(result.error || "Request failed."), {
      status: res.status,
    });
  return { ...result, uid: user.uid };
}
export async function subscribe(code, uid, onRoom, onPrivate, onError) {
  const [{ doc, onSnapshot }, { services }] = await Promise.all([
    import("firebase/firestore"),
    import("../lib/firebase"),
  ]);
  const { db } = services();
  const room = doc(db, "rooms", code);
  let expiresAt = 0;
  let privateStop,
    expiry,
    confirmed = false;
  const stop = onSnapshot(
    room,
    { includeMetadataChanges: true },
    (snap) => {
      const cached = snap.metadata.fromCache;
      if (snap.exists()) {
        const data = snap.data();
        if (!confirmed && snap.metadata.fromCache) return;
        if (!snap.metadata.fromCache) {
          confirmed = true;
          clearTimeout(expiry);
          expiresAt = data.expiresAt;
          const left = expiresAt - serverNow();
          if (left <= 0) {
            onError();
            return;
          }
          expiry = setTimeout(onError, left);
        }
        if (data.expiresAt <= serverNow()) {
          onError();
          return;
        }
        const needsPrivate =
          !data.players[uid]?.watch &&
          (data.phase === "judge" ||
            (["mafia", "imposter", "spyfall", "near"].includes(data.game) &&
              !["finished", "lobby"].includes(data.phase)));
        if (needsPrivate && !privateStop) {
          privateStop = onSnapshot(
            doc(room, "private", uid),
            { includeMetadataChanges: true },
            (priv) => {
              if (!priv.metadata.fromCache && expiresAt > serverNow())
                onPrivate(priv.data() || null);
            },
            onError,
          );
        } else if (!needsPrivate && privateStop) {
          privateStop();
          privateStop = null;
          onPrivate(null);
        }
        onRoom(data, snap.metadata.fromCache);
      } else if (!cached) onError();
    },
    onError,
  );

  return () => {
    clearTimeout(expiry);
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
  if (
    remember("pv.buzz") === "yes" &&
    navigator.vibrate &&
    document.visibilityState === "visible"
  )
    navigator.vibrate(20);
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
