import { describe, expect, it } from "vitest";
import { parseRange, preparePage } from "@/lib/openrun/store";
import { AskBody, findJson } from "@/lib/openrun/ask";

describe("open run files", () => {
  it("reads the ranges browsers send for songs", () => {
    expect(parseRange(null, 100)).toBeNull();
    expect(parseRange("bytes=0-", 100)).toEqual({ start: 0, end: 99 });
    expect(parseRange("bytes=0-1", 100)).toEqual({ start: 0, end: 1 });
    expect(parseRange("bytes=-10", 100)).toEqual({ start: 90, end: 99 });
    expect(parseRange("bytes=50-500", 100)).toEqual({ start: 50, end: 99 });
    expect(parseRange("bytes=100-", 100)).toBe("bad");
  });

  it("versions the game's own files and leaves other links alone", () => {
    const html = '<head><link href="https://x.test/a.css"><link href="style.css"><script src="main.js"></script>';
    const f = (h: string) => ({ h, gz: true, type: "text/plain" });
    const out = preparePage(html, { id: 1, files: { "style.css": f("aa"), "main.js": f("bb") } }, "SHIM$&");
    expect(out).toContain('href="style.css?v=aa"');
    expect(out).toContain('src="main.js?v=bb"');
    expect(out).toContain('href="https://x.test/a.css"');
    expect(out).toContain("<script>SHIM$&</script>");
    expect(out.indexOf("<base")).toBeLessThan(out.indexOf("style.css"));
  });
});

describe("open run grading", () => {
  it("finds JSON inside a fence or a sentence", () => {
    expect(findJson('```json\n{"score":7}\n```')).toEqual({ score: 7 });
    expect(findJson("Sure! [1,2]")).toEqual([1, 2]);
    expect(() => findJson("no")).toThrow();
  });
  it("takes a prompt or a conversation, and refuses huge ones", () => {
    expect(AskBody.safeParse({ prompt: "hi", json: false }).success).toBe(true);
    expect(AskBody.safeParse({ prompt: [{ role: "user", content: "hi" }], json: true }).success).toBe(true);
    expect(AskBody.safeParse({ prompt: "x".repeat(20_001), json: true }).success).toBe(false);
    expect(AskBody.safeParse({ prompt: [{ role: "system", content: "hi" }], json: true }).success).toBe(false);
  });
});
