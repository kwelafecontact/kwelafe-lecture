"use client";
// Le studio d'enregistrement des voix Kwélafé.
// On choisit une série, une langue, et on lit. La prise est coupée, mise à niveau et
// rangée toute seule. Le mari enregistre le créole, KWélafé le français.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Ico from "./Ico";
import { avisPrise, ouvrirMicro, preparer, type Micro, type Prise } from "@/lib/enregistreur";

type Ligne = { id: string; kr?: string; fr?: string; aide?: string };
type Groupe = { id: string; nom: string; lignes: Ligne[] };
type Serie = { id: string; nom: string; pourquoi: string; ordre: number; groupes: Groupe[] };
type Faits = Record<string, { duree: number; taille: number }>;

const SILENCE_FIN = 1.3;   // on arrête tout seul après ce temps sans voix
const DUREE_MAX = 20;

export default function StudioVoix({ series, faits: faitsInitiaux }: { series: Serie[]; faits: Faits }) {
  const [faits, setFaits] = useState<Faits>(faitsInitiaux);
  const [serieId, setSerieId] = useState(series[0]?.id || "");
  const [groupeId, setGroupeId] = useState(series[0]?.groupes[0]?.id || "");
  const [langue, setLangue] = useState<"kr" | "fr">("kr");
  const [filtre, setFiltre] = useState<"tout" | "reste" | "faits">("reste");
  const [i, setI] = useState(0);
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

  const cle = useCallback((l: Ligne) => `${serie.id}/${l.id}/${langue}`, [serie, langue]);

  // Les lignes du groupe qui ont un texte dans la langue choisie, filtrées par l'état.
  const lignes = useMemo(() => {
    const toutes = (groupe?.lignes || []).filter((l) => (langue === "kr" ? l.kr : l.fr));
    if (filtre === "reste") return toutes.filter((l) => !faits[`${serie.id}/${l.id}/${langue}`]);
    if (filtre === "faits") return toutes.filter((l) => faits[`${serie.id}/${l.id}/${langue}`]);
    return toutes;
  }, [groupe, langue, filtre, faits, serie]);

  const courante = lignes[Math.min(i, Math.max(0, lignes.length - 1))];
  const texte = courante ? (langue === "kr" ? courante.kr : courante.fr) || "" : "";

  // Avancement : sur tout le groupe, pas seulement sur ce qui est affiché.
  const avancement = useMemo(() => {
    const toutes = (groupe?.lignes || []).filter((l) => (langue === "kr" ? l.kr : l.fr));
    const ok = toutes.filter((l) => faits[`${serie.id}/${l.id}/${langue}`]).length;
    return { ok, total: toutes.length };
  }, [groupe, langue, faits, serie]);

  const avancementSerie = useMemo(() => {
    let ok = 0, total = 0;
    for (const g of serie?.groupes || []) for (const l of g.lignes) {
      for (const lg of ["kr", "fr"] as const) {
        if (!(lg === "kr" ? l.kr : l.fr)) continue;
        total++;
        if (faits[`${serie.id}/${l.id}/${lg}`]) ok++;
      }
    }
    return { ok, total };
  }, [serie, faits]);

  useEffect(() => () => { micro.current?.fermer(); if (boucle.current) cancelAnimationFrame(boucle.current); }, []);
  useEffect(() => { setI(0); setPrise(null); setApercu(null); setMessage(""); }, [serieId, groupeId, langue, filtre]);

  async function demarrer() {
    if (enCours || occupe || !courante) return;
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
    const a = avisPrise(p);
    setMessage(a.texte);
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

  const suivant = () => { setPrise(null); setApercu(null); setI((x) => Math.min(x + 1, Math.max(0, lignes.length - 1))); };
  const precedent = () => { setPrise(null); setApercu(null); setI((x) => Math.max(0, x - 1)); };

  function ecouter() {
    if (!courante) return;
    const c = cle(courante);
    const src = apercu || (faits[c] ? `/api/voix/${c}?v=${versions[c] || 0}` : null);
    if (src) new Audio(src).play().catch(() => {});
  }

  // Raccourcis clavier : on enregistre à la barre d'espace, on garde avec Entrée.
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

  return (
    <div className="studio">
      <nav className="st-series">
        {series.map((s) => {
          let ok = 0, total = 0;
          for (const g of s.groupes) for (const l of g.lignes) for (const lg of ["kr", "fr"] as const) {
            if (!(lg === "kr" ? l.kr : l.fr)) continue;
            total++; if (faits[`${s.id}/${l.id}/${lg}`]) ok++;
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
          <button className={langue === "kr" ? "actif" : ""} onClick={() => setLangue("kr")}>Créole</button>
          <button className={langue === "fr" ? "actif" : ""} onClick={() => setLangue("fr")}>Français</button>
        </div>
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
        <span>{groupe?.nom} : <b>{avancement.ok}</b> sur {avancement.total} en {langue === "kr" ? "créole" : "français"}</span>
        <span>Série entière : <b>{avancementSerie.ok}</b> sur {avancementSerie.total}</span>
      </div>

      {!courante ? (
        <div className="st-cabine st-fini">
          <p><b>Rien à enregistrer ici.</b> Tout est fait dans cette partie et cette langue, ou le filtre cache tout.</p>
        </div>
      ) : (
        <div className={`st-cabine ${enCours ? "st-rouge" : ""}`}>
          <div className="st-compteur">{Math.min(i + 1, lignes.length)} sur {lignes.length}</div>
          <p className="st-texte" lang={langue === "kr" ? "rcf" : "fr"}>{texte}</p>
          {courante.aide && <p className="st-aide">{courante.aide}</p>}
          {langue === "kr" && courante.fr && <p className="st-autre">en français : {courante.fr}</p>}
          {langue === "fr" && courante.kr && <p className="st-autre">en créole : {courante.kr}</p>}

          <div className="st-vumetre" aria-hidden="true">
            <i style={{ width: `${Math.min(100, Math.round(niveau * 320))}%` }}
               className={niveau > 0.75 ? "sature" : niveau > 0.04 ? "bon" : ""} />
          </div>

          <div className="st-boutons">
            <button className={`st-rec ${enCours ? "stop" : ""}`} onClick={() => (enCours ? arreter() : demarrer())} disabled={occupe}>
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
              <button className="st-aller" onClick={() => { setI(k); setPrise(null); setApercu(null); setMessage(""); }}>
                <span className="st-puce">{fait ? <Ico n="coche" t={15} /> : k + 1}</span>
                <span className="st-ligne-texte">{(langue === "kr" ? l.kr : l.fr) || ""}</span>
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
