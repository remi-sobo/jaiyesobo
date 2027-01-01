"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { pickRecord, pullIn, removeRecord, restoreRecord, saveRecord, writeForMe, type Fields } from "@/app/admin/records/actions";
import { dayName, SUBJECTS, type Item } from "@/lib/records/model";
import type { Found } from "@/lib/records/pull";
import { MoreFields, SubjectPicker } from "./fields";
import { card, field, Labeled, main, mute, Oops, quiet, useAct } from "./ui";

export type Shown = Item & { thumb: string | null; open: { name: string; url: string; video: boolean }[] };

export default function List({ kid, items }: { kid: string; items: Shown[] }) {
  const router = useRouter();
  const [gone, setGone] = useState<{ id: string; title: string } | null>(null);
  const undo = useAct();
  // While something is on its way to Drive, look again every few seconds.
  const moving = items.some((i) => !i.synced_at && !i.drive_error && (i.picked || i.files.some((f) => f.drive_id)));
  useEffect(() => {
    if (!moving) return;
    let n = 0;
    const t = setInterval(() => { if (++n > 30) clearInterval(t); else router.refresh(); }, 4000);
    return () => clearInterval(t);
  }, [moving, router]);

  return (
    <div>
      {gone && (
        <p role="status" className={`${card} mb-4 flex flex-wrap items-center justify-between gap-3 px-4 py-2`}>
          <span>{gone.title} is out of the records.</span>
          <button type="button" className={quiet} disabled={undo.busy} onClick={() => undo.act(() => restoreRecord(gone.id), () => setGone(null))}>Put it back</button>
        </p>
      )}
      <Oops why={undo.why} />
      {SUBJECTS.map((s) => {
        const mine = items.filter((i) => i.subject === s.key);
        return mine.length ? (
          <section key={s.key} className="mb-7">
            <h3 className="mb-2.5 text-lg font-semibold">{s.name}</h3>
            <ul className="space-y-3">{mine.map((i) => <Row key={i.id} kid={kid} item={i} onGone={() => setGone({ id: i.id, title: i.title })} />)}</ul>
          </section>
        ) : null;
      })}
    </div>
  );
}

function Row({ kid, item, onGone }: { kid: string; item: Shown; onGone: () => void }) {
  const { act, busy, why } = useAct();
  const [edit, setEdit] = useState(false);
  // Shows the tap right away, and goes back if it didn't save.
  const [tapped, setTapped] = useState<boolean | null>(null);
  const picked = busy && tapped !== null ? tapped : item.picked;
  const inDrive = item.files.some((f) => f.drive_id) || !!item.doc_drive_id;
  const bad = !!item.drive_error && (item.picked || inDrive);
  const words = bad ? item.drive_error
    : !item.synced_at && item.picked ? "Sending to Drive"
    : !item.synced_at && inDrive ? "Taking it out of Drive"
    : item.picked && inDrive ? "In Drive and on the slides"
    : item.picked ? "On the slides" : "";

  return (
    <li className={`${card} ${picked ? "border-[var(--color-green)]/60" : ""}`}>
      <div className="flex gap-3 p-3">
        {item.thumb
          // eslint-disable-next-line @next/next/no-img-element -- a private photo behind a short-lived link
          ? <img src={item.thumb} alt="" className="h-20 w-20 shrink-0 rounded-md object-cover" loading="lazy" />
          : <span aria-hidden className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-md bg-[var(--color-warm-surface-3)] text-sm ${mute}`}>{item.kind === "lesson" ? "Lesson" : item.body ? "Writing" : item.files.length ? "File" : "Note"}</span>}
        <div className="min-w-0 flex-1">
          <p className="font-semibold break-words">{item.title}</p>
          <p className={`text-[0.9rem] ${mute}`}>{dayName(item.happened_on)}{item.source !== "page" ? `, from ${item.source}` : ""}</p>
          {item.did && <p className="mt-1 line-clamp-2 text-[0.95rem]">{item.did}</p>}
          {words && <p className={`mt-1 text-[0.9rem] ${bad ? "text-[var(--color-amber)]" : "text-[var(--color-green)]"}`} aria-live="polite">{words}</p>}
        </div>
      </div>
      <div className="flex gap-2 border-t border-[var(--color-line)] p-2">
        <button type="button" aria-pressed={picked} disabled={busy} onClick={() => { setTapped(!item.picked); act(() => pickRecord(item.id, !item.picked)); }}
          className={`min-h-11 flex-1 rounded-md px-3 font-semibold ${picked ? "bg-[var(--color-green)] text-black" : "border border-[var(--color-line-strong)]"}`}>
          {picked ? "✓ Picked" : "Pick this one"}
        </button>
        <button type="button" aria-expanded={edit} className={quiet} onClick={() => setEdit(!edit)}>{edit ? "Close" : "Open"}</button>
      </div>
      <div className="px-3"><Oops why={why} /></div>
      {edit && <Edit kid={kid} item={item} onDone={() => setEdit(false)} onGone={onGone} />}
    </li>
  );
}

function Edit({ kid, item, onDone, onGone }: { kid: string; item: Shown; onDone: () => void; onGone: () => void }) {
  const { kind, subject, title, happened_on, did, shows, quote, body, link } = item;
  const [v, setV] = useState<Fields>({ kind, subject, title, happened_on, did, shows, quote, body, link });
  const save = useAct();
  const write = useAct();
  const set = (p: Partial<Fields>) => setV((x) => ({ ...x, ...p }));
  const busy = save.busy || write.busy;
  return (
    <form className="space-y-5 border-t border-[var(--color-line)] p-4" onSubmit={(e) => { e.preventDefault(); save.act(() => saveRecord(item.id, v), onDone); }}>
      {item.open.length > 0 && (
        <ul className="flex flex-wrap gap-2">{item.open.map((f) => <li key={f.url}><a href={f.url} target="_blank" rel="noreferrer" className={quiet}>{f.video ? "Watch" : "See"} {f.name.length > 24 ? `${f.name.slice(0, 22)}...` : f.name}</a></li>)}</ul>
      )}
      <div>
        <button type="button" className={quiet} disabled={busy} onClick={() => write.act(() => writeForMe(item.id), ({ words }) => set(words))}>{write.busy ? "Writing" : "Write it for me"}</button>
        <p className={`mt-2 text-[0.9rem] ${mute}`}>Claude looks at the photo and your note and fills in the name, what {kid} did and what it shows. Check it, then save.</p>
        <Oops why={write.why} />
      </div>
      <Labeled label="Name"><input maxLength={200} className={field} value={v.title} onChange={(e) => set({ title: e.target.value })} /></Labeled>
      <Labeled label={`What ${kid} did`} hint={`(in ${kid}'s words, it goes on the slide)`}><textarea rows={3} maxLength={600} className={field} value={v.did} onChange={(e) => set({ did: e.target.value })} /></Labeled>
      <SubjectPicker value={v.subject} onPick={(s) => set({ subject: s })} />
      <MoreFields kid={kid} v={v} set={set} />
      <div className="flex flex-wrap gap-3">
        <button className={main} disabled={busy}>{save.busy ? "Saving" : "Save"}</button>
        <button type="button" className={quiet} disabled={busy} onClick={() => save.act(() => removeRecord(item.id), onGone)}>Take out of the records</button>
      </div>
      <Oops why={save.why} />
    </form>
  );
}

/** Work that's already on the site, ready to come in with one tap. */
export function PullIn({ kidId, month, found }: { kidId: string; month: string; found: Found[] }) {
  const { act, busy, why } = useAct();
  return (
    <details className={`${card} mb-7`}>
      <summary className="min-h-12 cursor-pointer px-4 py-3">{found.length} {found.length === 1 ? "piece" : "pieces"} already on the site can come in</summary>
      <div className="border-t border-[var(--color-line)] p-4">
        <ul className="space-y-2">
          {found.map((f) => (
            <li key={f.key} className="flex items-center justify-between gap-3">
              <span className="min-w-0"><span className="block truncate">{f.title}</span><span className={`text-[0.9rem] ${mute}`}>{f.from}, {dayName(f.happened_on)}</span></span>
              <button type="button" className={`${quiet} shrink-0`} disabled={busy} onClick={() => act(() => pullIn(kidId, month, [f.key]))}>Add</button>
            </li>
          ))}
        </ul>
        {found.length > 1 && <button type="button" className={`${main} mt-4`} disabled={busy} onClick={() => act(() => pullIn(kidId, month, found.map((f) => f.key)))}>{busy ? "Adding" : "Add them all"}</button>}
        <Oops why={why} />
      </div>
    </details>
  );
}
