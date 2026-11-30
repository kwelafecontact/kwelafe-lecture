"use client";
import { useEffect, useRef, useState } from "react";
import { urlVoix, voixDisponibles } from "@/lib/voix-client";

// Lecture à voix haute. La voix intégrée à l'appareil (Google, Apple) sonne trop robotique :
// le bouton est désactivé partout en attendant les voix ElevenLabs. Passer VOIX_ACTIVE à true
// (ou brancher les fichiers audio) pour le réafficher sans rien réécrire.
const VOIX_ACTIVE = false;
const PREFEREES = ["Amélie", "Audrey", "Aurélie", "Marie", "Google français", "Denise", "Julie", "Hortense", "Thomas"];

function choisirVoix(liste: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const v = liste.filter((x) => x.lang.toLowerCase().startsWith("fr"));
  if (!v.length) return null;
  for (const nom of PREFEREES) {
    const t = v.find((x) => x.name.includes(nom));
    if (t) return t;
  }
  return v.find((x) => /premium|enhanced|natural/i.test(x.name)) || v.find((x) => x.lang === "fr-FR") || v[0];
}

export default function BoutonEcouter({ texte, cle }: { texte: string; cle?: string }) {
  // Une vraie voix enregistrée passe toujours devant la voix de l'appareil.
  if (cle) return <BoutonEcouterVoixReelle cle={cle} />;
  if (!VOIX_ACTIVE) return null;
  return <BoutonEcouterNavigateur texte={texte} />;
}

/** Joue l'enregistrement fait au studio. Si la ligne n'a pas encore de voix, rien ne s'affiche. */
function BoutonEcouterVoixReelle({ cle }: { cle: string }) {
  const [existe, setExiste] = useState(false);
  const [joue, setJoue] = useState(false);
  const son = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let vivant = true;
    voixDisponibles().then((s) => { if (vivant) setExiste(s.has(cle)); });
    return () => { vivant = false; son.current?.pause(); };
  }, [cle]);

  if (!existe) return null;

  function basculer() {
    if (joue) { son.current?.pause(); setJoue(false); return; }
    const a = son.current || new Audio(urlVoix(cle));
    son.current = a;
    a.currentTime = 0;
    a.onended = () => setJoue(false);
    a.onerror = () => setJoue(false);
    a.play().then(() => setJoue(true)).catch(() => setJoue(false));
  }

  return (
    <button type="button" className="bouton-ecouter" onClick={basculer} aria-pressed={joue}
      aria-label={joue ? "Arrêter l'écoute" : "Écouter"}>
      {joue ? "Arrêter" : "Écouter"}
    </button>
  );
}

function BoutonEcouterNavigateur({ texte }: { texte: string }) {
  const [ok, setOk] = useState(false);
  const [lit, setLit] = useState(false);
  // Safari renvoie souvent une liste vide au premier appel : les voix arrivent ensuite,
  // annoncées par l'événement « voiceschanged ». On garde la dernière liste connue.
  const voix = useRef<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const s = window.speechSynthesis;
    setOk(true);
    const relire = () => { voix.current = s.getVoices(); };
    relire();
    s.addEventListener?.("voiceschanged", relire);
    return () => { s.removeEventListener?.("voiceschanged", relire); s.cancel(); };
  }, []);

  // On arrête la lecture quand la page change
  useEffect(() => {
    if (ok) { window.speechSynthesis.cancel(); setLit(false); }
  }, [texte, ok]);

  if (!ok) return null;

  function basculer() {
    const s = window.speechSynthesis;
    if (lit) { s.cancel(); setLit(false); return; }
    if (!voix.current.length) voix.current = s.getVoices();
    const u = new SpeechSynthesisUtterance(texte.replace(/…/g, "... "));
    const choisie = choisirVoix(voix.current);
    if (choisie) u.voice = choisie;
    u.lang = choisie?.lang || "fr-FR";
    u.rate = 0.88;
    u.pitch = 1.05;
    u.onend = () => setLit(false);
    u.onerror = () => setLit(false);
    s.cancel();
    s.speak(u);
    setLit(true);
  }

  return (
    <button type="button" className="bouton-ecouter" onClick={basculer} aria-pressed={lit}>
      {lit ? "⏸ Arrêter" : "▶ Écouter"}
    </button>
  );
}
