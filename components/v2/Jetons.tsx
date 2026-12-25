"use client";
// Les jetons de l'accueil : la série 🔥 (jours d'affilée) et les letchis 🍒, gardés sur l'appareil.
import { useEffect, useState } from "react";
import { synchroniserParcours } from "@/lib/v2/sync-parcours";

export function litLetchis() { try { return parseInt(localStorage.getItem("kw-letchis") || "0", 10) || 0; } catch { return 0; } }
export function gagneLetchis(n: number) {
  try {
    const v = litLetchis() + n;
    localStorage.setItem("kw-letchis", String(v));
    window.dispatchEvent(new CustomEvent("kw-letchis", { detail: v }));
  } catch {}
  void synchroniserParcours();
}

function jourReunion() { return new Date(Date.now() + 4 * 3600 * 1000).toISOString().slice(0, 10); }

export default function Jetons({ solde = 0, serieServeur = 0 }: { solde?: number; serieServeur?: number } = {}) {
  const [serie, setSerie] = useState(0);
  const [letchis, setLetchis] = useState(0);
  const [soldeCompte, setSoldeCompte] = useState(solde);
  useEffect(() => {
    try {
      const zordi = jourReunion();
      const hier = new Date(Date.now() + 4 * 3600 * 1000 - 86400000).toISOString().slice(0, 10);
      const dernier = localStorage.getItem("kw-serie-jour");
      let s = parseInt(localStorage.getItem("kw-serie") || "0", 10) || 0;
      if (dernier !== zordi) { s = dernier === hier ? s + 1 : 1; localStorage.setItem("kw-serie", String(s)); localStorage.setItem("kw-serie-jour", zordi); }
      setSerie(s);
      setLetchis(litLetchis());
    } catch {}
    const maj = (e: Event) => setLetchis((e as CustomEvent).detail as number);
    const majSolde = (e: Event) => { setSoldeCompte((e as CustomEvent).detail as number); setLetchis(litLetchis()); };
    window.addEventListener("kw-letchis", maj);
    window.addEventListener("kw-solde", majSolde);
    void synchroniserParcours();
    return () => { window.removeEventListener("kw-letchis", maj); window.removeEventListener("kw-solde", majSolde); };
  }, []);
  const serieAff = Math.max(serie, serieServeur);
  const letchisAff = soldeCompte + letchis; // le portefeuille des jeux + les gains de l'app (fusion côté serveur à venir)
  if (!serieAff && !letchisAff) return null;
  return (
    <span className="v2-jetons" aria-label={`${serieAff} jours d'affilée, ${letchisAff} letchis`}>
      {serieAff > 0 && <i className="v2-jeton v2-jeton-flamme"><img className="kw-letchi" src="/apprendre/flamme-ico.webp" alt="jours" width={18} height={18} /> {serieAff}</i>}
      <i className="v2-jeton v2-jeton-letchi"><img className="kw-letchi" src="/apprendre/letchi-ico.webp" alt="letchis" width={18} height={18} /> {letchisAff}</i>
    </span>
  );
}
