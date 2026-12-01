"use client";
// « Reprendre ma progression » : renvoie vers le dernier jeu ouvert sur cet appareil.
import { useEffect, useState } from "react";
import { lire, synchroniser, type Dernier } from "@/lib/studio-sauvegarde";

export default function BoutonReprendre() {
  const [d, setD] = useState<Dernier | null>(null);
  useEffect(() => { setD(lire().dernier || null); void synchroniser(); }, []);
  if (!d) return null;
  return (
    <a className="sp-reprendre" href={d.lien}>
      <span><small>Reprendre ma progression</small><b>{d.titre}</b></span>
      <span className="pastille-jouer">Continuer</span>
    </a>
  );
}
