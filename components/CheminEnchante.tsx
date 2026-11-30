"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Ico from "./Ico";
import type { Case } from "@/lib/noel";
import "./chemin-enchante.css";

/**
 * « Le chemin enchanté de La Réunion » : le calendrier de l'Avent sur un paysage panoramique.
 * 24 étapes réparties sur un chemin lumineux qui part de la case créole et monte vers le volcan.
 * Le contenu des cadeaux vient de lib/noel.ts (rien n'est dupliqué ici).
 * Règles : une étape future reste verrouillée, celle du jour et les jours passés s'ouvrent,
 * la progression est mémorisée sur l'appareil, le jour vient du serveur (pas de l'horloge du téléphone).
 */

type Abo = { url: string; mois: string; anParMois: string };

// Courbe du chemin, en pourcentages du paysage (16/9). Les ancres suivent les sections d'or :
// départ au bas de la véranda, large boucle sur la pelouse, montée vers les crêtes, arrivée au volcan.
const ANCRES: [number, number][] = [
  [31, 76], [38, 89], [50, 93], [62, 91], [74, 87], [85, 80], [89, 69], [80, 63], [67, 66], [55, 71],
  [50, 62], [57, 54], [67, 52], [73, 46], [81, 44], [87, 39], [84, 32], [88, 27], [91.5, 21.5],
];

type Pt = { x: number; y: number };

/** Catmull-Rom : une courbe douce qui passe par toutes les ancres. */
function courbe(): Pt[] {
  const P = [ANCRES[0], ...ANCRES, ANCRES[ANCRES.length - 1]];
  const out: Pt[] = [];
  for (let i = 1; i < P.length - 2; i++) {
    for (let t = 0; t < 1; t += 1 / 40) {
      const t2 = t * t, t3 = t2 * t;
      const f = (k: 0 | 1) =>
        0.5 * (2 * P[i][k] + (-P[i - 1][k] + P[i + 1][k]) * t + (2 * P[i - 1][k] - 5 * P[i][k] + 4 * P[i + 1][k] - P[i + 2][k]) * t2 + (-P[i - 1][k] + 3 * P[i][k] - 3 * P[i + 1][k] + P[i + 2][k]) * t3);
      out.push({ x: f(0), y: f(1) });
    }
  }
  const d = ANCRES[ANCRES.length - 1];
  out.push({ x: d[0], y: d[1] });
  return out;
}

const DENSE = courbe();
// Longueur cumulée, avec l'aspect 16/9 pour que les distances soient égales à l'œil
const CUM: number[] = DENSE.reduce<number[]>((acc, p, i) => {
  if (i === 0) return [0];
  const a = DENSE[i - 1];
  acc.push(acc[i - 1] + Math.hypot((p.x - a.x) * 16, (p.y - a.y) * 9));
  return acc;
}, []);
const TOTAL = CUM[CUM.length - 1];

/** Position de l'étape i (0 à 23), à égale distance le long du chemin. */
const ETAPES: (Pt & { s: number })[] = Array.from({ length: 24 }, (_, i) => {
  const s = (i / 23) * TOTAL;
  let k = CUM.findIndex((c) => c >= s);
  if (k < 0) k = CUM.length - 1;
  const p = DENSE[k];
  return { x: p.x, y: p.y, s };
});

const trace = (pts: Pt[]) => pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");
const D_COMPLET = trace(DENSE);
const dJusquA = (jour: number) => {
  if (jour <= 0) return "";
  const s = ETAPES[Math.min(jour, 24) - 1].s;
  return trace(DENSE.filter((_, i) => CUM[i] <= s));
};

const CLE = "kwelafe-noel-ouverts";
const CLE_ANIM = "kwelafe-noel-anim";
const MOIS = "décembre";
const nomJour = (n: number) => (n === 1 ? "1er" : String(n)) + " " + MOIS;

function Reponse({ texte }: { texte: string }) {
  const [vu, setVu] = useState(false);
  return vu
    ? <div className="chm-reponse">{texte}</div>
    : <button type="button" className="chm-lien" onClick={() => setVu(true)}>Voir la réponse</button>;
}

function DessinCadeau() {
  return (
    <svg className="chm-boite" viewBox="0 0 120 110" aria-hidden="true" focusable="false">
      <rect x="14" y="48" width="92" height="56" rx="8" fill="#c8361d" />
      <rect x="8" y="34" width="104" height="20" rx="6" fill="#a52a14" />
      <rect x="52" y="34" width="16" height="70" fill="#f4dc9b" />
      <path d="M60 34c-8-18-30-20-30-8 0 9 18 9 30 8Z" fill="#f4dc9b" />
      <path d="M60 34c8-18 30-20 30-8 0 9-18 9-30 8Z" fill="#e8c86a" />
      <circle cx="60" cy="33" r="6" fill="#254b3d" />
    </svg>
  );
}

export default function CheminEnchante({ cases, jour, memoriser, annee, abo }: {
  cases: Case[]; jour: number; memoriser: boolean; annee: number; abo: Abo;
}) {
  const [ouverts, setOuverts] = useState<number[]>([]);
  const [actif, setActif] = useState<number | null>(null);
  const [etape, setEtape] = useState<"ferme" | "contenu">("ferme");
  const [vueListe, setVueListe] = useState(false);
  const [anim, setAnim] = useState(true);
  const [info, setInfo] = useState("");
  const refModale = useRef<HTMLDivElement>(null);
  const refDefile = useRef<HTMLDivElement>(null);
  const refToile = useRef<HTMLCanvasElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const c = actif ? cases[actif - 1] : null;
  const aujourdhui = Math.min(jour, 24);

  // Progression mémorisée sur l'appareil
  useEffect(() => {
    if (!memoriser) return;
    try {
      const v = JSON.parse(localStorage.getItem(CLE) || "[]");
      if (Array.isArray(v)) setOuverts(v.filter((n) => Number.isInteger(n) && n >= 1 && n <= 24));
    } catch {}
  }, [memoriser]);

  // Animations : réduites d'office si l'appareil le demande ou s'il est modeste
  useEffect(() => {
    let v = true;
    try {
      const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
      const modeste = (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2) || (nav.deviceMemory && nav.deviceMemory <= 2) || nav.connection?.saveData;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches || modeste) v = false;
      const s = localStorage.getItem(CLE_ANIM);
      if (s === "1") v = true; else if (s === "0") v = false;
    } catch {}
    setAnim(v);
  }, []);
  const basculerAnim = () => {
    const v = !anim; setAnim(v);
    try { localStorage.setItem(CLE_ANIM, v ? "1" : "0"); } catch {}
  };

  // Sur téléphone, le paysage défile : on le centre sur l'étape du jour
  useEffect(() => {
    const el = refDefile.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;
    const e = ETAPES[Math.max(aujourdhui, 1) - 1];
    el.scrollLeft = (e.x / 100) * el.scrollWidth - el.clientWidth / 2;
  }, [aujourdhui, vueListe]);

  // Lucioles : un canvas léger, en pause quand il n'est pas à l'écran
  useEffect(() => {
    const cv = refToile.current;
    if (!cv || !anim || vueListe) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const N = 26;
    const L = Array.from({ length: N }, () => ({ x: Math.random(), y: 0.25 + Math.random() * 0.7, v: 0.00003 + Math.random() * 0.00006, ph: Math.random() * 6.28, r: 1.2 + Math.random() * 1.8 }));
    let raf = 0, visible = true, last = 0, w = 0, h = 0;
    const mesurer = () => { w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    mesurer();
    const ro = new ResizeObserver(mesurer); ro.observe(cv);
    const io = new IntersectionObserver((e) => { visible = e[0].isIntersecting; });
    io.observe(cv);
    const boucle = (t: number) => {
      raf = requestAnimationFrame(boucle);
      if (!visible || document.hidden || t - last < 40) return;
      const dt = t - last; last = t;
      ctx.clearRect(0, 0, w, h);
      for (const p of L) {
        p.y -= p.v * dt; p.x += Math.sin(t / 2600 + p.ph) * 0.00018 * dt;
        if (p.y < 0.1) { p.y = 0.98; p.x = Math.random(); }
        const a = 0.35 + 0.65 * Math.abs(Math.sin(t / 900 + p.ph));
        const g = ctx.createRadialGradient(p.x * w, p.y * h, 0, p.x * w, p.y * h, p.r * 5);
        g.addColorStop(0, `rgba(244,220,155,${a})`); g.addColorStop(1, "rgba(244,220,155,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x * w, p.y * h, p.r * 5, 0, 6.283); ctx.fill();
      }
    };
    raf = requestAnimationFrame(boucle);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, [anim, vueListe]);

  const marquerOuvert = useCallback((n: number) => {
    setOuverts((o) => {
      if (o.includes(n)) return o;
      const v = [...o, n].sort((a, b) => a - b);
      if (memoriser) { try { localStorage.setItem(CLE, JSON.stringify(v)); } catch {} }
      return v;
    });
  }, [memoriser]);

  const ouvrirFenetre = (n: number, el: HTMLElement | null) => {
    if (n > aujourdhui) {
      setInfo(`Le cadeau ${n} s'ouvrira le ${nomJour(n)}. Un peu de patience, le chemin continue.`);
      return;
    }
    setInfo("");
    opener.current = el;
    setEtape(ouverts.includes(n) ? "contenu" : "ferme");
    setActif(n);
  };
  const fermer = () => {
    setActif(null);
    setTimeout(() => opener.current?.focus(), 0);
  };
  const decouvrir = () => { if (actif) { marquerOuvert(actif); setEtape("contenu"); } };

  // Fenêtre : Échap pour fermer, Tab reste dans la fenêtre, le fond ne défile plus
  useEffect(() => {
    if (actif === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); fermer(); return; }
      if (e.key !== "Tab" || !refModale.current) return;
      const f = [...refModale.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled])")];
      if (!f.length) return;
      const premier = f[0], dernier = f[f.length - 1];
      if (e.shiftKey && document.activeElement === premier) { e.preventDefault(); dernier.focus(); }
      else if (!e.shiftKey && document.activeElement === dernier) { e.preventDefault(); premier.focus(); }
    };
    document.addEventListener("keydown", onKey);
    const ov = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ov; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actif]);
  useEffect(() => {
    if (actif === null) return;
    const t = setTimeout(() => refModale.current?.querySelector<HTMLElement>("[data-focus]")?.focus(), 40);
    return () => clearTimeout(t);
  }, [actif, etape]);

  const partager = async () => {
    const data = { title: "Kalandriyé Kwélafé", text: "Un cadeau par jour jusqu'au 24 décembre, sur l'application Kwélafé.", url: location.origin + "/noel" };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(data.url);
      setInfo("Le lien est copié. Tu peux le coller où tu veux.");
    } catch {}
  };

  const lu = useMemo(() => ouverts.filter((n) => n <= 24).length, [ouverts]);
  const dateJour = useMemo(() => {
    if (jour <= 0) return "Le premier cadeau s'ouvre le 1er décembre";
    const sem = new Date(Date.UTC(annee, 11, aujourdhui)).toLocaleDateString("fr-FR", { weekday: "long", timeZone: "UTC" });
    return `Aujourd'hui : ${sem} ${nomJour(aujourdhui)}`;
  }, [jour, aujourdhui, annee]);

  const etat = (n: number) => (n > aujourdhui ? "verrouille" : ouverts.includes(n) ? "ouvert" : n === aujourdhui ? "jour" : "attend");
  const phrase = (n: number) => {
    const e = etat(n);
    return e === "verrouille" ? `Cadeau ${n}, verrouillé, s'ouvre le ${nomJour(n)}`
      : e === "ouvert" ? `Cadeau ${n}, déjà ouvert, voir à nouveau`
      : e === "jour" ? `Cadeau ${n}, c'est aujourd'hui, ouvrir`
      : `Cadeau ${n}, disponible, ouvrir`;
  };

  const e0 = ETAPES[Math.max(aujourdhui, 1) - 1];
  const dProgres = dJusquA(aujourdhui);

  return (
    <section className="chm" data-anim={anim ? "1" : "0"} aria-label="Le chemin enchanté de La Réunion, calendrier de l'Avent">
      <div className="chm-barre">
        <div className="chm-etat">
          <p className="chm-date">{dateJour}</p>
          <p className="chm-compte" id="chm-compte">{lu} cadeau{lu > 1 ? "x" : ""} découvert{lu > 1 ? "s" : ""} sur 24</p>
          <progress className="chm-prog" max={24} value={lu} aria-labelledby="chm-compte" />
        </div>
        <div className="chm-outils">
          <button type="button" className="chm-bouton" onClick={() => setVueListe((v) => !v)} aria-pressed={vueListe}>
            {vueListe ? "Voir le paysage" : "Voir en liste"}
          </button>
          <button type="button" className="chm-bouton" onClick={basculerAnim} aria-pressed={anim}>
            Lumières animées : {anim ? "oui" : "non"}
          </button>
          <button type="button" className="chm-bouton" onClick={partager}>Partager</button>
        </div>
      </div>

      <p className="chm-info" role="status" aria-live="polite">{info}</p>

      {!vueListe ? (
        <>
          <div className="chm-defile" ref={refDefile} tabIndex={-1}>
            <div className="chm-scene">
              <img
                className="chm-img"
                src="/kwelafe/noel/chemin-panorama.webp"
                srcSet="/kwelafe/noel/chemin-panorama-1000.webp 1000w, /kwelafe/noel/chemin-panorama.webp 1672w"
                sizes="(max-width: 760px) 980px, 1180px"
                width={1672} height={941}
                alt="Paysage de La Réunion au coucher du soleil : une case créole décorée pour Noël, des flamboyants et des jacarandas en fleurs, les cirques et le volcan au loin."
              />
              <div className="chm-ombre" aria-hidden="true" />
              <svg className="chm-voie" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <path d={D_COMPLET} className="chm-trait" />
                {dProgres && <path d={dProgres} className="chm-trait-lumiere" />}
              </svg>
              <canvas className="chm-lucioles" ref={refToile} aria-hidden="true" />

              <div className="chm-trio" role="img" aria-label="Lina, Noa et Timéo parcourent le chemin" style={{ left: `${e0.x}%`, top: `${e0.y}%` }}>
                <img src="/kwelafe/heros/heros-lina.webp" alt="" width={40} height={40} />
                <img src="/kwelafe/heros/heros-noa.webp" alt="" width={40} height={40} />
                <img src="/kwelafe/heros/heros-timeo.webp" alt="" width={40} height={40} />
              </div>

              <ol className="chm-etapes">
                {ETAPES.map((p, i) => {
                  const n = i + 1, e = etat(n);
                  return (
                    <li key={n} style={{ left: `${p.x}%`, top: `${p.y}%` }} className={n === 24 ? "chm-final" : undefined}>
                      {n === aujourdhui && <span className="chm-puce">Aujourd&apos;hui</span>}
                      {n === 24 && n !== aujourdhui && <span className="chm-puce chm-puce-final">Cadeau final</span>}
                      <button
                        type="button"
                        className={"chm-pt chm-" + e}
                        aria-label={phrase(n)}
                        aria-disabled={e === "verrouille" || undefined}
                        onClick={(ev) => ouvrirFenetre(n, ev.currentTarget)}
                      >
                        <span className="chm-n">{n}</span>
                        {e === "verrouille" && <span className="chm-badge" aria-hidden="true"><Ico n="cadenas" t={13} /></span>}
                        {e === "ouvert" && <span className="chm-badge chm-badge-ok" aria-hidden="true"><Ico n="coche" t={13} /></span>}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
          <p className="chm-aide"><span className="chm-glisse">Fais glisser le paysage pour suivre le chemin. </span>Les étapes avec un cadenas s&apos;ouvrent le jour venu.</p>
        </>
      ) : (
        <ol className="chm-liste">
          {cases.map((x) => {
            const e = etat(x.jour);
            return (
              <li key={x.jour}>
                <button type="button" className={"chm-ligne chm-" + e} aria-label={phrase(x.jour)} aria-disabled={e === "verrouille" || undefined} onClick={(ev) => ouvrirFenetre(x.jour, ev.currentTarget)}>
                  <span className="chm-ligne-n">{x.jour}</span>
                  <span className="chm-ligne-t">
                    {e === "verrouille" ? <><b>Verrouillé</b><small>S&apos;ouvre le {nomJour(x.jour)}</small></> : <><b>{x.titre}</b><small>{x.eyebrow}{e === "ouvert" ? " · déjà ouvert" : e === "jour" ? " · aujourd'hui" : ""}</small></>}
                  </span>
                  {e === "verrouille" && <Ico n="cadenas" t={18} />}
                  {e === "ouvert" && <Ico n="coche" t={18} />}
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {c && (
        <div className="chm-voile" onMouseDown={(ev) => { if (ev.target === ev.currentTarget) fermer(); }}>
          <div ref={refModale} className="chm-fenetre" role="dialog" aria-modal="true" aria-labelledby="chm-f-titre" style={{ ["--c" as any]: c.couleur }}>
            <span className="chm-f-num" aria-hidden="true">{c.jour}</span>
            {etape === "ferme" ? (
              <div className="chm-f-corps chm-f-ferme">
                <DessinCadeau />
                <h2 id="chm-f-titre">Cadeau numéro {c.jour}</h2>
                <p>Un petit cadeau t&apos;attend sur le chemin. Touche le bouton pour l&apos;ouvrir.</p>
                <div className="chm-f-actions">
                  <button type="button" className="btn" data-focus onClick={decouvrir}>Ouvrir le cadeau</button>
                  <button type="button" className="btn secondaire" onClick={fermer}>Retour au chemin</button>
                </div>
              </div>
            ) : (
              <div className="chm-f-corps chm-f-contenu">
                <div className="chm-f-eyebrow">{c.jour === 24 ? "Le cadeau final · " : ""}{c.eyebrow}</div>
                <h2 id="chm-f-titre">{c.titre}</h2>
                {c.texte.split("\n").map((l, k) => <p key={k} className={k ? "chm-sous" : ""}>{l}</p>)}
                {c.reponse && <Reponse texte={c.reponse} />}
                {c.jour === 24 && (
                  <div className="chm-abo">
                    <h3>La suite de l&apos;aventure</h3>
                    <p>Toute la bibliothèque Kwélafé t&apos;attend : vos 7 premiers jours sont offerts, puis {abo.mois} par mois ({abo.anParMois} par mois avec l&apos;abonnement annuel).</p>
                    <a className="btn" href={abo.url}>Découvrir l&apos;abonnement Kwélafé</a>
                  </div>
                )}
                <div className="chm-f-actions">
                  {c.lien && <Link className={c.jour === 24 ? "btn secondaire" : "btn"} href={c.lien.href} data-focus={c.jour === 24 ? undefined : true}>{c.lien.nom}</Link>}
                  <button type="button" className="btn secondaire" onClick={fermer} data-focus={c.jour === 24 || !c.lien ? true : undefined}>Retour au chemin</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
