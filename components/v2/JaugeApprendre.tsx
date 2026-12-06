"use client";
// La progression du parcours de créole, lue là où l'espace Apprendre l'écrit déjà.
// Aucun chiffre inventé : tant que rien n'est commencé, on invite à commencer.
import { useEffect, useState } from "react";

export default function JaugeApprendre({ total, cle }: { total: number; cle: string }) {
  const [faites, setFaites] = useState<number | null>(null);
  useEffect(() => {
    const controleur = new AbortController();
    let local = 0;
    let profil = "";
    try {
      profil = sessionStorage.getItem("kw-app-profil") || "";
      const cleProfil = profil ? `${cle}-${profil}` : cle;
      const p = JSON.parse(localStorage.getItem(cleProfil) || "{}") as { finies?: Record<string, number> };
      local = Object.keys(p.finies || {}).length;
      setFaites(local);
    } catch { setFaites(0); }
    fetch(`/api/apprendre${profil ? `?profil=${encodeURIComponent(profil)}` : ""}`, { signal: controleur.signal })
      .then((r) => r.ok ? r.json() : null)
      .then((d: { progres?: { finies?: Record<string, number> } } | null) => {
        if (d?.progres?.finies) setFaites(Math.max(local, Object.keys(d.progres.finies).length));
      })
      .catch(() => {});
    return () => controleur.abort();
  }, [cle]);
  if (faites === null) return null;
  if (faites === 0) return <p style={{ fontSize: 12.5, color: "var(--v2-doux)", marginTop: 10 }}>Le parcours commence par les salutations. Rien à savoir avant.</p>;
  const pct = Math.min(100, Math.round((100 * faites) / Math.max(total, 1)));
  return (
    <div className="v2-jauge">
      <i><b style={{ width: `${pct}%` }} /></i>
      <span>{pct} %</span>
    </div>
  );
}
