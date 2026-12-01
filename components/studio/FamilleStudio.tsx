"use client";
// Jouer en famille : quiz à deux (parent et enfant) ou duel sur le même appareil.
// Questions tirées des livres Kwélafé. Niveau enfant ou adulte. Aucun contact avec d'autres joueurs.
import { useEffect, useState } from "react";
import { melanger } from "@/lib/quiz/questions";
import { BANQUE, type QuestionLivre } from "@/lib/quiz/banque";
import { lireFamille, noterManche, type ScoreFamille } from "@/lib/studio-famille";

type Q = QuestionLivre & { ok: number };
const THEMES = [["tout", "Tout mélangé"], ["creole", "Mots créoles"], ["devinettes", "Sirandanes"], ["animaux", "Animaux"], ["plantes", "Plantes péi"], ["tradition", "Mots lontan"]] as const;
const COULEURS = ["#c8361d", "#1f6fb2"];
const MANCHE = 6; // questions par joueur

export default function FamilleStudio() {
  const [mode, setMode] = useState<"parent-enfant" | "duel">("parent-enfant");
  const [niveau, setNiveau] = useState<"enfant" | "adulte">("enfant");
  const [theme, setTheme] = useState("tout");
  const [noms, setNoms] = useState(["Parent", "Enfant"]);
  const [phase, setPhase] = useState<"accueil" | "passe" | "question" | "fin">("accueil");
  const [serie, setSerie] = useState<Q[]>([]);
  const [n, setN] = useState(0);
  const [scores, setScores] = useState([0, 0]);
  const [choix, setChoix] = useState<number | null>(null);
  const [famille, setFamille] = useState<ScoreFamille | null>(null);
  useEffect(() => setFamille(lireFamille()), []);

  const joueur = n % 2;
  const q = serie[n];

  function lancer() {
    // Niveau enfant : questions pensées pour les enfants ; niveau adulte : toutes les questions
    const source = BANQUE.filter((x) => (theme === "tout" || x.theme === theme) && (niveau === "adulte" || x.public === "enfant" || x.public === "tous"));
    const pris = melanger(source).slice(0, MANCHE * 2).map((x) => {
      const ordre = melanger([0, 1, 2, 3]);
      return { ...x, r: ordre.map((i) => x.r[i]), ok: ordre.indexOf(0) };
    });
    setSerie(pris); setScores([0, 0]); setN(0); setChoix(null); setPhase("passe");
  }
  function repondre(i: number) {
    if (choix !== null) return;
    setChoix(i);
    if (i === q.ok) setScores((s) => s.map((v, k) => (k === joueur ? v + 1 : v)));
  }
  function suivante() {
    setChoix(null);
    if (n + 1 >= serie.length) {
      const bonnes = scores[0] + scores[1];
      setFamille(noterManche(bonnes, serie.length));
      setPhase("fin"); return;
    }
    setN(n + 1); setPhase("passe");
  }
  const nomDe = (k: number) => noms[k].trim() || (k ? "Joueur 2" : "Joueur 1");

  if (phase === "accueil") return (
    <div className="sp-bloc">
      <fieldset className="sp-fieldset"><legend>Façon de jouer</legend>
        <div className="rg-choix">
          <button type="button" className={mode === "parent-enfant" ? "actif" : ""} onClick={() => { setMode("parent-enfant"); setNoms(["Parent", "Enfant"]); }}>Parent et enfant</button>
          <button type="button" className={mode === "duel" ? "actif" : ""} onClick={() => { setMode("duel"); setNoms(["Joueur 1", "Joueur 2"]); }}>Duel sur le même écran</button>
        </div>
      </fieldset>
      <fieldset className="sp-fieldset"><legend>Niveau</legend>
        <div className="rg-choix">
          <button type="button" className={niveau === "enfant" ? "actif" : ""} onClick={() => setNiveau("enfant")}>Enfant</button>
          <button type="button" className={niveau === "adulte" ? "actif" : ""} onClick={() => setNiveau("adulte")}>Adulte</button>
        </div>
      </fieldset>
      <fieldset className="sp-fieldset"><legend>Thème</legend>
        <div className="rg-choix">{THEMES.map(([id, nom]) => <button type="button" key={id} className={theme === id ? "actif" : ""} onClick={() => setTheme(id)}>{nom}</button>)}</div>
      </fieldset>
      <div className="sp-noms">
        {[0, 1].map((k) => (
          <label key={k}>Prénom du joueur {k + 1}
            <input className="sp-saisie" value={noms[k]} maxLength={14} onChange={(e) => setNoms(noms.map((v, x) => (x === k ? e.target.value : v)))} />
          </label>
        ))}
      </div>
      <button type="button" className="pastille-jouer grand" onClick={lancer}>C'est parti</button>
      {famille && famille.manches > 0 && (
        <p className="sp-etat">Score de la famille : {famille.bonnes} bonnes réponses sur {famille.questions} questions, en {famille.manches} partie{famille.manches > 1 ? "s" : ""}. Il reste sur cet appareil.</p>
      )}
    </div>
  );

  if (phase === "passe") return (
    <button type="button" className="sp-passe" style={{ background: COULEURS[joueur] }} onClick={() => setPhase("question")}>
      <span>À toi, {nomDe(joueur)}</span><small>Touche l'écran quand tu es prêt.</small>
    </button>
  );

  if (phase === "question" && q) return (
    <div className="sp-bloc">
      <div className="sp-defi-haut"><span>Question {n + 1} sur {serie.length}</span><b style={{ color: COULEURS[joueur] }}>{nomDe(joueur)}</b></div>
      <h2 className="sp-question">{q.q}</h2>
      <div className="sp-reponses">
        {q.r.map((r, i) => {
          const etat = choix === null ? "" : i === q.ok ? "bonne" : i === choix ? "fausse" : "terne";
          return <button type="button" key={i} className={etat} onClick={() => repondre(i)} disabled={choix !== null}>
            {r}{choix !== null && i === q.ok && <em> (bonne réponse)</em>}{choix !== null && i === choix && i !== q.ok && <em> (pas tout à fait)</em>}
          </button>;
        })}
      </div>
      {choix !== null && (
        <div className="sp-info" role="status">
          <b>{choix === q.ok ? "Bravo !" : "Pas tout à fait."}</b> {q.info}
          <small>Tiré du livre « {q.source} »</small>
          <button type="button" className="pastille-jouer" onClick={suivante}>{n + 1 >= serie.length ? "Voir les résultats" : "Suivante"}</button>
        </div>
      )}
    </div>
  );

  const total = scores[0] + scores[1];
  const gagnant = scores[0] === scores[1] ? -1 : scores[0] > scores[1] ? 0 : 1;
  return (
    <div className="sp-bloc">
      <h2>{mode === "parent-enfant" ? "Bravo à vous deux" : gagnant < 0 ? "Égalité" : `Bravo ${nomDe(gagnant)}`}</h2>
      <ul className="sp-liste">
        {[0, 1].map((k) => <li key={k}><span>{nomDe(k)}</span><b>{scores[k]} / {serie.length / 2}</b></li>)}
      </ul>
      <p>{mode === "parent-enfant" ? `Ensemble : ${total} bonnes réponses sur ${serie.length}.` : `Ensemble : ${total} bonnes réponses.`}</p>
      {famille && <p className="sp-etat">Score de la famille : {famille.bonnes} sur {famille.questions} depuis le début, en {famille.manches} parties.</p>}
      <button type="button" className="pastille-jouer grand" onClick={lancer}>Rejouer</button>
      <button type="button" className="arcade-lien" onClick={() => setPhase("accueil")}>Changer les réglages</button>
    </div>
  );
}
