"use client";
// Score familial de Kwélafé Studio : gardé sur l'appareil, partagé par la famille qui joue sur le même écran.
// Rien n'est envoyé nulle part : pas de classement public, pas de contact avec d'autres joueurs.
const CLE = "kw-studio-famille";
export type ScoreFamille = { manches: number; bonnes: number; questions: number; maj: number };
export const lireFamille = (): ScoreFamille => { try { return { manches: 0, bonnes: 0, questions: 0, maj: 0, ...JSON.parse(localStorage.getItem(CLE) || "{}") }; } catch { return { manches: 0, bonnes: 0, questions: 0, maj: 0 }; } };
export function noterManche(bonnes: number, questions: number) {
  const f = lireFamille();
  const n = { manches: f.manches + 1, bonnes: f.bonnes + bonnes, questions: f.questions + questions, maj: Date.now() };
  try { localStorage.setItem(CLE, JSON.stringify(n)); } catch { /* stockage refusé */ }
  return n;
}
