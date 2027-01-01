import { NextResponse } from "next/server";
import { getAllKids } from "@/lib/admin-context";
import { makeDeck } from "@/lib/records/deck";
import { behind, syncItem } from "@/lib/records/drive";
import { readyBy } from "@/lib/records/model";
import { db, must } from "@/lib/records/store";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

/**
 * GET /api/cron/records, every night. Tries again on anything Drive didn't
 * take, then makes any slides that are due: they have to be ready by the
 * Wednesday of the week of the learning record meeting, so this runs before
 * sunrise. It only makes them once, and never over ones a parent already made.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  const allowed = secret ? auth === `Bearer ${secret}` : (req.headers.get("user-agent") ?? "").startsWith("vercel-cron/");
  if (!allowed) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const stop = Date.now() + 200_000;
  let synced = 0;
  for (const id of await behind()) {
    if (Date.now() > stop - 80_000) break;
    if (await syncItem(id)) synced++;
  }

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
  const due = (must(await db().from("record_months").select("kid_id, month, meeting_on").is("deck_at", null).gte("meeting_on", today).returns<{ kid_id: string; month: string; meeting_on: string }[]>()) ?? []).filter((r) => readyBy(r.meeting_on) <= today);
  const kids = await getAllKids();
  const decks: string[] = [];
  for (const r of due) {
    const kid = kids.find((k) => k.id === r.kid_id);
    if (!kid || Date.now() > stop) continue;
    const made = await makeDeck(kid, r.month.slice(0, 7)).catch((e) => ({ ok: false as const, why: String(e) }));
    decks.push(`${kid.display_name} ${r.month.slice(0, 7)}: ${made.ok ? "made" : made.why}`);
  }
  if (decks.length) console.log(JSON.stringify({ scope: "records.cron", decks }));
  return NextResponse.json({ synced, decks: decks.length });
}
