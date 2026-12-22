"use client";
// Mon diksionèr : chercher un mot dans les deux sens, kréol ⇄ français. Tout est dans la page : il marche sans réseau.
import { useMemo, useState } from "react";

type Mot = { kr: string; fr: string; source: string };
const norme = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export default function Diksioner({ mots }: { mots: Mot[] }) {
  const [q, setQ] = useState("");
  const [lettre, setLettre] = useState("");
  const liste = useMemo(() => {
    const n = norme(q);
    let l = mots;
    if (n) l = l.filter((m) => norme(m.kr).includes(n) || norme(m.fr).includes(n));
    else if (lettre) l = l.filter((m) => norme(m.kr).startsWith(lettre));
    return [...l].sort((a, b) => a.kr.localeCompare(b.kr, "fr")).slice(0, 120);
  }, [q, lettre, mots]);
  const lettres = useMemo(() => [...new Set(mots.map((m) => norme(m.kr)[0]).filter((c) => c && /[a-z]/.test(c)))].sort(), [mots]);
  return (
    <div className="dk">
      <label className="dk-cherche">
        <span aria-hidden="true">🔎</span>
        <input value={q} onChange={(e) => { setQ(e.target.value); setLettre(""); }} placeholder="Un mot en kréol ou en français…" aria-label="Chercher un mot" />
        {q && <button onClick={() => setQ("")} aria-label="Effacer">✕</button>}
      </label>
      <div className="dk-lettres" role="list">
        {lettres.map((c) => (
          <button key={c} role="listitem" className={lettre === c ? "actif" : ""} onClick={() => { setLettre(lettre === c ? "" : c); setQ(""); }}>{c.toUpperCase()}</button>
        ))}
      </div>
      <p className="dk-compte">{q || lettre ? `${liste.length} mot${liste.length > 1 ? "s" : ""}` : `${mots.length} mots tirés des livres Kwélafé. Touche une lettre ou cherche un mot.`}</p>
      {(q || lettre) && (
        <ul className="dk-liste">
          {liste.map((m) => (
            <li key={m.kr}>
              <b>{m.kr}</b>
              <span>{m.fr}</span>
              <small>{m.source}</small>
            </li>
          ))}
          {liste.length === 0 && <li className="dk-vide">Ce mot n&apos;est pas encore dans le diksionèr. Il arrive bientôt !</li>}
        </ul>
      )}
    </div>
  );
}
