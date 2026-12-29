/* Monuments péi : le labo où sont rangés les monuments des villes, avant de les poser dans un jeu. Outil, pas un jeu. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Sky } from 'three/addons/objects/Sky.js';
const $ = i => document.getElementById(i), M = window.KwMonuments, RU = window.KwRues, MA = window.KwMaisons, Q = new URLSearchParams(location.search), PAUSE = Q.get('pause') === '1';
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .3, 1500), R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: PAUSE });
document.body.prepend(R.domElement); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
const C = new OrbitControls(cam, R.domElement); C.maxPolarAngle = 1.53; C.minDistance = 1.5; C.maxDistance = 220; C.enableDamping = !PAUSE; C.enablePan = true;
/* le sol : de l'herbe rase et un parvis */
const sol = new THREE.Mesh(new THREE.CircleGeometry(700, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6f8546, roughness: 1 })); sol.receiveShadow = true; scene.add(sol);
const parvis = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xa9a08e, roughness: .95 })); parvis.receiveShadow = true; parvis.position.y = .02; scene.add(parvis);
/* un monument creusé (le Puits Arabe) : le sol suit le vrai relief (`relief`) et reste ouvert au-dessus des trous (`trou`) */
const uTrou = { value: [0, 1].map(() => new THREE.Vector4(0, 0, 0, 0)) };
for (const m of [sol.material, parvis.material]) m.onBeforeCompile = s => { s.uniforms.uTrou = uTrou; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSol;').replace('#include <project_vertex>', 'vSol = (modelMatrix * vec4(transformed, 1.)).xyz;\n#include <project_vertex>'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vSol;uniform vec4 uTrou[2];').replace('#include <color_fragment>', '#include <color_fragment>\nfor (int i = 0; i < 2; i++) if (vSol.x > uTrou[i].x && vSol.x < uTrou[i].z && -vSol.z > uTrou[i].y && -vSol.z < uTrou[i].w) discard;'); };
const SOL0 = sol.geometry;
function terrain(f) {
  (f.trou || []).concat([[0, 0, 0, 0], [0, 0, 0, 0]]).slice(0, 2).forEach((t, i) => uTrou.value[i].set(...t));
  if (sol.geometry !== SOL0) { sol.geometry.dispose(); sol.geometry = SOL0; } parvis.visible = !f.relief; sol.material.color.set(f.relief ? 0x6b5138 : 0x6f8546); if (!f.relief) return;
  const { x, y, h } = f.relief, C = [-700, -60]; for (let i = -24; i <= 24; i += .5) C.push(i); C.push(60, 700); const n = C.length, P = [], I = [];
  const pos = (T, v) => { let i = 0; while (i < T.length - 2 && v > T[i + 1]) i++; return [i, Math.min(1, Math.max(0, (v - T[i]) / (T[i + 1] - T[i])))]; };
  for (const b of C) for (const a of C) { const [i, s] = pos(x, a), [j, t] = pos(y, b), g = (q, p) => h[q][p]; P.push(a, (g(j, i) * (1 - s) + g(j, i + 1) * s) * (1 - t) + (g(j + 1, i) * (1 - s) + g(j + 1, i + 1) * s) * t, -b); }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const k = j * n + i; I.push(k, k + 1, k + n, k + 1, k + n + 1, k + n); }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(I); G.computeVertexNormals(); sol.geometry = G;
}
/* les vitres des bâtiments et les vitraux des églises (KwFX Vitraux, 26 déc. 2026) ; ?vitraux=0 rend l'ancien verre */
const VX = window.KwFX_VITRAUX && Q.get('vitraux') !== '0' ? window.KwFX_VITRAUX.creer({ THREE }) : null, vitrer = (g, f) => { if (VX && f) VX.appliquer(g, { id: f.id, nom: f.nom }); return g; };
let chaine = null, heure = 9.5, sale = 8, ici = null, loin = false, vue = 'angle', garde = new Map(), boite = new THREE.Box3();
function lumiere(r) {
  if (chaine) chaine.liberer(); chaine = window.KwFX_CHAINE ? window.KwFX_CHAINE.creer({ THREE, renderer: R, scene, camera: cam, Sky, heure, sol: false, nuages: .3, rayon: r, brume: [260, 1100], image: { rayons: .2, ouverture: 0, flou: 0, mouvement: 0, reflets: false } }) : null;
  if (!chaine && !scene.userData.jour) { scene.userData.jour = 1; scene.background = new THREE.Color(0xa9c8dd); const s = new THREE.DirectionalLight(0xfff2dc, 3); s.position.set(40, 70, 60); scene.add(new THREE.HemisphereLight(0xe4eef6, 0x6b7450, 1.6), s); }
}
/* les façades de rue et les objets de trottoir : plusieurs dans un même fichier, un nœud par modèle */
const NO = { letchis: 'Étal de letchis', vannerie: 'Étal de vacoa', parasol: 'Parasol et table', fontaine: 'Fontaine de place', pirogue: 'Barque de pêche', banc: 'Banc', bac: 'Bac fleuri', barriere: 'Barrière', borne: 'Borne', chevalet: 'Chevalet d’ardoise', potelet: 'Potelet', poteau: 'Poteau de bois', poubelles: 'Bacs à ordures', basalte: 'Mur de basalte', grille: 'Muret à grille', balustres: 'Mur à balustres', palis: 'Barrière de lattes', haie: 'Haie taillée' };
for (const f of RU.liste) M.liste.push({ id: f.id, nom: f.nom, ville: f.ville, rue: f, dit: f.dit, cotes: (f.x1 - f.x0).toFixed(1).replace('.', ',') + ' m de large, ' + f.haut.toFixed(1).replace('.', ',') + ' m de haut', suppose: 'L’arrière, les côtés et la profondeur. L’enseigne est un mot ordinaire, pas celle du vrai commerce.', photos: f.date ? f.date.split('-').reverse().join('/') : 'vue de rue libre', place: f.place || [0, 0], droits: 'Façade privée : l’adresse et l’enseigne ne sont pas reprises.' });
/* les maisons reprises rue par rue, chacune d'après sa photo (Sainte-Rose, 29 déc. 2026) */
for (const f of MA.liste) M.liste.push({ id: f.id, nom: f.nom, ville: f.ville, rue: f, maison: 1, dit: f.dit, cotes: (f.x1 - f.x0).toFixed(1).replace('.', ',') + ' m de large, ' + f.haut.toFixed(1).replace('.', ',') + ' m de haut', suppose: 'L’arrière, les côtés, et ' + f.suppose + '.', photos: f.date.split('-').reverse().join('/'), place: f.place, droits: 'Maison privée : ni adresse, ni nom, ni enseigne réelle.' });
for (const id in RU.objets) { const b = RU.objets[id]; M.liste.push({ id, nom: NO[id.split('-')[1]] || id, ville: 'Objets et clôtures', objet: 1, dit: /cloture/.test(id) ? 'Un morceau de six mètres, à répéter le long d’une rue.' : 'Un objet de trottoir, d’après ceux qu’on voit dans les rues de l’île.', cotes: (b[1] - b[0]).toFixed(1).replace('.', ',') + ' m de large, ' + b[4].toFixed(1).replace('.', ',') + ' m de haut', suppose: 'Les tailles sont des repères.', photos: 'plusieurs rues', place: [0, 0], droits: 'Objet courant, sans marque.' }); }
for (const v of window.KwVendeurs.liste) M.liste.push(Object.assign({ stand: 1, cotes: String(v.l).replace('.', ',') + ' m de large, ' + String(v.h).replace('.', ',') + ' m de haut', place: [0, 0], droits: 'Modèle ordinaire, sans marque ni enseigne réelle.' }, v));
const lots = new Map();
async function piece(f, l) { const u = f.objet ? 'modeles/rues/objets' + (l ? '-loin' : '') + '.glb' : l ? (f.maison ? MA : RU).loin : (f.maison ? MA : RU).lot(f.rue); if (!lots.has(u)) lots.set(u, new GLTFLoader().loadAsync(u).then(g => g.scene, e => { lots.delete(u); throw e; })); const o = (await lots.get(u)).getObjectByName(f.id + (l ? '-loin' : '')), g = new THREE.Group(); g.add(o.clone()); return g; }
async function charger(id, l) { const f0 = M.un(id); if (f0 && (f0.rue || f0.objet)) { const g = await piece(f0, l); g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.side = THREE.DoubleSide; } }); return vitrer(g, f0); } const u = f0 && f0.stand ? window.KwVendeurs.url(id, l) : M.url(id, l); if (!garde.has(u)) { const g = (await new GLTFLoader().loadAsync(u)).scene; g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (f0 && f0.trou) { o.material.color.multiplyScalar(1.5); o.material.side = THREE.DoubleSide; } } }); /* teinte point par point, rangée divisée par 1,5 */ if (!f0 || !f0.stand) vitrer(g, f0 || { id }); garde.set(u, g); if (garde.size > 5) { const [v, w] = garde.entries().next().value; if (w !== ici) { w.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); garde.delete(v); } } } return garde.get(u); }
let fiche = M.un(Q.get('id')) || M.liste[6], demande = 0;
async function montrer(id, cadre = true) {
  const f = M.un(id); if (!f) return; const n = ++demande; fiche = f; $('att').hidden = !!ici; const L = [await charger(id, loin)]; if (f.avec) L.push(await charger(f.avec, loin)); if (n !== demande) return;
  if ($('selVille').value !== f.ville || !$('liste').dataset.f) { $('liste').dataset.f = 1; filtrer(f.ville); } if (ici) scene.remove(ici); ici = new THREE.Group(); ici.add(...L); scene.add(ici); boite.setFromObject(L[0]); if (f.trou) boite.min.y = Math.max(-1, boite.min.y); sol.position.y = f.avec ? -1.85 : f.sous || 0; parvis.position.y = (f.sous || 0) + .02; terrain(f);
  const s = boite.getSize(new THREE.Vector3()); parvis.visible = !f.avec && !f.relief; parvis.scale.set(s.x + 10, 1, 16); parvis.position.z = 6;
  if (cadre) { if (chaine || !scene.userData.jour) lumiere(Math.max(s.x, s.z) * .85); poser(vue); }
  $('nom').textContent = f.nom; $('ville').textContent = f.ville; $('dit').textContent = f.dit;
  $('plus').innerHTML = [['Mesuré', f.cotes + (f.rue ? ' (longueur : BD TOPO de l’IGN ; hauteur lue sur la photo).' : f.objet || f.stand || f.trou ? '.' : ' (laser de l’IGN).')], ['Regardé', f.id === 'vendeur-poulet' || f.ailleurs ? f.photos + '.' : 'photos de rue libres : ' + f.photos + ' (Panoramax).'], ['Supposé', f.suppose], ['Droits', f.droits || 'Bâtiment ancien.'], ['Vraie place', (f.objet || f.stand ? ['aucune'] : f.place.map(v => String(v).replace('.', ','))).join(' ; ') + (f.objet || f.stand ? '' : ' (RGR92, UTM 40 Sud)')]].map(([a, b]) => '<div><strong>' + a + ' :</strong> ' + b + '</div>').join('');
  document.querySelectorAll('#liste button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === id))); $('att').hidden = true; sale = 8;
}
function poser(v) {
  vue = v; const s = boite.getSize(new THREE.Vector3()), c = boite.getCenter(new THREE.Vector3()), haut = cam.aspect < 1, H = s.y;
  const L = v === 'face' || v === 'dos' ? s.x : (s.x + s.z) * .74, d = Math.max(H * .62, L / 2 / cam.aspect) / Math.tan(cam.fov * Math.PI / 360) * (haut ? (cam.aspect > .6 ? 1.02 : 1.25) : 1.35) + (v === 'face' || v === 'dos' ? 0 : s.z * .25);
  const [a, e] = { face: [0, .07], angle: [.72, .16], dos: [Math.PI - .35, .16], haut: [.6, .8] }[v], z0 = v === 'face' ? boite.max.z : v === 'dos' ? boite.min.z : c.z;
  C.target.set(c.x, H * (haut ? .3 : .42), z0); cam.position.set(c.x + Math.sin(a) * Math.cos(e) * d, Math.max(1.7, C.target.y * .4 + Math.sin(e) * d), z0 + Math.cos(a) * Math.cos(e) * d); C.update(); cam.updateMatrixWorld();
  /* la fiche occupe un coin : on décale un peu le monument */
  { const dr = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), k = haut ? 0 : -d * .13 * Math.min(1.5, cam.aspect), y = haut ? d * .1 : innerHeight < 520 ? -d * .09 : 0; C.target.addScaledVector(dr, k); cam.position.addScaledVector(dr, k); C.target.y += y; C.update(); }
  document.querySelectorAll('#vues button[data-v]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v))); sale = 8;
}
function taille() { const w = innerWidth, h = innerHeight; R.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); if (chaine && chaine.taille) chaine.taille(w, h); if (ici) poser(vue); }
function image(dt) { C.update(); cam.position.y = Math.max(cam.position.y, .8); if (chaine) { chaine.cadrer(boite.getCenter(new THREE.Vector3()), Math.max(fiche.objet || fiche.stand ? 6 : 20, boite.getSize(new THREE.Vector3()).length() * .62)); chaine.maj(dt); chaine.rendre(); } else R.render(scene, cam); }
C.addEventListener('change', () => { sale = Math.max(sale, 8); });
let ville = ''; for (const m of M.liste) { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = m.id; b.dataset.ville = m.ville; b.textContent = m.nom; b.onclick = () => montrer(m.id).catch(rate); $('liste').append(b); }
for (const v of M.villes()) $('selVille').append(new Option(v, v));
const filtrer = v => { $('selVille').value = v; document.querySelectorAll('#liste button').forEach(b => { b.hidden = b.dataset.ville !== v; }); $('liste').scrollLeft = 0; };
$('selVille').onchange = e => { filtrer(e.target.value); montrer(M.liste.find(m => m.ville === e.target.value).id).catch(rate); };
const rate = e => { console.warn('monument', e.message); $('att').hidden = false; $('att').textContent = 'Ce monument n’a pas pu s’ouvrir. Vérifie la connexion, puis recharge la page.'; };
document.querySelectorAll('#vues button[data-v]').forEach(b => { b.onclick = () => poser(b.dataset.v); });
$('loin').onclick = () => { loin = !loin; $('loin').setAttribute('aria-pressed', String(loin)); montrer(fiche.id, false).catch(rate); };
$('heure').oninput = e => { heure = +e.target.value; if (chaine) chaine.regler({ heure }); if (VX) VX.regler({ heure }); sale = 8; };
$('bDetail').onclick = () => { const o = $('plus').hidden; $('plus').hidden = !o; $('bDetail').textContent = o ? 'Fermer' : 'Les mesures'; $('bDetail').setAttribute('aria-expanded', String(o)); };
addEventListener('resize', taille); taille();
montrer(fiche.id).then(() => { const b = document.querySelector('#liste [aria-pressed=true]'); if (b) b.scrollIntoView({ inline: 'center', block: 'nearest' }); if (!PAUSE) { let t0 = 0; R.setAnimationLoop(t => { const dt = Math.min(.06, (t - t0) / 1000); t0 = t; if (document.hidden) return; C.update(); if (sale-- > 0) image(dt || .016); }); } }).catch(rate);
window.KwMonumentsLabo = { montrer, poser, voir: (a, b) => { cam.position.set(...a); C.target.set(...b); C.update(); }, dessiner: (n = 6) => { for (let i = 0; i < n; i++) image(.05); }, etat: () => ({ vitraux: VX ? VX.etat() : null, id: fiche.id, loin, vue, pret: !!ici, triangles: R.info.render.triangles }) };
