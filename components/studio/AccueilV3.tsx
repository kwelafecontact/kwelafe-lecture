"use client";
// Accueil de Kwélafé Studio, refonte de décembre 2026 (lot 1).
// Logo d'ouverture, grande affiche qui glisse avec ses flèches, rayons en couleurs pleines.
// Les animations restent actives même si l'appareil demande de les réduire (choix de KWélafé).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type JeuV3 = { id: string; titre: string; accroche: string; carte: string | null; grande: string | null };
export type RayonV3 = { id: string; titre: string; accroche: string; ton: string; jeux: JeuV3[] };
export type ChantierV3 = { id: string; titre: string; fusion: string | null };

const ICONES: Record<string, string> = {
  jouer: "M7 4.5v15l12-7.5z",
  reglages: "M4 7h9M19 7h1M4 17h1M11 17h9",
  espace: "M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4zm-7 8a7 7 0 0 1 14 0",
};
const Ico = ({ d, cercles }: { d: string; cercles?: boolean }) => (
  <svg className="sv3-ic" viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
    {cercles && <><circle cx="16" cy="7" r="2.6" /><circle cx="8" cy="17" r="2.6" /></>}
  </svg>
);

function Affiche({ j, gros }: { j: JeuV3; gros?: boolean }) {
  return (
    <Link href={`/studio/jeu/${j.id}`} className={`sv3-aff${gros ? " gros" : ""}`}>
      <span className="cadre">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {j.carte && <img src={j.carte} alt="" loading="lazy" />}
      </span>
      <span className="nom">{j.titre}</span>
    </Link>
  );
}

function Rayon({ r }: { r: RayonV3 }) {
  const etag = useRef<HTMLDivElement>(null);
  const [bords, setBords] = useState([true, false]);
  const regarde = () => {
    const e = etag.current;
    if (!e) return;
    const m = e.scrollWidth - e.clientWidth;
    setBords([e.scrollLeft < 8, e.scrollLeft > m - 8 || m < 8]);
  };
  useEffect(() => {
    regarde();
    addEventListener("resize", regarde);
    return () => removeEventListener("resize", regarde);
  }, []);
  const pousse = (sens: number) => etag.current?.scrollBy({ left: sens * etag.current.clientWidth * 0.8, behavior: "smooth" });
  return (
    <section className="sv3-rayon" style={{ ["--c" as string]: r.ton }}>
      <div className="haut">
        <div><h2>{r.titre}</h2><p>{r.accroche}</p></div>
        <div className="deux">
          <button className="sv3-fleche" onClick={() => pousse(-1)} disabled={bords[0]} aria-label={`${r.titre}, jeux précédents`}><Ico d="M15 5l-7 7 7 7" /></button>
          <button className="sv3-fleche" onClick={() => pousse(1)} disabled={bords[1]} aria-label={`${r.titre}, jeux suivants`}><Ico d="M9 5l7 7-7 7" /></button>
        </div>
      </div>
      <div className="sv3-etag" ref={etag} onScroll={regarde}>
        {r.jeux.map((j, k) => <Affiche key={j.id} j={j} gros={k === 0 || r.jeux.length < 3} />)}
      </div>
    </section>
  );
}

export default function AccueilV3({ unes, rayons, bientot, total, admin, chantier }:
  { unes: JeuV3[]; rayons: RayonV3[]; bientot: string[]; total: number; admin: boolean; chantier: ChantierV3[] }) {
  const router = useRouter();
  const piste = useRef<HTMLDivElement>(null);
  const [n, setN] = useState(0);
  const [entree, setEntree] = useState(false);

  // Le logo d'ouverture, une fois par ouverture de l'app
  useEffect(() => {
    try {
      if (!sessionStorage.getItem("kw-studio-entree")) {
        sessionStorage.setItem("kw-studio-entree", "1");
        setEntree(true);
        const t = setTimeout(() => setEntree(false), 3100);
        return () => clearTimeout(t);
      }
    } catch { /* stockage indisponible : pas de logo, l'accueil s'ouvre directement */ }
  }, []);

  // La grande affiche : point courant et décor qui glisse moins vite que le doigt
  const bouge = () => {
    const P = piste.current;
    if (!P) return;
    const w = P.clientWidth || 1;
    setN(Math.round(P.scrollLeft / w));
    P.querySelectorAll<HTMLElement>(".sv3-une .fond").forEach((f, i) => {
      const d = (i * w - P.scrollLeft) / w;
      if (Math.abs(d) < 1.1) f.style.transform = `translateX(${-d * 6}%)`;
    });
  };
  const attente = useRef(false);
  const auScroll = () => {
    if (attente.current) return;
    attente.current = true;
    requestAnimationFrame(() => { attente.current = false; bouge(); });
  };
  const va = (i: number) => {
    const P = piste.current;
    if (P) P.scrollTo({ left: Math.max(0, Math.min(unes.length - 1, i)) * P.clientWidth, behavior: "smooth" });
  };
  useEffect(() => { bouge(); addEventListener("resize", bouge); return () => removeEventListener("resize", bouge); }, []);

  const hasard = () => {
    const ids = rayons.flatMap((r) => r.jeux.map((j) => j.id));
    router.push(`/studio/jeu/${ids[Math.floor(Math.random() * ids.length)]}`);
  };

  return (
    <div className="sv3">
      {/* eslint-disable-next-line @next/next/no-page-custom-font */}
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gabarito:wght@700;800;900&family=Figtree:wght@400;600;700&display=swap" />
      {entree && (
        <button className="sv3-entree" aria-label="Passer l'ouverture" onClick={() => setEntree(false)}>
          <i />
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/studio/v3/logo-grand.webp" alt="" />
            <b>Kwélafé Studio</b><span>L&apos;île en jeu.</span>
          </div>
        </button>
      )}

      <section className="sv3-hero" aria-label="À la une">
        <header className="sv3-tete">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/studio/v3/logo.webp" alt="" /><b>Kwélafé Studio</b>
        </header>
        <div className="sv3-piste" ref={piste} onScroll={auScroll} tabIndex={0}
          onKeyDown={(e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); va(n + (e.key === "ArrowRight" ? 1 : -1)); } }}>
          {unes.map((j) => (
            <article className="sv3-une" key={j.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {(j.grande || j.carte) && <img className="fond" src={j.grande || j.carte!} alt="" />}
              <div className="txt">
                <h2>{j.titre}</h2>
                <p>{j.accroche}</p>
                <Link href={`/studio/jeu/${j.id}`} className="sv3-go">Voir le jeu</Link>
              </div>
            </article>
          ))}
        </div>
        <div className="sv3-points">
          {unes.map((j, i) => <button key={j.id} aria-label={j.titre} aria-current={i === n} onClick={() => va(i)}><i /></button>)}
        </div>
        <div className="sv3-fl">
          <button className="sv3-fleche" onClick={() => va(n - 1)} disabled={n <= 0} aria-label="Jeu précédent"><Ico d="M15 5l-7 7 7 7" /></button>
          <button className="sv3-fleche" onClick={() => va(n + 1)} disabled={n >= unes.length - 1} aria-label="Jeu suivant"><Ico d="M9 5l7 7-7 7" /></button>
        </div>
      </section>

      <div className="sv3-intro">
        <div>
          <h1>{total} jeux nés à La&nbsp;Réunion</h1>
          <p>Tout est offert, sans compte.</p>
        </div>
        <button className="sv3-go nuit" onClick={hasard}>Choisis pour moi</button>
      </div>

      <div style={{ background: rayons.length ? rayons[rayons.length - 1].ton : "var(--jaune)" }}>
        <div>{rayons.map((r, i) => (
          <div key={r.id} style={{ background: i ? rayons[i - 1].ton : "var(--jaune)" }}>
            <Rayon r={r} />
          </div>
        ))}</div>

        {admin && (
          <div className="sv3-editeur" style={{ background: rayons.length ? rayons[rayons.length - 1].ton : undefined }}>
            <h2>En cours de réalisation</h2>
            <p style={{ margin: "6px 0 0", fontWeight: 600 }}>Visible de l&apos;éditeur seulement, le plus récent d&apos;abord.</p>
            <ol>
              {chantier.map((j) => (
                <li key={j.id}><Link href={`/studio/jeu/${j.id}`}><span>{j.titre}</span>{j.fusion && <small>{j.fusion}</small>}</Link></li>
              ))}
            </ol>
          </div>
        )}

        <section className="sv3-bientot">
          <h2>Bientôt dans l&apos;île</h2>
          <ul>{bientot.map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="pied">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/studio/v3/drapeau.webp" alt="Lo Mahavéli, drapeau de La Réunion" />
            <span>Kwélafé Studio<br /><a href="https://kwelafeproduction.com" target="_blank" rel="noopener noreferrer">kwelafeproduction.com</a></span>
          </p>
        </section>
      </div>

      <nav className="sv3-nav" aria-label="Principal">
        <Link href="/studio" aria-current="page"><Ico d={ICONES.jouer} />Jouer</Link>
        <Link href="/studio/profil"><Ico d={ICONES.espace} />Mon espace</Link>
        <Link href="/studio/reglages"><Ico d={ICONES.reglages} cercles />Réglages</Link>
      </nav>
    </div>
  );
}
