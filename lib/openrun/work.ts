import { createServiceClient } from "@/lib/supabase/server";
import { currentSave, newWork, pacificDay, type Save } from "@/lib/openrun/learning";

const MAX_GAP_MS = 5 * 60_000;

/**
 * Copies what's new in Jaiye's save into tables that are never trimmed, and
 * counts his time. Runs after the save is stored and never throws, so a
 * problem here can't cost him his game.
 */
export async function keepWork(before: Save | null, now: Save | null) {
  try {
    const supa = createServiceClient();
    const rows = newWork(before, now).map(({ entry, raw }) => ({ id: entry.id, done_at: new Date(entry.t).toISOString(), entry: raw }));
    if (rows.length) {
      const { error } = await supa.from("openrun_work").upsert(rows, { onConflict: "id", ignoreDuplicates: true });
      if (error) throw new Error(error.message);
    }

    const at = Date.now();
    const day = pacificDay(at);
    const { data, error } = await supa.from("openrun_time").select("seconds, last_at").eq("day", day).maybeSingle();
    if (error) throw new Error(error.message);
    const gap = data ? at - Date.parse(data.last_at) : 0;
    const seconds = (data?.seconds ?? 0) + (gap > 0 && gap <= MAX_GAP_MS ? Math.round(gap / 1000) : 0);
    const saved = await supa.from("openrun_time").upsert({ day, seconds, last_at: new Date(at).toISOString() }, { onConflict: "day" });
    if (saved.error) throw new Error(saved.error.message);
  } catch (err) {
    console.error(JSON.stringify({ scope: "openrun.work", err: String(err) }));
  }
}

type SaveRow = { slot: number; at: number; data: Save | null };

/** Everything the learning page needs for these days. Saves hold the last few hundred entries, the tables hold the rest. */
export async function loadLearning(from: string, to: string) {
  const supa = createServiceClient();
  // A day wider on each side, since these are Pacific days and the table is in UTC. The page trims it.
  const bound = (day: string, add: number) => {
    const t = Date.parse(`${day}T00:00:00Z`);
    return new Date(Math.min(Math.max(t + add * 86_400_000, 0), 4e12)).toISOString();
  };
  const kept: unknown[] = [];
  for (let at = 0; ; at += 1000) {
    const { data, error } = await supa
      .from("openrun_work")
      .select("entry")
      .gte("done_at", bound(from, -1))
      .lte("done_at", bound(to, 2))
      .order("done_at", { ascending: false })
      .order("id")
      .range(at, at + 999);
    if (error) throw new Error(error.message);
    kept.push(...data.map((r) => r.entry));
    if (data.length < 1000) break;
  }
  const [saves, logs, time] = await Promise.all([
    supa.from("openrun_saves").select("slot, at, data").order("at", { ascending: false }).limit(12).returns<SaveRow[]>(),
    supa.from("openrun_saves").select("log:data->log").order("at", { ascending: false }).limit(1000).returns<{ log: unknown }[]>(),
    supa.from("openrun_time").select("day, seconds").gte("day", from).lte("day", to).limit(1000).returns<{ day: string; seconds: number }[]>(),
  ]);
  const bad = saves.error ?? logs.error ?? time.error;
  if (bad) throw new Error(bad.message);
  return { kept, current: currentSave(saves.data ?? []), saves: (saves.data ?? []).map((r) => r.data), logs: (logs.data ?? []).map((r) => ({ log: r.log })), time: time.data ?? [] };
}
