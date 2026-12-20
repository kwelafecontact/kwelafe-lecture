"use client";
// Paysage vivant de La Réunion : le ciel suit l'heure de l'île, les couches bougent avec le doigt
// ou la souris et avec le défilement, les nuages dérivent, un paille-en-queue traverse le ciel.
import { useEffect, useRef } from "react";

type Phase = "nuit" | "aube" | "jour" | "soir";
const CIELS: Record<Phase, { c: [string, string, string]; soleil: string; sx: number; sy: number; etoiles: number; brume: number }> = {
  nuit: { c: ["#06122a", "#12325a", "#285a7c"], soleil: "#dfe8f5", sx: 250, sy: 120, etoiles: 1, brume: 0.16 },
  aube: { c: ["#27466f", "#d9806a", "#f6c98c"], soleil: "#ffe2a8", sx: 760, sy: 215, etoiles: 0.1, brume: 0.42 },
  jour: { c: ["#2f78b8", "#7ab8da", "#d8edf0"], soleil: "#fff4cc", sx: 690, sy: 95, etoiles: 0, brume: 0.5 },
  soir: { c: ["#1c3358", "#c4627a", "#f3a56c"], soleil: "#ffd08a", sx: 280, sy: 210, etoiles: 0.15, brume: 0.4 },
};

function phaseReunion(): Phase {
  const h = Number(new Intl.DateTimeFormat("fr-FR", { hour: "numeric", hourCycle: "h23", timeZone: "Indian/Reunion" }).format(new Date()));
  if (h >= 19 || h < 5) return "nuit";
  if (h < 8) return "aube";
  if (h < 17) return "jour";
  return "soir";
}

const ETOILES = Array.from({ length: 34 }, (_, i) => ({ x: (i * 197) % 1000, y: (i * 73) % 170, r: 0.8 + ((i * 7) % 5) / 6 }));

export default function HeroIle() {
  const racine = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = racine.current;
    if (!el) return;
    const p = CIELS[phaseReunion()];
    el.style.setProperty("--ciel1", p.c[0]);
    el.style.setProperty("--ciel2", p.c[1]);
    el.style.setProperty("--ciel3", p.c[2]);
    el.style.setProperty("--soleil", p.soleil);
    el.style.setProperty("--sx", `${p.sx}px`);
    el.style.setProperty("--sy", `${p.sy}px`);
    el.style.setProperty("--etoiles", String(p.etoiles));
    el.style.setProperty("--brume", String(p.brume));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const couches = Array.from(el.querySelectorAll<SVGGElement>("[data-p]"));
    let nx = 0, ny = 0, sc = 0, rafId = 0;
    const dessiner = () => {
      rafId = 0;
      for (const g of couches) {
        const f = Number(g.dataset.p);
        g.style.transform = `translate3d(${(-nx * f * 26).toFixed(1)}px, ${(-ny * f * 9 + sc * f * 0.22).toFixed(1)}px, 0)`;
      }
    };
    const planifier = () => { if (!rafId) rafId = requestAnimationFrame(dessiner); };
    const bouge = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      planifier();
    };
    const quitte = () => { nx = 0; ny = 0; planifier(); };
    const defile = () => { sc = Math.min(window.scrollY, 400); planifier(); };
    el.addEventListener("pointermove", bouge);
    el.addEventListener("pointerleave", quitte);
    window.addEventListener("scroll", defile, { passive: true });
    return () => {
      el.removeEventListener("pointermove", bouge);
      el.removeEventListener("pointerleave", quitte);
      window.removeEventListener("scroll", defile);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div ref={racine} className="v2-ile" aria-hidden="true">
      <svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice" focusable="false">
        <defs>
          <linearGradient id="ile-ciel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: "var(--ciel1)" }} />
            <stop offset=".55" style={{ stopColor: "var(--ciel2)" }} />
            <stop offset="1" style={{ stopColor: "var(--ciel3)" }} />
          </linearGradient>
          <radialGradient id="ile-halo">
            <stop offset="0" style={{ stopColor: "var(--soleil)", stopOpacity: 0.95 }} />
            <stop offset=".35" style={{ stopColor: "var(--soleil)", stopOpacity: 0.35 }} />
            <stop offset="1" style={{ stopColor: "var(--soleil)", stopOpacity: 0 }} />
          </radialGradient>
          <linearGradient id="ile-lointain" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#355f7e" />
            <stop offset="1" stopColor="#2c5a6a" />
          </linearGradient>
          <linearGradient id="ile-milieu" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1f5a52" />
            <stop offset="1" stopColor="#154236" />
          </linearGradient>
        </defs>
        <rect width="1000" height="400" fill="url(#ile-ciel)" />
        <g className="ile-etoiles" style={{ opacity: "var(--etoiles)" } as React.CSSProperties}>
          {ETOILES.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" />)}
        </g>
        <g data-p="0.25" className="ile-couche">
          <circle className="ile-halo" cx="0" cy="0" r="170" fill="url(#ile-halo)" style={{ transform: "translate(var(--sx), var(--sy))" }} />
          <circle cx="0" cy="0" r="22" style={{ transform: "translate(var(--sx), var(--sy))", fill: "var(--soleil)" }} />
        </g>
        <g data-p="0.4" className="ile-couche">
          <path d="M-40 400V250L90 235 160 215 240 170 300 150 350 120 390 112 430 108 470 122 520 150 580 172 650 168 720 190 800 178 880 205 1040 215V400Z" fill="url(#ile-lointain)" opacity=".7" />
          <path d="M640 250 700 206 736 206 806 252Z" fill="#2a4a58" opacity=".85" />
        </g>
        <g className="ile-brume ile-brume-a" data-p="0.55"><ellipse cx="300" cy="262" rx="260" ry="26" fill="#fff" /><ellipse cx="780" cy="250" rx="220" ry="22" fill="#fff" /></g>
        <g data-p="0.7" className="ile-couche">
          <path d="M-40 400V292L60 270 110 285 170 250 230 272 300 240 360 268 430 236 500 270 570 245 640 276 720 255 790 282 860 262 1040 285V400Z" fill="url(#ile-milieu)" />
        </g>
        <g className="ile-brume ile-brume-b" data-p="0.85"><ellipse cx="520" cy="318" rx="300" ry="20" fill="#fff" /><ellipse cx="110" cy="330" rx="180" ry="16" fill="#fff" /></g>
        <g className="ile-oiseau" data-p="0.5">
          <g className="ile-vol">
            <path d="M0 0Q12-4 24 0Q12 3 0 0Z" fill="#fff" />
            <path className="ile-aile" d="M9 -1Q15 -13 27 -16Q21 -6 14 0Z" fill="#fff" />
            <path d="M0 0 -52 9M2 1 -46 15" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" fill="none" />
          </g>
        </g>
        <g data-p="1" className="ile-couche">
          <path d="M-40 400V338Q120 312 250 332T500 326T760 336T1040 318V400Z" fill="#0f3b2a" />
        </g>
      </svg>
    </div>
  );
}
