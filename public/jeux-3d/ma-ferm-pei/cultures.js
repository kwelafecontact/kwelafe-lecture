// Ma fèrm péi : les 12 cultures sont celles du Directeur d'effets (Potager péi, plantes vivantes, épices), modelées dans Blender puis photographiées
// sous l'angle de la caméra du jeu, à trois âges (outils/plantes-jeux/ : ma-ferm.cjs, photographier-ma-ferm.cjs, ranger-ma-ferm.cjs).
// Chaque pied est une photo debout face à la caméra, à sa vraie place dans la parcelle : une seule image et un seul dessin pour tout le champ.
// Les arbres du décor passent par la même classe, avec leur planche (arbres-donnees.js).
// ?photos=0 rend les anciennes plantes dessinées par le code, qui servent aussi si l'image ne se charge pas.
import * as THREE from 'three';
import { PLANCHE, POINTS, CASE, RECOLTES, PHOTOS } from './cultures-donnees.js';
export const actif = new URLSearchParams(location.search).get('photos') !== '0';
const adresse = nom => new URL('./img/' + nom + '.webp', import.meta.url).href;

const grille = (n, pas) => { const l = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) l.push([(j - (n - 1) / 2) * pas, (i - (n - 1) / 2) * pas]); return l; };
const QUATRE = [[-0.46, -0.44], [0.46, -0.4], [-0.42, 0.46], [0.48, 0.42]];
const CINQ = [[-0.55, -0.55], [0.55, -0.5], [0, 0.02], [-0.55, 0.55], [0.52, 0.56]];
// pieds : places dans la parcelle ; fruits : où montrer la récolte sur un pied mûr [vers la droite, vers le haut, grosseur, tour], pour savoir quoi cueillir
const CHAMP = {
  mais: { pieds: grille(3, 0.62), fruits: [[0.05, 0.62, 0.30, -0.25], [-0.06, 0.42, 0.28, 0.3]] },
  tomate: { pieds: QUATRE, fruits: [[-0.17, 0.26, 0.19, 0.2], [0.13, 0.42, 0.18, -0.3], [-0.05, 0.62, 0.17, 0.1], [0.16, 0.14, 0.19, 0]] },
  chouchou: { pieds: [[0, 0]], fruits: [[-0.62, 0.30, 0.22, 0], [-0.22, 0.16, 0.24, 0.2], [0.14, 0.04, 0.23, -0.2], [0.44, 0.22, 0.22, 0.1], [0.72, 0.46, 0.21, 0], [-0.30, 0.52, 0.20, 0.1]] },
  patate: { pieds: [[-0.35, -0.35], [0.4, -0.3], [-0.35, 0.4], [0.35, 0.42]], fruits: [[0.02, 0.02, 0.34, 0.2], [0.22, -0.08, 0.27, -0.5]] },
  bringelle: { pieds: QUATRE, fruits: [[-0.22, 0.26, 0.30, 0.1], [0.18, 0.20, 0.32, -0.1], [0.02, 0.42, 0.27, 0]] },
  canne: { pieds: [...QUATRE, [-0.05, -0.02], [0.02, -0.72], [-0.72, 0.03]] },
  ananas: { pieds: QUATRE, fruits: [[0, 0.30, 0.44, 0]] },
  geranium: { pieds: CINQ },
  vanille: { pieds: [[-0.5, -0.5], [0.5, -0.45], [-0.45, 0.5], [0.5, 0.5]] },
  letchi: { pieds: [[0, 0]], fruits: [[-0.72, 1.06, 0.15, 0], [-0.60, 0.98, 0.16, 0], [-0.69, 0.92, 0.15, 0], [0.62, 1.12, 0.15, 0], [0.73, 1.04, 0.16, 0], [0.60, 1.00, 0.15, 0], [-0.10, 1.36, 0.15, 0], [0.02, 1.28, 0.16, 0], [-0.13, 1.22, 0.15, 0], [-0.32, 0.70, 0.16, 0], [-0.22, 0.61, 0.15, 0], [0.30, 0.72, 0.16, 0], [0.21, 0.62, 0.15, 0], [0.36, 0.60, 0.15, 0]] },
  cafe: { pieds: QUATRE },
  mangue: { pieds: [[0, 0]], fruits: [[-0.78, 0.92, 0.24, 0.1], [-0.40, 0.72, 0.25, -0.1], [0.06, 0.80, 0.25, 0.1], [0.48, 0.70, 0.24, 0], [0.80, 0.94, 0.23, 0.1], [-0.20, 1.18, 0.22, 0], [0.34, 1.22, 0.22, 0]] },
};

let feuille = null;
/** La planche des récoltes, pour les boutons, le sac et les bulles. */
export function recolte(id, px) {
  const i = feuille ? RECOLTES.indexOf(id) : -1; if (i < 0) return null;
  const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(feuille, i * CASE, 0, CASE, CASE, 0, 0, px, px); return c;
}
const image = nom => new Promise((ok, non) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => non(new Error('image absente : ' + nom)); im.src = adresse(nom); });

export class Champ {
  /** planche : { nom, taille [largeur, hauteur], max } ; sans elle, les cultures et la planche des récoltes. */
  constructor(scene, planche = null) { this.scene = scene; this.lits = new Map(); this.pret = false; this.planche = planche; }
  async charger() {
    if (!actif) throw new Error('photos coupées');
    const Q = this.planche, [im, rec] = await Promise.all([image(Q ? Q.nom : 'cultures'), Q ? null : image('recoltes')]); if (rec) feuille = rec;
    // couleurs multipliées par leur opacité avant réduction : pas de liseré sombre autour des feuilles
    const t = this.tex = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
    const n = this.max = Q ? Q.max : 320, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.cadre = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('kwCadre', this.cadre);
    const adapter = (m, sol) => { m.onBeforeCompile = s => {
      s.vertexShader = 'attribute vec4 kwCadre;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = kwCadre.xy + uv * kwCadre.zw;');
      if (sol) s.vertexShader = s.vertexShader.replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalMatrix * vec3( 0., 1., 0. );');      // éclairée comme le sol : elle suit le jour, la nuit et l'orage
      s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 kwP = texture2D( map, vMapUv ); diffuseColor.rgb *= min( vec3( 1. ), kwP.rgb / pow( max( kwP.a, .05 ), 2.2 ) ); diffuseColor.a *= kwP.a;');
    }; m.customProgramCacheKey = () => 'kw-champ' + (sol ? 1 : 0); return m; };
    const mat = adapter(new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.42, alphaToCoverage: true }), true); mat.shadowSide = THREE.DoubleSide;
    const M = this.maille = new THREE.InstancedMesh(g, mat, n); M.name = Q ? Q.nom : 'cultures'; M.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.cadre.setUsage(THREE.DynamicDrawUsage); M.frustumCulled = false; M.castShadow = true; M.receiveShadow = false; M.count = 0;
    M.customDepthMaterial = adapter(new THREE.MeshDepthMaterial({ map: t, alphaTest: 0.42, side: THREE.DoubleSide }), false);
    this.scene.add(M); this.pret = true; return this;
  }
  /** Une plante du décor : la photo p, à k unités du jeu par point, le pied en (x, y, z) ; souple : part du vent. */
  planter(cle, p, k, x, y, z, ph = 0, souple = 0.5) { this.lits.set(cle, { l: [{ x, y, z, ph, raide: souple, img: [{ p, x0: -p[4] * k, y0: -p[5] * k, w: p[2] * k, h: p[3] * k, tour: 0, av: 0 }] }], pop: 0 }); }
  /** La parcelle i, de milieu (x, y, z), porte la culture id à l'âge 0, 1 ou 2 ; id nul : terre nue. */
  poser(i, id, stade, x, y, z) {
    const av = this.lits.get(i); if (!id) { this.lits.delete(i); return; }
    const C = CHAMP[id], l = [], seule = C.pieds.length === 1;
    C.pieds.forEach(([a, b], k) => {
      const h = Math.sin((i * 7 + k + 1) * 12.9898) * 43758.5453, u = h - Math.floor(h), v = PHOTOS[id + '-' + stade + '-1'] && (k + i) % 2 ? 1 : 0, f = seule ? 1 : 0.92 + 0.16 * u, p = PHOTOS[id + '-' + stade + '-' + v], s = f / POINTS;
      const o = { x: x + a + (seule ? 0 : (u - 0.5) * 0.08), y, z: z + b, ph: u * 6.28 + i, img: [], raide: id === 'chouchou' ? 0 : 1 };
      o.img.push({ p, x0: -p[4] * s, y0: -p[5] * s, w: p[2] * s, h: p[3] * s, tour: 0, av: 0 });
      if (stade === 2 && C.fruits) C.fruits.forEach(([dx, dy, g, r], q) => { if (!seule && C.fruits.length > 2 && (q + k) % C.fruits.length === 3) return; const e = PHOTOS['fruit-' + id], t = g * f / Math.max(e[2], e[3]); o.img.push({ p: e, x0: dx * f - e[2] * t / 2, y0: dy * f - e[3] * t / 2, w: e[2] * t, h: e[3] * t, tour: r + (u - 0.5) * 0.25, av: 0.03 + q * 0.002 }); });
      l.push(o);
    });
    this.lits.set(i, { id, stade, l, pop: av && av.id === id && av.stade === stade ? 0 : 0.35 });
  }
  /** À chaque image : les photos restent face à la caméra et se balancent autour de leur pied. */
  maj(dt, t, az, el, vent) {
    const m = this.maille.instanceMatrix.array, c = this.cadre.array, sa = Math.sin(az), ca = Math.cos(az), se = Math.sin(el), ce = Math.cos(el), R = [ca, 0, -sa], U = [-se * sa, ce, -se * ca], V = [ce * sa, se, ce * ca], [PL, PH] = this.planche ? this.planche.taille : PLANCHE; let n = 0;
    for (const lit of this.lits.values()) {
      let k = 1, kh = 1; if (lit.pop > 0) { lit.pop = Math.max(0, lit.pop - dt); const q = lit.pop / 0.35; k = 1 + Math.sin(q * Math.PI) * 0.18; kh = k * (1 + 0.1 * Math.sin(q * 6)); }
      for (const o of lit.l) {
        const pen = o.raide * (Math.sin(t * 1.7 + o.ph) * 0.03 + Math.sin(t * 3.1 + o.ph * 2) * 0.012) * (0.35 + vent), bas = Math.max(0, -o.img[0].y0) * kh, dev = bas * ce / se + 0.03;      // avancée vers l'œil : le bas de la photo reste au-dessus de la terre
        for (const g of o.img) {
          if (n >= this.max) break; const w = g.w * k, h = g.h * kh, x0 = g.x0 * k, y0 = g.y0 * kh, d = dev + g.av, co = Math.cos(g.tour), si = Math.sin(g.tour), mx = x0 + w / 2, my = y0 + h / 2, j = n * 16, z = n * 4;
          // axes de la photo dans son plan, tournés de g.tour, puis penchés par le vent (glissement vers la droite selon la hauteur)
          const ax = [w * co, w * si], ay = [-h * si, h * co], ox = mx - (ax[0] + ay[0]) / 2, oy = my - (ax[1] + ay[1]) / 2;
          for (let q = 0; q < 3; q++) { m[j + q] = R[q] * (ax[0] + ax[1] * pen) + U[q] * ax[1]; m[j + 4 + q] = R[q] * (ay[0] + ay[1] * pen) + U[q] * ay[1]; m[j + 8 + q] = V[q]; m[j + 12 + q] = (q === 0 ? o.x : q === 1 ? o.y : o.z) + R[q] * (ox + oy * pen) + U[q] * oy + V[q] * d; }
          m[j + 3] = m[j + 7] = m[j + 11] = 0; m[j + 15] = 1; const p = g.p; c[z] = p[0] / PL; c[z + 1] = 1 - (p[1] + p[3]) / PH; c[z + 2] = p[2] / PL; c[z + 3] = p[3] / PH; n++;
        }
      }
    }
    this.maille.count = n; this.maille.visible = n > 0; this.maille.instanceMatrix.needsUpdate = true; this.cadre.needsUpdate = true;
  }
}
