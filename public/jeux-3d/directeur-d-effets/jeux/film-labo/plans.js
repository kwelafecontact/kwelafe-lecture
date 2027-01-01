/* Les films et leurs plans. Un plan : page, pret(w), css, prep(w), image(w, u, t, D, dt), decor(w) -> vrai quand tout est chargé, max (secondes), nom.
   u va de 0 à 1 sur le plan, t est en secondes, dt la durée d'une image. Une caméra qui suit une route avance en mètres par seconde, pas en u. */
const seul = (sel, boite) => `body *{visibility:hidden!important} ${sel}{visibility:visible!important} ${boite}{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;min-height:0!important;margin:0!important;border:0!important;border-radius:0!important;z-index:9999!important;aspect-ratio:auto!important;grid-area:auto!important}`;
const plein = c => `body *{visibility:hidden!important} ${c}{visibility:visible!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:9999!important}`;
const doux = u => .75 * u + .25 * u * u * (3 - 2 * u);
const orbite = (cam, o, c, a, k) => { const x = o[0] - c[0], y = o[1] - c[1], z = o[2] - c[2], s = Math.sin(a), q = Math.cos(a); cam.position.set(c[0] + (x * q + z * s) * k, c[1] + y * k, c[2] + (-x * s + z * q) * k); };

/* la circulation de la route du Littoral : les véhicules du labo, chacun dans sa file, avec ses distances ; le car jaune et les camions roulent à droite. Suite du nombre d'or, jamais au hasard. */
async function trafic(w, s0, jeu) {
  if (w.__trafic) w.__trafic.vider(); else if (!jeu) {
    for (const f of ['vehicules-labo/cotes.js', 'paille-en-queue/lib/commun/kwelafe-fx-vehicules.js']) await new Promise((ok, non) => { const e = w.document.createElement('script'); e.src = '../' + f; e.onload = ok; e.onerror = () => non(new Error('véhicules introuvables')); w.document.head.append(e); });
    const e = w.document.createElement('script'); e.type = 'module'; e.textContent = "import * as T from 'three';import { GLTFLoader as G } from 'three/addons/loaders/GLTFLoader.js';window.__T3={T,G};"; w.document.head.append(e); for (let i = 0; i < 400 && !w.__T3; i++) await new Promise(r => setTimeout(r, 20));
  }
  const L = jeu || w.KwLittoralLabo, K = w.KwFX_VEHICULES, { T, G } = jeu || w.__T3, Z = L.Z;
  const files = [['citadine', 'compacte', 'suv', 'citadine', 'fourgonnette', 'berline', 'pickup', 'compacte'], ['kar', 'citadine', 'suv', 'porteur', 'compacte', 'fourgon', 'citadine', 'semi', 'pickup', 'kar', 'benne'], ['citadine', 'suv', 'compacte', 'pickup', 'raid', 'fourgon']], ids = [...new Set(files.flat())];
  if (!w.__parc) { const M = await K.charger({ THREE: T, GLTFLoader: G, base: jeu ? 'donnees/vehicules/' : '../vehicules-labo/modeles/', ids }); w.__parc = K.creer({ THREE: T, scene: L.scene, modeles: M, qualite: 2 }); w.__parc.regler({ poussiere: 0, halos: false }); }
  const P = w.__parc, C = K.circulation({ vitesse: 22 }), a = Z.point(1, s0); P.vider();
  for (const q of [1, 0]) {
    let c = s0; if (q === 0) { const v = Z.proche(a.x, a.z, 0, 300); if (!v) continue; c = Z.routes[0].s[v.i]; }
    const d = Math.max(5, c - (q ? 420 : 1300)), f = Math.min(Z.routes[q].long - 5, c + (q ? 1500 : 520)); let n = 9; for (let s = d; s < f; s += 20) n = Math.min(n, Z.point(q, s).voies);
    for (let k = 0; k < n; k++) { const pts = []; for (let s = d; s <= f; s += 6) { const p = Z.point(q, s, Z.point(q, s).voies * 1.75 - 1.75 - k * 3.5); pts.push([p.x, p.y + .01, p.z]); }
      const F = files[k === 0 ? 1 : k === n - 1 ? 0 : 2], N = 60, liste = []; for (let i = 0; i < N; i++) { const id = F[(i + q * 3) % F.length], t = K.tirer('littoral', 1, { graine: i * 7 + k * 31 + q * 97 })[0]; liste.push({ id, forme: K.tirage(id, i + k * 13 + q * 29), couleur: id === 'kar' ? undefined : t.couleur }); }
      C.remplir(K.voie(pts), liste, { depart: 6 + k * 17 + q * 9, ecart: k === 0 ? 52 : 40, v: 21, voulue: k === 0 ? 21 : 24 + k }); } }
  C.voitures.forEach(u => P.ajouter(u.id, { suit: u, forme: u.forme, couleur: u.couleur }));
  L.scene.onBeforeRender = (r, s, cam) => { if (!jeu && cam === L.cam && w.__vue) { const [p, v] = w.__vue; cam.position.set(...p); cam.lookAt(...v); cam.updateMatrixWorld(true); } if (jeu || cam === L.cam) P.maj(w.__dtv || 0, cam); w.__dtv = 0; };
  for (let i = 0; i < 120; i++) C.pas(.05); w.__trafic = { vider: () => P.vider(), pas: dt => { C.pas(dt); w.__dtv = dt; }, C };
}
/* la route du Littoral : tout est chargé avant le départ */
const route = (nom, mode, s0, v, haut, lacet = 0, vue = null, long = 450) => ({ nom, page: 'littoral-labo/index.html?pause=1&qualite=2', pret: w => w.KwLittoralLabo && w.KwLittoralLabo.pret, css: seul('canvas', 'canvas'), max: 14, prep: w => trafic(w, s0),
  image: (w, u, t, D, dt) => { const L = w.KwLittoralLabo; if (dt > .002) { w.__trafic.pas(dt); return; } /* l'image se dessine au second appel */ const s = s0 + Math.min(v, long / D) * t; L.aller({ mode, q: 1, s, haut, lacet }); w.__vue = vue ? vue(L.Z, s, w.__trafic, t) : null; L.image(3 + t); } });

/* des vues courtes, proches de la route : à côté d'un car, au milieu des voitures, à la verticale, au ras de la mer */
const cote = (a, d) => [-Math.cos(a) * d, Math.sin(a) * d];
const suivi = (devant, ecart, h) => (Z, s, T) => { const o = Z.point(1, s), a = Math.atan2(o.tx, o.tz); if (!T.suivi) T.suivi = T.C.voitures.filter(u => u.id === 'kar' && Math.cos(u.cap - a) > 0).sort((p, q) => Math.hypot(p.x - o.x, p.z - o.z) - Math.hypot(q.x - o.x, q.z - o.z))[0]; const u = T.suivi, [x, z] = cote(u.cap, ecart), f = d => [Math.sin(u.cap) * d, Math.cos(u.cap) * d], A = f(devant), B = f(2); return [[u.x + x + A[0], u.y + h, u.z + z + A[1]], [u.x + B[0], u.y + 1.7, u.z + B[1]]]; };
const file = (off, h, loin) => (Z, s) => { const p = Z.point(1, s, off), q = Z.point(1, s + loin, off); return [[p.x, p.y + h, p.z], [q.x, q.y + h * .35, q.z]]; };
const dessus = h => (Z, s) => { const p = Z.point(1, s, -6), q = Z.point(1, s + h * .35, -6); return [[p.x, p.y + h, p.z], [q.x, q.y, q.z]]; };
const mer = (d, h, av) => (Z, s) => { const p = Z.point(1, s, d), q = Z.point(1, s + av, 0); return [[p.x, h, p.z], [q.x, q.y + 1, q.z]]; };

/* le jeu Papang ouvert pour filmer : rien à l'écran, l'oiseau caché, la caméra du film à la place de celle du jeu */
const CACHE = '#hud,#noms,#titre,#album,#pause,#bandeau,#mini,#ui,button,#fiche,#letchi,#lieu,#aide,#carte,#manche,#haut,#bas,#corps,header,footer,nav,aside,.voile{display:none!important}';
function plateauPapang(w) { const P = w.__pap; if (!w.__parti) { w.__parti = 1; w.document.getElementById('bGo').click(); P.reprendre(); P.ville.film && P.ville.film(true); const R = P.ren.render.bind(P.ren); P.ren.render = (s, c) => { const q = w.__cam; if (q && c === P.cam) { c.position.set(q[0], q[1], q[2]); c.up.set(0, 1, 0); c.lookAt(q[3], q[4], q[5]); c.updateMatrixWorld(); } R(s, c); }; } w.__pose = k => { const E = P.E; E.x = k[0]; E.y = k[1]; E.z = k[2]; E.vit = 0; P.pap.o.visible = false; }; }
const decorPapang = w => { const P = w.__pap, V = P.ville, y = P.E.y - P.sol(P.E.x, P.E.z); let g = 0; while (V.envoyer() && g++ < 40); g = 0; let reste = false; while ((reste = V.dalles(P.E.x, P.E.z, y, 0)) && g++ < 12); return !reste && !(V.attend && V.attend()); };
/* la même route dans le jeu Papang : vraie mer, écume, ciel et lumière du jeu. On filme là ; l'atelier ne sert plus que de secours. */
const survol = (haut, lacet = 0) => (Z, s) => { const p = Z.point(1, s), a = Math.atan2(p.tx, p.tz) + lacet; return [[p.x - Math.sin(a) * 120 * haut, p.y + 60 * haut, p.z - Math.cos(a) * 120 * haut], [p.x + Math.sin(a) * 60, p.y, p.z + Math.cos(a) * 60]]; };
const nrl = (nom, s0, v, vue) => ({ nom, page: 'papang-aujourdhui/index.html?heure=0&film=1&tournage=1&perf=0', pret: w => w.__pret, css: CACHE, max: 14, attente: 24,
  prep: async w => { const P = w.__pap; plateauPapang(w); P.heure(0); const l = w.__lit = P.RT.L.find(q => q.id === 'littoral'), Z = l.Z, q = Z.point(1, s0), k = l.km(q.x, q.y + 40, q.z); w.__pose(k); await P.ROUTES.preparer({ x: k[0], y: k[1], z: k[2] });
    if (!l.pret) throw new Error('La route du littoral n’a pas pu se charger.'); await trafic(w, s0, { Z, scene: l.scene, T: await w.eval("import('three')"), G: P.PARC && (await w.eval("import('three/addons/loaders/GLTFLoader.js')")).GLTFLoader }); },
  image: (w, u, t, D, dt) => { const l = w.__lit; if (dt > .002) w.__trafic.pas(dt); const [p, r] = vue(l.Z, s0 + v * t, w.__trafic, t), a = l.km(...p), b = l.km(...r); w.__pose(a); w.__cam = [...a, ...b]; },
  decor: w => decorPapang(w) && w.__lit.net !== false });

/* le téléphérique du jeu : la cabine n° i au temps t0 de la ligne. vue(c, k, TL) rend [où est l'œil, ce qu'il regarde], en mètres de la ligne */
const cable = (nom, i, t0, vue) => ({ nom, page: 'papang-aujourdhui/index.html?heure=0&film=1&tournage=1&perf=0', pret: w => w.__pret && w.__tele, css: CACHE, max: 14, attente: 24,
  prep: w => { const P = w.__pap; plateauPapang(w); P.heure(0); },
  image: (w, u, t) => { const L = w.__pap.TL; L.t = t0 + t; const c = L.L.cabine(i, L.t, {}), [p, r] = vue(c, doux(u), L), f = q => { const k = L.km(q[0], q[2]); return [k[0], q[1] / 1000, k[1]]; }, a = f(p); w.__pose(a); w.__cam = [...a, ...f(r)]; },
  decor: w => decorPapang(w) });
const autour = (d, h, a0, a1, bas = 3) => (c, k) => { const a = c.cap + a0 + (a1 - a0) * k; return [[c.x + Math.sin(a) * d, c.y - 3 + h, c.z + Math.cos(a) * d], [c.x, c.y - bas, c.z]]; };
const pylone = (n, d, h, a0, a1) => (c, k, T) => { const p = T.L.pylones[n], q = T.L.point(p.i, p.t, 0), a = a0 + (a1 - a0) * k; return [[q[0] + Math.sin(a) * d, p.y + h, q[1] + Math.cos(a) * d], [q[0], p.y - 3, q[1]]]; };
const gare = (n, d, h, a0, a1) => (c, k, T) => { const g = T.J.gares[n].o, y = T.L.quai(n), a = a0 + (a1 - a0) * k; return [[g[0] + Math.sin(a) * d, y + h, g[1] + Math.cos(a) * d], [g[0], y + 3, g[1]]]; };

/* Papang : le papangue reste au centre du lieu, la caméra tourne ; chaque image attend les dalles, les rues, les arbres et les photos du sol */
const ville = (nom, x, z, a0, a1, d0, d1, h0, h1, v, heure = 1, max = 5) => ({ nom, page: 'papang-aujourdhui/index.html?heure=1&film=1&tournage=1', pret: w => w.__pret, max, attente: 24,
  css: CACHE,
  prep: w => { const P = w.__pap; plateauPapang(w); P.heure(heure); },
  image: (w, u) => { const P = w.__pap, E = P.E, b = Math.max(0, P.sol(x, z)), k = doux(u), m = (p, q) => p + (q - p) * k, a = m(a0, a1), d = m(d0, d1); E.x = x; E.z = z; E.vit = 0; E.y = b + .1; P.pap.o.visible = false; w.__cam = [x + Math.sin(a) * d, b + m(h0, h1), z + Math.cos(a) * d, x, b + v, z]; },
  decor: decorPapang });

/* les bateaux au large : une vraie houle, l'eau bleue du large, un sillage en dentelle, et la caméra à trois quarts. Le labo fait avancer le bateau lui-même dans dessiner(dt) : ne jamais l'avancer deux fois. */
const SILLAGE = 'float x=q.x,ag=q.y,f=q.z,s=q.w;vec2 p=vec2(x*(1.+.9*ag),s);float n1=ks(p*vec2(3.1,2.2)),n2=ks(p*vec2(7.3,5.9)+4.1),n3=ks(p*vec2(17.,14.)+9.3);float fil=1.-abs(n1-n2)*3.4,fin=1.-abs(n2-n3)*3.;'
  + 'float mi=exp(-pow(x/(.30+.12*ag),2.))*exp(-ag*.42),bo=exp(-pow((abs(x)-.86)/(.13+.05*ag),2.))*exp(-ag*.5)*.7;float e=(mi*1.2+bo)*f;float a=smoothstep(.62-e*.75,1.02-e*.45,fil*.6+fin*.4)*smoothstep(.02,.3,e)*(.62+.38*n3);gl_FragColor=vec4(vec3(.86,.93,.96)*mix(.10,1.,jour),clamp(a,0.,.82));';
const bateau = (id, nom, v, vue, etat) => ({ nom, page: 'vehicules-labo/index.html?pause=1&qualite=2', pret: w => w.KwVehiculesLabo && w.KwVehiculesLabo.pret(), css: seul('#c3', '#scene'), max: 12,
  prep: async w => { const L = w.KwVehiculesLabo, H = w.KwFX_HOULE; w.__bat = null; L.mode('conduire'); for (let i = 0; i < 200 && !w.X; i++) { w.__pas(50); await new Promise(r => setTimeout(r, 20)); try { w.X = L.conduire(); } catch (e) { /* le labo arrive */ } }
    const X = w.X, M = X.mer(); L.heure(16.4); L.temps(0); X.vue(0); X.direct(id); if (M) { M.changer(H.etat({ hauteur: .75, periode: 8, direction: 205, vent: 20, ventDir: 165, etalement: 24, ...etat })); M.regler({ eauLarge: [.004, .036, .09], eauClaire: [.006, .07, .135], ecume: 0, gain: 1.05 }); }
    let sc = L.parc().groupe; sc.traverse(o => { const m = o.material; if (m && m.uniforms && m.uniforms.jour && /ag=q\.y/.test(m.fragmentShader)) { m.fragmentShader = m.fragmentShader.replace(/float x=q\.x[\s\S]*?gl_FragColor=[^;]*;/, SILLAGE); m.needsUpdate = true; } });
    while (sc.parent) sc = sc.parent;
    sc.onBeforeRender = (r, s, c) => { const b = X.jeu.v; if (!w.__bat || !b) return; const [a, d, h, y, o] = w.__bat, bx = b.x + Math.sin(b.cap) * o, bz = b.z + Math.cos(b.cap) * o, A = b.cap + a, S = w.__suivi = w.__suivi || { y: b.y }; c.position.set(bx + Math.sin(A) * d, S.y + h, bz + Math.cos(A) * d); c.up.set(0, 1, 0); c.lookAt(bx, S.y + y, bz); if (c.fov !== 46) { c.fov = 46; c.updateProjectionMatrix(); } c.updateMatrixWorld(); };
    X.jeu.rx = -4000; X.jeu.rz = 640; X.jeu.c.placer(170, 640, -Math.PI / 2, 0); if (M) w.__fondeau = X.eau.fond(170, 640); for (let i = 0; i < 420; i++) { X.robot(v); X.maj(1 / 30); } },
  image: (w, u, t, D, dt) => { const X = w.X, k = doux(u), m = (p, q) => p + (q - p) * k; w.__bat = [m(vue.a[0], vue.a[1]), m(vue.d[0], vue.d[1]), m(vue.h[0], vue.h[1]), vue.y, vue.o || 0]; if (dt) { X.robot(v); w.KwVehiculesLabo.dessiner(dt); } } });

/* scènes de vie : la vue du labo, puis un arc lent autour d'elle */
const vie = (nom, labo, G, vue, a, z) => ({ nom, page: `${labo}/index.html?pause=1&qualite=2`, pret: w => w[G] && w[G].pret(), css: seul('#c3', '#scene'), max: 9,
  prep: w => { const L = w[G]; L.avancer(3); L.vue(vue); const c = L.camera(), g = L.regard(); w.__b = { p: c.position.toArray(), g: g.toArray() }; },
  image: (w, u, t, D, dt) => { const L = w[G], c = L.camera(), g = L.regard(), B = w.__b, k = doux(u); if (dt) L.avancer(dt, dt); orbite(c, B.p, B.g, a * (k - .5), 1 - z * k); g.set(...B.g); c.lookAt(g); c.updateMatrixWorld(); L.dessiner(0); } });

const lagon = (nom, sc, c, a, z) => ({ nom, page: `lagon-labo/index.html?sc=${sc}&qualite=2&pause=1`, pret: w => w.KwLagonLabo && w.KwLagonLabo.complet(), css: seul('#c3', '#scene'), max: 12,
  prep: w => { const L = w.KwLagonLabo; L.pause(false); L.scenario(sc); w.__o = L.camera().position.toArray(); }, image: (w, u) => { const L = w.KwLagonLabo, k = L.camera(), q = doux(u); orbite(k, w.__o, c, a * (q - .5), 1.1 - z * q); L.viser(c, k.position.toArray()); } });
const bete = (nom, animal, variante, geste, az0, az1, el, d) => ({ nom, page: `bestiaire-reunion/index.html?animal=${animal}&variante=${variante}`, pret: w => w.KwBestiaireLabo && w.KwBestiaireLabo.etat.prets, css: seul('canvas', 'canvas'), max: 9,
  prep: w => { const L = w.KwBestiaireLabo; if (geste) L.demander(geste); L.etat.suivre = true; L.etat.tete = false; }, image: (w, u) => { const c = w.KwBestiaireLabo.etat.cam, k = doux(u); c.az = az0 + (az1 - az0) * k; c.el = el; if (d) c.d = d; } });
/* le volcan : scène du labo, vue, puis un arc lent (tour) et un rapprochement (pres) autour de ce qu'on regarde */
const lave = (nom, sc, vue, tour = .22, pres = .12) => ({ nom, page: 'kwfx-lave-labo/index.html?qualite=2&pause=1', pret: w => w.KwLaveLabo && w.KwLaveLabo.pret(), css: seul('canvas', '#scene'), max: 10,
  prep: async w => { const L = w.KwLaveLabo; if (w.__sc !== sc) { w.__sc = sc; L.scenario(sc); for (let i = 0; i < 100 && !L.pret(); i++) await new Promise(r => setTimeout(r, 100)); } L.vue(vue); L.pause(false); w.__v = null; }, image: (w, u) => { const L = w.KwLaveLabo; if (!L.camera) return; const c = L.camera(), g = L.cible(); if (!w.__v) w.__v = { p: c.position.toArray(), g: g.toArray() }; const k = doux(u); orbite(c, w.__v.p, w.__v.g, tour * (k - .5), 1 - pres * k); } });
/* le téléphérique : mode du labo, instant de la ligne, puis gare, pylône, tête qui tourne (l0 à l1) et recul */
const tele = (nom, mode, t0, o = {}) => ({ nom, page: 'telepherique-labo/index.html?mode=suivre&arret=1&heure=2&qualite=2', pret: w => w.__pret, css: seul('canvas', '#scene'), max: 12,
  image: (w, u, t) => { const { l0 = 0, l1 = 0, ta = 0, z0 = 1, z1 = z0, ...r } = o, k = doux(u); w.KwTelepheriqueLabo.vue({ cabine: 0, ...r, mode, t: t0 + t, la: l0 + (l1 - l0) * k, ta, zoom: z0 + (z1 - z0) * k }); } });
/* l'aéroport : quand(avion) dit à quel instant du vol le plan commence ; oeil(avion, doux) remplace la caméra du labo */
const avion = (nom, mode, quand, oeil, la = [0, 0], max = 9) => ({ nom, page: 'aeroport-labo/index.html?mode=avion&arret=1', pret: w => w.KwAeroportLabo && w.KwAeroportLabo.tour && w.KwAeroportLabo.tour.avions && w.KwAeroportLabo.tour.avions.length, css: 'body *{visibility:hidden!important} canvas{visibility:visible!important}', max,
  prep: w => { const L = w.KwAeroportLabo; for (let i = 0; i < 9000; i++) { const q = L.tour.avions.find(quand); if (q) { L.suivre(q); break; } L.avancer(.1, .05); }
    L.scene.onBeforeRender = (r, s, c) => { if (c !== L.cam || !w.__oeil) return; const [p, v, f] = w.__oeil; c.position.set(...p); c.up.set(0, 1, 0); c.lookAt(...v); if (f && c.fov !== f) { c.fov = f; c.updateProjectionMatrix(); } c.updateMatrixWorld(); }; w.__borne = null; },
  image: (w, u, t, D, dt) => { const L = w.KwAeroportLabo, k = doux(u); if (dt > .002) L.avancer(dt, dt); w.__oeil = oeil ? oeil(L.suivi, k, w, L) : null; L.vue({ mode, la: la[0] + (la[1] - la[0]) * k }); } });
/* au bord de la piste, à hauteur d'homme : la caméra ne bouge pas, l'avion passe */
const bordPiste = (avant, cote, h, fov) => (a, k, w, L) => { const B = w.__borne || (w.__borne = [a.x + a.ux * avant - a.uz * cote, a.z + a.uz * avant + a.ux * cote]); return [[B[0], L.sol(B[0], B[1]) + h, B[1]], [a.x, a.y + 5, a.z], fov]; };

/* autour d'un avion à l'arrêt : angles comptés depuis son nez, vers son aile gauche */
const autourAvion = (a0, a1, d, h, fov) => (a, k, w, L) => { const q = a0 + (a1 - a0) * k, c = Math.cos(q) * d, s = Math.sin(q) * d, x = a.x + a.ux * c + a.uz * s, z = a.z + a.uz * c - a.ux * s; return [[x, L.sol(x, z) + h, z], [a.x, a.y + 5, a.z], fov]; };

const PI = Math.PI;
const P = {
  canons: ville('Les canons du Barachois', -8.1405, -28.0065, PI + .15, PI + .75, .055, .045, .012, .009, .003), anse: ville('Le front de mer', -8.1405, -28.0065, PI / 2 + .15, PI / 2 + .5, .055, .05, .010, .013, .004),
  mairie: ville('La mairie de Saint-Denis', -7.9455, -27.4465, PI / 3 - .25, PI / 3 + .1, .08, .07, .022, .018, .010), colonne: ville('La colonne de la Victoire', -7.93485, -27.47987, PI + .1, PI + .45, .06, .05, .016, .02, .012),
  cathedrale: ville('La cathédrale', -7.905, -27.630, 3.6, 4.3, .085, .07, .05, .05, .006), mosquee: ville('La mosquée', -7.5165, -27.389, 3.6, 4.3, .09, .07, .035, .035, .016),
  viaduc: nrl('Le viaduc en mer', 4250, 14, survol(.5, .35)), viaducKar: nrl('Le car jaune', 4330, 21, suivi(15, 8, 2.6)), viaducFile: nrl('Au milieu des voitures', 4300, 30, file(-4.8, 5, 60)), viaducDessus: nrl('Vu d’en haut', 4400, 12, dessus(62)), viaducMer: nrl('Vu de la mer', 4450, 9, mer(72, 40, 60)), viaducCiel: nrl('Face à l’océan', 4350, 17, survol(1.3)), falaise: nrl('Au pied de la falaise', 8950, 16, survol(1)), falaiseKar: nrl('Le car jaune', 9300, 21, suivi(15, 8, 2.6)), falaiseFile: nrl('Au milieu des voitures', 9100, 30, file(-6.2, 5, 60)), falaiseDessus: nrl('Vu d’en haut', 9400, 12, dessus(62)), falaiseLarge: nrl('Vu de la mer', 9600, 9, mer(70, 9, 60)), falaiseMer: nrl('Au ras de la route', 9700, 13, survol(.5, .35)),
  viaducLabo: route('Le viaduc en mer', 'survol', 4250, 14, .5, .35), viaducKarLabo: route('Le car jaune', 'survol', 4330, 21, .5, 0, suivi(15, 8, 2.6)), viaducFileLabo: route('Au milieu des voitures', 'survol', 4300, 30, .5, 0, file(-4.8, 5, 60)), viaducDessusLabo: route('Vu d’en haut', 'survol', 4400, 12, .5, 0, dessus(62)), viaducMerLabo: route('Vu de la mer', 'survol', 4450, 9, .5, 0, mer(72, 40, 60)), viaducCielLabo: route('Face à l’océan', 'survol', 4350, 17, 1.3), falaiseLabo: route('Au pied de la falaise', 'survol', 8950, 16, 1), falaiseKarLabo: route('Le car jaune', 'survol', 9300, 21, .5, 0, suivi(15, 8, 2.6)), falaiseFileLabo: route('Au milieu des voitures', 'survol', 9100, 30, .5, 0, file(-4.8, 5, 60)), falaiseDessusLabo: route('Vu d’en haut', 'survol', 9400, 12, .5, 0, dessus(62)), falaiseLargeLabo: route('Vu de la mer', 'survol', 9600, 9, .5, 0, mer(70, 9, 60)), falaiseMerLabo: route('Au ras de la route', 'survol', 9700, 13, .5, .35),
  corail: lagon('Les coraux', 'jardin', [2.6, -.92, 13.4], .8, .2), herbier: lagon('L’herbier', 'herbier', [-9.2, -.85, -14.6], .6, 0), abri: lagon('Entre les coraux', 'abri', [-9, -1.25, 1.7], .4, 0),
  tortue: bete('La tortue verte', 'tortue-verte', 'femelle', 'nage', .6, 1.6, .1, 2.2), baleine: bete('La baleine à bosse', 'baleine-a-bosse', 'femelle', 'saut', .8, 1.5, .12, 0), dauphin: bete('Le dauphin long bec', 'dauphin-long-bec', 'femelle', null, .7, 1.6, .12, 0), papangue: bete('Le papangue', 'papangue', 'male', 'thermique', .9, 2.2, .18, 1.7), paille: bete('Le paille-en-queue', 'paille-en-queue', 'adulte', null, .8, 1.8, .15, 1.6),
  barque: bateau('barque', 'La barque de pêche', 4, { a: [2.35, 1.95], d: [11.5, 10.5], h: [2.3, 1.9], y: .5, o: -.8 }), vedette: bateau('vedette', 'La vedette', 7.5, { a: [.7, 1.2], d: [20, 18], h: [2.8, 2.4], y: 1.4, o: -.4 }), voilier: bateau('voilier', 'Le voilier', 3, { a: [.95, 1.45], d: [26, 23], h: [3.2, 2.6], y: 4.6 }), palangrier: bateau('palangrier', 'Le bateau de pêche', 4.5, { a: [.75, 1.15], d: [24, 22], h: [4, 3.2], y: 2 }), vedetteAvant: bateau('vedette', 'Face à la vedette', 7.5, { a: [.12, .35], d: [22, 17], h: [1.8, 2.2], y: 1.4 }), voilierDerriere: bateau('voilier', 'Cap au large', 3, { a: [2.7, 2.35], d: [24, 21], h: [4.5, 3.4], y: 4.2 }),
  fontaine: lave('La lave sort de terre', 'fontaine', 'bouche'), cone: lave('Un cône se construit', 'naissance', 'cone'), coulee: lave('La lave descend', 'nuit', 'coulee'), front: lave('Le front de la coulée', 'nuit', 'front'), laveMer: lave('La lave jusqu’à la mer', 'mer', 'coulee'), laveVapeur: lave('La lave rencontre l’océan', 'mer', 'mer'),
  cabine: cable('Le téléphérique', 0, 300, autour(13, 2, 2.5, 2.9)), cabineHaut: cable('Au-dessus de la ville', 0, 110, autour(26, 15, 2.8, 2.5)), teleFace: cable('La cabine arrive', 0, 170, autour(17, -1, -.35, -.1)), telePylone: cable('Le pylône', 0, 200, pylone(8, 26, 5, .8, 1.25)), teleGare: cable('La gare', 0, 60, gare('chaudron', 66, 38, 1.55, 1.85)), teleVille: cable('La ville sous nos pieds', 5, 240, autour(11, 9, .9, 1.35, 8)),
  cabineLabo: tele('Le téléphérique', 'suivre', 300), cabineHautLabo: tele('Au-dessus de la ville', 'suivre', 110), teleDedansLabo: tele('Dans la cabine', 'cabine', 150, { l0: -.5, l1: .5 }), teleGareLabo: tele('La gare', 'gare', 60, { gare: 'chaudron', l0: -.25, l1: .25 }), telePyloneLabo: tele('Le pylône', 'pylone', 200, { pylone: 8, l0: -.3, l1: .3 }),
  hublot: avion('Par le hublot', 'hublot', a => a.phase === 'finale' && a.dist < 2600), avion: avion('L’arrivée', 'avion', a => a.phase === 'finale' && a.dist < 1100), toucher: avion('L’avion se pose', 'avion', a => a.phase === 'finale' && a.dist < 210, bordPiste(165, 58, 2.2, 54)), pied: avion('L’escale', 'avion', a => a.phase === 'escale' && a.t > 60, autourAvion(2.05, 2.5, 78, 9, 52)), parking: avion('L’aéroport Roland-Garros', 'parking', a => a.phase === 'escale' || a.phase === 'attente', null, [0, .12]), decollage: avion('Le décollage', 'avion', a => a.phase === 'decollage' && a.v > 45, bordPiste(170, 62, 2.2, 54)),
  allee: vie('Les allées du marché', 'marche-labo', 'KwMarcheLabo', 'allee', .12, .25), vendeur: vie('Les fruits péi', 'marche-labo', 'KwMarcheLabo', 'vendeur', .3, .15), ronde: vie('La ronde de maloya', 'maloya-labo', 'KwMaloyaLabo', 'ensemble', .3, .3), danseuse: vie('La danse', 'maloya-labo', 'KwMaloyaLabo', 'danseuse', .4, .1), rouler: vie('Le roulèr', 'maloya-labo', 'KwMaloyaLabo', 'rouler', .3, .15), plage: vie('La plage', 'plage-labo', 'KwPlageLabo', 'ensemble', .2, .25), eau: vie('Les pieds dans l’eau', 'plage-labo', 'KwPlageLabo', 'eau', .2, .1)
};
for (const k in P) P[k].id = k;
export const PLANS = P;
export const FILMS = [
  { id: 'nouvelle-route', nom: 'La nouvelle route du littoral', titre: 'La nouvelle route du littoral', plans: ['viaduc', 'viaducKar', 'viaducDessus', 'viaducFile', 'viaducMer', 'viaducCiel'], secours: ['viaducLabo', 'viaducKarLabo', 'viaducDessusLabo', 'viaducFileLabo', 'viaducMerLabo', 'viaducCielLabo'] },
  { id: 'ancienne-route', nom: 'L’ancienne route du littoral', titre: 'L’ancienne route du littoral', plans: ['falaiseMer', 'falaiseKar', 'falaiseDessus', 'falaiseFile', 'falaiseLarge', 'falaise'], secours: ['falaiseMerLabo', 'falaiseKarLabo', 'falaiseDessusLabo', 'falaiseFileLabo', 'falaiseLargeLabo', 'falaiseLabo'] },
  { id: 'saint-denis', nom: 'Saint-Denis', titre: 'Saint-Denis de La Réunion', plans: ['canons', 'mairie', 'anse', 'colonne', 'cathedrale', 'mosquee'] },
  { id: 'lagon', nom: 'Le lagon', titre: 'Le lagon de La Réunion', plans: ['corail', 'herbier', 'tortue', 'abri'] },
  { id: 'bateaux', nom: 'Les bateaux', titre: 'Prends la mer à La Réunion', plans: ['barque', 'vedette', 'voilier', 'palangrier', 'vedetteAvant', 'voilierDerriere'] },
  { id: 'aeroport', nom: 'L’aéroport', titre: 'Bienvenue à La Réunion', plans: ['avion', 'hublot', 'toucher', 'pied', 'decollage', 'parking'] },
  { id: 'telepherique', nom: 'Le téléphérique', titre: 'Saint-Denis en téléphérique', plans: ['cabine', 'teleFace', 'cabineHaut', 'telePylone', 'teleGare', 'teleVille'], secours: ['cabineHautLabo', 'teleDedansLabo', 'telePyloneLabo', 'cabineLabo', 'teleGareLabo'] },
  { id: 'volcan', nom: 'Le volcan', titre: 'Le volcan de La Réunion', plans: ['fontaine', 'coulee', 'laveMer', 'front', 'laveVapeur', 'cone'] },
  { id: 'animaux', nom: 'Les animaux', titre: 'Ils vivent à La Réunion', plans: ['papangue', 'tortue', 'baleine', 'paille', 'dauphin'] },
  { id: 'vie', nom: 'La vie de l’île', titre: 'La vie à La Réunion', plans: ['ronde', 'vendeur', 'plage', 'rouler', 'allee', 'danseuse', 'eau'] },
  { id: 'ile', nom: 'Le grand film de l’île', titre: 'La Réunion, l’île intense', plans: ['viaduc', 'corail', 'fontaine', 'mairie', 'tortue', 'ronde', 'barque', 'canons', 'papangue', 'plage', 'cabine', 'falaise'] }
];
