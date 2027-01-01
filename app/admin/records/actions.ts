"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { getAllKids } from "@/lib/admin-context";
import { makeDeck, type Made } from "@/lib/records/deck";
import { describe, type Words } from "@/lib/records/draft";
import { syncItem } from "@/lib/records/drive";
import { firstDay, isDay, isMonth, isSubject } from "@/lib/records/model";
import { findWork } from "@/lib/records/pull";
import { attachFiles, db, loadItem, must, saveMonth, uploadSlots, type NewFile, type Slot } from "@/lib/records/store";
import { getAdminSession } from "@/lib/session";

type Result<T = object> = ({ ok: true } & T) | { ok: false; why: string };
const LOST = "That didn't save. Check your internet and try again.";

/** Every action here checks the sign-in itself, since anyone can call one. */
async function guarded<T extends object>(name: string, run: () => Promise<T>): Promise<Result<T>> {
  if (!(await getAdminSession())) return { ok: false, why: "You've been signed out. Reload the page and sign in." };
  try {
    return { ok: true, ...(await run()) };
  } catch (e) {
    if (e instanceof Say) return { ok: false, why: e.message };
    console.error(JSON.stringify({ scope: `records.${name}`, err: String(e) }));
    return { ok: false, why: LOST };
  }
}
/** An error meant for the person using the page. */
class Say extends Error {}

const id = z.string().uuid();
const text = (max: number) => z.string().trim().max(max);
const File = z.object({ name: z.string().max(300), mime: z.string().max(120), size: z.number().int(), poster: z.boolean().optional() });
const Fields = z.object({
  kind: z.enum(["work", "lesson"]),
  subject: z.string().refine(isSubject),
  title: text(200).min(1),
  happened_on: z.string().refine(isDay),
  did: text(600), shows: text(600), quote: text(300), body: text(40_000),
  link: text(1000).refine((s) => !s || /^https:\/\//.test(s)),
});
export type Fields = z.infer<typeof Fields>;
const parse = <T>(schema: z.ZodType<T>, v: unknown): T => {
  const r = schema.safeParse(v);
  if (r.success) return r.data;
  const at = String(r.error.issues[0]?.path[0] ?? "");
  throw new Say(at === "title" ? "Give it a name first." : at === "link" ? "Links have to start with https://." : at === "happened_on" ? "Check the date." : "Something in there is too long or missing.");
};
async function kidById(kidId: string) {
  const kid = (await getAllKids()).find((k) => k.id === kidId);
  if (!kid) throw new Error("unknown kid");
  return kid;
}
const done = () => revalidatePath("/admin/records");

export async function startUpload(kidId: string, files: NewFile[]): Promise<Result<{ slots: Slot[] }>> {
  return guarded("upload", async () => {
    await kidById(kidId);
    return { slots: await uploadSlots(kidId, z.array(File).min(1).parse(files)).catch((e: Error) => { throw new Say(e.message); }) };
  });
}

export async function addRecord(kidId: string, fields: Fields, files: (NewFile & { path: string })[]): Promise<Result<{ id: string }>> {
  return guarded("add", async () => {
    const kid = await kidById(kidId);
    const row = parse(Fields, fields);
    const sent = z.array(File.extend({ path: z.string().max(300) })).max(24).parse(files);
    const made = must(await db().from("record_items").insert({ ...row, kid_id: kid.id }).select("id").single<{ id: string }>())!;
    try {
      await attachFiles(made.id, kid.id, sent);
    } catch (e) {
      await db().from("record_items").delete().eq("id", made.id);
      throw e;
    }
    done();
    return { id: made.id };
  });
}

/** Any change puts the record back in line for Drive, then tries it right away. */
async function change(itemId: string, set: object) {
  const rows = must(await db().from("record_items").update({ ...set, updated_at: new Date().toISOString(), synced_at: null, drive_error: null }).eq("id", id.parse(itemId)).select("id"));
  if (!rows?.length) throw new Say("That one isn't here anymore. Reload the page.");
  done();
  after(() => syncItem(itemId).then(() => undefined));
}

export const saveRecord = async (itemId: string, fields: Fields) => guarded("save", async () => (await change(itemId, parse(Fields, fields)), {}));
export const pickRecord = async (itemId: string, picked: boolean) => guarded("pick", async () => (await change(itemId, { picked: picked === true }), {}));
/** Hides it and takes it out of Drive. The row and its files stay, so it can be brought back. */
export const removeRecord = async (itemId: string) => guarded("remove", async () => (await change(itemId, { deleted_at: new Date().toISOString(), picked: false }), {}));
export const restoreRecord = async (itemId: string) => guarded("restore", async () => (await change(itemId, { deleted_at: null }), {}));

export async function writeForMe(itemId: string): Promise<Result<{ words: Words }>> {
  return guarded("describe", async () => {
    const item = await loadItem(id.parse(itemId));
    if (!item) throw new Say("That one isn't here anymore. Reload the page.");
    const words = await describe(item, (await kidById(item.kid_id)).display_name).catch((e) => {
      console.error(JSON.stringify({ scope: "records.describe", err: String(e) }));
      return null;
    });
    if (!words) throw new Say("Claude couldn't write this one. Try again, or type it in.");
    return { words };
  });
}

export async function pullIn(kidId: string, month: string, keys: string[]): Promise<Result<{ count: number }>> {
  return guarded("pull", async () => {
    if (!isMonth(month)) throw new Error("bad month");
    const kid = await kidById(kidId);
    const want = new Set(z.array(z.string()).max(300).parse(keys));
    const rows = (await findWork(kid, month)).filter((f) => want.has(f.key));
    if (rows.length)
      must(await db().from("record_items").upsert(rows.map((f) => ({ kid_id: kid.id, kind: "work", subject: f.subject, title: f.title.slice(0, 200), happened_on: f.happened_on, did: f.did, body: f.body.slice(0, 40_000), link: f.link, source: f.from, source_key: f.key })), { onConflict: "kid_id,source_key", ignoreDuplicates: true }));
    done();
    return { count: rows.length };
  });
}

const NextIn = z.object({ started: text(300), focus: text(200), why: text(300), by_when: text(100) });
export async function saveNext(kidId: string, month: string, subject: string, v: z.infer<typeof NextIn>) {
  return guarded("next", async () => {
    if (!isMonth(month) || !isSubject(subject)) throw new Error("bad next");
    const kid = await kidById(kidId);
    must(await db().from("record_next").upsert({ kid_id: kid.id, month: firstDay(month), subject, ...parse(NextIn, v), updated_at: new Date().toISOString() }));
    done();
    return {};
  });
}

export async function saveSummary(kidId: string, month: string, summary: string) {
  return guarded("summary", async () => {
    await saveMonth((await kidById(kidId)).id, month, { summary: parse(text(300), summary) });
    done();
    return {};
  });
}

/** One meeting covers both kids, so the date is saved for each of them. */
export async function saveMeeting(month: string, day: string) {
  return guarded("meeting", async () => {
    if (day && !isDay(day)) throw new Say("Check the date.");
    for (const kid of await getAllKids()) await saveMonth(kid.id, month, { meeting_on: day || null });
    done();
    return {};
  });
}

export async function makeSlides(kidId: string, month: string): Promise<Made> {
  const r = await guarded("deck", async () => {
    if (!isMonth(month)) throw new Error("bad month");
    const made = await makeDeck(await kidById(kidId), month);
    if (!made.ok) throw new Say(made.why);
    done();
    return { drive: made.drive };
  });
  return r.ok || r.why !== LOST ? r : { ok: false, why: "The slides didn't get made. Try again in a minute." };
}
