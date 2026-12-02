"use client";
import { useState } from "react";
import Link from "next/link";
import Ico from "./Ico";
import type { QuestionJour } from "@/lib/gratuit";

/** Le mini-quiz offert chaque jour : cinq questions, cinq thèmes, tirées des livres Kwélafé.
 *  Pas de compte, pas de blocage : on se trompe, on apprend, et on recommence demain. */
export default function MiniQuizJour({ questions }: { questions: QuestionJour[] }) {
  const [i, setI] = useState(0);
  const [choisi, setChoisi] = useState<number | null>(null);
  const [bonnes, setBonnes] = useState(0);
  const [fini, setFini] = useState(false);

  if (questions.length === 0) return null;
  const q = questions[i];

  function repondre(k: number) {
    if (choisi !== null) return;
    setChoisi(k);
    if (k === q.ok) setBonnes((b) => b + 1);
  }

  function suivante() {
    if (i + 1 >= questions.length) { setFini(true); return; }
    setI(i + 1);
    setChoisi(null);
  }

  if (fini) {
    const mot = bonnes === questions.length ? "Sans une faute !" : bonnes >= 3 ? "Bien joué !" : "Demain, cinq nouvelles.";
    return (
      <div className="mqj mqj-fin">
        <div className="mqj-score"><b>{bonnes}</b><span>/ {questions.length}</span></div>
        <p>{mot} Cinq nouvelles questions arrivent demain, toujours offertes.</p>
        <Link className="btn" href="/jeux/quiz">Le Quiz péi en entier</Link>
      </div>
    );
  }

  return (
    <div className="mqj">
      <div className="mqj-haut">
        <span className="mqj-rang">Question {i + 1} sur {questions.length}</span>
        <span className="mqj-points">{bonnes} bonne{bonnes > 1 ? "s" : ""}</span>
      </div>
      <p className="mqj-question">{q.q}</p>
      <div className="mqj-choix">
        {q.choix.map((c, k) => {
          const etat = choisi === null ? "" : k === q.ok ? " juste" : k === choisi ? " faux" : " pale";
          return (
            <button key={c} type="button" className={`mqj-reponse${etat}`} onClick={() => repondre(k)} disabled={choisi !== null}>
              {c}
              {choisi !== null && k === q.ok && <Ico n="coche" t={16} />}
            </button>
          );
        })}
      </div>
      {choisi !== null && (
        <div className="mqj-info">
          <p>{q.info}</p>
          <small>Tiré de « {q.source} »</small>
          <button type="button" className="btn" onClick={suivante}>
            {i + 1 >= questions.length ? "Voir mon score" : "Question suivante"}
          </button>
        </div>
      )}
    </div>
  );
}
