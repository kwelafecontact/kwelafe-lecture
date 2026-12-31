// Labo « La ville vue du ciel » (31 décembre 2026) : la méthode KwFX Horizon de Papang, seule, sur trois vraies villes. On enlève et on remet les bâtiments, les arbres, les ombres
// et les nuages pour voir ce que chacun apporte et ce qu'il pèse. Outil du Directeur d'effets, pas un jeu : rien n'est enregistré.
// Le relief, les fiches, les arbres et leur dessin sont les fichiers de Papang eux-mêmes (../papang-aujourdhui/) : une seule version de tout. La scène compte en kilomètres.
import * as T from 'three';
import { creerIle } from '../papang-aujourdhui/ile.js';
import { creerFlore } from '../papang-aujourdhui/flore.js';
import { creerHorizon, HZU, HZ_GLSL, ombrer } from '../papang-aujourdhui/horizon.js';
const R = '../papang-aujourdhui/', $ = i => document.getElementById(i), Q = new URLSearchParams(location.search), clamp = (v, a, b) => v < a ? a : v > b ? b : v, PAUSE = Q.get('pause') === '1';
const VILLES = { 'saint-denis': { nom: 'Saint-Denis', d: 'donnees/', x: -7.6, z: -26.9, h: .42, cap: .15 }, 'saint-pierre': { nom: 'Saint-Pierre', d: 'donnees/villes/saint-pierre/', x: -4.6, z: 24.4, h: .42, cap: 2.9 }, 'saint-leu': { nom: 'Saint-Leu', d: 'donnees/villes/saint-leu/', photo: 'avif', x: -25, z: 5.4, h: .42, cap: -1.75 } };
const doigt = matchMedia('(pointer:coarse)').matches, petit = doigt && Math.min(screen.width, screen.height) < 520, tablette = doigt && !petit;
const ren = new T.WebGLRenderer({ canvas: $('c3'), antialias: true, powerPreference: 'high-performance' }); let fin = KwFX_NETTETE.finesse(petit ? 2 : 1.6), finMax = fin; ren.setPixelRatio(fin);
const sc = new T.Scene(), cam = new T.PerspectiveCamera(58, 1, .01, 620), soleil = new T.DirectionalLight(0xffffff, 3), ciel = new T.HemisphereLight(0xffffff, 0x9a8f78, 1); cam.rotation.order = 'YXZ'; sc.add(soleil, soleil.target, ciel);
const taille = () => { const b = $('scene').getBoundingClientRect(); ren.setSize(Math.max(2, b.width), Math.max(2, b.height), false); cam.aspect = b.width / Math.max(1, b.height); cam.updateProjectionMatrix(); }; new ResizeObserver(taille).observe($('scene')); taille();
const dit = t => { const a = $('aide'); a.textContent = t; a.classList.remove('vu'); }, taire = () => $('aide').classList.add('vu');

dit('Le relief de l’île arrive…');
const ile = await creerIle({ ren, sc, base: R + 'donnees/ile/', secteur: { X0: 900, X1: 901, Z0: 900, Z1: 901, NI: 1, NJ: 1, I0: 0, J0: 0 }, petit }); ile.creuser(() => false);
{ const G = new Set(); sc.traverse(o => { if (o.isMesh && o.userData.ci !== undefined) G.add(o.parent); }); G.forEach(g => g.visible = false); } // routes et rivières en rubans : la photo les montre déjà
const K = ile.K.uniforms, U = { uT: { value: 0 }, uJ: { value: new T.Vector3(1e6, 0, 1e6) }, uNuit: { value: 0 }, kSol: K.kSol, kLum: K.kLum, kAmb: K.kAmb, kHor: K.kHor, kAir: K.kAir, ...HZU };
// la brume de l'île et les ombres de la méthode, dans toute matière éclairée : c'est tout ce qu'un jeu doit fournir (même forme que air() de ville.js)
const BRUME = 'uniform vec3 kLum,kAmb,kHor,kSol;uniform float kAir;vec3 brume(vec3 c,vec3 P,float d){float dy=P.y-cameraPosition.y,b=.55,I=abs(dy)<.02?exp(-b*max(0.,P.y)):(exp(-b*max(0.,cameraPosition.y))-exp(-b*max(0.,P.y)))/(b*dy);float f=1.-exp(-.052*kAir*max(0.,d-.6)*max(0.,I));return mix(c,mix(vec3(.105,.215,.43)*(kLum+kAmb)*.72,kHor,smoothstep(.25,.95,f)),f);}\n';
function air(m, cle, vs = {}, fs = {}) { m.onBeforeCompile = s => { Object.assign(s.uniforms, U, m.userData.u || {});
    s.vertexShader = 'varying vec3 vPw;\n' + (vs.tete || '') + s.vertexShader.replace('#include <project_vertex>', 'vec4 kwP=vec4(transformed,1.);\nvPw=(modelMatrix*kwP).xyz;\n' + (vs.corps || '') + '\n#include <project_vertex>');
    s.fragmentShader = 'varying vec3 vPw;uniform float uNuit,uT;uniform vec3 uJ;\n' + BRUME + HZ_GLSL + (fs.tete || '') + ombrer(s.fragmentShader).replace('#include <color_fragment>', '#include <color_fragment>\n' + (fs.couleur || '')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (fs.emis || '')).replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=brume(gl_FragColor.rgb,vPw,distance(cameraPosition,vPw));\n'); };
  m.customProgramCacheKey = () => 'kwhorizonlabo-' + cle; return m; }

dit('Les plantes du labo…');
const FL = await creerFlore({ loinSeul: true, sc, base: R + 'donnees/', petit, tablette, air, U, sol: ile.hMesh, X0: 0, Z0: 0, LX: 1, LZ: 1, DX: 0, DZ: 0, aniso: 8 });
const ville = { interne: { FL, DAL: [], DX: 0, DZ: 0, X0: 0, Z0: 0, LX: 1, LZ: 1 }, outils: { air } }; // aucune ville détaillée ici : tout est vu par ses fiches
const HZ = creerHorizon({ racine: R, ren, sc, cam, ile, ville, VI: { id: '' }, petit, tablette });

// ---------- le sol de la ville : la photo aérienne, sans relief fin, posée sur les triangles de l'île ; ses bords se fondent
let sol = null, V = null, cle = '';
async function poserVille(c) { cle = c; V = VILLES[c]; dit('Saint' === V.nom.slice(0, 5) ? V.nom + ' arrive…' : 'La ville arrive…');
  const [j, t] = await Promise.all([fetch(R + V.d + 'ville.json').then(r => r.json()), new T.TextureLoader().loadAsync(R + V.d + 'ensemble.' + (V.photo || 'webp'))]); if (cle !== c) return t.dispose(); const C = j.cadre, n = C.NI + 1, P = [], N = [], uv = [], I = [];
  t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8;
  for (let b = 0; b <= C.NJ; b++) for (let a = 0; a <= C.NI; a++) { const x = C.X0 + (C.X1 - C.X0) * a / C.NI, z = C.Z0 + (C.Z1 - C.Z0) * b / C.NJ, e = .06; P.push(x, ile.hMesh(x, z) + .0012, z); N.push(...new T.Vector3(ile.hMesh(x - e, z) - ile.hMesh(x + e, z), 2 * e, ile.hMesh(x, z - e) - ile.hMesh(x, z + e)).normalize().toArray()); uv.push(a / C.NI, b / C.NJ); }
  for (let b = 0; b < C.NJ; b++) for (let a = 0; a < C.NI; a++) { const p = b * n + a, q = p + 1, r = p + n, s = r + 1; if (Math.max(P[p * 3 + 1], P[q * 3 + 1], P[r * 3 + 1], P[s * 3 + 1]) > .0014) I.push(p, r, q, r, s, q); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(I);
  const m = new T.Mesh(g, air(new T.MeshLambertMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 'sol', {}, { couleur: '{vec2 e=min(vMapUv,1.-vMapUv);diffuseColor.a=smoothstep(0.,.03,min(e.x,e.y))*smoothstep(.0013,.0032,vPw.y);}' })); m.renderOrder = -1;
  if (sol) { sc.remove(sol); sol.geometry.dispose(); sol.material.map.dispose(); sol.material.dispose(); } sol = m; sc.add(m); E.x = V.x; E.z = V.z; E.h = V.h; E.cap = V.cap; E.tan = -.24; $('rHaut').value = E.h * 1000; montrer(); document.querySelectorAll('[data-ville]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ville === c)); }

// ---------- l'heure
let heure = 8.6; function lumiere() { ile.K.regler({ heure, date: new Date(Date.UTC(2026, 11, 23)), teinte: heure > 17 ? [1.12, .86, .66] : undefined, gris: 0, soleil: 1, houle: 0 }); const l = K.kLum.value, a = K.kAmb.value, d = K.kSol.value; soleil.color.setRGB(l.r, l.g, l.b); soleil.intensity = Math.PI * .98; ciel.color.setRGB(a.r, a.g, a.b); ciel.groundColor.setRGB(a.r * .78, a.g * .72, a.b * .62); ciel.intensity = Math.PI * 1.28; soleil.position.copy(d).multiplyScalar(10); soleil.target.position.set(0, 0, 0); $('oHeure').textContent = Math.floor(heure) + ' h ' + String(Math.round(heure % 1 * 60)).padStart(2, '0'); }

// ---------- voler : on avance tout seul ; le doigt ou la souris tourne la tête, le curseur donne la hauteur
const E = { x: 0, z: 0, h: .4, cap: 0, tan: -.24 }, PARTS = { maisons: true, arbres: true, ombres: true, nuages: true }; let avance = !PAUSE, horl = 0, tout = false, der = 0, lent = 0;
function placer() { cam.position.set(E.x, Math.max(0, ile.hMesh(E.x, E.z)) + E.h, E.z); cam.rotation.set(E.tan, -E.cap + Math.PI, 0); cam.updateMatrixWorld(); }
// l'oiseau de la méthode regarde vers (sin cap, cos cap)
const regard = () => { const v = new T.Vector3(); cam.getWorldDirection(v); return { x: E.x, y: cam.position.y, z: E.z, cap: Math.atan2(v.x, v.z) }; };
function rendre() { placer(); const e = regard(); HZ.maj({ E: e, haut: E.h, dehors: true, couvert: 0, pres: { x: 0, z: 0, demi: 1, allumee: false }, temps: horl, tout });
  if (!PARTS.maisons) for (const v of HZ.L) for (const q of [...v.dalles || [], ...v.blocs || []]) { q.lot.murs.visible = false; if (q.lot.sol) q.lot.sol.visible = false; }
  if (!PARTS.arbres) for (const F of HZ.FO.values()) for (const a of F.D.values()) if (a.m) a.m.visible = false;
  if (!PARTS.ombres) { HZU.kwHa.value = 0; HZU.kwHs.value.w = 0; HZ.M.imprimee.uniforms.kwHf.value = 0; } if (!PARTS.nuages) HZU.kwHn.value.z = 0;
  U.uT.value = horl; ile.tick(horl, cam, 20); ren.render(sc, cam); }
let cpt = 0; function compter() { const e = HZ.etat(), f = n => n.toLocaleString('fr-FR'); $('nM').textContent = PARTS.maisons ? f(e.vus) : '0'; $('nA').textContent = PARTS.arbres ? f(e.arbres) : '0'; $('nMo').textContent = (e.mo + e.moArbres).toFixed(1).replace('.', ',') + ' Mo'; $('nO').textContent = PARTS.ombres ? (e.carte.octets / 1048576).toFixed(0) + ' Mo' : '0'; }
function pas(dt) { horl += dt; if (avance && V) { const v = .05 * dt, r = regard(); E.x += Math.sin(r.cap) * v; E.z += Math.cos(r.cap) * v; if (Math.hypot(E.x - V.x, E.z - V.z) > 2.6) { const c = Math.atan2(V.x - E.x, V.z - E.z), d = Math.atan2(Math.sin(c - r.cap), Math.cos(c - r.cap)); E.cap += clamp(d, -1, 1) * dt * .25; } } }
function boucle(t) { const dt = Math.min(.06, (t - der) / 1000 || .016), v = (t - der) / 1000; der = t; if (document.hidden) return; if (v < .5) lent = v > .032 ? lent + 1 : Math.max(0, lent - 1); if (lent > 50 && fin > .8) { fin = Math.max(.75, fin * .86); ren.setPixelRatio(fin); taille(); lent = 0; } pas(dt); rendre(); if (++cpt % 20 === 0) { compter(); if (HZ.prete()) taire(); } }

// ---------- l'écran
function montrer() { $('oHaut').textContent = Math.round(E.h * 1000) + ' m'; document.querySelectorAll('[data-part]').forEach(b => b.setAttribute('aria-pressed', PARTS[b.dataset.part])); const n = Object.values(PARTS).some(v => v); $('bSans').textContent = n ? 'Tout enlever' : 'Tout remettre'; $('bVoler').textContent = avance ? 'S’arrêter' : 'Avancer'; if (PAUSE) { rendre(); compter(); } }
const partie = (p, v) => { PARTS[p] = v === undefined ? !PARTS[p] : !!v; montrer(); };
document.querySelectorAll('[data-part]').forEach(b => b.onclick = () => partie(b.dataset.part)); document.querySelectorAll('[data-ville]').forEach(b => b.onclick = () => poserVille(b.dataset.ville).catch(rate));
$('bSans').onclick = () => { const v = !Object.values(PARTS).some(x => x); for (const k in PARTS) PARTS[k] = v; montrer(); }; $('bVoler').onclick = () => { avance = !avance; montrer(); };
$('rHaut').oninput = e => { E.h = +e.target.value / 1000; montrer(); }; $('rHeure').oninput = e => { heure = +e.target.value; lumiere(); montrer(); };
{ let p = null; const s = $('scene'); s.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; s.setPointerCapture(e.pointerId); }); s.addEventListener('pointermove', e => { if (!p) return; const k = 2.2 / Math.max(300, s.clientHeight); E.cap -= (e.clientX - p[0]) * k; E.tan = clamp(E.tan + (e.clientY - p[1]) * k, -1.45, .5); p = [e.clientX, e.clientY]; if (PAUSE) rendre(); }); for (const n of ['pointerup', 'pointercancel']) s.addEventListener(n, () => p = null); }
$('code').textContent = "<script src=\"kwelafe-fx-horizon.js\"></script>\n\nconst M = KwFX_HORIZON.maisons(THREE, { air, uniformes });\nconst lot = M.lot(fiches);         // un quartier\nscene.add(lot.murs, lot.sol);\nconst O = KwFX_HORIZON.ombre(THREE, { renderer, uniformes,\n  taille: 2048, rayon: 1.75, jeteurs });\n// à chaque image\nlot.murs.geometry.instanceCount =\n  KwFX_HORIZON.nombre(lot.paliers, metresParPoint, lot.total);\nO.maj(x, y, z, soleil, clef, force, temps);";
$('bCopier').onclick = async () => { try { await navigator.clipboard.writeText($('code').textContent); $('bCopier').textContent = 'Copié'; } catch (e) { $('bCopier').textContent = 'Copie refusée par le navigateur'; } setTimeout(() => $('bCopier').textContent = 'Copier', 1800); };
const rate = e => { console.error(e); dit('Une partie n’a pas pu se charger. Recharge la page.'); };
lumiere(); await poserVille(VILLES[Q.get('ville')] ? Q.get('ville') : 'saint-denis').catch(rate);
/** attend que tout ce qui se voit soit là, puis dessine une image (tests et vignettes) */
async function pret() { tout = true; for (let i = 0; i < 900; i++) { rendre(); if (HZ.prete()) break; await new Promise(r => setTimeout(r, 60)); } rendre(); rendre(); tout = false; compter(); taire(); return etat(); }
const etat = () => ({ ...HZ.etat(), ville: cle, parts: { ...PARTS }, haut: E.h, appels: ren.info.render.calls, triangles: ren.info.render.triangles });
window.KwHorizonLabo = { E, HZ, ren, partie, etat, pret, rendre, ville: c => poserVille(c), heure(h) { heure = h; $('rHeure').value = h; lumiere(); montrer(); }, haut(m) { E.h = m / 1000; $('rHaut').value = m; montrer(); }, regarder(c, t) { E.cap = c; if (t !== undefined) E.tan = t; } };
if (!PAUSE) ren.setAnimationLoop(boucle); else { rendre(); compter(); }
