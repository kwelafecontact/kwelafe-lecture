"use client";
// Hero immersif photoréaliste : quatre paysages (aube, jour, crépuscule, nuit) fondus selon l'heure
// de La Réunion, nuages et brume qui dérivent, fougères au vent, parallaxe, lueur, paille-en-queue.
// Les animations s'arrêtent hors écran, onglet caché, « réduire les animations » ou appareil modeste.
// Mode test (curseur horaire, cycle démo, ambiances) : ajouter ?heroTest=1 à l'adresse.
import { useEffect, useRef, useState } from "react";

const D = "/kwelafe/hero/";
const PHASES = ["aube", "jour", "soir", "nuit"] as const;
// Fond affiché pour chaque phase : 0 aube, 1 jour, 2 crépuscule, 3 nuit
const ARRETS: [number, number][] = [[0, 3], [300, 3], [390, 0], [510, 1], [990, 1], [1080, 2], [1170, 3], [1440, 3]];
const LUEUR = [0, 1, 2, 3, 3, 3];
const LUMI = [0.79, 0.93, 0.58, 0.34];
const SEQ = [0, 1, 2, 3, 4, 5, 2, 2, 2, 2, 2, 2];

function minutesReunion(): number {
  const p = new Intl.DateTimeFormat("fr-FR", { timeZone: "Indian/Reunion", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
  return Number(p.find((x) => x.type === "hour")!.value) * 60 + Number(p.find((x) => x.type === "minute")!.value);
}

function melange(n: number) {
  n = ((Math.round(n) % 1440) + 1440) % 1440;
  let i = 0;
  while (i < ARRETS.length - 2 && n >= ARRETS[i + 1][0]) i++;
  const [a, ai] = ARRETS[i], [b, bi] = ARRETS[i + 1];
  const f = (n - a) / (b - a);
  return { ai, bi, f, fort: ai === bi ? ai : f < 0.5 ? ai : bi, nuit: n >= 1200 || n < 300 };
}

const AMBIANCES: [string, number | null][] = [["Auto", null], ["Aube", 360], ["Journée", 720], ["Crépuscule", 1080], ["Nuit", 1320]];

export default function HeroIle() {
  const racine = useRef<HTMLDivElement>(null);
  const [test, setTest] = useState(false);
  const [minute, setMinute] = useState(0);
  const [amb, setAmb] = useState("Auto");
  const reglage = useRef<{ set: (n: number) => void; auto: (b: boolean) => void; cycle: (b: boolean) => void } | null>(null);
  const [cycle, setCycle] = useState(false);

  useEffect(() => {
    const el = racine.current;
    if (!el) return;
    setTest(new URLSearchParams(location.search).get("heroTest") === "1");

    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const reduit = matchMedia("(prefers-reduced-motion: reduce)");
    const modeste = !!nav.connection?.saveData || (nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2;
    const mobile = matchMedia("(max-width: 700px)").matches;
    el.classList.toggle("ile-modeste", modeste);

    const fonds = Array.from(el.querySelectorAll<HTMLImageElement>(".ile-fond"));
    const fogs = Array.from(el.querySelectorAll<HTMLImageElement>(".ile-brume"));
    const floras = Array.from(el.querySelectorAll<HTMLImageElement>(".ile-flore"));
    const lueur = el.querySelector<HTMLImageElement>(".ile-lueur")!;
    const oiseau = el.querySelector<HTMLImageElement>(".ile-oiseau")!;
    const charge = (img: HTMLImageElement, src: string) => { if (img.dataset.s !== src) { img.dataset.s = src; img.src = src; } };
    const fond = (j: number) => D + (mobile ? "bg-m-" : "bg-") + j + ".webp";

    let animer = !reduit.matches && !modeste;
    let visible = true, auto = true, cycleOn = false, vitesse = 20000, h = minutesReunion(), timer = 0, tw = 0;
    let derniere = -1;

    const appliquer = (n: number) => {
      h = ((Math.round(n) % 1440) + 1440) % 1440;
      const m = melange(h);
      if (m.ai !== derniere || m.ai !== m.bi) {
        // on ne charge que les fonds nécessaires : la phase courante et la suivante pendant le fondu
        charge(fonds[m.ai], fond(m.ai));
        if (m.ai !== m.bi) charge(fonds[m.bi], fond(m.bi));
        derniere = m.ai;
      }
      fonds.forEach((f, j) => {
        f.style.zIndex = String(j === m.ai ? 1 : j === m.bi ? 2 : 0);
        f.style.opacity = String(m.ai === m.bi ? (j === m.ai ? 1 : 0) : j === m.ai ? 1 : j === m.bi ? m.f : 0);
      });
      charge(lueur, D + "light-" + LUEUR[m.fort] + ".webp");
      el.style.setProperty("--lueur", String(m.fort === 1 ? 0.1 : m.fort === 3 ? 0.08 : 0.2));
      el.style.setProperty("--lueur-x", m.fort === 2 ? "57%" : "-9%");
      el.style.setProperty("--lumi", String(LUMI[m.fort]));
      el.classList.toggle("ile-nuit", m.nuit);
      setMinute(h);
    };

    // ressources secondaires : après le premier affichage, et seulement en mode complet
    const secondaires = () => {
      if (modeste) return;
      fogs.forEach((f, i) => charge(f, D + "fog-" + (3 + i) + ".webp"));
      charge(floras[0], D + "flora-0.webp");
      charge(floras[1], D + "flora-5.webp");
      charge(oiseau, D + "birds-0.webp");
    };
    appliquer(h);
    const idle = (window as unknown as { requestIdleCallback?: (f: () => void) => number }).requestIdleCallback;
    const tId = idle ? idle(secondaires) : window.setTimeout(secondaires, 400);

    // Oiseau : changement d'image uniquement quand l'animation tourne
    let fr = 0, ti = 0;
    const battre = () => { if (animer && visible && !document.hidden && !el.classList.contains("ile-nuit")) charge(oiseau, D + "birds-" + SEQ[fr++ % SEQ.length] + ".webp"); };

    const tic = () => {
      if (!visible || document.hidden) return;
      if (cycleOn) appliquer(h + 12);
      else if (auto) appliquer(minutesReunion());
    };
    const demarrer = () => { clearInterval(timer); clearInterval(ti); timer = window.setInterval(tic, cycleOn ? 1000 : vitesse); if (animer) ti = window.setInterval(battre, 125); };
    const arreter = () => { clearInterval(timer); clearInterval(ti); };
    const etat = () => {
      el.classList.toggle("ile-pause", !(visible && !document.hidden && animer));
      if (visible && !document.hidden) { if (auto) appliquer(minutesReunion()); demarrer(); } else arreter();
    };

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; etat(); }, { threshold: 0.05 });
    io.observe(el);
    document.addEventListener("visibilitychange", etat);
    const surReduit = () => { animer = !reduit.matches && !modeste; etat(); };
    reduit.addEventListener("change", surReduit);

    // Parallaxe : souris et défilement doux, sur un seul élément transformé
    let mx = 0, my = 0, sc = 0;
    const ecrire = () => { tw = 0; el.style.setProperty("--px", mx.toFixed(1) + "px"); el.style.setProperty("--py", (my + sc).toFixed(1) + "px"); };
    const plan = () => { if (!tw) tw = requestAnimationFrame(ecrire); };
    const bouge = (ev: PointerEvent) => {
      if (!animer || !visible || ev.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      mx = ((ev.clientX - r.left) / r.width - 0.5) * 12; my = ((ev.clientY - r.top) / r.height - 0.5) * 8; plan();
    };
    const quitte = () => { mx = 0; my = 0; plan(); };
    const defile = () => { if (!animer || !visible) return; sc = Math.min(window.scrollY, 300) * 0.04; plan(); };
    el.addEventListener("pointermove", bouge); el.addEventListener("pointerleave", quitte);
    window.addEventListener("scroll", defile, { passive: true });

    reglage.current = {
      set: (n) => { auto = false; cycleOn = false; setCycle(false); setAmb(""); appliquer(n); demarrer(); },
      auto: (b) => { auto = b; cycleOn = false; setCycle(false); if (b) appliquer(minutesReunion()); demarrer(); },
      cycle: (b) => { cycleOn = b; auto = false; setCycle(b); setAmb(""); demarrer(); },
    };
    etat();
    return () => {
      arreter(); io.disconnect(); reduit.removeEventListener("change", surReduit);
      document.removeEventListener("visibilitychange", etat);
      el.removeEventListener("pointermove", bouge); el.removeEventListener("pointerleave", quitte);
      window.removeEventListener("scroll", defile);
      if (tw) cancelAnimationFrame(tw);
      if (idle) (window as unknown as { cancelIdleCallback?: (i: number) => void }).cancelIdleCallback?.(tId); else clearTimeout(tId);
    };
  }, []);

  const hh = String(Math.floor(minute / 60)).padStart(2, "0") + ":" + String(minute % 60).padStart(2, "0");
  return (
    <div ref={racine} className="v2-ile" aria-hidden="true">
      <div className="ile-fonds">
        {PHASES.map((p, i) => <img key={p} className="ile-fond" alt="" decoding="async" fetchPriority={i === 1 ? "high" : "low"} />)}
      </div>
      <img className="ile-brume ile-brume-1" alt="" decoding="async" />
      <img className="ile-brume ile-brume-2" alt="" decoding="async" />
      <img className="ile-brume ile-brume-3" alt="" decoding="async" />
      <img className="ile-lueur" alt="" decoding="async" />
      <img className="ile-flore ile-flore-g" alt="" decoding="async" />
      <img className="ile-flore ile-flore-d" alt="" decoding="async" />
      <img className="ile-oiseau" alt="" decoding="async" />
      {test && (
        <div className="ile-test" aria-hidden="false">
          <b>Test hero {hh}</b>
          <input type="range" min={0} max={1439} value={minute} aria-label="Heure" onChange={(e) => reglage.current?.set(+e.target.value)} />
          <div>
            {AMBIANCES.map(([nom, n]) => (
              <button key={nom} type="button" aria-pressed={amb === nom} onClick={() => { setAmb(nom); n === null ? reglage.current?.auto(true) : reglage.current?.set(n); setAmb(nom); }}>{nom}</button>
            ))}
            <button type="button" aria-pressed={cycle} onClick={() => reglage.current?.cycle(!cycle)}>{cycle ? "Arrêter le cycle" : "Cycle démo"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
