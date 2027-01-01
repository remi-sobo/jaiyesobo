/**
 * Learning records: the shapes, the subjects, and how a month of records
 * becomes slides. No database or network in here, so it can be tested.
 */

import type { ArtKey } from "@/lib/records/art";

export type Item = {
  id: string;
  kid_id: string;
  kind: "work" | "lesson";
  subject: string;
  title: string;
  happened_on: string;
  did: string;
  shows: string;
  quote: string;
  body: string;
  link: string;
  picked: boolean;
  source: string;
  source_key: string | null;
  doc_drive_id: string | null;
  doc_rev: string | null;
  drive_folder: string | null;
  drive_error: string | null;
  synced_at: string | null;
  updated_at: string;
  deleted_at: string | null;
  files: RecordFile[];
};
export type RecordFile = { id: string; path: string; name: string; mime: string; size: number; poster: boolean; sort: number; drive_id: string | null };
export type Next = { subject: string; started: string; focus: string; why: string; by_when: string };

/** In the order the charter school's portfolio uses, then everything else. */
export const SUBJECTS: { key: string; name: string; folder: string }[] = [
  { key: "math", name: "Math", folder: "Math" },
  { key: "english", name: "English", folder: "English" },
  { key: "science", name: "Science", folder: "Science" },
  { key: "history", name: "History", folder: "History" },
  { key: "art", name: "Art", folder: "Art" },
  { key: "music", name: "Music", folder: "Music" },
  { key: "pe", name: "PE and sport", folder: "PE and sport" },
  { key: "money", name: "Money", folder: "Money" },
  { key: "life", name: "Life skills", folder: "Life skills" },
  { key: "interests", name: "Special interests", folder: "Special interests" },
  { key: "faith", name: "Faith and character", folder: "Faith and character" },
];
const BY_KEY = new Map(SUBJECTS.map((s) => [s.key, s]));
export const isSubject = (k: unknown): k is string => typeof k === "string" && BY_KEY.has(k);
export const subjectName = (k: string) => BY_KEY.get(k)?.name ?? "Other";

// ---- months, always "2026-12" ----
const MONTH = /^20\d\d-(0[1-9]|1[0-2])$/;
export const isMonth = (m: unknown): m is string => typeof m === "string" && MONTH.test(m);
export const isDay = (d: unknown): d is string => typeof d === "string" && /^20\d\d-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(`${d}T00:00:00Z`).toISOString().slice(0, 10) === d;
export function addMonths(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}
export const firstDay = (month: string) => `${month}-01`;
export const lastDay = (month: string) => new Date(Date.parse(`${addMonths(month, 1)}-01T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
const fmt = (day: string, o: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { ...o, timeZone: "UTC" });
export const monthName = (month: string) => fmt(firstDay(month), { month: "long", year: "numeric" });
export const dayName = (day: string) => fmt(day, { month: "long", day: "numeric" });

/** The last Wednesday on or before the meeting: when the slides and notes have to be ready. */
export function readyBy(meeting: string): string {
  const t = Date.parse(`${meeting}T00:00:00Z`);
  return new Date(t - ((new Date(t).getUTCDay() + 4) % 7) * 86_400_000).toISOString().slice(0, 10);
}
export const weekday = (day: string) => fmt(day, { weekday: "long", month: "long", day: "numeric" });

/** School years start in August, and Drive has one folder for each. "2026" is 2026 to 2027. */
export const schoolYear = (day: string) => String(Number(day.slice(0, 4)) - (Number(day.slice(5, 7)) < 8 ? 1 : 0));
/** Where a month's things go in Drive: school year, kid, month. */
export const monthPath = (kid: string, day: string): string[] => [schoolYear(day), kid, fmt(day, { month: "long" })];
export const folderPath = (kid: string, item: Pick<Item, "happened_on" | "subject">): string[] => [...monthPath(kid, item.happened_on), BY_KEY.get(item.subject)?.folder ?? "Other"];

const isImage = (f: { mime: string }) => f.mime.startsWith("image/");
export const isVideo = (f: { mime: string }) => f.mime.startsWith("video/");

// ---- slides ----
export type Slide = { say: string } & (
  | { t: "cover"; art: ArtKey; kid: string; month: string; line: string }
  | { t: "glance"; art: ArtKey; summary: string; subjects: string[] }
  | { t: "subject"; art: ArtKey; subject: string; studied: string[]; before: string }
  | { t: "work"; art: ArtKey; subject: string; title: string; date: string; did: string; shows: string; quote: string; photos: string[]; text: string; cut: boolean; link: { label: string; url: string } | null }
  | { t: "next"; art: ArtKey; subject: string; started: string; focus: string; why: string; by: string }
  | { t: "close"; art: ArtKey; kid: string; rows: { subject: string; focus: string }[] }
);

/** Cuts long writing at the end of a sentence, or a word if there isn't one. */
export function excerpt(text: string, max = 620): { text: string; cut: boolean } {
  const clean = text.replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
  if (clean.length <= max) return { text: clean, cut: false };
  const head = clean.slice(0, max);
  const stop = Math.max(head.lastIndexOf(". "), head.lastIndexOf("! "), head.lastIndexOf("? "), head.lastIndexOf(".\n"));
  const end = stop > max * 0.5 ? stop + 1 : head.lastIndexOf(" ") > 0 ? head.lastIndexOf(" ") : max;
  return { text: head.slice(0, end).trim(), cut: true };
}

const sentence = (s: string) => {
  const t = s.trim();
  return !t ? "" : /[.!?"”]$/.test(t) ? t : `${t}.`;
};
const say = (...parts: string[]) => parts.map(sentence).filter(Boolean).join("\n\n");
/** "math, science and art" */
export const join = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

export type DeckInput = {
  kid: string;
  month: string;
  /** Grade and school, under the title. */
  line: string;
  summary: string;
  items: Item[];
  next: Next[];
  /** What last month's record said was coming, so each subject picks up where it left off. */
  before: Next[];
};

/** The month as slides. Every line comes from a record, so an empty field is left off and never filled in. */
export function buildDeck(d: DeckInput): Slide[] {
  const items = d.items
    .filter((i) => i.picked && !i.deleted_at)
    .sort((a, b) => a.happened_on.localeCompare(b.happened_on) || a.title.localeCompare(b.title));
  const subjects = SUBJECTS.flatMap((s) => {
    const mine = items.filter((i) => i.subject === s.key);
    const next = d.next.find((n) => n.subject === s.key && (n.focus.trim() || n.started.trim())) ?? null;
    return mine.length ? [{ ...s, work: mine.filter((i) => i.kind === "work"), lessons: mine.filter((i) => i.kind === "lesson"), next }] : [];
  });
  const month = fmt(firstDay(d.month), { month: "long" });
  const slides: Slide[] = [
    { t: "cover", art: "cover", kid: d.kid, month: monthName(d.month), line: d.line, say: say(`Hi, I'm ${d.kid}`, `This is what I learned in ${month}`) },
  ];
  if (subjects.length > 1 || d.summary.trim()) {
    slides.push({
      t: "glance", art: "glance", summary: d.summary.trim(), subjects: subjects.map((s) => s.name),
      say: say(d.summary, `I'm going to show you ${join(subjects.map((s) => (s.key === "english" || s.key === "pe" ? s.name : s.name.toLowerCase())))}`),
    });
  }
  for (const s of subjects) {
    const art = s.key as ArtKey;
    const before = d.before.find((b) => b.subject === s.key)?.focus.trim() ?? "";
    const studied = s.lessons.slice(0, 4).map((i) => i.title);
    slides.push({
      t: "subject", art, subject: s.name, studied, before,
      say: say(`${slides.length > 2 ? "Next is" : "First is"} ${s.name}`, studied.length ? `We studied ${join(studied)}` : "", before ? `Last month we said we'd work on this: ${before}` : ""),
    });
    for (const i of s.work) {
      const driveUrl = (id: string) => `https://drive.google.com/file/d/${id}/view`;
      const video = i.files.find((f) => isVideo(f) && f.drive_id);
      const doc = i.files.find((f) => !isImage(f) && !isVideo(f) && f.drive_id);
      const body = excerpt(i.body);
      const link = video?.drive_id ? { label: "Watch the video", url: driveUrl(video.drive_id) }
        : /^https:\/\//.test(i.link) ? { label: "Open it", url: i.link }
        : i.doc_drive_id ? { label: "Read the whole piece", url: `https://docs.google.com/document/d/${i.doc_drive_id}/edit` }
        : doc?.drive_id ? { label: "Open the file", url: driveUrl(doc.drive_id) } : null;
      slides.push({
        t: "work", art, subject: s.name, title: i.title, date: dayName(i.happened_on), did: i.did.trim(), shows: i.shows.trim(), quote: i.quote.trim(),
        photos: i.files.filter(isImage).sort((a, b) => a.sort - b.sort).slice(0, 4).map((f) => f.path), text: body.text, cut: body.cut, link,
        say: say(`This is ${i.title}`, i.did, i.quote),
      });
    }
    if (s.next) {
      const n = s.next;
      slides.push({
        t: "next", art, subject: s.name, started: n.started.trim(), focus: n.focus.trim(), why: n.why.trim(), by: n.by_when.trim(),
        say: say(n.started, n.focus ? `Next, I'm working on this: ${n.focus}` : "", n.why),
      });
    }
  }
  const rows = subjects.flatMap((s) => (s.next?.focus.trim() ? [{ subject: s.name, focus: s.next.focus.trim() }] : []));
  slides.push({ t: "close", art: "close", kid: d.kid, rows, say: say(rows.length ? "That's what I'm working on next" : "That's my month", "Do you have any questions for me?") });
  return slides;
}

/** Places photos in a box without cropping them. Sizes in inches. */
export function layoutPhotos(sizes: { w: number; h: number }[], box: { x: number; y: number; w: number; h: number }, gap = 0.2) {
  const at = (cols: number) => {
    const cw = (box.w - gap * (cols - 1)) / cols;
    const rows = Math.ceil(sizes.length / cols);
    const ch = (box.h - gap * (rows - 1)) / rows;
    return sizes.map((s, i) => {
      const k = Math.min(cw / s.w, ch / s.h);
      const [w, h] = [s.w * k, s.h * k];
      // A last photo alone on its row sits in the middle.
      const alone = cols > 1 && i === sizes.length - 1 && i % cols === 0;
      return { x: alone ? box.x + (box.w - w) / 2 : box.x + (i % cols) * (cw + gap) + (cw - w) / 2, y: box.y + Math.floor(i / cols) * (ch + gap) + (ch - h) / 2, w, h };
    });
  };
  const area = (r: ReturnType<typeof at>) => r.reduce((n, p) => n + p.w * p.h, 0);
  return [1, 2].map(at).sort((a, b) => area(b) - area(a))[0];
}
