/* Labos péi · l'établi v1.1 (22 décembre 2026) · Kwélafé Production · kwelafeproduction.com
 * Un objet réel, modelé dans Blender (outils/labos-blender/), monté pièce par pièce, écarté, tourné, puis essayé.
 * Atelier explicatif : ni score, ni étoile, ni minuteur, ni récompense, ni voix.
 * La fiche d'un atelier est un petit module : export default { id, modele, etapes, vues, pieces, questions, sources, monte(A) }.
 * Chaque fait porte sa preuve : « source » (un document réunionnais le dit ou le montre) ou « repère » (choix de l'atelier, à faire valider).
 * Les pièces lisent leur montage dans le modèle : et, fin, ord, dep, rd, sort, ec, geste, proto (voir outils/labos-blender/commun.py).
 * v1.1 : décor au choix (decor: 'varangue', 'hauts', 'kann', 'vanilleraie', 'rucher', 'saline', 'sud', 'cap', 'lagon', 'kour', 'ilet', 'salazie', 'pente', 'verger', 'embouchure' ou 'champthe'), sons continus (A.boucle), vues en coupe (coupe: [noms de pièces cachées]).
 * ?pause=1 fige la boucle (tests), ?et=3 ouvre une étape, ?p=0.5 un avancement, ?ecart=1 la vue écartée, ?chaine=0 le rendu simple, ?qualite=0|1|2. */
const Q = new URLSearchParams(location.search), $ = id => document.getElementById(id), L = window.Labo;
const lisse = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, borne = (x, a, b) => Math.max(a, Math.min(b, x));
/* espace insécable devant : ; ? ! » et après « : le signe ne passe jamais seul à la ligne */
const typo = o => { if (typeof o === 'string') return o.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); if (Array.isArray(o)) { o.forEach((x, i) => { if (typeof x !== 'function') o[i] = typo(x); }); return o; } if (o && Object.getPrototypeOf(o) === Object.prototype) for (const k in o) if (typeof o[k] !== 'function' && k !== 'u' && k !== 'id') o[k] = typo(o[k]); return o; };
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const VERSION = '1.1';

/* ---------- les sons : un fichier, un volume, une hauteur ---------- */
let AC = null, sortie = null; const tampons = {};
function audio() { if (!window.__labo || !window.__labo.S.snd) return null; if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); sortie = AC.createDynamicsCompressor(); sortie.connect(AC.destination); } catch (e) { return null; } } if (AC.state === 'suspended') AC.resume(); return AC; }
function charger(nom) { return tampons[nom] || (tampons[nom] = fetch('kwfx-sons/biblio/' + nom + '.mp3').then(r => { if (!r.ok) throw new Error(nom); return r.arrayBuffer(); }).then(b => AC.decodeAudioData(b)).catch(() => null)); }
function son(nom, o) {
  const a = audio(); if (!a) return; o = o || {};
  charger(nom).then(b => { if (!b) return; const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; s.playbackRate.value = o.hauteur || 1; g.gain.value = o.vol == null ? .6 : o.vol; let n = s; if (o.filtre) { const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.filtre; f.Q.value = o.q || .7; n.connect(f); n = f; } n.connect(g); g.connect(sortie); s.start(a.currentTime + (o.retard || 0)); s.onended = () => g.disconnect(); });
}

/* un son continu (feu, bouillon, vapeur) : vol 0 l'éteint en douceur */
const fonds = {}; function boucle(nom, vol, hauteur) {
  const f = fonds[nom] || (fonds[nom] = { v: 0, g: null }); f.v = vol; if (!vol && !f.g) return; const a = audio(); if (!a) { if (f.g) f.g.gain.value = 0; return; }
  if (f.g) { f.g.gain.setTargetAtTime(vol, a.currentTime, .4); if (hauteur && f.s) f.s.playbackRate.value = hauteur; return; }
  if (f.c) return; f.c = true; charger(nom).then(b => { f.c = false; if (!b || !f.v) return; const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; s.loop = true; s.playbackRate.value = hauteur || 1; g.gain.value = 0; s.connect(g); g.connect(sortie); s.start(); f.g = g; f.s = s; g.gain.setTargetAtTime(f.v, a.currentTime, .5); });
}
document.addEventListener('visibilitychange', () => { if (AC) document.hidden ? AC.suspend() : AC.resume(); });

export async function ouvrir(D) { typo(D);
  const E = { k: 1, p: 1, ecart: 0, ecartVu: 0, vue: 'ensemble', joue: false, pause: Q.get('pause') === '1', pret: false, images: 0, erreur: null, temps: 0 };
  const n = D.etapes.length; let T, r, sc, cam, ct, R = null, obj, rayon, lots = [], noeuds = [], cible = { q: null, y: 0, pos: null }, vise = null;

  /* ---------- le panneau ---------- */
  const P = $('v1'); P.innerHTML = '<div class="pas"><button type="button" id="eAv" aria-label="Étape précédente">‹</button><select id="eCh" aria-label="Choisir une étape"></select><button type="button" id="eAp" aria-label="Étape suivante">›</button></div><h2 id="eT"></h2><p id="eX"></p><div class="reg" id="ePz"><label for="eP">Avancement du geste<output id="ePv"></output></label><input id="eP" type="range" min="0" max="100" step="1" value="100"></div><button type="button" class="gros" id="eJ">Regarder faire</button><div id="eR"></div><h3>Ce que l’on sait</h3><ul class="faits" id="eF"></ul><h3>Regarder l’objet</h3><div class="vues" id="eV"></div><div class="reg"><label for="eE">Écarter les pièces<output id="eEv"></output></label><input id="eE" type="range" min="0" max="100" step="1" value="0"></div><a class="site" href="https://kwelafeproduction.com" target="_blank" rel="noopener">kwelafeproduction.com</a>';
  D.etapes.forEach((e, i) => { const o = el('option'); o.value = i + 1; o.textContent = (i + 1) + ' / ' + n + ' · ' + e.nom; $('eCh').appendChild(o); });
  Object.keys(D.vues).filter(v => !D.vues[v].cachee).forEach(v => { const b = el('button', '', D.vues[v].nom); b.type = 'button'; b.dataset.vue = v; b.onclick = () => vue(v); $('eV').appendChild(b); });
  if (L.pourquoi) L.pourquoi($('v2'), D.questions);
  $('v3').innerHTML = '<h2>D’où vient ce savoir</h2><p>' + D.methode + '</p><ul class="sources">' + D.sources.map(s => '<li>' + (s.u ? '<a href="' + s.u + '" target="_blank" rel="noopener">' + s.t + '</a>' : '<b>' + s.t + '</b>') + '<br>' + s.d + '</li>').join('') + '</ul><h3>Ce qui a été corrigé</h3><ul class="sources">' + D.corrige.map(c => '<li>' + c + '</li>').join('') + '</ul><h3>Ce qui reste à faire valider</h3><p>' + D.valider + '</p>';
  let tDit = 0; function dire(t, ms) { const d = $('dit'); d.textContent = t; d.classList.add('vu'); clearTimeout(tDit); tDit = setTimeout(() => d.classList.remove('vu'), ms || 3600); }

  function ecrire() {
    const e = D.etapes[E.k - 1]; $('eCh').value = E.k; $('eAv').disabled = E.k <= 1; $('eAp').disabled = E.k >= n; $('eT').textContent = e.titre; $('eX').textContent = e.texte;
    $('eF').innerHTML = e.faits.map(f => '<li><span class="marque' + (f.p === 'repère' ? ' repere' : '') + '">' + (f.p === 'repère' ? 'Repère, à faire valider' : 'Source : ' + f.s) + '</span>' + f.t + '</li>').join('');
    $('ePz').style.display = e.essai && !e.essai.geste ? 'none' : ''; $('eJ').textContent = e.essai ? (e.essai.bouton || 'Écouter') : 'Regarder faire'; $('eJ').style.display = e.essai && !e.essai.auto ? 'none' : '';
    const z = $('eR'); z.innerHTML = ''; (e.reglages || []).forEach(g => { const d = el('div', 'reg', '<label for="rg_' + g.id + '">' + g.nom + '<output></output></label><input type="range" id="rg_' + g.id + '" min="' + g.min + '" max="' + g.max + '" step="' + (g.pas || 1) + '">' + (g.aide ? '<small>' + g.aide + '</small>' : '')); z.appendChild(d); const i = d.querySelector('input'), o = d.querySelector('output'); i.value = A.v[g.id]; const m = () => { A.v[g.id] = +i.value; o.textContent = g.dit ? g.dit(+i.value) : i.value; }; m(); i.addEventListener('input', () => { m(); if (A.surReglage) A.surReglage(g.id, +i.value); }); });
    $('aide').textContent = e.aide || 'Glisse pour tourner autour. Touche une pièce pour savoir ce que c’est.'; $('aide').classList.remove('parti'); avance();
  }
  function avance() { $('eP').value = Math.round(E.p * 100); $('ePv').textContent = Math.round(E.p * 100) + ' %'; $('eEv').textContent = Math.round(E.ecart * 100) + ' %'; $('eE').value = Math.round(E.ecart * 100); }
  function etape(k, p) {
    k = borne(Math.round(k), 1, n); if (A.arret) A.arret(); E.k = k; const e = D.etapes[k - 1]; E.p = p == null ? 0 : p; E.joue = p == null && (!e.essai || !!e.essai.geste); if (e.essai && (!e.essai.geste || E.pause && p == null)) E.p = 1; E.ecart = 0; ecrire();
    const q = e.pose || {}; cible.q = new T.Quaternion().setFromEuler(new T.Euler(...(q.tourne || [0, 0, 0]))); cible.pos = new T.Vector3(...(q.place || [0, 0, 0])); vue(e.vue || 'ensemble'); if (A.surEtape) A.surEtape(k, e); placer();
  }
  function vue(v, net) {
    E.vue = v; document.querySelectorAll('[data-vue]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vue === v)); const w = D.vues[v]; if (w && obj) couper(w.coupe); if (!cam || !w) return; const a = cam.aspect, f = Math.max(1, (w.large || 1.15) / a); const c = new T.Vector3(...w.cible), o = new T.Vector3(...w.oeil).sub(c).multiplyScalar(f).add(c);
    vise = { o, c, t: net || E.pause ? 1 : 0, o0: cam.position.clone(), c0: ct.target.clone() }; if (w.tourne) cible.q = new T.Quaternion().setFromEuler(new T.Euler(...w.tourne)); else if (E.k) { const q = D.etapes[E.k - 1].pose || {}; cible.q = new T.Quaternion().setFromEuler(new T.Euler(...(q.tourne || [0, 0, 0]))); }
  }

  /* la coupe : une vue peut cacher des pièces (nom entier, ou début de nom suivi de *) pour montrer l'intérieur */
  function couper(c) { const f = N => (c || []).some(x => x.endsWith('*') ? N.nom.startsWith(x.slice(0, -1)) : N.nom === x); E.coupe = !!c; noeuds.forEach(N => { N.coupe = f(N); }); placer(); if (A.surCoupe) A.surCoupe(E.coupe); }

  /* ---------- les pièces ---------- */
  function lire(scene) {
    const parGeo = new Map(); obj = new T.Group(); sc.add(obj); base = { p: new T.Vector3(), q: new T.Quaternion() }; A.decale = new T.Vector3(); A.penche = new T.Quaternion();
    scene.updateMatrixWorld(true);
    scene.children.slice().forEach(o => {
      const u = o.userData || {}, N = { nom: o.name, u, pos: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), et: u.et || 1, fin: u.fin || 99, ord: u.ord || 0, dep: new T.Vector3(...(u.dep || [0, 0, 0])), ec: new T.Vector3(...(u.ec || [0, 0, 0])), sort: u.sort ? new T.Vector3(...u.sort) : null, qd: u.rd ? new T.Quaternion().setFromEuler(new T.Euler(...u.rd)) : null, vu: false, m: new T.Matrix4(), libre: null };
      const ms = []; o.traverse(x => { if (x.isMesh) ms.push(x); }); if (u.proto) { A.modeles[o.name] = ms; return; }
      noeuds.push(N); A.pieces[o.name] = N; ms.forEach(x => { const k = x.geometry.uuid + x.material.uuid; if (!parGeo.has(k)) parGeo.set(k, { x, l: [] }); parGeo.get(k).l.push(N); });
    });
    parGeo.forEach(({ x, l }) => {
      let m; if (l.length > 1) { m = new T.InstancedMesh(x.geometry, x.material, l.length); m.instanceMatrix.setUsage(T.DynamicDrawUsage); } else { m = new T.Mesh(x.geometry, x.material); m.matrixAutoUpdate = false; if (x.morphTargetInfluences) { m.updateMorphTargets(); } }
      m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.userData.noeuds = l; if (x.material.map) x.material.map.anisotropy = 4; obj.add(m); lots.push({ m, l }); l.forEach(N => (N.mailles = N.mailles || []).push(m));
    });
  }
  const _p = { p: null, q: null, z: null };
  function placer() {
    if (!T) return; _p.p = _p.p || new T.Vector3(); _p.q = _p.q || new T.Quaternion(); _p.z = _p.z || new T.Matrix4().makeScale(0, 0, 0); const e = E.ecartVu, D1 = .42;
    for (const N of noeuds) {
      let v = E.k >= N.et && E.k <= N.fin && !N.coupe && !(N.libre && N.libre.cache), t = 1;
      if (v && E.k === N.et) { t = lisse((E.p - N.ord * (1 - D1)) / D1); if (E.p <= N.ord * (1 - D1) && E.p < 1) v = false; }
      _p.p.copy(N.pos).addScaledVector(N.dep, 1 - t).addScaledVector(N.ec, e); _p.q.copy(N.q); if (N.qd && t < 1) { const i = new T.Quaternion(); i.slerp(N.qd, 1 - t); _p.q.premultiply(i); }
      if (v && N.sort && E.k === N.fin) { const s = lisse((E.p - .15) / .75); _p.p.addScaledVector(N.sort, s); if (s >= 1) v = false; }
      if (N.libre) { if (N.libre.pos) _p.p.add(N.libre.pos); if (N.libre.q) _p.q.premultiply(N.libre.q); }
      N.vu = v; if (v) N.m.compose(_p.p, _p.q, N.s); else N.m.copy(_p.z);
    }
    for (const { m, l } of lots) { if (m.isInstancedMesh) { let vu = false; l.forEach((N, i) => { m.setMatrixAt(i, N.m); vu = vu || N.vu; }); m.instanceMatrix.needsUpdate = true; m.boundingSphere = null; m.visible = vu; } else { m.matrix.copy(l[0].m); m.matrixWorldNeedsUpdate = true; m.visible = l[0].vu; } }
    if (A.surPlace) A.surPlace(E);
  }

  /* ---------- ce que la fiche peut faire ---------- */
  const A = { v: {}, pieces: {}, modeles: {}, E, dire, son, boucle, etape, vue, version: VERSION, placer: () => placer(), surMaj: null, surToucher: null, surEtape: null, surReglage: null, surPlace: null, arret: null,
    groupe: () => obj, trois: () => T, camera: () => cam, rendu: () => r, scene: () => sc,
    maille: nom => A.pieces[nom] && A.pieces[nom].mailles[0],
    /* une membrane qui tremble : on déplace les points du disque le long de l'axe de la peau */
    membrane(nom, axe, R0) { const m = A.maille(nom), g = m.geometry.attributes.position, b = g.array.slice(), o = [0, 1, 2].filter(i => i !== axe), M = { a: 0, t: 0, x: 0, y: 0, frapper(f, x, y) { M.a = f; M.t = 0; M.x = x || 0; M.y = y || 0; }, maj(dt) { if (M.a < .002) { if (M.a) { g.array.set(b); g.needsUpdate = true; M.a = 0; } return; } M.t += dt; M.a *= Math.exp(-dt * 7); const c = Math.cos(M.t * 62) * M.a; for (let i = 0; i < g.count; i++) { const x = b[i * 3 + o[0]], y = b[i * 3 + o[1]], d = Math.hypot(x, y) / R0; if (d < 1) { const l = Math.hypot(x - M.x, y - M.y) / R0; g.array[i * 3 + axe] = b[i * 3 + axe] + c * (1 - d * d) * Math.cos(l * 4.2 - M.t * 20); } } g.needsUpdate = true; } }; return M; }
  };
  D.etapes.forEach(e => (e.reglages || []).forEach(g => { A.v[g.id] = g.val; }));

  /* ---------- la scène ---------- */
  function qualite() { if (Q.get('qualite') != null) return +Q.get('qualite'); const c = (window.KwFX_NETTETE ? KwFX_NETTETE.coeurs() : navigator.hardwareConcurrency || 4), p = Math.min(innerWidth, innerHeight); return c <= 2 ? 0 : c <= 4 || p < 500 ? 1 : 2; }
  async function glb(nom) {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), ld = new GLTFLoader(), u = 'modeles/' + nom + '.glb';
    const bon = await fetch(u).then(x => x.ok && !/text\/html/.test(x.headers.get('content-type') || '') ? x.arrayBuffer() : null).catch(() => null); let b = bon;
    if (!b) { const j = await fetch(u + '.json').then(x => x.json()), s = atob(j.glb), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); b = a.buffer; }
    return new Promise((ok, ko) => ld.parse(b, '', g => ok(g.scene), ko));
  }
  async function monter() {
    const DEH = ['hauts', 'kann', 'vanilleraie', 'rucher', 'saline', 'sud', 'cap', 'lagon', 'kour', 'ilet', 'salazie', 'pente', 'verger', 'embouchure', 'champthe'].includes(D.decor); T = await import('three'); const { OrbitControls } = await import('three/addons/controls/OrbitControls.js'); let Sky = null; try { Sky = (await import('three/addons/objects/Sky.js')).Sky; } catch (e) {}
    const c = el('canvas'); c.id = 'c3'; $('scene').insertBefore(c, $('dit')); r = new T.WebGLRenderer({ canvas: c, antialias: true, powerPreference: 'high-performance' }); const ql = qualite(); r.setPixelRatio((window.KwFX_NETTETE ? KwFX_NETTETE.finesse(ql >= 2 ? 2 : 1.5) : Math.min(devicePixelRatio || 1, ql >= 2 ? 2 : 1.5))); if (window.KwFX_NETTETE) KwFX_NETTETE.veiller(r, { taille });
    sc = new T.Scene(); sc.background = new T.Color('#9fb4b4'); cam = new T.PerspectiveCamera(28, 1.5, .1, DEH ? 900 : 400); rayon = new T.Raycaster(); const ciel = new T.HemisphereLight('#dfe9ee', '#6b5138', 1.1), so = new T.DirectionalLight('#fff0d8', 2.6); so.position.set(-6, 10, 9); sc.add(ciel, so);
    ct = new OrbitControls(cam, $('scene')); ct.enableDamping = true; ct.dampingFactor = .09; ct.enablePan = false; ct.maxPolarAngle = Math.PI * .497; ct.minAzimuthAngle = -1.25; ct.maxAzimuthAngle = 1.25; ct.minDistance = D.proche || 3; ct.maxDistance = D.loin || 60;
    if (window.KwFX_CHAINE && Sky && Q.get('chaine') !== '0') { try { R = KwFX_CHAINE.creer({ THREE: T, renderer: r, scene: sc, camera: cam, Sky, heure: 9, lumieres: [ciel, so], sol: false, soleil: { direction: [-.42, .62, .66] }, soleilForce: 13, vouteForce: .34, environnementForce: .2, rayon: D.rayon || 9, biaisNormal: .014 * Math.max(1, (D.rayon || 9) / 11), nuages: 0, brume: DEH ? [80, 700] : [60, 300], exposition: .3, profil: ['bas', 'moyen', 'haut'][ql], cadence: 33.3, image: { aoRayon: .35, rayons: 0, reflets: false }, ...(D.lumiere || {}) }); } catch (e) { console.warn('[établi] chaîne de rendu indisponible', e); R = null; } }
    if (!R) { r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = .95; r.shadowMap.enabled = true; so.castShadow = true; so.shadow.mapSize.set(2048, 2048); const s = (D.rayon || 9); Object.assign(so.shadow.camera, { left: -s, right: s, top: s, bottom: -s }); so.shadow.normalBias = .03; }
    const [va, mo] = await Promise.all([glb(D.decor || 'varangue').catch(() => null), glb(D.modele)]);
    if (va && DEH) dehors(va); else if (va) { va.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = o.name === 'plinthe'; if (o.material.map) o.material.map.anisotropy = 4; } }); sc.add(va); }
    lire(mo); if (D.monte) D.monte(A); taille(); new ResizeObserver(taille).observe($('scene')); toucher();
  }
  /* le champ des Hauts : les pieds de géranium et les touffes sont recopiés par la carte graphique ; l'océan est un plan, loin en bas */
  function dehors(va) {
    va.updateMatrixWorld(true); const g = new Map(); va.traverse(o => { if (o.isMesh) { const k = o.geometry.uuid + o.material.uuid; if (!g.has(k)) g.set(k, []); g.get(k).push(o); } }); const moins = qualite() < 1 ? 2 : 1;
    g.forEach(l => { let m; if (l.length > 1) { const u = /^mr-/.test(l[0].name) ? l : l.filter((o, i) => i % moins === 0); /* mr- : une pierre de mur, on n'en saute aucune */  m = new T.InstancedMesh(l[0].geometry, l[0].material, u.length); u.forEach((o, i) => m.setMatrixAt(i, o.matrixWorld)); m.castShadow = false; if (m.material.side !== undefined) m.material.side = T.DoubleSide; } else { m = new T.Mesh(l[0].geometry, l[0].material); m.applyMatrix4(l[0].matrixWorld); if (m.material.map) m.material.map.anisotropy = 8; } m.receiveShadow = true; m.frustumCulled = false; sc.add(m); });
    const mer = new T.Mesh(new T.CircleGeometry(840, 72), new T.MeshStandardMaterial({ color: 0x2f6f92, roughness: .32, metalness: 0 })); if (qualite() < 1) { mer.material.fog = false; mer.material.roughness = 1; mer.material.color.set(0x4f86a4); } /* profil bas : la brume s'ajoute après la correction de lumière et virait au turquoise */ mer.rotation.x = -Math.PI / 2; mer.position.set(0, D.mer == null ? -58 : D.mer, 0); sc.add(mer); A.mer = mer;
  }
  function taille() { const s = $('scene'), w = s.clientWidth || 640, h = s.clientHeight || 400, av = cam.aspect; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (Math.abs(av - cam.aspect) > .02 && E.pret) vue(E.vue, true); if (E.pause && E.pret) dessiner(0); }

  /* ---------- le doigt ---------- */
  function sous(e) { const b = $('scene').getBoundingClientRect(); rayon.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height * 2 - 1)), cam); const h = rayon.intersectObjects(lots.filter(l => l.m.visible).map(l => l.m).concat(A.touche || []), false)[0]; if (!h) return null; const N = h.object.userData.geste ? { nom: h.object.userData.geste, u: {}, rang: h.instanceId } : h.object.userData.noeuds[h.instanceId || 0]; return { N, geste: N.u.geste || N.nom, point: h.point, local: obj.worldToLocal(h.point.clone()), rayon: rayon.ray, x: e.clientX, y: e.clientY }; }
  function toucher() {
    let d = null; const z = $('scene');
    z.addEventListener('pointerdown', e => { if (!E.pret) return; const t = sous(e); d = { x: e.clientX, y: e.clientY, t, id: e.pointerId, bouge: false, prise: false }; if (t && D.etapes[E.k - 1].essai && A.surToucher && A.surToucher('debut', t, e)) { d.prise = true; ct.enabled = false; $('aide').classList.add('parti'); } }, true);
    addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) d.bouge = true; if (d.prise) A.surToucher('glisse', { x: e.clientX, y: e.clientY, dx: e.clientX - d.x, dy: e.clientY - d.y, t: d.t }, e); });
    const f = e => { if (!d || e.pointerId !== d.id) return; if (d.prise) { A.surToucher('fin', d, e); } else if (!d.bouge && d.t && e.type === 'pointerup') { const p = D.pieces[d.t.geste] || D.pieces[d.t.N.nom]; if (p) dire(p, 5200); } if (d.bouge) $('aide').classList.add('parti'); ct.enabled = true; d = null; };
    addEventListener('pointerup', f); addEventListener('pointercancel', f);
  }

  /* ---------- la boucle ---------- */
  function avancer(dt) {
    E.temps += dt; let b = false; if (E.joue) { E.p = Math.min(1, E.p + dt / (D.etapes[E.k - 1].duree || 4)); if (E.p >= 1) E.joue = false; avance(); b = true; }
    if (Math.abs(E.ecart - E.ecartVu) > .001) { E.ecartVu += (E.ecart - E.ecartVu) * Math.min(1, dt * 6); b = true; } else if (E.ecart !== E.ecartVu) { E.ecartVu = E.ecart; b = true; }
    if (A.surMaj) b = A.surMaj(dt, E) || b; if (b) placer();
    const k = Math.min(1, dt * 4.5); if (cible.q) { base.q.slerp(cible.q, k); base.p.lerp(cible.pos, k); asseoir(); }
    if (vise) { vise.t = Math.min(1, vise.t + dt / 1.1); const t = lisse(vise.t); cam.position.lerpVectors(vise.o0, vise.o, t); ct.target.lerpVectors(vise.c0, vise.c, t); if (vise.t >= 1) vise = null; }
  }
  /* la pose de l'étape, plus ce que la fiche ajoute (A.decale, A.penche) */
  let base = null; function asseoir() { obj.position.copy(base.p).add(A.decale); obj.quaternion.copy(base.q).multiply(A.penche); }
  function poser() { if (cible.q) { base.q.copy(cible.q); base.p.copy(cible.pos); asseoir(); } if (vise) { cam.position.copy(vise.o); ct.target.copy(vise.c); vise = null; } E.ecartVu = E.ecart; placer(); }
  function dessiner(dt) { ct.update(); if (R) { R.maj(dt || 0); R.rendre(); } else r.render(sc, cam); E.images++; }
  let der = 0; function tourner(t) { requestAnimationFrame(tourner); if (E.pause || document.hidden) { der = 0; return; } const dt = der ? Math.min(.05, (t - der) / 1000) : .016; der = t; avancer(dt); dessiner(dt); }

  $('eAv').onclick = () => etape(E.k - 1); $('eAp').onclick = () => etape(E.k + 1); $('eCh').onchange = e => etape(+e.target.value);
  $('eP').addEventListener('input', e => { E.joue = false; E.p = +e.target.value / 100; avance(); placer(); }); $('eE').addEventListener('input', e => { E.ecart = +e.target.value / 100; avance(); });
  $('eJ').onclick = () => { const e = D.etapes[E.k - 1]; if (e.essai) { if (A.surEssai) A.surEssai(); return; } E.p = 0; E.joue = true; avance(); placer(); };
  L.init({ jeu: D.id, onMode() {} }); L.fit($('cv')); L.loop(null, null); A.v = Object.assign(A.v, D.valeurs || {});
  window.KwEtabli = { version: VERSION, pret: () => E.pret, erreur: () => E.erreur, etat: () => ({ k: E.k, p: E.p, ecart: E.ecart, vue: E.vue, images: E.images, chaine: !!R, pieces: noeuds.length, vues: noeuds.filter(x => x.vu).length, triangles: r ? r.info.render.triangles : 0, appels: r ? r.info.render.calls : 0 }), etape: (k, p) => { etape(k, p); poser(); }, ecarter: x => { E.ecart = x; avance(); poser(); }, vue: v => { vue(v, true); poser(); }, avancer, dessiner, pause: x => { E.pause = !!x; }, atelier: A, fiche: D };
  try { await monter(); } catch (e) { E.erreur = String(e && e.message || e); console.warn('[établi]', e); $('aide').textContent = 'La vue en relief ne s’ouvre pas sur cet appareil. Les explications restent lisibles à côté.'; E.k = +(Q.get('et') || 1); ecrire(); return window.KwEtabli; }
  const k0 = Q.get('et') ? +Q.get('et') : D.ouvre || n; E.pret = true; etape(k0, Q.get('p') != null ? +Q.get('p') : 1); E.ecart = +(Q.get('ecart') || 0); avance(); if (Q.get('vue')) vue(Q.get('vue'), true); poser(); ct.update(); if (E.pause) dessiner(0); requestAnimationFrame(tourner);
  return window.KwEtabli;
}
