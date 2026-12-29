import { after, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { todayIso } from "@/lib/data";
import { keepWork } from "@/lib/openrun/work";

const MAX_BYTES = 400_000;
type Row = { slot: number; at: number; data: Record<string, unknown> | null };

/** Jaiye's saves are in their own table, from before anyone else could play. player null means Jaiye. */
function newest(player: string | null, slot: number) {
  const supa = createServiceClient();
  const rows = player
    ? supa.from("openrun_player_saves").select("slot, at, data").eq("player", player)
    : supa.from("openrun_saves").select("slot, at, data");
  return rows.eq("slot", slot).order("at", { ascending: false }).limit(1).maybeSingle<Row>();
}

/** The current saved game in each of the three slots. */
export async function loadSaves(player: string | null) {
  const rows = await Promise.all([0, 1, 2].map((s) => newest(player, s)));
  const bad = rows.find((r) => r.error);
  if (bad) {
    console.error(JSON.stringify({ scope: "openrun.load", err: bad.error?.message }));
    return NextResponse.json({ error: "load_failed" }, { status: 500 });
  }
  return NextResponse.json({ saves: rows.map((r) => r.data?.data ?? null) }, { headers: { "Cache-Control": "no-store" } });
}

/** Saves one slot. data is null when he deletes that game. An older save never replaces a newer one. */
export async function storeSave(req: Request, player: string | null) {
  const text = await req.text();
  if (text.length > MAX_BYTES) return NextResponse.json({ error: "too_large" }, { status: 413 });
  let body: { slot?: unknown; data?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const { slot, data } = body ?? {};
  const isGame = !!data && typeof data === "object" && !Array.isArray(data);
  const at = isGame ? (data as { at?: unknown }).at : Date.now();
  if ((slot !== 0 && slot !== 1 && slot !== 2) || (data !== null && !isGame) || typeof at !== "number" || !(at > 0)) {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }

  const now = await newest(player, slot);
  if (now.error) return NextResponse.json({ error: "save_failed" }, { status: 500 });
  // Saves carry his device's clock. A delete goes just after the save it removes,
  // never at our clock, so a new game from a device running slow isn't refused.
  const stamp = data === null ? (now.data?.at ?? 0) + 1 : at;
  if (now.data && now.data.at > stamp) return NextResponse.json({ error: "newer_save" }, { status: 409 });

  const row = { slot, day: todayIso(), at: Math.round(stamp), data, updated_at: new Date().toISOString() };
  const supa = createServiceClient();
  const { error } = player
    ? await supa.from("openrun_player_saves").upsert({ ...row, player }, { onConflict: "player,slot,day" })
    : await supa.from("openrun_saves").upsert(row, { onConflict: "slot,day" });
  if (error) {
    console.error(JSON.stringify({ scope: "openrun.save", err: error.message }));
    return NextResponse.json({ error: "save_failed" }, { status: 500 });
  }
  // Only Jaiye's own work is kept. Deleting a game isn't work.
  if (!player && isGame) after(() => keepWork(now.data?.data ?? null, data as Record<string, unknown>));
  return NextResponse.json({ ok: true });
}
