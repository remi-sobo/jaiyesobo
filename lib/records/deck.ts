import sharp from "sharp";
import { getDriveClient } from "@/lib/google/drive";
import { ART, stillPath } from "@/lib/records/art";
import { talkingNotes } from "@/lib/records/draft";
import { DOC, ensureFolder, esc, paras, putFile, SLIDES, syncItem } from "@/lib/records/drive";
import { buildDeck, monthName, monthPath, firstDay, type Item, type Slide } from "@/lib/records/model";
import { renderPptx, type Pic } from "@/lib/records/pptx";
import { BUCKET, coverLine, db, loadMonth, must, readObject, saveMonth } from "@/lib/records/store";

const PPTX = "application/vnd.openxmlformats-officedocument.presentationml.presentation";

async function photo(path: string): Promise<Pic | null> {
  try {
    const { data, info } = await sharp(await readObject(path)).rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).flatten({ background: "#ffffff" }).jpeg({ quality: 85 }).toBuffer({ resolveWithObject: true });
    return { data, w: info.width, h: info.height };
  } catch (e) {
    console.error(JSON.stringify({ scope: "records.photo", path, err: String(e) }));
    return null;
  }
}

const label = (s: Slide) => (s.t === "work" ? s.title : s.t === "subject" ? s.subject : s.t === "next" ? `${s.subject}: what's next` : s.t === "cover" ? "Hello" : s.t === "glance" ? "This month" : "The end");
/** Big type with room between, since a kid reads this from the table. */
export const notesHtml = (title: string, slides: Slide[]) =>
  `<html><body><h1>${esc(title)}</h1>${slides.map((s, i) => `<h2>${i + 1}. ${esc(label(s))}</h2><div style="font-size:16pt;line-height:1.5">${paras(s.say)}</div>`).join("")}</body></html>`;

export type Made = { ok: true; drive: boolean } | { ok: false; why: string };

/** Makes the month's slides and talking notes. Always new files, so nobody's edits to an older one are lost. */
export async function makeDeck(kid: { id: string; display_name: string }, month: string): Promise<Made> {
  // The slides link to videos and papers in Drive, so those go up first.
  const late = (i: Item) => i.picked && !i.synced_at;
  for (const i of (await loadMonth(kid.id, month)).items) if (late(i)) await syncItem(i.id);
  // One that's already on its way is someone else's to finish, so give it a minute.
  let data = await loadMonth(kid.id, month);
  for (const stop = Date.now() + 60_000; data.items.some((i) => late(i) && !i.drive_error) && Date.now() < stop; data = await loadMonth(kid.id, month)) await new Promise((r) => setTimeout(r, 3000));
  if (data.items.some((i) => late(i) && !i.drive_error)) return { ok: false, why: "Some of what you picked is still going to Drive. Try again in a minute." };

  const { items, next, before, row } = data;
  const picked = items.filter((i) => i.picked);
  if (!picked.length) return { ok: false, why: "Pick at least one piece first." };
  const line = await coverLine(kid.display_name);
  const plain = buildDeck({ kid: kid.display_name, month, line, summary: row.summary, items, next, before });
  const words = await talkingNotes(plain, kid.display_name, line);
  const slides = plain.map((s, i) => ({ ...s, say: words[i] }));
  const title = `${kid.display_name} ${monthName(month)}`;
  const pptx = await renderPptx(slides, { title, photo });

  const at = new Date();
  const path = `decks/${kid.id}/${month}/${at.getTime()}`;
  const store = db().storage.from(BUCKET);
  must(await store.upload(`${path}.pptx`, pptx, { contentType: PPTX }));
  must(await store.upload(`${path}.json`, JSON.stringify(slides), { contentType: "application/json" }));

  const links = { deck_link: null as string | null, notes_link: null as string | null };
  try {
    const drive = await getDriveClient();
    const folder = await ensureFolder(drive, monthPath(kid.display_name, firstDay(month)));
    const again = row.deck_count ? ` (version ${row.deck_count + 1})` : "";
    links.deck_link = (await putFile(drive, folder, `${title} slides${again}`, PPTX, pptx, SLIDES)).link;
    links.notes_link = (await putFile(drive, folder, `${title} talking notes${again}`, "text/html", Buffer.from(notesHtml(`${title}: what to say`, slides)), DOC)).link;
  } catch (e) {
    console.error(JSON.stringify({ scope: "records.deck", kid: kid.id, month, err: String(e) }));
  }
  await saveMonth(kid.id, month, { deck_path: path, ...links, deck_count: row.deck_count + 1, deck_at: at.toISOString() });
  return { ok: true, drive: !!(links.deck_link && links.notes_link) };
}

export const artPaths = Object.keys(ART).map((k) => stillPath(k as keyof typeof ART));
