"use client";
// Savoir quels enregistrements existent, sans le redemander à chaque bouton.
// La liste est courte (des clés), on la charge une fois par visite.
let promesse: Promise<Set<string>> | null = null;

export function voixDisponibles(): Promise<Set<string>> {
  if (promesse) return promesse;
  promesse = fetch("/api/voix/liste")
    .then((r) => (r.ok ? r.json() : { cles: [] }))
    .then((d: { cles: { cle: string }[] }) => new Set(d.cles.map((c) => c.cle)))
    .catch(() => new Set<string>());
  return promesse;
}

export const urlVoix = (cle: string) => `/api/voix/${cle}`;
