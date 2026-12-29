import { describe, expect, it } from "vitest";
import { allGames, allWork, byDay, bySubject, currentSave, minutes, newWork, pacificDay, rangeDays, readEntry, standing } from "@/lib/openrun/learning";

// Everything here is made up. No real work goes in this repo.
const T = Date.parse("2026-12-30T02:00:00Z"); // 6 PM on Dec 29, Pacific
const save = (rec: unknown[], sch: object = {}, more: object = {}) => ({ sch: { rec, ...sch }, ...more });
const q = (id: string, ok: number, tr = 1, t = T) => ({ id, t, s: "math", k: "stats", n: "Statistics", q: "2+2?", a: "5", c: "4", ok, tr });

describe("open run learning", () => {
  it("skips entries it can't read, and never throws on junk", () => {
    for (const bad of [null, 3, "x", [], {}, { id: "a" }, { id: "a", t: "now" }, { id: "x".repeat(81), t: T }]) expect(readEntry(bad)).toBeNull();
    expect(allWork([null], [null, {}, { sch: 4 }, save([7])])).toEqual([]);
    expect(standing(null).math).toEqual([]);
  });

  it("finds only what's new in a save", () => {
    const ids = (at: number) => newWork(save([q("a", 1)]), save([q("a", 1), q("b", 0)]), at).map((x) => x.entry.id);
    expect(ids(T + 7 * 864e5)).toEqual(["b"]);
    // Recent ones are sent again, in case the first copy failed.
    expect(ids(T + 1000)).toEqual(["a", "b"]);
    expect(newWork(null, save([q("a", 1)]))).toHaveLength(1);
  });

  it("drops repeats, and older clippings the record already has", () => {
    const essay = { id: "e", t: T, s: "writing", k: "take", n: "The take", a: "My take.", sc: 7 };
    const clip = (x: string, at: number) => ({ k: "take", t: "The take", x, s: 7, g: "", f: "", at });
    const work = allWork([essay], [save([essay], { w: [clip("My take.", T + 5), clip("An older one.", T - 9e7)] })]);
    expect(work.map((e) => e.a)).toEqual(["My take.", "An older one."]);
  });

  it("counts first tries only, and keeps every miss", () => {
    const [math] = bySubject(allWork([q("a", 0), q("b", 1, 2, T + 1), q("c", 1, 1, T + 2)], []));
    expect([math.right, math.asked]).toEqual([1, 2]);
    expect(math.quizzes[0].missed.map((e) => e.id)).toEqual(["a"]);
  });

  it("folds another try into the same piece, but not next week's", () => {
    const w = (id: string, t: number, sc: number) => ({ id, t, s: "writing", k: "col", n: "His column", a: id, sc });
    const [s] = bySubject(allWork([w("one", T, 5), w("two", T + 6e5, 8), w("next", T + 7 * 864e5, 6)], []));
    expect(s.pieces.map((p) => [p.latest.id, p.earlier.map((e) => e.id)])).toEqual([["next", []], ["two", ["one"]]]);
  });

  it("uses Pacific days, and gets ranges right across a new year", () => {
    expect(pacificDay(T)).toBe("2026-12-29");
    expect(rangeDays(undefined, T)).toEqual({ key: "week", from: "2026-12-23", to: "2026-12-29" });
    const jan = Date.parse("2027-01-05T20:00:00Z");
    expect(rangeDays("last", jan)).toEqual({ key: "last", from: "2026-12-01", to: "2026-12-31" });
    expect(rangeDays("month", jan).from).toBe("2027-01-01");
  });

  it("lists games once and puts them on their day", () => {
    const log = [{ t: T, vs: "The Cage kids", w: 1, us: 7, th: 2, m1: 2, a1: 3, m2: 1, a2: 2, reb: 1, ast: 0, stl: 0 }];
    const games = allGames([{ log }, { log }, null]);
    expect(games).toHaveLength(1);
    expect(games[0].w).toBe(true);
    expect(byDay([], games, [{ day: "2026-12-29", seconds: 600 }, { day: "2026-12-28", seconds: 5 }])).toMatchObject([{ day: "2026-12-29", seconds: 600 }]);
  });

  it("doesn't bring back a game he deleted", () => {
    const old = { name: "old" }, other = { name: "other" };
    expect(currentSave([{ slot: 0, at: 9, data: null }, { slot: 0, at: 8, data: old }, { slot: 1, at: 5, data: other }])).toBe(other);
    expect(currentSave([{ slot: 0, at: 9, data: null }, { slot: 0, at: 8, data: old }])).toBeNull();
  });

  it("says where he is now", () => {
    const s = standing({ sch: { m: { stats: 1 }, sp: { falter: { b: 2 }, candid: { b: 0, m: 1 } }, done: { hgolden: 8 }, d: { take: "Half a story", ex_stats: " " } } });
    expect(s.math).toEqual([{ name: "Statistics", level: 1 }]);
    expect(s.words).toEqual({ known: ["falter"], practicing: ["candid"] });
    expect(s.done).toEqual([{ name: "The Golden West Hotel", score: 8 }]);
    expect(s.drafts).toEqual([{ name: "The take", text: "Half a story" }]);
    expect(minutes(3900)).toBe("1 hr 5 min");
  });
});
