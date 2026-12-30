"use client";
// Accueil de Kwélafé Studio, refonte de décembre 2026 (lot 1).
// Logo d'ouverture, grande affiche qui glisse avec ses flèches, rayons en couleurs pleines.
// Les animations restent actives même si l'appareil demande de les réduire (choix de KWélafé).
import Link from "next/link";
import AfficheV3 from "./AfficheV3";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type JeuV3 = { id: string; titre: string; accroche: string; carte: string | null; grande: string | null; lien?: string; etiquette?: "Gratuit" | "Pass" };
/** Ce que l'accueil dit du Pass. Absent : vente fermée, tout est offert. */
export type OffrePass = { prix: string; gratuits: number; grands: number; possede: boolean; suffixe: string };
export type RayonV3 = { id: string; titre: string; accroche: string; ton: "nuit" | "jaune"; jeux: JeuV3[] };
export type ChantierV3 = { id: string; titre: string; fusion: string | null; image: string | null };

const Ico = ({ d }: { d: string }) => <svg className="sv3-ic" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;

function Rayon({ r, suffixe }: { r: RayonV3; suffixe: string }) {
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
    <section className={`sv3-rayon ${r.ton}`}>
      <div className="haut">
        <div><h2>{r.titre}</h2><p>{r.accroche}</p></div>
        <div className="deux">
          <button className="sv3-fleche" onClick={() => pousse(-1)} disabled={bords[0]} aria-label={`${r.titre}, jeux précédents`}><Ico d="M15 5l-7 7 7 7" /></button>
          <button className="sv3-fleche" onClick={() => pousse(1)} disabled={bords[1]} aria-label={`${r.titre}, jeux suivants`}><Ico d="M9 5l7 7-7 7" /></button>
        </div>
      </div>
      <div className="sv3-etag" ref={etag} onScroll={regarde}>
        {r.jeux.map((j, k) => <AfficheV3 key={j.id} id={j.id} titre={j.titre} carte={j.carte} lien={j.lien} etiquette={j.etiquette} suffixe={suffixe} gros={k === 0 || r.jeux.length < 3} />)}
      </div>
    </section>
  );
}

export default function AccueilV3({ unes, rayons, bientot, total, admin, chantier, offre }:
  { unes: JeuV3[]; rayons: RayonV3[]; bientot: string[]; total: number; admin: boolean; chantier: ChantierV3[]; offre: OffrePass | null }) {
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
    const liens = rayons.flatMap((r) => r.jeux.map((j) => j.lien || `/studio/jeu/${j.id}`));
    router.push(liens[Math.floor(Math.random() * liens.length)]);
  };

  return (
    <div className="sv3">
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
                <Link href={`/studio/jeu/${j.id}${offre?.suffixe ?? ""}`} className="sv3-go">Voir le jeu</Link>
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
          {!offre ? <p>Tout est offert, sans compte.</p>
            : offre.possede ? <p>Ton Pass est ouvert : tous les jeux sont à toi.</p>
            : <p>{offre.gratuits} jeux gratuits. Les {offre.grands} grands jeux s&apos;ouvrent avec le Pass : {offre.prix}, une seule fois.</p>}
        </div>
        {offre && !offre.possede && <Link className="sv3-go nuit" href={`/studio/pass${offre.suffixe}`}>Voir le Pass</Link>}
        <button className="sv3-go nuit" onClick={hasard}>Choisis pour moi</button>
      </div>

      <div>
        <div>{rayons.map((r, i) => (
          <div key={r.id} style={{ background: `var(--${i ? rayons[i - 1].ton : "jaune"})` }}>
            <Rayon r={r} suffixe={offre?.suffixe ?? ""} />
          </div>
        ))}</div>

        {admin && (
          <div className="sv3-editeur">
            <h2>En cours de réalisation</h2>
            <p style={{ margin: "6px 0 0", fontWeight: 600 }}>Visible de l&apos;éditeur seulement, le plus récent d&apos;abord.</p>
            <ol>
              {chantier.map((j) => (
                <li key={j.id}>
                  <Link href={`/studio/jeu/${j.id}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <span className="cadre">{j.image && <img src={j.image} alt="" loading="lazy" decoding="async" />}</span>
                    <b>{j.titre}</b>
                    {j.fusion && <small>{`${j.fusion.slice(8, 10)}/${j.fusion.slice(5, 7)} à ${j.fusion.slice(11, 13)} h ${j.fusion.slice(14, 16)}`}</small>}
                  </Link>
                </li>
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

    </div>
  );
}
