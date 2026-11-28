"use client";
// Carte de l'île cliquable : on touche un endroit, une fiche s'ouvre avec sa photo et ce qu'il
// faut savoir. La carte est peinte pour Kwélafé ; les photos viennent de Wikimedia Commons
// (licences Creative Commons, auteur et licence affichés sous chaque photo).
import { useEffect, useState } from "react";
import { ILE, REGIONS } from "@/lib/carte-ile";
import Ico from "./Ico";

export default function CarteIle() {
  const [actif, setActif] = useState<string | null>(null);
  const r = REGIONS.find((x) => x.id === actif) || null;

  useEffect(() => {
    if (!r) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setActif(null); };
    window.addEventListener("keydown", k);
    const avant = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = avant; };
  }, [r]);

  return (
    <section className="section carte-ile" aria-label="Carte de La Réunion">
      <div className="bloc-editorial petit">
        <div className="eyebrow">Mon île</div>
        <h2>Où veux-tu aller ?</h2>
        <p className="texte-doux">Touche un endroit de la carte : sa fiche s'ouvre, avec sa photo et ce qu'il faut savoir.</p>
      </div>

      <div className="ci-cadre">
        <svg viewBox={`0 0 ${ILE.largeur} ${ILE.hauteur}`} className="ci-svg" role="group" aria-label="Carte de La Réunion">
          <image href={ILE.image} x="0" y="0" width={ILE.largeur} height={ILE.hauteur} />
          {REGIONS.map((x) => (
            <g key={x.id} className="ci-point" onClick={() => setActif(x.id)}
               role="button" tabIndex={0} aria-label={`Ouvrir la fiche : ${x.nom}`}
               onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setActif(x.id); } }}>
              <circle cx={x.x} cy={x.y} r="48" fill="transparent" />
              <circle className="ci-halo" cx={x.x} cy={x.y} r="28" />
              <circle className="ci-pastille" cx={x.x} cy={x.y} r="18" />
              <text className="ci-nom" x={x.x} y={x.y + 64} textAnchor="middle">{x.nom}</text>
            </g>
          ))}
        </svg>
      </div>

      {r && (
        <div className="ci-voile" onClick={() => setActif(null)} role="presentation">
          <article className="ci-fiche" role="dialog" aria-modal="true" aria-labelledby="ci-titre" onClick={(e) => e.stopPropagation()}>
            <button className="ci-fermer" onClick={() => setActif(null)} aria-label="Fermer la fiche">✕</button>
            <figure className="ci-photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={r.photo.src} alt={r.nom} />
              <figcaption>
                Photo : {r.photo.auteur}, <a href={r.photo.page} target="_blank" rel="noopener noreferrer">{r.photo.licence}</a>, Wikimedia Commons
              </figcaption>
            </figure>
            <div className="ci-corps">
              <div className="eyebrow">{r.sous}</div>
              <h3 id="ci-titre">{r.nom}</h3>
              <p className="ci-intro">{r.intro}</p>
              {r.paras.map((t, i) => <p key={i}>{t}</p>)}
              <div className="ci-voir">
                <b><Ico n="carte" t={15} /> À voir</b>
                <ul>{r.voir.map((v) => <li key={v}>{v}</li>)}</ul>
              </div>
              <div className="ci-saviez"><b>Le saviez-vous ?</b> {r.saviez}</div>
            </div>
          </article>
        </div>
      )}
    </section>
  );
}
