"use client";
// Le tour de l'île : les étapes s'ouvrent l'une après l'autre sur la carte.
// La progression vit sur l'appareil (kw-ile-v3).
import { useEffect, useState } from "react";
import type { Etape } from "@/lib/v2/parcours-ile";
import { gagneLetchis } from "./Jetons";
import { synchroniserParcours } from "@/lib/v2/sync-parcours";

const CLE = "kw-ile-v3";

export default function ParcoursIle({ etapes }: { etapes: Etape[] }) {
  const [franchies, setFranchies] = useState(0); // combien d'étapes sont réussies
  const [vue, setVue] = useState(0);             // la fiche affichée
  const [pret, setPret] = useState(false);
  useEffect(() => {
    try { const n = parseInt(localStorage.getItem(CLE) || "0", 10) || 0; setFranchies(n); setVue(Math.min(n, etapes.length - 1)); } catch {}
    setPret(true);
    const maj = (e: Event) => { const n = (e as CustomEvent).detail?.ile; if (typeof n === "number") setFranchies((f) => Math.max(f, n)); };
    window.addEventListener("kw-parcours", maj);
    return () => window.removeEventListener("kw-parcours", maj);
  }, [etapes.length]);
  if (!pret) return null;
  const l = etapes[vue];
  const reussie = vue < franchies;
  return (
    <>
      <p className="ce-consigne"><b>Fais le tour de l&apos;île, commune par commune !</b> {Math.min(franchies, etapes.length)} / {etapes.length} étapes. Touche le numéro qui brille, découvre le lieu, réponds à la question : la suivante s&apos;ouvre.</p>
      <div className="ki-carte">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/kwelafe/carte-reunion.webp" alt="Carte de La Réunion" width={1000} height={862} />
        {etapes.map((e, i) => {
          const fait = i < franchies, ici = i === franchies, verrou = i > franchies;
          return (
            <button key={e.id} className={`ki-pin${ici ? " ici" : ""}${verrou ? " verrou" : ""}${i === vue ? " vue" : ""}`}
              style={{ left: `${e.x}%`, top: `${e.y}%`, ["--c" as never]: e.couleur }}
              onClick={() => !verrou && setVue(i)}
              aria-label={`Étape ${i + 1} : ${e.nom}${verrou ? ", à débloquer" : fait ? ", réussie" : ""}`}>
              <b>{fait ? "✓" : verrou ? "🔒" : i + 1}</b><span>{e.nom}</span>
            </button>
          );
        })}
      </div>
      <div className="ki-fiche">
        <div className="ki-photo" style={{ backgroundImage: `url(${l.photo})` }}><h3>{l.nom}</h3></div>
        <div className="ki-corps">
          <p>{l.texte}</p>
          <details className="ki-zistoir">
            <summary>📜 Zistoir lontan</summary>
            <p>{l.zistoir}</p>
          </details>
          {reussie ? (
            <p className="ki-reussi">{/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/apprendre/mascotte/applaudit.webp" alt="" width={46} height={46} />✓ Étape réussie. {vue + 1 < etapes.length ? "La suivante t'attend sur la carte !" : "Tu as fait le tour de l'île !"}</p>
          ) : (
            <div className="ki-quiz">
              <b>{l.question}</b>
              <div className="ki-reps">
                {l.reponses.map((r, j) => (
                  <RepIle key={r} texte={r} bonne={j === l.bonne} apres={() => {
                    const n = vue + 1;
                    setFranchies(n);
                    try { localStorage.setItem(CLE, String(n)); } catch {}
                    gagneLetchis(2);
                  }} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

function RepIle({ texte, bonne, apres }: { texte: string; bonne: boolean; apres: () => void }) {
  const [etat, setEtat] = useState("");
  return (
    <button className={`kk-rep ${etat}`} onClick={() => {
      if (etat === "bon") return;
      if (bonne) { setEtat("bon"); setTimeout(apres, 500); }
      else { setEtat("faux"); setTimeout(() => setEtat(""), 600); }
    }}>{texte}</button>
  );
}
