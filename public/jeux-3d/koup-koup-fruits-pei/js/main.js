// Point d'entrée autonome. Pour intégrer dans l'application existante :
//   import { monter } from "./js/app.js";  const jeu = await monter(elementConteneur, { base: "/fruits-pei/" });
//   ... jeu.destroy() pour tout libérer (écouteurs, animations, audio).
import { monter } from "./app.js";

const params = new URLSearchParams(location.search);
const jeu = await monter(document.getElementById("kfp"), { base: "", seed: params.has("seed") ? +params.get("seed") : undefined,
  onScene: s => { if (params.has("debug")) window.__kfp = { ...(window.__kfp || {}), scene: s }; } });
window.KoupKoupFruitsPei = { jeu, version: "1.0.0" };
if (params.has("debug")) window.__kfp = { ...(window.__kfp || {}), jeu };
