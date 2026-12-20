"use client";
// Entrée immersive d'une section : photo plein écran qui respire, parallaxe, brume,
// braises (volcan) et petites gerbes d'étincelles à chaque toucher. Tout s'arrête hors écran.
import Link from "next/link";
import { useEffect, useRef } from "react";
import IcoV2 from "./IcoV2";

type Props = {
  photo: string; ton?: "braise" | "brume"; surtitre: string; titre: string; sous?: string;
  retour?: string; avatar?: string; droite?: React.ReactNode; children?: React.ReactNode;
};

const BRAISES = Array.from({ length: 16 }, (_, i) => ({ x: (i * 61 + 7) % 100, d: 5 + ((i * 7) % 6), r: ((i * 13) % 9) / 3, t: 2 + (i % 3) }));

export default function HeroSection({ photo, ton = "brume", surtitre, titre, sous, retour = "/nouveau", avatar, droite, children }: Props) {
  const el = useRef<HTMLElement>(null);

  useEffect(() => {
    const e = el.current;
    if (!e) return;
    const reduit = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true, raf = 0, mx = 0, my = 0, sc = 0;
    const ecrire = () => { raf = 0; e.style.setProperty("--px", mx.toFixed(1) + "px"); e.style.setProperty("--py", (my + sc).toFixed(1) + "px"); };
    const plan = () => { if (!raf) raf = requestAnimationFrame(ecrire); };
    const bouge = (ev: PointerEvent) => {
      if (reduit.matches || !visible || ev.pointerType !== "mouse") return;
      const r = e.getBoundingClientRect();
      mx = ((ev.clientX - r.left) / r.width - 0.5) * 16; my = ((ev.clientY - r.top) / r.height - 0.5) * 10; plan();
    };
    const quitte = () => { mx = 0; my = 0; plan(); };
    const defile = () => { if (reduit.matches || !visible) return; sc = Math.min(window.scrollY, 260) * 0.08; plan(); };
    // Gerbe d'étincelles au toucher (pas sur les liens ni les boutons)
    const touche = (ev: PointerEvent) => {
      if (reduit.matches || !visible) return;
      if ((ev.target as HTMLElement).closest("a,button")) return;
      const r = e.getBoundingClientRect();
      for (let i = 0; i < 9; i++) {
        const s = document.createElement("i");
        s.className = "sec-etincelle";
        const a = (Math.PI * 2 * i) / 9 + Math.random() * 0.6, d = 28 + Math.random() * 46;
        s.style.left = ev.clientX - r.left + "px"; s.style.top = ev.clientY - r.top + "px";
        s.style.setProperty("--dx", Math.cos(a) * d + "px"); s.style.setProperty("--dy", Math.sin(a) * d - 18 + "px");
        e.appendChild(s); setTimeout(() => s.remove(), 900);
      }
    };
    const io = new IntersectionObserver(([x]) => { visible = x.isIntersecting; e.classList.toggle("sec-pause", !visible); }, { threshold: 0.05 });
    io.observe(e);
    e.addEventListener("pointermove", bouge); e.addEventListener("pointerleave", quitte); e.addEventListener("pointerdown", touche);
    window.addEventListener("scroll", defile, { passive: true });
    return () => {
      io.disconnect(); e.removeEventListener("pointermove", bouge); e.removeEventListener("pointerleave", quitte);
      e.removeEventListener("pointerdown", touche); window.removeEventListener("scroll", defile);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section ref={el} className={`v2-sec-hero sec-${ton}`}>
      <div className="sec-fond">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} alt="" fetchPriority="high" decoding="async" />
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="sec-brume sec-brume-1" src="/kwelafe/hero/fog-3.webp" alt="" aria-hidden="true" decoding="async" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="sec-brume sec-brume-2" src="/kwelafe/hero/fog-4.webp" alt="" aria-hidden="true" decoding="async" />
      {ton === "braise" && (
        <div className="sec-braises" aria-hidden="true">
          {BRAISES.map((b, i) => <i key={i} style={{ left: b.x + "%", animationDuration: b.d + "s", animationDelay: -b.r * 2 + "s", width: b.t, height: b.t }} />)}
        </div>
      )}
      <div className="sec-voile" aria-hidden="true" />
      <div className="sec-haut">
        <Link href={retour} className="v2-rond" aria-label="Revenir"><IcoV2 n="retour" t={16} c="#18432d" /></Link>
        {droite ?? (
          <Link href="/nouveau/mon-espace" className="v2-imm-avatar" aria-label="Mon profil">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={avatar || "/pictos/avatars/avatar-paille-en-queue.webp"} alt="" width={40} height={40} />
          </Link>
        )}
      </div>
      <div className="sec-texte">
        <span>{surtitre}</span>
        <h1>{titre}</h1>
        {sous && <p>{sous}</p>}
        {children}
      </div>
    </section>
  );
}
