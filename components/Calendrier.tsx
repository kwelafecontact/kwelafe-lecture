"use client";
import { useState } from "react";
import Link from "next/link";
import Ico from "./Ico";
import type { Case } from "@/lib/noel";

/** Les 24 cases. Celles du jour et des jours passés sont ouvertes, les suivantes attendent. */
export default function Calendrier({ cases, jour }: { cases: Case[]; jour: number }) {
  const [ouverte, setOuverte] = useState<number | null>(null);
  const c = ouverte ? cases[ouverte - 1] : null;

  if (c) return (
    <div className="kal-fiche" style={{ ["--c" as any]: c.couleur }}>
      <button className="col-retour doc-retour" onClick={() => setOuverte(null)}>← Le calendrier</button>
      <article className="kal-carte">
        <span className="kal-num">{c.jour}</span>
        <div className="kal-eyebrow">{c.eyebrow}</div>
        <h2>{c.titre}</h2>
        {c.texte.split("\n").map((l, k) => <p key={k} className={k ? "kal-sous" : ""}>{l}</p>)}
        {c.reponse && <Reponse texte={c.reponse} />}
        {c.lien && <Link className="btn" href={c.lien.href}>{c.lien.nom}</Link>}
      </article>
    </div>
  );

  return (
    <div className="kal-grille">
      {cases.map((x) => {
        const passee = x.jour <= jour;
        return passee ? (
          <button key={x.jour} className={"kal-case" + (x.jour === jour ? " aujourdhui" : "")} style={{ ["--c" as any]: x.couleur }} onClick={() => setOuverte(x.jour)}>
            <b>{x.jour}</b><small>{x.eyebrow}</small>
          </button>
        ) : (
          <span key={x.jour} className="kal-case fermee" style={{ ["--c" as any]: x.couleur }} aria-label={`Case ${x.jour}, pas encore ouverte`}>
            <b>{x.jour}</b><small><Ico n="cadenas" t={13} /></small>
          </span>
        );
      })}
    </div>
  );
}

function Reponse({ texte }: { texte: string }) {
  const [vu, setVu] = useState(false);
  return vu
    ? <div className="kal-reponse">{texte}</div>
    : <button className="app-lien kal-voir" onClick={() => setVu(true)}>Voir la réponse</button>;
}
