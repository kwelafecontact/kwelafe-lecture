import { Moteur2D, precharger } from "../../lib/jeux/commun/moteur2d";
import def from "../../lib/jeux/jeux/rekolt-la";
(async () => {
  const q = new URLSearchParams(location.search);
  const zone = document.getElementById("zone")!;
  await precharger(def.visuels, def.images);
  const m = new Moteur2D(zone, def, { hud: (h) => { (window as any).__hud = h; const e = document.getElementById("hud"); if (e) e.textContent = (h.score ?? 0) + " · " + (h.objectif ?? "") + " · " + (h.info ?? ""); }, fin: (r) => { (window as any).__fin = r; } });
  (window as any).__m = m; (window as any).__def = def;
  m.lancer(Number(q.get("niveau") || 1), (q.get("mode") as any) || "trankil");
  (window as any).__pret = true;
})();
