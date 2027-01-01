"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ART, clipPath, CREAM, GOLD, INK, stillPath, wordsOn } from "@/lib/records/art";
import type { Slide } from "@/lib/records/model";

// Sizes are in cqw, so a slide keeps its shape on any screen. 1cqw is 19.2px on a 1920px slide.
const head = "font-extrabold leading-none tracking-[-0.03em] text-balance";
const line = "font-[family-name:var(--font-slides-line)] font-semibold italic leading-[1.1]";

export default function Present({ slides, urls, back }: { slides: Slide[]; urls: Record<string, string>; back: string }) {
  const router = useRouter();
  const [at, setAt] = useState(0);
  const [notes, setNotes] = useState(false);
  const go = useCallback((n: number) => setAt((x) => Math.min(slides.length - 1, Math.max(0, x + n))), [slides.length]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (["ArrowRight", "PageDown", " "].includes(e.key)) { e.preventDefault(); go(1); }
      else if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); go(-1); }
      else if (e.key.toLowerCase() === "n") setNotes((x) => !x);
      else if (e.key === "Escape") router.push(back);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [go, router, back]);
  const s = slides[at];
  const btn = "min-h-11 min-w-11 rounded-md px-3 text-white/85 hover:text-white disabled:opacity-30";

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black font-[family-name:var(--font-slides)]">
      <div className="flex min-h-0 flex-1 items-center justify-center" style={{ containerType: "size" }}>
        <div className="relative overflow-hidden" style={{ width: "min(100cqw, 177.78cqh)", aspectRatio: "16 / 9", containerType: "inline-size" }} onClick={(e) => go(e.clientX < window.innerWidth / 3 ? -1 : 1)}>
          <View key={at} s={s} urls={urls} />
        </div>
      </div>
      {notes && <p className="max-h-[32vh] shrink-0 overflow-y-auto bg-[#F5F0E8] px-5 py-4 text-xl leading-relaxed font-medium whitespace-pre-line text-[#0F1F14] md:px-10" aria-live="polite">{s.say}</p>}
      <div className="flex shrink-0 items-center justify-between px-2">
        <button type="button" className={btn} onClick={() => router.push(back)}>Close</button>
        <div className="flex items-center">
          <button type="button" aria-label="Back one slide" className={btn} disabled={at === 0} onClick={() => go(-1)}>‹</button>
          <span className="text-sm text-white/85 tabular-nums">{at + 1} of {slides.length}</span>
          <button type="button" aria-label="Next slide" className={btn} disabled={at === slides.length - 1} onClick={() => go(1)}>›</button>
        </div>
        <button type="button" aria-pressed={notes} className={btn} onClick={() => setNotes(!notes)}>{notes ? "Hide notes" : "Notes"}</button>
      </div>
    </div>
  );
}

/* eslint-disable @next/next/no-img-element -- private pictures behind short-lived links */
function View({ s, urls }: { s: Slide; urls: Record<string, string> }) {
  const art = ART[s.art];
  const ink = `#${wordsOn(art)}`;
  const bright = art.ink === "cream" ? `#${GOLD}` : ink;
  const bg = `#${art.bg}`;
  const pad = "absolute inset-y-0 left-[6.67cqw] flex flex-col justify-center";

  if (s.t === "work") {
    const pics = s.photos.filter((p) => urls[p]);
    const quote = s.quote.replace(/^["“]|["”]$/g, "");
    return (
      <div className="absolute inset-0 flex" style={{ background: `#${CREAM}`, color: `#${INK}` }}>
        <div className="flex w-[46.9%] flex-col overflow-y-auto py-[5cqw] pr-[3.5cqw] pl-[6.67cqw]">
          <p className="text-[1.9cqw] font-bold">{s.subject}, {s.date}</p>
          <h2 className={`${head} mt-[1cqw] text-[4.4cqw]`}>{s.title}</h2>
          {quote && (pics.length || s.text) ? <p className={`${line} mt-[1.8cqw] text-[3.1cqw]`}>“{quote}”</p> : null}
          {s.did && <><h3 className="mt-[2.2cqw] text-[1.9cqw] font-bold">What I did</h3><p className="mt-[.3cqw] text-[2cqw] leading-[1.35] font-medium">{s.did}</p></>}
          {s.shows && <><h3 className="mt-[1.6cqw] text-[1.9cqw] font-bold">What this shows</h3><p className="mt-[.3cqw] text-[2cqw] leading-[1.35] font-medium">{s.shows}</p></>}
          {s.link && <a href={s.link.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="mt-[1.8cqw] text-[2cqw] font-bold underline">{s.link.label}</a>}
        </div>
        <div className="flex h-full flex-1 items-center justify-center p-[3cqw]" style={{ background: bg, color: ink }}>
          {pics.length ? (
            <div className={`grid h-full w-full gap-[1.5cqw] ${pics.length > 1 ? "grid-cols-2" : ""} ${pics.length > 2 ? "grid-rows-2" : ""}`}>
              {pics.map((p) => <img key={p} src={urls[p]} alt={s.title} className="h-full min-h-0 w-full min-w-0 object-contain" />)}
            </div>
          ) : s.text ? <p className={`px-[2cqw] leading-[1.4] font-medium whitespace-pre-line ${s.text.length > 320 ? "text-[1.95cqw]" : "text-[2.5cqw]"}`}>{s.text}{s.cut ? " ..." : ""}</p>
            : <p className={`${line} px-[2cqw] text-[5cqw]`}>{quote || s.title}</p>}
        </div>
      </div>
    );
  }
  if (s.t === "next") {
    return (
      <div className="absolute inset-0 flex flex-col justify-center px-[6.67cqw]" style={{ background: bg, color: ink }}>
        <p className="text-[2.6cqw] font-bold">Where {["English", "PE and sport"].includes(s.subject) ? s.subject : s.subject.toLowerCase()} goes next</p>
        <h2 className={`${head} mt-[1.5cqw] max-w-[78cqw] text-[6.3cqw]`} style={{ color: bright }}>{s.focus || s.started}</h2>
        {[["Where it started", s.focus ? s.started : ""], ["Why", s.why], ["By when", s.by]].filter(([, v]) => v).map(([k, v]) => (
          <div key={k} className="mt-[2cqw]"><h3 className="text-[2cqw] font-bold">{k}</h3><p className="text-[2.5cqw] leading-[1.3] font-medium">{v}</p></div>
        ))}
      </div>
    );
  }
  const clip = s.t === "subject" ? urls[clipPath(s.art) ?? ""] : undefined;
  return (
    <div className="absolute inset-0" style={{ background: bg, color: ink }}>
      {clip ? <video src={clip} poster={urls[stillPath(s.art)]} autoPlay muted loop playsInline className="absolute inset-0 h-full w-full object-cover motion-reduce:hidden" /> : null}
      <img src={urls[stillPath(s.art)]} alt="" className={`absolute inset-0 h-full w-full object-cover ${clip ? "hidden motion-reduce:block" : ""}`} />
      {s.t === "cover" && (
        <div className={pad}><h1 className={`${head} text-[9.6cqw]`}>{s.kid}</h1><p className={`${line} mt-[1.5cqw] text-[4.8cqw]`}>{s.month}</p><p className="mt-[2.6cqw] text-[2.1cqw] leading-[1.35] font-bold whitespace-pre-line">{s.line}</p></div>
      )}
      {s.t === "glance" && (
        <div className={`${pad} w-[40cqw]`}><h2 className={`${head} text-[5.6cqw]`}>This month</h2>{s.summary && <p className={`${line} mt-[1.5cqw] text-[3.1cqw]`}>{s.summary}</p>}<ul className="mt-[2.4cqw] space-y-[.8cqw] text-[2.7cqw] leading-tight font-bold">{s.subjects.map((x) => <li key={x}>{x}</li>)}</ul></div>
      )}
      {s.t === "subject" && (
        <div className={`${pad} w-[42cqw]`}>
          <h2 className={`${head} text-[7.5cqw]`}>{s.subject}</h2>
          {art.ink === "cream" && <svg viewBox="0 0 420 34" preserveAspectRatio="none" aria-hidden className="mt-[1.3cqw] h-[1.8cqw] w-[21cqw]"><path d="M6 22C60 4 92 34 146 18S236 6 290 20 370 26 414 12" fill="none" stroke={`#${GOLD}`} strokeWidth="8" strokeLinecap="round" /></svg>}
          {s.studied.length > 0 && <><p className="mt-[2.4cqw] text-[2.1cqw] font-bold" style={{ color: bright }}>We studied</p><ul className="mt-[.6cqw] space-y-[.7cqw] text-[2.5cqw] leading-tight font-bold">{s.studied.map((x) => <li key={x}>{x}</li>)}</ul></>}
          {s.before && <p className={`${line} mt-[2cqw] text-[3.1cqw]`}>Last month we said: {s.before}</p>}
        </div>
      )}
      {s.t === "close" && (
        <div className={`${pad} w-[38cqw]`}><h2 className={`${head} text-[6.3cqw]`}>{s.rows.length ? "What’s next" : "Thank you"}</h2>{s.rows.map((r) => <div key={r.subject} className="mt-[1.4cqw]"><h3 className="text-[2.3cqw] leading-tight font-bold">{r.subject}</h3><p className="text-[1.95cqw] leading-snug font-medium">{r.focus}</p></div>)}<p className={`${line} mt-[2.2cqw] text-[3.5cqw]`}>Ask {s.kid} a question.</p></div>
      )}
    </div>
  );
}
