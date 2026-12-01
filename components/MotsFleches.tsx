"use client";
// Mo fléshé : les mots fléchés en créole réunionnais.
// Les mots viennent des « zarlor » de nos livres ; la définition est en français,
// la réponse en créole, dans la graphie de l'Académie de La Réunion (sans accents dans
// la grille, comme dans tous les mots fléchés). Trouver un mot, c'est apprendre un mot.
import { useEffect, useMemo, useRef, useState } from "react";
import Ico from "@/components/Ico";
import type { GrilleFlechee } from "@/lib/jeux/mots-fleches";

type Mot = { cle: string; n: number; r: number; c: number; sens: "h" | "v"; cases: { r: number; c: number }[]; grille: string; mot: string; sensFr: string; indice: string; defR: number; defC: number };

const LETTRES = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export default function MotsFleches({ grille, suivante }: { grille: GrilleFlechee; suivante?: string }) {
  const H = grille.lignes.length;
  const L = grille.lignes[0].length;

  const mots: Mot[] = useMemo(() => [...grille.defs]
    .sort((a, b) => a.r - b.r || a.c - b.c || (a.sens === "h" ? -1 : 1))
    .map((d, n) => {
    const cases = Array.from({ length: d.grille.length }, (_, k) =>
      d.sens === "h" ? { r: d.r, c: d.c + 1 + k } : { r: d.r + 1 + k, c: d.c });
    return { cle: `${d.r}-${d.c}-${d.sens}`, n: n + 1, r: cases[0].r, c: cases[0].c, sens: d.sens, cases, grille: d.grille, mot: d.mot, sensFr: d.sensFr, indice: d.indice, defR: d.r, defC: d.c };
  }), [grille]);

  // Les cases à lettre, et les mots qui passent par chacune
  const lettreIci = useMemo(() => {
    const m = new Set<string>();
    for (const mo of mots) for (const ca of mo.cases) m.add(`${ca.r}-${ca.c}`);
    return m;
  }, [mots]);
  const defIci = useMemo(() => {
    const m = new Map<string, Mot[]>();
    for (const mo of mots) {
      const k = `${mo.defR}-${mo.defC}`;
      m.set(k, [...(m.get(k) || []), mo]);
    }
    return m;
  }, [mots]);

  const cle = `kw-mofleshe-${grille.id}`;
  const [saisie, setSaisie] = useState<Record<string, string>>({});
  const [choisi, setChoisi] = useState<string>(mots[0]?.cle || "");
  const [curseur, setCurseur] = useState(0);
  const [appris, setAppris] = useState<string | null>(null);
  const [fini, setFini] = useState(false);
  const cache = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try { const v = localStorage.getItem(cle); if (v) setSaisie(JSON.parse(v)); } catch { /* rien */ }
  }, [cle]);
  useEffect(() => {
    try { localStorage.setItem(cle, JSON.stringify(saisie)); } catch { /* rien */ }
  }, [cle, saisie]);

  const mot = mots.find((m) => m.cle === choisi) || mots[0];
  const trouve = (m: Mot) => m.cases.every((ca, k) => (saisie[`${ca.r}-${ca.c}`] || "") === m.grille[k]);
  const nbTrouves = mots.filter(trouve).length;

  useEffect(() => {
    if (nbTrouves === mots.length && mots.length > 0) setFini(true);
  }, [nbTrouves, mots.length]);

  function prendreMot(m: Mot) {
    setChoisi(m.cle);
    const vide = m.cases.findIndex((ca) => !saisie[`${ca.r}-${ca.c}`]);
    setCurseur(vide < 0 ? 0 : vide);
    cache.current?.focus();
  }

  function ecrire(ch: string) {
    if (!mot) return;
    const ca = mot.cases[curseur];
    if (!ca) return;
    const suite = { ...saisie, [`${ca.r}-${ca.c}`]: ch };
    setSaisie(suite);
    // Le mot est juste : on dit ce qu'il veut dire, c'est là qu'on apprend
    if (mot.cases.every((cc, k) => (suite[`${cc.r}-${cc.c}`] || "") === mot.grille[k])) {
      setAppris(mot.cle);
      setTimeout(() => setAppris((a) => (a === mot.cle ? null : a)), 4000);
    }
    setCurseur((i) => Math.min(i + 1, mot.cases.length - 1));
  }

  function effacer() {
    if (!mot) return;
    const ca = mot.cases[curseur];
    const vide = ca && saisie[`${ca.r}-${ca.c}`];
    const i = vide ? curseur : Math.max(0, curseur - 1);
    const cc = mot.cases[i];
    setSaisie({ ...saisie, [`${cc.r}-${cc.c}`]: "" });
    setCurseur(i);
  }

  function montrerLettre() {
    if (!mot) return;
    const i = mot.cases.findIndex((ca, k) => (saisie[`${ca.r}-${ca.c}`] || "") !== mot.grille[k]);
    if (i < 0) return;
    const ca = mot.cases[i];
    setSaisie({ ...saisie, [`${ca.r}-${ca.c}`]: mot.grille[i] });
    setCurseur(Math.min(i + 1, mot.cases.length - 1));
  }

  function montrerMot() {
    if (!mot) return;
    const suite = { ...saisie };
    mot.cases.forEach((ca, k) => { suite[`${ca.r}-${ca.c}`] = mot.grille[k]; });
    setSaisie(suite);
    setAppris(mot.cle);
  }

  function touche(e: React.KeyboardEvent) {
    if (!mot) return;
    const k = e.key;
    if (/^[a-zA-Z]$/.test(k)) { e.preventDefault(); ecrire(k.toUpperCase()); return; }
    if (k === "Backspace") { e.preventDefault(); effacer(); return; }
    if (k === "ArrowRight" || k === "ArrowDown") { e.preventDefault(); setCurseur((i) => Math.min(i + 1, mot.cases.length - 1)); return; }
    if (k === "ArrowLeft" || k === "ArrowUp") { e.preventDefault(); setCurseur((i) => Math.max(0, i - 1)); return; }
    if (k === "Tab" || k === "Enter") {
      e.preventDefault();
      const i = mots.findIndex((m) => m.cle === choisi);
      prendreMot(mots[(i + 1) % mots.length]);
    }
  }

  const motAppris = appris ? mots.find((m) => m.cle === appris) : null;
  const dansLeMot = (r: number, c: number) => !!mot?.cases.some((ca) => ca.r === r && ca.c === c);

  return (
    <div className="mf">
      <div className="mf-barre">
        <div className="mf-indice">
          {mot ? (<><b><span className="mf-num">{mot.n}</span>{mot.indice}</b><small>{mot.grille.length} lettres · {mot.sens === "h" ? "vers la droite" : "vers le bas"}</small></>)
               : <b>Touche une case de définition pour commencer.</b>}
        </div>
        <div className="mf-score"><Ico n="coche" t={16} />{nbTrouves}/{mots.length}</div>
      </div>

      <input ref={cache} className="mf-cache" value="" onChange={() => { /* rien */ }} onKeyDown={touche}
        inputMode="text" autoComplete="off" autoCorrect="off" spellCheck={false} aria-label="Taper une lettre" />

      <div className="mf-grille" style={{ gridTemplateColumns: `repeat(${L}, 1fr)` }}>
        {Array.from({ length: H }).map((_, r) => Array.from({ length: L }).map((__, c) => {
          const k = `${r}-${c}`;
          const ds = defIci.get(k);
          if (ds) {
            return (
              <button key={k} type="button" className={`mf-def${ds.some((d) => d.cle === choisi) ? " mf-def-sel" : ""}`}
                onClick={() => prendreMot(ds[0].cle === choisi && ds[1] ? ds[1] : ds[0])}
                aria-label={ds.map((d) => d.indice).join(" ; ")}>
                {ds.map((d) => (
                  <span key={d.cle} className={`mf-fleche mf-${d.sens}`} aria-hidden>
                    <i>{d.n}</i>{d.sens === "h" ? "▸" : "▾"}
                  </span>
                ))}
              </button>
            );
          }
          if (!lettreIci.has(k)) return <span key={k} className="mf-mur" />;
          const v = saisie[k] || "";
          const actif = dansLeMot(r, c);
          const ici = actif && mot?.cases[curseur]?.r === r && mot?.cases[curseur]?.c === c;
          return (
            <button key={k} type="button" className={`mf-case${actif ? " mf-actif" : ""}${ici ? " mf-ici" : ""}`}
              onClick={() => {
                const dessus = mots.filter((m) => m.cases.some((ca) => ca.r === r && ca.c === c));
                const m = dessus.find((x) => x.cle !== choisi && dessus.length > 1 && actif) || dessus[0];
                if (!m) return;
                setChoisi(m.cle);
                setCurseur(m.cases.findIndex((ca) => ca.r === r && ca.c === c));
                cache.current?.focus();
              }}>
              {v}
            </button>
          );
        }))}
      </div>

      {motAppris && (
        <div className="mf-appris" role="status">
          <Ico n="etoile" t={20} />
          <div><b>{motAppris.mot}</b><span>{motAppris.sensFr}</span></div>
        </div>
      )}

      <div className="mf-clavier">
        {LETTRES.map((l) => <button key={l} type="button" onClick={() => ecrire(l)}>{l}</button>)}
        <button type="button" className="mf-suppr" onClick={effacer} aria-label="Effacer"><Ico n="gomme" t={18} /></button>
      </div>

      <div className="mf-listes">
        {(["h", "v"] as const).map((sens) => (
          <div key={sens} className="mf-liste">
            <h3>{sens === "h" ? "Vers la droite" : "Vers le bas"}</h3>
            <ol>
              {mots.filter((m) => m.sens === sens).map((m) => {
                const ok = trouve(m);
                return (
                  <li key={m.cle}>
                    <button type="button" onClick={() => prendreMot(m)}
                      className={`${m.cle === choisi ? "sel" : ""}${ok ? " ok" : ""}`}>
                      <b>{m.n}</b>
                      <span>{ok ? `${m.mot} · ${m.sensFr}` : m.indice}</span>
                      <small>{m.grille.length}</small>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>

      <div className="mf-outils">
        <button type="button" className="btn secondaire" onClick={montrerLettre}>Une lettre</button>
        <button type="button" className="btn secondaire" onClick={montrerMot}>Le mot entier</button>
        <button type="button" className="btn secondaire" onClick={() => { setSaisie({}); setFini(false); setCurseur(0); }}>Tout effacer</button>
      </div>

      {fini && (
        <div className="mf-gagne">
          <Ico n="trophee" t={44} />
          <h2>Grille finie !</h2>
          <p>{mots.length} mots créoles trouvés. Tu peux les réécouter dans le Coin des enfants, ou passer à la grille suivante.</p>
          {suivante && <a className="btn" href={`/jeux/mots-fleches?g=${suivante}`}>Grille suivante</a>}
        </div>
      )}
    </div>
  );
}
