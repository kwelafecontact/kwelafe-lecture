"use client";
// Créole pour les enfants : une grande carte avec un dessin et un mot, trois grosses réponses. Pas de cœurs, que des encouragements.
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useModeActivite } from "@/lib/mode-activite";
import { lireReglages } from "@/lib/reglages";
import { fx, preparerFx } from "@/lib/kwfx";
import BarriereParentale from "./BarriereParentale";
import { MOTS_ENFANTS, THEMES_ENFANTS, type MotEnfant } from "@/lib/creole-enfants";
import BoutonEcouter from "./BoutonEcouter";
import { identVoix } from "@/lib/cle-voix";

const melange = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);
const BRAVO = ["Bravo !", "Super !", "Gayar !", "Trop fort !", "Bien joué !"];

type P = { id: string; nom: string; avatar: string | null };

/** Parcours « pas à pas » : on arrive directement dans un thème, et on garde les étoiles gagnées. */
const CLE_PAS = "kw-creole-pas-a-pas";
function noter(theme: string, etoiles: number, total: number) {
  try {
    const d = JSON.parse(localStorage.getItem(CLE_PAS) || "{}") as Record<string, number>;
    const e = Math.max(1, Math.round((etoiles / Math.max(total, 1)) * 3));
    d[theme] = Math.max(d[theme] || 0, e);
    localStorage.setItem(CLE_PAS, JSON.stringify(d));
  } catch {}
}

export default function CreoleEnfant({ themeDepart }: { themeDepart?: string } = {}) {
  const router = useRouter();
  const pas = !!themeDepart;
  const [profils, setProfils] = useState<P[] | null>(null);
  const [joueur, setJoueur] = useState<{ id: string; nom: string; avatar: string } | null>(null);
  const [pause, setPause] = useState(false);
  useEffect(() => { preparerFx({ theme: "flore", public: "enfant" }); }, []);
  useEffect(() => {
    fetch("/api/apprendre").then((r) => r.json()).then((d) => {
      const ps: P[] = d.connecte ? d.profils || [] : [];
      setProfils(ps);
      let deja: string | null = null;
      try { deja = sessionStorage.getItem("kw-app-profil"); } catch {}
      const trouve = ps.find((x) => x.id === deja);
      if (trouve) setJoueur({ id: trouve.id, nom: trouve.nom, avatar: trouve.avatar || "🐢" });
      else if (ps.length === 0) setJoueur({ id: "", nom: "", avatar: "⭐" });
    }).catch(() => { setProfils([]); setJoueur({ id: "", nom: "", avatar: "⭐" }); });
    const min = lireReglages().limiteEnfants;
    if (min > 0) { const t = setTimeout(() => setPause(true), min * 60000); return () => clearTimeout(t); }
  }, []);
  const [theme, setTheme] = useState<string | null>(themeDepart ?? null);
  const versChemin = () => router.push("/nouveau/enfants/creole");
  const [i, setI] = useState(0);
  const [choisi, setChoisi] = useState<string | null>(null);
  const [etoiles, setEtoiles] = useState(0);
  const [sens, setSens] = useState<"kr" | "fr">("kr");
  const [rates, setRates] = useState<string[]>([]);
  useModeActivite(!!theme);

  const serie = useMemo(() => (theme ? melange(MOTS_ENFANTS.filter((m) => m.theme === theme)) : []), [theme]);
  const mot: MotEnfant | undefined = serie[i];
  const choix = useMemo(() => {
    if (!mot) return [];
    const autres = melange(MOTS_ENFANTS.filter((m) => m.fr !== mot.fr && m.kr !== mot.kr)).slice(0, 2);
    return melange([mot, ...autres]);
  }, [mot]);

  if (pause) return (
    <div className="ce-pause">
      <div className="ce-emoji">🌴</div>
      <h2>C'est l'heure de la pause !</h2>
      <p>Va jouer dehors, boire un verre d'eau, ou raconte à quelqu'un les mots que tu as appris.</p>
      <BarriereParentale><button className="ce-gros" onClick={() => setPause(false)}>Un parent continue</button></BarriereParentale>
    </div>
  );
  if (profils === null) return null;
  if (!joueur) return (
    <div className="ce-accueil">
      <h2>Qui joue ?</h2>
      <div className="ce-themes">
        {profils.map((x) => <button key={x.id} style={{ ["--c" as any]: "#1f6fb2" }} onClick={() => { setJoueur({ id: x.id, nom: x.nom, avatar: x.avatar || "🐢" }); try { sessionStorage.setItem("kw-app-profil", x.id); } catch {} }}><span>{x.avatar || "🐢"}</span>{x.nom}</button>)}
        <button style={{ ["--c" as any]: "#7a2e8f" }} onClick={() => setJoueur({ id: "", nom: "", avatar: "⭐" })}><span>⭐</span>Quelqu'un d'autre</button>
      </div>
    </div>
  );

  if (!theme) return (
    <div className="ce-accueil">
      {joueur.nom && <p className="ce-salut">{joueur.avatar} Oté {joueur.nom} ! <button className="app-lien" onClick={() => { setJoueur(null); try { sessionStorage.removeItem("kw-app-profil"); } catch {} }}>changer</button></p>}
      <h2>Choisis un thème</h2>
      <div className="ce-themes">
        {THEMES_ENFANTS.map((t) => (
          <button key={t.id} style={{ ["--c" as any]: t.couleur }} onClick={() => { setTheme(t.id); setI(0); setEtoiles(0); setChoisi(null); setRates([]); }}>
            <span>{t.emoji}</span>{t.nom}
          </button>
        ))}
      </div>
      <label className="ce-sens"><input type="checkbox" checked={sens === "fr"} onChange={(e) => setSens(e.target.checked ? "fr" : "kr")} /> Je connais déjà un peu : montre-moi le mot en français, je trouve le créole</label>
    </div>
  );

  const t = THEMES_ENFANTS.find((x) => x.id === theme)!;
  if (!mot) return (
    <div className="ce-fin" style={{ ["--c" as any]: t.couleur }}>
      <FinFx />
      {pas && <Noter theme={theme!} etoiles={etoiles} total={serie.length} />}
      <div className="ce-fin-etoiles">{"⭐".repeat(Math.max(1, Math.round((etoiles / serie.length) * 3)))}</div>
      <h2>Tu as trouvé {etoiles} mot{etoiles > 1 ? "s" : ""} sur {serie.length} !</h2>
      <p>Ti pa, ti pa, n'arivé. Reviens demain pour apprendre encore.</p>
      <button className="ce-gros" onClick={() => { setI(0); setEtoiles(0); setChoisi(null); }}>🔁 Rejouer</button>
      {pas ? (
        <>
          {THEMES_ENFANTS[THEMES_ENFANTS.findIndex((x) => x.id === theme) + 1] && (
            <button className="ce-gros" onClick={() => router.push(`/nouveau/enfants/creole/jouer?theme=${THEMES_ENFANTS[THEMES_ENFANTS.findIndex((x) => x.id === theme) + 1].id}`)}>Étape suivante ➜</button>
          )}
          <button className="ce-gros secondaire" onClick={versChemin}>🗺️ Retour au chemin</button>
        </>
      ) : <button className="ce-gros secondaire" onClick={() => setTheme(null)}>🏠 Autres thèmes</button>}
    </div>
  );

  const bonne = sens === "kr" ? mot.fr : mot.kr;
  const ok = choisi === bonne;
  return (
    <div className="ce-jeu" style={{ ["--c" as any]: t.couleur }}>
      <div className="ce-haut">
        <button className="ce-retour" onClick={() => (pas ? versChemin() : setTheme(null))}>{pas ? "← Le chemin" : "← Thèmes"}</button>
        <div className="ce-points">{serie.map((_, k) => <i key={k} className={k < i ? "fait" : k === i ? "ici" : ""} />)}</div>
        <span className="ce-score">⭐ {etoiles}</span>
      </div>
      <div className="ce-carte">
        <div className="ce-emoji">{mot.emoji}</div>
        <div className="ce-mot">{sens === "kr" ? mot.kr : mot.fr}
          {sens === "kr" && <BoutonEcouter texte={mot.kr} cle={`enfants/${identVoix(mot.kr)}/kr`} />}
        </div>
        <div className="ce-question">{sens === "kr" ? "Qu'est-ce que ça veut dire ?" : "Comment on dit en créole ?"}</div>
      </div>
      <div className="ce-choix">
        {choix.map((c) => {
          const v = sens === "kr" ? c.fr : c.kr;
          const etat = choisi === v ? (v === bonne ? "ok" : "ko") : (ok && v === bonne ? "ok" : "");
          return <button key={v} className={`ce-rep ${etat}`} disabled={ok || rates.includes(v)} onClick={(ev) => { if (ok) return; fx(v === bonne ? "bonne" : "presque", ev.currentTarget); if (v === bonne && rates.length === 0) setEtoiles((e) => e + 1); if (v !== bonne) setRates([...rates, v]); setChoisi(v); }}>{v}</button>;
        })}
      </div>
      {choisi && (
        <div className={`ce-retour-msg ${ok ? "bien" : "encore"}`}>
          {ok ? <><b>{BRAVO[i % BRAVO.length]}</b> {mot.kr} = {mot.fr} <BoutonEcouter texte={mot.kr} cle={`enfants/${identVoix(mot.kr)}/kr`} /></> : <b>Presque ! Essaie encore 😊</b>}
          {ok && <button className="ce-gros" onClick={() => { setI(i + 1); setChoisi(null); setRates([]); }}>Suivant ➜</button>}
        </div>
      )}
    </div>
  );
}

function Noter({ theme, etoiles, total }: { theme: string; etoiles: number; total: number }) { useEffect(() => { noter(theme, etoiles, total); }, [theme, etoiles, total]); return null; }
function FinFx() { useEffect(() => { fx("victoire"); }, []); return null; }
