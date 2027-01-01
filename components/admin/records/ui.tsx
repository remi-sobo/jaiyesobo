"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export const serif = "font-[family-name:var(--font-fraunces)]";
export const mute = "text-[var(--color-warm-mute)]";
export const field = "w-full min-h-11 rounded-md border border-[var(--color-line-strong)] bg-[var(--color-warm-surface)] px-3 py-2.5 text-base text-[var(--color-bone)] placeholder:text-[var(--color-warm-mute)]";
export const main = "flex min-h-12 items-center justify-center gap-2 rounded-md bg-[var(--color-red)] px-5 text-base font-semibold text-white disabled:opacity-60";
export const quiet = "flex min-h-11 items-center justify-center rounded-md border border-[var(--color-line-strong)] px-4 text-[0.95rem] disabled:opacity-60";
export const card = "rounded-lg border border-[var(--color-line)] bg-[var(--color-warm-surface)]";

type Answer = { ok: true } | { ok: false; why: string };

/** Runs a server action, keeps the button busy until the page has the new facts, and holds what went wrong. */
export function useAct() {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [why, setWhy] = useState("");
  const act = <T extends Answer>(run: () => Promise<T>, then?: (r: Extract<T, { ok: true }>) => void) =>
    start(async () => {
      setWhy("");
      try {
        const r = await run();
        if (!r.ok) return setWhy(r.why);
        then?.(r as Extract<T, { ok: true }>);
        router.refresh();
      } catch {
        setWhy("That didn't go through. Check your internet and try again.");
      }
    });
  return { act, busy, why, setWhy };
}

export const Oops = ({ why }: { why: string }) => (why ? <p role="alert" className="mt-3 rounded-md border border-[var(--color-red)] px-3 py-2 text-[0.95rem]">{why}</p> : null);

export function Labeled({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[0.95rem] font-medium">{label}{hint && <span className={`font-normal ${mute}`}> {hint}</span>}</span>
      {children}
    </label>
  );
}
