"use client";

import Link from "next/link";
import { useState } from "react";
import { makeSlides, saveMeeting, saveNext, saveSummary } from "@/app/admin/records/actions";
import { subjectName, type Next } from "@/lib/records/model";
import { card, field, Labeled, main, mute, Oops, quiet, useAct } from "./ui";

export function Meeting({ month, day }: { month: string; day: string }) {
  const { act, busy, why } = useAct();
  return (
    <div>
      <Labeled label="Meeting day"><input type="date" defaultValue={day} disabled={busy} className={`${field} sm:w-52`} onChange={(e) => { const d = e.target.value; if (!d || d >= "2020") act(() => saveMeeting(month, d)); }} /></Labeled>
      <Oops why={why} />
    </div>
  );
}

/** What each subject works on next. It's on the slides now, and next month's slides look back at it. */
export function NextUp({ kid, month, subjects, next, before }: { kid: { id: string; display_name: string }; month: string; subjects: string[]; next: Next[]; before: Next[] }) {
  return (
    <ul className="space-y-3">
      {subjects.map((s) => <NextRow key={s} kid={kid} month={month} subject={s} now={next.find((n) => n.subject === s)} last={before.find((n) => n.subject === s)?.focus ?? ""} />)}
    </ul>
  );
}
function NextRow({ kid, month, subject, now, last }: { kid: { id: string; display_name: string }; month: string; subject: string; now?: Next; last: string }) {
  const was = { started: now?.started ?? "", focus: now?.focus ?? "", why: now?.why ?? "", by_when: now?.by_when ?? "" };
  const [v, setV] = useState(was);
  const { act, busy, why } = useAct();
  const changed = (Object.keys(v) as (keyof typeof v)[]).some((k) => v[k] !== was[k]);
  const on = (k: keyof typeof v) => ({ value: v[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value }), className: field });
  return (
    <li className={`${card} p-4`}>
      <form onSubmit={(e) => { e.preventDefault(); act(() => saveNext(kid.id, month, subject, v)); }}>
        <Labeled label={`Next in ${subjectName(subject)}`}><input maxLength={200} {...on("focus")} /></Labeled>
        {last && <p className={`mt-2 text-[0.9rem] ${mute}`}>Last month: {last}</p>}
        <details className="mt-1">
          <summary className={`min-h-11 cursor-pointer py-2.5 ${mute}`}>Where it started, why, and by when</summary>
          <div className="mt-2 space-y-4">
            <Labeled label="Where it started"><input maxLength={300} {...on("started")} /></Labeled>
            <Labeled label="Why"><input maxLength={300} {...on("why")} /></Labeled>
            <Labeled label="By when"><input maxLength={100} {...on("by_when")} /></Labeled>
          </div>
        </details>
        {changed && <button className={`${main} mt-3`} disabled={busy}>{busy ? "Saving" : "Save"}</button>}
        <Oops why={why} />
      </form>
    </li>
  );
}

type Deck = { at: string; slides: string | null; notes: string | null; file: string | null; stale: boolean } | null;
export function Slides({ kid, month, picked, summary, deck }: { kid: { id: string; display_name: string }; month: string; picked: number; summary: string; deck: Deck }) {
  const make = useAct();
  const save = useAct();
  const [s, setS] = useState(summary);
  const [note, setNote] = useState("");
  const again = !!deck;
  return (
    <div className={`${card} space-y-5 p-4 sm:p-5`}>
      <form onSubmit={(e) => { e.preventDefault(); save.act(() => saveSummary(kid.id, month, s)); }}>
        <Labeled label={`${kid.display_name}'s month in one sentence`} hint="(you can leave this blank)"><input maxLength={300} className={field} value={s} onChange={(e) => setS(e.target.value)} /></Labeled>
        {s !== summary && <button className={`${quiet} mt-3`} disabled={save.busy}>{save.busy ? "Saving" : "Save"}</button>}
        <Oops why={save.why} />
      </form>
      {deck && (
        <div>
          <p>Made {deck.at}.{deck.stale ? " You've changed things since, so make them again to bring them up to date." : ""}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href={`/admin/records/present?month=${month}`} className={main}>Show the slides</Link>
            {deck.slides && <a href={deck.slides} target="_blank" rel="noreferrer" className={quiet}>Slides in Drive</a>}
            {deck.notes && <a href={deck.notes} target="_blank" rel="noreferrer" className={quiet}>{kid.display_name}&apos;s talking notes</a>}
            {deck.file && <a href={deck.file} className={quiet}>Download</a>}
          </div>
        </div>
      )}
      <div>
        <button type="button" className={again ? quiet : main} disabled={make.busy || !picked || s !== summary} onClick={() => make.act(() => makeSlides(kid.id, month), (r) => setNote(r.drive ? "" : "The slides are made, but Google Drive didn't take them. You can still show or download them here."))}>
          {make.busy ? "Making them, about a minute" : again ? "Make them again" : "Make the slides and talking notes"}
        </button>
        <p className={`mt-2 text-[0.9rem] ${mute}`}>{picked ? `${picked} picked.` : "Pick at least one piece first."}{again ? " This makes a new copy in Drive and leaves the old one alone." : ""}</p>
        {note && <p role="status" className="mt-2">{note}</p>}
        <Oops why={make.why} />
      </div>
    </div>
  );
}
