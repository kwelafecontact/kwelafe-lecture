"use client";
// Les badges péi de Mon espace : débloqués par la lecture, le kréol, l'île et la série.
import { useEffect, useState } from "react";

type Badge = { em: string; nom: string; ok: boolean };

export default function BadgesPei({ livresFinis, serieServeur = 0 }: { livresFinis: number; serieServeur?: number }) {
  const [b, setB] = useState<Badge[] | null>(null);
  useEffect(() => {
    let kreol = 0, ile = 0, serie = serieServeur, letchis = 0;
    try {
      const p = JSON.parse(localStorage.getItem("kw-kreol-v3") || "{}") as Record<string, number>;
      kreol = Object.values(p).reduce((a, x) => a + x, 0);
      ile = parseInt(localStorage.getItem("kw-ile-v3") || "0", 10) || 0;
      serie = Math.max(serie, parseInt(localStorage.getItem("kw-serie") || "0", 10) || 0);
      letchis = parseInt(localStorage.getItem("kw-letchis") || "0", 10) || 0;
    } catch {}
    setB([
      { em: "/apprendre/badges/livre.webp", nom: "Premier livre fini", ok: livresFinis > 0 },
      { em: "/apprendre/badges/paille-en-queue.webp", nom: "Première leçon kréol", ok: kreol > 0 },
      { em: "/apprendre/badges/volcan.webp", nom: "Première étape de l'île", ok: ile > 0 },
      { em: "/apprendre/badges/coco.webp", nom: "7 jours de série", ok: serie >= 7 },
      { em: "/apprendre/badges/hibiscus.webp", nom: "15 étoiles de kréol", ok: kreol >= 15 },
      { em: "/apprendre/badges/carte.webp", nom: "Le tour de l'île", ok: ile >= 24 },
    ]);
  }, [livresFinis, serieServeur]);
  if (!b) return null;
  return (
    <section className="kw-badges" aria-label="Mes badges péi">
      <h2>Mes badges péi</h2>
      <div className="kw-badges-grille">
        {b.map((x) => (
          <div key={x.nom} className={`kw-badge${x.ok ? "" : " gris"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={x.em} alt="" width={72} height={72} /><b>{x.nom}</b>
          </div>
        ))}
      </div>
    </section>
  );
}
