"use client";

import { useActionState } from "react";
import { playerAction } from "@/app/admin/openrun/actions";

export type AdminPlayer = {
  id: string;
  username: string;
  name: string;
  kind: "jaiye" | "grownup" | "friend";
  active: boolean;
  parent_ok_at: string | null;
  last_seen_at: string | null;
  hasPasscode: boolean;
};

const field = "mt-1 w-full rounded-md border border-[var(--color-line)] bg-transparent px-3 py-2";
const button = "rounded-md border border-[var(--color-line)] px-3 py-2 text-sm hover:border-[var(--color-red)] disabled:opacity-50";
const day = (v: string) => new Date(v).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Los_Angeles" });

export default function PlayerList({ players }: { players: AdminPlayer[] }) {
  const [result, act, busy] = useActionState(playerAction, null);
  return (
    <>
      <p role="status" className={`mt-6 min-h-6 font-semibold ${result && !result.ok ? "text-[var(--color-red)]" : ""}`}>{result?.message}</p>
      <ul className="mt-4 divide-y divide-[var(--color-line)] border-y border-[var(--color-line)]">
        {players.map((p) => (
          <li key={p.id} className="py-4">
            <div className="font-semibold">
              {p.name} <span className="font-normal text-[var(--color-warm-mute)]">({p.username})</span>
            </div>
            <div className="text-sm text-[var(--color-warm-mute)]">
              {[
                p.active ? null : "Switched off",
                p.kind === "jaiye" ? (p.hasPasscode ? "PIN or passcode" : "Uses his PIN") : null,
                p.parent_ok_at ? `Parent said yes, ${day(p.parent_ok_at)}` : null,
                p.last_seen_at ? `Last played ${day(p.last_seen_at)}` : "Hasn't played yet",
              ].filter(Boolean).join(" · ")}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <form action={act}>
                <input type="hidden" name="id" value={p.id} />
                <button name="what" value="passcode" disabled={busy} className={button}>{p.hasPasscode ? "New passcode" : "Make a passcode"}</button>
              </form>
              {p.kind !== "jaiye" && (
                <>
                  <form action={act}>
                    <input type="hidden" name="id" value={p.id} />
                    <button name="what" value={p.active ? "off" : "on"} disabled={busy} className={button}>{p.active ? "Switch off" : "Switch on"}</button>
                  </form>
                  <details>
                    <summary className={`${button} cursor-pointer list-none`}>Delete</summary>
                    <form action={act} className="mt-2 flex gap-2">
                      <input type="hidden" name="id" value={p.id} />
                      <input name="confirm" aria-label={`Type ${p.username} to delete`} placeholder={`Type ${p.username}`} autoComplete="off" className="rounded-md border border-[var(--color-line)] bg-transparent px-3 py-2 text-sm" />
                      <button name="what" value="delete" disabled={busy} className={button}>Delete for good</button>
                    </form>
                  </details>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>

      <form action={act} className="mt-10 space-y-4">
        <h2 className="font-[family-name:var(--font-fraunces)] text-xl font-semibold">Add a player</h2>
        <label className="block text-sm">
          Name in the game (a first name or nickname, never a full name)
          <input name="name" required minLength={2} maxLength={20} autoComplete="off" className={field} />
        </label>
        <label className="block text-sm">
          Username
          <input name="username" required pattern="[A-Za-z0-9]{2,16}" title="2 to 16 letters and numbers" maxLength={16} autoComplete="off" autoCapitalize="none" className={field} />
        </label>
        <label className="block text-sm">
          Who they are
          <select name="kind" className={field}>
            <option value="friend">A friend of Jaiye&apos;s</option>
            <option value="grownup">A grown-up in the family</option>
          </select>
        </label>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" name="parent_ok" className="mt-1" />
          Their parent said yes (needed for friends)
        </label>
        <button name="what" value="add" disabled={busy} className={button}>Add and make a passcode</button>
      </form>
    </>
  );
}
