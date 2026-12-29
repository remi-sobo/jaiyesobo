"use client";

/** Opens every folded part first, so the printed page has all of it. */
export default function PrintButton({ className }: { className: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        document.querySelectorAll<HTMLDetailsElement>("main details").forEach((d) => (d.open = true));
        window.print();
      }}
    >
      Print or save as PDF
    </button>
  );
}
