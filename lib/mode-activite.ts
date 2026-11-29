"use client";
// « Mode activité » : quand l'enfant ouvre une carte, un coloriage, un puzzle ou une leçon,
// le grand bandeau de la page (.ce-entete) se replie et l'activité se cale sur la hauteur de l'écran,
// pour ne plus avoir à faire défiler la page. Voir body.kw-activite dans globals.css.
import { useEffect } from "react";

export function useModeActivite(actif: boolean) {
  useEffect(() => {
    if (!actif) return;
    document.body.classList.add("kw-activite");
    window.scrollTo({ top: 0 });
    return () => document.body.classList.remove("kw-activite");
  }, [actif]);
}
