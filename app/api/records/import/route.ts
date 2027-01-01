import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAllKids } from "@/lib/admin-context";
import { ART } from "@/lib/records/art";
import { isDay, isSubject } from "@/lib/records/model";
import { attachFiles, BUCKET, db, must, uploadSlots } from "@/lib/records/store";

export const dynamic = "force-dynamic";

/**
 * POST /api/records/import, for scripts/add-record.mjs: adds things Claude made
 * (packets, kits, slides) to the records, and the family pictures to the bucket.
 * It needs a ticket: a row in record_tickets with the SHA-256 of a random key
 * and a time it stops working. Nothing it adds goes to Drive until it's picked.
 */
const FileIn = z.object({ name: z.string().max(300), mime: z.string().max(120), size: z.number().int() });
const Body = z.discriminatedUnion("do", [
  z.object({ do: z.literal("art"), name: z.string() }),
  z.object({ do: z.literal("slots"), kid: z.string(), files: z.array(FileIn).min(1).max(12) }),
  z.object({
    do: z.literal("add"), kid: z.string(), key: z.string().min(1).max(200), kind: z.enum(["work", "lesson"]), subject: z.string().refine(isSubject), title: z.string().trim().min(1).max(200), happened_on: z.string().refine(isDay),
    did: z.string().max(600).default(""), shows: z.string().max(600).default(""), body: z.string().max(40_000).default(""),
    files: z.array(FileIn.extend({ path: z.string() })).max(12).default([]),
  }),
]);
const ART_FILES = new Set<string>(Object.values(ART).flatMap((a) => [`${a.file}.jpg`, `${a.file}.mp4`]));

export async function POST(req: Request) {
  const key = req.headers.get("x-ticket") ?? "";
  const hash = crypto.createHash("sha256").update(key).digest("hex");
  const supa = db();
  const ticket = key.length >= 32 && must(await supa.from("record_tickets").select("hash").eq("hash", hash).gt("expires_at", new Date().toISOString()).maybeSingle());
  if (!ticket) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const got = Body.safeParse(await req.json().catch(() => null));
  if (!got.success) return NextResponse.json({ error: got.error.issues[0]?.message, at: got.error.issues[0]?.path }, { status: 400 });
  const b = got.data;

  if (b.do === "art") {
    if (!ART_FILES.has(b.name)) return NextResponse.json({ error: "not a slide picture" }, { status: 400 });
    return NextResponse.json({ url: must(await supa.storage.from(BUCKET).createSignedUploadUrl(`art/${b.name}`, { upsert: true }))!.signedUrl });
  }
  const kid = (await getAllKids()).find((k) => k.display_name === b.kid);
  if (!kid) return NextResponse.json({ error: "no kid by that name" }, { status: 400 });
  if (b.do === "slots") {
    try {
      return NextResponse.json({ slots: await uploadSlots(kid.id, b.files) });
    } catch (e) {
      return NextResponse.json({ error: (e as Error).message }, { status: 400 });
    }
  }
  const { kind, subject, title, happened_on, did, shows, body } = b;
  const { data, error } = await supa.from("record_items").insert({ kid_id: kid.id, kind, subject, title, happened_on, did, shows, body, source: "Claude", source_key: b.key }).select("id").single<{ id: string }>();
  if (error?.code === "23505") return NextResponse.json({ error: "already added" }, { status: 409 });
  if (error) throw new Error(error.message);
  try {
    await attachFiles(data.id, kid.id, b.files);
  } catch (e) {
    await supa.from("record_items").delete().eq("id", data.id);
    throw e;
  }
  return NextResponse.json({ id: data.id });
}
