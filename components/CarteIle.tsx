"use client";
// Carte de l'île cliquable : on touche un endroit, le panneau dessous raconte ce coin
// et propose les livres du thème. Le contour est un vrai tracé géographique (voir lib/carte-ile.ts).
import { useState } from "react";
import Link from "next/link";
import { ILE, REGIONS } from "@/lib/carte-ile";
import Ico from "./Ico";

export default function CarteIle() {
  const [actif, setActif] = useState<string | null>(null);
  const r = REGIONS.find((x) => x.id === actif) || null;

  return (
    <section className="section carte-ile" aria-label="Carte de La Réunion">
      <div className="bloc-editorial petit">
        <div className="eyebrow">Mon île</div>
        <h2>Où veux-tu aller ?</h2>
        <p className="texte-doux">Touche un endroit de la carte pour découvrir ce qu'il raconte.</p>
      </div>

      <div className="ci-cadre">
        <svg viewBox={`0 0 ${ILE.largeur} ${ILE.hauteur}`} className="ci-svg" role="group" aria-label="Carte de La Réunion">
          <defs>
            <linearGradient id="ci-terre" x1="0.15" y1="0" x2="0.7" y2="1">
              <stop offset="0" stopColor="#7cc98a" />
              <stop offset=".45" stopColor="#4aa85f" />
              <stop offset="1" stopColor="#2a7a44" />
            </linearGradient>
            <filter id="ci-ombre" x="-15%" y="-15%" width="130%" height="130%">
              <feDropShadow dx="0" dy="10" stdDeviation="14" floodColor="#0b2a1c" floodOpacity="0.28" />
            </filter>
          </defs>
          <path d={ILE.contour} fill="url(#ci-terre)" stroke="#1d4030" strokeWidth="5" strokeLinejoin="round" />
          {REGIONS.map((x) => (
            <g key={x.id} className={"ci-point" + (actif === x.id ? " ici" : "")}
               onClick={() => setActif(actif === x.id ? null : x.id)}
               role="button" tabIndex={0} aria-label={x.nom}
               onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setActif(actif === x.id ? null : x.id); } }}>
              <circle cx={x.x} cy={x.y} r="44" fill="transparent" />
              <circle className="ci-halo" cx={x.x} cy={x.y} r="24" />
              <circle className="ci-pastille" cx={x.x} cy={x.y} r="15" />
              <text className="ci-nom" x={x.x} y={x.y + 52} textAnchor="middle">{x.nom}</text>
            </g>
          ))}
        </svg>
      </div>

      {r ? (
        <div className="ci-fiche" key={r.id}>
          <div className="ci-fiche-tete">
            <div>
              <div className="eyebrow">{r.sous}</div>
              <h3>{r.nom}</h3>
            </div>
            <button className="ci-fermer" onClick={() => setActif(null)} aria-label="Fermer">✕</button>
          </div>
          <p>{r.texte}</p>
          <Link className="btn" href={`/univers/${r.univers}`}>Les livres de ce coin de l'île</Link>
        </div>
      ) : (
        <p className="ci-invite"><Ico n="carte" t={17} /> Huit endroits à explorer : le Nord, l'Est, le volcan, le Sud sauvage, l'Ouest et le lagon, et les trois cirques.</p>
      )}
    </section>
  );
}
