/**
 * Turns what the game saved into something a parent can read: Jaiye's work,
 * how he did, and what he's finished. No database in here, so it can be tested.
 */

/** One thing he did. The game writes these to data.sch.rec in his save. */
export type Entry = {
  id: string;
  /** When, in ms. */
  t: number;
  /** Subject. */
  s: string;
  /** Which activity. */
  k: string;
  /** Title. */
  n: string;
  /** What he was asked. */
  q?: string;
  /** His answer, or his whole piece of writing. */
  a?: string;
  /** The right answer. */
  c?: string;
  /** Right or wrong, when it's that kind of question. */
  ok?: boolean;
  /** Which try this was. */
  tr: number;
  /** 1 to 10, when the AI graded it. */
  sc?: number;
  /** What the grader liked, and the one thing to fix. */
  g?: string;
  f?: string;
};
export type Game = { t: number; vs: string; w: boolean; us: number; th: number; line: string };
export type Save = Record<string, unknown>;

export const SUBJECTS: Record<string, string> = {
  writing: "Writing",
  reading: "Reading",
  spelling: "Words and spelling",
  math: "Math",
  science: "Science",
  history: "History",
  geography: "Geography",
  money: "Money",
  character: "Character and faith",
  basketball: "Basketball",
};
const ORDER = Object.keys(SUBJECTS);
export const subjectName = (s: string) => SUBJECTS[s] ?? (s ? s[0].toUpperCase() + s.slice(1) : "Other");

const TZ = "America/Los_Angeles";
const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
export const pacificDay = (t: number) => dayFmt.format(new Date(t));

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const str = (v: unknown, max = 8000) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : typeof v === "number" ? String(v) : undefined);
const validTime = (v: unknown): v is number => typeof v === "number" && v > 1.7e12 && v < 4e12;

export function readEntry(raw: unknown): Entry | null {
  const r = obj(raw);
  const id = str(r.id, 81);
  if (!id || id.length > 80 || !validTime(r.t)) return null;
  const score = Math.round(num(r.sc));
  return {
    id,
    t: r.t,
    s: str(r.s, 40) ?? "",
    k: str(r.k, 80) ?? "",
    n: str(r.n, 200) ?? str(r.k, 80) ?? "Untitled",
    q: str(r.q),
    a: str(r.a),
    c: str(r.c),
    ok: r.ok === undefined || r.ok === null ? undefined : !!r.ok,
    tr: Math.max(1, Math.round(num(r.tr))),
    sc: score >= 1 && score <= 10 ? score : undefined,
    g: str(r.g, 1000),
    f: str(r.f, 1000),
  };
}

const DAY = 86_400_000;
const recOf = (save: Save | null | undefined) => list(obj(obj(save).sch).rec);

/**
 * Entries to copy out of this save: any that weren't in the one before it, and
 * everything from the last two days, so a copy that failed gets another chance.
 */
export function newWork(before: Save | null | undefined, now: Save | null | undefined, at = Date.now()): { entry: Entry; raw: unknown }[] {
  const had = new Set(recOf(before).map((r) => obj(r).id));
  return recOf(now).flatMap((raw) => {
    const entry = readEntry(raw);
    return entry && (!had.has(entry.id) || entry.t > at - 2 * DAY) ? [{ entry, raw }] : [];
  });
}

// The older list of graded writing, from before the game kept a record.
function clippings(save: Save): Entry[] {
  return list(obj(save.sch).w).flatMap((raw) => {
    const w = obj(raw);
    const k = str(w.k, 60) ?? "";
    const s = /^h/.test(k) ? "history" : /^m(comp|prof|own|plan)$/.test(k) ? "money" : "writing";
    const e = readEntry({ id: `w:${k}:${w.at}`, t: w.at, s, k, n: w.t, a: w.x, sc: w.s, g: w.g, f: w.f });
    return e?.a ? [e] : [];
  });
}

/** Everything he's done, newest first, with repeats dropped. */
export function allWork(kept: unknown[], saves: (Save | null)[]): Entry[] {
  const byId = new Map<string, Entry>();
  for (const raw of [...kept, ...saves.flatMap(recOf)]) {
    const e = readEntry(raw);
    if (e && !byId.has(e.id)) byId.set(e.id, e);
  }
  const texts = new Set([...byId.values()].map((e) => e.a));
  for (const save of saves) {
    if (!save) continue;
    for (const e of clippings(save)) if (!texts.has(e.a)) byId.set(e.id, e);
  }
  return [...byId.values()].sort((a, b) => b.t - a.t);
}

const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** Box scores from every save, newest first. */
export function allGames(saves: (Save | null)[]): Game[] {
  const by = new Map<number, Game>();
  for (const save of saves) {
    for (const raw of list(obj(save).log)) {
      const g = obj(raw);
      if (!validTime(g.t)) continue;
      const pts = num(g.m1) + num(g.m2);
      const parts = [
        num(g.a1) + num(g.a2) ? `${pts} for ${num(g.a1) + num(g.a2)} shooting` : null,
        many(num(g.reb), "rebound"),
        many(num(g.ast), "assist"),
        many(num(g.stl), "steal"),
      ];
      by.set(g.t, { t: g.t, vs: str(g.vs, 80) ?? "another team", w: !!g.w, us: num(g.us), th: num(g.th), line: parts.filter(Boolean).join(", ") });
    }
  }
  return [...by.values()].sort((a, b) => b.t - a.t);
}

// ---- date ranges ----
export const RANGES = [
  { key: "week", label: "Last 7 days" },
  { key: "month", label: "This month" },
  { key: "last", label: "Last month" },
  { key: "all", label: "Everything" },
] as const;
export type RangeKey = (typeof RANGES)[number]["key"];

/** First and last day to show, as Pacific dates, both included. */
export function rangeDays(key: string | undefined, now = Date.now()): { key: RangeKey; from: string; to: string } {
  const today = pacificDay(now);
  const [y, m] = today.split("-").map(Number);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  if (key === "month") return { key, from: `${today.slice(0, 7)}-01`, to: today };
  if (key === "last") return { key, from: iso(new Date(Date.UTC(y, m - 2, 1))), to: iso(new Date(Date.UTC(y, m - 1, 0))) };
  if (key === "all") return { key, from: "2000-01-01", to: "9999-12-31" };
  const start = new Date(`${today}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - 6);
  return { key: "week", from: iso(start), to: today };
}

// ---- sorting his work out ----
export type Piece = { latest: Entry; earlier: Entry[] };
export type Quiz = { key: string; title: string; right: number; asked: number; missed: Entry[] };
export type Subject = { key: string; name: string; pieces: Piece[]; quizzes: Quiz[]; right: number; asked: number };

/** Groups entries (newest first) by subject: his writing, with earlier tries folded in, and his questions, counted. */
export function bySubject(entries: Entry[]): Subject[] {
  const out = new Map<string, Subject>();
  for (const e of entries) {
    let s = out.get(e.s);
    if (!s) out.set(e.s, (s = { key: e.s, name: subjectName(e.s), pieces: [], quizzes: [], right: 0, asked: 0 }));
    if (e.ok === undefined) {
      if (!e.a) continue;
      // The same assignment turned in again within a day is another try at it, not a new piece.
      const same = s.pieces.find((p) => {
        const oldest = p.earlier.at(-1) ?? p.latest;
        return p.latest.k === e.k && p.latest.n === e.n && oldest.t - e.t < DAY;
      });
      if (same) same.earlier.push(e);
      else s.pieces.push({ latest: e, earlier: [] });
      continue;
    }
    let q = s.quizzes.find((x) => x.key === e.k && x.title === e.n);
    if (!q) s.quizzes.push((q = { key: e.k, title: e.n, right: 0, asked: 0, missed: [] }));
    // Only first tries count, so getting it on the second try doesn't hide the miss.
    if (e.tr === 1) {
      q.asked++;
      s.asked++;
      if (e.ok) {
        q.right++;
        s.right++;
      }
    }
    if (!e.ok) q.missed.push(e);
  }
  const at = (k: string) => (ORDER.includes(k) ? ORDER.indexOf(k) : ORDER.length);
  return [...out.values()].filter((s) => s.pieces.length || s.quizzes.length).sort((a, b) => at(a.key) - at(b.key));
}

// ---- where he stands, from the game itself ----
const MATH: Record<string, string> = {
  solids: "3D solids", ints: "Integers", expr: "Expressions and equations", stats: "Statistics", factors: "Factors and multiples", frac: "Fractions",
  seq: "Sequences", ratio: "Ratios and rates", dec: "Decimals", pct: "Percents", root: "Square roots", exp: "Exponents",
};
const PIECES: Record<string, string> = {
  take: "The take", pops: "The man with the broom", game: "Game story", fair: "The other side", dot: "Underhand", see: "Put me there", num: "What the number means",
  coach: "Cut twice", quit: "Dear kid", col: "His column",
  hfreeman: "Elizabeth Freeman", hgolden: "The Golden West Hotel", hporters: "The Pullman porters", hwalker: "Maggie Lena Walker's bank", hvanport: "Vanport", hlloyd: "Earl Lloyd, 1950",
  mcomp: "Compounding", mprof: "Profit", mown: "Owning shares", mplan: "Making a budget",
};
const JOBS: Record<string, string> = {
  nori: "Head coach", gm: "General manager", own: "Owner", ref: "Referee", tv: "Announcer", num: "Numbers person", biz: "Business builder", kar: "Writer", maya: "Teammate",
};
export type Standing = {
  math: { name: string; level: number }[];
  words: { known: string[]; practicing: string[] };
  done: { name: string; score: number }[];
  jobs: string[];
  drafts: { name: string; text: string }[];
};

/** The game he's playing now: the newest save in each slot, then the newest of those he hasn't deleted. */
export function currentSave(rows: { slot: number; at: number; data: Save | null }[]): Save | null {
  const top = new Map<number, (typeof rows)[number]>();
  for (const r of rows) if (r.at > (top.get(r.slot)?.at ?? 0)) top.set(r.slot, r);
  return [...top.values()].filter((r) => r.data).sort((a, b) => b.at - a.at)[0]?.data ?? null;
}

/** What he's finished so far in one saved game. */
export function standing(save: Save | null): Standing {
  const sch = obj(obj(save).sch);
  const words = Object.entries(obj(sch.sp)).map(([w, v]) => ({ w, b: num(obj(v).b) }));
  return {
    math: Object.entries(obj(sch.m)).filter(([, v]) => num(v) > 0).map(([k, v]) => ({ name: MATH[k] ?? k, level: Math.min(3, num(v)) })),
    // The game calls a word his once he's spelled it right first try twice in a row.
    words: { known: words.filter((x) => x.b >= 2).map((x) => x.w).sort(), practicing: words.filter((x) => x.b < 2).map((x) => x.w).sort() },
    done: Object.entries(obj(sch.done)).filter(([, v]) => num(v) > 0).map(([k, v]) => ({ name: PIECES[k] ?? (k.startsWith("dad") ? "An assignment from home" : k), score: num(v) })),
    jobs: Object.keys(obj(sch.job)).map((k) => JOBS[k] ?? k),
    drafts: Object.entries(obj(sch.d)).flatMap(([k, v]) => {
      const text = str(v);
      if (!text) return [];
      const name = PIECES[k] ?? (k.startsWith("sp_") ? `A sentence with "${k.slice(3)}"` : k.startsWith("ex_") ? `Explaining ${(MATH[k.slice(3)] ?? "a math problem").toLowerCase()}` : "An assignment");
      return [{ name, text }];
    }),
  };
}

export type Day = { day: string; seconds: number; entries: Entry[]; games: Game[] };

/** Each day he did something, newest first. */
export function byDay(entries: Entry[], games: Game[], time: { day: string; seconds: number }[]): Day[] {
  const days = new Map<string, Day>();
  const get = (day: string) => {
    let d = days.get(day);
    if (!d) days.set(day, (d = { day, seconds: 0, entries: [], games: [] }));
    return d;
  };
  for (const e of entries) get(pacificDay(e.t)).entries.push(e);
  for (const g of games) get(pacificDay(g.t)).games.push(g);
  for (const t of time) if (t.seconds >= 60) get(t.day).seconds = t.seconds;
  return [...days.values()].sort((a, b) => b.day.localeCompare(a.day));
}

export function minutes(seconds: number): string {
  const m = Math.round(seconds / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ""}`;
}
