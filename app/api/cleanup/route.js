import { timingSafeEqual } from "node:crypto";
import { admin } from "../../../lib/admin.js";
import { sweep } from "../../../lib/cleanup.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  const provided = Buffer.from(request.headers.get("authorization") || "");
  const expected = Buffer.from("Bearer " + secret);
  if (
    !secret ||
    secret.trim().length < 16 ||
    provided.length !== expected.length ||
    !timingSafeEqual(provided, expected)
  )
    return new Response(null, { status: 401 });
  return Response.json(await sweep(admin().db), {
    headers: { "Cache-Control": "no-store" },
  });
}
