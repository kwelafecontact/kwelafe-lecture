"use client";
// Barrière parentale : un petit calcul à résoudre avant d'ouvrir l'espace parents (recommandation Apple / Google pour les apps enfants).
import { useEffect, useState } from "react";
import Ico from "./Ico";

export default function BarriereParentale({ children }: { children: React.ReactNode }) {
  const [ok, setOk] = useState(false);
  useEffect(() => { try { if (sessionStorage.getItem("kw-parent") === "1") setOk(true); } catch {} }, []);
  const [rep, setRep] = useState("");
  const [err, setErr] = useState(false);
  // Le calcul est tiré au hasard seulement dans le navigateur : tiré aussi côté serveur, il différait de celui de la page
  // affichée et React signalait une erreur d'hydratation (#418).
  const [q, setQ] = useState<{ a: number; b: number; r: number } | null>(null);
  useEffect(() => { const a = 6 + Math.floor(Math.random() * 7), b = 3 + Math.floor(Math.random() * 7); setQ({ a, b, r: a * b }); }, [err]);
  if (ok) return <>{children}</>;
  return (
    <div className="barriere">
      <div className="barriere-ico"><Ico n="cadenas" t={44} /></div>
      <h1>Espace réservé aux parents</h1>
      <p>Pour continuer, réponds à ce petit calcul.</p>
      <div className="barriere-q">{q ? `${q.a} × ${q.b} = ?` : "…"}</div>
      <input inputMode="numeric" value={rep} onChange={(e) => setRep(e.target.value.replace(/\D/g, ""))} aria-label="Résultat" autoFocus />
      <button className="btn large" onClick={() => {
        if (q && Number(rep) === q.r) { try { sessionStorage.setItem("kw-parent", "1"); } catch {} setOk(true); }
        else { setErr(!err); setRep(""); }
      }}>Valider</button>
    </div>
  );
}
