/* Les films et leurs plans. Un plan : page, pret(w), css, prep(w), image(w, u, t, D, dt), decor(w) -> vrai quand tout est chargé, max (secondes), nom.
   u va de 0 à 1 sur le plan, t est en secondes, dt la durée d'une image. Une caméra qui suit une route avance en mètres par seconde, pas en u. */
const seul = (sel, boite) => `body *{visibility:hidden!important} ${sel}{visibility:visible!important} ${boite}{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;min-height:0!important;margin:0!important;border:0!important;border-radius:0!important;z-index:9999!important;aspect-ratio:auto!important;grid-area:auto!important}`;
const plein = c => `body *{visibility:hidden!important} ${c}{visibility:visible!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:9999!important}`;
const doux = u => .75 * u + .25 * u * u * (3 - 2 * u);
const orbite = (cam, o, c, a, k) => { const x = o[0] - c[0], y = o[1] - c[1], z = o[2] - c[2], s = Math.sin(a), q = Math.cos(a); cam.position.set(c[0] + (x * q + z * s) * k, c[1] + y * k, c[2] + (-x * s + z * q) * k); };

/* la route du Littoral : tout est chargé avant le départ */
const route = (nom, mode, s0, v, haut, lacet = 0, long = 450) => ({ nom, page: 'littoral-labo/index.html?pause=1&qualite=2', pret: w => w.KwLittoralLabo && w.KwLittoralLabo.pret, css: seul('canvas', 'canvas'), max: 14,
  image: (w, u, t, D) => { const L = w.KwLittoralLabo; L.aller({ mode, q: 1, s: s0 + Math.min(v, long / D) * t, haut, lacet }); L.image(3 + t); } });

/* Papang : le papangue reste au centre du lieu, la caméra tourne ; chaque image attend les dalles, les rues, les arbres et les photos du sol */
const ville = (nom, x, z, a0, a1, d0, d1, h0, h1, v, heure = 1, max = 5) => ({ nom, page: 'papang-aujourdhui/index.html?heure=1&film=1&tournage=1', pret: w => w.__pret, max, attente: 24,
  css: '#hud,#noms,#titre,#album,#pause,#bandeau,#mini,#ui,button,#fiche,#letchi,#lieu,#aide,#carte,#manche,#haut,#bas,#corps,header,footer,nav,aside,.voile{display:none!important}',
  prep: w => { const P = w.__pap; if (!w.__parti) { w.__parti = 1; w.document.getElementById('bGo').click(); P.reprendre(); P.ville.film && P.ville.film(true); const R = P.ren.render.bind(P.ren); P.ren.render = (s, c) => { const q = w.__cam; if (q && c === P.cam) { c.position.set(q[0], q[1], q[2]); c.up.set(0, 1, 0); c.lookAt(q[3], q[4], q[5]); c.updateMatrixWorld(); } R(s, c); }; } P.heure(heure); },
  image: (w, u) => { const P = w.__pap, E = P.E, b = Math.max(0, P.sol(x, z)), k = doux(u), m = (p, q) => p + (q - p) * k, a = m(a0, a1), d = m(d0, d1); E.x = x; E.z = z; E.vit = 0; E.y = b + .1; P.pap.o.visible = false; w.__cam = [x + Math.sin(a) * d, b + m(h0, h1), z + Math.cos(a) * d, x, b + v, z]; },
  decor: w => { const P = w.__pap, V = P.ville, y = P.E.y - P.sol(P.E.x, P.E.z); let g = 0; while (V.envoyer() && g++ < 40); g = 0; let reste = false; while ((reste = V.dalles(P.E.x, P.E.z, y, 0)) && g++ < 12); return !reste && !(V.attend && V.attend()); } });

const conduire = (id, v, n) => ({ nom: id, page: 'vehicules-labo/index.html?pause=1&qualite=2', pret: w => w.KwVehiculesLabo && w.KwVehiculesLabo.pret(), css: seul('#c3', '#scene'), max: 12,
  prep: async w => { const L = w.KwVehiculesLabo; L.mode('conduire'); for (let i = 0; i < 200 && !w.X; i++) { w.__pas(50); await new Promise(r => setTimeout(r, 20)); try { w.X = L.conduire(); } catch (e) { /* le labo arrive */ } } L.heure(16.4); L.temps(0); w.X.vue(0); w.X.direct(id); for (let i = 0; i < n; i++) { w.X.robot(v); w.X.maj(1 / 30); } },
  image: (w, u, t, D, dt) => { if (dt) { w.X.robot(v); w.X.maj(dt); } w.KwVehiculesLabo.dessiner(dt || 1 / 30); } });

/* scènes de vie : la vue du labo, puis un arc lent autour d'elle */
const vie = (nom, labo, G, vue, a, z) => ({ nom, page: `${labo}/index.html?pause=1&qualite=2`, pret: w => w[G] && w[G].pret(), css: seul('#c3', '#scene'), max: 9,
  prep: w => { const L = w[G]; L.avancer(3); L.vue(vue); const c = L.camera(), g = L.regard(); w.__b = { p: c.position.toArray(), g: g.toArray() }; },
  image: (w, u, t, D, dt) => { const L = w[G], c = L.camera(), g = L.regard(), B = w.__b, k = doux(u); if (dt) L.avancer(dt, dt); orbite(c, B.p, B.g, a * (k - .5), 1 - z * k); g.set(...B.g); c.lookAt(g); c.updateMatrixWorld(); L.dessiner(0); } });

const lagon = (nom, sc, c, a, z) => ({ nom, page: `lagon-labo/index.html?sc=${sc}&qualite=2&pause=1`, pret: w => w.KwLagonLabo && w.KwLagonLabo.complet(), css: seul('#c3', '#scene'), max: 12,
  prep: w => { const L = w.KwLagonLabo; L.pause(false); L.scenario(sc); w.__o = L.camera().position.toArray(); }, image: (w, u) => { const L = w.KwLagonLabo, k = L.camera(), q = doux(u); orbite(k, w.__o, c, a * (q - .5), 1.1 - z * q); L.viser(c, k.position.toArray()); } });
const bete = (nom, animal, variante, geste, az0, az1, el, d) => ({ nom, page: `bestiaire-reunion/index.html?animal=${animal}&variante=${variante}`, pret: w => w.KwBestiaireLabo && w.KwBestiaireLabo.etat.prets, css: seul('canvas', 'canvas'), max: 9,
  prep: w => { const L = w.KwBestiaireLabo; if (geste) L.demander(geste); L.etat.suivre = true; L.etat.tete = false; }, image: (w, u) => { const c = w.KwBestiaireLabo.etat.cam, k = doux(u); c.az = az0 + (az1 - az0) * k; c.el = el; if (d) c.d = d; } });
const lave = (nom, sc, vue) => ({ nom, page: 'kwfx-lave-labo/index.html?qualite=2&pause=1', pret: w => w.KwLaveLabo && w.KwLaveLabo.pret(), css: seul('canvas', '#scene'), max: 10, prep: w => { const L = w.KwLaveLabo; L.scenario(sc); L.vue(vue); L.pause(false); }, image: () => {} });
const tele = (nom, mode, t0) => ({ nom, page: `telepherique-labo/index.html?mode=${mode}&arret=1&heure=2&qualite=2`, pret: w => w.__pret, css: seul('canvas', '#scene'), max: 12, image: (w, u, t) => w.KwTelepheriqueLabo.vue({ mode, t: t0 + t, cabine: 0 }) });
const avion = (nom, mode) => ({ nom, page: `aeroport-labo/index.html?mode=${mode}&arret=1`, pret: w => w.KwAeroportLabo && w.KwAeroportLabo.tour && w.KwAeroportLabo.tour.avions && w.KwAeroportLabo.tour.avions.length, css: 'body *{visibility:hidden!important} canvas{visibility:visible!important}', max: 9,
  prep: w => { const L = w.KwAeroportLabo; if (mode === 'piste') for (let i = 0; i < 2400; i++) { L.avancer(.5, .05); const q = L.tour.avions.find(a => a.phase === 'decollage' || (a.phase === 'finale' && a.dist < 900)); if (q) { L.suivre(L.tour.avions.indexOf(q)); break; } } else L.avancer(30, .05); },
  image: (w, u, t, D, dt) => { const L = w.KwAeroportLabo; if (dt) L.avancer(dt, dt); L.vue(mode === 'piste' ? {} : { mode, la: .12 * doux(u) }); } });

const PI = Math.PI;
const P = {
  canons: ville('Les canons du Barachois', -8.1405, -28.0065, PI + .15, PI + .75, .055, .045, .012, .009, .003), anse: ville('Le front de mer', -8.1405, -28.0065, PI / 2 + .15, PI / 2 + .5, .055, .05, .010, .013, .004),
  mairie: ville('La mairie de Saint-Denis', -7.9455, -27.4465, PI / 3 - .25, PI / 3 + .1, .08, .07, .022, .018, .010), colonne: ville('La colonne de la Victoire', -7.93485, -27.47987, PI + .1, PI + .45, .06, .05, .016, .02, .012),
  cathedrale: ville('La cathédrale', -7.905, -27.630, 3.6, 4.3, .085, .07, .05, .05, .006), mosquee: ville('La mosquée', -7.5165, -27.389, 3.6, 4.3, .09, .07, .035, .035, .016),
  viaduc: route('Le viaduc en mer', 'survol', 4250, 26, .5, .35), viaducCiel: route('Face à l’océan', 'survol', 4350, 36, 1.3), falaise: route('Au pied de la falaise', 'survol', 8950, 36, 1), falaiseMer: route('Vue depuis la mer', 'mer', 9250, 24, .6),
  corail: lagon('Les coraux', 'jardin', [2.6, -.92, 13.4], .8, .2), herbier: lagon('L’herbier', 'herbier', [-9.2, -.85, -14.6], .6, 0), abri: lagon('Entre les coraux', 'abri', [-9, -1.25, 1.7], .4, 0),
  tortue: bete('La tortue verte', 'tortue-verte', 'femelle', 'nage', .6, 1.6, .1, 2.2), baleine: bete('La baleine à bosse', 'baleine-a-bosse', 'femelle', 'saut', .8, 1.5, .12, 0), dauphin: bete('Le dauphin long bec', 'dauphin-long-bec', 'femelle', null, .7, 1.6, .12, 0), papangue: bete('Le papangue', 'papangue', 'male', 'thermique', .9, 2.2, .18, 1.7), paille: bete('Le paille-en-queue', 'paille-en-queue', 'adulte', null, .8, 1.8, .15, 1.6),
  barque: { ...conduire('barque', 5, 400), nom: 'La barque de pêche' }, vedette: { ...conduire('vedette', 9, 400), nom: 'La vedette' }, voilier: { ...conduire('voilier', 5, 500), nom: 'Le voilier' },
  fontaine: lave('La lave sort de terre', 'fontaine', 'bouche'), laveMer: lave('La lave jusqu’à la mer', 'mer', 'coulee'),
  cabine: tele('Le téléphérique', 'suivre', 300), cabineHaut: tele('Au-dessus de la ville', 'suivre', 110), avion: avion('L’avion', 'piste'), parking: avion('L’aéroport Roland-Garros', 'parking'),
  allee: vie('Les allées du marché', 'marche-labo', 'KwMarcheLabo', 'allee', .12, .25), vendeur: vie('Les fruits péi', 'marche-labo', 'KwMarcheLabo', 'vendeur', .3, .15), ronde: vie('La ronde de maloya', 'maloya-labo', 'KwMaloyaLabo', 'ensemble', .3, .3), danseuse: vie('La danse', 'maloya-labo', 'KwMaloyaLabo', 'danseuse', .4, .1), rouler: vie('Le roulèr', 'maloya-labo', 'KwMaloyaLabo', 'rouler', .3, .15), plage: vie('La plage', 'plage-labo', 'KwPlageLabo', 'ensemble', .2, .25), eau: vie('Les pieds dans l’eau', 'plage-labo', 'KwPlageLabo', 'eau', .2, .1)
};
for (const k in P) P[k].id = k;
export const PLANS = P;
export const FILMS = [
  { id: 'nouvelle-route', nom: 'La nouvelle route du littoral', titre: 'La nouvelle route du littoral', plans: ['viaduc', 'viaducCiel'] },
  { id: 'ancienne-route', nom: 'L’ancienne route du littoral', titre: 'L’ancienne route du littoral', plans: ['falaise', 'falaiseMer'] },
  { id: 'saint-denis', nom: 'Saint-Denis', titre: 'Saint-Denis de La Réunion', plans: ['canons', 'mairie', 'anse', 'colonne', 'cathedrale', 'mosquee'] },
  { id: 'lagon', nom: 'Le lagon', titre: 'Le lagon de La Réunion', plans: ['corail', 'herbier', 'tortue', 'abri'] },
  { id: 'bateaux', nom: 'Les bateaux', titre: 'Prends la mer à La Réunion', plans: ['barque', 'vedette', 'voilier'] },
  { id: 'aeroport', nom: 'L’aéroport', titre: 'Bienvenue à La Réunion', plans: ['avion', 'parking'] },
  { id: 'telepherique', nom: 'Le téléphérique', titre: 'Saint-Denis en téléphérique', plans: ['cabine', 'cabineHaut'] },
  { id: 'volcan', nom: 'Le volcan', titre: 'Le volcan de La Réunion', plans: ['fontaine', 'laveMer'] },
  { id: 'animaux', nom: 'Les animaux', titre: 'Ils vivent à La Réunion', plans: ['papangue', 'tortue', 'baleine', 'paille', 'dauphin'] },
  { id: 'vie', nom: 'La vie de l’île', titre: 'La vie à La Réunion', plans: ['ronde', 'vendeur', 'plage', 'rouler', 'allee', 'danseuse', 'eau'] },
  { id: 'ile', nom: 'Le grand film de l’île', titre: 'La Réunion, l’île intense', plans: ['viaduc', 'corail', 'fontaine', 'mairie', 'tortue', 'ronde', 'barque', 'canons', 'papangue', 'plage', 'cabine', 'falaise'] }
];
