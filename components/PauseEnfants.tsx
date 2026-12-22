"use client";
// Pause écran du Coin des enfants, réglée par les parents (Réglages → Pause écran).
// Le minuteur couvre tout le Coin, pas seulement un atelier : au bout du temps choisi,
// un écran doux s'affiche par-dessus. Rien n'est perdu, l'enfant peut reprendre.
import { useEffect, useState } from "react";
import Link from "next/link";
import { lireReglages } from "@/lib/reglages";

export default function PauseEnfants() {
  const [pause, setPause] = useState(false);
  useEffect(() => {
    const min = lireReglages().limiteEnfants;
    if (!min) return;
    // Le temps déjà passé dans le Coin est gardé pour la visite en cours.
    let debut = Date.now();
    try {
      const d = Number(sessionStorage.getItem("kw-enf-debut") || 0);
      if (d > 0) debut = d; else sessionStorage.setItem("kw-enf-debut", String(debut));
    } catch { /* rien */ }
    const reste = min * 60000 - (Date.now() - debut);
    if (reste <= 0) { setPause(true); return; }
    const t = setTimeout(() => setPause(true), reste);
    return () => clearTimeout(t);
  }, []);

  if (!pause) return null;
  return (
    <div className="pause-ecran" role="dialog" aria-label="Pause">
      <div className="pe-carte">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/apprendre/mascotte/dort.webp" alt="" width={140} height={140} style={{ width: 140, height: 140, objectFit: "contain", margin: "0 auto" }} />
        <h2>C'est l'heure de la pause</h2>
        <p>Tu as bien joué. Va boire un peu d'eau, regarde dehors, et reviens quand tu veux.</p>
        <div className="pe-boutons">
          <button type="button" className="btn" onClick={() => { try { sessionStorage.setItem("kw-enf-debut", String(Date.now())); } catch { /* rien */ } setPause(false); }}>
            Repartir pour un tour
          </button>
          <Link className="btn secondaire" href="/nouveau">Fermer le Coin</Link>
        </div>
      </div>
    </div>
  );
}
