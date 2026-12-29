import { gunzipSync } from "node:zlib";
import { NextResponse } from "next/server";
import { liveRelease, parseRange, preparePage, readFile } from "@/lib/openrun/store";

/** Sends the game page or one of its files. The caller has already checked who's asking. */
export async function serveGame(req: Request, name: string, opts: { base: string; shim: string; songs: boolean }) {
  try {
    const release = await liveRelease(!name);
    const file = release?.files[name || "index.html"];
    if (!release || !file) return new NextResponse("Not found", { status: 404 });

    if (!name) {
      const raw = await readFile(file.h);
      const html = Buffer.from(file.gz ? gunzipSync(raw) : raw).toString("utf8");
      return new NextResponse(preparePage(html, release, opts.shim, opts.base), {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store" },
      });
    }
    if (!opts.songs && file.type.startsWith("audio")) return new NextResponse("Not found", { status: 404 });

    // Named by hash, so a page that's still open keeps getting the files it started with.
    const v = new URL(req.url).searchParams.get("v");
    const hash = v && /^[0-9a-f]{64}$/.test(v) ? v : file.h;
    if (!opts.songs && Object.values(release.files).some((f) => f.h === hash && f.type.startsWith("audio"))) return new NextResponse("Not found", { status: 404 });
    const bytes = await readFile(hash);
    const headers: Record<string, string> = {
      "Content-Type": file.type,
      "Cache-Control": v ? "private, max-age=31536000, immutable" : "private, max-age=604800",
      "X-Content-Type-Options": "nosniff",
    };
    if (file.gz) {
      headers["Content-Encoding"] = "gzip";
      return new NextResponse(bytes, { headers });
    }

    // Safari won't play a song unless it can ask for part of it.
    headers["Accept-Ranges"] = "bytes";
    const range = parseRange(req.headers.get("range"), bytes.length);
    if (range === "bad") {
      return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${bytes.length}` } });
    }
    if (range) {
      headers["Content-Range"] = `bytes ${range.start}-${range.end}/${bytes.length}`;
      return new NextResponse(bytes.slice(range.start, range.end + 1), { status: 206, headers });
    }
    return new NextResponse(bytes, { headers });
  } catch (err) {
    console.error(JSON.stringify({ scope: "openrun.file", name, err: String(err) }));
    return new NextResponse("The game couldn't load. Try again in a minute.", { status: 502 });
  }
}
