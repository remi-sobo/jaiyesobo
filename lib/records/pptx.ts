import PptxGenJS from "pptxgenjs";
import { ART, CREAM, GOLD, INK, stillPath, wordsOn } from "@/lib/records/art";
import { layoutPhotos, type Slide } from "@/lib/records/model";

export type Pic = { data: Buffer; w: number; h: number };
const W = 13.333;
const H = 7.5;
const M = 0.89; // 128 px of 1920, from the style guide
const HEAD = "Plus Jakarta Sans ExtraBold";
const BODY = "Plus Jakarta Sans";
const LINE = "Cormorant Garamond SemiBold";

/** How many lines the words take at this size, so what comes after them never lands on top. */
function lines(text: string, pt: number, w: number, wide = 0.56) {
  const per = Math.max(4, Math.floor((w * 72) / (pt * wide)));
  return text.split("\n").reduce((n, para) => {
    let used = 0;
    let rows = 1;
    for (const word of para.split(" ")) {
      if (used && used + 1 + word.length > per) {
        rows += 1;
        used = word.length;
      } else used += (used ? 1 : 0) + word.length;
    }
    return n + rows;
  }, 0);
}

type Part = { text: string; font: string; pt: number; lead: number; gap: number; color: string; bold?: boolean; italic?: boolean; wide?: number; url?: string; squiggle?: boolean };
type Box = { x: number; y: number; w: number; h: number };

/** Stacks words down a column. If they don't fit, everything shrinks together, never below 18 pt. */
function stack(pg: PptxGenJS.Slide, parts: Part[], box: Box, middle = false) {
  const live = parts.filter((p) => p.text || p.squiggle);
  const at = (k: number) =>
    live.map((p) => {
      const pt = Math.max(18, Math.round(p.pt * k));
      return { p, pt, h: p.squiggle ? 0.24 : (lines(p.text, pt, box.w, p.wide) * pt * p.lead) / 72 + 0.06 };
    });
  const tall = (r: ReturnType<typeof at>) => r.reduce((n, x, i) => n + x.h + (i < r.length - 1 ? x.p.gap : 0), 0);
  let k = 1;
  let rows = at(k);
  while (tall(rows) > box.h && k > 0.45) rows = at((k -= 0.05));
  let y = box.y + (middle ? Math.max(0, (box.h - tall(rows)) / 2) : 0);
  for (const { p, pt, h } of rows) {
    if (p.squiggle) pg.addImage({ data: SQUIGGLE, x: box.x, y, w: 2.9, h: 0.24 });
    else
      pg.addText(p.text, {
        x: box.x, y, w: box.w, h, margin: 0, valign: "top", fontFace: p.font, fontSize: pt, color: p.color, bold: p.bold, italic: p.italic, lineSpacingMultiple: p.lead / 1.26,
        ...(p.url ? { hyperlink: { url: p.url }, underline: { style: "sng" as const } } : {}),
      });
    y += h + p.gap;
  }
}

const head = (text: string, pt: number, color: string, gap = 0.2): Part => ({ text, font: HEAD, pt, lead: 1.06, gap, color, wide: 0.57 });
const body = (text: string, color: string, pt = 24, gap = 0.16): Part => ({ text, font: BODY, pt, lead: 1.25, gap, color, bold: true });
const plain = (text: string, color: string, pt = 20, gap = 0.28): Part => ({ text, font: BODY, pt, lead: 1.32, gap, color, wide: 0.53 });
const line = (text: string, color: string, pt = 33, gap = 0.3): Part => ({ text, font: LINE, pt, lead: 1.1, gap, color, italic: true, wide: 0.42 });
const squiggle: Part = { text: "", font: "", pt: 0, lead: 0, gap: 0.22, color: "", squiggle: true };
/** The gold line only shows on the dark colors. */
const underline = (ink: string, gap: number): Part[] => (ink === CREAM ? [{ ...squiggle, gap }] : []);

/** Draws the slides as a PowerPoint file, which Drive turns into Google Slides that can still be edited. */
export async function renderPptx(slides: Slide[], opts: { title: string; photo: (path: string) => Promise<Pic | null> }): Promise<Buffer> {
  const p = new PptxGenJS();
  p.defineLayout({ name: "WIDE", width: W, height: H });
  p.layout = "WIDE";
  p.title = opts.title;
  const left: Box = { x: M, y: 0.8, w: 5.7, h: 5.9 };

  for (const s of slides) {
    const art = ART[s.art];
    const ink = wordsOn(art);
    const bright = art.ink === "cream" ? GOLD : INK;
    const pg = p.addSlide();
    pg.addNotes(s.say);

    if (s.t === "work") {
      pg.background = { color: CREAM };
      const side: Box = { x: 6.25, y: 0, w: W - 6.25, h: H };
      pg.addShape("rect", { ...side, fill: { color: art.bg }, line: { type: "none" } });
      const pics = (await Promise.all(s.photos.map(opts.photo))).filter((x): x is Pic => !!x);
      const inside: Box = { x: side.x + 0.45, y: 0.45, w: side.w - 0.9, h: H - 0.9 };
      if (pics.length) layoutPhotos(pics, inside).forEach((at, i) => pg.addImage({ data: dataUrl(pics[i]), ...at, altText: s.title }));
      else stack(pg, s.text ? [plain(s.cut ? `${s.text} ...` : s.text, ink, s.text.length > 320 ? 20 : 26)] : [line(s.quote || s.title, ink, 48)], { x: side.x + 0.7, y: 0.8, w: side.w - 1.4, h: H - 1.6 }, true);
      const quote = s.quote.replace(/^["“]|["”]$/g, "");
      stack(pg, [
        body(`${s.subject}, ${s.date}`, INK, 18, 0.14),
        head(s.title, 44, INK, 0.3),
        line(quote && (pics.length || s.text) ? `“${quote}”` : "", INK, 30),
        body(s.did ? "What I did" : "", INK, 20, 0.04), plain(s.did, INK),
        body(s.shows ? "What this shows" : "", INK, 20, 0.04), plain(s.shows, INK),
        { ...body(s.link?.label ?? "", INK, 20, 0), url: s.link?.url },
      ], { x: M, y: 0.7, w: 4.85, h: 6.1 });
      continue;
    }

    pg.background = { color: art.bg };
    if (s.t === "next") {
      stack(pg, [
        body(`Where ${s.subject === "PE and sport" || s.subject === "English" ? s.subject : s.subject.toLowerCase()} goes next`, ink, 26, 0.3),
        head(s.focus || s.started, 60, bright, 0.5),
        ...(s.focus && s.started ? [body("Where it started", ink, 20, 0.04), plain(s.started, ink, 24)] : []),
        ...(s.why ? [body("Why", ink, 20, 0.04), plain(s.why, ink, 24)] : []),
        ...(s.by ? [body("By when", ink, 20, 0.04), plain(s.by, ink, 24)] : []),
      ], { x: M, y: 0.85, w: W - 2 * M - 0.6, h: 5.8 }, true);
      continue;
    }

    const pic = await opts.photo(stillPath(s.art));
    if (pic) pg.addImage({ data: dataUrl(pic), x: 0, y: 0, w: W, h: H });
    if (s.t === "cover") {
      stack(pg, [head(s.kid, 92, ink, 0.1), ...underline(ink, 0.3), line(s.month, ink, 46, 0.45), body(s.line, ink, 20)], left, true);
    } else if (s.t === "glance") {
      stack(pg, [head("This month", 54, ink, 0.2), line(s.summary, ink, 30, 0.4), ...s.subjects.map((x) => body(x, ink, 26, 0.13))], left, true);
    } else if (s.t === "subject") {
      stack(pg, [
        head(s.subject, 72, ink, 0.1), ...underline(ink, 0.35),
        ...(s.studied.length ? [body("We studied", bright, 20, 0.08), ...s.studied.map((x) => body(x, ink, 24, 0.12))] : []),
        ...(s.before ? [line(`Last month we said: ${s.before}`, ink, 30, 0)] : []),
      ], left, true);
    } else {
      stack(pg, [
        head(s.rows.length ? "What’s next" : "Thank you", 60, ink, 0.35),
        ...s.rows.flatMap((r) => [body(r.subject, ink, 24, 0.02), plain(r.focus, ink, 20, 0.2)]),
        line(`Ask ${s.kid} a question.`, ink, 34, 0),
      ], { ...left, w: 5.2 }, true);
    }
  }
  return (await p.write({ outputType: "nodebuffer" })) as Buffer;
}

const dataUrl = (p: Pic) => `data:image/jpeg;base64,${p.data.toString("base64")}`;
// The gold line from the style guide, as a 2x PNG so Google Slides keeps it.
const SQUIGGLE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAoIAAAA0BAMAAADs0kRnAAAAMFBMVEVMaXHjtU7jtU7jtU7jtU7jtU7jtU7jtU7jtU7jtU7jtU7jtU7jtU7jtU7itE7jtU/Y+I4iAAAAD3RSTlMAD2VB0PKtm77jiC54Uh/LSOnXAAAACXBIWXMAABDrAAAQ6wFQlOh8AAAEUElEQVR42u1bTUgbQRjN4jElmHoUhRrQEtfiD7SgxlOapLl4iVXpIWCtP0EoWJvYkN78SUXIRa2eBCsqQSEaejKWYsEUqwX1UKjRKjna5JQt5lC2URubZGf2L7ObSOedgzv79pv3vTffqFBgYGBgYGBgYABQ6tftk9teR5fD4fR6d8oO1k8xKTwR3t+2D83STFATBmdVUyFmiAWEXzsI4i6NR1P37iqmCoRibScXe9ew2Kowi+ko0r6hBWLa1YR5S9IXHKZFweI6xuwpiMYBOgtY+mr+8/KraKazxdTKSS6Wrpynnuacv7UBGgmosUPZ1/7gou19zC1/gV4aHdrkLcSSl5dP/Z1L/hqf0WgRl08RiXLr1TNjOWwf7N233dS9XHZU1/DhVK2ORqPrfh25bXc/snKQaKyUZfU/PddPzFVCCnhYbJ6tqgEWgYnw/iK77W77VCh9B0l5no8lIehIr909pNfrTe4R53JZA7pgX/IKGthcGh5qVhwafAjn8HxFWg7r074g5Fl+beckQGcMLhRRqmAeQp9xV0AvCJPwAB3rP5G6gyTxC7RRalmzvcWWXaxXlQO1LD6qEfzWRO0SbKXxDp8k/KnuZqz+CeMnkYVZPrFeI/IjE/VA/zwlVryINdh64x0S1CFj9fHqTIPB26BRhjkRpRgYRm9CoKEwjnovZ2zgC8m9k8GfR6CHdR0KKp21XpTll9ocK4al51D5mVFFHelLD4gxuPzlC2wAjfcQvd/GklVSDlXlDLVo3eNnMLhh4lGK4S2Q/hn3ULo08BEFmp7ClO/4C3BIEZunRuca4CyGwYen5j0F6pwDlHGqL1sOAdvHnP43b3sQpFJq2rbJoJHwk3bw6ZVZkgwbAXpNarwGLX/nXzMsLtzAUC3tMzMtAgo0kWcT+SUBcsfLkmPf7ikkQhFYEMUGZpB8Z3YQheI9sKK6N/9NaImo/2ICaaXR4PyLlKmrYAtYEZZ+HxptbWV+/edMmwLusESYNZDyFc3XUmd/ZcUsimPYElA5x94BeMkc3rBPwLJkkZIiKzDNB5hDOmbja2GV4PY3Dlq9UrhehIWPJpMNpFqm8zMYh3TcVslJoirUKUS+U2pwjL/AK0OclwvkbCBCOExEUtcBdCeoaoOQ8gBt4Cs0izRoxEZQ0H42yz3bBQSJ1IPczYPV9Go805Hwdskm3z8uf/H4WNxVg05rvg0xeNVh0n3p3e6uLoe9Z0g/w/Yi1DhbJ7/FDCkCS5FLFSmjJlfzBNW3ZgT+i8v/37easww+ytogdHwh/jQRUdj7ni2HZrnk+2w/2JOWQqiJEZcmD65YEfW9N4G/JNRn/jrdUWJQmVd3TiNL1nyfQec9VCHhB6Cxfh8mLu0YdkGIIlIyje9vGCJ8bypOzeHyg5PIZWETB8b4ijGXhdX2wGKzYe4Q/7cAT/OlIxd79JN/z49bZvRuZyLnYV5EGbBSNSYBAwMDQzT+ACr5SOXpiiVVAAAAAElFTkSuQmCC";
