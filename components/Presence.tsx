"use client";
import { useEffect } from "react";
import { appInstallee, idAppareil, plateformeAppareil } from "@/lib/appareil";

/** Compte un passage par appareil et par jour, et retient les appareils où l'app est installée.
 *  Sur iPhone et iPad, Safari ne prévient pas d'une installation : on la voit au premier
 *  lancement depuis l'écran d'accueil. */
export default function Presence() {
  useEffect(() => {
    const envoyer = (mode: "app" | "navigateur") => {
      const id = idAppareil();
      if (!id) return;
      const corps = JSON.stringify({ id, plateforme: plateformeAppareil(), mode });
      try {
        if (navigator.sendBeacon) navigator.sendBeacon("/api/presence", new Blob([corps], { type: "application/json" }));
        else fetch("/api/presence", { method: "POST", headers: { "Content-Type": "application/json" }, body: corps }).catch(() => {});
      } catch {}
    };

    const mode = appInstallee() ? "app" : "navigateur";
    try {
      const marque = new Date().toISOString().slice(0, 10) + ":" + mode;
      if (localStorage.getItem("kw-passage") !== marque) { localStorage.setItem("kw-passage", marque); envoyer(mode); }
    } catch { envoyer(mode); }

    const installe = () => { try { localStorage.removeItem("kw-passage"); } catch {} envoyer("app"); };
    window.addEventListener("appinstalled", installe);
    return () => window.removeEventListener("appinstalled", installe);
  }, []);
  return null;
}
