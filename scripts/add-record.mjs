// Adds something Claude made to the learning records, or uploads the slide pictures.
//
//   RECORDS_TICKET=... node scripts/add-record.mjs record.json file1.pdf file2.jpg
//   RECORDS_TICKET=... node scripts/add-record.mjs --art folder-of-pictures
//
// record.json: { kid, key, kind: "work" | "lesson", subject, title, happened_on, did, shows, body }
// SITE defaults to https://jaiyesobo.com. See app/api/records/import/route.ts for the ticket.
import fs from "node:fs";
import path from "node:path";

const SITE = process.env.SITE ?? "https://jaiyesobo.com";
const TYPES = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4", pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation" };
const mime = (f) => TYPES[path.extname(f).slice(1).toLowerCase()] ?? "application/octet-stream";

async function ask(body) {
  const r = await fetch(`${SITE}/api/records/import`, { method: "POST", headers: { "content-type": "application/json", "x-ticket": process.env.RECORDS_TICKET ?? "" }, body: JSON.stringify(body) });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${r.status} ${JSON.stringify(out)}`);
  return out;
}
async function send(url, file) {
  const r = await fetch(url, { method: "PUT", headers: { "content-type": mime(file), "x-upsert": "true" }, body: fs.readFileSync(file) });
  if (!r.ok) throw new Error(`${path.basename(file)}: ${r.status} ${await r.text()}`);
}

const [first, ...files] = process.argv.slice(2);
if (first === "--art") {
  for (const name of fs.readdirSync(files[0])) {
    try {
      await send((await ask({ do: "art", name })).url, path.join(files[0], name));
      console.log("sent", name);
    } catch (e) {
      if (!String(e).includes("not a slide picture")) throw e;
    }
  }
} else {
  const record = JSON.parse(fs.readFileSync(first, "utf8"));
  const list = files.map((f) => ({ name: path.basename(f), mime: mime(f), size: fs.statSync(f).size }));
  const slots = list.length ? (await ask({ do: "slots", kid: record.kid, files: list })).slots : [];
  for (const [i, s] of slots.entries()) await send(s.url, files[i]);
  console.log(await ask({ do: "add", ...record, files: list.map((f, i) => ({ ...f, path: slots[i].path })) }));
}
