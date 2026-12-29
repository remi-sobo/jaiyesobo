import { NextResponse } from "next/server";
import { checkPasscode, cleanUsername, findLogin, setPlayerCookie, USERNAME } from "@/lib/openrun/players";
import { ipFromRequest, MAX_FAILED } from "@/lib/rate-limit";
import { createServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Counts this try before the passcode is checked, so sending many guesses at
 * once doesn't get past the limit. Throws if it can't count.
 */
async function countTry(ids: string[]): Promise<boolean> {
  const supa = createServiceClient();
  const since = new Date(Date.now() - 15 * 60_000).toISOString();
  const fails = async (id: string) => {
    const { count, error } = await supa
      .from("pin_attempts")
      .select("identifier", { count: "exact", head: true })
      .eq("identifier", id)
      .eq("successful", false)
      .gte("attempted_at", since);
    if (error) throw new Error(error.message);
    return count ?? 0;
  };
  if ((await Promise.all(ids.map(fails))).some((n) => n >= MAX_FAILED)) return false;
  const { error } = await supa.from("pin_attempts").insert(ids.map((identifier) => ({ identifier, successful: false })));
  if (error) throw new Error(error.message);
  return (await Promise.all(ids.map(fails))).every((n) => n <= MAX_FAILED);
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { username?: unknown; passcode?: unknown } | null;
  const username = cleanUsername(body?.username);
  const passcode = typeof body?.passcode === "string" ? body.passcode.trim() : "";
  if (!USERNAME.test(username) || !/^\d{6}$/.test(passcode)) return NextResponse.json({ error: "wrong" }, { status: 401 });

  try {
    const ids = [`openrun:ip:${ipFromRequest(req)}`, `openrun:name:${username}`];
    if (!(await countTry(ids))) return NextResponse.json({ error: "locked_out" }, { status: 429 });
    const found = await findLogin(username);
    if (!(await checkPasscode(passcode, found?.passHash ?? null)) || !found) return NextResponse.json({ error: "wrong" }, { status: 401 });
    await createServiceClient().from("pin_attempts").delete().in("identifier", ids).eq("successful", false);
    await setPlayerCookie(found.player);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(JSON.stringify({ scope: "openrun.login", err: String(err) }));
    return NextResponse.json({ error: "failed" }, { status: 502 });
  }
}
