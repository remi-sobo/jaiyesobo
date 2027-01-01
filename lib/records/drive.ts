import crypto from "node:crypto";
import { Readable } from "node:stream";
import type { drive_v3 } from "googleapis";
import { getDriveClient, hasDriveConnection } from "@/lib/google/drive";
import { folderPath, type Item } from "@/lib/records/model";
import { BUCKET, db, loadItem, must } from "@/lib/records/store";

const FOLDER = "application/vnd.google-apps.folder";
export const DOC = "application/vnd.google-apps.document";
export const SLIDES = "application/vnd.google-apps.presentation";

const status = (e: unknown) => Number((e as { code?: unknown; status?: unknown })?.code ?? (e as { status?: unknown })?.status) || 0;
const signedOut = (e: unknown) => /invalid_grant|not connected|No refresh token|unauthorized_client|insufficient/i.test(String(e)) || status(e) === 401;

/** "ok", "reconnect" when Google wants a parent to sign in again, or "down" when it just didn't answer. */
export async function driveState(): Promise<"ok" | "reconnect" | "down"> {
  try {
    if (!(await hasDriveConnection())) return "reconnect";
    await (await getDriveClient()).about.get({ fields: "user(emailAddress)" }, { timeout: 6000 });
    return "ok";
  } catch (e) {
    return signedOut(e) ? "reconnect" : "down";
  }
}

const plain = (e: unknown) =>
  signedOut(e) ? "Google Drive needs to be reconnected." : e instanceof FolderMissing ? e.message : "Google Drive didn't take this one. It will try again tonight.";
class FolderMissing extends Error {}

/**
 * Finds the folder at this path, making any part that isn't there. The site can
 * only see folders it made or was told about, so known ones are in
 * record_folders, and it never guesses at a school year it wasn't given.
 */
export async function ensureFolder(drive: drive_v3.Drive, path: string[]): Promise<string> {
  const supa = db();
  let parent = "";
  for (let i = 0; i < path.length; i++) {
    const key = path.slice(0, i + 1).join("/");
    const row = must(await supa.from("record_folders").select("drive_id, made").eq("path", key).maybeSingle<{ drive_id: string; made: boolean }>());
    if (row?.made && (await isGone(drive, row.drive_id))) {
      // Someone threw the folder away. Forget it and everything in it, and make a new one.
      must(await supa.from("record_folders").delete().eq("path", key));
      must(await supa.from("record_folders").delete().like("path", `${key}/%`));
    } else if (row) {
      parent = row.drive_id;
      continue;
    }
    if (!parent) throw new FolderMissing(`There's no Drive folder set up for the ${path[0]} school year yet.`);
    const made = await drive.files.create({ requestBody: { name: path[i], mimeType: FOLDER, parents: [parent] }, fields: "id" });
    if (!made.data.id) throw new Error("Drive made no folder");
    // If another save made the same folder a moment ago, use that one and drop ours.
    const { error } = await supa.from("record_folders").insert({ path: key, drive_id: made.data.id });
    if (error) {
      const first = must(await supa.from("record_folders").select("drive_id").eq("path", key).maybeSingle<{ drive_id: string }>());
      if (!first) throw new Error(error.message);
      await trash(drive, made.data.id);
      parent = first.drive_id;
    } else parent = made.data.id;
  }
  return parent;
}

async function isGone(drive: drive_v3.Drive, id: string): Promise<boolean> {
  try {
    return !!(await drive.files.get({ fileId: id, fields: "trashed" })).data.trashed;
  } catch (e) {
    if (status(e) === 404) return true;
    throw e;
  }
}

/** Puts a file in Drive's trash, where it can be brought back for 30 days. */
async function trash(drive: drive_v3.Drive, id: string) {
  try {
    await drive.files.update({ fileId: id, requestBody: { trashed: true } });
  } catch (e) {
    if (status(e) !== 404) throw e;
  }
}

export async function putFile(drive: drive_v3.Drive, folder: string, name: string, from: string, body: Buffer | Readable, as?: string, tag?: Record<string, string>) {
  const made = await drive.files.create({
    requestBody: { name, parents: [folder], ...(as ? { mimeType: as } : {}), ...(tag ? { appProperties: tag } : {}) },
    media: { mimeType: from, body: Buffer.isBuffer(body) ? Readable.from([body]) : body },
    fields: "id, webViewLink",
  });
  if (!made.data.id) throw new Error("Drive upload returned no id");
  return { id: made.data.id, link: made.data.webViewLink ?? `https://drive.google.com/open?id=${made.data.id}` };
}

/**
 * What's in Drive with this tag. Each copy carries its record's id, so one that
 * went up just as the connection dropped is still found, not sent twice.
 */
async function tagged(drive: drive_v3.Drive, key: "item" | "part", value: string): Promise<string[]> {
  const r = await drive.files.list({ q: `appProperties has { key='${key}' and value='${value}' } and trashed=false`, fields: "files(id)", pageSize: 100 });
  return (r.data.files ?? []).flatMap((f) => (f.id ? [f.id] : []));
}

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const paras = (s: string) => s.trim().split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
const html = (i: Item) =>
  Buffer.from(`<html><body><h1>${esc(i.title)}</h1>${i.did ? paras(i.did) : ""}${i.shows ? `<h3>What this shows</h3>${paras(i.shows)}` : ""}<hr>${paras(i.body)}</body></html>`);
const safeName = (s: string) => s.replace(/[\\/:*?"<>|\s]+/g, " ").trim().slice(0, 120);

/**
 * Makes Drive match one record: picked goes in, and not picked or deleted comes
 * out. Safe to run again at any time. Returns false if it still needs doing.
 */
export async function syncItem(id: string): Promise<boolean> {
  // A tap while it was working means there's more to do, so look again before leaving.
  for (let n = 0; n < 4; n++) {
    const r = await syncOnce(id);
    if (r !== "changed") return r === "done";
  }
  return false;
}

async function syncOnce(id: string): Promise<"done" | "changed" | "no"> {
  const supa = db();
  const stale = new Date(Date.now() - 6 * 60_000).toISOString();
  const claimed = must(await supa.from("record_items").update({ claimed_at: new Date().toISOString(), tried_at: new Date().toISOString() }).eq("id", id).or(`claimed_at.is.null,claimed_at.lt.${stale}`).select("id"));
  if (!claimed?.length) return "no";
  try {
    const item = await loadItem(id);
    if (!item) return "done";
    const wanted = item.picked && !item.deleted_at;
    const inDrive = item.files.some((f) => f.drive_id) || item.doc_drive_id || item.drive_folder;
    if (wanted || inDrive) {
      const drive = await getDriveClient();
      if (wanted) await put(drive, item);
      else await takeOut(drive, item);
    }
    // Only done if nobody changed it in the meantime.
    const done = must(await supa.from("record_items").update({ synced_at: new Date().toISOString(), drive_error: null }).eq("id", id).eq("updated_at", item.updated_at).select("id"));
    return done?.length ? "done" : "changed";
  } catch (e) {
    console.error(JSON.stringify({ scope: "records.sync", id, err: String(e) }));
    await supa.from("record_items").update({ drive_error: plain(e) }).eq("id", id);
    return "no";
  } finally {
    await supa.from("record_items").update({ claimed_at: null }).eq("id", id);
  }
}

async function takeOut(drive: drive_v3.Drive, item: Item) {
  const supa = db();
  const ids = [...item.files.map((f) => f.drive_id), item.doc_drive_id, ...(await tagged(drive, "item", item.id))];
  for (const old of new Set(ids)) if (old) await trash(drive, old);
  must(await supa.from("record_files").update({ drive_id: null }).eq("item_id", item.id));
  must(await supa.from("record_items").update({ doc_drive_id: null, doc_rev: null, drive_folder: null }).eq("id", item.id));
}

async function put(drive: drive_v3.Drive, item: Item) {
  const supa = db();
  const kid = must(await supa.from("users").select("display_name").eq("id", item.kid_id).single<{ display_name: string }>())!;
  const folder = await ensureFolder(drive, folderPath(kid.display_name, item));

  // The subject or the month changed, so what's already there moves with it.
  if (item.drive_folder && item.drive_folder !== folder) {
    for (const old of [...item.files.map((f) => f.drive_id), item.doc_drive_id]) {
      if (old) await drive.files.update({ fileId: old, addParents: folder, removeParents: item.drive_folder }).catch((e) => { if (status(e) !== 404) throw e; });
    }
  }
  must(await supa.from("record_items").update({ drive_folder: folder }).eq("id", item.id));

  const files = item.files.filter((f) => !f.poster).sort((a, b) => a.sort - b.sort);
  for (const [n, f] of files.entries()) {
    if (f.drive_id) continue;
    const [there] = await tagged(drive, "part", f.id);
    if (there) {
      must(await supa.from("record_files").update({ drive_id: there }).eq("id", f.id));
      continue;
    }
    const link = must(await supa.storage.from(BUCKET).createSignedUrl(f.path, 900))!;
    const res = await fetch(link.signedUrl);
    if (!res.ok || !res.body) throw new Error(`storage ${res.status}`);
    const ext = f.path.split(".").pop();
    const made = await putFile(drive, folder, `${safeName(item.title)}${files.length > 1 ? ` ${n + 1}` : ""}.${ext}`, f.mime, Readable.fromWeb(res.body as Parameters<typeof Readable.fromWeb>[0]), undefined, { item: item.id, part: f.id });
    must(await supa.from("record_files").update({ drive_id: made.id }).eq("id", f.id));
  }

  if (item.body.trim()) {
    const words = html(item);
    const rev = crypto.createHash("sha256").update(words).digest("hex").slice(0, 16);
    const doc = item.doc_drive_id && !(rev !== item.doc_rev && (await isGone(drive, item.doc_drive_id))) ? item.doc_drive_id : (await tagged(drive, "part", `doc-${item.id}`))[0];
    if (!doc) {
      const made = await putFile(drive, folder, safeName(item.title), "text/html", words, DOC, { item: item.id, part: `doc-${item.id}` });
      must(await supa.from("record_items").update({ doc_drive_id: made.id, doc_rev: rev }).eq("id", item.id));
    } else if (rev !== item.doc_rev) {
      await drive.files.update({ fileId: doc, requestBody: { name: safeName(item.title) }, media: { mimeType: "text/html", body: Readable.from([words]) } });
      must(await supa.from("record_items").update({ doc_drive_id: doc, doc_rev: rev }).eq("id", item.id));
    }
  } else if (item.doc_drive_id) {
    await trash(drive, item.doc_drive_id);
    must(await supa.from("record_items").update({ doc_drive_id: null, doc_rev: null }).eq("id", item.id));
  }
}

/** Anything whose Drive copy is behind, the longest untried first, so one that keeps failing can't block the rest. */
export async function behind(limit = 40): Promise<string[]> {
  const rows = must(await db().from("record_items").select("id").is("synced_at", null).or("picked.is.true,drive_folder.not.is.null").order("tried_at", { nullsFirst: true }).limit(limit).returns<{ id: string }[]>());
  return (rows ?? []).map((r) => r.id);
}
