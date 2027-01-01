import type { Metadata } from "next";
import Link from "next/link";
import Add from "@/components/admin/records/add";
import { Meeting, NextUp, Slides } from "@/components/admin/records/finish";
import List, { PullIn, type Shown } from "@/components/admin/records/list";
import { getActiveKid } from "@/lib/admin-context";
import { driveState } from "@/lib/records/drive";
import { addMonths, firstDay, isMonth, isVideo, lastDay, monthName, readyBy, SUBJECTS, weekday } from "@/lib/records/model";
import { findWork } from "@/lib/records/pull";
import { loadMonth, signed } from "@/lib/records/store";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";
/** Making the slides runs as an action on this page, and can take a minute or two. */
export const maxDuration = 300;
export const metadata: Metadata = { title: "Learning records · Sobo", robots: { index: false, follow: false } };

const serif = "font-[family-name:var(--font-fraunces)]";
const arrow = "flex h-11 w-11 items-center justify-center rounded-md border border-[var(--color-line-strong)] text-xl";

export default async function Records(props: { searchParams: Promise<{ month?: string; drive?: string }> }) {
  await requireAdmin("/admin/records");
  const q = await props.searchParams;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
  const month = isMonth(q.month) ? q.month : today.slice(0, 7);
  const kid = await getActiveKid();
  const [data, found, drive] = await Promise.all([
    loadMonth(kid.id, month),
    findWork(kid, month).catch((e) => {
      console.error(JSON.stringify({ scope: "records.find", err: String(e) }));
      return [];
    }),
    driveState(),
  ]);
  const { items, next, before, row } = data;
  const urls = await signed([...items.flatMap((i) => i.files.map((f) => f.path)), ...(row.deck_path ? [`${row.deck_path}.pptx`] : [])]);
  const shown: Shown[] = items.map((i) => {
    const files = [...i.files].sort((a, b) => a.sort - b.sort);
    const pic = files.find((f) => f.mime.startsWith("image/"));
    return { ...i, thumb: pic ? (urls[pic.path] ?? null) : null, open: files.filter((f) => !f.poster && urls[f.path]).map((f) => ({ name: f.name, url: urls[f.path], video: isVideo(f) })) };
  });
  const picked = items.filter((i) => i.picked);
  const subjects = SUBJECTS.filter((s) => picked.some((i) => i.subject === s.key)).map((s) => s.key);
  const last = picked.reduce((t, i) => (i.updated_at > t ? i.updated_at : t), "");
  const deck = row.deck_at
    ? { at: new Date(row.deck_at).toLocaleString("en-US", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles" }), slides: row.deck_link, notes: row.notes_link, file: row.deck_path ? (urls[`${row.deck_path}.pptx`] ?? null) : null, stale: !!last && Date.parse(last) > Date.parse(row.deck_at) }
    : null;
  const key = `${kid.id}:${month}`;
  const day = today.startsWith(month) ? today : today < firstDay(month) ? firstDay(month) : lastDay(month);

  return (
    <main className="mx-auto [color-scheme:dark] max-w-[760px] px-4 py-7 pb-24 text-base leading-relaxed md:px-8">
      <h1 className={`${serif} text-3xl font-semibold tracking-[-0.02em]`}>{kid.display_name}&apos;s learning records</h1>
      <div className="mt-5 flex items-center gap-2">
        <Link aria-label="The month before" className={arrow} href={`/admin/records?month=${addMonths(month, -1)}`}>‹</Link>
        <h2 className="min-w-40 text-center text-xl font-semibold">{monthName(month)}</h2>
        <Link aria-label="The month after" className={arrow} href={`/admin/records?month=${addMonths(month, 1)}`}>›</Link>
      </div>

      {drive !== "ok" && (
        <div className="mt-5 rounded-lg border border-[var(--color-amber)] p-4">
          <p>{drive === "reconnect" ? "Google Drive is signed out. You can still add and pick work, and it will go to Drive once it's reconnected." : "Google Drive isn't answering right now. What you pick will go over when it's back."}</p>
          {drive === "reconnect" && <a href="/api/auth/google/start" className="mt-3 inline-flex min-h-11 items-center rounded-md bg-[var(--color-bone)] px-4 font-semibold text-black">Reconnect Google Drive</a>}
        </div>
      )}
      {q.drive === "connected" && drive === "ok" && <p role="status" className="mt-5">Google Drive is connected.</p>}
      {q.drive === "failed" && <p role="alert" className="mt-5">Google Drive didn&apos;t connect. Try it again.</p>}

      <Step n={1} title={`Add ${kid.display_name}'s work`}><Add key={key} kid={kid} day={day} /></Step>

      <Step n={2} title="Pick the pieces to share" hint={`Picked pieces go to ${kid.display_name}'s ${monthName(month).split(" ")[0]} folder in Drive and onto the slides.`}>
        {found.length > 0 && <PullIn kidId={kid.id} month={month} found={found} />}
        {shown.length ? <List key={key} kid={kid.display_name} items={shown} /> : <p className="text-[var(--color-warm-mute)]">Nothing for {monthName(month)} yet. Take a photo of something {kid.display_name} made to start.</p>}
      </Step>

      {subjects.length > 0 && (
        <Step n={3} title="Say what's next" hint="One line for each subject. Next month's slides start from it.">
          <NextUp key={key} kid={kid} month={month} subjects={subjects} next={next} before={before} />
        </Step>
      )}

      <Step n={subjects.length ? 4 : 3} title="Make the slides">
        <div className="mb-5">
          <Meeting key={key} month={month} day={row.meeting_on ?? ""} />
          <p className="mt-2 text-[var(--color-warm-mute)]">{row.meeting_on ? (row.deck_at ? `They're due by ${weekday(readyBy(row.meeting_on))}.` : `They'll be ready by ${weekday(readyBy(row.meeting_on))}. If you haven't made them by that morning, the site makes them from what's picked.`) : "Add the day you meet about this month, and the slides will be ready by that Wednesday."}</p>
        </div>
        <Slides key={`${key}:${row.summary}`} kid={kid} month={month} picked={picked.length} summary={row.summary} deck={deck} />
      </Step>
    </main>
  );
}

function Step({ n, title, hint, children }: { n: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="mt-11">
      <h2 className={`${serif} text-2xl font-semibold`}>{n}. {title}</h2>
      {hint && <p className="mt-1 text-[var(--color-warm-mute)]">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}
