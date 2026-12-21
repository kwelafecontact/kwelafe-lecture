"use client";
// Le chemin « Mon créole pas à pas » : six étapes, les étoiles gagnées se lisent sur l'appareil.
import Link from "next/link";
import { useEffect, useState } from "react";

type Etape = { id: string; nom: string; emoji: string; couleur: string };

export default function CheminCreole({ etapes }: { etapes: Etape[] }) {
  const [notes, setNotes] = useState<Record<string, number>>({});
  useEffect(() => { try { setNotes(JSON.parse(localStorage.getItem("kw-creole-pas-a-pas") || "{}")); } catch {} }, []);
  const prochaine = etapes.findIndex((e) => !notes[e.id]);
  return (
    <ol className="cc-chemin">
      {etapes.map((e, i) => {
        const e3 = notes[e.id] || 0;
        const ici = i === prochaine;
        return (
          <li key={e.id} className={`cc-etape ${i % 2 ? "droite" : "gauche"}${e3 ? " faite" : ""}${ici ? " ici" : ""}`} style={{ ["--c" as never]: e.couleur }}>
            <Link href={`/nouveau/enfants/creole/jouer?theme=${e.id}`} aria-label={`Étape ${i + 1} : ${e.nom}`}>
              <span className="cc-rond"><b>{e.emoji}</b><i>{i + 1}</i></span>
              <span className="cc-texte"><strong>{e.nom}</strong><small>{e3 ? "⭐".repeat(e3) + "☆".repeat(3 - e3) : ici ? "Commence ici !" : "À découvrir"}</small></span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
