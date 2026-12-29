"use client";

import { useState } from "react";

const field =
  "mt-1 w-full rounded-md border border-[var(--color-line)] bg-transparent px-3 py-3 text-lg outline-none focus:border-[var(--color-red)]";

export default function LoginForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    const r = await fetch("/api/openrun/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: f.get("username"), passcode: f.get("passcode") }),
    }).catch(() => null);
    if (r?.ok) {
      // The game is a plain page, not part of this app, so it needs a real page load.
      window.location.href = "/openrun";
      return;
    }
    setBusy(false);
    setError(
      r?.status === 401
        ? "That username and passcode don't match."
        : r?.status === 429
          ? "Too many tries. Wait 15 minutes, then try again."
          : "That didn't go through. Try again."
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <label className="block text-sm">
        Username
        <input name="username" required autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={16} className={field} />
      </label>
      <label className="block text-sm">
        Passcode
        <input name="passcode" type="password" required autoComplete="current-password" inputMode="numeric" pattern="[0-9]{6}" title="6 numbers" maxLength={6} className={field} />
      </label>
      <p role="alert" className="min-h-5 text-sm text-[var(--color-red)]">{error}</p>
      <button disabled={busy} className="w-full rounded-md border border-current px-4 py-3 font-semibold disabled:opacity-50">
        {busy ? "Signing in" : "Play"}
      </button>
    </form>
  );
}
