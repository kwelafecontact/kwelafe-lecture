/* Letchi Express : refonte missions, navigation et ambiance (décisions du Maître d'œuvre iakwfx).
   - Carnet de missions : une grande histoire en 9 chapitres + 3 missions du jour (changent chaque jour) + paniers égarés.
   - Navigation : flèche vers la cible suivie, liste « Aller à… » triée par distance, repères sur la carte.
   - Ambiance : étalonnage doux selon l'heure, vignette, pétales qui passent de temps en temps.
   Aucune pénalité, aucun chrono : une mission non faite reste là, la série de jours ne se perd jamais « en punition ».
   Les secrets de l'île viennent des descriptions de lieux et des faits déjà sourcés dans le jeu. */
(function () {
  'use strict';
  var D = document, W = window, KEY = 'kwm2';
  function $(i) { return D.getElementById(i); }
  function sur(f) { try { return f(); } catch (e) { if (W.console) console.warn('amelio2', e); } }
  function attendre(cond, f, ms, max) {
    var n = 0, t = setInterval(function () {
      var r; try { r = cond(); } catch (e) { r = null; }
      if (r) { clearInterval(t); f(r); } else if (++n > (max || 600)) clearInterval(t);
    }, ms || 250);
  }
  function jour() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function graine(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- état sauvegardé ---------- */
  var S = { day: '', daily: [], story: 0, sbase: null, svis: {}, stats: { panier: 0, quiz: 0, done: 0 }, streak: 0, last: '', track: 'story', jours: 0 };
  sur(function () { var q = JSON.parse(localStorage.getItem(KEY) || 'null'); if (q && typeof q === 'object') for (var k in q) S[k] = q[k]; });
  function save() { sur(function () { localStorage.setItem(KEY, JSON.stringify(S)); }); }

  var G = { gain: 0, quiz: S.stats.quiz, panier: S.stats.panier, serieMax: 0, lastScore: null, pend: 0 };
  var C = null; /* JEU, places, etc. */
  var P = null; /* panier égaré */
  var J = function () { return W.__juice; };

  var STORY = [
    { id: 's1', kind: 'livr', n: 1, titre: 'Ton premier panier', txt: 'Livre une commande à un client.', reward: 20, secret: 'Le letchi est de saison de mi-novembre à fin décembre.' },
    { id: 's2', kind: 'visite', place: 'Saint-Paul', titre: 'Cap sur Saint-Paul', txt: 'Rends-toi à Saint-Paul avec le coursier.', reward: 25 },
    { id: 's3', kind: 'recolt', n: 5, titre: 'Les arbres aux fruits rouges', txt: 'Récolte 5 arbres à letchis.', reward: 30, secret: 'Les vergers de letchis sont surtout à l’est et au sud-est.' },
    { id: 's4', kind: 'survol', place: 'Cirque de Mafate', titre: 'Mafate vu du ciel', txt: 'Survole le cirque de Mafate en hélicoptère.', reward: 40, secret: 'Mafate n’a pas de route : on y accède à pied ou en hélicoptère.' },
    { id: 's5', kind: 'visite', place: 'Cilaos', titre: 'La route aux mille virages', txt: 'Monte jusqu’à Cilaos avec le coursier.', reward: 45, secret: 'La route de Cilaos compte environ 400 virages.' },
    { id: 's6', kind: 'serie', n: 3, titre: 'Le bon rythme', txt: 'Enchaîne 3 livraisons de suite.', reward: 50 },
    { id: 's7', kind: 'survol', place: 'Piton de la Fournaise', titre: 'Au-dessus du volcan', txt: 'Survole le Piton de la Fournaise en hélicoptère.', reward: 60, secret: 'Le Piton de la Fournaise culmine à 2 632 m : c’est l’un des volcans les plus actifs du monde.' },
    { id: 's8', kind: 'quiz', n: 3, titre: 'Petit savant de l’île', txt: 'Réponds juste à 3 Questions péi.', reward: 70, secret: 'Pitons, cirques et remparts sont au patrimoine mondial de l’UNESCO depuis 2010.' },
    { id: 's9', kind: 'tour', n: 4, lieux: ['Saint-Denis', 'Saint-Benoît', 'Saint-Pierre', 'Saint-Paul'], titre: 'Le tour de l’île', txt: 'Passe par Saint-Denis, Saint-Benoît, Saint-Pierre et Saint-Paul, dans l’ordre que tu veux.', reward: 120, secret: 'Tu es désormais « Coursier de l’île » !' }
  ];

  /* ---------- lieux ---------- */
  function lieux() { return (C && C.places) || []; }
  function lieu(nom) { var L = lieux(); for (var i = 0; i < L.length; i++) if (L[i].n === nom) return L[i]; return null; }
  function noeudDe(nom) { var N = C.JEU.N || []; for (var i = 0; i < N.length; i++) if (N[i].name === nom) return N[i]; return null; }
  function routable(p) { return !!noeudDe(p.n); }
  function pos() {
    var j = C.JEU;
    if (j.veh === 'air' && j.heli) return { x: j.heli.grp ? j.heli.grp.position.x : j.heli.x, z: j.heli.grp ? j.heli.grp.position.z : j.heli.z };
    return { x: j.cour.grp.position.x, z: j.cour.grp.position.z };
  }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }

  /* ---------- fabrication des missions du jour ---------- */
  function fabriquerJour() {
    var r = rng(graine(jour() + 'kw')), L = lieux();
    var villes = L.filter(function (p) { return p.t === 'C' && routable(p) && p.n !== 'Saint-Denis'; });
    var cieux = L.filter(function (p) { return (p.t === 'S' || p.t === 'Z') && !routable(p); });
    function pick(a) { return a[Math.floor(r() * a.length)]; }
    var modeles = [
      function () { var n = 2 + Math.floor(r() * 3); return { kind: 'livr', n: n, titre: 'Tournée du jour', txt: 'Livre ' + n + ' commandes.', reward: 6 * n + 4 }; },
      function () { var n = [3, 5, 8][Math.floor(r() * 3)]; return { kind: 'recolt', n: n, titre: 'Cueillette du jour', txt: 'Récolte ' + n + ' arbres à letchis.', reward: 3 * n + 6 }; },
      function () { var n = 2 + Math.floor(r() * 2); return { kind: 'serie', n: n, titre: 'Série du jour', txt: 'Enchaîne ' + n + ' livraisons de suite.', reward: 10 * n }; },
      function () { var p = pick(villes); return p && { kind: 'visite', place: p.n, titre: 'Escale à ' + p.n, txt: 'Rends-toi à ' + p.n + ' avec le coursier.', reward: 18 }; },
      function () { var p = pick(cieux); return p && { kind: 'survol', place: p.n, titre: 'Vue d’en haut', txt: 'Survole ' + p.n + ' en hélicoptère.', reward: 24 }; },
      function () { return { kind: 'panier', n: 1, titre: 'Panier égaré', txt: 'Retrouve un panier de letchis égaré sur l’île.', reward: 15 }; },
      function () { return { kind: 'quiz', n: 1, titre: 'Question péi', txt: 'Réponds juste à une Question péi.', reward: 14 }; }
    ];
    var ordre = modeles.map(function (m, i) { return i; }).sort(function () { return r() - 0.5; }), out = [];
    for (var i = 0; i < ordre.length && out.length < 3; i++) { var m = modeles[ordre[i]](); if (m) { m.id = 'd' + out.length; out.push(m); } }
    return out;
  }
  function base() { return { livr: C.JEU.livr || 0, recolt: (W.__let && W.__let.sv && W.__let.sv.tot) || 0, gain: G.gain, quiz: G.quiz, panier: G.panier }; }
  function accepter(m) { m.base = base(); m.serieMax = 0; m.vis = {}; m.fait = false; return m; }

  /* ---------- progression ---------- */
  function prog(m) {
    var b = m.base || base();
    switch (m.kind) {
      case 'livr': return [(C.JEU.livr || 0) - b.livr, m.n];
      case 'recolt': return [((W.__let && W.__let.sv && W.__let.sv.tot) || 0) - b.recolt, m.n];
      case 'serie': return [m.serieMax || 0, m.n];
      case 'gagner': return [G.gain - b.gain, m.n];
      case 'quiz': return [G.quiz - b.quiz, m.n];
      case 'panier': return [G.panier - b.panier, m.n];
      case 'tour': return [Object.keys(m.vis || {}).length, m.n];
      default: return [m.fait ? 1 : 0, 1];
    }
  }
  function actives() {
    var a = [];
    if (S.story < STORY.length) a.push(storyActive());
    S.daily.forEach(function (m) { a.push(m); });
    return a;
  }
  function storyActive() { var m = STORY[S.story]; if (!m.base) { var s = S.sbase; m.base = s || base(); m.serieMax = m.serieMax || 0; m.vis = m.vis || S.svis || {}; if (!S.sbase) { S.sbase = m.base; save(); } } return m; }
  function cible(m) { return m && m.place ? lieu(m.place) : null; }

  /* ---------- récompenses ---------- */
  function rendre(n) {
    C.JEU.score += n; G.pend += n;
    var e = $('jscore'); if (e) e.textContent = C.JEU.score;
    sur(function () { localStorage.setItem('kwcoursier', JSON.stringify({ score: C.JEU.score })); });
  }
  function effets(n, texte) {
    sur(function () {
      var j = J(), fx = W.__carte.fx(), el = $('jscore'), r = el && el.getBoundingClientRect();
      if (j && r && r.width) {
        var x = innerWidth / 2, y = innerHeight * 0.5;
        j.aspirer(x, y, r.left + r.width / 2, r.top + r.height / 2, { palette: 'letchi', n: 22 });
        j.nombre(x, y - 24, '+' + n, { couleur: '#ffd6dc', taille: 36 });
      }
      fx.evenement('niveau', { x: innerWidth / 2, y: innerHeight * 0.45 });
      fx.sonBiblio('base/bonne', { vol: 0.6 });
      if (texte) fx.joue('banniere', { texte: texte, intensite: 0.8 });
    });
  }
  function toast(titre, corps, reward) {
    var t = $('kwtoast'); if (!t) return;
    t.innerHTML = '<div class="c"><div class="k">🎯 Mission réussie</div><h3></h3><p class="r"></p><p class="s"></p><button type="button" class="x">Super !</button></div>';
    t.querySelector('h3').textContent = titre;
    t.querySelector('.r').textContent = '+' + reward + ' letchis';
    t.querySelector('.s').textContent = corps || '';
    t.style.display = 'flex';
    t.querySelector('.x').onclick = function () { t.style.display = 'none'; };
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.style.display = 'none'; }, 9000);
  }
  function secretDe(m) {
    if (m.secret) return '💡 ' + m.secret;
    var p = cible(m); if (p && p.d) return '💡 ' + p.d;
    return '';
  }
  function terminer(m, estHistoire) {
    if (m.fait && !estHistoire) return;
    m.fait = true;
    S.stats.done++; maj_serie_jours();
    rendre(m.reward); effets(m.reward, '🎯 ' + m.titre + ' : réussi !');
    toast(m.titre, secretDe(m), m.reward);
    if (estHistoire) {
      S.story++; S.sbase = null; S.svis = {};
      if (S.story < STORY.length) { STORY[S.story].base = null; storyActive(); }
      else sur(function () { J().jouer('victoire'); });
    } else {
      if (S.daily.every(function (d) { return d.fait; })) setTimeout(function () { rendre(25); effets(25, '🌟 Toutes les missions du jour ! +25'); }, 1800);
    }
    save(); majHud();
  }
  function maj_serie_jours() {
    var auj = jour();
    if (S.last === auj) return;
    var hier = new Date(); hier.setDate(hier.getDate() - 1);
    var h = hier.getFullYear() + '-' + (hier.getMonth() + 1) + '-' + hier.getDate();
    S.streak = (S.last === h) ? S.streak + 1 : 1; S.jours = (S.jours || 0) + 1; S.last = auj;
  }

  /* ---------- panier égaré ---------- */
  function planifierPanier(delai) { P = { on: false, t: performance.now() + delai, p: null }; }
  function lancerPanier() {
    var L = lieux().filter(function (p) { return p.t === 'C' && routable(p); });
    var ici = pos(), loin = L.filter(function (p) { return dist(p, ici) > 15; });
    var arr = loin.length ? loin : L; if (!arr.length) return;
    P.p = arr[Math.floor(Math.random() * arr.length)]; P.on = true;
    sur(function () { W.__carte.fx().joue('banniere', { texte: '🍒 Un panier de letchis est tombé près de ' + P.p.n + ' !', intensite: 0.6 }); });
    majHud();
  }
  function verifierPanier() {
    if (!P) return;
    var now = performance.now();
    if (!P.on) { if (now > P.t) lancerPanier(); return; }
    var j = C.JEU, c = { x: j.cour.grp.position.x, z: j.cour.grp.position.z }, h = j.heli && { x: j.heli.x, z: j.heli.z };
    var pris = (j.veh === 'road' && dist(c, P.p) < 3) || (j.veh === 'air' && h && dist(h, P.p) < 4.5);
    if (!pris) return;
    P.on = false; G.panier++; S.stats.panier = G.panier;
    var gain = 12 + Math.floor(Math.random() * 7);
    rendre(gain);
    effets(gain, '🍒 Panier retrouvé près de ' + P.p.n + ' ! +' + gain);
    planifierPanier(25000 + Math.random() * 20000);
    save(); majHud();
  }

  /* ---------- cycle principal ---------- */
  function tick() {
    var j = C && C.JEU; if (!j || !j.on) return;
    var s = j.score;
    if (G.lastScore === null) G.lastScore = s;
    if (s > G.lastScore) { var d = s - G.lastScore, p = Math.min(G.pend, d); G.pend -= p; G.gain += d - p; }
    G.lastScore = s;
    var all = actives();
    all.forEach(function (m) {
      if (m.fait) return;
      if (m.kind === 'serie') m.serieMax = Math.max(m.serieMax || 0, j.serie || 0);
      var ici = pos();
      if (m.kind === 'visite' && j.veh === 'road') { var p = lieu(m.place); if (p && dist(ici, p) < 2.8) m.fait = true; }
      if (m.kind === 'survol' && j.veh === 'air') { var q = lieu(m.place); if (q && dist(ici, q) < 6) m.fait = true; }
      if (m.kind === 'tour' && j.veh === 'road') (m.lieux || []).forEach(function (nm) { var l = lieu(nm); if (l && dist(ici, l) < 2.8) m.vis[nm] = 1; });
      var pr = prog(m);
      if (m.kind === 'tour') S.svis = m.vis;
      var ok = m.fait || pr[0] >= pr[1];
      if (ok) { var h = STORY.indexOf(m) >= 0; m.fait = false; terminer(m, h); }
    });
    verifierPanier();
    majHud();
  }

  /* ---------- aller à ---------- */
  function allerAu(p) {
    var j = C.JEU, n = noeudDe(p.n);
    if (j.veh === 'road' && n) { C.allerA(n.id); }
    else {
      if (j.veh !== 'air') sur(function () { W.__jeu.setVeh('air'); });
      sur(function () { W.__jeu.heliAller(p.x, p.z); });
    }
    fermer();
  }

  /* ---------- interface ---------- */
  function construire() {
    var st = D.createElement('style');
    st.textContent =
      '#kwgrade{position:fixed;inset:0;pointer-events:none;z-index:5;transition:background 2.5s}' +
      '#kwm{margin-top:6px}#kwm button{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:7px 10px;border-radius:12px;border:1px solid rgba(255,216,107,.45);background:rgba(255,216,107,.12);color:#fff;font:inherit;font-size:12.5px;line-height:1.3;touch-action:manipulation}' +
      '#kwarr{display:inline-block;flex:0 0 auto;font-size:18px;color:#ffd86b;transition:transform .2s}#kwmt{flex:1;min-width:0}#kwmt small{display:block;opacity:.8;font-size:11px}' +
      '#kwrow{margin-top:6px}#kwrow .b{min-height:40px}' +
      '#kwsheet{position:fixed;inset:0;z-index:36;display:none;align-items:flex-end;justify-content:center;background:rgba(10,16,40,.5)}' +
      '#kwsheet .f{width:100%;max-width:520px;max-height:82%;display:flex;flex-direction:column;border-radius:22px 22px 0 0;color:#fff;background:linear-gradient(170deg,rgba(54,40,120,.98),rgba(30,62,140,.97));border:2px solid #ffd86b;border-bottom:0;box-shadow:0 -6px 30px rgba(0,0,0,.4)}' +
      '#kwsheet header{display:flex;gap:6px;align-items:center;padding:10px 12px 6px}#kwsheet header .tab{flex:1;padding:9px 6px;border-radius:12px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.1);color:#fff;font:inherit;font-size:14px;touch-action:manipulation}' +
      '#kwsheet header .tab.on{background:linear-gradient(135deg,#f6533c,#ff9a2f);border-color:transparent;font-weight:700}#kwsheet header .fm{width:38px;height:38px;border-radius:50%;border:0;background:rgba(255,255,255,.15);color:#fff;font-size:20px;line-height:1;touch-action:manipulation}' +
      '#kwsheet .cr{overflow:auto;-webkit-overflow-scrolling:touch;padding:4px 12px 16px}' +
      '.kwc{margin:8px 0;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18)}.kwc.fait{opacity:.7;border-color:#8ff0c4}' +
      '.kwc h4{margin:0 0 2px;font-size:14.5px}.kwc p{margin:2px 0;font-size:12.5px;opacity:.92}.kwc .bar{height:7px;border-radius:4px;background:rgba(255,255,255,.18);margin:6px 0;overflow:hidden}.kwc .bar i{display:block;height:100%;background:linear-gradient(90deg,#2a9d8f,#ffd23f)}' +
      '.kwc .l{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.kwc button,.kwl button{padding:8px 10px;border-radius:11px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.12);color:#fff;font:inherit;font-size:13px;touch-action:manipulation}' +
      '.kwc .rw{float:right;color:#ffd86b;font-weight:700;font-size:13px}.kwt{margin:10px 2px 2px;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#ffd86b}' +
      '#kwq2{width:100%;box-sizing:border-box;margin:6px 0 4px;padding:11px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.25);color:#fff;font:inherit;font-size:15px}' +
      '.kwl button{display:flex;width:100%;align-items:center;gap:8px;margin:5px 0;padding:10px 12px;text-align:left;font-size:14px}.kwl button .a{margin-left:auto;opacity:.75;font-size:12px}' +
      '#kwtoast{position:fixed;inset:0;z-index:37;display:none;align-items:center;justify-content:center;padding:14px;pointer-events:none}' +
      '#kwtoast .c{pointer-events:auto;width:100%;max-width:320px;max-height:calc(100% - 8px);overflow:auto;padding:14px 16px;border-radius:20px;text-align:center;color:#fff;background:linear-gradient(160deg,rgba(31,120,80,.97),rgba(30,70,140,.96));border:2px solid #ffd86b;box-shadow:0 0 26px rgba(255,216,107,.5)}' +
      '#kwtoast .k{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#ffd86b}#kwtoast h3{margin:4px 0;font-size:17px}#kwtoast .r{margin:2px 0;font-size:18px;color:#ffd6dc;font-weight:800}#kwtoast .s{margin:6px 0 8px;font-size:13px;line-height:1.4}' +
      '#kwtoast .x{padding:10px 18px;border-radius:14px;border:0;background:linear-gradient(135deg,#f6533c,#ff9a2f);color:#fff;font:inherit;font-weight:700;touch-action:manipulation}' +
      '#kwpan{position:fixed;z-index:7;display:none;pointer-events:none;transform:translate(-50%,-100%);text-align:center;font-size:12px;color:#fff;text-shadow:0 1px 3px #000}#kwpan b{display:block;font-size:30px;line-height:1;animation:kwb 1.4s ease-in-out infinite}' +
      '@keyframes kwb{50%{transform:translateY(-6px)}}' +
      '@media (max-height:460px){#kwsheet .f{max-height:92%;max-width:560px}#kwsheet header{padding:6px 10px 2px}#kwsheet header .tab{padding:6px;font-size:13px}.kwc{padding:7px 10px;margin:5px 0}#kwtoast .c{padding:8px 12px}#kwtoast .s{font-size:12px;margin:4px 0}}' +
      /* finitions de l'interface */
      '#jeu{border-radius:18px;box-shadow:0 6px 22px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.14)}#jbtn .b,#jveh .b{min-height:40px}';
    D.head.appendChild(st);

    var g = D.createElement('div'); g.id = 'kwgrade'; g.setAttribute('aria-hidden', 'true'); D.body.appendChild(g);
    var pn = D.createElement('div'); pn.id = 'kwpan'; pn.innerHTML = '<b>🍒</b><span></span>'; D.body.appendChild(pn);
    var ts = D.createElement('div'); ts.id = 'kwtoast'; ts.setAttribute('role', 'dialog'); ts.setAttribute('aria-live', 'polite'); D.body.appendChild(ts);
    var sh = D.createElement('div'); sh.id = 'kwsheet'; sh.setAttribute('role', 'dialog');
    sh.innerHTML = '<div class="f"><header><button class="tab on" data-t="m" type="button">🎯 Missions</button><button class="tab" data-t="a" type="button">📍 Aller à…</button><button class="fm" type="button" aria-label="Fermer">×</button></header><div class="cr"></div></div>';
    D.body.appendChild(sh);
    sh.addEventListener('click', function (e) { if (e.target === sh) fermer(); });
    sh.querySelector('.fm').onclick = fermer;
    [].forEach.call(sh.querySelectorAll('.tab'), function (b) { b.onclick = function () { ouvrir(b.dataset.t); }; });

    var jeu = $('jeu');
    var m = D.createElement('div'); m.id = 'kwm'; m.innerHTML = '<button type="button" id="kwmb"><span id="kwarr">➤</span><span id="kwmt">🎯 …</span></button>';
    var r = D.createElement('div'); r.className = 'rang'; r.id = 'kwrow';
    r.innerHTML = '<button class="b" id="kwBm" type="button">🎯 Missions <b id="kwBn"></b></button><button class="b" id="kwBg" type="button">📍 Aller à…</button>';
    jeu.appendChild(m); jeu.appendChild(r);
    $('kwmb').onclick = function () { ouvrir('m'); };
    $('kwBm').onclick = function () { ouvrir('m'); };
    $('kwBg').onclick = function () { ouvrir('a'); };
  }

  var ONG = 'm';
  function fermer() { $('kwsheet').style.display = 'none'; }
  function ouvrir(t) {
    ONG = t || ONG; var sh = $('kwsheet');
    [].forEach.call(sh.querySelectorAll('.tab'), function (b) { b.classList.toggle('on', b.dataset.t === ONG); });
    var cr = sh.querySelector('.cr'); cr.innerHTML = '';
    if (ONG === 'm') vueMissions(cr); else vueAller(cr);
    sh.style.display = 'flex';
  }
  function carteMission(m, histoire) {
    var pr = prog(m), pc = Math.min(100, Math.round(100 * pr[0] / pr[1])), d = D.createElement('div');
    d.className = 'kwc' + (m.fait ? ' fait' : '');
    d.innerHTML = '<span class="rw">+' + m.reward + ' 🍒</span><h4></h4><p class="t"></p><div class="bar"><i style="width:' + (m.fait ? 100 : pc) + '%"></i></div><p class="n"></p><div class="l"></div>';
    d.querySelector('h4').textContent = (histoire ? '📖 ' : m.fait ? '✅ ' : '') + m.titre;
    d.querySelector('.t').textContent = m.txt;
    d.querySelector('.n').textContent = m.fait ? 'Terminée' : (m.kind === 'tour' ? Object.keys(m.vis || {}).join(', ') || 'Aucun lieu visité' : pr[0] + ' / ' + pr[1]);
    var l = d.querySelector('.l');
    if (!m.fait) {
      var tid = histoire ? 'story' : m.id;
      var bs = D.createElement('button'); bs.type = 'button'; bs.textContent = S.track === tid ? '⭐ Suivie' : '☆ Suivre';
      bs.onclick = function () { S.track = tid; save(); ouvrir('m'); majHud(); }; l.appendChild(bs);
      var p = cible(m);
      if (p) { var bg = D.createElement('button'); bg.type = 'button'; bg.textContent = '📍 Y aller'; bg.onclick = function () { allerAu(p); }; l.appendChild(bg); }
      if (m.kind === 'quiz' && W.__quiz) { var bq = D.createElement('button'); bq.type = 'button'; bq.textContent = '❓ Une question'; bq.onclick = function () { fermer(); W.__quiz.poser(); }; l.appendChild(bq); }
    }
    return d;
  }
  function vueMissions(cr) {
    var h = D.createElement('div');
    h.innerHTML = '<div class="kwt">La grande histoire · chapitre ' + Math.min(S.story + 1, STORY.length) + ' / ' + STORY.length + '</div>';
    cr.appendChild(h);
    if (S.story < STORY.length) cr.appendChild(carteMission(storyActive(), true));
    else { var f = D.createElement('div'); f.className = 'kwc fait'; f.innerHTML = '<h4>🏅 Coursier de l’île</h4><p>Tu as terminé toute l’histoire. De nouvelles missions du jour t’attendent chaque jour !</p>'; cr.appendChild(f); }
    var t2 = D.createElement('div'); t2.className = 'kwt'; t2.textContent = 'Missions du jour'; cr.appendChild(t2);
    S.daily.forEach(function (m) { cr.appendChild(carteMission(m, false)); });
    var t3 = D.createElement('div'); t3.className = 'kwt'; t3.textContent = 'Sur l’île'; cr.appendChild(t3);
    var pc = D.createElement('div'); pc.className = 'kwc';
    pc.innerHTML = '<h4>🍒 Panier égaré</h4><p class="x"></p><div class="l"></div>';
    pc.querySelector('.x').textContent = P && P.on ? 'Un panier est tombé près de ' + P.p.n + '. Passe le récupérer !' : 'Un nouveau panier va bientôt tomber quelque part…';
    if (P && P.on) {
      var bs = D.createElement('button'); bs.type = 'button'; bs.textContent = S.track === 'panier' ? '⭐ Suivi' : '☆ Suivre'; bs.onclick = function () { S.track = 'panier'; save(); ouvrir('m'); majHud(); };
      var bg = D.createElement('button'); bg.type = 'button'; bg.textContent = '📍 Y aller'; bg.onclick = function () { allerAu(P.p); };
      pc.querySelector('.l').appendChild(bs); pc.querySelector('.l').appendChild(bg);
    }
    cr.appendChild(pc);
    var st = D.createElement('div'); st.className = 'kwc';
    st.innerHTML = '<h4>🔥 Tes jours de jeu</h4><p></p>';
    st.querySelector('p').textContent = S.streak > 1 ? S.streak + ' jours de suite, bravo ! ' + (S.stats.done || 0) + ' missions réussies au total.' : (S.stats.done || 0) + ' missions réussies au total. Reviens demain : de nouvelles missions t’attendent, sans rien perdre.';
    cr.appendChild(st);
  }
  var ICO = { C: '🏘️', S: '⛰️', Z: '🏞️', V: '🌿', L: '📍' };
  function vueAller(cr) {
    var inp = D.createElement('input'); inp.id = 'kwq2'; inp.type = 'search'; inp.placeholder = 'Chercher un lieu…'; inp.setAttribute('aria-label', 'Chercher un lieu'); cr.appendChild(inp);
    var box = D.createElement('div'); box.className = 'kwl'; cr.appendChild(box);
    var ici = pos();
    function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    function dessiner() {
      var q = norm(inp.value || ''); box.innerHTML = '';
      var L = lieux().slice().sort(function (a, b) { return dist(a, ici) - dist(b, ici); }).filter(function (p) { return !q || norm(p.n).indexOf(q) >= 0; });
      L.slice(0, 40).forEach(function (p) {
        var b = D.createElement('button'); b.type = 'button';
        b.innerHTML = '<span>' + (ICO[p.t] || '📍') + '</span><span class="n"></span><span class="a"></span>';
        b.querySelector('.n').textContent = p.n;
        b.querySelector('.a').textContent = (p.alt ? p.alt.toLocaleString('fr-FR') + ' m' : '') + (C.JEU.veh === 'road' && !routable(p) ? ' · 🚁' : '');
        b.onclick = function () { allerAu(p); };
        box.appendChild(b);
      });
      if (!L.length) box.textContent = 'Aucun lieu trouvé.';
    }
    inp.oninput = dessiner; dessiner();
  }

  /* ---------- affichage permanent ---------- */
  function cibleSuivie() {
    var tid = S.track;
    if (tid === 'panier' && P && P.on) return { p: P.p, nom: '🍒 Panier égaré', det: 'près de ' + P.p.n };
    var m = null;
    if (tid === 'story' && S.story < STORY.length) m = storyActive(); else S.daily.forEach(function (d) { if (d.id === tid && !d.fait) m = d; });
    if (!m && S.story < STORY.length) m = storyActive();
    if (m && m.kind === 'tour') { var rest = (m.lieux || []).filter(function (n) { return !m.vis[n]; }); if (rest.length) { var l = lieu(rest[0]); return { p: l, nom: '🎯 ' + m.titre, det: prog(m)[0] + '/' + m.n + ' · prochain : ' + rest[0], m: m }; } }
    if (m) { var p = cible(m), pr = prog(m); return { p: p, nom: '🎯 ' + m.titre, det: m.txt + ' (' + pr[0] + '/' + pr[1] + ')', m: m }; }
    return null;
  }
  function majHud() {
    var t = $('kwmt'); if (!t || !C) return;
    var c = cibleSuivie();
    if (c) { t.innerHTML = ''; var a = D.createElement('span'); a.textContent = c.nom; var s = D.createElement('small'); s.textContent = c.det; t.appendChild(a); t.appendChild(s); }
    else t.textContent = '🎯 Ouvre le carnet de missions';
    var fait = S.daily.filter(function (d) { return d.fait; }).length;
    $('kwBn').textContent = fait + '/' + S.daily.length;
  }
  function majFleche() {
    var arr = $('kwarr'), pn = $('kwpan'); if (!arr || !C || !C.JEU.on) return;
    var c = cibleSuivie(), cam = C.camera, ctl = C.controls;
    var cibleP = c && c.p;
    if (cibleP) {
      var ici = pos(), dx = cibleP.x - ici.x, dz = cibleP.z - ici.z, th = ctl.getAzimuthalAngle();
      var haut = dx * -Math.sin(th) + dz * -Math.cos(th), droite = dx * Math.cos(th) + dz * -Math.sin(th);
      arr.style.transform = 'rotate(' + Math.atan2(droite, haut) + 'rad)'; arr.style.opacity = '1';
    } else arr.style.opacity = '.35';
    if (P && P.on && W.THREE) {
      var v = new W.THREE.Vector3(P.p.x, (P.p.y || 0) + 3, P.p.z).project(cam);
      if (v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05) {
        pn.style.display = 'block'; pn.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; pn.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'; pn.querySelector('span').textContent = P.p.n;
      } else pn.style.display = 'none';
    } else pn.style.display = 'none';
  }

  /* ---------- ambiance ---------- */
  function etalonnage() {
    var g = $('kwgrade'), b = $('bSoleil'); if (!g || !b) return;
    var t = b.textContent || '', teinte = 'rgba(255,255,255,0)', vig = 0.30;
    if (t.indexOf('Matin') >= 0) teinte = 'rgba(255,196,150,.10)';
    else if (t.indexOf('Soir') >= 0) { teinte = 'rgba(255,120,130,.12)'; vig = 0.40; }
    else if (t.indexOf('dorée') >= 0) teinte = 'rgba(255,205,120,.12)';
    g.style.background = 'radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 55%,rgba(10,16,40,' + vig + ') 100%),' + 'linear-gradient(' + teinte + ',' + teinte + ')';
  }
  function petales() {
    var j = J(); if (!j || !C || !C.JEU.on) return;
    if (D.getElementById('kwsheet').style.display === 'flex') return;
    sur(function () { j.confettis({ n: 9 }); });
  }

  /* ---------- démarrage ---------- */
  attendre(function () { return W.__carte && W.__carte.JEU && W.__carte.places && W.__carte.places.length && W.__carte.fx && W.__carte.fx() && $('jeu') && W.__jeu && W.__jeu.setVeh; }, function () {
    C = W.__carte;
    construire();
    var auj = jour();
    if (S.day !== auj) { S.day = auj; S.daily = fabriquerJour().map(accepter); save(); }
    else S.daily.forEach(function (m) { if (!m.base) accepter(m); });
    attendre(function () { return C.JEU.on; }, function () {
      if (S.story < STORY.length) storyActive();
      planifierPanier(18000);
      G.lastScore = C.JEU.score; majHud(); etalonnage();
      setInterval(tick, 250);
      setInterval(etalonnage, 1500);
      setInterval(majFleche, 120);
      setInterval(petales, 42000);
      if (!S.vu) { S.vu = 1; save(); setTimeout(function () { sur(function () { C.fx().joue('banniere', { texte: '🎯 Nouveau : le carnet de missions !', intensite: 0.7 }); }); }, 4500); }
    }, 400, 3000);
    W.addEventListener('kw:quizok', function () { G.quiz++; S.stats.quiz = G.quiz; save(); });
    W.__missions = {
      etat: function () { return JSON.parse(JSON.stringify({ S: S, G: G, P: P && { on: P.on, p: P.p && P.p.n } })); },
      actives: actives, ouvrir: ouvrir, terminer: terminer, forcerPanier: function () { if (P) { P.t = 0; } }, STORY: STORY
    };
  }, 300, 600);
})();
