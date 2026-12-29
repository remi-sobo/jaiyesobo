import { NextResponse } from "next/server";
import { getPlayer } from "@/lib/openrun/players";
import { serveGame } from "@/lib/openrun/serve";
import { openrunShim } from "@/lib/openrun/shim";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

type Ctx = { params: Promise<{ path?: string[] }> };

/** Open Run for everyone Remi has let in. Every file is checked, not only the page. */
export async function GET(req: Request, { params }: Ctx) {
  const name = ((await params).path ?? []).join("/");
  const player = await getPlayer(!name).catch(() => null);
  if (!player) {
    if (name) return new NextResponse("Locked", { status: 401 });
    return new NextResponse(null, { status: 307, headers: { Location: "/openrun/login", "Cache-Control": "no-store" } });
  }
  return serveGame(req, name, {
    base: "/openrun/",
    // The songs are licensed for Remi's own family, so friends play without them for now.
    songs: player.kind !== "friend",
    shim: openrunShim({
      api: "/api/openrun/",
      lock: "/openrun/login",
      lockText: "sign in again",
      player: { id: player.id, name: player.name, kind: player.kind },
    }),
  });
}
