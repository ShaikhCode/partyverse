import { applyAction, makeRoom, GameError, privateViews } from "./engine.mjs";
function rate(old, action, now) {
  const r = old || {};
  const minute = Math.floor(now / 60000),
    hour = Math.floor(now / 3600000);
  const count = r.minute === minute ? r.count || 0 : 0;
  const creates = r.hour === hour ? r.creates || 0 : 0;
  const joins = r.hour === hour ? r.joins || 0 : 0;
  if (
    count >= 90 ||
    (action === "create" && creates >= 6) ||
    (action === "join" && joins >= 30)
  )
    throw new GameError("Too many requests. Try again later.", 429);
  return {
    minute,
    count: count + 1,
    hour,
    creates: creates + (action === "create" ? 1 : 0),
    joins: joins + (action === "join" ? 1 : 0),
    updatedAt: now,
  };
}
export function transact(db, code, uid, action, data) {
  const roomRef = db.collection("rooms").doc(code),
    secretRef = roomRef.collection("internal").doc("state"),
    rateRef = db.collection("rateLimits").doc(uid);
  return db.runTransaction(async (tx) => {
    const now = Date.now();
    const light = ["pulse", "away", "claim"].includes(action);
    const [rateSnap, roomSnap, secretSnap] = await Promise.all([
      tx.get(rateRef),
      tx.get(roomRef),
      light ? null : tx.get(secretRef),
    ]);
    const nextRate = rate(rateSnap.data(), action, now);
    let next;
    let before = null;
    // Commit rate limits even for rejected valid requests; no partial game writes.
    try {
      if (action === "create") {
        if (roomSnap.exists)
          throw new GameError("Room code collision. Try again.", 409);
        next = makeRoom(code, uid, data.name, data.game, now);
        if (data.mode === "party") next.room.mode = "party";
        next.privateViews = privateViews(next.room, next.secret);
      } else {
        if (!roomSnap.exists || (!light && !secretSnap.exists))
          throw new GameError("Room not found or expired.", 404);
        before = roomSnap.data();
        next = applyAction(
          before,
          light
            ? { roles: {}, night: {}, intel: {}, entries: [] }
            : secretSnap.data(),
          uid,
          action,
          data,
          now,
        );
      }
    } catch (e) {
      if (e instanceof GameError) {
        tx.set(rateRef, nextRate);
        return { error: e.message, status: e.status };
      }
      throw e;
    }
    tx.set(rateRef, nextRate);
    // A non-resolving night action must not emit a public room update.
    const samePublic =
      before &&
      JSON.stringify({ ...before, updatedAt: 0 }) ===
        JSON.stringify({ ...next.room, updatedAt: 0 });
    if (!samePublic) tx.set(roomRef, next.room);
    if (light) return { code };
    if (
      !before ||
      JSON.stringify(secretSnap.data()) !== JSON.stringify(next.secret)
    )
      tx.set(secretRef, next.secret);
    // Write private views only when contents change. Avoid N writes for every chat message.
    const prior = before ? privateViews(before, secretSnap.data()) : {};
    for (const [id, view] of Object.entries(next.privateViews))
      if (
        (view.role ||
          view.judgeSeq != null ||
          prior[id]?.role ||
          prior[id]?.judgeSeq != null) &&
        JSON.stringify(view) !== JSON.stringify(prior[id])
      )
        tx.set(roomRef.collection("private").doc(id), view);
    for (const id of Object.keys(prior))
      if (
        !Object.hasOwn(next.privateViews, id) &&
        (prior[id].role || prior[id].round > 0)
      )
        tx.delete(roomRef.collection("private").doc(id));
    return { code };
  });
}
