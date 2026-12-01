"use client";
// Le coin Écouter : les mots et les petites phrases enregistrés avec nos voix.
// Gros boutons, un seul son à la fois, et le créole comme le français quand les deux existent.
import { useRef, useState } from "react";
import Ico from "@/components/Ico";
import { urlVoix } from "@/lib/voix-client";

export type MotEcoute = { id: string; kr: string; fr: string; emoji?: string; cleKr?: string; cleFr?: string };
export type ThemeEcoute = { id: string; nom: string; couleur: string; mots: MotEcoute[] };

export default function EcouterEnfants({ themes }: { themes: ThemeEcoute[] }) {
  const [joue, setJoue] = useState("");
  const audio = useRef<HTMLAudioElement | null>(null);

  function ecouter(cle: string) {
    if (audio.current) { audio.current.pause(); audio.current = null; }
    const a = new Audio(urlVoix(cle));
    audio.current = a;
    setJoue(cle);
    a.onended = () => setJoue("");
    a.onerror = () => setJoue("");
    a.play().catch(() => setJoue(""));
  }

  return (
    <div className="ecoute">
      {themes.map((t) => (
        <section key={t.id} className="ecoute-theme" style={{ ["--c" as never]: t.couleur }}>
          <h2>{t.nom}</h2>
          <div className="ecoute-mots">
            {t.mots.map((m) => (
              <div key={m.id} className="ecoute-mot">
                <div className="em-texte">
                  <b>{m.kr}</b>
                  <small>{m.fr}</small>
                </div>
                <div className="em-boutons">
                  {m.cleKr && (
                    <button type="button" onClick={() => ecouter(m.cleKr!)} className={joue === m.cleKr ? "em-joue" : ""} aria-label={`Écouter ${m.kr} en créole`}>
                      <Ico n="tambour" t={20} />créole
                    </button>
                  )}
                  {m.cleFr && (
                    <button type="button" onClick={() => ecouter(m.cleFr!)} className={joue === m.cleFr ? "em-joue" : ""} aria-label={`Écouter ${m.fr} en français`}>
                      <Ico n="bulles" t={20} />français
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
