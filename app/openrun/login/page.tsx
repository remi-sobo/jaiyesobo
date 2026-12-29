import type { Metadata } from "next";
import LoginForm from "@/components/openrun/login-form";
import { getPlayer } from "@/lib/openrun/players";

export const metadata: Metadata = {
  title: "Open Run",
  robots: { index: false, follow: false, nocache: true },
};

export const dynamic = "force-dynamic";

export default async function OpenRunLogin() {
  const player = await getPlayer().catch(() => null);
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-[340px]">
        <h1 className="font-[family-name:var(--font-fraunces)] text-4xl font-black tracking-tight">
          Open Run<span className="italic font-normal text-[var(--color-red)]">.</span>
        </h1>
        {/* Plain links: the game is sent by a route handler, not a page, so <Link> can't open it. */}
        {player && (
          // eslint-disable-next-line @next/next/no-html-link-for-pages
          <a href="/openrun" className="mt-6 block rounded-md bg-[var(--color-red)] px-4 py-3 text-center font-semibold text-white">
            Keep playing as {player.name}
          </a>
        )}
        <LoginForm />
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/me/openrun" className="mt-6 block text-center text-sm underline underline-offset-4">
          Jaiye, use your PIN
        </a>
      </div>
    </main>
  );
}
