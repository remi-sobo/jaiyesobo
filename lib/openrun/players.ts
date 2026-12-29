import crypto from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { createServiceClient } from "@/lib/supabase/server";

/**
 * Who's playing Open Run. Jaiye gets the full game with his schoolwork.
 * Friends and grown-ups get the same game with short challenges instead.
 */
export type Player = { id: string; username: string; name: string; kind: "jaiye" | "grownup" | "friend"; epoch: number };

const COOKIE = "openrun_player";
// Jaiye's lasts as long as his PIN does.
const maxAge = (kind: Player["kind"]) => 60 * 60 * 24 * (kind === "jaiye" ? 7 : 30);
const COLS = "id, username, name, kind, epoch, active, pass_hash";
type Row = Player & { active: boolean; pass_hash: string | null };

const scrypt = promisify(crypto.scrypt) as (p: string, s: string, n: number) => Promise<Buffer>;

export async function hashPasscode(code: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}.${(await scrypt(code, salt, 32)).toString("hex")}`;
}

export async function checkPasscode(code: string, stored: string | null): Promise<boolean> {
  // Somebody who isn't on the list takes as long as somebody who is.
  const [salt, hash] = (stored ?? `${"0".repeat(32)}.${"0".repeat(64)}`).split(".");
  const same = crypto.timingSafeEqual(await scrypt(code, salt, 32), Buffer.from(hash, "hex"));
  return same && stored !== null;
}

export const newPasscode = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
export const cleanUsername = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase() : "");
export const USERNAME = /^[a-z0-9]{2,16}$/;

function sign(payload: string) {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET not set");
  return crypto.createHmac("sha256", s).update(`openrun:${payload}`).digest("hex");
}

export function makeToken(p: Pick<Player, "id" | "epoch" | "kind">, now = Date.now()): string {
  const payload = `${p.id}.${p.epoch}.${now + maxAge(p.kind) * 1000}`;
  return `${payload}.${sign(payload)}`;
}

export function readToken(token: string | undefined, now = Date.now()): { id: string; epoch: number } | null {
  const parts = token?.split(".") ?? [];
  if (parts.length !== 4) return null;
  const [id, epoch, expires, sig] = parts;
  const good = Buffer.from(sign(`${id}.${epoch}.${expires}`));
  const got = Buffer.from(sig);
  if (got.length !== good.length || !crypto.timingSafeEqual(got, good) || !(Number(expires) > now)) return null;
  return { id, epoch: Number(epoch) };
}

export async function setPlayerCookie(p: Player) {
  (await cookies()).set(COOKIE, makeToken(p), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: maxAge(p.kind),
  });
}

export async function clearPlayerCookie() {
  (await cookies()).delete(COOKIE);
}

// One page load asks for about 40 files. Remember the answer briefly so it isn't 40 lookups.
const seen = new Map<string, { at: number; player: Player | null }>();
const TTL_MS = 20_000;

/** The player signed in on this browser. A changed passcode or a switched-off player signs them out. */
export async function getPlayer(fresh = true): Promise<Player | null> {
  const t = readToken((await cookies()).get(COOKIE)?.value);
  if (!t) return null;
  const key = `${t.id}.${t.epoch}`;
  const hit = seen.get(key);
  if (!fresh && hit && Date.now() - hit.at < TTL_MS) return hit.player;
  const { data, error } = await createServiceClient().from("openrun_players").select(COLS).eq("id", t.id).maybeSingle<Row>();
  if (error) throw new Error(error.message);
  const player = data && data.active && data.epoch === t.epoch ? toPlayer(data) : null;
  if (seen.size > 500) seen.clear();
  seen.set(key, { at: Date.now(), player });
  return player;
}

/** The page says who it was opened as, so a page left open never saves into the next person's game. */
export async function getPagePlayer(req: Request): Promise<Player | null> {
  const p = await getPlayer();
  return p && req.headers.get("x-openrun-player") === p.id ? p : null;
}

const toPlayer = ({ id, username, name, kind, epoch }: Row): Player => ({ id, username, name, kind, epoch });

export async function findLogin(username: string): Promise<{ player: Player; passHash: string | null } | null> {
  const { data, error } = await createServiceClient()
    .from("openrun_players")
    .select(COLS)
    .eq("username", username)
    .eq("active", true)
    .maybeSingle<Row>();
  if (error) throw new Error(error.message);
  return data ? { player: toPlayer(data), passHash: data.pass_hash } : null;
}

/** Jaiye's own row, for when he comes in with his PIN. null if the table isn't there yet. */
export async function jaiyePlayer(): Promise<Player | null> {
  const { data } = await createServiceClient().from("openrun_players").select(COLS).eq("kind", "jaiye").eq("active", true).maybeSingle<Row>();
  return data ? toPlayer(data) : null;
}
