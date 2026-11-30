"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Ico from "./Ico";
import type { Zordi as Z } from "@/lib/zordi";
import BoutonEcouter from "./BoutonEcouter";

const ICO: Record<Z["type"], string> = { sirandane: "question", mot: "bulles", ousuis: "carte", savais: "etoile" };

/** Le rendez-vous du jour, avec la série de jours gardée sur l'appareil. */
export default function Zordi({ z }: { z: Z }) {
  const [montre, setMontre] = useState(false);
  const [plus, setPlus] = useState(false);
  const [serie, setSerie] = useState(0);

  useEffect(() => {
    try {
      const brut = JSON.parse(localStorage.getItem("kw-zordi") || "{}");
      const veille = new Date(Date.parse(z.jour) - 86400000).toISOString().slice(0, 10);
      let s: number = typeof brut.serie === "number" ? brut.serie : 0;
      if (brut.dernier === z.jour) { setSerie(s); return; }
      s = brut.dernier === veille ? s + 1 : 1;
      localStorage.setItem("kw-zordi", JSON.stringify({ dernier: z.jour, serie: s, meilleur: Math.max(s, brut.meilleur || 0) }));
      setSerie(s);
    } catch {}
  }, [z.jour]);

  const aDeviner = !!z.reponse;
  return (
    <section className="zordi" aria-label="Le rendez-vous du jour">
      <div className="zordi-haut">
        <span className="zordi-eyebrow"><Ico n={ICO[z.type]} t={16} /> <b>Zordi</b> · {z.eyebrow}</span>
        {serie > 1 && <span className="zordi-serie"><Ico n="feu" t={15} /> {serie} jours de suite</span>}
      </div>

      <h2>{z.titre}</h2>
      <p className="zordi-question">{z.question}{z.cleAudio && <> <BoutonEcouter texte={z.question} cle={z.cleAudio} /></>}</p>
      {z.type === "sirandane" && z.sous && <p className="zordi-sous">{z.sous}</p>}

      {z.indices && z.indices.length > 0 && (
        plus
          ? <ul className="zordi-indices">{z.indices.map((i) => <li key={i}>{i}</li>)}</ul>
          : <button className="app-lien" onClick={() => setPlus(true)}>Un autre indice</button>
      )}

      {aDeviner && (montre
        ? (
          <div className="zordi-reponse">
            <b>{z.reponse}</b>
            {z.type === "ousuis" && z.sous && <p>{z.sous}</p>}
          </div>
        )
        : <button className="btn zordi-btn" onClick={() => setMontre(true)}>Voir la réponse</button>
      )}

      <div className="zordi-bas">
        <small>Tiré de « {z.source} »</small>
        <Link className="lien" href={z.lien.href}>{z.lien.nom}</Link>
      </div>
    </section>
  );
}
