"use client";

import type { Fields } from "@/app/admin/records/actions";
import { SUBJECTS } from "@/lib/records/model";
import { field, Labeled, mute } from "./ui";

/** The subject, as big buttons. */
export function SubjectPicker({ value, onPick }: { value: string; onPick: (s: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[0.95rem] font-medium">Subject</legend>
      <div className="flex flex-wrap gap-2">
        {SUBJECTS.map((s) => (
          <button key={s.key} type="button" aria-pressed={value === s.key} onClick={() => onPick(s.key)} className={`min-h-11 rounded-full border px-4 text-[0.95rem] ${value === s.key ? "border-[var(--color-bone)] bg-[var(--color-bone)] font-semibold text-black" : "border-[var(--color-line-strong)]"}`}>
            {s.name}
          </button>
        ))}
      </div>
      {value === "faith" && <p className={`mt-2 text-[0.9rem] ${mute}`}>Charter schools usually can&apos;t count religious work, so you may want to leave these out of Drive.</p>}
    </fieldset>
  );
}

export function MoreFields({ kid, v, set }: { kid: string; v: Fields; set: (p: Partial<Fields>) => void }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Labeled label="Date"><input type="date" required className={field} value={v.happened_on} onChange={(e) => set({ happened_on: e.target.value })} /></Labeled>
        <Labeled label="What is it?">
          <select className={field} value={v.kind} onChange={(e) => set({ kind: e.target.value as Fields["kind"] })}>
            <option value="work">Something {kid} made or did</option>
            <option value="lesson">A lesson we taught</option>
          </select>
        </Labeled>
      </div>
      <Labeled label="What this shows" hint="(the skill, for the teacher)"><textarea rows={2} maxLength={600} className={field} value={v.shows} onChange={(e) => set({ shows: e.target.value })} /></Labeled>
      <Labeled label={`Something ${kid} said about it`}><input maxLength={300} className={field} value={v.quote} onChange={(e) => set({ quote: e.target.value })} /></Labeled>
      <Labeled label="The writing" hint="(if it's a story, letter or report)"><textarea rows={4} maxLength={40000} className={field} value={v.body} onChange={(e) => set({ body: e.target.value })} /></Labeled>
      <Labeled label="Link"><input type="url" inputMode="url" placeholder="https://" maxLength={1000} className={field} value={v.link} onChange={(e) => set({ link: e.target.value })} /></Labeled>
    </div>
  );
}
