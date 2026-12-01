"use client";
// Rangée qui défile, avec des flèches pour passer d'un jeu à l'autre (les flèches disparaissent aux extrémités).
import { useCallback, useEffect, useRef, useState } from "react";

export default function RangeeFleches({ className, label, children }: { className: string; label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [peut, setPeut] = useState({ g: false, d: false });
  const maj = useCallback(() => {
    const e = ref.current; if (!e) return;
    setPeut({ g: e.scrollLeft > 8, d: e.scrollLeft + e.clientWidth < e.scrollWidth - 8 });
  }, []);
  useEffect(() => {
    maj();
    const e = ref.current;
    window.addEventListener("resize", maj);
    const o = typeof ResizeObserver !== "undefined" && e ? new ResizeObserver(maj) : null;
    if (o && e) o.observe(e);
    return () => { window.removeEventListener("resize", maj); o?.disconnect(); };
  }, [maj]);
  const aller = (sens: 1 | -1) => ref.current?.scrollBy({ left: sens * Math.max(240, ref.current.clientWidth * 0.8), behavior: "smooth" });
  return (
    <div className="rangee-fleches">
      {peut.g && <button type="button" className="fleche fleche-g" onClick={() => aller(-1)} aria-label={`${label} : précédent`}>‹</button>}
      <div ref={ref} className={className} onScroll={maj}>{children}</div>
      {peut.d && <button type="button" className="fleche fleche-d" onClick={() => aller(1)} aria-label={`${label} : suivant`}>›</button>}
    </div>
  );
}
