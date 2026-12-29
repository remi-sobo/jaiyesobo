import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import PrintButton from "@/components/admin/openrun/print-button";
import {
  allGames, allWork, byDay, bySubject, minutes, pacificDay, RANGES, rangeDays, standing, subjectName,
  type Day, type Entry, type Piece, type Quiz, type Standing, type Subject,
} from "@/lib/openrun/learning";
import { loadLearning } from "@/lib/openrun/work";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Open Run learning · Sobo", robots: { index: false, follow: false } };

const serif = "font-[family-name:var(--font-fraunces)]";
const mute = "text-[var(--color-warm-mute)]";
const pill = "flex min-h-11 items-center rounded-md border px-4 text-[0.9rem]";
const TZ = "America/Los_Angeles";
const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
const when = (t: number) => new Date(t).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: TZ });
const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

export default async function OpenRunLearning(props: { searchParams: Promise<{ range?: string }> }) {
  await requireAdmin("/admin/openrun/learning");
  const range = rangeDays((await props.searchParams).range, Date.now());
  const loaded = await loadLearning(range.from, range.to).catch((err) => {
    console.error(JSON.stringify({ scope: "openrun.learning", err: String(err) }));
    return null;
  });

  return (
    <main className="learning mx-auto max-w-[820px] px-4 py-8 pb-24 text-[1rem] leading-relaxed md:px-8">
      <h1 className={`${serif} text-3xl font-semibold tracking-[-0.02em]`}>
        What Jaiye&apos;s learning<span className="font-normal italic text-[var(--color-red)]">.</span>
      </h1>
      <p className={`mt-2 ${mute}`}>His work in Open Run, in his own words. {range.key === "all" ? "Everything so far." : `${dayName(range.from)} to ${dayName(range.to)}.`}</p>
      <nav aria-label="Dates" className="mt-5 flex flex-wrap gap-2 print:hidden">
        {RANGES.map((r) => (
          <Link
            key={r.key}
            href={`/admin/openrun/learning?range=${r.key}`}
            aria-current={r.key === range.key ? "page" : undefined}
            className={`${pill} ${r.key === range.key ? "border-[var(--color-red)] bg-[var(--color-warm-surface-3)] font-semibold" : "border-[var(--color-line-strong)]"}`}
          >
            {r.label}
          </Link>
        ))}
        <PrintButton className={`${pill} border-[var(--color-line-strong)] sm:ml-auto`} />
      </nav>
      {loaded ? <Body loaded={loaded} range={range} /> : <p className="mt-8">His work didn&apos;t load. Reload the page.</p>}
    </main>
  );
}

function Body({ loaded, range }: { loaded: NonNullable<Awaited<ReturnType<typeof loadLearning>>>; range: ReturnType<typeof rangeDays> }) {
  const inRange = (x: { t: number }) => {
    const d = pacificDay(x.t);
    return d >= range.from && d <= range.to;
  };
  const work = allWork(loaded.kept, loaded.saves).filter(inRange);
  const games = allGames([...loaded.saves, ...loaded.logs]).filter(inRange);
  const subjects = bySubject(work);
  const days = byDay(work, games, loaded.time);
  const now = standing(loaded.saves.find((s) => s) ?? null);

  const pieces = subjects.reduce((n, s) => n + s.pieces.length, 0);
  const asked = subjects.reduce((n, s) => n + s.asked, 0);
  const right = subjects.reduce((n, s) => n + s.right, 0);
  const seconds = days.reduce((n, d) => n + d.seconds, 0);
  const facts = [
    seconds ? `Played about ${minutes(seconds)}` : null,
    days.length ? `Active on ${count(days.length, "day")}` : null,
    pieces ? `${count(pieces, "piece")} of written work` : null,
    asked ? `${right} of ${count(asked, "question")} right on the first try` : null,
    games.length ? `${count(games.length, "game")} played, ${games.filter((g) => g.w).length} won` : null,
  ].filter(Boolean);

  return (
    <>
      {facts.length ? (
        <ul className="mt-6 space-y-1 text-[1.1rem]">{facts.map((f) => <li key={f}>{f}</li>)}</ul>
      ) : (
        <p className="mt-8 text-[1.1rem]">
          {range.key === "all" ? "Nothing recorded yet." : "Nothing recorded for these dates."} His writing, answers and scores show up here a few seconds after he does them.
        </p>
      )}
      {subjects.map((s) => <SubjectPart key={s.key} s={s} />)}
      <Standings now={now} />
      {days.length ? (
        <Part title="Day by day">
          {days.map((d) => <DayRow key={d.day} d={d} />)}
        </Part>
      ) : null}
    </>
  );
}

function Part({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-[var(--color-line-strong)] pb-2">
        <h2 className={`${serif} text-2xl font-semibold`}>{title}</h2>
        {note ? <span className={`text-[0.9rem] ${mute}`}>{note}</span> : null}
      </div>
      {children}
    </section>
  );
}

function SubjectPart({ s }: { s: Subject }) {
  return (
    <Part title={s.name} note={s.asked ? `${s.right} of ${s.asked} right on the first try` : undefined}>
      {s.pieces.map((p) => <PieceView key={p.latest.id} p={p} />)}
      {s.quizzes.length ? (
        <ul className="mt-3 divide-y divide-[var(--color-line)]">{s.quizzes.map((q) => <QuizRow key={`${q.key}|${q.title}`} q={q} />)}</ul>
      ) : null}
    </Part>
  );
}

function PieceView({ p }: { p: Piece }) {
  const e = p.latest;
  return (
    <article className="mt-5 rounded-md border border-[var(--color-line)] bg-[var(--color-warm-surface)] p-4 md:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="text-[1.1rem] font-semibold">{e.n}</h3>
        <span className={`text-[0.9rem] ${mute}`}>{[e.sc ? `${e.sc} out of 10` : null, when(e.t)].filter(Boolean).join(", ")}</span>
      </div>
      {e.q ? <p className={`mt-1 text-[0.95rem] ${mute}`}>{e.q}</p> : null}
      <p className="mt-3 whitespace-pre-wrap break-words border-l-2 border-[var(--color-red)] pl-4 text-[1.05rem]">{e.a}</p>
      <Feedback e={e} />
      {p.earlier.length ? (
        <details className="mt-3">
          <summary className={`min-h-11 cursor-pointer py-2 text-[0.95rem] ${mute}`}>{count(p.earlier.length, "earlier try", "earlier tries")}</summary>
          {p.earlier.map((x) => (
            <div key={x.id} className="mt-2 border-t border-[var(--color-line)] pt-3">
              <p className={`text-[0.9rem] ${mute}`}>{[x.sc ? `${x.sc} out of 10` : null, when(x.t)].filter(Boolean).join(", ")}</p>
              <p className="mt-1 whitespace-pre-wrap break-words">{x.a}</p>
              <Feedback e={x} />
            </div>
          ))}
        </details>
      ) : null}
    </article>
  );
}

function Feedback({ e }: { e: Entry }) {
  if (!e.g && !e.f) return null;
  return (
    <div className="mt-3 space-y-1 text-[0.95rem]">
      {e.g ? <p><span className={mute}>What worked:</span> {e.g}</p> : null}
      {e.f ? <p><span className={mute}>What to work on:</span> {e.f}</p> : null}
    </div>
  );
}

function QuizRow({ q }: { q: Quiz }) {
  return (
    <li className="py-3">
      <div className="flex justify-between gap-4">
        <span>{q.title}</span>
        <span className={`shrink-0 tabular-nums ${mute}`}>{q.asked ? `${q.right} of ${q.asked}` : ""}</span>
      </div>
      {q.missed.length ? (
        <details>
          <summary className={`min-h-11 cursor-pointer py-2 text-[0.95rem] ${mute}`}>What he missed ({q.missed.length})</summary>
          <ul className="space-y-3 pb-2">
            {q.missed.map((e) => (
              <li key={e.id} className="text-[0.95rem]">
                {e.q ? <p>{e.q}</p> : null}
                <p className={mute}>
                  {[e.a ? `He said: ${e.a}` : null, e.c ? `Answer: ${e.c}` : null].filter(Boolean).join(". ")}
                </p>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </li>
  );
}

function Standings({ now }: { now: Standing }) {
  const rows: [string, string][] = [];
  if (now.math.length) rows.push(["Math levels passed", now.math.map((m) => `${m.name} (${m.level} of 3)`).join(", ")]);
  if (now.done.length) rows.push(["Assignments finished, with his best score", now.done.map((d) => `${d.name} (${d.score})`).join(", ")]);
  if (now.words.known.length) rows.push([`${count(now.words.known.length, "word")} he can spell`, now.words.known.join(", ")]);
  if (now.words.practicing.length) rows.push(["Words he's still practicing", now.words.practicing.join(", ")]);
  if (now.jobs.length) rows.push(["NBA jobs he's tried", now.jobs.join(", ")]);
  if (!rows.length && !now.drafts.length) return null;
  return (
    <Part title="Where he is now" note="In his current saved game">
      <dl className="mt-4 space-y-4">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className={`text-[0.95rem] ${mute}`}>{k}</dt>
            <dd className="break-words">{v}</dd>
          </div>
        ))}
      </dl>
      {now.drafts.length ? (
        <div className="mt-6">
          <h3 className="font-semibold">Started, not turned in</h3>
          {now.drafts.map((d) => (
            <div key={d.name + d.text.slice(0, 20)} className="mt-3">
              <p className={`text-[0.95rem] ${mute}`}>{d.name}</p>
              <p className="whitespace-pre-wrap break-words">{d.text}</p>
            </div>
          ))}
        </div>
      ) : null}
    </Part>
  );
}

function DayRow({ d }: { d: Day }) {
  // One line per activity, not one per question.
  const did = new Map<string, { name: string; n: number; ok: number; quiz: boolean; best: number }>();
  for (const e of d.entries) {
    const key = `${e.s}|${e.n}`;
    const x = did.get(key) ?? { name: `${subjectName(e.s)}: ${e.n}`, n: 0, ok: 0, quiz: false, best: 0 };
    if (e.ok !== undefined) {
      x.quiz = true;
      if (e.tr === 1) {
        x.n++;
        if (e.ok) x.ok++;
      }
    }
    x.best = Math.max(x.best, e.sc ?? 0);
    did.set(key, x);
  }
  return (
    <div className="border-b border-[var(--color-line)] py-4">
      <h3 className="font-semibold">
        {dayName(d.day)}
        {d.seconds ? <span className={`font-normal ${mute}`}>, about {minutes(d.seconds)}</span> : null}
      </h3>
      <ul className="mt-1 text-[0.95rem]">
        {[...did.values()].map((x) => (
          <li key={x.name}>
            {x.name}
            {x.quiz && x.n ? `, ${x.ok} of ${x.n} right` : x.best ? `, ${x.best} out of 10` : ""}
          </li>
        ))}
        {d.games.map((g) => (
          <li key={g.t}>
            {g.w ? "Beat" : "Lost to"} {g.vs}, {g.us} to {g.th}. {g.line}
          </li>
        ))}
        {!did.size && !d.games.length ? <li className={mute}>Played, no schoolwork or games finished.</li> : null}
      </ul>
    </div>
  );
}
