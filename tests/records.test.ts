import { describe, expect, it } from "vitest";
import { addMonths, buildDeck, excerpt, folderPath, isDay, lastDay, layoutPhotos, readyBy, schoolYear, type Item } from "@/lib/records/model";
import { noDashes } from "@/lib/records/draft";
import { notesHtml } from "@/lib/records/deck";

const item = (o: Partial<Item>): Item => ({
  id: "1", kid_id: "k", kind: "work", subject: "math", title: "A chart", happened_on: "2027-01-12", did: "", shows: "", quote: "", body: "", link: "", picked: true, source: "page", source_key: null,
  doc_drive_id: null, doc_rev: null, drive_folder: null, drive_error: null, synced_at: null, updated_at: "", deleted_at: null, files: [], ...o,
});
const deck = (items: Item[], o = {}) => buildDeck({ kid: "Sam", month: "2027-01", line: "", summary: "", items, next: [], before: [], ...o });

describe("dates", () => {
  it("has the slides ready by the last Wednesday up to the meeting", () => {
    expect(readyBy("2027-01-14")).toBe("2027-01-13"); // Thursday
    expect(readyBy("2027-01-13")).toBe("2027-01-13"); // Wednesday itself
    expect(readyBy("2027-01-11")).toBe("2027-01-06"); // Monday, so the week before
  });
  it("knows months and school years", () => {
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(lastDay("2027-02")).toBe("2027-02-28");
    expect(isDay("2027-02-30")).toBe(false);
    expect(schoolYear("2027-01-05")).toBe("2026");
    expect(schoolYear("2027-08-20")).toBe("2027");
    expect(folderPath("Sam", item({}))).toEqual(["2026", "Sam", "January", "Math"]);
  });
});

describe("slides", () => {
  it("only uses picked work", () => {
    const s = deck([item({ title: "In" }), item({ title: "Out", picked: false }), item({ title: "Gone", deleted_at: "x" })]);
    expect(s.filter((x) => x.t === "work").map((x) => x.t === "work" && x.title)).toEqual(["In"]);
    expect(JSON.stringify(s)).not.toMatch(/Out|Gone/);
  });
  it("looks back at last month and ahead to the next, for picked subjects only", () => {
    const n = (subject: string, focus: string) => ({ subject, focus, started: "", why: "", by_when: "" });
    const s = deck([item({})], { next: [n("math", "long division"), n("art", "clay")], before: [n("math", "times tables")] });
    expect(s.map((x) => x.t)).toEqual(["cover", "subject", "work", "next", "close"]);
    expect(JSON.stringify(s)).toContain("times tables");
    expect(JSON.stringify(s)).not.toContain("clay");
  });
  it("says nothing for an empty field", () => {
    expect(deck([item({})]).find((x) => x.t === "work")?.say).toBe("This is A chart.");
  });
  it("cuts long writing at a sentence", () => {
    const { text, cut } = excerpt("One two three. ".repeat(80), 100);
    expect(cut).toBe(true);
    expect(text.endsWith(".")).toBe(true);
  });
  it("keeps photos inside their box", () => {
    const box = { x: 1, y: 1, w: 6, h: 6 };
    for (const n of [1, 2, 3, 4]) for (const p of layoutPhotos(Array.from({ length: n }, (_, i) => (i % 2 ? { w: 9, h: 12 } : { w: 12, h: 9 })), box)) {
      expect(p.x).toBeGreaterThanOrEqual(1 - 1e-9);
      expect(p.y).toBeGreaterThanOrEqual(1 - 1e-9);
      expect(p.x + p.w).toBeLessThanOrEqual(7 + 1e-9);
      expect(p.y + p.h).toBeLessThanOrEqual(7 + 1e-9);
    }
  });
});

it("keeps dashes and code out of the notes", () => {
  expect(noDashes("I tried — twice")).toBe("I tried, twice");
  expect(notesHtml("<b>", deck([item({ title: "<script>" })]))).not.toContain("<script>");
});
