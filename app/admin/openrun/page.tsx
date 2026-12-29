import type { Metadata } from "next";
import PlayerList, { type AdminPlayer } from "@/components/admin/openrun/player-list";
import { requireAdmin } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Open Run · Sobo", robots: { index: false, follow: false } };

export default async function OpenRunAdmin() {
  await requireAdmin("/admin/openrun");
  const { data, error } = await createServiceClient()
    .from("openrun_players")
    .select("id, username, name, kind, active, parent_ok_at, last_seen_at, pass_hash")
    .order("created_at");
  const players: AdminPlayer[] = (data ?? []).map(({ pass_hash, ...p }) => ({ ...p, hasPasscode: !!pass_hash }));
  return (
    <main className="mx-auto max-w-[640px] px-4 py-8 pb-24">
      <h1 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-[-0.02em]">
        Open Run players<span className="italic font-normal text-[var(--color-red)]">.</span>
      </h1>
      <p className="mt-2 text-sm text-[var(--color-warm-mute)]">They play at jaiyesobo.com/openrun. Only people you add here can get in.</p>
      {error ? <p className="mt-6">The list didn&apos;t load. Reload the page.</p> : <PlayerList players={players} />}
    </main>
  );
}
