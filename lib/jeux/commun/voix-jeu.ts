// Lecture à voix haute des questions des jeux (iakwfx). Une voix enregistrée au studio passe devant la voix de l'appareil.
import { urlVoix, voixDisponibles } from "../../voix-client";

const PREFEREES = ["Amélie", "Audrey", "Aurélie", "Marie", "Google français", "Denise", "Julie", "Hortense", "Thomas"];
let audio: HTMLAudioElement | null = null;
let jeton = 0;
let pret = false, essais = 0;

/** iPhone / iPad : la synthèse vocale reste muette tant qu'un toucher n'a pas "réveillé" la voix. On le fait au premier toucher du jeu. */
export function preparerVoix() {
  if (typeof window === "undefined" || pret) return; pret = true;
  const s = "speechSynthesis" in window ? window.speechSynthesis : null;
  try { s?.getVoices(); s?.addEventListener?.("voiceschanged", () => { s.getVoices(); }); } catch { /* rien */ }
  const debloquer = () => {
    if (++essais > 6) return;
    try { if (s) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; u.lang = "fr-FR"; s.speak(u); s.resume?.(); } } catch { /* rien */ }
    try { const a = new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA="); a.volume = 0; void a.play().catch(() => {}); } catch { /* rien */ }
  };
  for (const ev of ["touchend", "click", "keydown"]) window.addEventListener(ev, debloquer, true);
}

function choisir(liste: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const v = liste.filter((x) => x.lang.toLowerCase().startsWith("fr"));
  if (!v.length) return null;
  for (const nom of PREFEREES) { const t = v.find((x) => x.name.includes(nom)); if (t) return t; }
  return v.find((x) => /premium|enhanced|natural/i.test(x.name)) || v.find((x) => x.lang === "fr-FR") || v[0];
}

export function arreterVoix() {
  jeton++;
  try { audio?.pause(); audio = null; } catch { /* rien */ }
  try { if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel(); } catch { /* rien */ }
}

/** Lit un texte. `cle` : enregistrement du studio s'il existe, sinon voix française de l'appareil. */
export async function lireVoix(texte: string, cle?: string, vitesse = 0.95) {
  if (typeof window === "undefined") return;
  arreterVoix(); const mien = jeton;
  try {
    if (cle && (await voixDisponibles()).has(cle)) {
      if (mien !== jeton) return;
      const a = new Audio(urlVoix(cle)); audio = a; await a.play(); return;
    }
  } catch { /* on retombe sur la voix de l'appareil */ }
  if (mien !== jeton || !("speechSynthesis" in window)) return;
  const s = window.speechSynthesis; await new Promise((r) => setTimeout(r, 60)); if (mien !== jeton) return;
  const u = new SpeechSynthesisUtterance(texte.replace(/[\u{1F300}-\u{1FAFF}☀-➿️]/gu, ""));
  u.lang = "fr-FR"; u.rate = vitesse; u.pitch = 1.02; const v = choisir(s.getVoices()); if (v) u.voice = v; u.volume = 1;
  s.resume?.(); s.speak(u);
}

// Dès que le jeu est chargé, le premier toucher (même sur « Jouer ») réveille la voix.
if (typeof window !== "undefined") preparerVoix();
