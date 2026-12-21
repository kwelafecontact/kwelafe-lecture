"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Quand une page Studio est affichée dans le cadre de l'app Kwélafé : on masque ses doubles retours et bandeaux. */
export default function EnCadre() {
  const chemin = usePathname();
  useEffect(() => {
    const h = document.documentElement;
    const dedans = window.self !== window.top;
    h.classList.toggle("en-cadre", dedans);
    h.classList.toggle("en-cadre-accueil", dedans && chemin === "/studio");
  }, [chemin]);
  return null;
}
