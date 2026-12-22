/* Fiche de l'atelier « Le kayamb » · Labos péi · Kwélafé Production */
const V = 'musée de Villèle', NOTICE = 'https://www.musee-villele.re/fr/notice/2021-3-1-kayam-b0b5a612-2bbf-4d1c-8188-68954cb8af9c', PORTAIL = 'https://www.portail-esclavage-reunion.fr/documentaires/memoire-de-l-esclavage/expressions-artistiques/sega-maloya-heritages-musicaux-issus-de-l-esclavage/';
const PLAT = { tourne: [-Math.PI / 2, 0, 0], place: [0, .24, 3.2] }, DEBOUT = { tourne: [0, 0, 0], place: [0, .1, 1.2] };
export default {
  id: 'kayamb', modele: 'kayamb', ouvre: 7, rayon: 7,
  vues: {
    ensemble: { nom: 'Ensemble', oeil: [5.2, 5.2, 14.2], cible: [0, 1.95, 1.2], large: 1.2 },
    pres: { nom: 'De près', oeil: [2.4, 4.1, 6.8], cible: [.35, 2.9, 1.2], large: 1.1 },
    dos: { nom: 'L’autre face', oeil: [3.6, 4.6, 13.2], cible: [0, 2.05, 1.2], tourne: [0, Math.PI, 0], large: 1.2 },
    etabli: { nom: 'Sur la natte', oeil: [2.6, 7.4, 9.6], cible: [-.1, .3, .95], large: 1.2 }
  },
  etapes: [
    { nom: 'Les fleurs de canne', titre: 'Couper les fleurs de canne', vue: 'etabli', duree: 3.6, texte: 'Quand la canne fleurit, une longue hampe droite et légère monte au-dessus des feuilles. On retire la panicule argentée et on garde la hampe, coupée à la longueur du kayamb.',
      faits: [{ t: 'La caisse se fait avec les hampes, les tiges de la fleur de canne. Ce n’est pas la canne qu’on presse pour le sucre.', p: 'source', s: V }, { t: 'Une hampe est pleine d’une moelle claire. Celles-ci font environ 8 mm de large, d’après la photo : une quarantaine côte à côte sur 35 cm.', p: 'repère' }] },
    { nom: 'Le cadre de choca', titre: 'Faire le cadre', vue: 'etabli', pose: PLAT, duree: 3, texte: 'Quatre morceaux forment un cadre bas. Il écarte les deux faces et laisse aux graines la place de courir.',
      faits: [{ t: 'Celui de Firmin Viry est en hampe de choca, la grande tige fleurie du choka vert. C’est un bois très léger.', p: 'source', s: V }, { t: 'D’autres facteurs prennent de simples tringles de bois.', p: 'source', s: 'Jean-Noël, artisan près de Trois-Bassins (Radiblog)' }] },
    { nom: 'La première face', titre: 'Poser la première face', vue: 'etabli', pose: PLAT, duree: 6, texte: 'Les hampes se rangent serrées, l’une contre l’autre, dans la longueur. Une ficelle passe devant une hampe, derrière la suivante, et la colle tient le tout.',
      faits: [{ t: 'Le kayamb du musée est monté à la ficelle et à la colle.', p: 'source', s: 'Portail de l’esclavage, acquisitions de 2018' }, { t: 'Les hampes peuvent aussi être clouées sur le cadre, avec de petits clous.', p: 'source', s: V + ', Radiblog' }, { t: 'Le trajet exact de la ficelle n’est pas décrit : ici, c’est une supposition.', p: 'repère' }] },
    { nom: 'Les graines', titre: 'Verser les graines de conflore', vue: 'etabli', pose: PLAT, duree: 3, texte: 'On verse les graines dans la boîte encore ouverte. Rondes, noires et très dures, elles roulent sans s’écraser.', reglages: [{ id: 'graines', nom: 'Graines versées', min: 40, max: 220, val: 130, pas: 10, dit: v => v + '', aide: 'La bonne quantité n’est écrite nulle part. Le facteur la règle à l’oreille.' }],
      faits: [{ t: 'Graines de conflore pour ce kayamb. On trouve aussi le safran marron ou le job.', p: 'source', s: V }, { t: 'Le conflore est un balisier, Canna indica. Beaucoup de gens l’appellent aussi safran marron.', p: 'source', s: 'Le Kaloupilé, Portail de l’esclavage' }] },
    { nom: 'La deuxième face', titre: 'Fermer la boîte', vue: 'etabli', pose: PLAT, duree: 6, texte: 'La seconde rangée de hampes ferme la caisse. Les graines sont enfermées : on ne les verra plus, on les entendra.',
      faits: [{ t: 'La caisse fait environ 50 × 30 cm et 3 cm d’épaisseur en général. Celle de Firmin Viry : 41,5 × 35 cm, et 2,5 cm d’épaisseur.', p: 'source', s: V }] },
    { nom: 'Le cuir de cabri', titre: 'Habiller de cuir de cabri', vue: 'ensemble', pose: DEBOUT, duree: 4.5, texte: 'Une bande de cuir de cabri, avec son poil, enveloppe chaque bout. Une fine lanière fait le tour au milieu.',
      faits: [{ t: 'Le cuir de cabri fait partie des matières de cet instrument.', p: 'source', s: V }, { t: 'Deux bandes aux bouts et une lanière au milieu : c’est ce que montre la photo du musée. Tous les kayambs n’en ont pas.', p: 'source', s: 'photo de la notice, Jacques Kuyten' }, { t: 'La pose en dernier est une supposition.', p: 'repère' }] },
    { nom: 'Jouer', titre: 'Faire sonner le kayamb', vue: 'ensemble', pose: DEBOUT, texte: 'Tiens-le dans la paume des mains, dans la longueur, et balance-le de gauche à droite. Les graines courent d’un bord à l’autre : c’est leur choc qui sonne.', aide: 'Glisse le kayamb de gauche à droite, ou touche-le pour un coup de pouce.', essai: { bouton: 'Le balancer tout seul', auto: true }, reglages: [{ id: 'ouvert', nom: 'Voir les graines', min: 0, max: 1, val: 0, dit: v => v ? 'boîte ouverte' : 'boîte fermée', aide: 'Retire la face de devant pour regarder courir les graines.' }],
      faits: [{ t: 'On le tient dans la paume des mains, dans la longueur, et on le secoue de gauche à droite. Les deux pouces peuvent frapper la caisse.', p: 'source', s: V }, { t: 'En 1860, Antoine Roussin a dessiné un musicien qui le tenait dans la largeur, comme à Maurice.', p: 'source', s: V }] }
  ],
  pieces: { kayamb: 'Hampes de fleur de canne, cadre de choca, cuir de cabri.' },
  questions: [
    { q: 'Le kayamb est-il en bambou ?', r: 'Non. Les tiges sont des hampes de fleur de canne, plus fines et plus légères. Le bambou sert au pikèr, un autre instrument du maloya.', src: 'musée de Villèle ; Portail de l’esclavage' },
    { q: 'D’où vient-il ?', r: 'D’Afrique, où il a plusieurs noms : kayamba au Kenya et à Zanzibar, chiquisti au Mozambique. Il est raloba à Madagascar et maravanne à Maurice. À La Réunion, on a dit cavir ou kavia avant kayamb.', src: 'musée de Villèle' },
    { q: 'Depuis quand est-il attesté à La Réunion ?', r: 'Les premières gravures et les premiers écrits qui le montrent avec certitude datent de 1848.', src: 'musée de Villèle' },
    { q: 'Qui a fabriqué celui que l’on voit ici ?', r: 'Firmin Viry, né en 1936, grand nom du maloya. Son kayamb de 2018 est entré au musée de Villèle. Le modèle en relief suit ses mesures, ses matières et sa photo.', src: 'musée de Villèle, inventaire 2021.3.1' }
  ],
  methode: 'Le modèle a été refait dans Blender d’après un vrai kayamb conservé à La Réunion. Les matières et les mesures viennent de sa notice. Les détails visibles ont été relevés sur sa photo, qui n’est pas reproduite ici.',
  sources: [{ t: 'Musée de Villèle, notice 2021.3.1', u: NOTICE, d: 'Kayam de Firmin Viry : matières, mesures, tenue, histoire (texte de Fanie Précourt).' }, { t: 'Portail de l’esclavage, héritages musicaux', u: PORTAIL, d: 'Fabrication, graines et façon de jouer.' }, { t: 'Portail de l’esclavage, acquisitions de 2018', u: 'https://www.portail-esclavage-reunion.fr/en/kayamb-bob-rouler-new-acquisitions-by-the-museum/', d: 'Montage à la ficelle et à la colle.' }, { t: 'Radiblog, artisans de La Réunion', u: 'https://radiblog.fr/artisans-de-la-reunion-fabrication-dun-kayamb/', d: 'Les matériaux de Jean-Noël, près de Trois-Bassins.' }],
  corrige: ['L’ancien modèle montrait un gros cadre de bois à cinq traverses, tenu par des cordes : aucune source réunionnaise ne le décrit ainsi.', 'Les hampes étaient dessinées creuses et noueuses, comme du bambou.', 'Le cuir de cabri manquait.', 'Les réglages en pourcentage, le défi et les étoiles sont retirés : c’est un atelier, pas un jeu.'],
  valider: 'L’ordre exact du montage, le trajet de la ficelle, le nombre de graines et la largeur du cadre. Un facteur de kayamb pourra les corriger. Les sons sont des bruitages, pas l’enregistrement de cet instrument.',

  monte(A) {
    const T = A.trois(), H = 4.15, W = 3.5, r = .029, MAX = 220, p = A.modeles.graine[0], im = new T.InstancedMesh(p.geometry, p.material, MAX), G = [], z = new T.Matrix4().makeScale(0, 0, 0), m = new T.Matrix4(), q = new T.Quaternion(), un = new T.Vector3(1, 1, 1), v = new T.Vector3(), ax = new T.Vector3();
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false; A.groupe().add(im); let s = 7; const h = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < MAX; i++) G.push({ x: (h() - .5) * (W - .5), y: .3 + h() * 3.5, z: (h() - .5) * .02, vx: 0, vy: 0, a: h() * 6, b: h() * 6 });
    const X = { x: 0, vx: 0, but: 0, tourne: 0, prise: false, auto: false, t: 0, choc: 0, der: 0, pouce: 0 }, bx = W / 2 - .1 - r, by0 = .2 + r, by1 = H - .2 - r;
    const visibles = () => A.E.k < 4 ? 0 : A.E.k === 4 ? Math.round(A.v.graines * Math.min(1, A.E.p * 1.15)) : A.v.graines;
    function pas(dt, ax0, gy) {
      const n = visibles(); X.choc = 0;
      for (let i = 0; i < n; i++) { const g = G[i]; g.vx += ax0 * dt; g.vy += gy * dt; const f = Math.exp(-dt * 1.1); g.vx *= f; g.vy *= f; g.x += g.vx * dt; g.y += g.vy * dt; g.a += g.vx * dt / r; g.b -= g.vy * dt / r;
        if (g.x > bx) { X.choc += Math.abs(g.vx); g.x = bx; g.vx *= -.38; } else if (g.x < -bx) { X.choc += Math.abs(g.vx); g.x = -bx; g.vx *= -.38; } if (g.y < by0) { X.choc += Math.abs(g.vy) * .4; g.y = by0; g.vy *= -.3; } else if (g.y > by1) { g.y = by1; g.vy *= -.3; } }
      const C = new Map(), t = r * 2.05; for (let i = 0; i < n; i++) { const g = G[i], k = Math.floor(g.x / t) * 4096 + Math.floor(g.y / t); (C.get(k) || C.set(k, []).get(k)).push(i); }
      for (let i = 0; i < n; i++) { const g = G[i], cx = Math.floor(g.x / t), cy = Math.floor(g.y / t); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const c = C.get((cx + a) * 4096 + cy + b); if (c) for (const j of c) if (j > i) { const o = G[j], dx = o.x - g.x, dy = o.y - g.y, d = Math.hypot(dx, dy) || 1e-4; if (d < 2 * r) { const e = (2 * r - d) * .5, nx = dx / d, ny = dy / d; g.x -= nx * e; g.y -= ny * e; o.x += nx * e; o.y += ny * e; const vr = (o.vx - g.vx) * nx + (o.vy - g.vy) * ny; if (vr < 0) { const u = vr * .62; g.vx += nx * u; g.vy += ny * u; o.vx -= nx * u; o.vy -= ny * u; } } } } }
    }
    function montrer() { const n = visibles(); for (let i = 0; i < MAX; i++) { if (i >= n) { im.setMatrixAt(i, z); continue; } const g = G[i], tombe = A.E.k === 4 ? Math.max(0, 1 - (A.E.p * 1.15 * A.v.graines - i) / 14) : 0; q.setFromAxisAngle(ax.set(g.b, g.a, 1).normalize(), g.a + g.b); m.compose(v.set(g.x, g.y, g.z + tombe * 2.2), q, un); im.setMatrixAt(i, m); } im.instanceMatrix.needsUpdate = true; }
    for (let i = 0; i < 90; i++) { const k = A.E.k; A.E.k = 5; pas(.016, 0, 0); A.E.k = k; }
    const devant = () => Object.keys(A.pieces).filter(n => /^(hampe-avant|ficelle-avant)/.test(n)).forEach(n => { A.pieces[n].libre = { cache: A.E.k === 7 && A.v.ouvert > 0 }; });
    A.surReglage = i => { if (i === 'ouvert') { devant(); A.placer(); } montrer(); };
    A.surEtape = k => { X.auto = false; if (k !== 7) A.v.ouvert = 0; devant(); montrer(); };
    A.surEssai = () => { X.auto = !X.auto; X.t = 0; document.getElementById('eJ').textContent = X.auto ? 'Arrêter' : 'Le balancer tout seul'; };
    A.arret = () => { X.auto = X.prise = false; X.but = 0; };
    A.surToucher = (e, t) => { if (e === 'debut') { if (t.geste !== 'kayamb') return false; X.prise = true; X.x0 = X.but; return true; } if (e === 'glisse') X.but = Math.max(-2.2, Math.min(2.2, X.x0 + t.dx * .022)); else { X.prise = false; X.but = 0; if (!t.bouge) { X.pouce = 1; A.son('maloya/kayamb-court', { vol: .75, hauteur: .92 }); for (const g of G) { g.vx += (h() - .5) * 5; g.vy += h() * 3; } } } };
    A.surMaj = dt => {
      const jeu = A.E.k === 7; if (!jeu) { X.x += -X.x * Math.min(1, dt * 6); A.decale.x = X.x; A.penche.identity(); if (A.E.k === 4) { pas(dt, 0, 0); montrer(); } return false; }
      if (X.auto) { X.t += dt; X.but = Math.sin(X.t * 2 * Math.PI * 1.9) * 1.15; }
      const n = 3, d = dt / n, av = X.vx; for (let i = 0; i < n; i++) { X.vx += ((X.but - X.x) * 260 - X.vx * 24) * d; X.x += X.vx * d; } const acc = (X.vx - av) / Math.max(dt, .004); X.pouce *= Math.exp(-dt * 12);
      for (let i = 0; i < n; i++) pas(d, -acc, -9.8); const c = X.choc / Math.max(20, A.v.graines); X.der -= dt; if (c > .35 && X.der <= 0) { X.der = .11; A.son('maloya/kayamb-court', { vol: Math.min(.85, .1 + c * .16), hauteur: .94 + h() * .12 }); }
      A.decale.x = X.x; A.penche.setFromAxisAngle(ax.set(0, 0, 1), -X.x * .06); montrer(); return false;
    };
    montrer();
  }
};
