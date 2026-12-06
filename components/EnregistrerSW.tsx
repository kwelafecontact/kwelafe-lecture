"use client";
import { useEffect } from "react";

export default function EnregistrerSW() {
  useEffect(() => {
    // En développement, les noms des fichiers Next restent stables : un ancien
    // service worker renverrait du CSS et du JavaScript périmés après chaque édition.
    if (process.env.NODE_ENV !== "production") {
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.getRegistrations()
          .then((inscriptions) => Promise.all(inscriptions.map((inscription) => inscription.unregister())))
          .catch(() => {});
      }
      return;
    }
    // updateViaCache "none" : le navigateur vérifie toujours la dernière version de sw.js
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
  }, []);
  return null;
}
