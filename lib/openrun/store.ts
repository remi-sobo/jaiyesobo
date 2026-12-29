import { createServiceClient } from "@/lib/supabase/server";

/** One stored file: h is the sha256 of the stored bytes, gz says they're gzipped. */
export type GameFile = { h: string; gz: boolean; type: string };
export type Release = { id: number; files: Record<string, GameFile> };

const BUCKET = "openrun";
const TTL_MS = 30_000;
let cached: { at: number; release: Release } | null = null;

/** The live version of the game. Kept for 30 seconds so one page load doesn't ask 40 times. */
export async function liveRelease(fresh = false): Promise<Release | null> {
  if (!fresh && cached && Date.now() - cached.at < TTL_MS) return cached.release;
  const { data, error } = await createServiceClient()
    .from("openrun_releases")
    .select("id, files")
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  cached = { at: Date.now(), release: data as Release };
  return cached.release;
}

export async function readFile(hash: string): Promise<Uint8Array<ArrayBuffer>> {
  const { data, error } = await createServiceClient().storage.from(BUCKET).download(`files/${hash}`);
  if (error || !data) throw new Error(error?.message ?? "missing file");
  return new Uint8Array(await data.arrayBuffer());
}

/** Reads a Range header. null means send it all, "bad" means it can't be satisfied. */
export function parseRange(header: string | null, size: number): { start: number; end: number } | "bad" | null {
  const m = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return start > end || start >= size ? "bad" : { start, end };
}

/** Points the page at its files and adds the script that connects it to this site. */
export function preparePage(html: string, release: Release, shim: string, base = "/me/openrun/"): string {
  if (!html.includes("<head>")) throw new Error("index.html has no <head>, so saving can't be added");
  const withVersions = html.replace(/(src|href)="([\w./-]+)"/g, (all, attr, name) => {
    const f = release.files[name];
    return f ? `${attr}="${name}?v=${f.h}"` : all;
  });
  return withVersions.replace(
    /<head>/,
    () => `<head><base href="${base}"><meta name="robots" content="noindex,nofollow"><script>${shim}</script>`
  );
}
