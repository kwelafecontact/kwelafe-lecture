"use client";
// Le studio d'enregistrement des voix Kwélafé.
// Deux façons de dire une ligne : le mot seul, pour la prononciation, et le mot dans une
// petite phrase, pour l'intonation. Un mot lu tout seul sonne sec : la phrase lui rend sa
// musique. Le mari enregistre le créole, KWélafé le français.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Ico from "./Ico";
import { avisPrise, ouvrirMicro, preparer, type Micro, type Prise } from "@/lib/enregistreur";
import type { Langue } from "@/lib/cle-voix";

type Ligne = { id: string; kr?: string; fr?: string; aide?: string; exemple?: string; phrase?: boolean };
type Groupe = { id: string; nom: string; lignes: Ligne[] };
type Serie = { id: string; nom: string; pourquoi: string; ordre: number; groupes: Groupe[] };
type Faits = Record<string, { duree: number; taille: number }>;

const SILENCE_FIN = 1.3;
const DUREE_MAX = 20;

export default function StudioVoix({ series, faits: faitsInitiaux }: { series: Serie[]; faits: Faits }) {
  const [faits, setFaits] = useState<Faits>(faitsInitiaux);
  const [serieId, setSerieId] = useState(series[0]?.id || "");
  const [groupeId, setGroupeId] = useState(series[0]?.groupes[0]?.id || "");
  const [base, setBase] = useState<"kr" | "fr">("kr");
  const [mode, setMode] = useState<"mot" | "phrase">("phrase");
  const [filtre, setFiltre] = useState<"tout" | "reste" | "faits">("reste");
  const [i, setI] = useState(0);
  const [aDire, setADire] = useState("");       // la phrase à lire, modifiable
  const [enCours, setEnCours] = useState(false);
  const [niveau, setNiveau] = useState(0);
  const [prise, setPrise] = useState<Prise | null>(null);
  const [apercu, setApercu] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [enchainer, setEnchainer] = useState(true);
  const [occupe, setOccupe] = useState(false);
  const [versions, setVersions] = useState<Record<string, number>>({});

  const micro = useRef<Micro | null>(null);
  const debut = useRef(0);
  const dernierSon = useRef(0);
  const boucle = useRef<number | null>(null);

  const serie = series.find((s) => s.id === serieId) || series[0];
  const groupe = serie?.groupes.find((g) => g.id === groupeId) || serie?.groupes[0];

  // Une ligne déjà écrite comme une phrase n'a pas de version « mot seul ».
  const langueDe = useCallback(
    (l: Ligne): Langue => (l.phrase || mode === "mot" ? base : (`${base}-p` as Langue)),
    [base, mode],
  );
  const cle = useCallback((l: Ligne) => `${serie.id}/${l.id}/${langueDe(l)}`, [serie, langueDe]);

  const lignes = useMemo(() => {
    const toutes = (groupe?.lignes || []).filter((l) => (base === "kr" ? l.kr : l.fr));
    if (filtre === "reste") return toutes.filter((l) => !faits[`${serie.id}/${l.id}/${langueDe(l)}`]);
    if (filtre === "faits") return toutes.filter((l) => faits[`${serie.id}/${l.id}/${langueDe(l)}`]);
    return toutes;
  }, [groupe, base, filtre, faits, serie, langueDe]);

  const courante = lignes[Math.min(i, Math.max(0, lignes.length - 1))];
  const motSeul = courante ? (base === "kr" ? courante.kr : courante.fr) || "" : "";
  const enPhrase = !!courante && !courante.phrase && mode === "phrase";
  const texte = enPhrase ? aDire : motSeul;

  // Quand on change de ligne, on repropose la phrase du corpus, qu'elle peut réécrire.
  useEffect(() => {
    if (!courante) return;
    setADire(courante.phrase ? motSeul : base === "kr" ? courante.exemple || "" : "");
    setPrise(null); setApercu(null); setMessage("");
  }, [courante?.id, base, mode, serieId, groupeId]); // eslint-disable-line react-hooks/exhaustive-deps

  const avancement = useMemo(() => {
    const toutes = (groupe?.lignes || []).filter((l) => (base === "kr" ? l.kr : l.fr));
    const ok = toutes.filter((l) => faits[`${serie.id}/${l.id}/${langueDe(l)}`]).length;
    return { ok, total: toutes.length };
  }, [groupe, base, faits, serie, langueDe]);

  useEffect(() => () => { micro.current?.fermer(); if (boucle.current) cancelAnimationFrame(boucle.current); }, []);
  useEffect(() => { setI(0); }, [serieId, groupeId, base, mode, filtre]);

  async function demarrer() {
    if (enCours || occupe || !courante || !texte.trim()) return;
    setPrise(null); setApercu(null); setMessage("");
    try {
      debut.current = performance.now();
      dernierSon.current = performance.now();
      micro.current = await ouvrirMicro((rms) => {
        setNiveau(rms);
        if (rms > 0.02) dernierSon.current = performance.now();
      });
      setEnCours(true);
      const veiller = () => {
        const t = (performance.now() - debut.current) / 1000;
        const silence = (performance.now() - dernierSon.current) / 1000;
        if (t > DUREE_MAX || (t > 0.8 && silence > SILENCE_FIN)) { arreter(); return; }
        boucle.current = requestAnimationFrame(veiller);
      };
      boucle.current = requestAnimationFrame(veiller);
    } catch {
      setMessage("Le micro n'a pas pu s'ouvrir. Vérifiez l'autorisation du navigateur.");
    }
  }

  async function arreter() {
    if (boucle.current) { cancelAnimationFrame(boucle.current); boucle.current = null; }
    const m = micro.current;
    if (!m) return;
    micro.current = null;
    setEnCours(false);
    setNiveau(0);
    const brut = await m.arreter();
    if (!brut.length) { setMessage("Rien n'a été capté."); return; }
    const p = preparer(brut, m.tauxHz);
    setPrise(p);
    setApercu(URL.createObjectURL(p.mp3));
    setMessage(avisPrise(p).texte);
  }

  async function garder() {
    if (!prise || !courante || occupe) return;
    setOccupe(true);
    const c = cle(courante);
    const r = await fetch(`/api/voix/${c}`, {
      method: "PUT",
      headers: {
        "Content-Type": "audio/mpeg",
        "x-texte": encodeURIComponent(texte.slice(0, 300)),
        "x-duree": String(Math.round(prise.duree * 100) / 100),
      },
      body: await prise.mp3.arrayBuffer(),
    }).then((x) => x.json()).catch(() => null);
    setOccupe(false);
    if (!r?.ok) { setMessage("L'enregistrement n'a pas pu être rangé. Réessayez."); return; }
    setFaits((f) => ({ ...f, [c]: { duree: prise.duree, taille: r.taille } }));
    setVersions((v) => ({ ...v, [c]: Date.now() }));
    setPrise(null); setApercu(null); setMessage("Gardé.");
    if (enchainer) suivant();
  }

  async function supprimer(l: Ligne) {
    const c = cle(l);
    if (!faits[c]) return;
    setOccupe(true);
    const r = await fetch(`/api/voix/${c}`, { method: "DELETE" }).then((x) => x.json()).catch(() => null);
    setOccupe(false);
    if (r?.ok) setFaits((f) => { const n = { ...f }; delete n[c]; return n; });
  }

  async function importer(fichier: File) {
    if (!courante || occupe) return;
    if (fichier.size > 8 * 1024 * 1024) { setMessage("Fichier trop lourd."); return; }
    setOccupe(true);
    const c = cle(courante);
    const r = await fetch(`/api/voix/${c}`, {
      method: "PUT",
      headers: { "Content-Type": "audio/mpeg", "x-texte": encodeURIComponent(texte.slice(0, 300)) },
      body: await fichier.arrayBuffer(),
    }).then((x) => x.json()).catch(() => null);
    setOccupe(false);
    if (r?.ok) {
      setFaits((f) => ({ ...f, [c]: { duree: 0, taille: r.taille } }));
      setVersions((v) => ({ ...v, [c]: Date.now() }));
      setMessage("Fichier importé.");
      if (enchainer) suivant();
    } else setMessage("L'import a échoué.");
  }

  const suivant = () => setI((x) => Math.min(x + 1, Math.max(0, lignes.length - 1)));
  const precedent = () => setI((x) => Math.max(0, x - 1));

  function ecouter() {
    if (!courante) return;
    const c = cle(courante);
    const src = apercu || (faits[c] ? `/api/voix/${c}?v=${versions[c] || 0}` : null);
    if (src) new Audio(src).play().catch(() => {});
  }

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const dans = (e.target as HTMLElement)?.tagName;
      if (dans === "INPUT" || dans === "TEXTAREA" || dans === "SELECT") return;
      if (e.code === "Space") { e.preventDefault(); enCours ? arreter() : demarrer(); }
      else if (e.key === "Enter" && prise) { e.preventDefault(); garder(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); suivant(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); precedent(); }
      else if (e.key.toLowerCase() === "e") { e.preventDefault(); ecouter(); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  if (!serie) return <p>Aucune série à enregistrer.</p>;
  const avis = prise ? avisPrise(prise) : null;
  const pc = (n: number, t: number) => (t ? Math.round((n / t) * 100) : 0);
  const toutPhrases = (groupe?.lignes || []).every((l) => l.phrase);

  return (
    <div className="studio">
      <nav className="st-series">
        {series.map((s) => {
          let ok = 0, total = 0;
          for (const g of s.groupes) for (const l of g.lignes) for (const b of ["kr", "fr"] as const) {
            if (!(b === "kr" ? l.kr : l.fr)) continue;
            total++;
            if (faits[`${s.id}/${l.id}/${b}`] || faits[`${s.id}/${l.id}/${b}-p`]) ok++;
          }
          return (
            <button key={s.id} className={`st-serie ${s.id === serieId ? "actif" : ""}`}
              onClick={() => { setSerieId(s.id); setGroupeId(s.groupes[0]?.id || ""); }}>
              <b>{s.nom}</b>
              <small>{ok} sur {total}</small>
              <span className="st-jauge"><i style={{ width: `${pc(ok, total)}%` }} /></span>
            </button>
          );
        })}
      </nav>

      <p className="st-pourquoi">{serie.pourquoi}</p>

      <div className="st-reglages">
        {serie.groupes.length > 1 && (
          <label>Partie
            <select value={groupeId} onChange={(e) => setGroupeId(e.target.value)}>
              {serie.groupes.map((g) => <option key={g.id} value={g.id}>{g.nom}</option>)}
            </select>
          </label>
        )}
        <div className="st-langues" role="group" aria-label="Langue">
          <button className={base === "kr" ? "actif" : ""} onClick={() => setBase("kr")}>Créole</button>
          <button className={base === "fr" ? "actif" : ""} onClick={() => setBase("fr")}>Français</button>
        </div>
        {!toutPhrases && (
          <div className="st-langues" role="group" aria-label="Façon de dire">
            <button className={mode === "phrase" ? "actif" : ""} onClick={() => setMode("phrase")}>Dans une phrase</button>
            <button className={mode === "mot" ? "actif" : ""} onClick={() => setMode("mot")}>Le mot seul</button>
          </div>
        )}
        <div className="st-langues" role="group" aria-label="À afficher">
          <button className={filtre === "reste" ? "actif" : ""} onClick={() => setFiltre("reste")}>À faire</button>
          <button className={filtre === "faits" ? "actif" : ""} onClick={() => setFiltre("faits")}>Enregistrés</button>
          <button className={filtre === "tout" ? "actif" : ""} onClick={() => setFiltre("tout")}>Tout</button>
        </div>
        <label className="st-case">
          <input type="checkbox" checked={enchainer} onChange={(e) => setEnchainer(e.target.checked)} />
          Enchaîner tout seul
        </label>
      </div>

      <div className="st-avancement">
        <span>{groupe?.nom} : <b>{avancement.ok}</b> sur {avancement.total}</span>
      </div>

      {!courante ? (
        <div className="st-cabine st-fini">
          <p><b>Rien à enregistrer ici.</b> Tout est fait dans cette partie, ou le filtre cache tout.</p>
        </div>
      ) : (
        <div className={`st-cabine ${enCours ? "st-rouge" : ""}`}>
          <div className="st-compteur">{Math.min(i + 1, lignes.length)} sur {lignes.length}</div>

          {enPhrase ? (
            <>
              <p className="st-consigne">Dites <b>{motSeul}</b> dans cette phrase :</p>
              <textarea className="st-adire" rows={2} value={aDire} maxLength={200}
                placeholder="Écrivez la petite phrase à dire, comme vous la diriez"
                onChange={(e) => { setADire(e.target.value); setPrise(null); setApercu(null); }} />
              {!aDire.trim() && <p className="st-aide">Aucune phrase trouvée dans vos livres pour ce mot. Écrivez celle que vous diriez.</p>}
            </>
          ) : (
            <p className="st-texte" lang={base === "kr" ? "rcf" : "fr"}>{motSeul}</p>
          )}

          {courante.aide && <p className="st-aide">{courante.aide}</p>}
          {base === "kr" && courante.fr && <p className="st-autre">en français : {courante.fr}</p>}
          {base === "fr" && courante.kr && <p className="st-autre">en créole : {courante.kr}</p>}

          <div className="st-vumetre" aria-hidden="true">
            <i style={{ width: `${Math.min(100, Math.round(niveau * 320))}%` }}
               className={niveau > 0.75 ? "sature" : niveau > 0.04 ? "bon" : ""} />
          </div>

          <div className="st-boutons">
            <button className={`st-rec ${enCours ? "stop" : ""}`} onClick={() => (enCours ? arreter() : demarrer())}
              disabled={occupe || (!enCours && !texte.trim())}>
              {enCours ? "Arrêter" : "Enregistrer"}
            </button>
            <button className="btn secondaire" onClick={ecouter} disabled={!apercu && !faits[cle(courante)]}>Écouter</button>
            {prise && <button className="btn" onClick={garder} disabled={occupe}>{occupe ? "…" : "Garder"}</button>}
            {prise && <button className="btn secondaire" onClick={() => { setPrise(null); setApercu(null); setMessage(""); }}>Refaire</button>}
            <button className="btn secondaire" onClick={precedent} disabled={i === 0}>Précédent</button>
            <button className="btn secondaire" onClick={suivant} disabled={i >= lignes.length - 1}>Suivant</button>
          </div>

          {message && <p className={`st-message ${avis ? avis.ton : ""}`}>{message}</p>}

          <div className="st-outils">
            <label className="st-importer">
              Importer un fichier
              <input type="file" accept="audio/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) importer(f); e.currentTarget.value = ""; }} />
            </label>
            {faits[cle(courante)] && (
              <button className="st-effacer" onClick={() => supprimer(courante)}>Effacer l'enregistrement</button>
            )}
            <span className="st-touches">Barre d'espace : enregistrer et arrêter · Entrée : garder · Flèches : changer de ligne · E : écouter</span>
          </div>
        </div>
      )}

      <ol className="st-liste">
        {lignes.map((l, k) => {
          const c = cle(l);
          const fait = faits[c];
          return (
            <li key={l.id} className={`${k === i ? "courant" : ""} ${fait ? "fait" : ""}`}>
              <button className="st-aller" onClick={() => setI(k)}>
                <span className="st-puce">{fait ? <Ico n="coche" t={15} /> : k + 1}</span>
                <span className="st-ligne-texte">{(base === "kr" ? l.kr : l.fr) || ""}</span>
              </button>
              {fait && (
                <span className="st-actions">
                  <button onClick={() => new Audio(`/api/voix/${c}?v=${versions[c] || 0}`).play().catch(() => {})}>Écouter</button>
                  <button onClick={() => supprimer(l)}>Effacer</button>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
