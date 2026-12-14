import { randomInt } from "node:crypto";
import { admin } from "../../../lib/admin.js";
import { transact } from "../../../lib/transaction.mjs";
import { GameError } from "../../../lib/engine.mjs";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const codeGen = () =>
  Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join(
    "",
  );
const send = (body, status = 200) =>
  Response.json(
    { ...body, serverTime: Date.now() },
    { status, headers: { "Cache-Control": "no-store" } },
  );
const ALLOWED = new Set([
  "ack",
  "nominate",
  "speech",
  "game",
  "pack",
  "cup",
  "mode",
  "submit",
  "claim",
  "pulse",
  "away",
  "cancel",
  "create",
  "options",
  "seat",
  "lock",
  "close",
  "pause",
  "continue",
  "more",
  "skip",
  "restart",
  "longer",
  "rematch",
  "join",
  "resume",
  "settings",
  "start",
  "reset",
  "transfer",
  "kick",
  "leave",
  "advance",
  "clue",
  "question",
  "answer",
  "chat",
  "vote",
  "guess",
  "night",
]);
export async function POST(request) {
  try {
    const contentType = request.headers.get("content-type") || "";
    if (contentType.split(";")[0].trim().toLowerCase() !== "application/json")
      return send({ error: "JSON required." }, 415);
    if (Number(request.headers.get("content-length")) > 4096)
      return send({ error: "Request too large." }, 413);
    const token = request.headers
      .get("authorization")
      ?.match(/^Bearer (\S+)$/)?.[1];
    if (!token) return send({ error: "Session required." }, 401);
    const reader = request.body?.getReader();
    if (!reader) return send({ error: "Empty request." }, 400);
    let size = 0;
    const bytes = new Uint8Array(4096);
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (size + value.length > bytes.length) {
        await reader.cancel();
        return send({ error: "Request too large." }, 413);
      }
      bytes.set(value, size);
      size += value.length;
    }
    const raw = new TextDecoder().decode(bytes.subarray(0, size));
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return send({ error: "Invalid request." }, 400);
    }
    if (
      !body ||
      !ALLOWED.has(body.action) ||
      typeof body.data !== "object" ||
      !body.data ||
      Array.isArray(body.data)
    )
      return send({ error: "Invalid action." }, 400);
    const { action, data } = body;
    if (["start", "restart", "rematch"].includes(action)) data.reveal = true;
    const { auth, db } = admin();
    let uid;
    try {
      uid = (await auth.verifyIdToken(token)).uid;
    } catch {
      return send({ error: "Session expired. Refresh and retry." }, 401);
    }
    const code =
      action === "create"
        ? codeGen()
        : typeof body.code === "string"
          ? body.code.trim().toUpperCase()
          : "";
    if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code))
      return send({ error: "Enter a valid six-character room code." }, 400);
    const result = await transact(db, code, uid, action, data, body.requestId);
    return result.error
      ? send({ error: result.error }, result.status)
      : send(result);
  } catch (e) {
    if (e instanceof GameError) return send({ error: e.message }, e.status);
    if (e?.code === 8 || e?.code === "resource-exhausted")
      return send(
        { error: "Room service is busy. Wait a moment or play offline." },
        429,
      );
    console.error("PartyVerse action failed:", e?.code || e?.name || "unknown");
    return send(
      { error: "Game server unavailable. Check setup or retry shortly." },
      503,
    );
  }
}
