import { describe, expect, it } from "vitest";
import { parseRange, preparePage } from "@/lib/openrun/store";
import { checkPasscode, hashPasscode, makeToken, readToken } from "@/lib/openrun/players";
import { OPENRUN_SHIM, openrunShim } from "@/lib/openrun/shim";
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

describe("open run players", () => {
  process.env.SESSION_SECRET ??= "test-secret";
  const id = "0b9f6c1e-0000-4000-8000-000000000001";

  it("keeps only a salted hash of a passcode", async () => {
    const a = await hashPasscode("012345");
    expect(a).not.toContain("012345");
    expect(a).not.toBe(await hashPasscode("012345"));
    expect(await checkPasscode("012345", a)).toBe(true);
    expect(await checkPasscode("012346", a)).toBe(false);
    expect(await checkPasscode("012345", null)).toBe(false);
  });

  it("only trusts a sign-in it made, until it runs out", () => {
    const t = makeToken({ id, epoch: 2, kind: "friend" }, 1000);
    expect(readToken(t, 2000)).toEqual({ id, epoch: 2 });
    expect(readToken(t.replace(".2.", ".3."), 2000)).toBeNull();
    expect(readToken(t, 1000 + 31 * 86_400_000)).toBeNull();
    expect(readToken("a.b.c.d", 2000)).toBeNull();
    expect(readToken(undefined)).toBeNull();
  });

  it("makes a script that runs, whatever the player's name is", () => {
    const shim = openrunShim({ api: "/api/openrun/", lock: "/openrun/login", lockText: "sign in", player: { id, name: "</script><b>", kind: "friend" } });
    expect(shim).not.toContain("</script>");
    expect(() => new Function(shim)).not.toThrow();
    expect(() => new Function(OPENRUN_SHIM)).not.toThrow();
  });
});
