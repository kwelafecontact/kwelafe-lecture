"use client";
// Bouton « ← Retour » présent sur toutes les pages (sauf l'accueil, l'écran d'entrée et le lecteur).
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// /studio : depuis la refonte de décembre 2026, l'accueil Studio est une app à part, sans retour vers Kwélafé.
const SANS = [/^\/$/, /^\/portails/, /^\/nouveau(?:\/|$)/, /^\/lire\//, /^\/auth/, /^\/bienvenue/, /^\/studio$/];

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
  const enJeu = /^\/(?:studio\/)?(?:jeux\/3d|jeu)\//.test(chemin) || /^\/studio\/jeu\//.test(chemin);
  const [propre, setPropre] = useState(false);
  // Jeux en plein écran : si le jeu a déjà son propre bouton de retour, on n'en ajoute pas un second par-dessus.
  useEffect(() => {
    if (!enJeu) { setPropre(false); return; }
    const re = /^[\s‹←<«]*(jeux|retour|menu|quitter|accueil)\s*$/i;
    const t = setInterval(() => {
      try {
        const d = (document.querySelector("iframe") as HTMLIFrameElement | null)?.contentDocument;
        if (!d) return;
        const a = Array.from(d.querySelectorAll("button,a,[role=button]")).some((e) => {
          const r = (e as HTMLElement).getBoundingClientRect();
          return r.width > 0 && r.left < 160 && r.top < 120 && re.test((e.textContent || "").trim() || (e.getAttribute("aria-label") || ""));
        });
        setPropre(a);
      } catch { /* cadre pas prêt */ }
    }, 1500);
    return () => clearInterval(t);
  }, [enJeu, chemin]);
  if (enJeu) {
    if (!pret || propre) return null;
    const versListe = chemin.startsWith("/studio") ? "/studio" : "/jeux";
    return <button className="retour-jeu" onClick={() => router.push(versListe)} aria-label="Retour à la liste des jeux">‹ Jeux</button>;
  }
  if (!pret || SANS.some((r) => r.test(chemin)) || doublon) return null;
  // Studio : depuis l'accueil, Retour mène à l'écran de bienvenue (se connecter, se déconnecter) ; sans historique, retour à l'accueil Studio.
  const retour = () => {
    if (chemin === "/studio") return router.push("/bienvenue?portail=1");
    if (window.history.length > 1) router.back();
    else router.push(chemin.startsWith("/studio") ? "/studio" : "/");
  };
  return <button className="retour-global" onClick={retour} aria-label="Revenir à la page précédente">← Retour</button>;
}
