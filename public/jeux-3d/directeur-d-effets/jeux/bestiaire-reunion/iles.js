// Les animaux des autres îles : un seul à la fois, avec ses gestes. Glisser pour tourner, pincer ou molette pour approcher.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const D = window.KwBestiaireIles, $ = s => document.querySelector(s), Q = new URLSearchParams(location.search);
const vue = $('#vue'), ren = new T.WebGLRenderer({ antialias: true }); ren.setPixelRatio(Math.min(2, devicePixelRatio)); ren.toneMapping = T.ACESFilmicToneMapping; vue.prepend(ren.domElement);
const sc = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, .02, 200), sol = new T.HemisphereLight(0xeaf4ff, 0x6a6650, 2.2), soleil = new T.DirectionalLight(0xfff0d8, 2.6); soleil.position.set(3, 5, 4); sc.add(sol, soleil);
const FOND = { mayotte: 0x1d6f86, madagascar: 0xa9c6d8, eparses: 0x8fc4e6, maurice: 0x8fc4e6 };
const gl = new GLTFLoader(), cache = {}, lire = f => cache[f] = cache[f] || gl.loadAsync('iles/' + f + '.glb');
const uT = { value: 0 }, uA = { value: 1 };
const aile = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: T.DoubleSide });
aile.onBeforeCompile = s => { s.uniforms.uT = uT; s.uniforms.uA = uA; s.vertexShader = 'attribute float _souple;uniform float uT,uA;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y+=sin(uT*7.-_souple*1.1)*_souple*uA*.28;'); };
const E = { ile: null, animal: null, obj: null, mix: null, actions: {}, geste: null, az: .9, el: .18, d: 3, c: new T.Vector3(), jeton: 0 };
const bouton = (t, on, f) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'c' + (on ? ' on' : ''); b.textContent = t; b.onclick = f; return b; };
function gestes() { $('#gestes').replaceChildren(...E.animal.gestes.map(([id, nom]) => bouton(nom, id === E.geste, () => jouer(id)))); }
function jouer(id) {
  E.geste = id; uA.value = id === 'plane' ? .08 : 1;
  if (E.mix) { const a = E.actions[id]; if (a) { Object.values(E.actions).forEach(x => x !== a && x.fadeOut(.4)); a.reset().fadeIn(.4).play(); } }
  gestes();
}
async function choisir(id) {
  const a = D.animaux.find(x => x.id === id), j = ++E.jeton; E.animal = a; $('#attente').hidden = false; panneau();
  const g = await lire(a.fichier); if (j !== E.jeton) return;
  if (E.obj) sc.remove(E.obj);
  const o = a.noeud ? g.scene.getObjectByName(a.noeud).clone() : g.scene; o.position.set(0, 0, 0);
  o.traverse(m => { if (m.name === 'moyen' || m.name === 'loin') m.visible = false; if (m.isMesh) { m.frustumCulled = false; if (a.noeud) m.material = aile; } });
  E.obj = o; sc.add(o); E.mix = g.animations.length ? new T.AnimationMixer(o) : null; E.actions = {}; if (E.mix) g.animations.forEach(c => { E.actions[c.name] = E.mix.clipAction(c); });
  jouer(a.gestes[0][0]); o.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(o), t = b.getSize(new T.Vector3()); b.getCenter(E.c); E.taille = Math.max(t.x, t.y, t.z); E.d = E.taille * (cam.aspect < 1 ? 2.8 : 1.75); if (cam.aspect < 1) E.c.y += E.taille * .14; E.pret = a.id; $('#attente').hidden = true;
}
function panneau() {
  const a = E.animal, ile = D.iles.find(x => x.id === E.ile);
  $('#iles').replaceChildren(...D.iles.map(i => bouton(i.nom, i.id === E.ile, () => ouvrir(i.id))));
  $('#note').textContent = ile.note;
  $('#especes').replaceChildren(...D.animaux.filter(x => x.ile === E.ile).map(x => bouton(x.nom, a && x.id === a.id, () => choisir(x.id))));
  $('#poissons').hidden = E.ile !== 'mayotte'; $('#fiche').hidden = !a;
  if (!a) return;
  $('#n1').textContent = a.nom; $('#n2').textContent = a.sci; $('#texte').textContent = a.texte; $('#modele').textContent = a.modele;
  $('#mesures').replaceChildren(...a.mesures.map(m => { const tr = document.createElement('tr'), c = tr.insertCell(), v = tr.insertCell(), p = document.createElement('span'), s = document.createElement('small'); c.textContent = m.n; v.textContent = m.v; p.className = 'p ' + m.p; p.textContent = m.p === 'source' ? 'source' : 'repère'; s.textContent = m.src; v.append(p, s); return tr; }));
}
function ouvrir(ile) {
  E.ile = ile; sc.background = new T.Color(FOND[ile]); const a = D.animaux.find(x => x.ile === ile);
  if (a) return choisir(a.id);
  E.jeton++; E.animal = null; if (E.obj) sc.remove(E.obj); E.obj = null; E.mix = null; E.pret = 'vide'; $('#n1').textContent = D.iles.find(x => x.id === ile).nom; $('#n2').textContent = ''; $('#attente').hidden = true; panneau();
}
/* les poissons de Mayotte : leurs images du carnet (15 par ligne) */
const P = window.KwLagonMayotte;
$('#liste').replaceChildren(...P.map((p, i) => { const d = document.createElement('div'), v = document.createElement('div'), t = document.createElement('div'), n = document.createElement('b'), l = document.createElement('i'), x = document.createElement('div'); d.className = 'poisson'; d.dataset.cle = (p.nom + ' ' + p.latin).toLowerCase(); v.className = 'vig'; v.style.backgroundPosition = -(i % 15) * 112 + 'px ' + -Math.floor(i / 15) * (112 * 92 / 144) + 'px'; n.textContent = p.nom; l.textContent = p.latin === p.nom ? '' : p.latin; x.textContent = p.cm ? String(p.cm).replace('.', ',') + ' cm (repère)' : ''; t.append(n, document.createElement('br'), l, x); d.append(v, t); return d; }));
$('#cherche').oninput = e => { const q = e.target.value.trim().toLowerCase(); for (const d of $('#liste').children) d.hidden = !d.dataset.cle.includes(q); };
/* caméra */
const ptr = new Map(); let ecart = 0; const cv = ren.domElement;
const zoom = k => { E.d = Math.min(E.taille * 5, Math.max(E.taille * .7, E.d * k)); };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); ecart = 0; });
cv.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) { E.az -= dx * .008; E.el = Math.min(1.3, Math.max(-.6, E.el + dy * .006)); } else { const [a, b] = [...ptr.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ecart) zoom(ecart / n); ecart = n; } });
const fin = e => { ptr.delete(e.pointerId); ecart = 0; }; cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
new ResizeObserver(() => { const w = vue.clientWidth || 2, h = vue.clientHeight || 2; ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }).observe(vue);
let avant = 0;
function image(dt) { uT.value += dt; if (E.mix) E.mix.update(dt); const c = Math.cos(E.el); cam.position.set(E.c.x + Math.sin(E.az) * c * E.d, E.c.y + Math.sin(E.el) * E.d, E.c.z + Math.cos(E.az) * c * E.d); cam.lookAt(E.c); ren.render(sc, cam); }
if (!Q.has('pause')) ren.setAnimationLoop(t => { const dt = Math.min(.05, (t - avant) / 1000 || .016); avant = t; image(dt); });
window.KwBestiaireIlesLabo = { E, ouvrir, choisir, jouer, dessiner: (dt = .1) => image(dt) };
ouvrir(Q.get('ile') || 'mayotte').then(() => { if (Q.get('animal')) return choisir(Q.get('animal')); });
