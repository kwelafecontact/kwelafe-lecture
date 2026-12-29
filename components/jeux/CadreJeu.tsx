"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { DefJeu, Hud, Resultat } from "@/lib/jeux/commun/moteur2d";
import type { Moteur2D } from "@/lib/jeux/commun/moteur2d";
import { NOMS_MODE, type Mode } from "@/lib/jeux/commun/pei";
import { chargerJeu, fiche } from "@/lib/jeux/catalogue";
import Picto from "./Picto";
import DrapeauReunion from "./DrapeauReunion";
import BoutiqueExtras from "./BoutiqueExtras";
import { JEUX_ESSAI_3_MIN } from "@/lib/jeux/gratuits";

const ESSAI_SECONDES = 180;
import { PROFILS, lireProfil, ecrireProfil, vibrationsPossibles, vibrationsActives, ecrireVibrations, vibrer, type Profil } from "@/lib/jeux/commun/profils";
import { lireReglages, ecrireReglages } from "@/lib/reglages";
import { jourReunion } from "@/lib/jour";
import { lireLocal, modifierLocal, envoyerScore, renvoyerEnAttente, type PartieEnCours, type Local, type TourGain, type AlbumGain } from "@/lib/jeux/commun/progression";

type Donnees = { etoiles?: Record<string, number>; record?: number; album?: string[]; hab?: Record<string, number> };

/** Fusionne deux progressions : on garde toujours le meilleur des deux (étoiles par niveau, record). */
function fusionner(a: Donnees, b: Donnees | undefined): Donnees {
  if (!b) return a;
  const etoiles: Record<string, number> = { ...(a.etoiles || {}) };
  for (const [n, e] of Object.entries(b.etoiles || {})) etoiles[n] = Math.max(etoiles[n] || 0, e);
  const album = [...new Set([...(a.album || []), ...(b.album || [])])];
  const hab: Record<string, number> = { ...(a.hab || {}) };
  for (const [h, v] of Object.entries(b.hab || {})) hab[h] = Math.max(hab[h] || 0, v);
  return { ...a, ...b, etoiles, record: Math.max(a.record || 0, b.record || 0), ...(album.length ? { album } : {}), ...(Object.keys(hab).length ? { hab } : {}) };
}
type Ecran = "chargement" | "accueil" | "niveaux" | "jeu" | "pause" | "fin" | "erreur";

/** Défi du jour générique : un niveau différent chaque jour (heure de La Réunion) pour tous les jeux à niveaux qui n'ont pas leur propre « tableau du jour ». */
function defiDuJour(def: DefJeu | null, id: string) {
  if (!def || def.niveaux <= 0 || def.progression?.niveauDuJour) return null;
  const date = jourReunion();
  const niveau = (Math.floor(Date.parse(date + "T00:00:00Z") / 86400e3) % def.niveaux) + 1;
  let fait = false;
  try { fait = localStorage.getItem("kw:defi-jour:" + id) === date + ":" + niveau; } catch { /* stockage indisponible : le défi reste jouable */ }
  return { niveau, fait, date };
}

export default function CadreJeu({ id, recordInitial, donneesInitiales, essai = false, urlAbonnement = "" }: { id: string; recordInitial: number; donneesInitiales: Donnees; essai?: boolean; urlAbonnement?: string }) {
  // Essai gratuit (Kwélafé Studio) : premier niveau, ou une seule partie pour les jeux sans niveaux
  const [partiesEssai, setPartiesEssai] = useState(0);
  // Essai gratuit de 3 minutes (jeux listés dans JEUX_ESSAI_3_MIN) : compté seulement quand la page est visible, par appareil.
  const essaiTemps = essai && JEUX_ESSAI_3_MIN.has(id);
  const cleEssai = `kw-essai-${id}`;
  const lireEssai = () => { try { return Math.min(ESSAI_SECONDES, Number(localStorage.getItem(cleEssai)) || 0); } catch { return 0; } };
  const [utilise, setUtilise] = useState(0);
  useEffect(() => { if (essaiTemps) setUtilise(lireEssai()); }, [essaiTemps]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!essaiTemps) return;
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const v = lireEssai() + 1;
      try { localStorage.setItem(cleEssai, String(v)); } catch { /* rien */ }
      setUtilise(v);
    }, 1000);
    return () => clearInterval(t);
  }, [essaiTemps]); // eslint-disable-line react-hooks/exhaustive-deps
  const essaiFini = essaiTemps && utilise >= ESSAI_SECONDES;
  const zone = useRef<HTMLDivElement>(null);
  const moteur = useRef<Moteur2D | null>(null);
  const [def, setDef] = useState<DefJeu | null>(null);
  const [ecran, setEcran] = useState<Ecran>("chargement");
  const [hud, setHud] = useState<Hud>({});
  const [niveau, setNiveau] = useState(1);
  const [res, setRes] = useState<(Resultat & { nouveauRecord: boolean }) | null>(null);
  const [donnees, setDonnees] = useState<Donnees>(donneesInitiales || {});
  const [record, setRecord] = useState(recordInitial || 0);
  const [son, setSon] = useState(true);
  const [reprise, setReprise] = useState<PartieEnCours | null>(null);
  const [mode, setMode] = useState<Mode>("trankil");
  const [duel, setDuel] = useState(false);
  const [duelsGagnes, setDuelsGagnes] = useState(0);
  const [tour, setTour] = useState<TourGain | null>(null);
  const [albumGain, setAlbumGain] = useState<AlbumGain | null>(null);
  const [ltGain, setLtGain] = useState<{ gain: number; precieux: number } | null>(null);
  const [panneau, setPanneau] = useState<"boutique" | "carnet" | "reglages" | null>(null);
  const [profil, setProfil] = useState<Profil>("auto");
  const [vib, setVib] = useState(true);
  const [anim, setAnim] = useState(true);
  const [, rafraichir] = useState(0);
  const etat = useRef({ donnees, record, niveau, def, mode, duel });
  etat.current = { donnees, record, niveau, def, mode, duel };
  /** Les étoiles du mode « Mi rode problèm » sont rangées à part (clé p1, p2…). */
  const cleNiv = (n: number, m: Mode = mode) => (m === "probleme" || duel ? "p" + n : String(n));
  const ecranRef = useRef<Ecran>("chargement");
  ecranRef.current = ecran;
  const f = fiche(id);

  // Règle Kwélafé : les touchers sur les zones interactives ne se propagent pas (le code officiel est appliqué par zones-interactives.js, qui rend aussi le click aux boutons).
  useEffect(() => {
    const w = window as unknown as { KwZones?: { proteger: (r?: Element) => void } };
    const lancer = () => w.KwZones?.proteger(document.body);
    if (w.KwZones) { lancer(); return; }
    const sc = document.createElement("script"); sc.src = "/jeux-3d/commun/zones-interactives.js?v=1"; sc.async = true; sc.onload = lancer; document.head.appendChild(sc);
  }, [ecran, panneau]);
  useEffect(() => { setProfil(lireProfil()); setVib(vibrationsActives()); setAnim(lireReglages().animations); }, []);
  // Zones interactives : les touchers ne se propagent pas (consigne Kwélafé, même code que dans les EPUB interactifs).
  useEffect(() => {
    document.querySelectorAll('.zone-interactive').forEach(element => { element.addEventListener('touchend', function(event) { event.preventDefault(); event.stopPropagation(); }, { passive: false }); });
  }, []);

  useEffect(() => {
    let annule = false;
    (async () => {
      try {
        const [{ Moteur2D, precharger, FONDS_AQUARELLE, cheminFond }, d] = await Promise.all([import("@/lib/jeux/commun/moteur2d"), chargerJeu(id)]);
        await precharger(d?.visuels, { ...(d?.images || {}), ...(d && FONDS_AQUARELLE.has(d.id) ? { ["fond:" + d.id]: cheminFond(d.id) } : {}) });
        if (annule || !zone.current || !d) { if (!d) setEcran("erreur"); return; }
        try { if (localStorage.getItem("kw-son") === "0") setSon(false); if (localStorage.getItem("kw-mode") === "probleme") setMode("probleme"); setDuelsGagnes(parseInt(localStorage.getItem("kw-duels-" + id) || "0", 10) || 0); } catch { /* rien */ }
        // Progression locale : protège contre une coupure réseau ou un arrêt brutal de l'onglet
        const local: Local<Donnees> = await lireLocal<Donnees>(id).catch(() => ({}));
        if (annule || !zone.current) return;
        const base = local.donnees ? fusionner(etat.current.donnees, local.donnees) : etat.current.donnees;
        if (local.donnees) {
          setDonnees(base);
          setRecord((x) => Math.max(x, base.record || 0));
        }
        // album, habitats… : la copie du serveur (autre appareil) rejoint celle de cet appareil
        try { d?.progression?.importer?.(base as Record<string, unknown>); } catch { /* rien */ }
        if (local.partie) setReprise(local.partie);
        renvoyerEnAttente<Donnees>(id).catch(() => {});
        const m = new Moteur2D(zone.current, d, {
          hud: (h) => setHud((x) => ({ ...x, ...h })),
          fin: (r) => terminer(r),
          // Arrière-plan / verrouillage : l'écran de pause s'affiche (le jeu ne paraît plus figé)
          interruption: () => { if (ecranRef.current === "jeu") setEcran("pause"); },
          // Sauvegarde régulière et à chaque interruption de la partie en cours
          sauvegarde: () => sauverPartie(),
        });
        try { if (localStorage.getItem("kw-son") === "0") { m.sons.actif = false; m.kw.activerSons(false); } } catch { /* rien */ }
        moteur.current = m;
        setDef(d);
        setEcran("accueil");
      } catch (e) {
        console.error(e);
        setEcran("erreur");
      }
    })();
    const enLigne = () => { renvoyerEnAttente<Donnees>(id).catch(() => {}); };
    window.addEventListener("online", enLigne);
    return () => { annule = true; window.removeEventListener("online", enLigne); moteur.current?.detruire(); moteur.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  /** Photographie la partie en cours (niveau + état du jeu s'il sait le fournir). */
  function sauverPartie() {
    const m = moteur.current;
    if (!m || !m.partieEnCours || etat.current.duel) return;
    const p: PartieEnCours = { niveau: etat.current.niveau, etat: m.instantane(), t: Date.now(), mode: etat.current.mode };
    modifierLocal<Donnees>(id, (l) => ({ ...l, partie: p }));
  }

  function terminer(r: Resultat) {
    const { donnees: d, record: rec, niveau: n, def: df, mode: md, duel: dl } = etat.current;
    const etoiles = { ...(d.etoiles || {}) };
    const k = md === "probleme" || dl ? "p" + n : String(n);
    if (df && df.niveaux > 0 && r.gagne) etoiles[k] = Math.max(etoiles[k] || 0, r.etoiles);
    if (r.gagne) { const dj = defiDuJour(df, id); if (dj && dj.niveau === n) { try { localStorage.setItem("kw:defi-jour:" + id, dj.date + ":" + dj.niveau); } catch { /* rien */ } } }
    const nouveauRecord = r.score > rec;
    if (r.duel?.gagne) { try { const cle = "kw-duels-" + id; const n = (parseInt(localStorage.getItem(cle) || "0", 10) || 0) + 1; localStorage.setItem(cle, String(n)); setDuelsGagnes(n); } catch { /* rien */ } }
    const suivantes: Donnees = { ...d, etoiles, record: Math.max(rec, r.score), ...((df?.progression?.exporter?.() || {}) as Donnees), ...((r.extra || {}) as Donnees) };
    setDonnees(suivantes);
    if (nouveauRecord) setRecord(r.score);
    setRes({ ...r, nouveauRecord });
    setPartiesEssai((x) => x + 1);
    setTour(null); setAlbumGain(null); setLtGain(null);
    setReprise(null);
    setTimeout(() => setEcran("fin"), 700);
    // D'abord la copie locale (immédiate), puis le serveur (repart plus tard si le réseau manque)
    modifierLocal<Donnees>(id, (l) => ({ ...l, donnees: fusionner(suivantes, l.donnees), partie: null }));
    envoyerScore(id, r.score, suivantes).then((j) => { if (j && typeof j.record === "number") setRecord((x) => Math.max(x, j.record!)); if (j?.tour) { setTour(j.tour); if (j.tour.gain > 0) moteur.current?.kw.ev("letchi", undefined, undefined, { n: Math.min(5, j.tour.gain) }); } if (j?.lt && j.lt.gain > 0) { setLtGain(j.lt); moteur.current?.kw.ev("letchi", undefined, undefined, { n: Math.min(5, j.lt.gain) }); } if (j?.album) { setAlbumGain(j.album); if (j.album.gain > 0) moteur.current?.kw.ev("letchi", undefined, undefined, { n: Math.min(5, j.album.gain) }); } });
  }

  const choisirDuel = (v: boolean) => { setDuel(v); etat.current.duel = v; };
  const choisirMode = (m: Mode) => { choisirDuel(false); setMode(m); etat.current.mode = m; try { localStorage.setItem("kw-mode", m); } catch { /* rien */ } };
  const jouer = (n: number, etatRepris?: unknown, m: Mode = etat.current.mode) => {
    if (m !== etat.current.mode) choisirMode(m);
    etat.current.niveau = n;
    setNiveau(n); setRes(null); setHud({});
    moteur.current?.setPause(false);
    moteur.current?.lancer(n, m, etat.current.duel && !!etat.current.def?.duel);
    if (etatRepris != null) moteur.current?.restaurer(etatRepris);
    setReprise(null);
    setEcran("jeu");
    sauverPartie();
  };
  const reprendrePartie = () => { if (reprise) jouer(reprise.niveau, reprise.etat, reprise.mode === "probleme" ? "probleme" : "trankil"); };
  const basculerPause = () => {
    if (ecran === "jeu") { moteur.current?.setPause(true); setEcran("pause"); }
    else if (ecran === "pause") { moteur.current?.setPause(false); setEcran("jeu"); }
  };
  const basculerSon = () => {
    const v = !son; setSon(v);
    if (moteur.current) { moteur.current.sons.actif = v; moteur.current.kw.activerSons(v); }
    try { localStorage.setItem("kw-son", v ? "1" : "0"); } catch { /* rien */ }
  };
  const etoilesNiv = donnees.etoiles || {};
  const debloque = (n: number) => n === 1 || ((!essai || essaiTemps) && (etoilesNiv[cleNiv(n - 1)] || 0) > 0);
  const totalEtoiles = def ? Array.from({ length: def.niveaux }, (_, i) => etoilesNiv[cleNiv(i + 1)] || 0).reduce((s, x) => s + x, 0) : 0;

  return (
    <div className={`kk-ecran kw-jeu${def ? ` kw-theme-${def.id}` : ""}`}>
      <div ref={zone} className="kk-scene zone-interactive" />
      <BoutiqueExtras jeu={id} />
      {essaiTemps && !essaiFini && utilise > 0 && (
        <div style={{ position: "fixed", right: 12, bottom: "max(12px, env(safe-area-inset-bottom))", zIndex: 55, background: "rgba(20,10,4,.75)", color: "#ffe066", fontWeight: 800, fontSize: 13, padding: "6px 12px", borderRadius: 999, pointerEvents: "none" }}>
          Essai gratuit · {Math.floor((ESSAI_SECONDES - utilise) / 60)}:{String((ESSAI_SECONDES - utilise) % 60).padStart(2, "0")}
        </div>
      )}
      {essaiFini && (
        <div role="dialog" aria-modal="true" aria-label="Essai gratuit terminé" style={{ position: "fixed", inset: 0, zIndex: 60, display: "grid", placeItems: "center", padding: 16, background: "rgba(20,12,6,.94)" }}>
          <div style={{ width: "min(440px,100%)", background: "#fffdf8", color: "#3a2410", borderRadius: 24, padding: "24px 22px", textAlign: "center", boxShadow: "0 24px 60px rgba(0,0,0,.5)" }}>
            <h2 style={{ fontFamily: "Fraunces, Georgia, serif", fontSize: 24, margin: "0 0 10px" }}>Ton essai gratuit est terminé</h2>
            <p style={{ fontSize: 16, lineHeight: 1.5, margin: "0 0 16px" }}>Tu as joué trois minutes. Abonne-toi pour jouer sans limite à tous les jeux péi, ou reviens demain : le jeu du jour est offert.</p>
            <a href={urlAbonnement} style={{ display: "inline-block", background: "#ffc400", color: "#3a2410", fontWeight: 800, fontSize: 18, padding: "14px 30px", borderRadius: 999, textDecoration: "none" }}>S&apos;abonner · 2,99 € par mois</a>
            <div style={{ marginTop: 14 }}><Link href="/studio" style={{ color: "#3a2410", fontWeight: 700 }}>Retour aux jeux</Link></div>
          </div>
        </div>
      )}

      <div className="kk-barre">
        <div className="kk-groupe">
          <Link href="/studio" className="kk-rond" aria-label="Retour aux jeux"><Picto nom="retour" /></Link>
          {(ecran === "jeu" || ecran === "pause") && <button className="kk-rond" onClick={basculerPause} aria-label={ecran === "pause" ? "Reprendre" : "Pause"}><Picto nom={ecran === "pause" ? "lecture" : "pause"} /></button>}
        </div>
        {(ecran === "jeu" || ecran === "pause") && (
          <div className="kk-score">
            <b>{hud.score ?? 0}</b>
            <span style={hud.objectif?.startsWith("🥊") ? { whiteSpace: "nowrap" } : undefined}>{def && def.niveaux > 0 ? `Niveau ${niveau}` : `Record ${Math.max(record, hud.score ?? 0)}`}{hud.objectif ? <> · <span className="kw-objectif">{hud.objectif}</span></> : null}{ecran === "jeu" && hud.info ? <span className="kw-info-ligne"> · {hud.info}</span> : null}</span>
          </div>
        )}
        <div className="kk-groupe">
          {(ecran === "jeu" || ecran === "pause") && hud.temps != null && <div className="kk-temps">{Math.ceil(hud.temps)}s</div>}
          {(ecran === "accueil" || ecran === "pause") && <button className="kk-rond" onClick={() => setPanneau("reglages")} aria-label="Réglages"><Picto nom="reglages" /></button>}
          <button className="kk-rond" onClick={basculerSon} aria-label={son ? "Couper le son" : "Activer le son"} aria-pressed={!son}><Picto nom={son ? "son" : "sonCoupe"} /></button>
        </div>
      </div>
      {(ecran === "jeu") && hud.info && <div className="kw-info">{hud.info}</div>}

      {ecran === "chargement" && <div className="kk-centre"><div className="kk-chargement">Chargement…</div></div>}
      {ecran === "erreur" && <div className="kk-centre"><div className="kk-panneau"><h2>Oups</h2><p>Ce jeu n'a pas pu se charger.</p><Link href="/studio" className="btn">Retour aux jeux</Link></div></div>}

      {ecran === "accueil" && def && (
        <div className="kk-centre kk-traversant">
          <div className="kk-panneau kk-menu">
            <DrapeauReunion />
            <div className="kk-titre kw-titre">{def.titre}</div>
            <p className="kk-accroche">{def.accroche}</p>
            {def.modes && (
              <div className="kw-modes">
                {(["trankil", "probleme"] as Mode[]).map((m) => (
                  <button key={m} className={`kw-mode ${m} ${mode === m ? "on" : ""}`} onClick={() => choisirMode(m)} aria-pressed={mode === m}>
                    <b><Picto nom={m === "trankil" ? "vague" : "flamme"} taille={20} /> {NOMS_MODE[m]}</b>
                    <span>{m === "trankil" ? "Simple et apaisant" : "Exigeant et technique"}</span>
                  </button>
                ))}
                {def.duel && (
                  <button className={`kw-mode duel ${duel ? "on" : ""}`} onClick={() => choisirDuel(true)} aria-pressed={duel}>
                    <b>🥊 Duel contre Ti Zan</b>
                    <span>{duelsGagnes > 0 ? `${duelsGagnes} duel${duelsGagnes > 1 ? "s" : ""} gagné${duelsGagnes > 1 ? "s" : ""}` : "Bats le score de Ti Zan"}</span>
                  </button>
                )}
              </div>
            )}
            <ul className="kw-regles">{(duel && def.duel ? def.duel.regles : def.modes ? def.modes[mode] : def.regles).map((r, i) => <li key={i}>{r}</li>)}</ul>
            {def.credits && <p style={{ fontSize: 12, lineHeight: 1.35, opacity: 0.8, margin: "8px 0 0" }}>{def.credits}</p>}
            <div className="kk-boutons">
              {reprise && (
                <button className="btn" onClick={reprendrePartie}>
                  {reprise.etat != null ? "Reprendre ma partie" : def.niveaux > 0 ? `Reprendre le niveau ${reprise.niveau}` : "Reprendre"}
                </button>
              )}
              {def.niveaux > 0
                ? <button className={reprise ? "btn secondaire" : "btn"} onClick={() => setEcran("niveaux")}>Jouer · {totalEtoiles}/{def.niveaux * 3} ★</button>
                : <button className={reprise ? "btn secondaire" : "btn"} onClick={() => jouer(1)}>{reprise ? "Nouvelle partie" : "Jouer"}{record ? ` · record ${record}` : ""}</button>}
              {(() => { const dj = defiDuJour(def, id); return dj ? <button className="btn secondaire" onClick={() => jouer(dj.niveau)}><Picto nom="etoile" taille={20} /> {dj.fait ? "Défi du jour réussi, rejouer" : `Défi du jour · niveau ${dj.niveau}`}</button> : null; })()}
            </div>
            {def.progression && (
              <div className="kw-progression">
                <p className="kw-defi"><Picto nom="cible" taille={20} /> {def.progression.defi()}</p>
                {def.progression.niveauDuJour && <p className="kw-defi">{def.progression.monnaie()}</p>}
                <div className="kk-boutons">
                  {def.progression.niveauDuJour && (() => { const j = def.progression!.niveauDuJour!(); return <button className="btn" onClick={() => jouer(j.niveau)}><Picto nom="etoile" taille={20} /> {j.fait ? "Rejouer le tableau du jour" : "Tableau du jour"}</button>; })()}
                  {def.progression.boutique().length > 0 && <button className="btn secondaire" onClick={() => setPanneau("boutique")}><Picto nom="panier" taille={20} /> Boutique · {def.progression.monnaie()}</button>}
                  <button className="btn secondaire" onClick={() => setPanneau("carnet")}><Picto nom="livre" taille={20} /> {def.progression.nomCarnet || "Carnet"}</button>
                </div>
              </div>
            )}
            <a className="kw-pied-lien" href="https://kwelafeproduction.com" target="_blank" rel="noopener noreferrer">kwelafeproduction.com</a>
          </div>
        </div>
      )}

      {panneau && def?.progression && (
        <div className="kk-centre" style={{ zIndex: 30, background: "rgba(10,6,4,.6)" }}>
          <div className="kk-panneau" style={{ maxHeight: "78vh", overflowY: "auto", maxWidth: 480 }}>
            {panneau === "reglages" ? (<>
              <h2>Réglages</h2>
              <div className="kw-regl">
                <button className="kw-regl-ligne" role="switch" aria-checked={son} onClick={basculerSon}><Picto nom={son ? "son" : "sonCoupe"} /><span><b>Sons</b><i>Bruitages et ambiances, jamais de voix</i></span><em>{son ? "Oui" : "Non"}</em></button>
                <button className="kw-regl-ligne" role="switch" aria-checked={anim} onClick={() => { const v = !anim; setAnim(v); ecrireReglages({ ...lireReglages(), animations: v }); }}><Picto nom="mouvement" /><span><b>Animations</b><i>Non : effets plus calmes, moins de mouvement</i></span><em>{anim ? "Oui" : "Non"}</em></button>
                {vibrationsPossibles() && <button className="kw-regl-ligne" role="switch" aria-checked={vib} onClick={() => { const v = !vib; setVib(v); ecrireVibrations(v); if (v) vibrer(15); }}><Picto nom="vibration" /><span><b>Vibrations</b><i>Un petit retour tactile quand tu réussis</i></span><em>{vib ? "Oui" : "Non"}</em></button>}
              </div>
              <div className="kw-regl-titre">Qualité de l&apos;image</div>
              <div className="kw-profils" role="radiogroup" aria-label="Qualité de l'image">
                {PROFILS.map((p) => (
                  <button key={p.id} role="radio" aria-checked={profil === p.id} className={`kw-profil ${profil === p.id ? "on" : ""}`} onClick={() => { setProfil(p.id); ecrireProfil(p.id); }}>
                    <b>{p.nom}</b><span>{p.txt}</span>
                  </button>
                ))}
              </div>
              <p className="kw-regl-note">La qualité choisie s&apos;applique à la prochaine partie.</p>
            </>) : panneau === "boutique" ? (<>
              <h2>Boutique</h2>
              <p><b>Réserve : {def.progression.monnaie()}</b></p>
              {def.progression.boutique().map((a) => (
                <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 10, textAlign: "left", padding: 10, margin: "8px 0", borderRadius: 14, background: "rgba(0,0,0,.08)" }}>
                  <span style={{ fontSize: 30 }}>{a.ic}</span>
                  <span style={{ flex: 1, fontSize: 14, lineHeight: 1.25 }}><b>{a.nom}</b> · niveau {a.niveau}/{a.max}<br />{a.txt}</span>
                  {a.prix == null ? <span aria-label="Acheté"><Picto nom="coche" /></span> : <button className="btn" style={{ padding: "8px 14px", fontSize: 14 }} disabled={!a.peut} onClick={() => { def.progression!.acheter(a.id); rafraichir((x) => x + 1); }}>{a.prix} 🪙</button>}
                </div>
              ))}
            </>) : (() => { const c = def.progression!.carnet(); const n = c.pages.filter(Boolean).length; return (<>
              <h2>{c.titre}</h2>
              {def.progression!.texteCarnet ? <p><b>{def.progression!.texteCarnet(n, c.total)}</b></p> : <p><b>{n}/{c.total}</b> pages découvertes. Une nouvelle page à chaque partie !</p>}
              {c.pages.map((t, i) => <div key={i} style={{ textAlign: "left", fontSize: 14, padding: "8px 10px", margin: "6px 0", borderRadius: 12, background: "rgba(0,0,0,.07)", opacity: t ? 1 : 0.45 }}>{t ? "🍃 " + t : "🔒 Page à découvrir"}</div>)}
            </>); })()}
            <div className="kk-boutons"><button className="btn" onClick={() => setPanneau(null)}>Fermer</button></div>
          </div>
        </div>
      )}

      {ecran === "niveaux" && def && (
        <div className="kk-centre">
          <div className="kk-panneau kw-niveaux" style={def.groupes ? { maxHeight: "84vh", overflowY: "auto" } : undefined}>
            <h2>{def.titre}</h2>
            {(def.groupes || [{ nom: "", emoji: "", debut: 1, fin: def.niveaux }]).map((g) => {
              const nums = Array.from({ length: g.fin - g.debut + 1 }, (_, i) => g.debut + i);
              const faits = nums.filter((n) => (etoilesNiv[cleNiv(n)] || 0) > 0).length;
              return (
                <div key={g.debut}>
                  {def.groupes && <div className="kw-groupe-titre">{g.emoji} {g.nom} · {faits}/{nums.length}{faits === nums.length ? " (complet)" : ""}</div>}
                  <div className="kw-grille">
                    {nums.map((n) => (
                      <button key={n} className={`kw-niv ${debloque(n) ? "" : "verrou"}`} disabled={!debloque(n)} onClick={() => jouer(n)}>
                        <b>{debloque(n) ? n : <Picto nom="verrou" taille={22} />}</b>
                        <span>{[1, 2, 3].map((k) => <i key={k} className={(etoilesNiv[cleNiv(n)] || 0) >= k ? "on" : ""}>★</i>)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
            <button className="btn secondaire" onClick={() => setEcran("accueil")}>Retour</button>
          </div>
        </div>
      )}

      {ecran === "pause" && (
        <div className="kk-centre"><div className="kk-panneau"><h2>Pause</h2>
          <div className="kk-boutons">
            <button className="btn" onClick={basculerPause}>Reprendre</button>
            <button className="btn secondaire" onClick={() => jouer(niveau)}>Recommencer</button>
            {def?.niveaux === 0 && <button className="btn secondaire" onClick={() => { moteur.current?.arreter(); moteur.current?.setPause(false); setEcran("accueil"); }}>Menu</button>}
          </div></div></div>
      )}

      {ecran === "fin" && res && def && (
        <div className="kk-centre">
          <div className="kk-panneau kk-fin">
            {(def.niveaux > 0 || def.etoilesFin) && (
              <div className="kw-etoiles-fin">{[1, 2, 3].map((k) => <i key={k} className={res.etoiles >= k && res.gagne ? "on" : ""} style={{ animationDelay: `${k * 0.2}s` }}>★</i>)}</div>
            )}
            <h2>{res.duel ? (res.duel.gagne ? "Duel gagné !" : "Duel perdu…") : res.gagne ? (def.niveaux > 0 ? "Gagné !" : "Bien joué !") : "Presque ! On retente ?"}</h2>
            {res.duel && <div className="kw-duel-fin"><span><b>Toi</b>{res.duel.toi}</span><i>🥊</i><span><b>{res.duel.nom}</b>{res.duel.rival}</span></div>}
            {res.nouveauRecord && <div className="kk-badge">Nouveau record !</div>}
            <div className="kk-gros-score">{res.score}</div>
            {[...new Set(res.lignes || [])].map((l, i) => <p key={i} style={{ margin: "4px 0", fontWeight: 700 }}>{l}</p>)}
            {albumGain && albumGain.gain > 0 && (
              <div className="kw-tour-gain">
                <b>+{albumGain.gain} letchis précieux</b> pour ton album des gardiens
                <span className="kw-tour-commune">
                  {[albumGain.pages > 0 ? `${albumGain.pages} nouvelle${albumGain.pages > 1 ? "s" : ""} page${albumGain.pages > 1 ? "s" : ""}` : "", albumGain.medailles.length > 0 ? `${albumGain.medailles.length} médaille${albumGain.medailles.length > 1 ? "s" : ""} d'habitat` : "", albumGain.complet ? "album complet" : ""].filter(Boolean).join(" · ")}
                </span>
              </div>
            )}
            {ltGain && ltGain.gain > 0 && (
              <div className="kw-tour-gain">
                <b>+{ltGain.gain} letchis précieux</b> pour {ltGain.precieux} letchi{ltGain.precieux > 1 ? "s" : ""} précieux attrapé{ltGain.precieux > 1 ? "s" : ""}, ajouté{ltGain.gain > 1 ? "s" : ""} à ton total commun
              </div>
            )}
            {tour && (
              <div className="kw-tour-gain">
                <b>+{tour.gain} letchis précieux</b> pour {tour.nouvelles} nouvelle{tour.nouvelles > 1 ? "s" : ""} étoile{tour.nouvelles > 1 ? "s" : ""}
                {tour.saison && <span className="kw-tour-commune">{tour.saison.titre} : {tour.saison.points} points{tour.saison.paliers.map((p) => ` · palier atteint, +${p.gain} letchis${p.titre ? ` et le titre « ${p.titre} »` : ""}`).join("")}</span>}
                {tour.communes.map((c) => <span key={c} className="kw-tour-commune">Nouvelle commune sur ton tour de l&apos;île : <b>{c}</b> !</span>)}
                <a href="/jeux/tour-ile">Mon tour de l&apos;île : {tour.debloquees}/{tour.total}{tour.prochaine ? ` · encore ${tour.prochaine.manque} ★ pour ${tour.prochaine.nom}` : ""} ›</a>
              </div>
            )}
            {res.savoir && <div className="kw-savoir" style={{ margin: "10px auto 4px", maxWidth: 440, padding: "12px 16px", borderRadius: 16, background: "linear-gradient(#f6ecd2, #e8d6a8)", color: "#3a2410", textAlign: "left", fontSize: 14, whiteSpace: "pre-line" }}><span style={{ display: "block", fontSize: 11, fontWeight: 900, letterSpacing: ".06em", textTransform: "uppercase", color: "#a8741a", marginBottom: 2 }}>Lé vré !</span><b style={{ display: "block", marginBottom: 4 }}>{res.savoir.titre}</b>{res.savoir.texte}</div>}
            {essai && !essaiTemps && (def.niveaux > 0 ? (res.gagne || partiesEssai >= 3) : partiesEssai >= 1) && (
              <div className="kw-tour-gain" style={{ textAlign: "center" }}>
                <b>{def.niveaux > 0 ? "Tu as fini le premier niveau gratuit !" : "Tu as fait ta partie gratuite !"}</b>
                <span className="kw-tour-commune">Abonne-toi pour continuer, ou reviens demain : le jeu du jour est offert.</span>
                <a className="btn" href={urlAbonnement} style={{ marginTop: 8, display: "inline-block" }}>S&apos;abonner · 2,99 € par mois</a>
              </div>
            )}
            <div className="kk-boutons">
              {!essai && def.niveaux > 0 && res.gagne && niveau < def.niveaux && <button className="btn" onClick={() => jouer(niveau + 1)}>Niveau suivant</button>}
              {!(essai && def.niveaux === 0 && partiesEssai >= 1) && <button className={def.niveaux > 0 && res.gagne ? "btn secondaire" : "btn"} onClick={() => jouer(niveau)}>Encore une !</button>}
              {def.niveaux > 0 && <button className="btn secondaire" onClick={() => setEcran("niveaux")}>Niveaux</button>}
              {def.niveaux === 0 && <button className="btn secondaire" onClick={() => setEcran("accueil")}>Menu</button>}
            </div>
          </div>
        </div>
      )}
      <a className={`kw-pied${ecran === "jeu" ? " en-jeu" : ""}`} href="https://kwelafeproduction.com" target="_blank" rel="noopener noreferrer" tabIndex={ecran === "jeu" ? -1 : 0}>kwelafeproduction.com</a>
      {f && null}
    </div>
  );
}
