"use client";
// Bouton « ← Retour » présent sur toutes les pages (sauf l'accueil, l'écran d'entrée et le lecteur).
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const SANS = [/^\/$/, /^\/portails/, /^\/nouveau(?:\/|$)/, /^\/lire\//, /^\/auth/, /^\/bienvenue/];

export default function RetourGlobal() {
  const chemin = usePathname();
  const router = useRouter();
  const [pret, setPret] = useState(false);
  const [doublon, setDoublon] = useState(false);
  useEffect(() => setPret(true), []);
  useEffect(() => {
    const t = setTimeout(() => setDoublon(!!document.querySelector(".retour, .retour-themes, .app-lecon, .barre-retour-classe")), 50);
    return () => clearTimeout(t);
  }, [chemin]);
  if (!pret || SANS.some((r) => r.test(chemin)) || doublon) return null;
  // Studio : depuis l'accueil, Retour mène à l'écran de bienvenue (se connecter, se déconnecter) ; sans historique, retour à l'accueil Studio.
  const retour = () => {
    if (chemin === "/studio") return router.push("/bienvenue?portail=1");
    if (window.history.length > 1) router.back();
    else router.push(chemin.startsWith("/studio") ? "/studio" : "/");
  };
  return <button className="retour-global" onClick={retour} aria-label="Revenir à la page précédente">← Retour</button>;
}
