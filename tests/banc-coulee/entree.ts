// Banc de test autonome d'un jeu 2D du moteur Moteur2D (sans session ni base) : monte le jeu seul dans une page.
import { Moteur2D, precharger } from "@/lib/jeux/commun/moteur2d";
import coulee from "@/lib/jeux/jeux/coulee-de-lave";
import moustik from "@/lib/jeux/jeux/tap-tap-moustik";
import potager from "@/lib/jeux/jeux/potager-pei";
const JEUX: Record<string, any> = { "coulee-de-lave": coulee, "tap-tap-moustik": moustik, "potager-pei": potager };
(async () => {
  const id = new URLSearchParams(location.search).get("jeu") || "coulee-de-lave";
  const d = JEUX[id];
  await precharger(d.visuels, d.images || {});
  const zone = document.getElementById("zone")!;
  // Barre du haut comme dans CadreJeu (classe « kk-barre ») : le Maître y reconnaît le but visible.
  const barre = document.createElement("div"); barre.className = "kk-barre"; barre.style.cssText = "position:fixed;top:4px;left:0;right:0;text-align:center;color:#fff;font:600 14px sans-serif;pointer-events:none;z-index:5"; document.body.appendChild(barre);
  const m = new Moteur2D(zone, d, { hud: (h: any) => { barre.textContent = `Score ${h.score ?? 0} · ${h.info || h.objectif || ""}`; }, fin: (r: any) => { (window as any).__fin = r; (window as any).__fins = ((window as any).__fins || 0) + 1; } });
  (window as any).moteur = m; (window as any).def = d; (window as any).PRET = true;
})();
