"use client";
// App installée sur l'écran d'accueil et pas encore connectée : on ouvre l'écran de bienvenue (connexion, code éditeur)
// une fois par ouverture de l'app. « Voir les jeux » reste possible ensuite.
import { useEffect } from "react";

export default function BienvenueInstallee() {
  useEffect(() => {
    try {
      const installee = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone;
      if (installee && !sessionStorage.getItem("kw-studio-bienvenue")) {
        sessionStorage.setItem("kw-studio-bienvenue", "1");
        window.location.replace("/bienvenue");
      }
    } catch {}
  }, []);
  return null;
}
