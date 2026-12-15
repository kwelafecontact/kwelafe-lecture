/* Fèrm Péi : jeu plus simple, plus clair, plus prenant (15 déc. 2026).
   1. Interface qui grandit avec le joueur : au niveau 1, seuls les boutons utiles sont visibles.
   2. Un doigt montre toujours où agir, et le bandeau du bas donne UN but précis. Toucher le bandeau y emmène.
   3. Panier surprise : chaque récolte ou livraison le remplit, la jauge est toujours visible. Aucun minuteur.
   4. Veille des calques d'effets : les calques KwFX vides sont masqués, ce qui allège chaque image.
   Rien n'est changé dans le moteur. « ?simple=0 » coupe tout ce module. */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  if (Q.get('simple') === '0') return;
  window.FERME_SIMPLE = true;
  var A = function () { return window.FermeAPI; };
  var S = function () { var a = A(); return a && a.etat && a.etat(); };
  var enJeu = function () { var a = A(); return !!(a && a.phase && a.phase() === 'jeu' && S()); };
  var $ = function (id) { return document.getElementById(id); };
  var visible = function (el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };

  /* ------------------------------------------------------------ styles */
  var css = document.createElement('style');
  css.textContent =
    /* interface progressive */
    'body.fs-1 #outils #mini, body.fs-1 #boutonsVue, body.fs-1 #puceMeteo, body.fs-1 #btnDomaine, body.fs-1 #puceProchaine, body.fs-1 #puceDefi,' +
    'body.fs-1 #ouvriers-pastille, body.fs-1 #sauveOk, body.fs-1 #btnMarche, body.fs-1 #kwfQuiz, body.fs-1 #kwfGardien, body.fs-1 #puceEau { display:none !important; }' +
    'body.fs-2 #outils #mini, body.fs-2 #boutonsVue, body.fs-2 #puceMeteo, body.fs-2 #btnDomaine, body.fs-2 #ouvriers-pastille, body.fs-2 #sauveOk { display:none !important; }' +
    /* la barre des graines : seulement les deux prochaines cultures verrouillées */
    'body.fs-on #graines .graine.verrou ~ .graine.verrou ~ .graine.verrou { display:none !important; }' +
    /* le bandeau du but se touche */
    'body.fs-on #coach > span { cursor:pointer; }' +
    'body.fs-on #coach.fs-neuf { animation:fsNeuf .7s ease-out 1; }' +
    '@keyframes fsNeuf { 0%{ transform:translateX(-50%) scale(1); } 40%{ transform:translateX(-50%) scale(1.06); box-shadow:0 0 0 6px rgba(242,182,50,.55); } 100%{ transform:translateX(-50%) scale(1); } }' +
    /* le doigt */
    '#fsDoigt { position:fixed; z-index:14; left:0; top:0; width:56px; height:56px; margin:-6px 0 0 -28px; pointer-events:none; font-size:44px; line-height:56px; text-align:center; filter:drop-shadow(0 3px 4px rgba(0,0,0,.45)); will-change:transform; }' +
    '#fsDoigt.haut { z-index:60; }' +
    '#fsDoigt > i { display:block; font-style:normal; animation:fsTape 1s ease-in-out infinite; }' +
    '#fsDoigt.glisse > i { animation:fsGlisse 1.5s ease-in-out infinite; }' +
    '#fsDoigt.seme > i { animation:fsSeme 1.7s ease-in-out infinite; }' +
    '@keyframes fsSeme { 0%{ transform:translate(var(--dx,0px),var(--dy,60px)); opacity:0; } 12%{ opacity:1; } 75%{ transform:translate(0,0); opacity:1; } 100%{ transform:translate(0,0); opacity:0; } }' +
    '@keyframes fsTape { 0%,100%{ transform:translateY(10px); } 50%{ transform:translateY(-4px) scale(1.08); } }' +
    '@keyframes fsGlisse { 0%{ transform:translate(-34px,8px); opacity:0; } 15%{ opacity:1; } 80%{ opacity:1; } 100%{ transform:translate(34px,8px); opacity:0; } }' +
    /* le panier surprise */
    '#fsPanier { position:fixed; z-index:55; left:max(14px, env(safe-area-inset-left)); bottom:var(--fs-bas, 124px); width:64px; height:64px; padding:0; border:0; border-radius:50%; background:conic-gradient(#f2b632 calc(var(--p,0) * 1%), #fffbe8 0); box-shadow:0 2px 8px rgba(0,0,0,.3); font:800 12px/1 "Baloo 2",system-ui,sans-serif; color:#5a3418; }' +
    '#fsPanier > span { position:absolute; inset:5px; border-radius:50%; background:#fffbe8; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1px; }' +
    '#fsPanier > span > b { font-size:22px; line-height:24px; }' +
    '#fsPanier.plein { animation:fsPlein 1.1s ease-in-out infinite; } #fsPanier.plein > span { background:#fff2a0; }' +
    '#fsPanier.gagne { animation:fsGagne .35s ease-out 1; }' +
    '@keyframes fsPlein { 0%,100%{ transform:scale(1) rotate(0); } 25%{ transform:scale(1.1) rotate(-6deg); } 75%{ transform:scale(1.1) rotate(6deg); } }' +
    '@keyframes fsGagne { 0%{ transform:scale(1); } 50%{ transform:scale(1.18); } 100%{ transform:scale(1); } }' +
    'body.zen #fsPanier, body.zen #fsDoigt { display:none !important; }' +
    '.fs-lot { display:flex; align-items:center; gap:10px; margin:8px 0; padding:10px 12px; border-radius:14px; background:#fff6d8; font-weight:700; } .fs-lot > b { font-size:26px; }' +
    /* petits écrans (iPhone en paysage) : Quiz et Gardien en petits ronds côte à côte, sous les puces */
    '@media (max-height:520px) { #kwfQuiz, #kwfGardien { width:46px; min-width:46px; height:46px; min-height:46px; padding:0 !important; overflow:hidden; white-space:nowrap; font-size:0 !important; bottom:var(--fs-bas, 110px) !important; }' +
    ' #kwfQuiz::before { content:"🧠"; font-size:22px; } #kwfGardien::before { content:"🌿"; font-size:22px; } #kwfGardien { right:14px !important; } #kwfQuiz { right:66px !important; }' +
    ' #fsPanier { width:52px; height:52px; } #fsPanier > span > b { font-size:17px; line-height:18px; } #coach { width:min(52vw, 470px) !important; } }' +
    '@media (min-height:521px) { body.fs-on #kwfGardien { bottom:var(--fs-bas, 124px); } body.fs-on #kwfQuiz { bottom:calc(var(--fs-bas, 124px) + 56px); } }' +
    'body.fs-panneau #fsPanier, body.fs-panneau #kwfQuiz, body.fs-panneau #kwfGardien, body.fs-panneau #fsDoigt { display:none !important; }';
  document.head.appendChild(css);
  document.body.classList.add('fs-on');

  /* ------------------------------------------------------------ 1. interface progressive */
  var palier = 0;
  var ANNONCES = { 2: 'Nouveau : le marché, le quiz et tes seaux d’eau sont là.', 3: 'Nouveau : la carte, la météo et ton domaine sont là.' };
  function majPalier() {
    var s = S(); if (!s) return;
    var p = s.niv >= 3 ? 3 : (s.niv >= 2 || (s.stats.livrees || 0) >= 1) ? 2 : 1;
    if (p === palier) return;
    var avant = palier; palier = p;
    document.body.classList.remove('fs-1', 'fs-2'); if (p < 3) document.body.classList.add('fs-' + p);
    if (avant && p > avant && ANNONCES[p]) setTimeout(function () { try { A().toast(ANNONCES[p], 3600); } catch (x) {} }, 1800);
  }

  /* ------------------------------------------------------------ 2. le but du moment et le doigt */
  function parcelles(test) { var s = S(), a = A(), n = a.nbParcelles(), o = []; for (var i = 0; i < n; i++) if (test(s.parcelles[i])) o.push(i); return o; }
  var pretes = function () { var a = A(); return parcelles(function (p) { return p && p.c && a.prog(p) >= 1; }); };
  var vides = function () { return parcelles(function (p) { return p && !p.c; }); };
  var monde = function (i) { var q = A().parcPos(i); return { monde: true, x: q.x, y: q.y }; };
  function graineDispo() { var a = A(), g = a.graine(); if (g && a.avoir(g) > 0) return g; var s = S(); for (var k = 0; k < a.ORDRE_CULTURES.length; k++) { var id = a.ORDRE_CULTURES[k]; if (a.CULTURES[id].niv <= s.niv && a.avoir(id) > 0) return id; } return null; }
  function nomNouveaute(niv) { var a = A(), l = a.nouveautes(niv) || []; for (var k = 0; k < l.length; k++) if (l[k].type === 'item' && a.ITEMS[l[k].id]) return a.ITEMS[l[k].id].nom.toLowerCase(); return l.length ? 'une nouveauté' : ''; }

  /* Le but : { txt, cible } ; cible = point du monde, ou élément de l'interface, avec le geste à montrer. */
  function but() {
    if (!enJeu()) return null;
    dansBut = true; var g; try { g = A().guide(); } finally { dansBut = false; }
    var s = S(), a = A(), P = pretes(), V = vides(), cmd = document.querySelector('#liste .cmd.pret');
    var cCmd = cmd ? { el: cmd } : { el: $('uxCommandes') && visible($('uxCommandes')) ? $('uxCommandes') : document.querySelector('#liste .cmd') };
    if (g && g.n < g.total) {
      /* étapes du début : même texte que le guide, avec la cible */
      if (g.n === 1) return { txt: g.txt, cible: P.length ? Object.assign(monde(P[0]), { glisse: true }) : null };
      if (g.n === 2) return { txt: g.txt, cible: V.length ? Object.assign(monde(V[0]), { seme: true }) : null };
      if (g.n === 3) return { txt: g.txt, cible: cmd ? cCmd : P.length ? Object.assign(monde(P[0]), { glisse: true }) : cCmd };
      if (g.n === 4) { var b = a.bat('poulailler'); return { txt: g.txt, cible: b ? { monde: true, x: b.x, y: b.y - 30 } : null }; }
    }
    if (panierPlein()) return { txt: 'Ton panier surprise est plein : touche-le pour l’ouvrir !', cible: { el: $('fsPanier') } };
    if (cmd) return { txt: 'Une commande est prête : touche-la pour la livrer.', cible: { el: cmd } };
    if (P.length) return { txt: P.length > 1 ? P.length + ' récoltes sont prêtes : glisse ton doigt dessus.' : 'Une récolte est prête : glisse ton doigt dessus.', cible: Object.assign(monde(P[0]), { glisse: true }) };
    if (V.length && graineDispo()) return { txt: V.length > 1 ? V.length + ' parcelles sont vides : glisse une graine dessus.' : 'Une parcelle est vide : glisse une graine dessus.', cible: Object.assign(monde(V[0]), { seme: true }) };
    var reste = panierSeuil() - panierN();
    if (g && g.n < g.total) return { txt: g.txt, cible: null };
    var d = s.defi;
    if (d && !d.fait) { var v = Math.max(0, (s.stats[d.stat] || 0) - d.base); if (v < d.n) return { txt: 'Défi du jour : ' + d.txt.toLowerCase() + ' (' + v + '/' + d.n + ').', cible: null }; }
    var manque = Math.max(1, Math.ceil(a.xpNiveau() - s.xp)), nv = nomNouveaute(s.niv + 1);
    if (nv) return { txt: 'Encore ' + manque + ' ★ pour le niveau ' + (s.niv + 1) + ' : ' + nv + ' t’attend.', cible: null };
    return { txt: 'Tes cultures poussent. Encore ' + reste + ' action' + (reste > 1 ? 's' : '') + ' pour le panier surprise.', cible: null };
  }
  var dansBut = false;
  function butTxt() { if (dansBut) return ''; try { var b = but(); return b ? b.txt : ''; } catch (x) { return ''; } }

  var doigt = document.createElement('div'); doigt.id = 'fsDoigt'; doigt.setAttribute('aria-hidden', 'true'); doigt.innerHTML = '<i>👆</i>'; doigt.style.display = 'none'; document.body.appendChild(doigt);
  var dernierGeste = performance.now(), dernierTxt = '';
  ['pointerdown', 'keydown', 'wheel'].forEach(function (e) { addEventListener(e, function () { dernierGeste = performance.now(); }, { passive: true, capture: true }); });
  function posCible(c) {
    if (!c) return null;
    if (c.monde) { var e = A().ecran(c.x, c.y); return { x: e.x, y: e.y, haut: false }; }
    if (c.el && visible(c.el)) { var r = c.el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.55, haut: true }; }
    return null;
  }
  function majDoigt() {
    var montre = false;
    if (enJeu() && !A().glisse() && $('panneau').classList.contains('cache') && !document.body.classList.contains('zen')) {
      var b = but(), s = S(), debut = s.niv < 3;
      /* au début le doigt aide tout de suite ; ensuite seulement après un moment sans geste (le joueur cherche) */
      var attente = debut ? 1800 : 9000;
      if (b && b.cible && performance.now() - dernierGeste > attente) {
        var p = posCible(b.cible);
        if (p && p.x > 20 && p.x < innerWidth - 20 && p.y > 60 && p.y < innerHeight - 40) {
          doigt.style.transform = 'translate(' + Math.round(p.x) + 'px,' + Math.round(p.y) + 'px)';
          doigt.classList.toggle('glisse', !!b.cible.glisse);
          var gr = b.cible.seme ? document.querySelector('#graines .graine.actif') || document.querySelector('#graines .graine:not(.verrou)') : null, sem = !!(gr && visible(gr));
          if (sem) { var rg = gr.getBoundingClientRect(); doigt.style.setProperty('--dx', Math.round(rg.left + rg.width / 2 - p.x) + 'px'); doigt.style.setProperty('--dy', Math.round(rg.top + rg.height / 2 - p.y) + 'px'); }
          doigt.classList.toggle('seme', sem); if (sem) p.haut = true; doigt.classList.toggle('haut', !!p.haut); montre = true;
        }
      }
    }
    doigt.style.display = montre ? '' : 'none';
  }
  function allerAuBut() {
    var b = but(); if (!b || !b.cible) return false;
    if (b.cible.monde) { var a = A(); a.allerA(b.cible.x, b.cible.y, Math.max(a.zoom(), a.zoomFerme() * 1.25)); dernierGeste = 0; return true; }
    if (b.cible.el) { dernierGeste = 0; try { b.cible.el.scrollIntoView({ block: 'nearest' }); } catch (x) {} return true; }
    return false;
  }
  function majBut() {
    if (!enJeu()) return;
    var c = $('coach'); if (!c || c.classList.contains('cache')) return;
    try { A().majTuto(); } catch (x) {}
    var t = c && c.querySelector('span') ? c.querySelector('span').textContent : '';
    if (t && t !== dernierTxt) {
      /* au début, la caméra va d'elle-même vers le nouveau but s'il est hors de l'écran */
      try { var b = but(), s = S(); if (s.niv < 3 && b && b.cible && b.cible.monde && !A().glisse()) { var e = A().ecran(b.cible.x, b.cible.y); if (e.x < 60 || e.x > innerWidth - 60 || e.y < 90 || e.y > innerHeight - 190) A().allerA(b.cible.x, b.cible.y, A().zoom()); } } catch (x) {}
      if (dernierTxt) { c.classList.remove('fs-neuf'); void c.offsetWidth; c.classList.add('fs-neuf'); } dernierTxt = t; }
  }

  /* ------------------------------------------------------------ 3. le panier surprise */
  var panier = null;
  function etatPanier() { var s = S(); if (!s) return null; if (!s.panier) s.panier = { base: (s.stats.recoltes || 0) + (s.stats.livrees || 0) * 3, ouverts: 0 }; return s.panier; }
  var actions = function () { var s = S(); return (s.stats.recoltes || 0) + (s.stats.livrees || 0) * 3; };   // une livraison compte pour trois
  function panierSeuil() { var p = etatPanier(); return p ? Math.min(24, 10 + p.ouverts * 2) : 10; }
  function panierN() { var p = etatPanier(); return p ? Math.max(0, Math.min(panierSeuil(), actions() - p.base)) : 0; }
  function panierPlein() { return !!etatPanier() && panierN() >= panierSeuil(); }
  var dernierN = -1;
  function majPanier() {
    if (!panier) return; var ok = enJeu(); panier.style.display = ok ? '' : 'none'; if (!ok) return;
    var n = panierN(), t = panierSeuil(), plein = n >= t;
    panier.style.setProperty('--p', Math.round(100 * n / t)); panier.classList.toggle('plein', plein);
    panier.querySelector('em').textContent = plein ? 'Ouvre !' : n + '/' + t;
    panier.setAttribute('aria-label', plein ? 'Panier surprise plein : ouvre-le' : 'Panier surprise : ' + n + ' sur ' + t);
    if (dernierN >= 0 && n > dernierN) { panier.classList.remove('gagne'); void panier.offsetWidth; panier.classList.add('gagne'); if (plein) { try { A().jouerSon('etoile', 0.6); A().FX('etoiles', { x: 46, y: innerHeight - 140, intensite: 0.8 }); } catch (x) {} } }
    dernierN = n;
  }
  function ouvrirPanier() {
    var a = A(), s = S(), p = etatPanier(); if (!a || !s || !p) return;
    var n = panierN(), t = panierSeuil();
    if (n < t) {
      a.panneau('<h2>🧺 Panier surprise</h2><p>Chaque récolte le remplit d’un cran, chaque commande livrée de trois crans.</p><p class="sous">Encore ' + (t - n) + ' cran' + (t - n > 1 ? 's' : '') + '. Dedans : des pièces, des graines et de l’expérience. Parfois, le panier est doré et tout est doublé. Rien ne se perd si tu t’arrêtes : il t’attend.</p>');
      return;
    }
    var dore = Math.random() < 0.15, k = dore ? 2 : 1, lots = [];
    var pieces = k * (12 + s.niv * 4 + Math.floor(Math.random() * 10)); lots.push(['🪙', pieces + ' pièces']);
    var xp = k * (3 + Math.floor(s.niv / 2)); lots.push(['★', xp + ' d’expérience']);
    var dispo = a.ORDRE_CULTURES.filter(function (id) { return a.CULTURES[id].niv <= s.niv; });
    var gr = dispo[Math.floor(Math.random() * dispo.length)], ng = k * (3 + Math.floor(Math.random() * 3));
    if (gr) lots.push(['🌱', ng + ' × ' + a.ITEMS[gr].nom.toLowerCase()]);
    p.base = actions(); p.ouverts++; dernierN = -1;
    a.gagnerPieces(pieces); a.gagnerXP(xp); if (gr) a.ajouter(gr, ng);
    try { a.sauver(); } catch (x) {}
    try { a.jouerSon('tresor', 0.8) || a.jouerSon('parfait', 0.8); a.FX('confettis', { x: innerWidth / 2, y: innerHeight * 0.3, intensite: dore ? 1 : 0.7 }); a.FX('poussiereOr', { x: innerWidth / 2, y: innerHeight * 0.4, intensite: 0.8 }); } catch (x) {}
    a.panneau('<h2>' + (dore ? '✨ Panier doré !' : '🧺 Panier surprise') + '</h2><p class="sous">' + (dore ? 'Quelle chance : tout est doublé.' : 'Voilà ce que ton travail t’a rapporté.') + '</p>' +
      lots.map(function (l) { return '<div class="fs-lot"><b>' + l[0] + '</b><span>' + l[1] + '</span></div>'; }).join('') +
      '<p class="sous">Prochain panier : ' + panierSeuil() + ' crans. Panier n° ' + p.ouverts + '.</p>');
    majPanier(); majBut();
  }
  function creerPanier() {
    panier = document.createElement('button'); panier.id = 'fsPanier'; panier.type = 'button'; panier.innerHTML = '<span><b>🧺</b><em style="font-style:normal"></em></span>'; panier.style.display = 'none';
    panier.onclick = ouvrirPanier; document.body.appendChild(panier);
  }

  /* ------------------------------------------------------------ 4. veille des calques d'effets */
  var calques = [], sonde = null, sctx = null, veilleOn = Q.get('veille') !== '0', masques = 0;
  function reveil() { dernierEffet = performance.now(); for (var i = 0; i < calques.length; i++) { var c = calques[i]; if (c.dort) { c.dort = false; c.el.style.display = ''; } c.sonde = false; } }
  function vide(el) {
    try {
      if (!sonde) { sonde = document.createElement('canvas'); sonde.width = sonde.height = 24; sctx = sonde.getContext('2d', { willReadFrequently: true }); }
      sctx.clearRect(0, 0, 24, 24); sctx.drawImage(el, 0, 0, 24, 24);
      var d = sctx.getImageData(0, 0, 24, 24).data; for (var i = 3; i < d.length; i += 4) if (d[i] > 2) return false; return true;
    } catch (x) { return false; }
  }
  var dernierEffet = performance.now();
  function veille() {
    if (!veilleOn || performance.now() - dernierEffet < 5000) return;   // on ne sonde qu'après 5 s sans effet, une fois par calque
    var sc = $('scene'); if (!sc) return;
    var els = sc.querySelectorAll('canvas:not(#toile)');
    for (var i = 0; i < els.length; i++) { var el = els[i], connu = false; for (var k = 0; k < calques.length; k++) if (calques[k].el === el) connu = true; if (!connu) calques.push({ el: el, vides: 0, dort: false, sonde: false }); }
    for (var j = 0; j < calques.length; j++) { var c = calques[j]; if (c.dort || c.sonde) continue; c.sonde = true; if (vide(c.el)) { c.dort = true; c.el.style.display = 'none'; masques++; } }
  }
  /* tout appel d'effet réveille les calques avant de dessiner */
  function brancherReveil() {
    var a = A(); if (!a || a.__fsReveil) return; a.__fsReveil = true;
    ['FX', 'EV'].forEach(function (k) { var f = a[k]; if (typeof f === 'function') a[k] = function () { reveil(); return f.apply(this, arguments); }; });
    var fx = a.fx && a.fx(); if (!fx) return;
    Object.keys(fx).forEach(function (k) { var f = fx[k]; if (typeof f !== 'function' || /^(regler|pause|reprendre|etat|sonBiblio|prechargerSons|son|jouer|conseiller)$/.test(k)) return; try { fx[k] = function () { reveil(); return f.apply(this, arguments); }; } catch (x) {} });
  }
  addEventListener('pointerdown', reveil, { passive: true, capture: true });   // un toucher peut lancer un effet du moteur

  /* ------------------------------------------------------------ démarrage et boucle douce */
  var pret = false, cadre = false;
  function tic() {
    if (!A()) return;
    if (!pret) { pret = true; creerPanier(); brancherReveil(); var sp = $('coach') && $('coach').querySelector('span'); if (sp) sp.addEventListener('click', function () { allerAuBut(); }); }
    if (!enJeu()) { doigt.style.display = 'none'; majPanier(); cadre = false; return; }
    majPalier(); majPanier(); majBut();
    document.body.classList.toggle('fs-panneau', !$('panneau').classList.contains('cache'));
    var ba = $('barre'); if (ba && visible(ba)) document.documentElement.style.setProperty('--fs-bas', Math.round(innerHeight - ba.getBoundingClientRect().top + 12) + 'px');
    if (!cadre) { cadre = true; var s = S(); if ((s.stats.recoltes || 0) === 0) { var a = A(), q = a.parcPos(1);
      /* nouvelle partie : le premier maïs est mûr tout de suite, pour réussir dès la première seconde */
      try { var t = a.now(); for (var i = 0; i < a.nbParcelles(); i++) { var pc = s.parcelles[i]; if (pc && pc.c && a.prog(pc) < 1) pc.t0 = t - a.CULTURES[pc.c].temps * 1000 - 500; } } catch (x) {} setTimeout(function () { try { a.allerA(q.x + 45, q.y, a.zoomFerme() * 1.45); } catch (x) {} }, 600); } }
  }
  setInterval(tic, 500); setInterval(function () { if (pret) majDoigt(); }, 120); setInterval(veille, 900);

  window.FermeSimple = { but: but, butTxt: butTxt, allerAuBut: allerAuBut, ouvrirPanier: ouvrirPanier, panier: function () { return { n: panierN(), seuil: panierSeuil(), ouverts: etatPanier() ? etatPanier().ouverts : 0 }; }, palier: function () { return palier; }, calques: function () { return { suivis: calques.length, endormis: calques.filter(function (c) { return c.dort; }).length, masques: masques }; } };
})();
