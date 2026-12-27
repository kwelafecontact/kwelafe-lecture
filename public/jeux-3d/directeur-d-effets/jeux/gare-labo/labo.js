/* Labo « La gare renaît » : la gare de Saint-Denis d'aujourd'hui s'envole, celle de 1905 tombe du ciel pierre par pierre, puis le train arrive ; on monte à bord, on roule sur la vraie voie jusqu'au tunnel, et on en ressort autrefois (voyage.js).
   Essai avant Papang. Outil, pas un jeu : ni score, ni minuteur, ni voix. Façade vers +z (la rue), mer vers -z, mètres. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { creerVille, creerTrajet, creerHorizon } from './voyage.js';
import { creerSonsTrain } from './sons-train.js';
const $ = i => document.getElementById(i), Q = new URLSearchParams(location.search), PAUSE = Q.get('pause') === '1', lisse = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .3, 30000), R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: PAUSE });
document.body.prepend(R.domElement); R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
const C = new OrbitControls(cam, R.domElement); C.maxPolarAngle = 1.55; C.minDistance = 3; C.maxDistance = 160; C.enableDamping = !PAUSE;
const chaine = window.KwFX_CHAINE ? window.KwFX_CHAINE.creer({ THREE, renderer: R, scene, camera: cam, Sky, heure: 15.5, exposition: .34, sol: false, nuages: .35, rayon: 38, brume: [900, 16000], image: { rayons: .15, ouverture: 0, flou: 0, mouvement: 0, reflets: false, taa: false } }) : null;
if (!chaine) { scene.background = new THREE.Color(0xa9c8dd); const s = new THREE.DirectionalLight(0xfff2dc, 3); s.position.set(-40, 70, 60); scene.add(new THREE.HemisphereLight(0xe4eef6, 0x6b7450, 1.6), s); }

/* ---- le vrai soleil de Saint-Denis, un 26 décembre ; la façade regarde le sud-ouest (azimut 230°, relevé sur la carte) : elle prend le soleil l'après-midi ---- */
function soleil(h) { const la = -20.876 * Math.PI / 180, de = -23.37 * Math.PI / 180, H = (h - 12.31) * Math.PI / 12, se = Math.sin(la) * Math.sin(de) + Math.cos(la) * Math.cos(de) * Math.cos(H), el = Math.asin(se), n = (Math.sin(de) - Math.sin(la) * se) / (Math.cos(la) * Math.cos(el)), az = Math.sin(H) > 0 ? 2 * Math.PI - Math.acos(Math.max(-1, Math.min(1, n))) : Math.acos(Math.max(-1, Math.min(1, n))), a = az - 230 * Math.PI / 180; return [-Math.sin(a) * Math.cos(el), se, Math.cos(a) * Math.cos(el)]; }
function jour(h) { if (chaine) chaine.regler({ heure: h, soleil: { direction: soleil(h) } }); sale = 8; }

/* ---- le sol : il change d'époque en s'ouvrant depuis la gare ---- */
const US = { onde: { value: -1 }, t: { value: 0 }, coupe: { value: 0 } /* une maison entre la caméra et la gare ne se dessine pas */ };
function sols() {
  const TX = window.KwFX_TEXTURES, lire = n => { const t = TX.versTexture(THREE, TX.generer(n, { taille: 512, graine: 3 }), { anisotropie: 8 }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const m = new THREE.MeshStandardMaterial({ roughness: 1 }), U = { b: { value: lire('bitume') }, h: { value: lire('herbe') }, e: { value: lire('terre-rouge') } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { kB_: U.b, kH_: U.h, kE_: U.e, onde: US.onde }); s.vertexShader = 'varying vec3 w_;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nw_=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = `varying vec3 w_;uniform sampler2D kB_,kH_,kE_;uniform float onde;float h_(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h_(i),h_(i+vec2(1,0)),f.x),mix(h_(i+vec2(0,1)),h_(i+vec2(1,1)),f.x),f.y);}
float tr_(float d,float l){float w=max(fwidth(d),.004);return 1.-smoothstep(l-w,l+w,abs(d));}\n` + s.fragmentShader.replace('#include <color_fragment>', `vec2 p=w_.xz;float g=n_(p*.07)*.6+n_(p*.31)*.4,f=n_(p*2.1),q=n_(p*9.);
vec3 he=texture2D(kH_,p*.17).rgb*mix(vec3(.62,.66,.32),vec3(.98,.86,.56),g)*.50;he=mix(he,vec3(dot(he,vec3(.33))),.30);
/* aujourd'hui : le boulevard devant, un parvis de béton autour, de l'herbe côté mer */
vec3 bi=texture2D(kB_,p*.23).rgb*.52*(.85+.3*g);float bo=step(9.,p.y)*step(p.y,31.);float li=max(max(tr_(p.y-9.6,.07),tr_(p.y-30.4,.07)),max(tr_(p.y-16.6,.06),tr_(p.y-23.4,.06))*step(.5,fract(p.x/8.)));bi=mix(bi,vec3(.66),li*(.7+.3*q));
vec2 c=abs(fract(p/3.)-.5);vec3 be=vec3(.40,.385,.355)*(.84+.24*g+.10*(q-.5))*(1.-.35*smoothstep(.488,.497,max(c.x,c.y)));vec3 au=mix(be,bi,bo);au=mix(au,he,smoothstep(-20.,-23.,p.y+2.*f)+smoothstep(31.5,33.,p.y));
/* 1905 : la terre battue et les cailloux de la place, les ornières des charrettes */
vec3 te=vec3(.300,.225,.158)*(.72+.42*g+.26*(q-.5)+.16*(f-.5));te*=.86+.22*dot(texture2D(kE_,p*.43).rgb,vec3(.6));float ga=smoothstep(.60,.80,n_(p*5.3)*.6+q*.4);te=mix(te,vec3(.21,.20,.19)*(.7+.6*f),ga*.6);
float or=exp(-pow((abs(p.y-14.-1.6*sin(p.x*.045))-.72)/.17,2.))+exp(-pow((abs(p.y-20.-2.*sin(p.x*.038+1.))-.72)/.17,2.));te*=1.-.26*min(1.,or);
float hb=smoothstep(.52,.72,g+.25*f)*smoothstep(24.,34.,p.y)+smoothstep(-21.,-26.,p.y+3.*f);te=mix(te,he,clamp(hb,0.,1.));
float d=length(p*vec2(.72,1.))+3.*n_(p*.35)+1.2*f,k=1.-smoothstep(onde-1.6,onde,d);vec3 co=mix(au,te,k);co+=vec3(.55,.40,.20)*exp(-pow((d-onde)/.9,2.))*step(0.,onde)*step(onde,150.)*.5;if(length(vec2(p.x*.72,p.y+4.))>54.+5.*g+3.*(q-.5))discard;diffuseColor.rgb=co;`); };
  const s = new THREE.Mesh(new THREE.PlaneGeometry(180, 130).rotateX(-Math.PI / 2), m); s.position.z = -4; s.receiveShadow = true; scene.add(s);
}
/* ---- les filaos des cartes postales : ils poussent avec la gare ---- */
const ARB = []; let uJour = { value: 1 };
async function arbres() {
  const [g, f] = await Promise.all([new GLTFLoader().loadAsync('../vehicules-labo/piste/plantes.glb'), new THREE.TextureLoader().loadAsync('../vehicules-labo/piste/plantes-feuilles.webp')]); f.flipY = false; f.anisotropy = 4; f.minFilter = THREE.LinearMipmapLinearFilter; f.needsUpdate = true; let o; g.scene.updateMatrixWorld(true); g.scene.traverse(q => { if (q.isMesh && q.name === 'filao') o = q; }); if (!o) return;
  const a = o.geometry.attributes, G = new THREE.BufferGeometry(); G.setAttribute('position', a.position); G.setAttribute('normal', a.normal); G.setAttribute('uv', a.uv); G.setAttribute('aC', a.color); G.setIndex(o.geometry.index);
  const m = new THREE.MeshLambertMaterial({ map: f, side: THREE.DoubleSide, alphaTest: .42 }), P = [[-29, -29, 1.02], [-34.5, -31, .84], [-40.5, -28, 1.1], [-47, -31, .92], [-55, -28.6, 1.05], [36, -30, 1.12], [44, -32, .86], [52, -29, 1.04], [61, -31, .9], [31, -3.6, 1.0], [37, -5.6, .82], [43, -3.1, 1.08], [-14, -33, .9], [4, -36, 1.05], [18, -34, .8]];
  m.onBeforeCompile = s => { s.uniforms.t = US.t; s.uniforms.uJ = uJour; s.vertexShader = 'attribute vec4 aC;varying vec4 vC;uniform float t;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=aC;{float h=position.y;vec3 i=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;transformed.x+=(sin(t*.9+i.x*.4)*.012+aC.a*sin(t*3.1+position.x*.24+position.z*.19)*.02)*h;transformed.z+=cos(t*.75+i.x)*h*.008;}'); s.fragmentShader = 'varying vec4 vC;uniform float uJ;\n' + s.fragmentShader.replace('#include <map_fragment>', 'vec4 tx=texture2D(map,vMapUv);vec2 q=fwidth(vMapUv)*2048.;diffuseColor.a=clamp(tx.a*(1.+.28*max(0.,log2(max(q.x,q.y)))),0.,1.);diffuseColor.rgb=diffuse*tx.rgb*tx.rgb*1.6*vC.rgb*vC.rgb;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,1.15,.55)*(.08+.2*vC.a)*uJ;'); };
  const I = new THREE.InstancedMesh(G, m, P.length); I.customDepthMaterial = new THREE.MeshDepthMaterial({ map: f, alphaTest: .42, side: THREE.DoubleSide }); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; I.userData = { P, s: o.matrixWorld.getMaxScaleOnAxis() }; ARB.push(I); scene.add(I);
}
function pousser(t) { const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); for (const I of ARB) { let nb = 0; I.userData.P.forEach(([x, z, k], i) => { const d = Math.hypot(x * .72, z), a = lisse(0, 1, (US.onde.value - d) / 34); if (a > .001) nb++; const s = I.userData.s * k * Math.max(.0001, a); I.setMatrixAt(i, M.compose(new THREE.Vector3(x, 0, z), q.setFromEuler(e.set(0, i * 2.39996, 0)), new THREE.Vector3(s, s * (.4 + .6 * a), s))); }); I.instanceMatrix.needsUpdate = true; I.visible = nb > 0; } }

/* ---- le temps du chantier ---- */
const ENVOL = 3.0, RECOUV = .9, DUREE = 10; let AU, G05, FIN = 1, T = 0, va = 0, sale = 8, tr = null;
function poser(t) {
  T = Math.max(0, Math.min(FIN, t)); AU.aller(T); const u = T - (ENVOL - RECOUV); G05.aller(Math.max(0, u)); US.onde.value = u <= 0 ? -1 : u * 24; pousser(); if (tr) tr.voie(lisse(2.2, 3.4, u));
  $('temps').value = T / FIN; $('etat').textContent = T <= 0 ? 'Aujourd’hui' : T >= FIN ? '1905 · ' + G05.pieces.toLocaleString('fr-FR') + ' éléments posés' : u <= 0 ? 'Le bâtiment d’aujourd’hui s’envole' : G05.posees(u).toLocaleString('fr-FR') + ' éléments posés'; $('go').textContent = va > 0 ? 'Arrêter' : va < 0 ? 'Arrêter' : T >= FIN ? 'Revenir à aujourd’hui' : T > 0 ? 'Continuer' : 'Reconstruire la gare'; $('train').disabled = !(tr && T >= FIN && tr.etat() === 'loin'); sale = 6; if (tj && !tj.dedans()) dire();
}

/* ---- le train d'autrefois, celui du labo Véhicules ---- */
const V_ = { z: -14.79, y: .20, arret: -16 };
async function train() {
  const K = window.KwFX_VEHICULES, Cd = window.KwFX_CONDUITE, [M, J] = await Promise.all([K.charger({ THREE, GLTFLoader, base: '../vehicules-labo/modeles/', ids: ['locomotive', 'voiture'] }), fetch('ville/ligne.json').then(r => r.json())]), P = K.creer({ THREE, scene, modeles: M, qualite: chaine && chaine.etat && chaine.etat().profil === 'bas' ? 0 : 1 });
  /* la vraie voie, suivie sur la photo aérienne des années 1950, de l'est de la gare à la bouche du tunnel */
  const W = Cd.voieFerree(J.voie.map(p => [p[0], p[1] + .08, p[2]]), { boucle: false }), pA = W.proche(...J.pont[0]).s, pB = W.proche(...J.pont[1]).s, bout = (a, b) => ({ longueur: b - a, ecart: W.ecart, a: (s, o) => W.a(s + a, o) }), rails = { groupe: new THREE.Group() };
  for (const [a, b, l] of [[0, pA, true], [pA, pB, false], [pB, W.longueur, true]]) rails.groupe.add(P.rails(bout(a, b), { ballast: l, traverses: true }).groupe); P.groupe.add(rails.groupe);
  const vap = P.vapeur({ n: 150 }), ids = ['locomotive', 'voiture', 'voiture', 'voiture'], sA = W.proche(V_.arret, V_.z).s, sRetour = W.proche(-V_.arret, V_.z).s, tn = Cd.train({ voie: W, compo: ids, monde: { sol: (x, z, o) => { o.y = 0; return o; } }, aide: 1, s: 40 }), vs = ids.map(id => { const v = P.ajouter(id, { couleur: K.VEHICULES[id].couleur }); v.rail = true; return v; }); scene.add(vap.points);
  let etat = 'loin'; const cacher = c => { for (const v of vs) v.cache = c; };
  function garer(s) { tn.sens = 1; tn.s = s; tn.vf = 0; tn.pas(.005); tn.poserTrain(vs); } garer(40); rails.groupe.visible = false;
  P.regler({ nuit: 0, mouille: 0, poussiere: .2 });
  return { P, W, tn, vs, rails, sRetour, etat: () => etat, roule: () => etat === 'arrive', vider() { etat = 'loin'; garer(40); },
    voie(a) { rails.groupe.visible = a > 0; rails.groupe.position.y = -.5 * (1 - a); this.a = a; if (a < .99 && etat !== 'loin') this.vider(); },
    partir() { if (etat === 'arrive') return; garer(sA - 130); etat = 'arrive'; tn.vf = 11; sifflet(); $('train').disabled = true; },
    aLaGare() { garer(sA); etat = 'la'; dire(); }, arretRetour() { tn.sens = -1; tn.s = sRetour; tn.vf = 0; tn.pas(.005); tn.poserTrain(vs); etat = 'la'; },
    maj(dt) {
      const vu = etat !== 'loin' && (this.a || 0) > .5; vs.forEach(v => { if (!vu) v.y = -60; }); if (tj && tj.dedans()) { tj.maj(dt); sale = 6; }
      if (etat === 'arrive') { const d = sA - tn.s, v = Math.min(11, Math.sqrt(Math.max(0, 2 * .8 * d))); if (d < .03 || v < .05) { tn.vf = 0; etat = 'la'; tn.commande.gaz = 0; tn.commande.frein = 1; poser(T); dire(); } else { tn.vf = v; tn.commande.gaz = d > 70 ? .55 : .16; tn.commande.frein = 0; } tn.pas(dt); tn.poserTrain(vs); sale = 6; }
      if (vu && !(tj && tj.dedans())) sonsDehors(dt, tn, vs); if (vu) { vap.machine(vs[0], tn, dt); } vap.points.visible = vu; vap.maj(dt); P.maj(dt, cam); if (vu) sale = Math.max(sale, 2); } };
}
let ville = null, tj = null;
const rideau = f => { const e = $('rideau'); e.style.opacity = 1; setTimeout(() => { f(); sale = 20; setTimeout(() => { e.style.opacity = 0; }, 160); }, PAUSE ? 0 : 420); };

/* ---- les sons : ceux du labo Véhicules, réemployés ---- */
let ac = null, son = true; const TP = {}; let dernier = 0;
function ouvrir() { if (!ac) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } if (ac.state === 'suspended') ac.resume(); return ac; }
function tampon(n) { return TP[n] || (TP[n] = fetch('../vehicules-labo/sons/' + n + '.mp3').then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).catch(() => null)); }
async function coup(n, vol, vit, coupe) { if (!son || !ac || PAUSE) return; const b = await tampon(n); if (!b) return; const q = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); q.buffer = b; q.playbackRate.value = vit || 1; g.gain.value = vol; f.type = 'lowpass'; f.frequency.value = coupe || 18000; q.connect(f); f.connect(g); g.connect(ac.destination); q.start(); }
/* le train a son propre moteur de sons (sons-train.js) */
const ST = creerSonsTrain({ actif: () => son && !PAUSE }), DR = new THREE.Vector3(), boucle = o => { if (o) ST.maj(o.dt, o); else ST.silence(); };
function sonsDehors(dt, tn, vs) { DR.set(1, 0, 0).applyQuaternion(cam.quaternion); let m = 1e9; for (const v of vs) m = Math.min(m, Math.hypot(v.x - cam.position.x, cam.position.y - 2, v.z - cam.position.z)); const x = vs[0].x - cam.position.x, z = vs[0].z - cam.position.z, l = Math.hypot(x, z) || 1; ST.maj(dt, { tn, dist: Math.hypot(l, cam.position.y - 2), voiture: m, cote: (DR.x * x + DR.z * z) / l }); }
const sifflet = () => ST.coup('sifflet', .42, 1, 7000);
let posAv = 0; function bruitPierres(t) { const n = G05.posees(Math.max(0, T - (ENVOL - RECOUV))); if (n !== posAv && t - dernier > .075) { const k = Math.min(1, Math.abs(n - posAv) / 220); coup('choc', .05 + .13 * k, .5 + .55 * Math.random(), 900 + 900 * Math.random()); dernier = t; posAv = n; } }

/* ---- les vues ---- */
let vue = 'rue'; const VUES = { rue: [[-31, 3.2, 27], [-3, 4.3, 0]], face: [[0, 3.4, 47], [0, 5, 0]], balcon: [[-26.5, 2.1, 9.6], [-15.5, 4.7, 0]], quai: [[31, 3.3, -21.5], [4, 3.4, -9.5]], vol: [[36, 27, 42], [0, 3, -5]], ville: [[230, 185, -330], [-330, 0, 120]] };
function voir(v) { vue = v; C.maxDistance = v === 'ville' ? 1500 : 160; const [p, c] = VUES[v], a = new THREE.Vector3(...p), b = new THREE.Vector3(...c), fo = cam.aspect < 1 ? 56 : 42; cam.fov = fo; cam.updateProjectionMatrix(); const k = Math.max(1, (v === 'balcon' ? 1.15 : 1.45) / cam.aspect * Math.tan(.3665) / Math.tan(fo * Math.PI / 360)); C.target.copy(b); cam.position.copy(b).addScaledVector(a.sub(b), Math.min(k, v === 'ville' || v === 'quai' ? 1.25 : 2.3)); cam.position.y = Math.max(1.6, v === 'vol' || v === 'ville' ? cam.position.y : p[1] + (k - 1) * 1.5); if (cam.aspect < 1) C.target.y += -1.5; C.update(); document.querySelectorAll('#vues button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === v))); sale = 8; }
function taille() { const w = innerWidth, h = innerHeight; R.setSize(w, h); cam.aspect = w / h; if (tj && tj.dedans()) cam.fov = cam.aspect < 1 ? 74 : 62; cam.updateProjectionMatrix(); if (chaine && chaine.taille) chaine.taille(w, h); if (G05) G05.taille(h * R.getPixelRatio()); if (!(tj && tj.dedans())) voir(vue); }
/* sous la roche : on baisse le soleil, le ciel et leur reflet, il ne reste que la lampe de la voiture */
function assombri(k, f) { if (k < .002) return f(); const L = [], q = 1 - .965 * k, e = scene.environmentIntensity, b = scene.backgroundIntensity; scene.traverse(o => { if (o.isLight && o !== tj.lampe) { L.push([o, o.intensity]); o.intensity *= q; } }); scene.environmentIntensity = e * q; scene.backgroundIntensity = b; f(); L.forEach(([o, i]) => { o.intensity = i; }); scene.environmentIntensity = e; }
const PT = new THREE.Vector3();
function image(dt) {
  US.t.value += dt; if (tr) tr.maj(dt); const d = tj && tj.dedans(); if (!d) { C.update(); cam.position.y = Math.max(cam.position.y, .9); }
  if (ville) ville.maj(dt, d ? tr.W.proche(cam.position.x, cam.position.z).s : tr ? tr.W.proche(C.target.x, C.target.z - 12).s : 0, cam, soleil(+$('heure').value));
  US.coupe.value = !d && cam.position.z > 27 && vue !== 'ville' && vue !== 'vol' ? cam.position.z + 12 : 0;
  const f = () => { if (chaine) { if (d) { PT.set(0, 0, -14).applyQuaternion(cam.quaternion).add(cam.position); chaine.cadrer(PT, 40); } else if (vue === 'ville') chaine.cadrer(PT.set(-200, 4, 40), 420); else chaine.cadrer(PT.set(0, 4, -2), 40); chaine.maj(dt); assombri(d ? tj.sombre : 0, () => chaine.rendre()); } else assombri(d ? tj.sombre : 0, () => R.render(scene, cam)); }; f();
}
/* monter, regarder, changer de place, descendre */
function dire() { const d = tj && tj.dedans(); document.body.classList.toggle('abord', !!d); if (d) { $('etat').textContent = tj.texte(); $('sauter').hidden = !(tj.etat === 'aller' || tj.etat === 'retour'); $('sauter').textContent = tj.etat === 'aller' ? 'Aller au tunnel' : 'Aller à la gare'; $('titre').textContent = tj.etat === 'arrive' ? 'Saint-Denis d’autrefois' : 'Dans le Ti train'; } else $('titre').textContent = 'La gare de Saint-Denis'; const pret = !!(tr && ville && T >= FIN && tr.etat() === 'la' && !ville.epoque); $('monter').disabled = !pret; $('monter').hidden = !pret; $('train').hidden = pret || !!(ville && ville.epoque); }
$('monter').onclick = () => { ouvrir(); ST.ouvrir(); C.enabled = false; cam.near = .12; cam.fov = cam.aspect < 1 ? 74 : 62; cam.updateProjectionMatrix(); $('plus').hidden = true; $('bDetail').textContent = 'Les sources'; tj.monter(); };
$('place').onclick = () => tj.changer(); $('sauter').onclick = () => tj.sauter(); $('descendre').onclick = () => tj.descendre();
function descendu(ep) { C.enabled = true; cam.near = .3; cam.updateProjectionMatrix(); if (!ep) rideau(() => { tr.aLaGare(); dire(); voir('quai'); }); else if (tr.tn.s - tr.sRetour > 2) rideau(() => { tr.arretRetour(); voir('quai'); }); else voir('quai'); poser(T); dire(); if (ep) $('etat').textContent = 'Autrefois · la ville des années 1950'; }
{ let q = null; const el = R.domElement; el.addEventListener('pointerdown', e => { if (tj && tj.dedans()) { q = [e.clientX, e.clientY]; el.setPointerCapture(e.pointerId); } }); el.addEventListener('pointermove', e => { if (q && tj.dedans()) { tj.tourner(e.clientX - q[0], e.clientY - q[1]); q = [e.clientX, e.clientY]; } }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { q = null; }); }

$('go').onclick = () => { ouvrir(); ST.ouvrir(); if (ville && ville.epoque && !va) { rideau(() => { ville.epoque_(0); tr.vider(); va = -1.7; poser(T); dire(); }); return; } if (va) va = 0; else va = T >= FIN ? -1.7 : 1; if (va < 0 && tr) tr.vider(); if (va > 0) $('plus').hidden = true; poser(T); };
$('train').onclick = () => { ouvrir(); ST.ouvrir(); tr.partir(); };
$('son').onclick = e => { son = !son; e.currentTarget.setAttribute('aria-pressed', String(son)); };
$('temps').oninput = e => { va = 0; if (ville && ville.epoque) { ville.epoque_(0); tr.vider(); } poser(+e.target.value * FIN); };
$('heure').oninput = e => jour(+e.target.value);
document.querySelectorAll('#vues button').forEach(b => { b.onclick = () => voir(b.dataset.v); });
$('bDetail').onclick = () => { const o = $('plus').hidden; $('plus').hidden = !o; $('bDetail').textContent = o ? 'Fermer' : 'Les sources'; $('bDetail').setAttribute('aria-expanded', String(o)); };
addEventListener('resize', taille);
const E = window.KwGareLabo = { sons: ST, cam, C, scene, ville: () => ville, trajet: () => tj, avancer: (s, pas = .05) => { for (let t = 0; t < s; t += pas) if (tr) tr.maj(pas); dire(); }, pret: false, erreur: null, poser: t => poser(t * FIN), voir, dessiner: (n = 2, dt = .03) => { for (let i = 0; i < n; i++) image(dt); }, train: () => tr, etat: () => ({ T, fin: FIN, pieces: G05 && G05.pieces, triangles: R.info.render.triangles, appels: R.info.render.calls, profil: chaine && chaine.etat ? chaine.etat().profil : null }) };
(async () => {
  sols(); const [g] = await Promise.all([new GLTFLoader().loadAsync('modeles/gare.glb'), creerHorizon({ THREE, scene, US }).catch(e => console.warn('relief', e)), arbres().catch(e => console.warn('arbres', e))]), N = n => { let o = null; g.scene.traverse(q => { if (q.name === n) o = q; }); return o; }; g.scene.updateMatrixWorld(true);
  AU = window.KwFX_CHANTIER.creer({ THREE, scene, maille: N('aujourdhui'), table: N('aujourdhui-table'), duree: ENVOL - 1.3, chute: 1.1, hauteur: 34, sens: 's-envole', patine: .7 });
  G05 = window.KwFX_CHANTIER.creer({ THREE, scene, maille: N('gare1905'), table: N('gare1905-table'), duree: DUREE, chute: 1.75, hauteur: 34 }); FIN = ENVOL - RECOUV + G05.fin;
  jour(+$('heure').value); taille(); poser(0); $('att').hidden = true; $('go').disabled = false; E.pret = true;
  train().then(async t => { tr = t; poser(T); ville = await creerVille({ THREE, scene, GLTFLoader, renderer: R, US, V: t, qualite: chaine && chaine.etat && chaine.etat().profil === 'bas' ? 0 : 1 }); tj = creerTrajet({ THREE, ville, train: t, cam, scene, coup: ST.coup, boucle, dire, fin: descendu }); poser(T); dire(); E.voyage = true; sale = 20; }).catch(e => { console.warn('train', e); E.erreurVoyage = String(e && e.stack || e); $('train').textContent = 'Le train n’a pas pu venir'; });
  if (!PAUSE) { let t0 = 0; R.setAnimationLoop(t => { const dt = Math.min(.05, (t - t0) / 1000); t0 = t; if (document.hidden) return; if (va) { const n = T + va * dt; if (n >= FIN || n <= 0) { const m = va; va = 0; poser(n); if (m > 0 && tr) tr.partir(); } else poser(n); bruitPierres(t / 1000); } C.update(); if (tr && tr.roule()) sale = 6; if (sale-- > 0 || US.t.value === 0) image(dt || .016); else if (((t / 33) | 0) % 2 === 0) image(dt); }); }
})().catch(e => { E.erreur = String(e && e.stack || e); console.error(e); $('att').textContent = 'La gare n’a pas pu s’ouvrir. Vérifie la connexion, puis recharge la page.'; });
