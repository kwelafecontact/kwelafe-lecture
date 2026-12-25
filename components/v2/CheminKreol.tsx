"use client";
// Le parcours kréol : un chemin qui serpente, une leçon par toucher. Trois leçons finies = l'unité est à toi.
// La progression vit sur l'appareil (kw-kreol-v3) ; elle rejoindra le compte avec les bases serveur.
import { useEffect, useMemo, useState } from "react";
import { gagneLetchis } from "./Jetons";
import { synchroniserParcours } from "@/lib/v2/sync-parcours";
import PluieFete from "./PluieFete";

export type UniteKreol = { id: number; titre: string; emoji: string; couleur: string; mots: { kr: string; fr: string; source: string }[] };
type Prog = Record<number, number>; // id d'unité -> étoiles (0 à 3)

const CLE = "kw-kreol-v3";
/** Les icônes peintes des dix premières unités (planche ChatGPT du 22 déc. 2026). */
// Icônes peintes des unités (null = emoji en attendant l'icône). Les unités « 2 » et « 3 » reprennent l'icône de leur thème.
const SUITE = ["bulle", "cafe", null, "marche", "miroir", "famille", "meteo", "mains", "causer", "tambour"];
const ICONES: (string | null)[] = [
  "salue", "kaz", "reveil", "famille", "kanet", "vanille", "main", "gramoun", "rouler", "panier",
  null, "kaz", "coeurs", "sentier", "cartable", "livre",
  ...SUITE, ...SUITE, "bulle",
];
function lit(): Prog { try { return JSON.parse(localStorage.getItem(CLE) || "{}"); } catch { return {}; } }

function melange<T>(t: T[]) { return [...t].sort(() => Math.random() - 0.5); }

type Exo =
  | { type: "choix"; mot: string; bonne: string; reps: string[]; sens: "kr" | "fr"; source: string }
  | { type: "paires"; paires: [string, string][] };

function fabriqueLecon(u: UniteKreol): Exo[] {
  const mots = melange(u.mots).slice(0, 5);
  const exos: Exo[] = [];
  mots.slice(0, 3).forEach((m, i) => {
    const autres = melange(u.mots.filter((x) => x.kr !== m.kr)).slice(0, 2);
    const sens = i === 2 ? "fr" : "kr";
    const bonne = sens === "kr" ? m.fr : m.kr;
    exos.push({ type: "choix", mot: sens === "kr" ? m.kr : m.fr, bonne, reps: melange([bonne, ...autres.map((a) => (sens === "kr" ? a.fr : a.kr))]), sens, source: m.source });
  });
  const pp = mots.slice(3, 5);
  if (pp.length === 2) exos.push({ type: "paires", paires: pp.map((m) => [m.kr, m.fr] as [string, string]) });
  return exos;
}

export default function CheminKreol({ unites }: { unites: UniteKreol[] }) {
  const [prog, setProg] = useState<Prog>({});
  const [pret, setPret] = useState(false);
  const [ouverte, setOuverte] = useState<UniteKreol | null>(null);
  useEffect(() => {
    setProg(lit()); setPret(true);
    const maj = () => setProg(lit());
    window.addEventListener("kw-parcours", maj);
    return () => window.removeEventListener("kw-parcours", maj);
  }, []);

  const ici = useMemo(() => unites.find((u) => (prog[u.id] || 0) < 3)?.id, [unites, prog]);
  const etoiles = Object.values(prog).reduce((a, b) => a + b, 0);
  const finies = unites.filter((u) => (prog[u.id] || 0) >= 3).length;
  const motsAppris = unites.reduce((n, u) => n + Math.round((Math.min(prog[u.id] || 0, 3) / 3) * u.mots.length), 0);

  const gagneEtoile = (u: UniteKreol) => {
    const suite = { ...lit(), [u.id]: Math.min(3, (lit()[u.id] || 0) + 1) };
    try { localStorage.setItem(CLE, JSON.stringify(suite)); } catch {}
    setProg(suite);
    void synchroniserParcours();
  };

  if (!pret) return null;
  return (
    <>
      <div className="kk-stats">
        <div><b>{finies}</b><small>{finies > 1 ? "unités finies" : "unité finie"}</small></div>
        <div><b>{etoiles} ⭐</b><small>étoiles</small></div>
        <div><b>{motsAppris}</b><small>mots appris</small></div>
      </div>
      <ol className="kk-chemin">
        {unites.map((u, i) => {
          const e = prog[u.id] || 0;
          const estIci = u.id === ici;
          const verrou = !estIci && e === 0;
          const kap = (i + 1) % 5 === 0;
          return (
            <li key={u.id} className={`kk-noeud p${i % 4}${estIci ? " ici" : e >= 3 ? " fait" : verrou ? " verrou" : " encours"}`} style={{ ["--c" as never]: u.couleur }}>
              <button onClick={() => !verrou && setOuverte(u)} disabled={verrou} aria-label={`${u.titre}${verrou ? ", à débloquer" : ""}`}>
                <span className="kk-et" aria-hidden="true">{"★".repeat(e)}</span>
                <span className="kk-rond">{verrou ? "🔒" : ICONES[i] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/apprendre/unites/${ICONES[i]}.webp`} alt="" width={64} height={64} />
                ) : u.emoji}</span>
                <span className="kk-etq">{u.titre}</span>
              </button>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {kap && <img className="kk-kap" src="/apprendre/zarlor.webp" alt="" width={64} height={64} aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="kk-mascotte" src="/apprendre/mascotte/encourage.webp" alt="" width={88} height={88} />
      {ouverte && <Lecon unite={ouverte} finit={(prog[ouverte.id] || 0) === 2} ferme={() => setOuverte(null)} gagne={() => gagneEtoile(ouverte)} />}
    </>
  );
}

function Lecon({ unite, finit, ferme, gagne }: { unite: UniteKreol; finit: boolean; ferme: () => void; gagne: () => void }) {
  const [exos] = useState(() => fabriqueLecon(unite));
  const [n, setN] = useState(0);
  const [selG, setSelG] = useState<string | null>(null);
  const [oks, setOks] = useState<string[]>([]);
  const fini = n >= exos.length;
  useEffect(() => { if (fini) { gagne(); gagneLetchis(3); } }, [fini]); // eslint-disable-line react-hooks/exhaustive-deps
  const exo = exos[n];
  return (
    <div className="kk-voile" role="dialog" aria-label={`Leçon : ${unite.titre}`}>
      <div className="kk-lecon">
        <div className="kk-lecon-tete">
          <button className="kk-fermer" onClick={ferme} aria-label="Fermer la leçon">✕</button>
          <div className="kk-jauge"><i style={{ width: `${8 + (n / exos.length) * 92}%` }} /></div>
          <span aria-hidden="true">🌺</span>
        </div>
        {fini ? (
          <div className="kk-bravo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="kk-gros-img" src="/apprendre/mascotte/applaudit.webp" alt="" width={130} height={130} />
            {finit && <PluieFete />}
            <h3>{finit ? "Unité finie, bravo !" : "Zot lé for !"}</h3>
            <p>{finit ? `« ${unite.titre} » est à toi : 3 étoiles !` : `Une étoile de plus sur « ${unite.titre} ».`}</p>
            <div className="kk-gains"><span>+1 ⭐</span><span>+3 <img className="kw-letchi" src="/apprendre/letchi-ico.webp" alt="letchis" width={18} height={18} /></span></div>
            <button className="kk-valider" onClick={ferme}>Continuer</button>
          </div>
        ) : exo.type === "choix" ? (
          <div key={n}>
            <h3>{exo.sens === "kr" ? "Que veut dire…" : "Comment dit-on en kréol…"}</h3>
            <p className="kk-mot">{exo.mot}</p>
            <div className="kk-reps">
              {exo.reps.map((r) => <Rep key={r} texte={r} bonne={r === exo.bonne} apres={() => setN(n + 1)} />)}
            </div>
            <p className="kk-source">💡 Tiré de « {exo.source} »</p>
          </div>
        ) : (
          <div key={n}>
            <h3>Associe les paires</h3>
            <div className="kk-paires">
              {exo.paires.map((p) => p[0]).map((m) => (
                <button key={m} className={`kk-rep${oks.includes(m) ? " ok" : selG === m ? " choisi" : ""}`} onClick={() => !oks.includes(m) && setSelG(m)}>{m}</button>
              ))}
              {[...exo.paires.map((p) => p[1])].reverse().map((m) => (
                <PaireD key={m} texte={m} ok={oks.includes(m)} essaye={() => {
                  if (!selG) return false;
                  const bonne = exo.paires.find((p) => p[0] === selG)?.[1] === m;
                  if (bonne) {
                    const suite = [...oks, selG, m]; setOks(suite); setSelG(null);
                    if (suite.length === exo.paires.length * 2) setTimeout(() => setN(n + 1), 450);
                  }
                  return bonne;
                }} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Rep({ texte, bonne, apres }: { texte: string; bonne: boolean; apres: () => void }) {
  const [etat, setEtat] = useState("");
  return (
    <button className={`kk-rep ${etat}`} onClick={() => {
      if (bonne) { setEtat("bon"); setTimeout(apres, 650); }
      else { setEtat("faux"); setTimeout(() => setEtat(""), 600); }
    }}>{texte}</button>
  );
}

function PaireD({ texte, ok, essaye }: { texte: string; ok: boolean; essaye: () => boolean }) {
  const [faux, setFaux] = useState(false);
  return (
    <button className={`kk-rep${ok ? " ok" : faux ? " faux" : ""}`} onClick={() => {
      if (ok) return;
      if (!essaye()) { setFaux(true); setTimeout(() => setFaux(false), 500); }
    }}>{texte}</button>
  );
}
