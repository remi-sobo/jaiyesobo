// Puts a folder of Open Run game files on the site. No site deploy needed.
//   node scripts/publish-openrun.mjs <game folder> "what changed"
// Reads OPENRUN_TICKET (make one with the SQL below) and OPENRUN_UPLOAD_URL
// (https://<project>.supabase.co/functions/v1/openrun-upload).
//   insert into openrun_tickets values (encode(sha256('<ticket>'::bytea),'hex'), now() + interval '20 minutes');
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".mp3": "audio/mpeg" };

export function pack(dir) {
  const files = {}, bytes = {};
  for (const e of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!e.isFile()) continue;
    const full = path.join(e.parentPath, e.name), type = TYPES[path.extname(e.name)];
    if (!type) throw new Error(`Don't know what kind of file ${e.name} is`);
    const gz = !type.startsWith("audio"), raw = fs.readFileSync(full), out = gz ? zlib.gzipSync(raw, { level: 9 }) : raw;
    const h = crypto.createHash("sha256").update(out).digest("hex");
    files[path.relative(dir, full).split(path.sep).join("/")] = { h, gz, type };
    bytes[h] = out;
  }
  return { files, bytes };
}

async function main() {
  const [dir, note] = process.argv.slice(2), { OPENRUN_TICKET: ticket, OPENRUN_UPLOAD_URL: url } = process.env;
  if (!dir || !note || !ticket || !url) throw new Error("Need a folder, a note, OPENRUN_TICKET and OPENRUN_UPLOAD_URL");
  const send = async (q, body) => {
    const r = await fetch(url + q, { method: "POST", headers: { "x-openrun-ticket": ticket }, body });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`${r.status} ${JSON.stringify(j)}`);
    return j;
  };
  if (!fs.readFileSync(path.join(dir, "index.html"), "utf8").includes("<head>")) throw new Error("index.html needs a <head>");
  const { files, bytes } = pack(dir);
  const { missing } = await send("", JSON.stringify({ files, check: true }));
  console.log(`${Object.keys(files).length} files, ${missing.length} new`);
  const todo = [...new Set(missing)];
  await Promise.all([1, 2, 3, 4].map(async () => { for (let h; (h = todo.pop()); ) await send(`?file=${h}`, bytes[h]); }));
  console.log(await send("", JSON.stringify({ files, note })));
}
if (process.argv[1]?.endsWith("publish-openrun.mjs")) await main();
