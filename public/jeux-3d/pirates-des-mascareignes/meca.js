/* Mécaniques de fond de « Pirates des Mascareignes » : vent réel, commerce, chantier naval, combat par bordées, caisses à la dérive, renommée.
   Aucune récompense cachée, rien de forcé : l'or ne s'achète pas, personne ne meurt (coque à zéro = retour au port). */
export function creerMeca(C) {
  const { quetes, S, E, R, M, esc, montrer, masquer, msg, celeb, ev, snd, clamp, angDiff, TAU, lsGet, lsSet, fmtKm, boulets, balise, majBoutons, mouillage, solide } = C;
  const $ = q => document.querySelector(q);
  const KEY = 'kw:pirates:meca';

  /* ───────────── données ───────────── */
  const BIENS = [
    { id: 'sucre', nom: 'Sucre de canne', base: 18, ico: '🍬', fait: 'La canne à sucre a fait la fortune de La Réunion et de Maurice depuis le XIXe siècle.' },
    { id: 'cafe', nom: 'Café Bourbon', base: 44, ico: '☕', fait: 'Le café Bourbon pointu, cultivé à La Réunion, est l\'un des cafés les plus rares au monde.' },
    { id: 'vanille', nom: 'Vanille', base: 95, ico: '🌿', fait: 'En 1841, Edmond Albius, un enfant de 12 ans à La Réunion, a trouvé comment féconder la vanille à la main.' },
    { id: 'girofle', nom: 'Clous de girofle', base: 58, ico: '🌸', fait: 'Le girofle, ce sont des boutons de fleurs séchés. Madagascar et les Comores en produisent beaucoup.' },
    { id: 'ylang', nom: 'Ylang-ylang', base: 72, ico: '🌼', fait: 'Les fleurs d\'ylang-ylang des Comores et de Mayotte servent à faire des parfums.' },
    { id: 'riz', nom: 'Riz', base: 14, ico: '🌾', fait: 'À Madagascar, le riz est la base de presque tous les repas : on l\'appelle « vary ».' },
    { id: 'coco', nom: 'Noix de coco', base: 20, ico: '🥥', fait: 'Aux Seychelles, le coco de mer de Praslin est la plus grosse graine du monde.' },
    { id: 'epices', nom: 'Épices et poivre', base: 52, ico: '🌶', fait: 'Les épices ont poussé les navigateurs à traverser les océans pendant des siècles.' }
  ];
  const BIEN = {}; BIENS.forEach(b => BIEN[b.id] = b);
  const PROD = {
    'La Réunion': ['sucre', 'cafe', 'vanille'], 'Maurice': ['sucre', 'epices'], 'Rodrigues': ['coco'], 'Madagascar': ['riz', 'vanille', 'girofle'],
    'Mayotte': ['ylang', 'vanille'], 'Grande Comore': ['ylang', 'girofle'], 'Anjouan': ['ylang', 'girofle'], 'Mohéli': ['ylang', 'coco'],
    'Seychelles (Mahé)': ['coco', 'epices'], 'Seychelles (Praslin)': ['coco', 'epices']
  };
  const AMELIO = [
    { id: 'coque', nom: 'Coque renforcée', ico: '🛡', base: 80, txt: n => 'Coque : ' + (100 + 25 * n) + ' points' },
    { id: 'voiles', nom: 'Voiles neuves', ico: '⛵', base: 90, txt: n => 'Vitesse : +' + (7 * n) + ' %' },
    { id: 'canons', nom: 'Canons longue portée', ico: '💥', base: 100, txt: n => 'Rechargement ' + (2.6 - 0.25 * n).toFixed(1) + ' s, portée ' + (3 + 0.4 * n).toFixed(1) + ' km' },
    { id: 'soute', nom: 'Grande soute', ico: '📦', base: 70, txt: n => 'Soute : ' + (8 + 4 * n) + ' caisses' },
    { id: 'filet', nom: 'Filet solide', ico: '🎣', base: 60, txt: n => 'Pêche : +' + (12 * n) + ' % plus vite' },
    { id: 'longuevue', nom: 'Longue-vue', ico: '🔭', base: 50, txt: n => 'Repère les caisses à ' + (6 + 3 * n) + ' km' }
  ];
  const GRADES = [[0, 'Mousse'], [40, 'Matelot'], [120, 'Quartier-maître'], [260, 'Maître d\'équipage'], [450, 'Capitaine'], [750, 'Corsaire de l\'océan Indien'], [1200, 'Amiral des Mascareignes']];
  const NIV_MAX = 5;

  /* ───────────── état sauvegardé ───────────── */
  const G = Object.assign({ or: 60, soute: {}, niv: { coque: 0, voiles: 0, canons: 0, soute: 0, filet: 0, longuevue: 0 }, renom: 0, hp: 100, gains: 0, ventes: 0, caisses: 0 }, lsGet(KEY, {}));
  G.niv = Object.assign({ coque: 0, voiles: 0, canons: 0, soute: 0, filet: 0, longuevue: 0 }, G.niv); G.soute = G.soute || {};
  const sauve = () => lsSet(KEY, G);
  const hpMax = () => 100 + 25 * G.niv.coque;
  const capacite = () => 8 + 4 * G.niv.soute;
  const charge = () => BIENS.reduce((a, b) => a + (G.soute[b.id] || 0), 0);
  const grade = () => { let g = GRADES[0]; GRADES.forEach(x => { if (G.renom >= x[0]) g = x; }); return g[1]; };
  const rechargeMax = () => 2.6 - 0.25 * G.niv.canons;
  const portee = () => 3 + 0.4 * G.niv.canons;
  if (G.hp > hpMax()) G.hp = hpMax();

  function renommee(n) {
    const avant = grade(); G.renom += n; const apres = grade();
    if (apres !== avant) { const bonus = 40 * GRADES.findIndex(g => g[1] === apres); G.or += bonus; celeb('Nouveau grade : ' + apres + ' !', innerWidth / 2, innerHeight * 0.4); msg('Tu deviens ' + apres + ' ! Prime de ' + bonus + ' pièces.', 4500); }
    sauve(); hud();
  }

  /* ───────────── 1. le vent ───────────── */
  const POLAIRE = [[0, 0.9], [0.6, 1.25], [1.5, 1.1], [2.3, 0.72], [Math.PI, 0.4]];
  function polaire(a) { for (let i = 1; i < POLAIRE.length; i++) if (a <= POLAIRE[i][0]) { const p = POLAIRE[i - 1], q = POLAIRE[i], k = (a - p[0]) / (q[0] - p[0]); return p[1] + (q[1] - p[1]) * k; } return POLAIRE[POLAIRE.length - 1][1]; }
  function ventVers() { return (290 * Math.PI / 180) + 0.7 * Math.sin(S.t * 0.012) + 0.25 * Math.sin(S.t * 0.047); }
  function vent(cap) { return polaire(Math.abs(angDiff(cap, ventVers()))) * (1 + 0.07 * G.niv.voiles) * clamp(S.vent / 16, 0.92, 1.1); }

  /* ───────────── 2. commerce ───────────── */
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; };
  const periode = () => Math.floor(S.t / 240);
  function prix(e, b) {
    const prod = (PROD[e.ile] || []).indexOf(b.id) >= 0, h = hash(e.id + b.id);
    const mod = prod ? 0.62 + 0.1 * h : 1.05 + 0.4 * h, houle = 1 + 0.12 * Math.sin(periode() * 1.3 + h * 20);
    return Math.max(2, Math.round(b.base * mod * houle));
  }
  function acheter(e, b) {
    const p = prix(e, b); if (G.or < p) { msg('Pas assez de pièces.', 1500); return; }
    if (charge() >= capacite()) { msg('La soute est pleine. Vends ou agrandis-la au chantier.', 2400); return; }
    G.or -= p; G.soute[b.id] = (G.soute[b.id] || 0) + 1; (G.achat = G.achat || {})[b.id] = ((G.achat[b.id] || p) * ((G.soute[b.id] - 1)) + p) / G.soute[b.id]; sauve(); hud(); snd('clic', .5);
  }
  function vendre(e, b) {
    if (!(G.soute[b.id] > 0)) return; const p = prix(e, b), cout = (G.achat && G.achat[b.id]) || p; G.soute[b.id]--; G.or += p; G.ventes++; snd('pieces', .5); quetes && quetes.compte('vente');
    const gain = p - cout; if (gain > 0) { quetes && quetes.compte('gain', Math.round(gain)); G.gains += gain; renommee(Math.round(gain / 12)); }
    sauve(); hud(); snd('bonne', .4); if (!(G.vu = G.vu || {})[b.id]) { G.vu[b.id] = 1; sauve(); msg(b.ico + ' ' + b.fait, 6000); }
  }

  /* ───────────── 3. chantier ───────────── */
  const coutAm = a => Math.round(a.base * Math.pow(G.niv[a.id] + 1, 1.6));
  function ameliorer(a) {
    const n = G.niv[a.id]; if (n >= NIV_MAX) return; const c = coutAm(a); if (G.or < c) { msg('Il te manque ' + (c - G.or) + ' pièces.', 1800); return; }
    G.or -= c; G.niv[a.id]++; if (a.id === 'coque') G.hp = hpMax(); sauve(); hud(); ev('niveau'); celeb(a.nom + ' niveau ' + G.niv[a.id] + ' !', innerWidth / 2, innerHeight * 0.4);
  }

  /* ───────────── écran du port ───────────── */
  function port(e, retour) {
    S.pause = true; let onglet = 'marche';
    const dessiner = () => {
      let h = '<div id="portcard" class="mc" data-kw-menu><h2>' + esc(e.nom) + '</h2><p class="sub">' + esc(grade()) + ' · 🪙 ' + G.or + ' · 📦 ' + charge() + '/' + capacite() + '</p>' +
        '<div class="row"><button class="alt ' + (onglet === 'marche' ? 'sel' : '') + '" data-o="marche">Marché</button><button class="alt ' + (onglet === 'chantier' ? 'sel' : '') + '" data-o="chantier">Chantier</button><button class="alt ' + (onglet === 'repos' ? 'sel' : '') + '" data-o="repos">Coque</button></div>';
      if (onglet === 'marche') {
        h += '<div class="lst">' + BIENS.map(b => { const p = prix(e, b), d = Math.round((p / b.base - 1) * 100), q = G.soute[b.id] || 0; return '<div class="lg"><span class="li">' + b.ico + '</span><span class="ln"><b>' + esc(b.nom) + '</b><small>' + p + ' 🪙 <em class="' + (d <= -15 ? 'bon' : d >= 15 ? 'cher' : '') + '">' + (d > 0 ? '+' : '') + d + ' %</em> · en soute : ' + q + '</small></span><button class="mb" data-v="' + b.id + '" ' + (q ? '' : 'disabled') + '>Vendre</button><button class="mb ac" data-a="' + b.id + '">Acheter</button></div>'; }).join('') + '</div><p class="astuce">Achète là où c\'est bon marché (vert), vends là où c\'est cher (rouge).</p>';
      } else if (onglet === 'chantier') {
        h += '<div class="lst">' + AMELIO.map(a => { const n = G.niv[a.id], c = coutAm(a); return '<div class="lg"><span class="li">' + a.ico + '</span><span class="ln"><b>' + esc(a.nom) + ' · ' + n + '/' + NIV_MAX + '</b><small>' + esc(a.txt(n)) + (n < NIV_MAX ? ' → ' + esc(a.txt(n + 1)) : '') + '</small></span>' + (n >= NIV_MAX ? '<button class="mb" disabled>Max</button>' : '<button class="mb ac" data-m="' + a.id + '">' + c + ' 🪙</button>') + '</div>'; }).join('') + '</div>';
      } else {
        const man = hpMax() - Math.round(G.hp), cout = Math.ceil(man / 6);
        h += '<p class="fait">Coque : ' + Math.round(G.hp) + ' / ' + hpMax() + '</p><button class="big" id="bRep" ' + (man <= 0 ? 'disabled' : '') + '>' + (man <= 0 ? 'Coque en parfait état' : 'Réparer (' + (G.or >= cout ? cout + ' pièces' : 'offert') + ')') + '</button>';
      }
      h += '<button class="big" id="bQuit">Lever l\'ancre</button></div>';
      const s = montrer(h);
      s.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { onglet = b.dataset.o; dessiner(); });
      s.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { acheter(e, BIEN[b.dataset.a]); dessiner(); });
      s.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { vendre(e, BIEN[b.dataset.v]); dessiner(); });
      s.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { ameliorer(AMELIO.find(a => a.id === b.dataset.m)); dessiner(); });
      const r = $('#bRep'); if (r) r.onclick = () => { const man = hpMax() - Math.round(G.hp), cout = Math.ceil(man / 6); if (G.or >= cout) G.or -= cout; G.hp = hpMax(); sauve(); hud(); snd('bonne', .4); dessiner(); };
      $('#bQuit').onclick = () => { if (retour) retour(); else { S.pause = false; masquer(); } };
    };
    dessiner();
  }
  function portProche() { let best = null, bd = 1e9; E.forEach(e => { const d = Math.hypot(S.ship.x - e.p[0], S.ship.z - e.p[1]); if (d < bd) { bd = d; best = e; } }); return bd < 1.6 ? best : null; }

  /* ───────────── 4. combat par bordées ───────────── */
  let recharge = 0, rivalT = 3, flash = 0;
  const ennemis = [];
  function bordee() {
    const sp = S.spec; if (!sp || !sp.rival || sp.rival.rendu || S.pause) return;
    if (recharge > 0) { msg('Rechargement des canons… ' + recharge.toFixed(1) + ' s', 900); return; }
    const r = sp.rival, s = S.ship, dx = r.x - s.x, dz = r.z - s.z, d = Math.hypot(dx, dz), rel = angDiff(s.cap, Math.atan2(dx, -dz)), trav = Math.abs(Math.sin(rel));
    recharge = rechargeMax(); const n = 2 + (G.niv.canons >= 3 ? 1 : 0), v = R.vue.largeur;
    const bonne = d < portee() ? clamp((1 - d / portee()) * 0.5 + trav * 0.55, 0.05, 0.95) : 0;
    if (!bonne) msg('Trop loin : approche à moins de ' + portee().toFixed(1).replace('.', ',') + ' km.', 2000);
    else if (trav < 0.5) msg('Présente ton flanc à l\'ennemi pour que tous les canons portent.', 2400);
    const sg = rel >= 0 ? 1 : -1, px = Math.cos(s.cap) * sg, pz = Math.sin(s.cap) * sg;
    for (let i = 0; i < n; i++) boulets.push({ x: s.x + px * 0.05, z: s.z + pz * 0.05, tx: r.x + (Math.random() - .5) * 0.25, tz: r.z + (Math.random() - .5) * 0.25, t: -i * 0.14, T: clamp(d / 3.2, 0.25, 0.8), hit: Math.random() < bonne });
    for (let i = 0; i < 14; i++) R.emet(s.x + px * 0.06, 0.01, s.z + pz * 0.06, px * 0.35 + (Math.random() - .5) * 0.2, 0.15, pz * 0.35 + (Math.random() - .5) * 0.2, 0.7, v * 0.025, 0xdddddd, 0, 0.7);
    snd('canon', .75);
  }
  function degats(n) {
    snd('recif', .7);
    G.hp = Math.max(0, G.hp - n); flash = 0.5; sauve(); hud();
    const s = S.ship, v = R.vue.largeur; for (let i = 0; i < 16; i++) R.emet(s.x, 0.004, s.z, (Math.random() - .5) * 0.6, 0.6, (Math.random() - .5) * 0.6, 0.8, v * 0.02, 0xffb347, 1.2, 0.9);
    if (G.hp <= 0) {
      const perdu = Math.round(G.or * 0.1); G.or -= perdu; G.hp = hpMax(); sauve(); hud();
      let best = null, bd = 1e9; E.forEach(e => { const d = Math.hypot(s.x - e.p[0], s.z - e.p[1]); if (d < bd) { bd = d; best = e; } });
      if (best) { const m = mouillage(best.p, best.id); s.x = m[0]; s.z = m[1]; s.v = 0; }
      msg('Voie d\'eau ! L\'équipage regagne ' + (best ? best.nom : 'le port') + ' et colmate. Tu perds ' + perdu + ' pièces, la coque est refaite.', 5200);
    } else msg('Touché ! Coque : ' + Math.round(G.hp) + ' / ' + hpMax(), 1400);
  }
  function choc() { if (G.hp > 8) { G.hp -= 2; hud(); } }
  function combatRival(dt) {
    const sp = S.spec; if (!sp || !sp.rival || sp.rival.rendu) { ennemis.length = 0; return; }
    const r = sp.rival, s = S.ship, d = Math.hypot(s.x - r.x, s.z - r.z); rivalT -= dt;
    if (rivalT <= 0 && d < 3.4) {
      rivalT = 4.4 - (sp.diff || 0) * 1.4; const trav = Math.abs(Math.sin(angDiff(r.cap, Math.atan2(s.x - r.x, -(s.z - r.z)))));
      const p = clamp((1 - d / 3.4) * 0.45 + trav * 0.25 - clamp(s.v, 0, 1.4) * 0.12, 0.05, 0.7);
      ennemis.push({ x: r.x, z: r.z, tx: s.x, tz: s.z, t: 0, T: clamp(d / 3, 0.3, 0.9), hit: Math.random() < p, dg: 7 + Math.round((sp.diff || 0) * 5) });
      msg('Le forban tire ! Zigzague ou prends de la vitesse.', 1600);
    }
    const v = R.vue.largeur;
    for (let i = ennemis.length - 1; i >= 0; i--) {
      const b = ennemis[i]; b.t += dt; const k = clamp(b.t / b.T, 0, 1); R.emet(b.x + (b.tx - b.x) * k, 0.004 + Math.sin(k * Math.PI) * v * 0.04, b.z + (b.tz - b.z) * k, 0, 0, 0, 0.5, v * 0.016, 0x552211, 0, 0.9);
      if (k >= 1) { ennemis.splice(i, 1); if (b.hit && Math.hypot(S.ship.x - b.tx, S.ship.z - b.tz) < 0.9) degats(b.dg); else for (let j = 0; j < 10; j++) R.emet(b.tx, 0.002, b.tz, (Math.random() - .5) * 0.5, 0.6, (Math.random() - .5) * 0.5, 0.8, v * 0.02, 0xffffff, 1.4, 0.9); }
    }
  }

  /* ───────────── 5. caisses à la dérive ───────────── */
  const flot = []; let spawnT = 4; let TH = null, matC = null;
  function maillage(type) {
    TH = TH || R.THREE; const g = new TH.Group();
    const bois = new TH.MeshLambertMaterial({ color: 0x8a5a2b }), or = new TH.MeshLambertMaterial({ color: 0xffc83a, emissive: 0x553300 });
    if (type === 'tonneau') { const c = new TH.Mesh(new TH.CylinderGeometry(0.5, 0.5, 0.9, 10), bois); c.position.y = 0.45; g.add(c); const b = new TH.Mesh(new TH.CylinderGeometry(0.52, 0.52, 0.12, 10), or); b.position.y = 0.45; g.add(b); }
    else if (type === 'bouteille') { const m = new TH.MeshLambertMaterial({ color: 0x66e0a8, emissive: 0x114422 }); const c = new TH.Mesh(new TH.CylinderGeometry(0.28, 0.34, 1.1, 8), m); c.rotation.z = 1.3; c.position.y = 0.3; g.add(c); }
    else { const c = new TH.Mesh(new TH.BoxGeometry(0.95, 0.65, 0.95), bois); c.position.y = 0.33; g.add(c); const b = new TH.Mesh(new TH.BoxGeometry(1, 0.14, 1), or); b.position.y = 0.4; g.add(b); }
    R.scene.add(g); return g;
  }
  function apparaitre() {
    const s = S.ship; if (flot.length >= 4) return;
    for (let t = 0; t < 12; t++) { const a = Math.random() * TAU, r = 3 + Math.random() * 6, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r; if (M.alt(x, z) < -8) {
      const q = Math.random(), type = q < 0.5 ? 'caisse' : q < 0.8 ? 'tonneau' : 'bouteille'; flot.push({ x, z, type, g: maillage(type), ph: Math.random() * 6, age: 0 }); return; } }
  }
  function ramasser(f) {
    const v = R.vue.largeur; for (let i = 0; i < 18; i++) R.emet(f.x, 0.004, f.z, (Math.random() - .5) * 0.6, 0.8 + Math.random(), (Math.random() - .5) * 0.6, 1.1, v * 0.02, 0xffd24a, 1.2, 1);
    G.caisses++; quetes && quetes.compte('butin'); renommee(2);
    if (f.type === 'caisse') { snd('pieces', .6); const n = 12 + Math.floor(Math.random() * 28); G.or += n; msg('Une caisse du naufrage ! +' + n + ' pièces.', 3000); }
    else if (f.type === 'tonneau') { const b = BIENS[Math.floor(Math.random() * BIENS.length)], n = 1 + Math.floor(Math.random() * 2), place = Math.min(n, capacite() - charge()); if (place > 0) { G.soute[b.id] = (G.soute[b.id] || 0) + place; msg('Un tonneau de ' + b.nom.toLowerCase() + ' : +' + place + ' en soute.', 3200); } else { G.or += 20; msg('Soute pleine : le tonneau est revendu 20 pièces.', 3200); } }
    else { snd('bouteille', .6); msg('Un message dans une bouteille !', 1800); setTimeout(() => C.poserQuestions(1, 'Bouteille à la mer', 'Réponds pour gagner des pièces.', () => { G.or += 25; sauve(); hud(); S.pause = false; masquer(); }), 900); }
    ev('bonne'); snd('bonne', .5); sauve(); hud();
  }
  function maintFlot(dt) {
    const s = S.ship; spawnT -= dt; if (spawnT <= 0) { spawnT = 10 + Math.random() * 8; apparaitre(); }
    for (let i = flot.length - 1; i >= 0; i--) {
      const f = flot[i], d = Math.hypot(s.x - f.x, s.z - f.z); f.age += dt;
      if (d > 16 || f.age > 240) { R.scene.remove(f.g); flot.splice(i, 1); continue; }
      if (d < 0.4) { R.scene.remove(f.g); flot.splice(i, 1); ramasser(f); continue; }
      if (d < 7) balise(f.x, f.z, 0xffe08a, dt * 0.4);
    }
  }
  function proche() { let b = null, bd = 1e9; flot.forEach(f => { const d = Math.hypot(S.ship.x - f.x, S.ship.z - f.z); if (d < bd) { bd = d; b = f; } }); return b ? { d: bd, ang: Math.atan2(b.x - S.ship.x, -(b.z - S.ship.z)) } : null; }

  /* ───────────── HUD ───────────── */
  function hud() {
    const set = (q, v) => { const el = $(q); if (el && el.textContent !== String(v)) el.textContent = v; };
    set('#mOr', G.or); set('#mSoute', charge() + '/' + capacite()); set('#mGrade', grade());
    const b = $('#mHp i'); if (b) { b.style.width = Math.round(G.hp / hpMax() * 100) + '%'; b.style.background = G.hp / hpMax() < 0.35 ? '#ff6a4d' : 'linear-gradient(90deg,#3fcf7e,#8be37a)'; }
  }
  function hudFrame(dt) {
    const ar = $('#mVent i'); if (ar) ar.style.transform = 'rotate(' + ventVers() + 'rad)';
    const f = vent(S.ship.cap), el = $('#mVent b'); if (el) { const t = f >= 1.05 ? 'Bon vent' : f >= 0.8 ? 'Vent ok' : 'Vent de face'; if (el.textContent !== t) { el.textContent = t; el.style.color = f >= 1.05 ? '#8be37a' : f >= 0.8 ? '#fff' : '#ffb347'; } }
    const bt = $('#bAct'); if (bt) { const sp = S.spec, on = !!(sp && sp.rival && !sp.rival.rendu); bt.style.opacity = on && recharge > 0 ? 0.55 : 1; const sm = bt.querySelector('small'); if (sm) { const t = recharge > 0 ? recharge.toFixed(1) + ' s' : 'Bordée'; if (sm.textContent !== t) sm.textContent = t; } }
    const pp = portProche(), bp = $('#bPort'); if (bp) bp.style.display = pp && S.jeu && !S.pause ? '' : 'none';
    const m = $('#meca'); if (m) { m.classList.toggle('touche', flash > 0); }
    const cr = $('#mCaisse'), pr = proche(); if (cr) { const ok = pr && pr.d < 6 + 3 * G.niv.longuevue; cr.style.display = ok ? '' : 'none'; if (ok) { cr.querySelector('i').style.transform = 'rotate(' + pr.ang + 'rad)'; cr.querySelector('b').textContent = fmtKm(pr.d); } }
  }

  /* ───────────── boucle et accroches ───────────── */
  function maj(dt) {
    if (recharge > 0) recharge = Math.max(0, recharge - dt); if (flash > 0) flash -= dt;
    combatRival(dt); maintFlot(dt); hudFrame(dt);
  }
  function dessiner(dt, view) {
    const k = clamp(view * 0.045, 0.04, 0.9), t = performance.now() / 1000;
    flot.forEach(f => { f.g.position.set(f.x, 0.002 + Math.sin(t * 1.6 + f.ph) * k * 0.08, f.z); f.g.rotation.y = t * 0.3 + f.ph; f.g.rotation.z = Math.sin(t * 1.2 + f.ph) * 0.12; f.g.scale.setScalar(k); });
  }
  function debut() {
    G.hp = hpMax(); recharge = 0; rivalT = 3; ennemis.length = 0; flot.forEach(f => R.scene.remove(f.g)); flot.length = 0; spawnT = 3; sauve(); hud();
    if (!G.vuAstuce) { G.vuAstuce = 1; sauve(); setTimeout(() => msg('Astuce : le vent pousse mieux de côté que de face. Regarde la flèche du vent en haut à gauche.', 6500), 2500); }
  }
  function mission(etoiles) {
    const sp = S.spec || {}, gain = Math.round((22 + (sp.diff || 0) * 30) * (0.7 + 0.3 * (etoiles || 1))); G.or += gain; renommee(8 + (etoiles || 1) * 3); sauve(); hud();
    return gain;
  }
  return { vent, ventVers, filet: () => 1 + 0.12 * G.niv.filet, bordee, choc, maj, dessiner, debut, mission, port, portProche, hud, G, grade, prix, BIENS, AMELIO, hpMax, capacite, charge, acheter, vendre, ameliorer, degats, ennemis, flot, apparaitre, renommee, GRADES };
}
