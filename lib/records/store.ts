import { createServiceClient } from "@/lib/supabase/server";
import { addMonths, firstDay, isMonth, lastDay, type Item, type Next } from "@/lib/records/model";

export const BUCKET = "learning-records";
export const db = createServiceClient;

/** Throws on a database error, so nothing carries on with half the facts. */
export function must<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}

export type MonthRow = { summary: string; meeting_on: string | null; deck_path: string | null; deck_link: string | null; notes_link: string | null; deck_count: number; deck_at: string | null };
const NO_MONTH: MonthRow = { summary: "", meeting_on: null, deck_path: null, deck_link: null, notes_link: null, deck_count: 0, deck_at: null };
const ITEM = "*, files:record_files(id, path, name, mime, size, poster, sort, drive_id)";

export async function loadItem(id: string): Promise<Item | null> {
  return must(await db().from("record_items").select(ITEM).eq("id", id).maybeSingle<Item>());
}

export async function loadMonth(kidId: string, month: string) {
  const supa = db();
  const nextOf = (m: string) => supa.from("record_next").select("subject, started, focus, why, by_when").eq("kid_id", kidId).eq("month", firstDay(m)).returns<Next[]>();
  const [items, next, before, row] = await Promise.all([
    supa.from("record_items").select(ITEM).eq("kid_id", kidId).is("deleted_at", null).gte("happened_on", firstDay(month)).lte("happened_on", lastDay(month)).order("happened_on", { ascending: false }).order("created_at", { ascending: false }).limit(300).returns<Item[]>(),
    nextOf(month),
    nextOf(addMonths(month, -1)),
    supa.from("record_months").select("summary, meeting_on, deck_path, deck_link, notes_link, deck_count, deck_at").eq("kid_id", kidId).eq("month", firstDay(month)).maybeSingle<MonthRow>(),
  ]);
  return { items: must(items) ?? [], next: must(next) ?? [], before: must(before) ?? [], row: must(row) ?? NO_MONTH };
}

export async function saveMonth(kidId: string, month: string, set: Partial<MonthRow>) {
  if (!isMonth(month)) throw new Error("bad month");
  must(await db().from("record_months").upsert({ kid_id: kidId, month: firstDay(month), ...set }));
}

/** The lines under each kid's name on the cover. Kept in the database because this code is public. */
export async function coverLine(kid: string): Promise<string> {
  const row = must(await db().from("app_config").select("value").eq("key", "records").maybeSingle<{ value: { cover?: Record<string, string> } }>());
  return ["Learning record", row?.value?.cover?.[kid]].filter(Boolean).join("\n");
}

/** Links to private files that work for two hours. */
export async function signed(paths: string[]): Promise<Record<string, string>> {
  const want = [...new Set(paths)];
  if (!want.length) return {};
  const rows = must(await db().storage.from(BUCKET).createSignedUrls(want, 7200)) ?? [];
  return Object.fromEntries(rows.flatMap((r) => (r.path && r.signedUrl ? [[r.path, r.signedUrl]] : [])));
}

export async function readObject(path: string): Promise<Buffer> {
  const { data, error } = await db().storage.from(BUCKET).download(path);
  if (error || !data) throw new Error(error?.message ?? `no file at ${path}`);
  return Buffer.from(await data.arrayBuffer());
}

export const MAX_FILE = 50 * 1024 * 1024;
const TYPES: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm",
  "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx", "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
};
export type NewFile = { name: string; mime: string; size: number; poster?: boolean };
export type Slot = { path: string; url: string };

/** One-time links the browser uploads straight to, so a video never has to pass through the site. */
export async function uploadSlots(kidId: string, files: NewFile[]): Promise<Slot[]> {
  if (files.length > 24) throw new Error("Add up to 12 at a time.");
  return Promise.all(
    files.map(async (f) => {
      const ext = TYPES[f.mime];
      if (!ext) throw new Error(`${f.name} isn't a kind of file this page can take. Try a photo, video, PDF or Word file.`);
      if (!(f.size > 0 && f.size <= MAX_FILE)) throw new Error(`${f.name} is too big. Each file can be up to 50 MB.`);
      const path = `work/${kidId}/${crypto.randomUUID()}.${ext}`;
      const made = must(await db().storage.from(BUCKET).createSignedUploadUrl(path));
      if (!made) throw new Error("no upload link");
      return { path, url: made.signedUrl };
    }),
  );
}

/** Attaches files that have been uploaded. Checks each one is really there. */
export async function attachFiles(itemId: string, kidId: string, files: (NewFile & { path: string })[], from = 0) {
  if (!files.length) return;
  for (const f of files) {
    if (!f.path.startsWith(`work/${kidId}/`)) throw new Error("bad path");
    must(await db().storage.from(BUCKET).info(f.path));
  }
  must(await db().from("record_files").insert(files.map((f, i) => ({ item_id: itemId, path: f.path, name: f.name.slice(0, 200), mime: f.mime, size: f.size, poster: !!f.poster, sort: from + i }))));
}
