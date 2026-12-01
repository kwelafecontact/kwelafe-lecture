"use client";
// Réglages propres à Kwélafé Studio (phase 3) : accessibilité, performance des jeux, manette,
// installation sur l'écran d'accueil et jeux sans connexion. Même présentation que la page Réglages.
import { useEffect, useState } from "react";
import { ecrireReglages, lireReglages, DEFAUT, type Reglages } from "@/lib/reglages";
import { capacites, ecrireProfilPerf, lireProfilPerf, profilConseille, type Capacites, type ProfilPerf } from "@/lib/studio-appareil";

type EvtInstall = Event & { prompt: () => Promise<void> };
const NOMS: Record<ProfilPerf, string> = { auto: "Auto", eco: "Éco", equilibre: "Équilibré", premium: "Premium" };

export default function ReglagesStudioPlus({ urls }: { urls: string[] }) {
  const [r, setR] = useState<Reglages>(DEFAUT);
  const [profil, setProfil] = useState<ProfilPerf>("auto");
  const [cap, setCap] = useState<Capacites | null>(null);
  const [installe, setInstalle] = useState(false);
  const [ios, setIos] = useState(false);
  const [evt, setEvt] = useState<EvtInstall | null>(null);
  const [hl, setHl] = useState<"rien" | "en-cours" | "pret">("rien");
  const [avance, setAvance] = useState(0);
  const [manetteVue, setManetteVue] = useState(false);

  useEffect(() => {
    setR(lireReglages()); setProfil(lireProfilPerf()); setCap(capacites());
    const ua = navigator.userAgent;
    setIos(/iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
    setInstalle(window.matchMedia("(display-mode: standalone)").matches);
    setManetteVue((navigator.getGamepads?.() || []).some(Boolean));
    try { if (localStorage.getItem("kw-studio-hors-ligne") === "1") setHl("pret"); } catch {}
    const pret = (e: Event) => { e.preventDefault(); setEvt(e as EvtInstall); };
    const gp = () => setManetteVue(true);
    const msg = (e: MessageEvent) => {
      if (e.data?.kw !== "progression-hors-ligne") return;
      setAvance(Math.round((e.data.fait / e.data.total) * 100));
      if (e.data.fait >= e.data.total) { setHl("pret"); try { localStorage.setItem("kw-studio-hors-ligne", "1"); } catch {} }
    };
    window.addEventListener("beforeinstallprompt", pret);
    window.addEventListener("gamepadconnected", gp);
    navigator.serviceWorker?.addEventListener("message", msg);
    return () => { window.removeEventListener("beforeinstallprompt", pret); window.removeEventListener("gamepadconnected", gp); navigator.serviceWorker?.removeEventListener("message", msg); };
  }, []);

  const maj = (p: Partial<Reglages>) => { const n = { ...r, ...p }; setR(n); ecrireReglages(n); };
  const Bascule = ({ cle, titre, aide }: { cle: keyof Reglages; titre: string; aide: string }) => (
    <label className="rg-ligne"><div><b>{titre}</b><small>{aide}</small></div>
      <input type="checkbox" className="rg-bascule" checked={!!r[cle]} onChange={(e) => maj({ [cle]: e.target.checked } as Partial<Reglages>)} /></label>
  );
  const conseil = cap ? profilConseille(cap) : null;

  async function preparer() {
    const reg = await navigator.serviceWorker?.ready.catch(() => null);
    if (!reg?.active) { setHl("rien"); return; }
    setHl("en-cours"); setAvance(0);
    reg.active.postMessage({ kw: "prechauffer", urls });
  }

  return (
    <>
      <section className="rg-bloc"><h2>Accessibilité</h2>
        <Bascule cle="contraste" titre="Contraste renforcé" aide="Textes plus foncés ou plus clairs, bordures plus marquées." />
        <Bascule cle="daltonien" titre="Mode daltonien" aide="Couleurs distinguables par tous, et un signe (coche, croix) en plus de la couleur pour les bonnes et mauvaises réponses." />
        <Bascule cle="uneMain" titre="Mode une main" aide="Les boutons principaux passent en bas de l'écran, à portée du pouce." />
        <Bascule cle="particulesReduites" titre="Moins de particules" aide="Réduit les confettis et les effets de fête de Studio." />
        <p className="texte-doux">Les boutons de Studio font au moins 44 px, et tout se parcourt aussi au clavier ou à la manette. La taille du texte, le mode dys et les animations sont dans la section Affichage.</p>
      </section>

      <section className="rg-bloc"><h2>Performance des jeux 3D</h2>
        <div className="rg-ligne"><div><b>Profil</b><small>S'applique aux jeux 3D, à la prochaine ouverture d'un jeu.</small></div>
          <div className="rg-choix">{(Object.keys(NOMS) as ProfilPerf[]).map((p) => <button key={p} type="button" className={profil === p ? "actif" : ""} onClick={() => { setProfil(p); ecrireProfilPerf(p); }}>{NOMS[p]}</button>)}</div></div>
        {cap && conseil && <p className="texte-doux">{conseil.raison}{profil === "auto" ? "" : ` Profil choisi : ${NOMS[profil]}.`}</p>}
        {cap && <p className="texte-doux">Affichage 3D : {cap.webgl2 ? "WebGL 2 disponible" : cap.webgl ? "WebGL 1 seulement" : "non disponible"}. Aucune carte graphique récente n'est nécessaire.</p>}
      </section>

      <section className="rg-bloc"><h2>Manette</h2>
        <Bascule cle="manette" titre="Utiliser une manette" aide="Croix ou joystick pour se déplacer, A pour valider, B pour revenir, Start pour l'accueil. Dans les jeux, la manette envoie les touches flèches, Espace et Échap." />
        <p className="texte-doux">{manetteVue ? "Une manette est détectée." : "Aucune manette détectée : branche-la ou appuie sur un de ses boutons."}</p>
      </section>

      <section className="rg-bloc"><h2>Installer et jouer sans connexion</h2>
        {installe ? <p className="texte-doux">Studio est installé sur cet appareil.</p>
          : evt ? <button type="button" className="btn" onClick={() => evt.prompt()}>Installer Studio</button>
          : ios ? <ol className="etapes"><li>Ouvre cette page dans <b>Safari</b>.</li><li>Touche <b>Partager</b>, puis <b>Sur l'écran d'accueil</b>.</li><li>Touche <b>Ajouter</b>.</li></ol>
          : <p className="texte-doux">Dans ton navigateur, ouvre le menu puis choisis « Installer l'application » ou « Ajouter à l'écran d'accueil ».</p>}
        <div className="rg-ligne"><div><b>{hl === "pret" ? "Accueil, profil et jeux 2D gardés sur l'appareil" : "Garder Studio sans connexion"}</b>
          <small>{hl === "en-cours" ? `Préparation… ${avance} %` : "Garde l'accueil, ton profil, le carnet et les jeux 2D. Les jeux 3D demandent une connexion."}</small></div>
          <button type="button" className="btn" onClick={preparer} disabled={hl === "en-cours"}>{hl === "pret" ? "Mettre à jour" : "Préparer"}</button></div>
      </section>
    </>
  );
}
