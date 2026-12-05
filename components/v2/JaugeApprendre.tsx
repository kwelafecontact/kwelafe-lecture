"use client";
// La progression du parcours de créole, lue là où l'espace Apprendre l'écrit déjà.
// Aucun chiffre inventé : tant que rien n'est commencé, on invite à commencer.
import { useEffect, useState } from "react";

export default function JaugeApprendre({ total, cle }: { total: number; cle: string }) {
  const [faites, setFaites] = useState<number | null>(null);
  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem(cle) || "{}") as { finies?: Record<string, number> };
      setFaites(Object.keys(p.finies || {}).length);
    } catch { setFaites(0); }
  }, [cle]);
  if (faites === null) return null;
  if (faites === 0) return <p style={{ fontSize: 12.5, color: "var(--v2-doux)", marginTop: 10 }}>Le parcours commence par les salutations. Rien à savoir avant.</p>;
  const pct = Math.round((100 * faites) / Math.max(total, 1));
  return (
    <div className="v2-jauge">
      <i><b style={{ width: `${pct}%` }} /></i>
      <span>{pct} %</span>
    </div>
  );
}
