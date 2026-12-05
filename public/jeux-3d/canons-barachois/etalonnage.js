/* KwFX Étalonnage (RC3) : couleur d'ambiance par l'heure et la météo, sans post-traitement GPU (deux calques CSS, coût négligeable).
   - calque « teinte » (mix-blend-mode: soft-light) : aube rosée, jour lumineux, heure dorée, nuit bleutée, orage gris-bleu
   - calque « danger » : liseré chaud qui respire quand les remparts sont bas (lisibilité conservée : le centre reste net)
   Aucun accès au rendu du jeu. maj(dt, { heure, nuit, pluie, orage, brume, remparts }) à chaque image. */
const mix = (a, b, k) => a + (b - a) * k;
const POINTS = [ // heure, [r,g,b,alpha]
  [0, [20, 36, 100, .42]], [4.5, [30, 50, 120, .36]], [6.0, [255, 150, 120, .30]], [7.5, [255, 205, 150, .20]], [10, [255, 244, 214, .10]],
  [14, [255, 240, 205, .12]], [16.5, [255, 205, 130, .22]], [18, [255, 130, 55, .34]], [19.3, [190, 80, 110, .34]], [21, [30, 44, 110, .40]], [24, [20, 36, 100, .42]]
];
function couleurHeure(h) { for (let i = 0; i < POINTS.length - 1; i++) { const [h0, c0] = POINTS[i], [h1, c1] = POINTS[i + 1]; if (h >= h0 && h <= h1) { const k = (h - h0) / (h1 - h0); return c0.map((v, j) => mix(v, c1[j], k)); } } return POINTS[0][1].slice(); }
export function creerEtalonnage(opt = {}) {
  const parent = opt.parent || document.body, z = opt.z || 3;
  const teinte = document.createElement('div'), danger = document.createElement('div');
  teinte.style.cssText = `position:fixed;inset:0;z-index:${z};pointer-events:none;mix-blend-mode:soft-light;opacity:1;transition:none`;
  danger.style.cssText = `position:fixed;inset:0;z-index:${z};pointer-events:none;opacity:0;background:radial-gradient(ellipse at 50% 55%,rgba(0,0,0,0) 62%,rgba(255,70,30,.55) 100%)`;
  teinte.setAttribute('aria-hidden', 'true'); danger.setAttribute('aria-hidden', 'true'); parent.appendChild(teinte); parent.appendChild(danger);
  let t = 0, dernier = '';
  function maj(dt, p) {
    t += dt; let [r, g, b, a] = couleurHeure(((p.heure % 24) + 24) % 24);
    const orage = Math.max(p.orage || 0, (p.pluie || 0) * 0.6), brume = p.brume || 0;
    r = mix(r, 120, orage * 0.6); g = mix(g, 135, orage * 0.6); b = mix(b, 160, orage * 0.6); a = mix(a, 0.34, orage * 0.5);
    r = mix(r, 215, brume * 0.4); g = mix(g, 225, brume * 0.4); b = mix(b, 230, brume * 0.4);
    const css = `rgba(${r | 0},${g | 0},${b | 0},${a.toFixed(3)})`; if (css !== dernier) { dernier = css; teinte.style.background = css; }
    const bas = clamp01(1 - (p.remparts == null ? 100 : p.remparts) / 35); danger.style.opacity = bas > 0 ? (bas * (0.35 + 0.25 * Math.sin(t * 3.2))).toFixed(3) : '0';
  }
  const clamp01 = v => Math.max(0, Math.min(1, v));
  return { maj, couleur: () => dernier, dispose() { teinte.remove(); danger.remove(); } };
}
