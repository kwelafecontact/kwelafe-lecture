"use client";
// Manette pour Studio (phase 3). Dans les menus : déplace le focus, A valide, B revient, Start va à l'accueil.
// Dans les jeux (/jeux/...) : traduit la manette en touches flèches, Espace/Entrée (A) et Échap (B), sans modifier les jeux.
import { useEffect } from "react";
import { lireReglages } from "@/lib/reglages";

const FOCALISABLES = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
type Dir = "haut" | "bas" | "gauche" | "droite";

function visibles(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(FOCALISABLES)).filter((e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden";
  });
}

function deplacer(dir: Dir) {
  const liste = visibles();
  if (!liste.length) return;
  const actif = document.activeElement as HTMLElement | null;
  if (!actif || !liste.includes(actif)) { liste[0].focus(); liste[0].scrollIntoView({ block: "nearest" }); return; }
  const a = actif.getBoundingClientRect();
  const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let meilleur: HTMLElement | null = null, score = Infinity;
  for (const e of liste) {
    if (e === actif) continue;
    const r = e.getBoundingClientRect();
    const dx = r.left + r.width / 2 - ax, dy = r.top + r.height / 2 - ay;
    const ok = dir === "haut" ? dy < -4 : dir === "bas" ? dy > 4 : dir === "gauche" ? dx < -4 : dx > 4;
    if (!ok) continue;
    const principal = dir === "haut" || dir === "bas" ? Math.abs(dy) : Math.abs(dx);
    const lateral = dir === "haut" || dir === "bas" ? Math.abs(dx) : Math.abs(dy);
    const s = principal + lateral * 2;
    if (s < score) { score = s; meilleur = e; }
  }
  if (meilleur) { meilleur.focus(); meilleur.scrollIntoView({ block: "nearest" }); }
}

const TOUCHES: Record<string, { key: string; code: string; keyCode: number }> = {
  ArrowUp: { key: "ArrowUp", code: "ArrowUp", keyCode: 38 }, ArrowDown: { key: "ArrowDown", code: "ArrowDown", keyCode: 40 },
  ArrowLeft: { key: "ArrowLeft", code: "ArrowLeft", keyCode: 37 }, ArrowRight: { key: "ArrowRight", code: "ArrowRight", keyCode: 39 },
  Space: { key: " ", code: "Space", keyCode: 32 }, Enter: { key: "Enter", code: "Enter", keyCode: 13 }, Escape: { key: "Escape", code: "Escape", keyCode: 27 },
};
function touche(type: "keydown" | "keyup", nom: string) {
  const t = TOUCHES[nom];
  const e = new KeyboardEvent(type, { key: t.key, code: t.code, bubbles: true, cancelable: true });
  Object.defineProperty(e, "keyCode", { get: () => t.keyCode });
  Object.defineProperty(e, "which", { get: () => t.keyCode });
  (document.activeElement || document.body).dispatchEvent(e);
}

export default function ManetteStudio() {
  useEffect(() => {
    let raf = 0, actif = false;
    const appuyes = new Set<string>();   // touches clavier simulées en cours (jeux)
    const dernier: Record<string, number> = {}; // répétition dans les menus
    const boutonsAvant: boolean[] = [];

    function boucle() {
      raf = requestAnimationFrame(boucle);
      if (!lireReglages().manette) return;
      const pad = (navigator.getGamepads?.() || []).find((g) => g && g.connected);
      if (!pad) return;
      document.documentElement.dataset.manette = "oui";
      const jeu = location.pathname.startsWith("/jeux/");
      const b = pad.buttons.map((x) => x.pressed);
      const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0, S = 0.5;
      const dirs: Record<string, boolean> = {
        ArrowUp: b[12] || ay < -S, ArrowDown: b[13] || ay > S, ArrowLeft: b[14] || ax < -S, ArrowRight: b[15] || ax > S,
      };
      const maintenant = performance.now();
      if (jeu) {
        const voulues: Record<string, boolean> = { ...dirs, Space: b[0], Enter: b[0], Escape: b[1] || b[9] };
        for (const [nom, vrai] of Object.entries(voulues)) {
          if (vrai && !appuyes.has(nom)) { appuyes.add(nom); touche("keydown", nom); }
          else if (!vrai && appuyes.has(nom)) { appuyes.delete(nom); touche("keyup", nom); }
        }
      } else {
        for (const [nom, vrai] of Object.entries(dirs)) {
          if (vrai && maintenant - (dernier[nom] || 0) > 260) {
            dernier[nom] = maintenant;
            deplacer(nom === "ArrowUp" ? "haut" : nom === "ArrowDown" ? "bas" : nom === "ArrowLeft" ? "gauche" : "droite");
          }
        }
        if (b[0] && !boutonsAvant[0]) (document.activeElement as HTMLElement | null)?.click();
        if (b[1] && !boutonsAvant[1]) history.back();
        if (b[9] && !boutonsAvant[9]) location.href = "/studio";
      }
      b.forEach((v, i) => { boutonsAvant[i] = v; });
    }
    const brancher = () => { if (!actif) { actif = true; raf = requestAnimationFrame(boucle); } };
    window.addEventListener("gamepadconnected", brancher);
    if ((navigator.getGamepads?.() || []).some(Boolean)) brancher();
    return () => { window.removeEventListener("gamepadconnected", brancher); cancelAnimationFrame(raf); };
  }, []);
  return null;
}
