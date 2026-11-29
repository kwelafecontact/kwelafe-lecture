"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { DefJeu, Hud, Resultat } from "@/lib/jeux/commun/moteur2d";
import type { Moteur2D } from "@/lib/jeux/commun/moteur2d";
import { NOMS_MODE, type Mode } from "@/lib/jeux/commun/pei";
import { chargerJeu, fiche } from "@/lib/jeux/catalogue";
import { lireLocal, modifierLocal, envoyerScore, renvoyerEnAttente, type PartieEnCours, type Local, type TourGain } from "@/lib/jeux/commun/progression";

type Donnees = { etoiles?: Record<string, number>; record?: number; jour?: { date: string; score: number } };
/** Gains de letchis précieux renvoyés par le serveur à la fin d'une partie. */
type GainsLetchis = { total: number; partie: number; premiere: number; serie: number; missions: { texte: string; gain: number }[]; bonusMissions: number; plein: boolean };
const ATTENTE_LETCHIS = "kw_letchis_attente";
/** Jour à l'heure de La Réunion (UTC+4) : sert de graine à la grille du jour. */
const jourReunion = () => new Date(Date.now() + 4 * 3600e3).toISOString().slice(0, 10);
const graineDuJour = () => { const j = jourReunion(); let h = 2166136261; for (const ch of j + "2048") { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

/** Fusionne deux progressions : on garde toujours le meilleur des deux (étoiles par niveau, record). */
function fusionner(a: Donnees, b: Donnees | undefined): Donnees {
  if (!b) return a;
  const etoiles: Record<string, number> = { ...(a.etoiles || {}) };
  for (const [n, e] of Object.entries(b.etoiles || {})) etoiles[n] = Math.max(etoiles[n] || 0, e);
  const jour = [a.jour, b.jour].filter((j): j is { date: string; score: number } => !!j).sort((x, y) => (x.date === y.date ? y.score - x.score : x.date < y.date ? 1 : -1))[0];
  return { ...a, ...b, etoiles, record: Math.max(a.record || 0, b.record || 0), jour };
}
type Ecran = "chargement" | "accueil" | "niveaux" | "jeu" | "pause" | "fin" | "erreur";

export default function CadreJeu({ id, recordInitial, donneesInitiales }: { id: string; recordInitial: number; donneesInitiales: Donnees }) {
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
  const [tour, setTour] = useState<TourGain | null>(null);
  const [panneau, setPanneau] = useState<"boutique" | "carnet" | null>(null);
  const [, rafraichir] = useState(0);
  const [gains, setGains] = useState<GainsLetchis | null>(null);
  const [solde, setSolde] = useState<number | null>(null);
  const etat = useRef({ donnees, record, niveau, def, mode });
  etat.current = { donnees, record, niveau, def, mode };
  /** Les étoiles du mode « Mi rode problèm » sont rangées à part (clé p1, p2…). */
  const cleNiv = (n: number, m: Mode = mode) => (m === "probleme" ? "p" + n : String(n));
  const ecranRef = useRef<Ecran>("chargement");
  ecranRef.current = ecran;
  const f = fiche(id);

  useEffect(() => {
    let annule = false;
    (async () => {
      try {
        const [{ Moteur2D, precharger, FONDS_AQUARELLE, cheminFond }, d] = await Promise.all([import("@/lib/jeux/commun/moteur2d"), chargerJeu(id)]);
        await precharger(d?.visuels, { ...(d?.images || {}), ...(d && FONDS_AQUARELLE.has(d.id) ? { ["fond:" + d.id]: cheminFond(d.id) } : {}) });
        if (annule || !zone.current || !d) { if (!d) setEcran("erreur"); return; }
        try { if (localStorage.getItem("kw-son") === "0") setSon(false); if (localStorage.getItem("kw-mode") === "probleme") setMode("probleme"); } catch { /* rien */ }
        // Progression locale : protège contre une coupure réseau ou un arrêt brutal de l'onglet
        const local: Local<Donnees> = await lireLocal<Donnees>(id).catch(() => ({}));
        if (annule || !zone.current) return;
        if (local.donnees) {
          const fus = fusionner(etat.current.donnees, local.donnees);
          setDonnees(fus);
          setRecord((x) => Math.max(x, fus.record || 0));
        }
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
    if (!m || !m.partieEnCours) return;
    const p: PartieEnCours = { niveau: etat.current.niveau, etat: m.instantane(), t: Date.now(), mode: etat.current.mode };
    modifierLocal<Donnees>(id, (l) => ({ ...l, partie: p }));
  }

  function terminer(r: Resultat) {
    const { donnees: d, record: rec, niveau: n, def: df, mode: md } = etat.current;
    const etoiles = { ...(d.etoiles || {}) };
    const k = md === "probleme" ? "p" + n : String(n);
    if (df && df.niveaux > 0 && r.gagne && n > 0) etoiles[k] = Math.max(etoiles[k] || 0, r.etoiles);
    const nouveauRecord = r.score > rec;
    const auj = jourReunion();
    const jour = n === 0 && df?.grilleDuJour ? { date: auj, score: Math.max(r.score, d.jour?.date === auj ? d.jour.score : 0) } : d.jour;
    const suivantes: Donnees = { ...d, etoiles, record: Math.max(rec, r.score), jour };
    setGains(null);
    if (df?.letchis && r.letchis) envoyerLetchis({ action: "partie", jeu: id, mode: md, score: r.score, ...r.letchis });
    setDonnees(suivantes);
    if (nouveauRecord) setRecord(r.score);
    setRes({ ...r, nouveauRecord });
    setTour(null);
    setReprise(null);
    setTimeout(() => setEcran("fin"), 700);
    // D'abord la copie locale (immédiate), puis le serveur (repart plus tard si le réseau manque)
    modifierLocal<Donnees>(id, (l) => ({ ...l, donnees: fusionner(suivantes, l.donnees), partie: null }));
    envoyerScore(id, r.score, suivantes).then((j) => { if (j && typeof j.record === "number") setRecord((x) => Math.max(x, j.record!)); if (j?.tour) setTour(j.tour); });
  }

  /** Partie envoyée aux letchis précieux ; sans réseau, elle attend dans la même file que les jeux 3D. */
  function envoyerLetchis(corps: Record<string, unknown>) {
    fetch("/api/letchis", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) })
      .then((rep) => (rep.status === 401 ? null : rep.ok ? rep.json() : Promise.reject(new Error("HTTP " + rep.status))))
      .then((j) => { if (j?.actif && j.gains) { setGains(j.gains); setSolde(j.etat?.solde ?? null); } })
      .catch(() => { try { const a = JSON.parse(localStorage.getItem(ATTENTE_LETCHIS) || "[]"); a.push(corps); localStorage.setItem(ATTENTE_LETCHIS, JSON.stringify(a.slice(-5))); } catch { /* rien */ } });
  }
  const choisirMode = (m: Mode) => { setMode(m); etat.current.mode = m; try { localStorage.setItem("kw-mode", m); } catch { /* rien */ } };
  const jouer = (n: number, etatRepris?: unknown, m: Mode = etat.current.mode) => {
    if (m !== etat.current.mode) choisirMode(m);
    etat.current.niveau = n;
    setNiveau(n); setRes(null); setHud({});
    moteur.current?.setPause(false);
    moteur.current?.lancer(n, m, n === 0 && etat.current.def?.grilleDuJour ? graineDuJour() : undefined);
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
  const debloque = (n: number) => n === 1 || (etoilesNiv[cleNiv(n - 1)] || 0) > 0;
  /** Le défi à jouer ensuite : le premier débloqué qui n'a pas encore ses 3 étoiles. */
  const prochainDefi = () => { if (!def) return 1; for (let n = 1; n <= def.niveaux; n++) { if (!debloque(n)) return Math.max(1, n - 1); if ((etoilesNiv[cleNiv(n)] || 0) < 3) return n; } return def.niveaux; };
  const totalEtoiles = def ? Array.from({ length: def.niveaux }, (_, i) => etoilesNiv[cleNiv(i + 1)] || 0).reduce((s, x) => s + x, 0) : 0;

  return (
    <div className="kk-ecran kw-jeu">
      <div ref={zone} className="kk-scene" />

      <div className="kk-barre">
        <div className="kk-groupe">
          <Link href="/jeux" className="kk-rond" aria-label="Retour aux jeux">←</Link>
          {(ecran === "jeu" || ecran === "pause") && <button className="kk-rond" onClick={basculerPause} aria-label="Pause">{ecran === "pause" ? "▶" : "❚❚"}</button>}
        </div>
        {(ecran === "jeu" || ecran === "pause") && (
          <div className="kk-score">
            <b>{hud.score ?? 0}</b>
            <span>{def && def.niveaux > 0 ? (niveau === 0 ? "Grille du jour" : `${def.objectif ? "Défi" : "Niveau"} ${niveau}`) : `Record ${Math.max(record, hud.score ?? 0)}`}{hud.objectif ? ` · ${hud.objectif}` : ""}</span>
          </div>
        )}
        <div className="kk-groupe">
          {(ecran === "jeu" || ecran === "pause") && hud.temps != null && <div className="kk-temps">{Math.ceil(hud.temps)}s</div>}
          <button className="kk-rond" onClick={basculerSon} aria-label={son ? "Couper le son" : "Activer le son"}>{son ? "🔊" : "🔇"}</button>
        </div>
      </div>
      {(ecran === "jeu") && hud.info && <div className="kw-info">{hud.info}</div>}

      {ecran === "chargement" && <div className="kk-centre"><div className="kk-chargement">Chargement…</div></div>}
      {ecran === "erreur" && <div className="kk-centre"><div className="kk-panneau"><h2>Oups</h2><p>Ce jeu n'a pas pu se charger.</p><Link href="/jeux" className="btn">Retour aux jeux</Link></div></div>}

      {ecran === "accueil" && def && (
        <div className="kk-centre kk-traversant">
          <div className="kk-panneau kk-menu">
            <div className="kk-titre kw-titre">{def.titre}</div>
            <p className="kk-accroche">{def.accroche}</p>
            {def.modes && (
              <div className="kw-modes">
                {(["trankil", "probleme"] as Mode[]).map((m) => (
                  <button key={m} className={`kw-mode ${m} ${mode === m ? "on" : ""}`} onClick={() => choisirMode(m)} aria-pressed={mode === m}>
                    <b>{m === "trankil" ? "🌴" : "🌋"} {NOMS_MODE[m]}</b>
                    <span>{m === "trankil" ? "Simple et apaisant" : "Exigeant et technique"}</span>
                  </button>
                ))}
              </div>
            )}
            <ul className="kw-regles">{(def.modes ? def.modes[mode] : def.regles).map((r, i) => <li key={i}>{r}</li>)}</ul>
            <div className="kk-boutons">
              {reprise && (
                <button className="btn" onClick={reprendrePartie}>
                  {reprise.etat != null ? "Reprendre ma partie" : def.niveaux > 0 ? `Reprendre le niveau ${reprise.niveau}` : "Reprendre"}
                </button>
              )}
              {def.niveaux > 0
                ? <button className={reprise ? "btn secondaire" : "btn"} onClick={() => setEcran("niveaux")}>Jouer · {totalEtoiles}/{def.niveaux * 3} ★</button>
                : <button className={reprise ? "btn secondaire" : "btn"} onClick={() => jouer(1)}>{reprise ? "Nouvelle partie" : "Jouer"}{record ? ` · record ${record}` : ""}</button>}
              {def.grilleDuJour && <button className="btn secondaire" onClick={() => jouer(0)}>🗓️ Grille du jour{donnees.jour?.date === jourReunion() ? ` · ${donnees.jour.score}` : ""}</button>}
            </div>
            {def.objectif && def.niveaux > 0 && (() => { const p = prochainDefi(); return <p className="kw-defi">🎯 Défi {p} : {def.objectif!(p)}</p>; })()}
            {def.progression && (
              <div className="kw-progression">
                <p className="kw-defi">🎯 {def.progression.defi()}</p>
                <div className="kk-boutons">
                  <button className="btn secondaire" onClick={() => setPanneau("boutique")}>🧺 Boutique · {def.progression.monnaie()}</button>
                  <button className="btn secondaire" onClick={() => setPanneau("carnet")}>📖 Carnet</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {panneau && def?.progression && (
        <div className="kk-centre" style={{ zIndex: 30 }}>
          <div className="kk-panneau" style={{ maxHeight: "78vh", overflowY: "auto", maxWidth: 480 }}>
            {panneau === "boutique" ? (<>
              <h2>Boutique</h2>
              <p><b>Réserve : {def.progression.monnaie()}</b></p>
              {def.progression.boutique().map((a) => (
                <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 10, textAlign: "left", padding: 10, margin: "8px 0", borderRadius: 14, background: "rgba(0,0,0,.08)" }}>
                  <span style={{ fontSize: 30 }}>{a.ic}</span>
                  <span style={{ flex: 1, fontSize: 14, lineHeight: 1.25 }}><b>{a.nom}</b> · niveau {a.niveau}/{a.max}<br />{a.txt}</span>
                  {a.prix == null ? <span>✔</span> : <button className="btn" style={{ padding: "8px 14px", fontSize: 14 }} disabled={!a.peut} onClick={() => { def.progression!.acheter(a.id); rafraichir((x) => x + 1); }}>{a.prix} 🪙</button>}
                </div>
              ))}
            </>) : (() => { const c = def.progression!.carnet(); const n = c.pages.filter(Boolean).length; return (<>
              <h2>{c.titre}</h2>
              <p><b>{n}/{c.total}</b> pages découvertes. Une nouvelle page à chaque partie !</p>
              {c.pages.map((t, i) => <div key={i} style={{ textAlign: "left", fontSize: 14, padding: "8px 10px", margin: "6px 0", borderRadius: 12, background: "rgba(0,0,0,.07)", opacity: t ? 1 : 0.45 }}>{t ? "🍃 " + t : "🔒 Page à découvrir"}</div>)}
            </>); })()}
            <div className="kk-boutons"><button className="btn" onClick={() => setPanneau(null)}>Fermer</button></div>
          </div>
        </div>
      )}

      {ecran === "niveaux" && def && (
        <div className="kk-centre">
          <div className="kk-panneau kw-niveaux">
            <h2>{def.titre}</h2>
            <div className="kw-grille">
              {Array.from({ length: def.niveaux }, (_, i) => i + 1).map((n) => (
                <button key={n} className={`kw-niv ${debloque(n) ? "" : "verrou"}`} disabled={!debloque(n)} onClick={() => jouer(n)} title={def.objectif && debloque(n) ? def.objectif(n) : undefined}>
                  <b>{debloque(n) ? n : "🔒"}</b>
                  <span>{[1, 2, 3].map((k) => <i key={k} className={(etoilesNiv[cleNiv(n)] || 0) >= k ? "on" : ""}>★</i>)}</span>
                </button>
              ))}
            </div>
            {def.objectif && (() => { const p = prochainDefi(); return <p className="kw-defi" style={{ margin: "10px 0" }}>🎯 Défi {p} : {def.objectif!(p)}</p>; })()}
            <button className="btn secondaire" onClick={() => setEcran("accueil")}>Retour</button>
          </div>
        </div>
      )}

      {ecran === "pause" && (
        <div className="kk-centre"><div className="kk-panneau"><h2>Pause</h2>
          <div className="kk-boutons">
            <button className="btn" onClick={basculerPause}>Reprendre</button>
            <button className="btn secondaire" onClick={() => jouer(niveau)}>Recommencer</button>
          </div></div></div>
      )}

      {ecran === "fin" && res && def && (
        <div className="kk-centre">
          <div className="kk-panneau kk-fin">
            {def.niveaux > 0 && (
              <div className="kw-etoiles-fin">{[1, 2, 3].map((k) => <i key={k} className={res.etoiles >= k && res.gagne ? "on" : ""} style={{ animationDelay: `${k * 0.2}s` }}>★</i>)}</div>
            )}
            <h2>{res.gagne ? (def.niveaux > 0 ? "Gagné !" : "Bien joué !") : "Presque ! On retente ?"}</h2>
            {res.nouveauRecord && <div className="kk-badge">Nouveau record !</div>}
            <div className="kk-gros-score">{res.score}</div>
            {res.lignes?.map((l, i) => <p key={i} style={{ margin: "4px 0", fontWeight: 700 }}>{l}</p>)}
            {tour && (
              <div className="kw-tour-gain">
                <b>+{tour.gain} letchis précieux</b> pour {tour.nouvelles} nouvelle{tour.nouvelles > 1 ? "s" : ""} étoile{tour.nouvelles > 1 ? "s" : ""}
                {tour.saison && <span className="kw-tour-commune">{tour.saison.titre} : {tour.saison.points} points{tour.saison.paliers.map((p) => ` · palier atteint, +${p.gain} letchis${p.titre ? ` et le titre « ${p.titre} »` : ""}`).join("")}</span>}
                {tour.communes.map((c) => <span key={c} className="kw-tour-commune">Nouvelle commune sur ton tour de l&apos;île : <b>{c}</b> !</span>)}
                <a href="/jeux/tour-ile">Mon tour de l&apos;île : {tour.debloquees}/{tour.total}{tour.prochaine ? ` · encore ${tour.prochaine.manque} ★ pour ${tour.prochaine.nom}` : ""} ›</a>
              </div>
            )}
            {res.suivant && <p className="kw-defi" style={{ margin: "8px auto", maxWidth: 440 }}>👉 Prochain : {res.suivant}</p>}
            {gains && gains.total > 0 && (
              <div style={{ margin: "10px auto 4px", maxWidth: 420, padding: "10px 14px", borderRadius: 16, background: "rgba(32,6,16,.82)", border: "1.5px solid rgba(255,140,180,.5)", color: "#fff", fontSize: 14, textAlign: "left" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontSize: 26, fontWeight: 800, color: "#ffd0e0" }}>
                  <img src="/visuels/letchi-precieux.webp" alt="" width={38} height={38} style={{ filter: "drop-shadow(0 0 8px rgba(255,90,140,.9))" }} />+{gains.total}
                </div>
                {gains.partie > 0 && <div>Partie : <b>+{gains.partie}</b></div>}
                {gains.premiere > 0 && <div>Première partie du jour : <b>+{gains.premiere}</b></div>}
                {gains.serie > 0 && <div>Série de jours : <b>+{gains.serie}</b></div>}
                {gains.missions.map((m, i) => <div key={i} style={{ color: "#9cf0a8" }}>Mission réussie : {m.texte} <b>+{m.gain}</b></div>)}
                {gains.bonusMissions > 0 && <div style={{ color: "#9cf0a8" }}>Les 3 missions du jour : <b>+{gains.bonusMissions}</b></div>}
                {solde != null && <div style={{ textAlign: "center", marginTop: 4, opacity: 0.9 }}>Tu as {solde} letchis · <Link href="/jeux/album" style={{ color: "#ffd0e0" }}>mon album péi</Link></div>}
                {gains.plein && <div style={{ textAlign: "center", marginTop: 4, opacity: 0.9 }}>Tu as bien joué aujourd'hui, la suite demain !</div>}
              </div>
            )}
            {res.savoir && <div style={{ margin: "10px auto 4px", maxWidth: 440, padding: "12px 16px", borderRadius: 16, background: "linear-gradient(#f6ecd2, #e8d6a8)", color: "#3a2410", textAlign: "left", fontSize: 14, whiteSpace: "pre-line" }}><b style={{ display: "block", marginBottom: 4 }}>{res.savoir.titre}</b>{res.savoir.texte}</div>}
            <div className="kk-boutons">
              {def.niveaux > 0 && res.gagne && niveau > 0 && niveau < def.niveaux && <button className="btn" onClick={() => jouer(niveau + 1)}>{def.objectif ? "Défi suivant" : "Niveau suivant"}</button>}
              <button className={def.niveaux > 0 && res.gagne && niveau > 0 ? "btn secondaire" : "btn"} onClick={() => jouer(niveau)}>{niveau === 0 && def.grilleDuJour ? "Rejouer la grille" : res.gagne && res.etoiles < 3 && niveau > 0 ? "Viser les 3 étoiles" : "Encore une !"}</button>
              {def.niveaux > 0 && <button className="btn secondaire" onClick={() => setEcran("niveaux")}>{def.objectif ? "Défis" : "Niveaux"}</button>}
            </div>
          </div>
        </div>
      )}
      {f && null}
    </div>
  );
}
