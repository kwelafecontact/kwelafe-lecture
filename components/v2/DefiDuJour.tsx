"use client";
// Le Défi du jour : trois petites missions, +5 letchis chacune, remises à zéro chaque jour (heure de La Réunion).
import { useEffect, useState } from "react";
import { gagneLetchis } from "./Jetons";
import { synchroniserParcours } from "@/lib/v2/sync-parcours";

const MISSIONS = [
  { id: "lire", texte: "Lire 5 minutes" },
  { id: "kreol", texte: "Une leçon de kréol" },
  { id: "ile", texte: "Découvrir un lieu de l'île" },
];

function cleJour() { return "kw-defi-" + new Date(Date.now() + 4 * 3600 * 1000).toISOString().slice(0, 10); }

export default function DefiDuJour() {
  const [faits, setFaits] = useState<string[]>([]);
  const [pret, setPret] = useState(false);
  useEffect(() => {
    const lire = () => { try { setFaits(JSON.parse(localStorage.getItem(cleJour()) || "[]")); } catch {} };
    lire(); setPret(true);
    window.addEventListener("kw-parcours", lire);
    return () => window.removeEventListener("kw-parcours", lire);
  }, []);
  const faire = (id: string) => {
    if (faits.includes(id)) return;
    const suite = [...faits, id];
    setFaits(suite);
    try { localStorage.setItem(cleJour(), JSON.stringify(suite)); } catch {}
    gagneLetchis(5);
  };
  if (!pret) return null;
  const tout = faits.length === MISSIONS.length;
  return (
    <section className="kw-defi" aria-label="Défi du jour">
      <h2>{tout ? "Défi du jour réussi !" : "Défi du jour"}</h2>
      {MISSIONS.map((m) => {
        const fait = faits.includes(m.id);
        return (
          <button key={m.id} className={`kw-defi-ligne${fait ? " fait" : ""}`} onClick={() => faire(m.id)} aria-pressed={fait}>
            <span className="kw-defi-coche" aria-hidden="true">✓</span>
            <span>{m.texte}</span>
            <b>{fait ? "✓" : <>+5 <img className="kw-letchi" src="/apprendre/letchi-ico.webp" alt="letchis" width={18} height={18} /></>}</b>
          </button>
        );
      })}
    </section>
  );
}
