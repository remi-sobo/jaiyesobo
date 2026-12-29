// Takes in the game's files for Open Run and makes a new version live.
// Needs a ticket: a random string whose sha256 is in openrun_tickets and hasn't expired.
// Used by scripts/publish-openrun.mjs. Deployed with verify_jwt off because the ticket is the check.
import { createClient } from "jsr:@supabase/supabase-js@2";

const hex = async (b: BufferSource) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].map((x) => x.toString(16).padStart(2, "0")).join("");
const reply = (status: number, body: unknown) => Response.json(body, { status });

Deno.serve(async (req) => {
  const supa = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const ticket = req.headers.get("x-openrun-ticket") ?? "";
  const { data: ok } = await supa
    .from("openrun_tickets")
    .select("hash")
    .eq("hash", await hex(new TextEncoder().encode(ticket)))
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (ticket.length < 32 || !ok) return reply(401, { error: "bad ticket" });
  if (req.method !== "POST") return reply(405, { error: "POST only" });

  const bucket = supa.storage.from("openrun");
  const url = new URL(req.url);
  const want = url.searchParams.get("file");
  if (want) {
    const bytes = await req.arrayBuffer();
    if (bytes.byteLength > 20_000_000) return reply(413, { error: "too big" });
    if ((await hex(bytes)) !== want) return reply(400, { error: "hash does not match" });
    const { error } = await bucket.upload(`files/${want}`, bytes, { contentType: "application/octet-stream", upsert: true });
    return error ? reply(500, { error: error.message }) : reply(200, { ok: true });
  }

  const { files, note, check } = await req.json();
  const have = new Set<string>();
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await bucket.list("files", { limit: 1000, offset });
    if (error) return reply(500, { error: error.message });
    data.forEach((f) => have.add(f.name));
    if (data.length < 1000) break;
  }
  const missing = Object.values(files as Record<string, { h: string }>).map((f) => f.h).filter((h) => !have.has(h));
  if (check || missing.length) return reply(check ? 200 : 409, { missing });
  if (!files["index.html"]) return reply(400, { error: "no index.html" });
  const { data, error } = await supa.from("openrun_releases").insert({ files, note }).select("id").single();
  return error ? reply(500, { error: error.message }) : reply(200, { release: data.id });
});
