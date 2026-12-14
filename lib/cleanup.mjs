// Read the parent again inside the transaction. A concurrent extension or a
// new room with the same code makes this operation a no-op on retry.
export async function sweep(
  db,
  now = Date.now(),
  { manual = false, dryRun = false } = {},
) {
  const since = now - 7 * 86400000;
  const [rooms, rates] = await Promise.all([
    db
      .collection("rooms")
      .where("expiresAt", "<=", now)
      .limit(manual ? 100 : 25)
      .get(),
    db
      .collection("rateLimits")
      .where("updatedAt", "<=", since)
      .limit(manual ? 200 : 50)
      .get(),
  ]);
  if (dryRun) return { candidates: rooms.size + rates.size, removed: 0 };
  const tasks = [
    ...rooms.docs.map(({ ref }) => async (tx) => {
      const parent = await tx.get(ref);
      if (!parent.exists || !(parent.data().expiresAt <= now)) return false;
      const seats = await tx.get(ref.collection("private"));
      for (const child of seats.docs) tx.delete(child.ref);
      tx.delete(ref.collection("internal").doc("state"));
      tx.delete(ref);
      return true;
    }),
    ...rates.docs.map(({ ref }) => async (tx) => {
      const entry = await tx.get(ref);
      if (!entry.exists || !(entry.data().updatedAt <= since)) return false;
      tx.delete(ref);
      return true;
    }),
  ];
  let removed = 0;
  for (let i = 0; i < tasks.length; i += 5) {
    const batch = await Promise.all(
      tasks.slice(i, i + 5).map((task) => db.runTransaction(task)),
    );
    removed += batch.filter(Boolean).length;
  }
  return { candidates: tasks.length, removed };
}
