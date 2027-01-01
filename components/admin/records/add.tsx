"use client";

import { useEffect, useRef, useState } from "react";
import { addRecord, startUpload, type Fields } from "@/app/admin/records/actions";
import { subjectName } from "@/lib/records/model";
import { MoreFields, SubjectPicker } from "./fields";
import { card, field, Labeled, main, mute, Oops, quiet, useAct } from "./ui";

type Picked = { file: File; url: string };
const TAKES = "image/*,video/mp4,video/quicktime,video/webm,application/pdf,audio/mpeg,audio/mp4,.docx,.pptx";

/** Photos get smaller and turn into JPEGs first, so they send fast from a phone. */
async function small(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  const compress = (await import("browser-image-compression")).default;
  try {
    const out = await compress(file, { maxWidthOrHeight: 2000, maxSizeMB: 1.5, fileType: "image/jpeg", initialQuality: 0.85, useWebWorker: true });
    return new File([out], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    throw new Error(`${file.name} didn't open as a photo. Take a screenshot of it and add that.`);
  }
}

/** A still from a video, so it has a picture on its slide. */
function still(file: File): Promise<File | null> {
  return new Promise((done) => {
    const v = document.createElement("video");
    const url = URL.createObjectURL(file);
    const end = (f: File | null) => { clearTimeout(timer); URL.revokeObjectURL(url); done(f); };
    const timer = setTimeout(() => end(null), 8000);
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.onloadeddata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 2); };
    v.onseeked = () => {
      const k = Math.min(1, 1600 / Math.max(v.videoWidth, v.videoHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(v.videoWidth * k);
      c.height = Math.round(v.videoHeight * k);
      c.getContext("2d")?.drawImage(v, 0, 0, c.width, c.height);
      c.toBlob((b) => end(b ? new File([b], "still.jpg", { type: "image/jpeg" }) : null), "image/jpeg", 0.85);
    };
    v.onerror = () => end(null);
    v.src = url;
  });
}

export default function Add({ kid, day }: { kid: { id: string; display_name: string }; day: string }) {
  const empty: Fields = { kind: "work", subject: "", title: "", happened_on: day, did: "", shows: "", quote: "", body: "", link: "" };
  const [v, setV] = useState(empty);
  const [files, setFiles] = useState<Picked[]>([]);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState("");
  const [saved, setSaved] = useState("");
  const { act, busy, why, setWhy } = useAct();
  const camera = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const set = (p: Partial<Fields>) => setV((x) => ({ ...x, ...p }));

  function take(list: FileList | null) {
    if (!list?.length) return;
    const added = [...list].map((file) => ({ file, url: URL.createObjectURL(file) }));
    urls.current.push(...added.map((a) => a.url));
    setFiles((f) => [...f, ...added].slice(0, 12));
    setOpen(true);
    setSaved("");
    setWhy("");
  }

  async function send() {
    try {
      const ready: { file: File; poster?: boolean }[] = [];
      for (const [i, { file }] of files.entries()) {
        setStep(`Getting ${i + 1} of ${files.length} ready`);
        const out = await small(file);
        ready.push({ file: out });
        const pic = out.type.startsWith("video/") ? await still(out) : null;
        if (pic) ready.push({ file: pic, poster: true });
      }
      const list = ready.map(({ file, poster }) => ({ name: file.name, mime: file.type, size: file.size, poster }));
      let sent: ((typeof list)[number] & { path: string })[] = [];
      if (list.length) {
        const r = await startUpload(kid.id, list);
        if (!r.ok) return r;
        for (const [i, slot] of r.slots.entries()) {
          setStep(`Sending ${i + 1} of ${r.slots.length}`);
          const put = await fetch(slot.url, { method: "PUT", headers: { "content-type": list[i].mime }, body: ready[i].file });
          if (!put.ok) return { ok: false as const, why: `${list[i].name} didn't send. Try again.` };
        }
        sent = list.map((f, i) => ({ ...f, path: r.slots[i].path }));
      }
      return await addRecord(kid.id, { ...v, title: v.title.trim() || `${subjectName(v.subject)} ${v.kind === "work" ? "work" : "lesson"}` }, sent);
    } catch (e) {
      return { ok: false as const, why: e instanceof Error && e.message.includes("didn't open") ? e.message : "That didn't send. Check your internet and try again." };
    } finally {
      setStep("");
    }
  }

  return (
    <div className={`${card} p-4 sm:p-5`}>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
      <input ref={library} type="file" accept={TAKES} multiple hidden onChange={(e) => { take(e.target.files); e.target.value = ""; }} />
      <div className="grid gap-3 sm:grid-cols-3">
        <button type="button" className={`${main} min-h-14`} disabled={busy} onClick={() => camera.current?.click()}>Take a photo</button>
        <button type="button" className={`${quiet} min-h-14`} disabled={busy} onClick={() => library.current?.click()}>Choose photos or files</button>
        {!open && <button type="button" className={`${quiet} min-h-14`} onClick={() => { setOpen(true); setSaved(""); }}>Write something in</button>}
      </div>
      {saved && !open && <p role="status" className="mt-3 text-[0.95rem]">{saved}</p>}

      {open && (
        <form className="mt-5 space-y-5" onSubmit={(e) => {
          e.preventDefault();
          if (!v.subject) return setWhy("Pick a subject first.");
          act(send, () => { setSaved(`Saved to ${kid.display_name}'s records.`); setV({ ...empty, happened_on: v.happened_on }); setFiles([]); setOpen(false); });
        }}>
          {files.length > 0 && (
            <ul className="flex flex-wrap gap-3">
              {files.map((f) => (
                <li key={f.url} className="relative h-24 w-24 overflow-hidden rounded-md bg-black/40">
                  {f.file.type.startsWith("image/")
                    // eslint-disable-next-line @next/next/no-img-element -- a local preview of a photo that hasn't been sent
                    ? <img src={f.url} alt={f.file.name} className="h-full w-full object-cover" />
                    : <span className="flex h-full items-center p-2 text-xs break-all">{f.file.name}</span>}
                  <button type="button" aria-label={`Remove ${f.file.name}`} disabled={busy} className="absolute top-0 right-0 h-11 w-11 bg-black/70 text-xl" onClick={() => setFiles((x) => x.filter((y) => y !== f))}>×</button>
                </li>
              ))}
            </ul>
          )}
          <SubjectPicker value={v.subject} onPick={(subject) => { set({ subject }); setWhy(""); }} />
          <Labeled label="Name" hint="(you can leave this blank)"><input maxLength={200} className={field} value={v.title} onChange={(e) => set({ title: e.target.value })} /></Labeled>
          <Labeled label={`What did ${kid.display_name} do?`} hint="(a few words is fine)"><textarea rows={2} maxLength={600} className={field} value={v.did} onChange={(e) => set({ did: e.target.value })} /></Labeled>
          <details><summary className={`min-h-11 cursor-pointer py-2.5 ${mute}`}>Date, what it shows, writing and link</summary><div className="mt-3"><MoreFields kid={kid.display_name} v={v} set={set} /></div></details>
          <div className="flex flex-wrap gap-3">
            <button className={main} disabled={busy}>{busy ? step || "Saving" : `Save to ${kid.display_name}'s records`}</button>
            <button type="button" className={quiet} disabled={busy} onClick={() => { setOpen(false); setFiles([]); setV(empty); setWhy(""); }}>Cancel</button>
          </div>
        </form>
      )}
      <Oops why={why} />
    </div>
  );
}
