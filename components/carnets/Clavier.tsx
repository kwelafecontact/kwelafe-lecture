"use client";
import { useEffect, useRef, useState } from "react";

// Le clavier du carnet : grandes touches, accents du français et du créole toujours sous le doigt.
// Il ne touche à rien lui-même : il dit ce qui est tapé, et le carnet l'écrit dans le champ actif.
const ACCENTS = ["é", "è", "ê", "à", "ù", "ò", "ô", "î", "ï", "ü", "ë", "ç"];
const LIGNES = [["a", "z", "e", "r", "t", "y", "u", "i", "o", "p"], ["q", "s", "d", "f", "g", "h", "j", "k", "l", "m"], ["w", "x", "c", "v", "b", "n"]];
const CHIFFRES = [["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"], ["'", "-", "(", ")", ":", ";", "?", "!", ".", ","], ["…", "«", "»", "&", "/", "œ"]];

type Props = {
  majAuto: boolean;                 // début de phrase : la prochaine lettre sera une majuscule
  onTouche: (t: string) => void;
  onEffacer: () => void;
  onEntree: () => void;
};

export default function Clavier({ majAuto, onTouche, onEffacer, onEntree }: Props) {
  const [couche, setCouche] = useState<"lettres" | "chiffres">("lettres");
  const [maj, setMaj] = useState<"non" | "une" | "verrou">("non");
  const minuteur = useRef<number | null>(null);
  const repete = useRef<number | null>(null);
  const derniereMaj = useRef(0);
  const haut = maj !== "non" || (majAuto && couche === "lettres");

  const arreter = () => {
    if (minuteur.current) window.clearTimeout(minuteur.current);
    if (repete.current) window.clearInterval(repete.current);
    minuteur.current = repete.current = null;
  };
  useEffect(() => arreter, []);

  const lettre = (l: string) => {
    onTouche(haut && couche === "lettres" ? l.toUpperCase() : l);
    if (maj === "une") setMaj("non");
  };
  const effacer = () => {
    onEffacer();
    arreter();
    minuteur.current = window.setTimeout(() => { repete.current = window.setInterval(onEffacer, 70); }, 380);
  };
  const bascule = () => {
    const t = Date.now();
    setMaj((m) => (t - derniereMaj.current < 350 ? "verrou" : m === "non" ? "une" : "non"));
    derniereMaj.current = t;
  };

  // Les touches ne doivent jamais voler le focus au champ : on empêche la souris et le toucher de le déplacer.
  const touche = (agir: () => void, extra: React.HTMLAttributes<HTMLButtonElement> = {}) => ({
    type: "button" as const,
    onMouseDown: (e: React.MouseEvent) => e.preventDefault(),
    onPointerDown: (e: React.PointerEvent) => { e.preventDefault(); agir(); },
    onPointerUp: arreter, onPointerLeave: arreter, onPointerCancel: arreter,
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); agir(); } },
    ...extra,
  });

  const rangee = (l: string[], cle: string) => (
    <div className="clv-rangee" key={cle}>
      {l.map((c) => <button key={c} {...touche(() => (couche === "lettres" ? lettre(c) : onTouche(c)))} className="clv-t">{haut && couche === "lettres" ? c.toUpperCase() : c}</button>)}
    </div>
  );

  return (
    <div className="clv" role="group" aria-label="Clavier du carnet">
      {couche === "lettres" && (
        <div className="clv-rangee clv-accents" aria-label="Lettres avec accent">
          {ACCENTS.map((c) => <button key={c} {...touche(() => lettre(c))} className="clv-t clv-acc">{haut ? c.toUpperCase() : c}</button>)}
        </div>
      )}
      {(couche === "lettres" ? LIGNES.slice(0, 2) : CHIFFRES.slice(0, 2)).map((l, i) => rangee(l, couche + i))}
      <div className="clv-rangee">
        {couche === "lettres" && <button {...touche(bascule)} className={"clv-t clv-large" + (maj !== "non" ? " actif" : "")} aria-label="Majuscule" aria-pressed={maj !== "non"}>{maj === "verrou" ? "⇪" : "⇧"}</button>}
        {(couche === "lettres" ? LIGNES[2] : CHIFFRES[2]).map((c) => (
          <button key={c} {...touche(() => (couche === "lettres" ? lettre(c) : onTouche(c)))} className="clv-t">{haut && couche === "lettres" ? c.toUpperCase() : c}</button>
        ))}
        <button {...touche(effacer)} className="clv-t clv-large" aria-label="Effacer">⌫</button>
      </div>
      <div className="clv-rangee">
        <button {...touche(() => setCouche((c) => (c === "lettres" ? "chiffres" : "lettres")))} className="clv-t clv-large">{couche === "lettres" ? "123" : "abc"}</button>
        <button {...touche(() => onTouche(","))} className="clv-t">,</button>
        <button {...touche(() => onTouche(" "))} className="clv-t clv-espace" aria-label="Espace">espace</button>
        <button {...touche(() => onTouche("."))} className="clv-t">.</button>
        <button {...touche(onEntree)} className="clv-t clv-large clv-entree" aria-label="Nouvelle ligne">↵</button>
      </div>
    </div>
  );
}
