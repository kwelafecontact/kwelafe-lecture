"use client";
// Les jetons de l'accueil : la série 🔥 (jours d'affilée) et les letchis 🍒, gardés sur l'appareil.
import { useEffect, useState } from "react";

export function litLetchis() { try { return parseInt(localStorage.getItem("kw-letchis") || "0", 10) || 0; } catch { return 0; } }
export function gagneLetchis(n: number) {
  try {
    const v = litLetchis() + n;
    localStorage.setItem("kw-letchis", String(v));
    window.dispatchEvent(new CustomEvent("kw-letchis", { detail: v }));
  } catch {}
}

function jourReunion() { return new Date(Date.now() + 4 * 3600 * 1000).toISOString().slice(0, 10); }

export default function Jetons() {
  const [serie, setSerie] = useState(0);
  const [letchis, setLetchis] = useState(0);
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
    window.addEventListener("kw-letchis", maj);
    return () => window.removeEventListener("kw-letchis", maj);
  }, []);
  if (!serie && !letchis) return null;
  return (
    <span className="v2-jetons" aria-label={`${serie} jours d'affilée, ${letchis} letchis`}>
      {serie > 0 && <i className="v2-jeton v2-jeton-flamme">🔥 {serie}</i>}
      <i className="v2-jeton v2-jeton-letchi">🍒 {letchis}</i>
    </span>
  );
}
