"use client";
// Message court quand un badge vient d'être débloqué. Aucune pression : il se ferme seul,
// et l'animation s'arrête si les animations sont désactivées dans les réglages ou le système.
import { useEffect, useState } from "react";
import { nouveauxBadges } from "@/lib/studio-sauvegarde";

export default function FeteBadges({ debloques, noms }: { debloques: string[]; noms: Record<string, string> }) {
  const [neufs, setNeufs] = useState<string[]>([]);
  useEffect(() => { setNeufs(nouveauxBadges(debloques)); }, [debloques]);
  if (!neufs.length) return null;
  return (
    <div className="sp-fete" role="status">
      <b>{neufs.length > 1 ? "Nouveaux badges !" : "Nouveau badge !"}</b>
      <span>{neufs.map((n) => noms[n]).join(", ")}</span>
      <button type="button" onClick={() => setNeufs([])}>Fermer</button>
    </div>
  );
}
