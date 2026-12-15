/* Fèrm Péi : jeu plus simple, plus clair, plus prenant (15 déc. 2026).
   Les cinq recettes viennent du Cœur KwFX (KwFX_SIMPLE, kwelafe-fx-simple.js) : paliers d'interface, un seul but, doigt qui montre,
   panier surprise sans minuteur, veille des calques d'effets vides. Ce fichier ne garde que ce qui est propre à Fèrm Péi :
   quels boutons cacher, quels buts proposer, où pointer le doigt, ce que contient le panier et comment il se dessine.
   Rien n'est changé dans le moteur. « ?simple=0 » coupe tout ce module, « ?veille=0 » coupe seulement la veille des calques. */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  if (Q.get('simple') === '0') return;
  var K = null;   /* KwFX_SIMPLE, dès que le Cœur l'a chargé */
  var A = function () { return window.FermeAPI; };
  var S = function () { var a = A(); return a && a.etat && a.etat(); };
  var enJeu = function () { var a = A(); return !!(a && a.phase && a.phase() === 'jeu' && S()); };
  var $ = function (id) { return document.getElementById(id); };
  var visible = function (el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };

  /* ------------------------------------------------------------ styles */
  var css = document.createElement('style');
  css.textContent =
    /* la barre des graines : seulement les deux prochaines cultures verrouillées */
    'body.fs-on #graines .graine.verrou ~ .graine.verrou ~ .graine.verrou { display:none !important; }' +
    /* le bandeau du but se touche */
    'body.fs-on #coach > span { cursor:pointer; }' +
    'body.fs-on #coach.fs-neuf { animation:fsNeuf .7s ease-out 1; }' +
    '@keyframes fsNeuf { 0%{ transform:translateX(-50%) scale(1); } 40%{ transform:translateX(-50%) scale(1.06); box-shadow:0 0 0 6px rgba(242,182,50,.55); } 100%{ transform:translateX(-50%) scale(1); } }' +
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

  /* ------------------------------------------------------------ 1. interface progressive (KwFX_SIMPLE.paliers) */
  var paliers = null, annonceLibre = 0;
  function creerPaliers() {
    return K.paliers({ prefixe: 'fs',
      paliers: [
        { cacher: ['#puceProchaine', '#puceDefi', '#btnMarche', '#kwfQuiz', '#kwfGardien', '#puceEau'], annonce: 'Nouveau : le marché, le quiz et tes seaux d’eau sont là.' },
        { cacher: ['#outils #mini', '#boutonsVue', '#puceMeteo', '#btnDomaine', '#ouvriers-pastille', '#sauveOk'], annonce: 'Nouveau : la carte, la météo et ton domaine sont là.' },
        {}],
      palier: function () { var s = S(); return !s ? 1 : s.niv >= 3 ? 3 : (s.niv >= 2 || (s.stats.livrees || 0) >= 1) ? 2 : 1; },
      /* deux paliers franchis d'un coup : les annonces se suivent au lieu de se recouvrir */
      annoncer: function (txt) { var t = performance.now(), quand = Math.max(t + 1800, annonceLibre); annonceLibre = quand + 3800; setTimeout(function () { try { A().toast(txt, 3600); } catch (x) {} }, quand - t); } });
  }

  /* ------------------------------------------------------------ 2. le but du moment et le doigt */
  function parcelles(test) { var s = S(), a = A(), n = a.nbParcelles(), o = []; for (var i = 0; i < n; i++) if (test(s.parcelles[i])) o.push(i); return o; }
  var pretes = function () { var a = A(); return parcelles(function (p) { return p && p.c && a.prog(p) >= 1; }); };
  var vides = function () { return parcelles(function (p) { return p && !p.c; }); };
  var monde = function (i) { var q = A().parcPos(i); return { monde: true, x: q.x, y: q.y }; };
  function graineDispo() { var a = A(), g = a.graine(); if (g && a.avoir(g) > 0) return g; var s = S(); for (var k = 0; k < a.ORDRE_CULTURES.length; k++) { var id = a.ORDRE_CULTURES[k]; if (a.CULTURES[id].niv <= s.niv && a.avoir(id) > 0) return id; } return null; }
  function nomNouveaute(niv) { var a = A(), l = a.nouveautes(niv) || []; for (var k = 0; k < l.length; k++) if (l[k].type === 'item' && a.ITEMS[l[k].id]) return a.ITEMS[l[k].id].nom.toLowerCase(); return l.length ? 'une nouveauté' : ''; }

  /* Le but (KwFX_SIMPLE.but) : des candidats classés par priorité, le premier possible gagne.
     Chacun renvoie { txt, cible } ; cible = point du monde ou élément de l'interface, avec le geste à montrer. */
  var dansBut = false, C = null, leBut = null;
  function contexte() {
    if (!enJeu()) { C = null; return null; }
    dansBut = true; var g; try { g = A().guide(); } finally { dansBut = false; }
    var cmd = document.querySelector('#liste .cmd.pret');
    C = { g: g, s: S(), a: A(), P: pretes(), V: vides(), cmd: cmd, debut: !!(g && g.n < g.total),
      cCmd: cmd ? { el: cmd } : { el: $('uxCommandes') && visible($('uxCommandes')) ? $('uxCommandes') : document.querySelector('#liste .cmd') } };
    return null;   /* ce premier « candidat » ne propose rien : il prépare ce que les suivants lisent */
  }
  var recolte = function (i) { return Object.assign(monde(i), { geste: 'glisse' }); }, semis = function (i) { return Object.assign(monde(i), { geste: 'trajet' }); };
  var CANDIDATS = [contexte,
    function () {   /* étapes du début : même texte que le guide, avec la cible */
      if (!C || !C.debut) return null; var g = C.g, P = C.P, V = C.V;
      if (g.n === 1) return { txt: g.txt, cible: P.length ? recolte(P[0]) : null };
      if (g.n === 2) return { txt: g.txt, cible: V.length ? semis(V[0]) : null };
      if (g.n === 3) return { txt: g.txt, cible: C.cmd ? C.cCmd : P.length ? recolte(P[0]) : C.cCmd };
      if (g.n === 4) { var b = C.a.bat('poulailler'); return { txt: g.txt, cible: b ? { monde: true, x: b.x, y: b.y - 30 } : null }; }
      return null;
    },
    function () { return C && panierPlein() ? { txt: 'Ton panier surprise est plein : touche-le pour l’ouvrir !', cible: { el: $('fsPanier') } } : null; },
    function () { return C && C.cmd ? { txt: 'Une commande est prête : touche-la pour la livrer.', cible: { el: C.cmd } } : null; },
    function () { var P = C && C.P; return P && P.length ? { txt: P.length > 1 ? P.length + ' récoltes sont prêtes : glisse ton doigt dessus.' : 'Une récolte est prête : glisse ton doigt dessus.', cible: recolte(P[0]) } : null; },
    function () { var V = C && C.V; return V && V.length && graineDispo() ? { txt: V.length > 1 ? V.length + ' parcelles sont vides : glisse une graine dessus.' : 'Une parcelle est vide : glisse une graine dessus.', cible: semis(V[0]) } : null; },
    function () { return C && C.debut ? { txt: C.g.txt, cible: null } : null; },
    function () { if (!C) return null; var s = C.s, d = s.defi; if (!d || d.fait) return null; var v = Math.max(0, (s.stats[d.stat] || 0) - d.base); return v < d.n ? { txt: 'Défi du jour : ' + d.txt.toLowerCase() + ' (' + v + '/' + d.n + ').', cible: null } : null; },
    function () { if (!C) return null; var s = C.s, manque = Math.max(1, Math.ceil(C.a.xpNiveau() - s.xp)), nv = nomNouveaute(s.niv + 1); return nv ? { txt: 'Encore ' + manque + ' ★ pour le niveau ' + (s.niv + 1) + ' : ' + nv + ' t’attend.', cible: null } : null; },
    function () { if (!C) return null; var reste = panierSeuil() - panierN(); return { txt: 'Tes cultures poussent. Encore ' + reste + ' action' + (reste > 1 ? 's' : '') + ' pour le panier surprise.', cible: null }; }];
  function but() { return leBut ? leBut.lire() : null; }
  function butTxt() { if (dansBut || !leBut) return ''; try { return leBut.texte(); } catch (x) { return ''; } }
  function creerBut() {
    return K.but({ candidats: CANDIDATS, quandChange: function (b, ancien) {
      if (!b) return;
      /* au début, la caméra va d'elle-même vers le nouveau but s'il est hors de l'écran */
      try { var s = S(); if (s.niv < 3 && b.cible && b.cible.monde && !A().glisse()) { var e = A().ecran(b.cible.x, b.cible.y); if (e.x < 60 || e.x > innerWidth - 60 || e.y < 90 || e.y > innerHeight - 190) A().allerA(b.cible.x, b.cible.y, A().zoom()); } } catch (x) {}
      var c = $('coach'); if (ancien && c) { c.classList.remove('fs-neuf'); void c.offsetWidth; c.classList.add('fs-neuf'); }
    } });
  }

  /* Le doigt (KwFX_SIMPLE.doigt) : il joue le geste du but. Récolte = glissé, semis = trajet de la graine vers la parcelle. */
  var doigt = null;
  function creerDoigt() {
    var d = K.doigt({
      actif: function () { return enJeu() && !A().glisse() && $('panneau').classList.contains('cache') && !document.body.classList.contains('zen'); },
      /* au début le doigt aide tout de suite ; ensuite seulement après un moment sans geste (le joueur cherche) */
      attente: function () { var s = S(); return s && s.niv < 3 ? 1800 : 9000; },
      cible: function () {
        var b = but(), c = b && b.cible; if (!c) return null;
        if (c.el) return { el: c.el };
        var e = A().ecran(c.x, c.y), o = { x: e.x, y: e.y, geste: c.geste === 'glisse' ? 'glisse' : 'tape' };
        if (c.geste === 'trajet') { var gr = document.querySelector('#graines .graine.actif') || document.querySelector('#graines .graine:not(.verrou)'); if (gr) { o.geste = 'trajet'; o.depuis = { el: gr }; } }
        return o;
      } });
    if (d.el) d.el.id = 'fsDoigt';
    return d;
  }
  function majDoigt() { if (doigt) doigt.maj(); }
  function allerAuBut() {
    var b = but(); if (!b || !b.cible) return false;
    if (b.cible.monde) { var a = A(); a.allerA(b.cible.x, b.cible.y, Math.max(a.zoom(), a.zoomFerme() * 1.25)); doigt.montrer(); return true; }
    if (b.cible.el) { doigt.montrer(); try { b.cible.el.scrollIntoView({ block: 'nearest' }); } catch (x) {} return true; }
    return false;
  }
  function majBut() {
    if (!enJeu() || !leBut) return;
    var c = $('coach'); if (!c || c.classList.contains('cache')) return;
    try { A().majTuto(); } catch (x) {}
    leBut.maj();
  }

  /* ------------------------------------------------------------ 3. le panier surprise */
  var panier = null, leP = null;
  var actions = function () { var s = S(); return s ? (s.stats.recoltes || 0) + (s.stats.livrees || 0) * 3 : 0; };   // une livraison compte pour trois
  function creerLogiquePanier() {
    return K.panier({ actions: actions, seuil: { depart: 10, pas: 2, max: 24 }, chanceDore: 0.15,
      lire: function () { var s = S(); return s ? s.panier : null; }, ecrire: function (e) { var s = S(); if (s) s.panier = e; },
      lots: function (dore) {
        var a = A(), s = S(), k = dore ? 2 : 1, lots = [];
        var pieces = k * (12 + s.niv * 4 + Math.floor(Math.random() * 10)); lots.push({ icone: '🪙', texte: pieces + ' pièces', donner: function () { a.gagnerPieces(pieces); } });
        var xp = k * (3 + Math.floor(s.niv / 2)); lots.push({ icone: '★', texte: xp + ' d’expérience', donner: function () { a.gagnerXP(xp); } });
        var dispo = a.ORDRE_CULTURES.filter(function (id) { return a.CULTURES[id].niv <= s.niv; });
        var gr = dispo[Math.floor(Math.random() * dispo.length)], ng = k * (3 + Math.floor(Math.random() * 3));
        if (gr) lots.push({ icone: '🌱', texte: ng + ' × ' + a.ITEMS[gr].nom.toLowerCase(), donner: function () { a.ajouter(gr, ng); } });
        return lots;
      } });
  }
  var panierOk = function () { return !!(leP && S()); };
  function panierSeuil() { return panierOk() ? leP.seuil() : 10; }
  function panierN() { return panierOk() ? leP.n() : 0; }
  function panierPlein() { return panierOk() && leP.plein(); }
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
    var a = A(); if (!a || !panierOk()) return;
    if (!leP.plein()) {
      var r = leP.expliquer().reste;
      a.panneau('<h2>🧺 Panier surprise</h2><p>Chaque récolte le remplit d’un cran, chaque commande livrée de trois crans.</p><p class="sous">Encore ' + r + ' cran' + (r > 1 ? 's' : '') + '. Dedans : des pièces, des graines et de l’expérience. Parfois, le panier est doré et tout est doublé. Rien ne se perd si tu t’arrêtes : il t’attend.</p>');
      return;
    }
    var o = leP.ouvrir(); if (!o) return; dernierN = -1;
    try { a.sauver(); } catch (x) {}
    try { a.jouerSon('tresor', 0.8) || a.jouerSon('parfait', 0.8); a.FX('confettis', { x: innerWidth / 2, y: innerHeight * 0.3, intensite: o.dore ? 1 : 0.7 }); a.FX('poussiereOr', { x: innerWidth / 2, y: innerHeight * 0.4, intensite: 0.8 }); } catch (x) {}
    a.panneau('<h2>' + (o.dore ? '✨ Panier doré !' : '🧺 Panier surprise') + '</h2><p class="sous">' + (o.dore ? 'Quelle chance : tout est doublé.' : 'Voilà ce que ton travail t’a rapporté.') + '</p>' +
      o.lots.map(function (l) { return '<div class="fs-lot"><b>' + l.icone + '</b><span>' + l.texte + '</span></div>'; }).join('') +
      '<p class="sous">Prochain panier : ' + o.prochain + ' crans. Panier n° ' + o.numero + '.</p>');
    majPanier(); majBut();
  }
  function creerPanier() {
    panier = document.createElement('button'); panier.id = 'fsPanier'; panier.type = 'button'; panier.innerHTML = '<span><b>🧺</b><em style="font-style:normal"></em></span>'; panier.style.display = 'none';
    panier.onclick = ouvrirPanier; document.body.appendChild(panier);
  }

  /* ------------------------------------------------------------ 4. veille des calques d'effets (KwFX_SIMPLE.veilleCalques) */
  var veilleOn = Q.get('veille') !== '0', veille = null;
  /* tout appel d'effet réveille les calques avant de dessiner (un toucher aussi : le Cœur s'en charge) */
  function brancherReveil() {
    var a = A(); if (!veille || !a || a.__fsReveil) return; a.__fsReveil = true;
    ['FX', 'EV'].forEach(function (k) { var f = a[k]; if (typeof f === 'function') a[k] = function () { veille.reveil(); return f.apply(this, arguments); }; });
    veille.envelopper(a.fx && a.fx(), /^(regler|pause|reprendre|etat|sonBiblio|prechargerSons|son|jouer|conseiller)$/);
  }

  /* ------------------------------------------------------------ démarrage et boucle douce */
  var pret = false, cadre = false, debut = performance.now(), secours = false;
  function attendreCoeur() {
    K = window.KwFX_SIMPLE || null; if (K) return true;
    /* le Cœur charge son socle peu à peu ; s'il tarde vraiment (fichier absent du socle servi), on charge le module nous-mêmes */
    if (!secours && performance.now() - debut > 4000) { secours = true; var c = document.querySelector('script[src*="kwelafe-fx-coeur.js"]'), sc = document.createElement('script'); sc.src = (c ? c.src.replace(/[^/]*(\?.*)?$/, '') : '') + 'kwelafe-fx-simple.js'; document.head.appendChild(sc); }
    return false;
  }
  function demarrer() {
    pret = true; window.FERME_SIMPLE = true;
    document.head.appendChild(css); document.body.classList.add('fs-on');
    paliers = creerPaliers(); leBut = creerBut(); leP = creerLogiquePanier(); doigt = creerDoigt(); creerPanier();
    if (veilleOn) { veille = K.veilleCalques({ conteneur: '#scene', ignorer: '#toile', calme: 5000 }); brancherReveil(); }
    var sp = $('coach') && $('coach').querySelector('span'); if (sp) sp.addEventListener('click', function () { allerAuBut(); });
  }
  function tic() {
    if (!A()) return;
    if (!pret) { if (!attendreCoeur()) return; demarrer(); }
    if (!enJeu()) { majDoigt(); majPanier(); cadre = false; return; }
    paliers.maj(); majPanier(); majBut();
    document.body.classList.toggle('fs-panneau', !$('panneau').classList.contains('cache'));
    var ba = $('barre'); if (ba && visible(ba)) document.documentElement.style.setProperty('--fs-bas', Math.round(innerHeight - ba.getBoundingClientRect().top + 12) + 'px');
    if (!cadre) { cadre = true; var s = S(); if ((s.stats.recoltes || 0) === 0) { var a = A(), q = a.parcPos(1);
      /* nouvelle partie : le premier maïs est mûr tout de suite, pour réussir dès la première seconde */
      try { var t = a.now(); for (var i = 0; i < a.nbParcelles(); i++) { var pc = s.parcelles[i]; if (pc && pc.c && a.prog(pc) < 1) pc.t0 = t - a.CULTURES[pc.c].temps * 1000 - 500; } } catch (x) {} setTimeout(function () { try { a.allerA(q.x + 45, q.y, a.zoomFerme() * 1.45); } catch (x) {} }, 600); } }
  }
  setInterval(tic, 500); setInterval(function () { if (pret) majDoigt(); }, 120);

  window.FermeSimple = { but: but, butTxt: butTxt, allerAuBut: allerAuBut, ouvrirPanier: ouvrirPanier,
    panier: function () { return panierOk() ? leP.etat() : { n: 0, seuil: 10, ouverts: 0 }; },
    palier: function () { return paliers ? paliers.palier() : 0; },
    calques: function () { return veille ? veille.etat() : { suivis: 0, endormis: 0, masques: 0 }; },
    coeur: function () { return K ? K.version : null; } };
})();
