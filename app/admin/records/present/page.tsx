import localFont from "next/font/local";
import { redirect } from "next/navigation";
import Present from "@/components/admin/records/present";
import { getActiveKid } from "@/lib/admin-context";
import { clipPath, stillPath } from "@/lib/records/art";
import { isMonth, type Slide } from "@/lib/records/model";
import { loadMonth, readObject, signed } from "@/lib/records/store";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

const jakarta = localFont({ src: "../../../fonts/plus-jakarta-sans-latin.woff2", weight: "200 800", variable: "--font-slides" });
const cormorant = localFont({ src: "../../../fonts/cormorant-garamond-latin-italic-600.woff2", weight: "600", style: "italic", variable: "--font-slides-line" });

/** The month's slides, full screen, with the moving pictures Google Slides can't keep. */
export default async function PresentPage(props: { searchParams: Promise<{ month?: string }> }) {
  const { month } = await props.searchParams;
  await requireAdmin(`/admin/records/present${isMonth(month) ? `?month=${month}` : ""}`);
  if (!isMonth(month)) redirect("/admin/records");
  const { row } = await loadMonth((await getActiveKid()).id, month);
  if (!row.deck_path) redirect(`/admin/records?month=${month}`);
  const slides = JSON.parse((await readObject(`${row.deck_path}.json`)).toString()) as Slide[];
  // Two moving pictures in a deck is plenty.
  const clips = [...new Set(slides.filter((s) => s.t === "subject").map((s) => clipPath(s.art)))].filter((c): c is string => !!c).slice(0, 2);
  const urls = await signed([...slides.flatMap((s) => (s.t === "work" ? s.photos : [stillPath(s.art)])), ...clips]);
  return (
    <div className={`${jakarta.variable} ${cormorant.variable}`}>
      <Present slides={slides} urls={urls} back={`/admin/records?month=${month}`} />
    </div>
  );
}
