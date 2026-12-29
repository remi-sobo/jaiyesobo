import { NextResponse } from "next/server";
import { getKidSession } from "@/lib/session";
import { jaiyePlayer, setPlayerCookie } from "@/lib/openrun/players";
import { serveGame } from "@/lib/openrun/serve";
import { OPENRUN_SHIM } from "@/lib/openrun/shim";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

type Ctx = { params: Promise<{ path?: string[] }> };

const go = (to: string) => new NextResponse(null, { status: 307, headers: { Location: to, "Cache-Control": "no-store" } });

/** Jaiye's way in with his PIN. It signs him in as himself and sends him to the shared address. */
export async function GET(req: Request, { params }: Ctx) {
  const name = ((await params).path ?? []).join("/");
  if (!(await getKidSession())) return name ? new NextResponse("Locked", { status: 401 }) : go("/me/lock?next=/me/openrun");
  if (!name) {
    const jaiye = await jaiyePlayer().catch(() => null);
    if (jaiye) {
      await setPlayerCookie(jaiye);
      return go("/openrun");
    }
  }
  // Pages opened before the move keep loading from here.
  return serveGame(req, name, { base: "/me/openrun/", shim: OPENRUN_SHIM, songs: true });
}
