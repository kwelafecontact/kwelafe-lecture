/* Les sons de « Toute la vie, vue de haut » : l'île s'écoute selon l'heure, l'endroit que l'on regarde et le temps qu'il fait. Rien ne se charge et rien ne joue avant un toucher sur « Écouter l'île ».
 * Première partie : calcul pur, testé sous Node (quelles nappes, à quel niveau, qui peut se faire entendre). Seconde partie : le lecteur.
 * Tous les sons existaient déjà : le Bestiaire (jeux/bestiaire-reunion/sons/), les chants du grillon et de la sauterelle (jeux/bestiaire-labo/sons/), la pluie et le vent de KwFX Météo. Aucune voix humaine.
 * Ce sont des bruitages fabriqués, pas des enregistrements de l'île, et l'écran le dit. Repères : tous les niveaux, les pauses entre deux cris, l'altitude où une nappe passe à l'autre. Les volumes de départ sont égalisés d'après une mesure, personne ne les a réglés à l'oreille. */
const borne = (x, a, b) => x < a ? a : x > b ? b : x, rampe = (x, a, b) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const jour = h => { h = ((h % 24) + 24) % 24; return rampe(h, 5.3, 6.5) * (1 - rampe(h, 17.9, 19)); };
/* fichier et correction de volume : chaque nappe est ramenée à la même force moyenne (-24 dB) d'après ffmpeg volumedetect */
const M = '../kwfx-meteo-labo/kwfx-sons/biblio/meteo/', dB = x => Math.pow(10, (-24 - x) / 20);
export const NAPPES = { jardin: ['ambiance-jardin', dB(-22)], pentes: ['ambiance-pentes', dB(-21.3)], foret: ['ambiance-foret', dB(-25.2)], nuit: ['ambiance-nuit', dB(-20.9)], plage: ['ambiance-plage', dB(-27.8)], large: ['ambiance-large', dB(-24)], lagon: ['ambiance-lagon', dB(-28.1)], etang: ['ambiance-etang', dB(-21.8)], riviere: ['ambiance-riviere', dB(-22.9)], falaise: ['ambiance-falaise', dB(-23.5)],
  'pluie-fine': [M + 'pluie-fine.mp3', dB(-28.1)], 'pluie-forte': [M + 'pluie-forte.mp3', dB(-23.4)], cyclone: [M + 'vent-cyclone.mp3', dB(-23)] };
/* ce que l'on regarde : part de mer, bord de mer, altitude moyenne des terres. haut(x, z) en km, sous 0,002 = la mer ; R : rayon regardé, en km */
export function paysage(haut, x, z, R) { let n = 0, mer = 0, alt = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { if (i * i + j * j > 12) continue; const h = haut(x + i / 3 * R, z + j / 3 * R); n++; if (h < .002) mer++; else alt += h * 1000; } const t = n - mer, m = mer / n; return { mer: m, cote: 4 * m * (1 - m), alt: t ? alt / t : 0 }; }
/* e : { h, mer, cote, alt, pres (0 toute l'île, 1 tout près), pluie, vent (0 à 1), lieu (une nappe propre à l'endroit, vue de près) } ; rend au plus quatre nappes, la plus forte d'abord */
export function nappes(e) {
  const J = jour(e.h), p = borne(e.pluie || 0, 0, 1), v = borne(((e.vent || 0) - .5) * 2, 0, 1), t = 1 - e.mer, a = e.alt, sec = 1 - .8 * rampe(p, .05, .6), N = {}, calme = 1 - .85 * v;
  if (e.lieu) { const terre = /^(jardin|pentes|foret)$/.test(e.lieu); N[e.lieu] = (terre ? J * sec : 1) * calme; if (e.lieu !== 'lagon' && e.lieu !== 'large') N.nuit = Math.max(N.nuit || 0, (1 - J) * (terre || e.lieu === 'nuit' ? 1 : .5) * (1 - .5 * p) * calme); if (e.lieu === 'nuit') N.jardin = J * sec * calme; }
  else {
    const bas = 1 - rampe(a, 250, 750), haute = rampe(a, 900, 1500), g = Math.sqrt(t) * calme; N.jardin = J * bas * g * sec; N.foret = J * haute * g * sec; N.pentes = J * (1 - bas) * (1 - haute) * g * sec; N.nuit = (1 - J) * g * (1 - .5 * p);
    N.plage = .7 * e.cote * (.3 + .7 * (e.pres || 0)) * calme; N.large = .8 * rampe(e.mer, .35, .95) * calme;
  }
  N['pluie-fine'] = rampe(p, .04, .3) * (1 - rampe(p, .45, .75)); N['pluie-forte'] = rampe(p, .45, .8); N.cyclone = v; const k = .5 + .5 * (e.lieu ? 1 : e.pres || 0);
  return Object.keys(N).map(n => ({ n, v: borne(N[n], 0, 1) * k })).filter(x => x.v > .03).sort((x, y) => y.v - x.v).slice(0, 4);
}
/* ce que l'on entend de chacun. s : les prises ; v : force ; t : 1, il se fait entendre de lui-même (0 : seulement si on le touche) ; nuit : seulement la nuit ; dit : ce que c'est. Absent de la liste : aucun son. */
export const VOIX = {
  papangue: { s: ['papangue-cri-1', 'papangue-cri-2', 'papangue-cri-3'], v: .7, t: .5, dit: 'son cri' }, tectec: { s: ['tectec-chant', 'tectec-cri'], v: .6, t: 1, dit: 'son chant' }, vierge: { s: ['vierge-chant', 'vierge-cri'], v: .6, t: 1, dit: 'son chant' }, merle: { s: ['merle-chant', 'merle-cri'], v: .75, t: 1, dit: 'son chant' }, 'oiseau-blanc': { s: ['blanc-chant', 'blanc-cri'], v: .5, t: 1, dit: 'son chant' }, 'oiseau-vert': { s: ['vert-chant', 'vert-cri'], v: .5, t: 1, dit: 'son chant' }, cardinal: { s: ['cardinal-chant', 'cardinal-cri'], v: .5, t: 1, dit: 'son chant' },
  hirondelle: { s: ['hirondelle-cri'], v: .5, t: .7, dit: 'son cri' }, salangane: { s: ['salangane-cri'], v: .5, t: .7, dit: 'son cri' }, 'paille-en-queue': { s: ['paille-cri'], v: .65, t: .9, dit: 'son cri' }, butor: { s: ['butor-cri'], v: .55, t: .4, dit: 'son cri' }, 'poule-d-eau': { s: ['poule-cri'], v: .6, t: .7, dit: 'son cri' },
  tangue: { s: ['tangue-fouille'], v: .5, t: .5, dit: 'il fouille les feuilles' }, rat: { s: ['rat-cri'], v: .5, t: 0, dit: 'son cri' }, souris: { s: ['souris-cri'], v: .4, t: 0, dit: 'son cri' }, chat: { s: ['chat-miaule'], v: .55, t: 0, dit: 'son miaulement' }, endormi: { s: ['endormi-souffle'], v: .5, t: 0, dit: 'son souffle de menace' }, 'lezard-bourbon': { s: ['gecko-cri'], v: .4, t: 0, dit: 'son petit cri' }, grenouille: { s: ['grenouille-chant-1', 'grenouille-chant-2'], v: .6, t: 1, nuit: true, dit: 'l\'appel du mâle' },
  'petit-molosse': { s: ['molosse-cri'], v: .45, t: .6, dit: 'les cris de la colonie' }, taphien: { s: ['taphien-cri'], v: .45, t: .5, dit: 'son cri' }, 'tortue-verte': { s: ['tortue-souffle'], v: .55, t: 0, dit: 'son souffle' }, 'dauphin-long-bec': { s: ['dauphin-souffle'], v: .6, t: .5, dit: 'son souffle' }, 'grand-dauphin': { s: ['dauphin-souffle'], v: .6, t: .5, dit: 'son souffle' }, 'baleine-a-bosse': { s: ['baleine-souffle', 'baleine-souffle-2'], v: .75, t: .8, dit: 'son souffle' },
  grillon: { s: ['chants'], de: .10, a: 2.62, v: .3, t: 1, nuit: true, dit: 'son chant' }, sauterelle: { s: ['chants'], de: 3.25, a: 7.25, v: .3, t: 0, nuit: true, dit: 'son chant, si aigu que certains ne l\'entendent pas' }
};
/* a-t-il quelque chose à dire en ce moment ? etat : { vu, dort } ; force de 0 à 1 */
export function parle(id, h, etat, pluie, vent) { const V = VOIX[id]; if (!V || !V.t || !etat.vu || etat.dort || (vent || 0) > .7 || V.nuit && jour(h) > .4) return 0; const matin = rampe(h, 5, 5.8) * (1 - rampe(h, 7.5, 9)); return V.t * (1 - .85 * rampe(pluie || 0, .05, .6) * (/dauphin|baleine|grenouille/.test(id) ? 0 : 1)) * (1 + (/chant/.test(V.dit) && !V.nuit ? matin : 0)); }
/* secondes avant le prochain : ils se répondent plus vite au lever du jour */
export const pause = (h, q) => (1.3 + 2.2 * q) * (1 - .45 * rampe(h, 5, 5.8) * (1 - rampe(h, 7.5, 9)));
/* le geste du chasseur, au moment où tout se joue ; avant : ce qu'on entend pendant l'approche. Jamais un cri de proie. */
export const GESTES = { papangue: 'papangue-aile', vierge: 'aile-petite', 'oiseau-blanc': 'aile-petite', hirondelle: 'aile-petite', salangane: 'aile-petite', endormi: 'endormi-langue', agame: 'gecko-croque', grenouille: 'grenouille-langue', butor: 'eau-bec', 'paille-en-queue': 'eclaboussure', 'anax-imperator': 'molosse-aile', chat: 'tangue-fouille', 'petit-molosse': 'molosse-aile', taphien: 'taphien-aile' };
export const AVANT = { 'petit-molosse': 'sonar', taphien: 'sonar' };          // leur vrai sonar est inaudible : il est ralenti, comme dans le Bestiaire
/* les petits, quand on suit leur famille : seulement ceux dont le Bestiaire a déjà le bruit */
export const PETITS = { tangue: ['tangue-petits'], chat: ['chaton-cri-1', 'chaton-cri-2'], papangue: ['papangue-cri-2', 'papangue-cri-3'] };
/* la nappe d'un décor vu de près (les noms de décor de vie.js) */
export const LIEUX = { vol: 'pentes', branche: 'jardin', nage: 'lagon', sable: 'plage', foret: 'foret', falaise: 'falaise', etang: 'etang', jardin: 'jardin', tronc: 'foret', vacoa: 'falaise', sousbois: 'nuit', gites: 'nuit', verger: 'nuit', large: 'large', cote: 'large', lagon: 'lagon', riviere: 'riviere' };

/* ------------------------------------------------------------ le lecteur */
export function lecteur({ C, base = '../bestiaire-reunion/sons/', chants = '../bestiaire-labo/sons/chants.mp3' }) {
  const S = { on: false, erreur: false, joues: [], nappes: [] }, AC = window.AudioContext || window.webkitAudioContext, cours = {}, tampons = {}; let ctx = null, sortie = null, paquet = null, image = 0, veille = 0, tN = 0, prochain = 1, dernier = '', en = 0, scene = null, fait = 0, monde = null, tSonar = 0, tPetits = 2;
  const lire = u => fetch(u).then(r => { if (!r.ok) throw new Error(r.status + ' ' + u); return r.arrayBuffer(); }), decoder = b => new Promise((ok, non) => ctx.decodeAudioData(b, ok, non));
  const tout = () => paquet = paquet || fetch(base + 'index.json').then(r => { if (!r.ok) throw new Error('index des sons'); return r.json(); }).then(x => lire(base + x.fichier).then(b => ({ sons: x.sons, b })));
  const prendre = n => tampons[n] = tampons[n] || (n === 'chants' ? lire(chants) : /\.mp3$/.test(n) ? lire(n) : tout().then(P => { const q = P.sons[n]; if (!q) throw new Error('son inconnu : ' + n); return P.b.slice(q[0], q[0] + q[1]); })).then(decoder).catch(e => { console.warn('son', e); S.manque = (S.manque || []).concat(n); return null; });
  function jouer(n, v, pan, V) {
    if (!S.on || en > 5 || v < .01) return; en++; prendre(n).then(b => { if (!b || !S.on || !ctx) { en--; return; } const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; if (!V || !V.a) s.playbackRate.value = .96 + .08 * Math.random(); g.gain.value = v; s.connect(g); if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = borne(pan || 0, -.85, .85); g.connect(p); p.connect(sortie); } else g.connect(sortie); s.onended = () => { en--; };
      if (V && V.a) { const d = V.a - V.de, t = ctx.currentTime; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .05); g.gain.setValueAtTime(v, t + d - .12); g.gain.linearRampToValueAtTime(0, t + d); s.start(t, V.de, d); } else s.start(); S.joues.push(n); if (S.joues.length > 60) S.joues.shift(); });
  }
  function regler(l) {
    S.nappes = l; const t = ctx.currentTime, vifs = new Set(l.map(x => x.n)); Object.keys(cours).forEach(n => { if (vifs.has(n)) return; const c = cours[n]; delete cours[n]; c.fini = true; if (c.g) { c.g.gain.setTargetAtTime(0, t, .3); c.s.stop(t + 2); } });
    l.forEach(x => { const v = .55 * x.v * NAPPES[x.n][1]; let c = cours[x.n]; if (c) { c.v = v; if (c.g) c.g.gain.setTargetAtTime(v, t, .3); return; } c = cours[x.n] = { v }; prendre(NAPPES[x.n][0]).then(b => { if (!b || c.fini || !S.on) return; c.s = ctx.createBufferSource(); c.g = ctx.createGain(); c.s.buffer = b; c.s.loop = true; c.g.gain.value = 0; c.s.connect(c.g); c.g.connect(sortie); c.s.start(0, Math.random() * b.duration); c.g.gain.setTargetAtTime(c.v, ctx.currentTime, .4); }); });
  }
  const dire = (id, v, x) => { const V = VOIX[id]; if (!V) return false; jouer(V.s[Math.floor(Math.random() * V.s.length)], V.v * v, x === undefined ? 0 : (x / innerWidth * 2 - 1) * .8, V); return true; };
  /* appelé par le toucher lui-même : sans cela, iPhone et iPad gardent le silence */
  S.lancer = () => { if (!AC) { S.erreur = true; return Promise.resolve(false); } if (!ctx) { ctx = new AC(); const c = ctx.createDynamicsCompressor(); sortie = ctx.createGain(); sortie.gain.value = .85; sortie.connect(c); c.connect(ctx.destination); S.ctx = ctx; S.sortie = c; } ctx.resume(); S.on = true; S.erreur = false; image = performance.now(); clearInterval(veille); veille = setInterval(() => { if (ctx.state === 'running' && (document.hidden || performance.now() - image > 3000)) ctx.suspend(); }, 500); tN = 0; prochain = .8;          // page cachée ou carte arrêtée : silence
    return tout().then(() => true, e => { console.error(e); paquet = null; S.erreur = true; S.couper(); return false; }); };
  S.couper = () => { S.on = false; clearInterval(veille); if (!ctx) return; Object.keys(cours).forEach(n => { const c = cours[n]; c.fini = true; if (c.g) c.s.stop(); delete cours[n]; }); S.nappes = []; if (monde) { monde.surSon = null; monde = null; } ctx.suspend(); };
  S.toucher = o => S.on && dire(o.id, 1, o.ex);
  /* à chaque image. X : la vue de haut ; L : la vue de près d'un animal (ou null) ; pres : on est descendu voir quelque chose */
  S.image = (dt, X, L, pres, cam, B, mot) => {
    if (!S.on) return; image = performance.now(); if (ctx.state !== 'running' && !document.hidden) ctx.resume(); const h = C.heure(), pl = Math.min(1, C.pluie()), ve = Math.min(1, C.vent());
    if ((tN -= dt) < 0) { tN = .25; if (pres && mot) regler(nappes({ h, lieu: LIEUX[mot] || 'pentes', mer: 0, cote: 0, alt: 0, pluie: pl, vent: ve })); else { const c = C.ctl.target, d = X.scene ? 4 : C.cam.position.distanceTo(c), R = borne(.42 * d, 1, 27); regler(nappes(Object.assign(paysage(C.HS, X.scene ? X.scene.x : c.x, X.scene ? X.scene.z : c.z, R), { h, pres: 1 - rampe(R, 2, 26), pluie: pl, vent: ve }))); } }
    /* de près : ce que chaque animal du Bestiaire fait vraiment, comme dans son labo */
    const M2 = L && L.D && L.D.monde || null; if (M2 !== monde) { if (monde) monde.surSon = null; monde = M2; if (M2 && B) M2.surSon = (n, a, f) => { const l = B.SONS[n]; if (!l) return; const p = a && (a.p || a), d = p ? cam.position.distanceTo(p) : 1; jouer(l[Math.floor(Math.random() * l.length)], .5 * (f == null ? 1 : f) * Math.min(1, Math.pow(1.6 * L.d / Math.max(d, .01), 1.25)), 0); }; }
    if (pres) return;
    if (X.scene) { const Q = X.scene, K = X.K(), T = K.INSTANT[Q.C.style], x = Q.points && Q.points[0] ? (Q.points[0][0] / innerWidth * 2 - 1) * .8 : 0; if (scene !== Q) { scene = Q; fait = 0; tSonar = 0; } if (AVANT[Q.C.qui] && Q.u > 0 && Q.u < T && (tSonar -= dt) < 0) { tSonar = Q.u > T - .2 ? .28 : .8; jouer(AVANT[Q.C.qui], .3, x); } if (!fait && Q.u >= T - .02) { fait = 1; jouer(GESTES[Q.C.qui], .75, x); } return; }
    if (X.suivi) { if (PETITS[X.suivi.id] && (tPetits -= dt) < 0) { tPetits = 3.5 + 3 * Math.random(); const l = PETITS[X.suivi.id]; jouer(l[Math.floor(Math.random() * l.length)], .35, -.1); } return; }
    /* vue de haut : l'un après l'autre, celui qu'on voit et qui est réveillé, plutôt près du milieu de l'image */
    if ((prochain -= dt) > 0) return; prochain = pause(h, Math.random()); const w = innerWidth, he = innerHeight, l = []; let s = 0;
    (X.insectes && X.essaim() ? X.liste.concat(X.essaim().liste) : X.liste).forEach(o => { if (!VOIX[o.id] || !o.la || o.masque || !(o.ex > 0 && o.ex < w && o.ey > 0 && o.ey < he) || o.fond < .7) return; const k = parle(o.id, h, { vu: true, dort: false }, pl, ve) * (o.id === dernier ? .12 : 1) / (o.f && o.f.n || o.I && o.I.n || 5) * (1.3 - Math.min(1, Math.hypot(o.ex / w - .5, o.ey / he - .5) * 1.4)); if (k > 0) { s += k; l.push([o, s]); } });
    if (!l.length) return; const r = Math.random() * s, o = l.find(q => q[1] >= r)[0]; dernier = o.id; S.qui = o; dire(o.id, .55 + .35 * (1 - rampe(C.cam.position.distanceTo(C.ctl.target), 10, 90)), o.ex);
  };
  return S;
}
