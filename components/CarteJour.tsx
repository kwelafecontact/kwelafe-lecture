"use client";
import { useState } from "react";
import Link from "next/link";
import Ico from "./Ico";
import Partager from "./Partager";
import BoutonEcouter from "./BoutonEcouter";
import type { Zordi } from "@/lib/zordi";

const ICO: Record<Zordi["type"], string> = { sirandane: "question", mot: "bulles", ousuis: "carte", savais: "etoile" };

/** Un rendez-vous du jour sur la page « Gratuit chaque jour ». Même contenu que l'accueil,
 *  en plus compact, et partageable. La série de jours reste gérée par l'accueil : on ne la
 *  compte pas deux fois. */
export default function CarteJour({ z }: { z: Zordi }) {
  const [montre, setMontre] = useState(false);
  const [plus, setPlus] = useState(false);
  const aDeviner = !!z.reponse;

  // Une devinette se partage sans sa réponse : l'autre doit pouvoir chercher.
  const aPartager = `${z.eyebrow} · ${z.titre}\n${z.question}`;

  return (
    <article className="gr-carte">
      <div className="gr-carte-haut">
        <span className="gr-eyebrow"><Ico n={ICO[z.type]} t={16} /> {z.eyebrow}</span>
        <Partager texte={aPartager} />
      </div>

      <h3>{z.titre}</h3>
      <p className="gr-question">{z.question}{z.cleAudio && <> <BoutonEcouter texte={z.question} cle={z.cleAudio} /></>}</p>
      {z.type === "sirandane" && z.sous && <p className="gr-sous">{z.sous}</p>}

      {z.indices && z.indices.length > 0 && (
        plus
          ? <ul className="gr-indices">{z.indices.map((i) => <li key={i}>{i}</li>)}</ul>
          : <button type="button" className="app-lien" onClick={() => setPlus(true)}>Un autre indice</button>
      )}

      {aDeviner && (montre
        ? <div className="gr-reponse"><b>{z.reponse}</b>{z.type === "ousuis" && z.sous && <p>{z.sous}</p>}</div>
        : <button type="button" className="btn gr-btn" onClick={() => setMontre(true)}>Voir la réponse</button>
      )}

      <div className="gr-carte-bas">
        <small>« {z.source} »</small>
        <Link className="lien" href={z.lien.href}>{z.lien.nom}</Link>
      </div>
    </article>
  );
}
