/* La tournée péi : un labo (ni score ni voix). Une petite camionnette porte des letchis de kaz en kaz par un chemin de boue qui garde les traces de ses roues.
   Tout ce qui existe déjà est repris : véhicule et conduite (KwFX_VEHICULES, KwFX_CONDUITE), kaz faites dans Blender, plantes (KwFX_RESERVE, KwFX_PLANTES), image (KwFX_CHAINE).
   Le chemin et la forêt sont imaginés. ?pause=1 arrête la boucle (contrôles), ?qualite=0|1|2, ?chaine=0. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { creerSons } from './sons.js';
import { creerMeteo } from './meteo.js';
import { creerEssuie } from './essuie.js';
import { creerCommandes } from './commandes.js';
const SON = creerSons();

const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), PAUSE = Q.has('pause');
const borne = (x, a, b) => x < a ? a : x > b ? b : x, lisse = (a, b, x) => { x = borne((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const angle = d => Math.atan2(Math.sin(d), Math.cos(d));
let grain = 7; const hasard = () => { grain = (grain + 0x6D2B79F5) | 0; let t = Math.imul(grain ^ (grain >>> 15), 1 | grain); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const QUALITE = Q.has('qualite') ? +Q.get('qualite') : (navigator.hardwareConcurrency || 4) <= 2 ? 0 : (navigator.maxTouchPoints || 0) > 0 || Math.min(innerWidth, innerHeight) < 500 ? 1 : 2;
const COMMUN = './voisins/paille-en-queue/lib/commun/';

/* ---------------- le tour : littoral, cannes, vergers, forêt des Hauts, volcan, ravine (lieu imaginé, à l'image de l'île) ---------------- */
const lerp = (a, b, k) => a + (b - a) * k;
/* [x, z, altitude] : la côte est à l'ouest */
const POINTS = [[-532, -700, 4], [-540, -500, 2], [-534, -380, 2], [-538, -250, 2], [-540, -90, 1.8], [-538, 60, 2], [-532, 220, 3], [-538, 420, 3], [-536, 600, 4], [-450, 720, 9], [-310, 730, 13], [-190, 650, 15], [-90, 690, 16], [40, 760, 18], [190, 740, 20], [330, 690, 22], [360, 570, 24], [250, 470, 24], [300, 340, 28], [420, 300, 32], [520, 390, 36], [530, 540, 38], [660, 580, 40], [780, 480, 44], [720, 340, 46], [600, 230, 42], [470, 110, 46], [440, -30, 54], [520, -130, 60], [660, -70, 66], [800, -40, 72], [870, -200, 76], [760, -290, 74], [600, -260, 70], [480, -340, 72], [470, -460, 76], [520, -600, 82], [430, -790, 80], [240, -870, 76], [60, -790, 70], [20, -620, 58], [60, -470, 48], [-50, -390, 36], [-170, -390, 26], [-230, -500, 20], [-170, -660, 18], [-260, -790, 14], [-420, -800, 8]];
const courbe = new THREE.CatmullRomCurve3(POINTS.map(p => new THREE.Vector3(p[0], p[2], p[1])), true, 'centripetal');
const LONG = courbe.getLength(), N = Math.round(LONG / .5), TR = [];
for (let i = 0; i < N; i++) { const u = i / N, p = courbe.getPointAt(u), t = courbe.getTangentAt(u), n = Math.hypot(t.x, t.z); TR.push({ x: p.x, z: p.z, tx: t.x / n, tz: t.z / n, s: u * LONG, y: p.y + Math.sin(u * LONG * .045) * .35 + Math.sin(u * LONG * .011) * .5 }); }
const ZONES = [
  { id: 'cote', de: 0, nom: 'Le littoral', sol: 0xcbb58a, chemin: 0xd9c49a, bord: [.42, .36, .2], brume: .0022, dit: 'Le lagon est protégé par le récif. Les filaos et les vacoas tiennent le sable face au vent.' },
  { id: 'village', de: 9, nom: 'Le village créole', sol: 0x7d8f45, chemin: 0x9a9488, bord: [.17, .2, .08], brume: .0024, dit: 'Au village, la boutik, les kaz à varangue et les jardins fleuris bordent le chemin.' },
  { id: 'canne', de: 13, nom: 'Les champs de cannes', sol: 0x8f8a44, chemin: 0xb89a72, bord: [.24, .2, .07], brume: .0028, dit: 'La canne à sucre couvre une grande part des terres cultivées de l’île. On la coupe de juillet à décembre.' },
  { id: 'verger', de: 17, nom: 'Les vergers', sol: 0x5f7a35, chemin: 0xcdb49c, bord: [.12, .15, .05], brume: .0032, dit: 'Letchis, mangues et bananes poussent dans les kour et les vergers des mi-pentes.' },
  { id: 'jardins', de: 21, nom: 'Les jardins lontan', sol: 0x56752f, chemin: 0xc4a78c, bord: [.11, .16, .05], brume: .0030, dit: 'Thé, vigne, cacao, ylang : des cultures que des familles de l’île font vivre.' },
  { id: 'hauts', de: 25, nom: 'La forêt des Hauts', sol: 0x31471f, chemin: 0xc2a890, bord: [.07, .06, .022], brume: .0095, dit: 'Fanjans et tamarins vivent dans la brume. C’est la maison du tec-tec et du merle péi.' },
  { id: 'paturages', de: 29, nom: 'Les pâturages des Hauts', sol: 0x6f8f3c, chemin: 0xbfa58c, bord: [.16, .22, .07], brume: .0055, dit: 'Dans les Hauts, l’herbe reste verte et la brume monte l’après-midi.' },
  { id: 'volcan', de: 33, nom: 'La route du volcan', sol: 0x4a3830, chemin: 0x6e5a50, bord: [.09, .065, .05], brume: .0026, dit: 'Sur la plaine de graviers, presque rien ne pousse. La vie revient d’abord avec des lichens et des fougères.' },
  { id: 'ravine', de: 40, nom: 'La ravine', sol: 0x3f5c2a, chemin: 0xae9078, bord: [.08, .09, .03], brume: .006, dit: 'Les ravines descendent des remparts. On traverse un gué seulement quand l’eau est basse.' },
  { id: 'etang', de: 44, nom: 'L’étang', sol: 0x55743a, chemin: 0xb8a084, bord: [.1, .15, .06], brume: .0040, dit: 'Les zones humides abritent des oiseaux et des poissons. On les regarde sans les déranger.' }
];
{ const L = courbe.getLengths(POINTS.length * 80); ZONES.forEach((z, i) => { z.debut = i ? ZONES[i - 1].fin : 0; const suite = ZONES[i + 1]; z.fin = suite ? L[suite.de * 80] / LONG : 1.01; }); }
const zoneDe = s => { const u = ((s / LONG) % 1 + 1) % 1; return ZONES.findIndex(z => u < z.fin); };
/* le gué : la route descend sous la rivière */
const zoneId = id => ZONES.find(z => z.id === id), milieu = (id, k) => { const z = zoneId(id); return z.debut + (Math.min(1, z.fin) - z.debut) * (k == null ? .5 : k); };
const GUE = { s: milieu('ravine') * LONG, demi: 9 };
for (const q of TR) { const d = Math.abs(q.s - GUE.s); if (d < GUE.demi * 2) q.y -= (1 - lisse(GUE.demi * .6, GUE.demi * 2, d)) * .55; }
{ const i = Math.round(GUE.s / LONG * N) % N; Object.assign(GUE, { x: TR[i].x, z: TR[i].z, y: TR[i].y, tx: TR[i].tx, tz: TR[i].tz, niveau: TR[i].y + .2 }); }
const CASE = 4, grille = new Map(), cle = (i, j) => i + ',' + j;
TR.forEach((q, i) => { const k = cle(Math.floor(q.x / CASE), Math.floor(q.z / CASE)); (grille.get(k) || grille.set(k, []).get(k)).push(i); });
/* le point du chemin le plus proche (à moins de 8 m), avec la distance signée : d > 0 à gauche */
function pres(x, z) {
  const ci = Math.floor(x / CASE), cj = Math.floor(z / CASE); let m = 64, b = -1;
  for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const L = grille.get(cle(ci + a, cj + c)); if (L) for (const i of L) { const d = (TR[i].x - x) ** 2 + (TR[i].z - z) ** 2; if (d < m) { m = d; b = i; } } }
  if (b < 0) return null; const q = TR[b], dx = x - q.x, dz = z - q.z;
  return { i: b, s: q.s + dx * q.tx + dz * q.tz, d: dx * q.tz - dz * q.tx, y: q.y };
}
/* le relief du tour : une grille tous les 6 m ; elle suit la route près d'elle, monte en remparts vers le centre, descend dans la mer à l'ouest */
const G0 = -1098, G1 = 1098, PAS = 6, NG = Math.round((G1 - G0) / PAS) + 1, REL = new Float32Array(NG * NG), ZG = new Uint8Array(NG * NG), DG = new Float32Array(NG * NG);
{ const E = []; for (let i = 0; i < N; i += 16) E.push(TR[i]);
  for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) {
    const x = G0 + i * PAS, z = G0 + j * PAS; let m = 1e12, b = null, sy = 0, sw = 0;
    for (const q of E) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < m) { m = d; b = q; } const w = 1 / (d * d + 400); sw += w; sy += w * q.y; }
    const d = Math.sqrt(m), k = lisse(7, 60, d); let h = lerp(b.y, sy / sw, k);
    h += (Math.sin(x * .021) * Math.cos(z * .017) * 5 + Math.sin(x * .061 + z * .047) * 2) * lisse(14, 90, d);
    const rm = Math.hypot(x, z + 30), mas = Math.max(0, 1 - rm / 360); if (mas > 0) { const a = Math.atan2(z + 30, x), pli = 1 - Math.abs(Math.sin(a * 17 + Math.sin(a * 5) * 2)); h += (Math.pow(mas, .7) * 190 - pli * 34 * Math.min(1, mas * 3)) * lisse(16, 120, d); }
    const rv = Math.hypot(x - 250, z + 610); if (rv < 190) h += Math.pow(1 - rv / 190, 1.25) * 110 * lisse(14, 70, d);
    const bord = -557 + Math.sin(z * .019) * 7; if (x < bord + 14) h = lerp(h, -4, lisse(bord + 14, bord - 18, x) * (1 - lisse(700, 900, z)));
    const n = j * NG + i; REL[n] = h; DG[n] = d; ZG[n] = zoneDe(b.s);
  } }
function H(x, z) { const fx = borne((x - G0) / PAS, 0, NG - 1.001), fz = borne((z - G0) / PAS, 0, NG - 1.001), i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, k = j * NG + i; return (REL[k] * (1 - a) + REL[k + 1] * a) * (1 - b) + (REL[k + NG] * (1 - a) + REL[k + NG + 1] * a) * b; }
function sol0(x, z) { const p = pres(x, z); if (!p) return H(x, z); const k = lisse(3.2, 7.5, Math.abs(p.d)); return p.y * (1 - k) + H(x, z) * k; }

/* ---------------- les ornières : une image le long du chemin (R : profondeur), que les roues écrivent ---------------- */
const LU = 4096, LV = 128, LARGE = 6.4, FEN = 200, ORN = new Uint8Array(LU * LV), orn = new THREE.DataTexture(ORN, LU, LV, THREE.RedFormat, THREE.UnsignedByteType);
orn.magFilter = orn.minFilter = THREE.LinearFilter; orn.wrapS = THREE.RepeatWrapping; orn.needsUpdate = true;
let ornSale = false;
const colonne = s => ((Math.floor(s / FEN * LU) % LU) + LU) % LU;
function lireOrn(p) { const v = Math.floor((p.d / LARGE + .5) * LV); return v < 0 || v >= LV ? 0 : ORN[v * LU + colonne(p.s)] / 255; }
function graver(x, z, largeur, force, chemin) {
  const p = pres(x, z); if (!p || Math.abs(p.d) > LARGE / 2 - .2) return;
  const du = FEN / LU, dv = LARGE / LV, ru = Math.ceil(.14 / du), rv = Math.ceil(largeur / 2 / dv), u0 = Math.round(p.s / du), v0 = Math.round((p.d / LARGE + .5) * LV);
  for (let a = -ru; a <= ru; a++) for (let b = -rv; b <= rv; b++) {
    const v = v0 + b; if (v < 0 || v >= LV) continue; const u = ((u0 + a) % LU + LU) % LU, bord = 1 - lisse(.55, 1.05, Math.hypot(a / (ru + .5), b / (rv + .5)));
    /* les crampons : des chevrons tous les 18 cm */
    const cr = .72 + .28 * Math.sign(Math.sin(((u0 + a) * du + Math.abs(b) * dv * .9 + chemin * 0) / .18 * Math.PI * 2)), val = Math.round(255 * force * bord * cr), k = v * LU + u;
    if (val > ORN[k]) { ORN[k] = val; ornSale = true; }
  }
}
/* les passages d'avant : deux ornières déjà là ; la fenêtre se remet à neuf loin devant */
function colonneNeuve(s) { const u = colonne(s); for (let v = 0; v < LV; v++) ORN[v * LU + u] = 0; for (const cote of [-1, 1]) { const c = cote * .74 + Math.sin(s * .23 + cote) * .09; for (let v = 0; v < LV; v++) { const d = (v / LV - .5) * LARGE, b = 1 - lisse(.08, .24, Math.abs(d - c)); if (b > 0) ORN[v * LU + u] = Math.max(ORN[v * LU + u], Math.round(125 * b * (.75 + .25 * Math.sin(s * 1.7) * Math.sin(s * .41 + cote)))); } } ornSale = true; }
let neuf = null;
function fenetre(s) { if (neuf == null || Math.abs(s + 140 - neuf) > 60) { for (let a = s - 55; a < s + 140; a += FEN / LU) colonneNeuve(a); neuf = s + 140; return; } while (neuf < s + 140) { colonneNeuve(neuf); neuf += FEN / LU; } }
const sol = (x, z) => { const p = pres(x, z); return p ? sol0(x, z) - lireOrn(p) * .06 : H(x, z); };

/* ---------------- la scène ---------------- */
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(46, 1, .25, 2400);
const R = new THREE.WebGLRenderer({ canvas: $('c3'), antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: PAUSE });
R.setPixelRatio(Math.min(devicePixelRatio || 1, [1, 1.25, 1.6][QUALITE])); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
let chaine = null;
const U = { uOrn: { value: orn }, uPluie: { value: 0 }, uT: { value: 0 } };

function inutile(nom, echelle, teinte) {
  const T = window.KwFX_TEXTURES;
  try { const m = T.sol(THREE, { nom, echelle: 1, hex: true, renderer: R }); if (m && m.texture) { const t = m.texture; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(echelle, echelle); return { m: m.materiau, t }; } } catch (e) { console.warn('matière', nom, e.message); }
  return { m: new THREE.MeshStandardMaterial({ color: teinte, roughness: 1 }), t: null };
}

/* le ruban du chemin : fin, il se creuse sous les roues ; découpé en tronçons pour ne dessiner que ce qu'on voit */
const chemins = [];
function faireChemin() {
  const pas = QUALITE === 0 ? .3 : .18, nb = QUALITE === 0 ? 36 : 52, TRONC = 80, nt = Math.ceil(LONG / TRONC), geos = [];
  const teinte = s => { const u = s / LONG, i = zoneDe(s), z = ZONES[i], av = ZONES[(i + ZONES.length - 1) % ZONES.length], debut = i ? ZONES[i - 1].fin : 0, k = lisse(0, .012, u - debut); return [new THREE.Color(av.chemin).lerp(new THREE.Color(z.chemin), k).toArray(), z.bord.map((v, c) => lerp(av.bord[c], v, k))]; };
  for (let t = 0; t < nt; t++) {
    const a = t * TRONC, b = Math.min(LONG, a + TRONC), na = Math.ceil((b - a) / pas), P = [], UV = [], O = [], I = [], C = [], B = [];
    for (let i = 0; i <= na; i++) {
      const s = a + (b - a) * i / na, f0 = s / LONG * N, k = Math.floor(f0), q = TR[k % N], q2 = TR[(k + 1) % N], f = f0 - k, px = lerp(q.x, q2.x, f), pz = lerp(q.z, q2.z, f), tx = lerp(q.tx, q2.tx, f), tz = lerp(q.tz, q2.tz, f), py = lerp(q.y, q2.y, f), [ct, cb] = teinte(Math.min(s, LONG - .01));
      for (let j = 0; j <= nb; j++) { const d = (j / nb - .5) * LARGE; P.push(px + tz * d, py + .012 - lisse(2.7, 3.2, Math.abs(d)) * .09, pz - tx * d); UV.push((px + tz * d) * .42, (pz - tx * d) * .42); O.push(s / FEN, j / nb); C.push(...ct); B.push(...cb); }
    }
    for (let i = 0; i < na; i++) for (let j = 0; j < nb; j++) { const x = i * (nb + 1) + j, y = x + nb + 1; I.push(x, y, x + 1, x + 1, y, y + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aOrn', new THREE.Float32BufferAttribute(O, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aBord', new THREE.Float32BufferAttribute(B, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); geos.push(g);
  }
  const m = new THREE.MeshStandardMaterial({ color: 0x8a5436, roughness: .92 });
  const T = window.KwFX_TEXTURES; const gen = T.generer('terre-rouge', { taille: 512, graine: 4 }), carte = new THREE.DataTexture(gen.data, gen.w, gen.h); carte.wrapS = carte.wrapT = THREE.RepeatWrapping; carte.colorSpace = THREE.SRGBColorSpace; carte.generateMipmaps = true; carte.minFilter = THREE.LinearMipmapLinearFilter; carte.magFilter = THREE.LinearFilter; carte.anisotropy = 8; carte.needsUpdate = true; m.map = carte; m.color.set(0xffffff); m.vertexColors = true;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec2 aOrn; attribute vec3 aBord; varying vec3 vBord; uniform sampler2D uOrn; varying vec2 vOrn; varying vec3 vM;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOrn = aOrn; vBord = aBord; float o = texture2D(uOrn, aOrn).r; float bour = max(texture2D(uOrn, aOrn + vec2(0., .02)).r, texture2D(uOrn, aOrn - vec2(0., .02)).r); transformed.y += -o * .075 + max(0., bour - o) * .035; vM = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = `uniform sampler2D uOrn; uniform float uPluie, uT; varying vec2 vOrn; varying vec3 vM; varying vec3 vBord;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float bruit(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float creux(vec2 uv, vec2 w){ return -texture2D(uOrn, uv).r * .075 + (bruit(w*7.)*.6 + bruit(w*19.)*.4) * .022; }
` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
  float o = texture2D(uOrn, vOrn).r, d = (vOrn.y - .5) * ${LARGE.toFixed(1)};
  float basse = bruit(vM.xz * .55) * .7 + bruit(vM.xz * 1.9) * .3 - o * .22 - .5 * exp(-pow((abs(d) - .82) * 2.6, 2.)) * .22;
  float flaque = smoothstep(.27 + uPluie * .15, .2 + uPluie * .13, basse);
  float humide = clamp(.45 + uPluie * .5 + o * .5 + bruit(vM.xz * .8) * .3 - .15, 0., 1.);
  diffuseColor.rgb *= mix(1.18, .74, humide) * (1. - o * .3) * (.78 + bruit(vM.xz * 23.) * .3 + bruit(vM.xz * 5.) * .24);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.11, .065, .032), flaque);
  float herbe = smoothstep(2.0, 2.9, abs(d) + bruit(vM.xz * 3.) * .5);
  diffuseColor.rgb = mix(diffuseColor.rgb, vBord * (.6 + bruit(vM.xz * 11.) * .5 + bruit(vM.xz * 37.) * .5), herbe);
  flaque *= 1. - herbe; humide *= 1. - herbe * .7;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix(mix(.95, .38, humide), .04, flaque);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { const float e = .05; vec2 du = vec2(e / ${FEN.toFixed(1)}, 0.), dv = vec2(0., e / ${LARGE.toFixed(1)});
    float hs = creux(vOrn + du, vM.xz) - creux(vOrn - du, vM.xz), hd = creux(vOrn + dv, vM.xz) - creux(vOrn - dv, vM.xz);
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 ox = dFdx(vOrn * vec2(${FEN.toFixed(1)}, ${LARGE.toFixed(1)})), oy = dFdy(vOrn * vec2(${FEN.toFixed(1)}, ${LARGE.toFixed(1)}));
    float det = ox.x * oy.y - ox.y * oy.x; if (abs(det) > 1e-9) { vec3 ts = (px * oy.y - py * ox.y) / det, td = (py * ox.x - px * oy.x) / det;
      vec3 n2 = normalize(normal - (normalize(ts) * hs + normalize(td) * hd) / (2. * e) * (1. - flaque)); normal = normalize(mix(n2, normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), flaque * .92)); } }`);
  };
  /* chaque tronçon a une version légère pour le lointain (une ligne sur six, une colonne sur quatre), qui partage ses points */
  for (const g of geos) {
    const col = nb + 1, na = g.attributes.position.count / col - 1, I = [], L = g.clone(), rangs = [], cols = [];
    for (let i = 0; i < na; i += 6) rangs.push(i); rangs.push(na); for (let j = 0; j <= nb; j += 4) cols.push(j);
    for (let i = 0; i + 1 < rangs.length; i++) for (let j = 0; j + 1 < cols.length; j++) { const x = rangs[i] * col + cols[j], y = rangs[i + 1] * col + cols[j], d = cols[j + 1] - cols[j]; I.push(x, y, x + d, x + d, y, y + d); }
    for (const n of Object.keys(g.attributes)) L.setAttribute(n, g.attributes[n]); L.setIndex(I);
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; scene.add(mesh); chemins.push({ mesh, pres: g, loin: L });
  }
}
function faireTerrain() {
  const T = window.KwFX_TEXTURES, gen = T.generer('mousse', { taille: 256, graine: 9 }), grain = new THREE.DataTexture(gen.data, gen.w, gen.h); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.generateMipmaps = true; grain.minFilter = THREE.LinearMipmapLinearFilter; grain.magFilter = THREE.LinearFilter; grain.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  m.onBeforeCompile = sh => { sh.uniforms.uGrain = { value: grain };
    sh.vertexShader = 'varying vec3 vM;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vM = position;');
    sh.fragmentShader = 'uniform sampler2D uGrain; varying vec3 vM;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float k = texture2D(uGrain, vM.xz * .23).g * 1.5 + texture2D(uGrain, vM.xz * .031).g * 1.1; diffuseColor.rgb *= .35 + k * .75;'); };
  const sols = ZONES.map(z => new THREE.Color(z.sol)), roche = new THREE.Color(0x6a6660), foret = new THREE.Color(0x27431d), lave = new THREE.Color(0x231b18), rouille = new THREE.Color(0x6e3a24), sable = new THREE.Color(0xd8c69a), c = new THREE.Color();
  const TU = 40;
  for (let tj = 0; tj < NG - 1; tj += TU) for (let ti = 0; ti < NG - 1; ti += TU) {
    const w = Math.min(TU, NG - 1 - ti), h = Math.min(TU, NG - 1 - tj), P = [], C = [], I = [];
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) {
      const gi = ti + i, gj = tj + j, n = gj * NG + gi, x = G0 + gi * PAS, z = G0 + gj * PAS, d = DG[n], zn = ZG[n]; let y = REL[n];
      if (d < 12) y = sol0(x, z) - (d < 7 ? .45 : .12);
      P.push(x, y, z);
      const pente = gi > 0 && gj > 0 && gi < NG - 1 && gj < NG - 1 ? Math.hypot(REL[n + 1] - REL[n - 1], REL[n + NG] - REL[n - NG]) / (2 * PAS) : 0, rm = Math.hypot(x, z + 30), rv = Math.hypot(x - 250, z + 610), bruit = Math.sin(x * .13) * Math.sin(z * .11);
      c.copy(sols[zn]);
      if (ZONES[zn].id === 'volcan' && bruit > .25) c.lerp(rouille, (bruit - .25) * .9);
      if (rm < 330 && d > 18) c.copy(foret).lerp(roche, lisse(.9, 1.7, pente + bruit * .3));
      if (rv < 190) c.copy(lave).lerp(roche, .25 + .2 * Math.sin(Math.atan2(z + 610, x - 250) * 23));
      else if (pente > .9 && d > 10) c.lerp(roche, lisse(.9, 1.6, pente));
      if (x < -500 && y < 1.6) c.copy(sable);
      C.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + w + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; scene.add(mesh);
  }
}
/* l'eau : la mer (turquoise près du bord, bleu profond au large) et la rivière du gué ; des rides qui avancent, l'écume au rivage */
function matEau(mer) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: mer ? .08 : .2, metalness: 0, transparent: true, envMapIntensity: mer ? 1 : .22, depthWrite: mer });
  m.onBeforeCompile = sh => { sh.uniforms.uT = U.uT;
    sh.vertexShader = 'varying vec3 vM; varying float kwTravers;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vM = (modelMatrix * vec4(transformed, 1.)).xyz; kwTravers = position.z;');
    sh.fragmentShader = 'uniform float uT; varying vec3 vM; varying float kwTravers;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', mer ? 'float l = -557. + sin(vM.z * .019) * 7. - vM.x; diffuseColor.rgb = mix(vec3(.08, .5, .46), vec3(.008, .09, .22), smoothstep(8., 90., l)); float ec = smoothstep(.55, 1., sin(l * .55 + uT * 1.6 + sin(vM.z * .2))) * smoothstep(16., 0., l) + smoothstep(.7, 1., sin(l * .11 + uT)) * smoothstep(10., 0., abs(l - 85.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9), clamp(ec, 0., 1.)); diffuseColor.a = mix(.55, .97, smoothstep(0., 30., l));' : 'float v = sin(vM.x * 3.1 + uT * 5. + sin(vM.z * 2.3)) * sin(vM.z * 2.7 - uT * 4.); diffuseColor.rgb = mix(vec3(.012, .045, .028), vec3(.3, .38, .34), smoothstep(.9, 1., v) * .6); diffuseColor.a = .62 * smoothstep(' + (GUE.demi * 1.15).toFixed(2) + ', ' + (GUE.demi * .65).toFixed(2) + ', abs(kwTravers));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec2 w = vM.xz; vec3 n = vec3(cos(w.x * .9 + uT * 1.7) * .05 + cos(w.x * 2.3 - w.y * 1.4 + uT * 2.6) * .04, 1., cos(w.y * 1.1 - uT * 1.3) * .05 + cos(w.y * 2.7 + w.x + uT * 3.1) * .04); normal = normalize((viewMatrix * vec4(normalize(n), 0.)).xyz); }'); };
  m.customProgramCacheKey = () => mer ? 'kw-mer' : 'kw-riv';
  return m;
}
let cascade = null;
function faireEaux() {
  const mer = new THREE.Mesh(new THREE.PlaneGeometry(900, 2200).rotateX(-Math.PI / 2), matEau(true)); mer.position.set(-1000, .35, -60); scene.add(mer);
  const riv = new THREE.Mesh(new THREE.PlaneGeometry(46, GUE.demi * 2.3).rotateX(-Math.PI / 2), matEau(false)); riv.position.set(GUE.x, GUE.niveau, GUE.z); riv.rotation.y = Math.atan2(GUE.tx, GUE.tz); scene.add(riv);
  { const q = TR[Math.round(milieu('etang', .38) * N) % N], x = q.x + q.tz * 15, z = q.z - q.tx * 15, eau = new THREE.Mesh(new THREE.CircleGeometry(9.5, 48).rotateX(-Math.PI / 2), matEau(false)); eau.position.set(x, sol0(x, z) + .25, z); eau.scale.set(1.3, 1, .85); scene.add(eau); }
  const PY = window.KwFX_PAYSAGES; if (!PY) return;
  const cote = (GUE.tz * -GUE.x + -GUE.tx * -(GUE.z + 30)) > 0 ? 1 : -1, nx = GUE.tz * cote, nz = -GUE.tx * cote, chemin = [];
  for (let k = 0; k <= 16; k++) { const d = 40 - k * 1.6, haut = 1 - k / 16; chemin.push([GUE.x + nx * d, GUE.y + .3 + Math.pow(haut, .8) * 24, GUE.z + nz * d]); }
  const mur = new THREE.Mesh(new THREE.CylinderGeometry(15, 21, 30, 28, 8, true, Math.atan2(nx, nz) - 1.2, 2.4), new THREE.MeshStandardMaterial({ color: 0x2a2a26, roughness: .6, side: THREE.DoubleSide, flatShading: true }));
  const P = mur.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const k = 1 + Math.sin(P.getX(i) * 1.7 + P.getY(i) * .9) * .05 + Math.sin(P.getZ(i) * 2.3) * .05; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } mur.geometry.computeVertexNormals(); mur.position.set(GUE.x + nx * 26, GUE.y + 13, GUE.z + nz * 26); scene.add(mur);
  try { cascade = PY.voile(THREE, { chemin, large: 3.5, brins: 6, petit: QUALITE === 0 }); scene.add(cascade.eau); if (cascade.roche) scene.add(cascade.roche); } catch (e) { console.warn('cascade', e.message); cascade = null; }
}

/* ---------------- la forêt, les kaz ---------------- */
const charger = u => new GLTFLoader().loadAsync(u);
const KAZ = [{ s: milieu('cote', 0.45), f: 'kaz-paillote', qui: 'Ti Jean, au bord du lagon' }, { s: milieu('village', 0.55), f: 'kaz-villa', qui: 'Madame Fontaine, au village' }, { s: milieu('canne', 0.5), f: 'kaz-pignon', qui: 'Mamie Rose, dans les cannes' }, { s: milieu('verger', 0.5), f: 'kaz-bois', qui: 'Tati Marie, aux vergers' }, { s: milieu('jardins', 0.55), f: 'kaz-etage', qui: 'Monsieur Hoarau, aux jardins' }, { s: milieu('hauts', 0.5), f: 'kaz-lambrequins', qui: 'Tonton Paul, dans les Hauts' }, { s: milieu('paturages', 0.5), f: 'kaz-pavillon', qui: 'La famille Payet, aux pâturages' }, { s: milieu('volcan', 0.45), f: 'kaz-tapenac', qui: 'Gardien Luc, au volcan' }, { s: milieu('etang', 0.5), f: 'kaz-tomi', qui: 'Gramoun Léon, près de l’étang' }];
KAZ.forEach(k => { const i = Math.round(k.s * N) % N, q = TR[i]; k.s0 = q.s; k.fiche = [ZONES[zoneDe(q.s)].nom, ZONES[zoneDe(q.s)].dit]; k.porte = [q.x + q.tz * 2.7, q.z - q.tx * 2.7]; const r = k.f === 'kaz-villa' ? 22 : 17; k.x = q.x + q.tz * r; k.z = q.z - q.tx * r; k.cap = Math.atan2(q.x - k.x, q.z - k.z); k.y = sol0(k.x, k.z); });
/* le village : des kaz de part et d'autre du chemin, devant lesquelles on passe */
const DECOR = [[.14, 1, 'kaz-bois'], [.2, -1, 'kaz-pignon'], [.32, -1, 'kaz-etage'], [.36, 1, 'kaz-ecran'], [.46, -1, 'kaz-pavillon'], [.66, 1, 'kaz-tapenac'], [.7, -1, 'kaz-lambrequins'], [.86, 1, 'kaz-tomi']].map(([k, c, f]) => { const q = TR[Math.round(milieu('village', k) * N) % N], x = q.x + q.tz * 13 * c, z = q.z - q.tx * 13 * c; return { f, x, z, y: sol0(x, z), cap: Math.atan2(q.x - x, q.z - z), decor: true }; });
const MAISONS = KAZ.concat(DECOR);
const libre = (x, z) => { let d = 30; const p = pres(x, z); if (p) d = Math.abs(p.d) - 1.7; for (const k of KAZ) d = Math.min(d, Math.hypot(x - k.x, z - k.z) - 12, Math.hypot(x - k.porte[0], z - k.porte[1]) - 3); return d; };
const maisons = [];
let reserve = null, lointain = [], betes = [], fanjans = [], foret = null, semees = 0;
const BLOC = 60, NB = Math.ceil(LONG / BLOC), blocs = new Map(), PLT = {};
/* ce qui pousse où : [plante, nombre par tronçon selon la qualité, de, à (m du milieu), taille mini, maxi]. « r: » réserve (labo Plante 3D et Potager), « b: » labo La vie revient sur la lave, « f: » labo forêt. */
const FL = {
  cote: [['r:vacoa', [3, 5, 8], 4.5, 16, .7, 1.2], ['r:latanier-rouge', [1, 3, 4], 4, 14, .7, 1.1], ['b:biserrata', [8, 18, 30], 2.6, 8, .5, .9], ['r:geranium-rosat', [3, 6, 10], 2.4, 7, .5, .9]],
  canne: [['r:canne-a-sucre', [40, 90, 150], 3, 14, .8, 1.25], ['r:citronnelle', [8, 16, 26], 2.3, 5, .6, 1], ['r:mais', [4, 8, 14], 2.8, 8, .7, 1]],
  verger: [['r:bananier', [4, 8, 12], 3.6, 13, .7, 1.2], ['r:letchi', [1, 2, 3], 8, 18, .8, 1.1], ['r:goyavier', [3, 6, 10], 3, 10, .7, 1.1], ['r:hortensia', [4, 8, 14], 2.5, 7, .6, 1.1], ['b:biserrata', [12, 30, 55], 2.3, 8, .6, 1.1], ['r:rose-edouard', [2, 4, 6], 2.6, 6, .7, 1]],
  hauts: [['b:biserrata', [50, 110, 180], 2.3, 9, .7, 1.35], ['b:fourches', [20, 50, 85], 2.6, 10, .8, 1.5], ['b:abrupta', [40, 90, 150], 2, 7, .8, 1.6], ['f:fougere-nid-d-oiseau', [8, 16, 26], 2.6, 8, .7, 1.3], ['r:palmiste-rouge', [1, 2, 3], 5, 14, .7, 1.1], ['r:agapanthe', [3, 8, 14], 2.3, 6, .6, 1], ['b:mousse', [40, 100, 180], 2.15, 4, 2, 4]],
  volcan: [['b:lichen', [30, 80, 140], 2, 14, 1.2, 3], ['b:abrupta', [4, 9, 16], 3, 14, .5, 1], ['b:fourches', [1, 3, 5], 4, 14, .4, .8]],
  ravine: [['b:biserrata', [30, 70, 120], 2.3, 9, .8, 1.4], ['b:fourches', [12, 30, 55], 2.8, 10, .8, 1.5], ['f:fougere-nid-d-oiseau', [6, 12, 20], 2.5, 8, .7, 1.2], ['r:oiseau-de-paradis', [2, 5, 8], 3, 9, .7, 1.1], ['b:mousse', [30, 70, 130], 2.15, 5, 2, 4.5]],
  village: [['r:bougainvillier', [3, 6, 10], 3, 10, .7, 1.1], ['r:hortensia', [4, 9, 16], 2.4, 8, .6, 1.1], ['r:rose-edouard', [4, 8, 14], 2.4, 7, .7, 1], ['r:palmiste-rouge', [1, 2, 3], 5, 13, .7, 1.1], ['r:bananier', [2, 4, 7], 6, 15, .7, 1.1], ['r:geranium-rosat', [3, 8, 14], 2.3, 6, .5, .9]],
  jardins: [['r:theier', [30, 70, 120], 2.6, 14, .8, 1.1], ['r:vigne', [8, 16, 26], 3, 12, .9, 1.1], ['r:cacaoyer', [3, 6, 10], 4, 14, .8, 1.1], ['r:ylang', [2, 4, 7], 5, 16, .8, 1.1], ['r:bibasse', [2, 4, 6], 5, 15, .7, 1], ['r:agapanthe', [4, 10, 18], 2.3, 5, .6, 1]],
  paturages: [['r:agapanthe', [8, 20, 36], 2.3, 8, .7, 1.2], ['r:hortensia', [6, 14, 24], 2.6, 10, .7, 1.2], ['b:mousse', [50, 120, 200], 2.15, 9, 1.5, 3.5], ['b:abrupta', [6, 14, 24], 3, 12, .6, 1]],
  etang: [['r:oiseau-de-paradis', [4, 9, 15], 2.6, 9, .7, 1.2], ['r:vacoa', [2, 4, 6], 5, 14, .7, 1.1], ['r:latanier-rouge', [2, 3, 5], 5, 14, .7, 1], ['b:biserrata', [30, 70, 120], 2.3, 10, .8, 1.4], ['b:mousse', [20, 50, 90], 2.15, 5, 1.5, 3]]
}, FLORE = ZONES.map(z => FL[z.id]);
async function faireFlore() {
  reserve = window.KwFX_RESERVE.creer({ THREE, GLTFLoader, base: './voisins/commun/reserve/' }); reserve.clarte(.8);
  const SB = window.KwFX_SOUSBOIS, [L, F] = SB ? await Promise.all([SB.chargerPlantes({ THREE, base: './voisins/reverdir-labo/modeles/' }), SB.chargerPlantes({ THREE, base: './voisins/sousbois-labo/modeles/' })]) : [{}, {}];
  const matieres = new Map(), matiere = dessin => { if (matieres.has(dessin)) return matieres.get(dessin);
    const m = new THREE.MeshStandardMaterial({ map: dessin, alphaTest: .42, side: THREE.DoubleSide, roughness: .8 });
    m.onBeforeCompile = sh => { sh.uniforms.uT = U.uT;
      sh.vertexShader = 'attribute vec4 aC; varying vec4 vC; uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vC = aC; { vec3 kb = instanceMatrix[3].xyz; float hh = max(0., position.y * length(instanceMatrix[1].xyz)), k = uT * 1.3 + kb.x * .62 + kb.z * .48; transformed.xz += vec2(sin(k) + .4 * sin(k * 2.3), cos(k * .83)) * hh * hh * .04 / length(instanceMatrix[1].xyz); }');
      sh.fragmentShader = 'varying vec4 vC;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'vec4 te = texture2D(map, vMapUv); vec3 cc = vC.a < .5 ? vC.rgb * vC.rgb * .6 : te.rgb * te.rgb * 2.1 * vC.rgb * vC.rgb; diffuseColor = vec4(cc, vC.a < .5 ? 1. : te.a);'); };
    matieres.set(dessin, m); return m; };
  for (const liste of FLORE) for (const [id] of liste) {
    if (id in PLT) continue; const [o, nom] = id.split(':');
    try {
      if (o === 'r') { const P = await reserve.plante(nom); PLT[id] = { geo: P.geometrie('b'), mat: P.matiere, ech: P.echelle, r: .5 }; }
      else { const P = (o === 'b' ? L : F)[nom]; PLT[id] = { geo: P.b, mat: matiere(P.dessin), ech: P.e * 32767 / 32000, r: P.r }; }
    } catch (e) { console.warn('plante', id, e.message); PLT[id] = null; }
  }
}
function semerBloc(b) {
  const g = new THREE.Group(), zi = zoneDe(Math.min(LONG - 1, (b + .5) * BLOC)), m4 = new THREE.Matrix4(), qa = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  FLORE[zi].forEach(([id, nb, de, a, e0, e1], e) => {
    const P = PLT[id], n = nb[QUALITE]; if (!P || !n) return; const im = new THREE.InstancedMesh(P.geo, P.mat, n); let k = 0;
    for (let j = 0; j < n * 2 && k < n; j++) {
      const h = f => ((j + 1) * f + e * .317 + b * .1373) % 1, s = (b + h(.7548776662)) * BLOC; if (s >= LONG) continue;
      const q = TR[Math.floor(s / LONG * N) % N], c = j % 2 ? 1 : -1, ech = e0 + h(.414214) * (e1 - e0), d = de + Math.pow(h(.5698402909), 1.3) * (a - de), x = q.x + q.tz * d * c + h(.618034) - .5, z = q.z - q.tx * d * c + h(.381966) - .5, pr = pres(x, z);
      if ((pr && Math.abs(pr.d) < Math.min(de, 1.75 + P.r * ech * .35)) || MAISONS.some(K => Math.hypot(x - K.x, z - K.z) < 14) || Math.hypot(x - GUE.x, z - GUE.z) < GUE.demi * 1.2 || (x < -549 && z < 660)) continue;
      m4.compose(new THREE.Vector3(x, sol0(x, z) - .05, z), qa.setFromAxisAngle(Y, j * 2.39996), new THREE.Vector3(ech, ech, ech).multiplyScalar(P.ech)); im.setMatrixAt(k++, m4);
    }
    im.count = k; im.receiveShadow = true; im.castShadow = !/mousse|lichen/.test(id); im.computeBoundingSphere(); g.add(im); semees += k;
  });
  scene.add(g); return g;
}
function majFlore(s, tout) {
  const ici = Math.floor(s / BLOC), voulu = new Set(); for (let k = -2; k <= 4; k++) voulu.add(((ici + k) % NB + NB) % NB);
  for (const [b, g] of blocs) if (!voulu.has(b)) { scene.remove(g); g.children.forEach(m => { semees -= m.count; m.dispose(); }); blocs.delete(b); }
  for (const b of voulu) if (!blocs.has(b)) { blocs.set(b, semerBloc(b)); if (!tout) break; }
}
/* les grands arbres au loin : les photos prises au labo Plante 3D */
const ARBRES = { village: [['cocotier', 16, 1], ['frangipanier-rose', 8, 1.2], ['flamboyant', 15, 1], ['manguier', 20, 1]], jardins: [['frangipanier-blanc', 9, 1.2], ['bougainvillier', 8, 1.2], ['letchi', 18, 1]], paturages: [['tamarin-des-hauts', 16, 1.2], ['latanier-rouge', 22, 1]], etang: [['badamier', 12, 1], ['filao', 14, 1], ['palmiste-rouge', 11, 1]], cote: [['cocotier', 13, 1], ['filao', 9, 1], ['vacoa', 7, 1]], canne: [['canne-a-sucre', 6, 1.2], ['manguier', 18, .9]], verger: [['letchi', 9, 1], ['manguier', 10, 1], ['bananier', 7, 1], ['flamboyant', 14, 1]], hauts: [['fanjan', 7, 1.55], ['fanjan-male', 8, 1.4], ['tamarin-des-hauts', 12, 1.35], ['tan-rouge', 13, 1.2]], volcan: [['choca-vert', 12, 1]], ravine: [['fanjan', 7, 1.4], ['badamier', 14, 1], ['tan-rouge', 13, 1.1]] };
async function faireGrands() {
  const LO = window.KwFX_PLANTES_LOIN; if (!LO) return; const par = {};
  ZONES.forEach((z, zi) => ARBRES[z.id].forEach(([id, de, t], e) => {
    const debut = zi ? ZONES[zi - 1].fin : 0, lg = (Math.min(1, z.fin) - debut) * LONG, n = Math.round(lg / [12, 7, 4.5][QUALITE] / (id === 'canne-a-sucre' ? .35 : id === 'choca-vert' ? 3 : 1)), L = par[id] || (par[id] = []);
    for (let k = 0, m = 0; m < n && k < n * 6; k++) {
      const s = debut * LONG + (((k + 1) * .7548776662 + e * .31) % 1) * lg, q = TR[Math.floor(s / LONG * N) % N], cote = k % 2 ? 1 : -1, d = de + (((k + 1) * .5698402909) % 1) ** 1.4 * 45, x = q.x + q.tz * d * cote, zz = q.z - q.tx * d * cote, y = sol0(x, zz), pr = pres(x, zz);
      if ((pr && Math.abs(pr.d) < de - 1) || y < .5 || (x < -545 && zz < 660) || MAISONS.some(K => Math.hypot(x - K.x, zz - K.z) < 17) || Math.hypot(x - GUE.x, zz - GUE.z) < 14) continue;
      L.push([x, y - .1, zz, t * (.8 + (k * .381966 % 1) * .45), k * 2.39996]); m++;
    }
  }));
  for (const id in par) try { const C = await LO.charger({ THREE, renderer: R, url: './voisins/commun/arbres-loin/' + id }); lointain.push({ C, F: LO.foret({ THREE, scene, cliche: C, places: par[id], ombreSol: true }) }); } catch (e) { console.warn('photos', id, e.message); }
}
async function faireFanjans() {
  const K = window.KwFX_PLANTES, V = window.KwFX_PLANTES_RENDU; if (!K || !V || QUALITE === 0) return;
  const organes = await V.charger({ THREE, GLTFLoader, url: './voisins/flore3d-labo/modeles/lot4.glb' }), places = [.52, .56, .6, .64, .68];
  for (let i = 0; i < places.length; i++) {
    const P = K.naitre(K.especes.fanjan, { graine: 3 + i, altitude: 900 }); P.avancer(24 * 365 * (4 + i % 3 * 2));
    const q = TR[Math.round(places[i] * N) % N], cote = i % 2 ? 1 : -1, g = new THREE.Group(); g.position.set(q.x + q.tz * 4 * cote, 0, q.z - q.tx * 4 * cote); g.scale.setScalar(1.35); g.position.y = sol0(g.position.x, g.position.z) - .05; scene.add(g);
    fanjans.push({ g, v: V.creer({ THREE, scene: g, plante: P, organes, budget: 22000 }) });
    await new Promise(r => setTimeout(r));
  }
}
/* les bêtes : celles du Bestiaire et de la Basse-cour (dans la réserve), chacune dans son paysage */
const faune = [];
const BETES = [['village', 'poule-rousse', 6, 1.3, .02], ['village', 'merle-maurice', 4, 2.2, .02], ['village', 'monarque-africain', 6, 2.4, 1], ['jardins', 'vierge', 4, 2.8, .02], ['jardins', 'eurema', 10, 2.4, .9], ['jardins', 'monarque-africain', 5, 2.4, 1.1], ['paturages', 'vache', 8, 1, .02], ['paturages', 'chevre', 6, 1, .02], ['paturages', 'merle-maurice', 3, 2.2, .02], ['etang', 'canard-barbarie', 8, 1.3, .02], ['etang', 'paille-en-queue', 3, 1.6, 8], ['etang', 'papillon-pature', 6, 2.2, 1], ['cote', 'paille-en-queue', 6, 1.6, 7], ['cote', 'merle-maurice', 3, 2.2, .02], ['canne', 'chevre', 5, 1, .02], ['canne', 'eurema', 8, 2.4, .8], ['verger', 'poule-rousse', 8, 1.3, .02], ['verger', 'canard-barbarie', 4, 1.3, .02], ['verger', 'vache', 3, 1, .02], ['verger', 'papillon-pature', 8, 2.2, 1], ['hauts', 'tectec', 7, 3, .02], ['hauts', 'merle-pei', 5, 2.4, .02], ['hauts', 'vierge', 4, 2.8, .02], ['hauts', 'tangue', 4, 2.2, 0], ['volcan', 'tectec', 3, 3, .02], ['ravine', 'vierge', 3, 2.8, .02], ['ravine', 'salamide', 5, 2.2, 1], ['ravine', 'tangue', 3, 2.2, 0]];
async function faireFaune() {
  let n = 0;
  for (const [zid, id, nb, ech, haut] of BETES) for (let k = 0; k < nb; k++) {
    let a; try { a = await reserve.animal(id, { decalage: k * .7 + .2 }); } catch (e) { console.warn('bête', id, e.message); break; }
    const debut = zoneId(zid).debut, fin = Math.min(1, zoneId(zid).fin), u = TR[Math.floor((debut + (fin - debut) * ((k + .5 + (n % 7) * .06) / nb)) * N) % N], c = ++n % 2 ? 1 : -1;
    const gros = /chevre|vache/.test(id), vole = /papillon|eurema|salamide|paille/.test(id), d = gros ? 6 + n % 3 : vole ? 2 + (n * .414 % 1) * 2 : 1.3 + (n * .414 % 1) * .5, x = u.x + u.tz * d * c, z = u.z - u.tx * d * c, g = new THREE.Group();
    g.add(a.objet); g.scale.setScalar(ech); g.position.set(x, sol0(x, z) + haut, z); g.rotation.y = n * 2.39996; scene.add(g);
    for (const geste of ['pose', 'fouiller', 'debout']) if (a.gestes.includes(geste)) { a.geste(geste, 0); break; }
    if (/paille/.test(id)) a.geste('plane', 0);
    faune.push({ id, a, g, x, z, y: sol0(x, z) + haut, haut, cap: g.rotation.y, c, u, peur: 0, t: n, gros, vole });
  }
}
function majFaune(dt) {
  const c = C.centre();
  for (const b of faune) {
    const d = Math.hypot(b.g.position.x - c[0], b.g.position.z - c[2]); b.g.visible = d < (b.gros ? 110 : 65); if (d > 80 && !b.gros) continue; if (d > 130) continue;
    b.t += dt; const vole = b.vole, tangue = b.id === 'tangue';
    if (b.gros) { } else if (vole) { const r = /paille/.test(b.id) ? 9 : .8, x = b.x + Math.sin(b.t * .8 * (r > 1 ? .4 : 1)) * r, z = b.z + Math.cos(b.t * .57 * (r > 1 ? .55 : 1)) * r; b.g.rotation.y = Math.atan2(x - b.g.position.x, z - b.g.position.z); b.g.position.set(x, Math.max(sol0(x, z) + .3, b.y + Math.sin(b.t * 2.3) * .25), z); }
    else {
      if (d < (tangue ? 6 : 7) && !b.peur) { b.peur = 6; const g = b.a.gestes.includes('battement') ? 'battement' : 'marche'; if (b.a.gestes.includes(g)) b.a.geste(g, .15); }
      if (b.peur) {
        b.peur = Math.max(0, b.peur - dt); const vol = b.a.gestes.includes('battement'), ax = b.u.tz * b.c, az = -b.u.tx * b.c, v = vol ? 3.2 : .9;
        if (b.peur > 3) { b.g.position.x += ax * v * dt; b.g.position.z += az * v * dt; if (vol) b.g.position.y += 1.6 * dt; b.g.rotation.y = Math.atan2(ax, az); }
        if (!b.peur && d > 14) { b.g.position.set(b.x, b.y, b.z); b.g.rotation.y = b.cap; for (const g of ['pose', 'fouiller', 'debout']) if (b.a.gestes.includes(g)) { b.a.geste(g, .2); break; } } else if (!b.peur) b.peur = .5;
      }
      if (!b.a.gestes.includes('battement')) b.g.position.y = sol0(b.g.position.x, b.g.position.z);
    }
    if (d < 45) b.a.maj(dt);
  }
}
async function faireKaz() {
  for (const k of MAISONS) {
    const g = (await charger('./voisins/kwfx-kaz-labo/blender/' + k.f + '.glb')).scene;
    g.position.set(k.x, k.y + .06, k.z); g.rotation.y = k.cap; g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material && o.material.name === 'kw_herbe') o.visible = false; } }); scene.add(g);
    maisons.push(g); const pieces = []; g.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh) pieces.push(o); });
    if (!(k.decor && QUALITE === 0)) try { betes.push(await reserve.habiller(g, { promener: !k.decor })); } catch (e) { console.warn('kaz', e.message); }
    try { fondre(g, pieces); } catch (e) { console.warn('kaz réunie', e.message); }
  }
}

/* ---------------- la camionnette ---------------- */
const dansGue = (x, z) => Math.abs((x - GUE.x) * GUE.tx + (z - GUE.z) * GUE.tz) < GUE.demi && Math.abs((x - GUE.x) * GUE.tz - (z - GUE.z) * GUE.tx) < 6 && sol0(x, z) < GUE.niveau;
const VID = 'fourgonnette', MER_BORD = -549;
/* [paysage, place (0 à 1), côté, écart au chemin (m), véhicule] : garés au bord, on passe devant */
const GARES = [['cote', .2, -1, 6.5, 'kano'], ['cote', .7, 1, 6, 'sorbe'], ['village', .25, 1, 6.5, 'kamion-bar'], ['village', .4, -1, 6, 'charrette'], ['village', .75, 1, 5.5, 'moto-trail'], ['canne', .2, -1, 7, 'traktor-kann'], ['canne', .8, 1, 7, 'charrette'], ['jardins', .25, 1, 6, 'bashe'], ['paturages', .3, -1, 7, 'traktor'], ['paturages', .8, 1, 8, 'timiz'], ['volcan', .72, -1, 7, 'franchisseur']];
const gares = [];
/* une maison a des centaines de petites pièces : on réunit celles qui ont la même matière, pour bien moins de dessins à chaque image.
   Les pièces que « habiller » a cachées ou retirées restent comme elles sont ; l'aspect ne change pas. */
function fondre(g, pieces) {
  g.updateWorldMatrix(true, true); const inv = g.matrixWorld.clone().invert(), lots = new Map(), m = new THREE.Matrix4();
  for (const o of pieces) {
    let p = o; while (p && p !== g && p.visible) p = p.parent; const G = o.geometry;
    if (p !== g || !G.attributes.position || Array.isArray(o.material) || Object.keys(G.morphAttributes).length || m.multiplyMatrices(inv, o.matrixWorld).determinant() <= 0) continue;
    const C2 = new THREE.BufferGeometry();
    for (const nom of Object.keys(G.attributes).sort()) { const a = G.attributes[nom], t = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) t[i * a.itemSize + j] = a.getComponent(i, j); C2.setAttribute(nom, new THREE.BufferAttribute(t, a.itemSize)); }
    C2.setIndex(G.index ? Array.from(G.index.array) : Array.from({ length: G.attributes.position.count }, (_, i) => i)); C2.applyMatrix4(m);
    const cle = o.material.uuid + '|' + Object.keys(C2.attributes).map(n => n + C2.attributes[n].itemSize); if (!lots.has(cle)) lots.set(cle, []); lots.get(cle).push([o, C2]);
  }
  for (const L of lots.values()) {
    if (L.length < 2) continue; const G = mergeGeometries(L.map(x => x[1])); if (!G) continue;
    const f = new THREE.Mesh(G, L[0][0].material); f.castShadow = f.receiveShadow = true; g.add(f);
    for (const [o] of L) o.layers.set(31);
  }
}
function garer() {
  let n = 0;
  for (const [zid, k, c, d, id] of GARES) {
    const q = TR[Math.round(milieu(zid, k) * N) % N], x = q.x + q.tz * d * c, z = q.z - q.tx * d * c;
    try { Parc.ajouter(id, { x, z, y: sol0(x, z), cap: Math.atan2(q.tx, q.tz) + (n++ % 2 ? .25 : -.2), bequille: 1 }); gares.push({ x, z, r: /moto|sorbe|kano/.test(id) ? .9 : /timiz|kamion|traktor|charrette/.test(id) ? 2.2 : 1.7 }); } catch (e) { console.warn('garé', id, e.message); }
  }
}
let KV, Parc, van, C, toit = null;
const monde = {
  sol(x, z, o) {
    const e = .25; o.y = sol(x, z); const eau = dansGue(x, z); const gx = (sol0(x + e, z) - sol0(x - e, z)) / (2 * e), gz = (sol0(x, z + e) - sol0(x, z - e)) / (2 * e), n = Math.hypot(gx, 1, gz);
    o.nx = -gx / n; o.ny = 1 / n; o.nz = -gz / n; const boue = U.uPluie.value; o.mu = .72 - boue * .24 - (eau ? .12 : 0); o.freine = .03 + boue * .015 + (eau ? .06 : 0); o.mou = 1;
  },
  heurts(x, z, r) {
    const L = [];
    for (const k of MAISONS) if (Math.hypot(x - k.x, z - k.z) < r + 8) L.push({ x: k.x, z: k.z, r: 4.6 });
    for (const g of gares) if (Math.hypot(x - g.x, z - g.z) < r + 6) L.push(g);
    /* le bord du lagon : on ne roule pas dans la mer */
    if (z < 660 && x < -535) L.push({ x: MER_BORD - 40, z, r: 40 });
    return L;
  }
};
async function faireVan() {
  const KK = window.KwFX_VEHICULES, M = await KK.charger({ THREE, GLTFLoader, base: './voisins/vehicules-labo/modeles/', ids: [...new Set([VID, ...GARES.map(g => g[4])])] });
  KV = KK; Parc = KK.creer({ THREE, scene, modeles: M, qualite: QUALITE });
  const i = Math.round((+Q.get('depart') || .09) * N) % N, q = TR[i], cap = Math.atan2(q.tx, q.tz);
  van = Parc.ajouter(VID, { x: q.x, z: q.z, cap, couleur: 'letchi', toit: 'zoizo', niveau: 'pres' });
  C = window.KwFX_CONDUITE.voiture({ id: VID, monde, x: q.x, z: q.z, cap, aide: 1 }); C.poser(van, THREE.Quaternion);
}
/* les letchis : ceux du Potager, en tas sur le toit puis devant la porte */
async function faireLetchis() {
  const p = await reserve.piece('letchi'), geo = p.geometrie({ mur: 1, leger: true }), taille = p.info.taille.map(v => v * 2.4);
  const tas = (n, o) => { const m = new THREE.InstancedMesh(geo, p.matiere, n), P = window.KwFX_RESERVE.disposer(n, Object.assign({ taille, pose: 'couche' }, o)), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    P.forEach((a, i) => { q.setFromEuler(e.set(a.penche, a.cap, a.roule)); M4.compose(new THREE.Vector3(...a.p), q, new THREE.Vector3(1, 1, 1).multiplyScalar(2.4 * a.s)); m.setMatrixAt(i, M4); }); m.castShadow = true; return m; };
  const c = KV.cotes(VID);
  toit = new THREE.Group(); const sur = tas(150, { x: 0, y: c.hauteur - .02, z: -c.longueur * .1, rx: c.largeur * .3, rz: c.longueur * .22 }); toit.add(sur); scene.add(toit); toit.userData.tas = sur;
  KAZ.forEach(k => { k.tas = tas(70, { x: 0, y: 0, z: 0, rx: .42, rz: .32 }); k.tas.position.set(k.porte[0], sol0(...k.porte), k.porte[1]); k.tas.visible = false; scene.add(k.tas); });
}

/* ---------------- les éclaboussures et la pluie ---------------- */
/* la même eau que dans le dessin du chemin : où sont les flaques, pour savoir quand une roue y entre */
const fr = x => x - Math.floor(x), h21 = (x, y) => fr(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
const bruitJS = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (h21(i, j) * (1 - a) + h21(i + 1, j) * a) * (1 - b) + (h21(i, j + 1) * (1 - a) + h21(i + 1, j + 1) * a) * b; };
function dansFlaque(x, z) { const p = pres(x, z); if (!p || Math.abs(p.d) > 2) return false; const basse = bruitJS(x * .55, z * .55) * .7 + bruitJS(x * 1.9, z * 1.9) * .3 - lireOrn(p) * .22 - .11 * Math.exp(-(((Math.abs(p.d) - .82) * 2.6) ** 2)); return basse < (.25 + U.uPluie.value * .14); }
const rond = (() => { const n = 32, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - 15.5, y - 15.5) / 15.5, k = (y * n + x) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = 255 * (1 - lisse(.55, 1, r)); } const t = new THREE.DataTexture(d, n, n); t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
/* un jet de grains : chacun a sa taille, grossit ou retombe */
function jet(NE, couleur, opacite, gravite, duree) {
  const P = new Float32Array(NE * 3).fill(-99), T = new Float32Array(NE), A = new Float32Array(NE), V = []; for (let i = 0; i < NE; i++) V.push({ t: 9, x: 0, y: -99, z: 0 }); let n = 0;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('kT', new THREE.BufferAttribute(T, 1)); g.setAttribute('kA', new THREE.BufferAttribute(A, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { carte: { value: rond }, c: { value: new THREE.Color(couleur) }, px: { value: 800 } },
    vertexShader: 'attribute float kT,kA; uniform float px; varying float a; void main(){ a=kA; vec4 q=modelViewMatrix*vec4(position,1.); gl_PointSize=min(64., kT*px/max(.5,-q.z)); gl_Position=projectionMatrix*q; }',
    fragmentShader: 'uniform sampler2D carte; uniform vec3 c; varying float a; void main(){ float k=texture2D(carte,gl_PointCoord).a*a; if(k<.02) discard; gl_FragColor=vec4(c,k);\n#include <colorspace_fragment>\n }' });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  return {
    mat: m, vivants: () => { let k = 0, mx = 0; for (let i = 0; i < NE; i++) if (A[i] > .05) { k++; mx = Math.max(mx, P[i * 3 + 1] - sol0(P[i * 3], P[i * 3 + 2])); } return [k, +mx.toFixed(2), m.uniforms.px.value]; },
    lancer(x, y, z, vx, vy, vz, taille, grossit) { const o = V[n = (n + 1) % NE]; o.x = x; o.y = y; o.z = z; o.vx = vx; o.vy = vy; o.vz = vz; o.s = taille; o.g = grossit || 0; o.t = 0; },
    maj(dt) { for (let i = 0; i < NE; i++) { const o = V[i]; o.t += dt; const u = o.t / duree; if (u < 1) { o.vy -= gravite * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.y < sol0(o.x, o.z)) o.t = duree; } const on = o.t < duree, k = i * 3; P[k] = o.x; P[k + 1] = on ? o.y : -99; P[k + 2] = o.z; T[i] = on ? o.s * (1 + o.g * u) : 0; A[i] = on ? opacite * (1 - u * u) : 0; } g.attributes.position.needsUpdate = g.attributes.kT.needsUpdate = g.attributes.kA.needsUpdate = true; }
  };
}
const MOTTES = jet(QUALITE === 0 ? 500 : 1800, 0x6b3a1c, 1, 9.81, 1.2), GERBES = jet(QUALITE === 0 ? 450 : 1500, 0xb59a80, .6, 9, .75), BRUINE = jet(QUALITE === 0 ? 80 : 220, 0xa98d76, .13, .5, 1.1);
/* ce qu'une roue soulève : des mottes de boue ; dans une flaque, une gerbe d'eau de chaque côté */
function eclabousser(r, i, dt) {
  const v = C.etat.v; if (v < 1) return; const x = r.px, z = r.pz, y = sol(x, z) + .1, vx = C.v[0], vz = C.v[2], n = Math.hypot(vx, vz) || 1, ax = vx / n, az = vz / n, cote = r.x >= 0 ? 1 : -1, lx = az * cote, lz = -ax * cote, eau = dansFlaque(x, z), arriere = r.z < 0;
  let q = dt * v * (arriere ? 26 : 10); q = Math.floor(q) + (hasard() < q % 1 ? 1 : 0);
  for (let k = 0; k < q; k++) { const f = hasard(), l = .6 + hasard() * 2.4; MOTTES.lancer(x - ax * .2 + lx * .08, y, z - az * .2 + lz * .08, vx * (.25 + f * .3) + lx * l, 1.6 + hasard() * 3, vz * (.25 + f * .3) + lz * l, .045 + hasard() * hasard() * .13); }
  if (eau) { let w = dt * v * 55; w = Math.floor(w) + (hasard() < w % 1 ? 1 : 0); for (let k = 0; k < w; k++) { const f = hasard(), l = .8 + hasard() * v * .45; GERBES.lancer(x + lx * .12, y, z + lz * .12, vx * (.35 + f * .35) + lx * l, .8 + hasard() * v * .5, vz * (.35 + f * .35) + lz * l, .04 + hasard() * .09, .6); }
    SON.coup('plouf', borne(v / 9, .15, .5), 1.1 + hasard() * .4, .9); }
  if (arriere && hasard() < dt * v * 3) BRUINE.lancer(x - ax * .5, y + .1, z - az * .5, vx * .15 + lx * .4, .5, vz * .15 + lz * .4, .25, 2);
}
const NP = 1400, PL = new Float32Array(NP * 6), gP = new THREE.BufferGeometry(); gP.setAttribute('position', new THREE.BufferAttribute(PL, 3));
for (let i = 0; i < NP; i++) { const x = ((i * .7548776662) % 1 - .5) * 34, z = ((i * .5698402909) % 1 - .5) * 34, y = ((i * .6180339887) % 1) * 12; PL.set([x, y, z, x + .05, y + .8, z], i * 6); }
const pluie = new THREE.LineSegments(gP, new THREE.LineBasicMaterial({ color: 0xe4f0fb, transparent: true, opacity: .35, depthWrite: false })); pluie.visible = false; pluie.frustumCulled = false; scene.add(pluie);

/* ---------------- le paysage qu'on traverse, et ce qui touche l'écran ---------------- */
let vitre = null, essuie = null, poste = null;
function paysage(dt) {
  const zi = zoneDe(J.s); if (zi !== J.zone) { J.zone = zi; if (J.arret <= 0) { $('carte').innerHTML = '<b>' + ZONES[zi].nom + '</b><br><span>' + ZONES[zi].dit + '</span>'; $('carte').classList.add('vu'); J.montre = 7; } }
  if (J.montre > 0) { J.montre -= dt; if (J.montre <= 0 && J.arret <= 0) $('carte').classList.remove('vu'); }
  const f = scene.fog, e = meteo.etat(), vise = ZONES[zi].brume * (1 + e.brume * 5 + e.n.pluie * 1.6), k = 1 - Math.exp(-dt * .8); if (f.isFogExp2) f.density += (vise - f.density) * k; else f.far += (.9 / vise - f.far) * k;
}
/* la vitre (labo Vitre) : chaque effet a sa cause sur le chemin */
function ecran(dt) {
  const v = C.etat.v, gue = dansGue(C.p[0], C.p[2]); J.tBoue = (J.tBoue || 0) - dt;
  if (gue && !J.auGue) { SON.coup('gue', .9); if (vitre) { vitre.arroser(220, { pluie: 1, vent: 0 }); vitre.pluie(1); } }
  if (!gue && J.auGue) J.seche = 4; J.auGue = gue;
  if (J.seche > 0) J.seche -= dt;
  if (v > 3 && !gue && J.tBoue <= 0 && !/cote|volcan|village/.test(ZONES[J.zone].id) && dansFlaque(C.p[0] + C.v[0] * .2, C.p[2] + C.v[2] * .2)) { J.tBoue = 3.2 + hasard() * 4; SON.coup('splat', .55, .9 + hasard() * .25); if (vitre) { if (ZONES[J.zone].id === 'ravine' || hasard() < .25) vitre.arroser(50, { pluie: .8 }); else vitre.boue(.35 + Math.min(.6, v / 16)); } }
  if (vitre) vitre.pluie(J.pluie ? Math.min(1, .2 + meteo.etat().n.pluie) : gue ? 1 : J.seche > 0 ? J.seche * .12 : 0, { vent: -C.commande.volant * .5 });
}
function ambiances() {
  const z = ZONES[J.zone || 0].id, d = Math.hypot(C.p[0] - GUE.x, C.p[2] - GUE.z);
  return { cote: z === 'cote' ? .8 : 0, canne: z === 'canne' ? .7 : z === 'village' ? .2 : 0, foret: z === 'hauts' ? .65 : z === 'jardins' || z === 'etang' ? .45 : z === 'verger' ? .45 : z === 'ravine' || z === 'paturages' ? .3 : 0, volcan: z === 'volcan' ? .75 : 0, cascade: Math.max(0, 1 - d / 90) * .9 };
}

/* ---------------- la tournée ---------------- */
let meteo = null, lumiereBeau = 0, tCiel = 9, cielVu = '';
const J = { pret: false, auto: true, bloque: 0, degage: 0, arriere: false, touche: 0, cible: 0, arret: 0, livres: 0, gaz: 0, volant: 0, frein: 0, doigt: null, lache: 0, pluie: false };
const reste = () => { const p = pres(C.p[0], C.p[2]); if (!p) return null; return ((KAZ[J.cible].s0 - p.s) % LONG + LONG) % LONG; };
/* le ciel suit la météo : la pluie, le sol qui se mouille puis sèche, la lumière, les éclairs */
function ciel(dt) {
  const e = meteo.maj(dt); lumiereBeau = Math.max(lumiereBeau, e.lumiere);
  J.pluie = e.pluie > .5; pluie.visible = e.pluie > .2; U.uPluie.value = e.sol;
  $('eclair').style.opacity = (e.eclair * .6).toFixed(2);
  tCiel += dt; if (chaine && tCiel > 1) { const nu = Math.round((.2 + .75 * e.nuages) * 10) / 10, lu = Math.round(e.lumiere / lumiereBeau * 10) / 10, so = Math.round(e.sol * 5) / 5, cle = nu + '|' + lu + '|' + so; if (cle !== cielVu) { cielVu = cle; tCiel = 0; chaine.regler({ nuages: nu, exposition: .34 * (.55 + .45 * lu) }); chaine.mouiller(so * .8, { solY: 0 }); } }
}
function piloter(dt) {
  ciel(dt);
  const q = C.commande, e = C.etat, p = pres(C.p[0], C.p[2]), cap = C.cap();
  poste.pas(dt); q.marche = !J.auto && J.arriere ? -1 : 1;
  if (J.arret > 0) { J.arret -= dt; q.gaz = 0; q.frein = 1; q.volant = 0; if (J.arret <= 0) { $('carte').classList.remove('vu'); KAZ[J.cible].tas.visible = true; J.cible = (J.cible + 1) % KAZ.length; toit.userData.tas.count = 150; KAZ[J.cible].tas.visible = false; } return; }
  if (J.auto) {
    let cx, cz; if (p) { const a = TR[(p.i + Math.round(6.5 / LONG * N)) % N]; cx = a.x; cz = a.z; } else { let m = 1e9; for (let ti = 0; ti < N; ti += 8) { const a = TR[ti], d = (a.x - C.p[0]) ** 2 + (a.z - C.p[2]) ** 2; if (d < m) { m = d; cx = a.x; cz = a.z; } } }
    const ecart = angle(Math.atan2(cx - C.p[0], cz - C.p[2]) - cap), r = reste(), vise = Math.min(r != null && r < 45 ? Math.max(.9, r * .22) : 9.5, 9.5 - Math.abs(ecart) * 7);
    q.volant = borne(ecart * 2.2, -1, 1); q.gaz = e.v < vise ? borne((vise - e.v) * .5, 0, .85) : 0; q.frein = e.v > vise + 1 ? .55 : 0;
    /* coincé contre un obstacle : on recule en braquant de l'autre côté, puis on repart */
    J.bloque = e.v < .5 && J.degage <= 0 ? J.bloque + dt : 0; if (J.bloque > 1.5) { J.degage = 1.8; J.bloque = 0; }
    if (J.degage > 0) { J.degage -= dt; q.marche = -1; q.volant = -borne(ecart * 2.2, -1, 1); q.gaz = 0; q.frein = .45; }
  } else if (J.arriere) { q.volant = J.volant; q.gaz = J.frein; q.frein = J.gaz * .5; } /* en marche arrière, la boîte lit les pédales à l'envers */
  else {
    q.volant = J.volant; q.gaz = J.gaz * .8; q.frein = J.frein;
    /* l'aide au volant : lâché, la camionnette suit le chemin ; tourné à fond, on fait ce qu'on veut. Hors du chemin elle ralentit et revient. */
    let cx, cz; const loin = !p || Math.abs(p.d) > 3.5, devant = Math.round((5 + e.v * .6) / LONG * N);
    if (p) { const a = TR[(p.i + devant) % N]; cx = a.x; cz = a.z; } else { let m = 1e18, b = 0; for (let ti = 0; ti < N; ti += 4) { const a = TR[ti], d = (a.x - C.p[0]) ** 2 + (a.z - C.p[2]) ** 2; if (d < m) { m = d; b = ti; } } const a = TR[(b + devant) % N]; cx = a.x; cz = a.z; }
    const ecart = angle(Math.atan2(cx - C.p[0], cz - C.p[2]) - cap), libre = Math.abs(J.volant);
    if (e.v > .4 && (loin || Math.abs(ecart) < 1.9)) { const aide = (loin ? 1 : .9) * Math.max(0, 1 - libre * (loin ? .6 : 1)); q.volant = borne(J.volant * (1 - aide) + borne(ecart * 2.2, -1, 1) * aide, -1, 1); }
    /* le pied levé dans les virages serrés et hors du chemin */
    const limite = loin ? 5 : Math.max(5.5, 10.5 - Math.abs(ecart) * 8); if (libre < .5 && e.v > limite) { q.gaz = 0; q.frein = Math.max(q.frein, Math.min(.5, (e.v - limite) * .2)); }
  }
  const r = reste();
  if (r != null && (r < 1.6 || r > LONG - 1.2) && e.v < 2.2 && J.cible != null) {
    SON.coup('klaxon', .4); setTimeout(() => { SON.coup('ferme', .55); SON.coup('letchi', .8); }, 700);
    const k = KAZ[J.cible]; J.arret = 5; J.livres++; k.tas.visible = true; toit.userData.tas.count = 40; J.montre = 0;
    $('carte').innerHTML = '<b>Merci ! Les letchis sont chez ' + k.qui + '.</b><br><span>' + k.fiche[0] + '. ' + k.fiche[1] + '</span>'; $('carte').classList.add('vu');
  }
}
let vueA = 0, vueH = 0, modeVue = false, glisse = null;
function tournerVue(oui) { modeVue = oui; if (!oui) { vueA = 0; vueH = 0; glisse = null; } const b = $('vue'); b.textContent = oui ? 'Revenir derrière' : 'Tourner la vue'; b.setAttribute('aria-pressed', String(oui)); }
const oeil = new THREE.Vector3(), vise = new THREE.Vector3(); let neuve = true, capC = 0, tour = 0, merV = 0; const visee = new THREE.Vector3(), vTmp = new THREE.Vector3(), montre = new THREE.Vector3(), vers = new THREE.Vector3(), regard = new THREE.Vector3();
function cadrer(dt) {
  const c = C.centre(), cap = C.cap(), haut = cam.aspect < 1, d = haut ? 22 : 18, h = haut ? 13 : 9;
  /* la caméra se place dans l'axe du chemin devant la camionnette et vise ce chemin : on voit ses deux bords, même dans les virages */
  const a = TR[Math.round((J.s + 16) / LONG * N) % N], surChemin = !J.arriere && Math.hypot(a.x - c[0], a.z - c[2]) < 30;
  let route = surChemin ? Math.atan2(a.x - c[0], a.z - c[2]) : cap; if (Math.abs(angle(route - cap)) > 1.6) route = cap;
  if (neuve) capC = route; else capC += angle(route - capC) * (1 - Math.exp(-dt * 2.2));
  const av = capC + vueA, libre = Math.min(1, Math.abs(vueA) * 1.5 + Math.abs(vueH) / 4), derriere = 1 - libre;
  const x = c[0] - Math.sin(av) * d, z = c[2] - Math.cos(av) * d, y = Math.max(c[1] + h + vueH, sol0(x, z) + .9);
  if (neuve) { oeil.set(x, y, z); } else { const k = 1 - Math.exp(-dt * 8); oeil.x += (x - oeil.x) * k; oeil.y += (y - oeil.y) * k; oeil.z += (z - oeil.z) * k; }
  oeil.y = Math.max(oeil.y, sol0(oeil.x, oeil.z) + .9);
  merV += ((J.zone === 0 ? (cam.aspect < 1 ? .25 : .65) : 0) - merV) * Math.min(1, dt * .8); /* sur le littoral, on regarde un peu vers le lagon */
  const devant = surChemin && Math.abs(angle(Math.atan2(a.x - c[0], a.z - c[2]) - cap)) <= 1.6 ? .6 : 0, ax = devant ? (a.x - c[0]) * devant : Math.sin(cap) * 2.2, az = devant ? (a.z - c[2]) * devant : Math.cos(cap) * 2.2;
  if (neuve) visee.set(ax, 0, az); else visee.lerp(vTmp.set(ax, 0, az), 1 - Math.exp(-dt * 3));
  neuve = false; vise.set(c[0] + visee.x * derriere - merV * 7 * derriere, c[1] + 1, c[2] + visee.z * derriere); /* à la livraison, le regard se tourne vers la kaz */
  if (J.arret > 0) { const k = KAZ[J.cible], dx = k.porte[0] - k.x, dz = k.porte[1] - k.z, n = Math.hypot(dx, dz), a = cam.aspect < 1 ? 24 : 16; montre.set(k.porte[0] + dx / n * a + dz / n * 3, 0, k.porte[1] + dz / n * a - dx / n * 3); montre.y = sol0(montre.x, montre.z) + 7.5; vers.set(k.x * .7 + k.porte[0] * .3, k.y + 1.8, k.z * .7 + k.porte[1] * .3); tour += (1 - tour) * (1 - Math.exp(-dt * 2.2)); } else tour *= Math.exp(-dt * 2.6);
  cam.position.lerpVectors(oeil, montre, tour); cam.position.x += merV * 7 * (1 - tour) * derriere; cam.position.y += merV * 2.5 * (1 - tour) * derriere; vers.lengthSq() || vers.copy(vise); regard.lerpVectors(vise, vers, tour); cam.lookAt(regard);
}
let tOrn = 0;
function pas(dt) {
  if (!J.pret) return; U.uT.value += dt;
  piloter(dt); C.pas(dt); C.poser(van, THREE.Quaternion);
  const ici = pres(C.p[0], C.p[2]); if (ici) J.s = ((ici.s % LONG) + LONG) % LONG; fenetre(J.s); majFlore(J.s); paysage(dt); ecran(dt);
  for (const r of C.roues) {
    if (!r.sol) continue; graver(r.px, r.pz, (r.l || .2) * 1.25, borne(.6 + (r.glis || 0) * .3 + U.uPluie.value * .2, 0, 1), C.t);
    eclabousser(r, 0, dt);
  }
  tOrn += dt; if (ornSale && tOrn > .033) { orn.needsUpdate = true; ornSale = false; tOrn = 0; }
  if (toit) { toit.position.set(van.x, van.y, van.z); if (van.quat) toit.quaternion.copy(van.quat); else toit.rotation.set(0, van.cap, 0); }
  cadrer(dt); MOTTES.maj(dt); GERBES.maj(dt); BRUINE.maj(dt); SON.maj(C.etat.v, C.commande.gaz, J.pluie, ambiances());
  if (pluie.visible) { const w = meteo.etat(); pluie.material.opacity = .4 + .45 * Math.min(1, w.n.pluie); gP.setDrawRange(0, 2 * Math.round(NP * borne(w.n.pluie, .15, 1))); pluie.rotation.z = borne(w.rafale / 260, 0, .3); for (let i = 0; i < NP; i++) { const k = i * 6; let y = PL[k + 1] - dt * 11; if (y < 0) y += 12; PL[k + 1] = y; PL[k + 4] = y + .8; } gP.attributes.position.needsUpdate = true; const px = (cam.position.x + regard.x) / 2, pz = (cam.position.z + regard.z) / 2; pluie.position.set(px, sol0(px, pz), pz); }
  for (const b of betes) b.maj(dt);
  majFaune(dt);
  const r = reste(); $('distance').textContent = J.arret > 0 ? 'Livré' : r == null ? 'Rejoins le chemin' : KAZ[J.cible].qui.split(',')[0] + ' : ' + (r > 950 ? (r / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(r / 5) * 5 + ' m');
}
function image(dt) {
  if (!J.pret) return;
  for (const t of chemins) { const b = t.pres.boundingSphere, d = cam.position.distanceTo(b.center) - b.radius; t.mesh.visible = d < 230; t.mesh.geometry = d > 60 ? t.loin : t.pres; }
  for (const g of maisons) g.visible = cam.position.distanceTo(g.position) < 130; /* au-delà, la brume les couvre */
  Parc.maj(dt, cam); if (cascade) cascade.maj(U.uT.value, 0);
  for (const l of lointain) l.F.maj(dt, cam, { soleil: soleilV(), vent: 1 + meteo.etat().rafale / 30 }); for (const f of fanjans) f.v.maj(dt, cam);
  if (chaine) { chaine.mise(cam.position.distanceTo(regard)); chaine.cadrer(regard, 42); chaine.maj(dt); chaine.rendre(); } else R.render(scene, cam);
  if (poste) poste.dessiner(C.commande.volant);
  if (essuie) essuie.maj(dt, meteo.etat().pluie, !!J.auGue || J.seche > 0);
  if (vitre) vitre.rendre(dt);
}
const sv = new THREE.Vector3(.45, .62, .5).normalize(); let soleil = null;
function soleilV() { if (soleil) sv.copy(soleil.position).sub(soleil.target.position).normalize(); return [sv.x, sv.y, sv.z]; }

function taille() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); MOTTES.mat.uniforms.px.value = GERBES.mat.uniforms.px.value = BRUINE.mat.uniforms.px.value = h * R.getPixelRatio() * 1.6; cam.aspect = w / h; cam.fov = w < h ? borne(2 * Math.atan(Math.tan(18 * Math.PI / 180) / cam.aspect) * 180 / Math.PI, 40, 54) : 36; cam.updateProjectionMatrix(); }
function commandes() {
  const d = $('c3'); let x0 = 0;
  addEventListener('pointerdown', () => { SON.eveiller(); meteo.eveiller(); }, { capture: true }); addEventListener('keydown', () => { SON.eveiller(); meteo.eveiller(); });
  $('son').onclick = () => { const oui = SON.basculer(); meteo.son(oui); $('son').textContent = oui ? 'Son : oui' : 'Son : non'; $('son').dataset.dit = '1'; };
  $('vue').onclick = () => tournerVue(!modeVue); d.addEventListener('contextmenu', e => e.preventDefault());
  /* sur le paysage, le doigt ne fait que tourner la vue ; on conduit avec le volant et les pédales */
  d.addEventListener('pointerdown', e => { if (!modeVue && e.button !== 2) return; e.preventDefault(); if (!modeVue) tournerVue(true); glisse = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { d.setPointerCapture(e.pointerId); } catch (_) {} });
  d.addEventListener('pointermove', e => { if (!glisse || e.pointerId !== glisse.id) return; vueA -= (e.clientX - glisse.x) * .008; vueA = angle(vueA); vueH = borne(vueH + (e.clientY - glisse.y) * .03, -3.5, 9); glisse.x = e.clientX; glisse.y = e.clientY; });
  const fin = e => { if (glisse && e.pointerId === glisse.id) glisse = null; };
  d.addEventListener('pointerup', fin); d.addEventListener('pointercancel', fin);
  poste = creerCommandes(J, { klaxon: () => SON.coup('klaxon', .7, 1, .5) });
  $('pluie').onclick = () => meteo.suivant();
}

async function demarrer() {
  const dire = t => { $('voile').textContent = t; };
  meteo = creerMeteo((n, auto) => { const b = $('pluie'); b.textContent = (auto ? '⟳ ' : '') + n; b.setAttribute('aria-label', 'Météo : ' + n + (auto ? ', automatique' : '')); });
  taille(); addEventListener('resize', taille); commandes();
  if (window.KwFX_VITRE) vitre = window.KwFX_VITRE.creer({ source: R.domElement, zIndex: 1, auto: false });
  try { essuie = await creerEssuie({ avant: $('pluie'), vitre: () => vitre, son: T => SON.essuie(T) }); } catch (e) { console.warn('essuie-glaces', e); }
  if (window.KwFX_CHAINE) chaine = window.KwFX_CHAINE.creer({ THREE, renderer: R, scene, camera: cam, Sky, heure: 16.7, sol: false, nuages: .35, profil: ['bas', 'moyen', 'haut'][QUALITE], exposition: .34, image: { flou: .2, mouvement: .15, rayons: .5, reflets: false } });
  if (chaine) scene.traverse(o => { if (o.isDirectionalLight && !soleil) soleil = o; });
  else { scene.background = new THREE.Color(0x9fc0d8); scene.add(new THREE.HemisphereLight(0xdfeaf5, 0x304020, 1.6)); soleil = new THREE.DirectionalLight(0xfff0d8, 2.4); soleil.position.set(30, 45, 25); scene.add(soleil, soleil.target); }
  scene.fog = scene.fog || new THREE.FogExp2(0xa9bfc4, .012);
  if (scene.fog.isFog) { scene.fog.near = 14; scene.fog.far = 130; } else scene.fog.density = .017;
  dire('Le tour de l’île…'); faireTerrain(); faireChemin(); faireEaux();
  dire('La camionnette…'); await faireVan();
  dire('Les plantes des labos…'); await faireFlore(); dire('Les bêtes du Bestiaire…'); await faireFaune();
  dire('Les letchis et les kaz…'); await faireLetchis(); await faireKaz();
  dire('Les grands arbres…'); await faireGrands(); await faireFanjans();
  garer();
  J.pret = true; J.s = pres(C.p[0], C.p[2]).s; J.zone = zoneDe(J.s); majFlore(J.s, true); pas(.001); image(.001); $('voile').hidden = true;
  if (!PAUSE) { let t0 = performance.now(); R.setAnimationLoop(t => { const dt = Math.min(.066, Math.max(.001, (t - t0) / 1000)); t0 = t; if (document.hidden) return; pas(dt); image(dt); }); }
}
window.KwTourneePei = { zones: () => ZONES.map(z => [z.id, z.debut, Math.min(1, z.fin)]), gares: () => gares.length, aller: u => { const i = Math.round(u * N) % N, q = TR[i]; C.placer(q.x, q.z, Math.atan2(q.tx, q.tz), 6); C.poser(van, THREE.Quaternion); J.s = q.s; J.zone = zoneDe(q.s); merV = J.zone === 0 ? (cam.aspect < 1 ? .25 : .65) : 0; neuve = true; neuf = null; J.arret = 0; J.cible = KAZ.findIndex(k => k.s0 > q.s); if (J.cible < 0) J.cible = 0; fenetre(J.s); majFlore(J.s, true); },
  voirBete: id => { const b = faune.find(x => x.id === id); if (!b) return false; const p = b.g.position; cam.position.set(p.x - b.u.tz * b.c * 2.2 + .8, p.y + 1.2, p.z + b.u.tx * b.c * 2.2 + .8); cam.lookAt(p.x, p.y + .2, p.z); if (foret) foret.maj(cam, .1, { force: true }); b.a.maj(.1); R.render(scene, cam); return true; },
  jets: () => [MOTTES, GERBES, BRUINE].map(j => j.vivants()), son: () => SON.etat(), etat: () => ({ pret: J.pret, v: C && C.etat.v, x: C && C.p[0], z: C && C.p[2], y: C && C.p[1], reste: C && reste(), livres: J.livres, appels: R.info.render.calls, triangles: R.info.render.triangles, fanjans: fanjans.length, plantes: semees, longueur: Math.round(LONG), zone: ZONES[J.zone || 0].id, gue: !!J.auGue, boue: vitre && vitre.boueRestante(), betes: faune.length, ornieres: ORN.reduce((a, b) => a + (b > 40 ? 1 : 0), 0), camSol: cam.position.y - sol0(cam.position.x, cam.position.z) }),
  diag: () => { let m = 1e18; for (let i = 0; i < N; i++) m = Math.min(m, (TR[i].x - C.p[0]) ** 2 + (TR[i].z - C.p[2]) ** 2); return { ecart: Math.sqrt(m), v: C.etat.v, x: C.p[0], z: C.p[2], zone: ZONES[J.zone || 0].id, arret: J.arret > 0 }; },
  commander: c => { J.auto = false; J.gaz = c.gaz || 0; J.frein = c.frein || 0; J.volant = c.volant || 0; J.touche = 0; },
  avancer: (n, dt) => { for (let i = 0; i < n; i++) pas(dt || 1 / 30); }, dessiner: (dt) => image(dt || .033), pluie: () => meteo.choisir('averse'), meteo: id => meteo.choisir(id), temps: () => meteo.etat(), essuie: () => essuie && essuie.etat(), image: dt => image(dt || .033) };
demarrer().catch(e => { console.error(e); $('voile').hidden = false; $('voile').textContent = 'La tournée n’a pas pu s’ouvrir : ' + e.message; });
