import { publishedPosts } from "@/lib/content/posts";
import { allWork, bySubject, pacificDay, subjectName as gameSubject } from "@/lib/openrun/learning";
import { loadLearning } from "@/lib/openrun/work";
import { dayName, firstDay, lastDay } from "@/lib/records/model";
import { db, must } from "@/lib/records/store";

/** Work that's already on the site and isn't in the records yet. */
export type Found = { key: string; subject: string; title: string; happened_on: string; did: string; body: string; link: string; from: string };

const SUBJECT: Record<string, string> = { math: "math", history: "history", money: "money", science: "science", art: "art", music: "music", character: "faith", geography: "history", basketball: "pe", writing: "english", reading: "english", spelling: "english" };

export async function findWork(kid: { id: string; display_name: string }, month: string): Promise<Found[]> {
  // Both of these are Jaiye's. Kemi's site keeps its own work.
  if (kid.display_name !== "Jaiye") return [];
  const from = firstDay(month);
  const to = lastDay(month);
  const inMonth = (d: string) => d >= from && d <= to;
  const found: Found[] = publishedPosts()
    .filter((p) => inMonth(p.date))
    .map((p) => ({
      key: `post:${p.slug}`, subject: "english", title: p.title, happened_on: p.date, did: "I wrote this column for my website.", link: `https://jaiyesobo.com/column/${p.slug}`, from: "The Column",
      body: p.body.flatMap((b) => ("text" in b && typeof b.text === "string" ? [b.text] : [])).join("\n\n"),
    }));

  const game = await loadLearning(from, to);
  const mine = allWork(game.kept, game.saves).filter((e) => inMonth(pacificDay(e.t)));
  for (const s of bySubject(mine)) {
    const subject = SUBJECT[s.key] ?? "interests";
    for (const p of s.pieces) {
      if (!p.latest.a) continue;
      found.push({ key: `openrun:${p.latest.id}`, subject, title: p.latest.n, happened_on: pacificDay(p.latest.t), did: p.latest.q ? `I answered this: ${p.latest.q}`.slice(0, 600) : "I wrote this in Open Run.", body: p.latest.a, link: "", from: "Open Run" });
    }
    if (s.asked >= 5) {
      const last = mine.filter((e) => gameSubject(e.s) === s.name).reduce((t, e) => Math.max(t, e.t), 0);
      found.push({ key: `openrun-quiz:${month}:${s.key}`, subject, title: `${s.name} questions`, happened_on: last ? pacificDay(last) : to, did: `By ${dayName(last ? pacificDay(last) : to)} I had answered ${s.asked} ${s.name.toLowerCase()} questions in Open Run this month and got ${s.right} right the first time.`, body: "", link: "", from: "Open Run" });
    }
  }
  if (!found.length) return [];
  const have = new Set((must(await db().from("record_items").select("source_key").eq("kid_id", kid.id).not("source_key", "is", null).returns<{ source_key: string }[]>()) ?? []).map((r) => r.source_key));
  return found.filter((f) => !have.has(f.key));
}
