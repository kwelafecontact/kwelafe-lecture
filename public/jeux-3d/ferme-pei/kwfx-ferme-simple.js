/* Fèrm Péi : jeu plus simple, plus clair, plus prenant (15 déc. 2026).
   Depuis le Cœur v1.5, les recettes viennent de KwFX_SIMPLE (kwelafe-fx-simple.js) : ce fichier ne garde que ce qui est
   propre à Fèrm Péi (quels boutons, quels buts, quels lots, où est le maïs).
   1. KwFX_SIMPLE.paliers : au niveau 1, seuls les boutons utiles sont visibles.
   2. KwFX_SIMPLE.but et KwFX_SIMPLE.doigt : UN but précis, un doigt qui montre où agir. Toucher le bandeau y emmène.
   3. KwFX_SIMPLE.panier : chaque récolte ou livraison remplit le panier surprise, jauge toujours visible, aucun minuteur.
   4. KwFX_SIMPLE.veilleCalques : les calques KwFX vides sont masqués, ce qui allège chaque image.
   Rien n'est changé dans le moteur. « ?simple=0 » coupe tout ce module, « ?veille=0 » seulement la veille. */
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  if (Q.get('simple') === '0') return;
  window.FERME_SIMPLE = true;
  var ICI = (document.currentScript && document.currentScript.src || '').replace(/[^\/]*$/, '');
  var A = function () { return window.FermeAPI; };
  var S = function () { var a = A(); return a && a.etat && a.etat(); };
  var K = function () { return window.KwFX_SIMPLE; };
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
  document.head.appendChild(css);
  document.body.classList.add('fs-on');


  /* ------------------------------------------------------------ 1. interface par paliers (KwFX_SIMPLE.paliers) */
  var PAL = null;
  function creerPaliers() {
    PAL = K().paliers({
      prefixe: 'fs',
      paliers: [
        { cacher: ['#btnMarche', '#kwfQuiz', '#kwfGardien', '#puceEau', '#puceProchaine', '#puceDefi'], annonce: 'Nouveau : le marché, le quiz et tes seaux d’eau sont là.' },
        { cacher: ['#outils #mini', '#boutonsVue', '#puceMeteo', '#btnDomaine', '#ouvriers-pastille', '#sauveOk'], annonce: 'Nouveau : la carte, la météo et ton domaine sont là.' },
        {}
      ],
      palier: function () { var s = S(); return s.niv >= 3 ? 3 : (s.niv >= 2 || (s.stats.livrees || 0) >= 1) ? 2 : 1; },
      annoncer: function (t) { setTimeout(function () { try { A().toast(t, 3600); } catch (x) {} }, 1800); }
    });
  }

  /* ------------------------------------------------------------ 2. le but du moment (KwFX_SIMPLE.but) et le doigt (KwFX_SIMPLE.doigt) */
  function parcelles(test) { var s = S(), a = A(), n = a.nbParcelles(), o = []; for (var i = 0; i < n; i++) if (test(s.parcelles[i])) o.push(i); return o; }
  var pretes = function () { var a = A(); return parcelles(function (p) { return p && p.c && a.prog(p) >= 1; }); };
  var vides = function () { return parcelles(function (p) { return p && !p.c; }); };
  var monde = function (i, geste) { var q = A().parcPos(i); return { monde: true, x: q.x, y: q.y, geste: geste }; };
  function graineDispo() { var a = A(), g = a.graine(); if (g && a.avoir(g) > 0) return g; var s = S(); for (var k = 0; k < a.ORDRE_CULTURES.length; k++) { var id = a.ORDRE_CULTURES[k]; if (a.CULTURES[id].niv <= s.niv && a.avoir(id) > 0) return id; } return null; }
  function nomNouveaute(niv) { var a = A(), l = a.nouveautes(niv) || []; for (var k = 0; k < l.length; k++) if (l[k].type === 'item' && a.ITEMS[l[k].id]) return a.ITEMS[l[k].id].nom.toLowerCase(); return l.length ? 'une nouveauté' : ''; }
  var dansBut = false;
  function guide() { dansBut = true; try { return A().guide(); } finally { dansBut = false; } }
  var cmdPrete = function () { return document.querySelector('#liste .cmd.pret'); };

  /* Les buts, du plus pressant au moins pressant. Chacun renvoie null ou { txt, cible } ; cible = point du monde ou élément, avec le geste. */
  var CANDIDATS = [
    function () {   /* les quatre premières étapes : même texte que le guide du jeu, avec la cible */
      var g = guide(); if (!g || g.n >= g.total || g.n > 4) return null;
      var a = A(), P = pretes(), V = vides(), cmd = cmdPrete();
      var cCmd = { el: cmd || ($('uxCommandes') && visible($('uxCommandes')) ? $('uxCommandes') : document.querySelector('#liste .cmd')) };
      if (g.n === 1) return { txt: g.txt, cible: P.length ? monde(P[0], 'glisse') : null };
      if (g.n === 2) return { txt: g.txt, cible: V.length ? monde(V[0], 'trajet') : null };
      if (g.n === 3) return { txt: g.txt, cible: cmd ? cCmd : P.length ? monde(P[0], 'glisse') : cCmd };
      var b = a.bat('poulailler'); return { txt: g.txt, cible: b ? { monde: true, x: b.x, y: b.y - 30 } : null };
    },
    function () { return PAN && PAN.plein() ? { txt: 'Ton panier surprise est plein : touche-le pour l’ouvrir !', cible: { el: $('fsPanier') } } : null; },
    function () { var cmd = cmdPrete(); return cmd ? { txt: 'Une commande est prête : touche-la pour la livrer.', cible: { el: cmd } } : null; },
    function () { var P = pretes(); return P.length ? { txt: P.length > 1 ? P.length + ' récoltes sont prêtes : glisse ton doigt dessus.' : 'Une récolte est prête : glisse ton doigt dessus.', cible: monde(P[0], 'glisse') } : null; },
    function () { var V = vides(); return V.length && graineDispo() ? { txt: V.length > 1 ? V.length + ' parcelles sont vides : glisse une graine dessus.' : 'Une parcelle est vide : glisse une graine dessus.', cible: monde(V[0], 'trajet') } : null; },
    function () { var g = guide(); return g && g.n < g.total ? { txt: g.txt, cible: null } : null; },
    function () { var s = S(), d = s.defi; if (!d || d.fait) return null; var v = Math.max(0, (s.stats[d.stat] || 0) - d.base); return v < d.n ? { txt: 'Défi du jour : ' + d.txt.toLowerCase() + ' (' + v + '/' + d.n + ').', cible: null } : null; },
    function () { var s = S(), nv = nomNouveaute(s.niv + 1); return nv ? { txt: 'Encore ' + Math.max(1, Math.ceil(A().xpNiveau() - s.xp)) + ' ★ pour le niveau ' + (s.niv + 1) + ' : ' + nv + ' t’attend.', cible: null } : null; },
    function () { var r = PAN ? PAN.seuil() - PAN.n() : 0; return { txt: 'Tes cultures poussent. Encore ' + r + ' action' + (r > 1 ? 's' : '') + ' pour le panier surprise.', cible: null }; }
  ];
  var BUT = null, DOIGT = null;
  function but() { return enJeu() && BUT ? BUT.lire() : null; }
  function butTxt() { if (dansBut) return ''; try { var b = but(); return b ? b.txt : ''; } catch (x) { return ''; } }
  function horsEcran(c) { var e = A().ecran(c.x, c.y); return e.x < 60 || e.x > innerWidth - 60 || e.y < 90 || e.y > innerHeight - 190; }
  function creerBut() {
    BUT = K().but({ candidats: CANDIDATS, quandChange: function (b, ancien) {
      /* au début, la caméra va d'elle-même vers le nouveau but s'il est hors de l'écran */
      try { var s = S(); if (s.niv < 3 && b && b.cible && b.cible.monde && !A().glisse() && horsEcran(b.cible)) A().allerA(b.cible.x, b.cible.y, A().zoom()); } catch (x) {}
      var c = $('coach'); if (ancien && c) { c.classList.remove('fs-neuf'); void c.offsetWidth; c.classList.add('fs-neuf'); }
    } });
    DOIGT = K().doigt({
      attente: function () { var s = S(); return s && s.niv < 3 ? 1800 : 9000; },   /* tout de suite pour un débutant, sinon seulement si le joueur cherche */
      actif: function () { return enJeu() && !A().glisse() && $('panneau').classList.contains('cache') && !document.body.classList.contains('zen'); },
      cible: function () {
        var b = but(), c = b && b.cible; if (!c) return null;
        if (c.el) return { el: c.el };
        var e = A().ecran(c.x, c.y), o = { x: e.x, y: e.y, geste: c.geste || 'tape' };
        if (c.geste === 'trajet') { var gr = document.querySelector('#graines .graine.actif') || document.querySelector('#graines .graine:not(.verrou)'); if (gr && visible(gr)) o.depuis = { el: gr }; else o.geste = 'glisse'; }
        return o;
      }
    });
    DOIGT.el.id = 'fsDoigt';
  }
  function allerAuBut() {
    var b = but(); if (!b || !b.cible) return false;
    if (b.cible.monde) { var a = A(); a.allerA(b.cible.x, b.cible.y, Math.max(a.zoom(), a.zoomFerme() * 1.25)); }
    else if (b.cible.el) { try { b.cible.el.scrollIntoView({ block: 'nearest' }); } catch (x) {} }
    if (DOIGT) DOIGT.montrer(); return true;
  }
  function majBut() {
    if (!enJeu() || !BUT) return;
    var c = $('coach'); if (!c || c.classList.contains('cache')) return;
    BUT.maj(); try { A().majTuto(); } catch (x) {}
  }

  /* ------------------------------------------------------------ 3. le panier surprise (KwFX_SIMPLE.panier pour la logique, ici le dessin et les lots) */
  var PAN = null, panier = null, dernierN = -1;
  function creerPanier() {
    PAN = K().panier({
      actions: function () { var s = S(); return (s.stats.recoltes || 0) + (s.stats.livrees || 0) * 3; },   /* une livraison compte pour trois */
      lire: function () { return S().panier; }, ecrire: function (e) { S().panier = e; },
      seuil: { depart: 10, pas: 2, max: 24 }, chanceDore: 0.15,
      lots: function (dore) {
        var a = A(), s = S(), k = dore ? 2 : 1, lots = [];
        var pieces = k * (12 + s.niv * 4 + Math.floor(Math.random() * 10)); lots.push({ icone: '🪙', texte: pieces + ' pièces', donner: function () { a.gagnerPieces(pieces); } });
        var xp = k * (3 + Math.floor(s.niv / 2)); lots.push({ icone: '★', texte: xp + ' d’expérience', donner: function () { a.gagnerXP(xp); } });
        var dispo = a.ORDRE_CULTURES.filter(function (id) { return a.CULTURES[id].niv <= s.niv; }), gr = dispo[Math.floor(Math.random() * dispo.length)], ng = k * (3 + Math.floor(Math.random() * 3));
        if (gr) lots.push({ icone: '🌱', texte: ng + ' × ' + a.ITEMS[gr].nom.toLowerCase(), donner: function () { a.ajouter(gr, ng); } });
        return lots;
      }
    });
    panier = document.createElement('button'); panier.id = 'fsPanier'; panier.type = 'button'; panier.innerHTML = '<span><b>🧺</b><em style="font-style:normal"></em></span>'; panier.style.display = 'none';
    panier.onclick = ouvrirPanier; document.body.appendChild(panier);
  }
  function majPanier() {
    if (!panier) return; var ok = enJeu(); panier.style.display = ok ? '' : 'none'; if (!ok) return;
    var n = PAN.n(), t = PAN.seuil(), plein = n >= t;
    panier.style.setProperty('--p', Math.round(100 * n / t)); panier.classList.toggle('plein', plein);
    panier.querySelector('em').textContent = plein ? 'Ouvre !' : n + '/' + t;
    panier.setAttribute('aria-label', plein ? 'Panier surprise plein : ouvre-le' : 'Panier surprise : ' + n + ' sur ' + t);
    if (dernierN >= 0 && n > dernierN) { panier.classList.remove('gagne'); void panier.offsetWidth; panier.classList.add('gagne'); if (plein) { try { A().jouerSon('etoile', 0.6); A().FX('etoiles', { x: 46, y: innerHeight - 140, intensite: 0.8 }); } catch (x) {} } }
    dernierN = n;
  }
  function ouvrirPanier() {
    var a = A(); if (!a || !enJeu() || !PAN) return;
    if (!PAN.plein()) {
      var e = PAN.expliquer();
      a.panneau('<h2>🧺 Panier surprise</h2><p>Chaque récolte le remplit d’un cran, chaque commande livrée de trois crans.</p><p class="sous">Encore ' + e.reste + ' cran' + (e.reste > 1 ? 's' : '') + '. Dedans : des pièces, des graines et de l’expérience. Parfois, le panier est doré et tout est doublé. Rien ne se perd si tu t’arrêtes : il t’attend.</p>');
      return;
    }
    var r = PAN.ouvrir(); if (!r) return; dernierN = -1;
    try { a.sauver(); } catch (x) {}
    try { a.jouerSon('tresor', 0.8) || a.jouerSon('parfait', 0.8); a.FX('confettis', { x: innerWidth / 2, y: innerHeight * 0.3, intensite: r.dore ? 1 : 0.7 }); a.FX('poussiereOr', { x: innerWidth / 2, y: innerHeight * 0.4, intensite: 0.8 }); } catch (x) {}
    a.panneau('<h2>' + (r.dore ? '✨ Panier doré !' : '🧺 Panier surprise') + '</h2><p class="sous">' + (r.dore ? 'Quelle chance : tout est doublé.' : 'Voilà ce que ton travail t’a rapporté.') + '</p>' +
      r.lots.map(function (l) { return '<div class="fs-lot"><b>' + l.icone + '</b><span>' + l.texte + '</span></div>'; }).join('') +
      '<p class="sous">Prochain panier : ' + r.prochain + ' crans. Panier n° ' + r.numero + '.</p>');
    majPanier(); majBut();
  }

  /* ------------------------------------------------------------ 4. veille des calques d'effets (KwFX_SIMPLE.veilleCalques) */
  var VEILLE = null;
  function creerVeille() {
    if (Q.get('veille') === '0') return;
    // #vue3d : un canevas WebGL se relit toujours vide hors de son image ; endormi, il emportait le sol, les routes et la rivière
    VEILLE = K().veilleCalques({ conteneur: '#scene', ignorer: '#toile,#vue3d', calme: 5000 });
    var a = A();   /* tout appel d'effet réveille les calques avant de dessiner */
    ['FX', 'EV'].forEach(function (k) { var f = a[k]; if (typeof f === 'function') a[k] = function () { VEILLE.reveil(); return f.apply(this, arguments); }; });
    VEILLE.envelopper(a.fx && a.fx(), /^(regler|pause|reprendre|etat|sonBiblio|prechargerSons|son|jouer|conseiller)$/);
  }

  /* ------------------------------------------------------------ démarrage et boucle douce */
  var pret = false, cadre = false, attente = 0, demande = false;
  function tic() {
    if (!A()) return;
    if (!K()) {   /* le Cœur charge son socle en différé ; s'il n'arrive pas, on charge la recette nous-mêmes */
      if (++attente > 6 && !demande) { demande = true; var sc = document.createElement('script'); sc.src = ICI + 'kwelafe-fx-simple.js'; sc.onerror = function () { var s2 = document.createElement('script'); s2.src = ICI + '../commun/kwelafe-fx-simple.js'; document.head.appendChild(s2); }; document.head.appendChild(sc); }
      return;
    }
    if (!pret) { pret = true; creerPaliers(); creerPanier(); creerBut(); creerVeille(); var sp = $('coach') && $('coach').querySelector('span'); if (sp) sp.addEventListener('click', function () { allerAuBut(); }); }
    if (!enJeu()) { majPanier(); cadre = false; return; }
    PAL.maj(); majPanier(); majBut();
    document.body.classList.toggle('fs-panneau', !$('panneau').classList.contains('cache'));
    var ba = $('barre'); if (ba && visible(ba)) document.documentElement.style.setProperty('--fs-bas', Math.round(innerHeight - ba.getBoundingClientRect().top + 12) + 'px');
    if (!cadre) { cadre = true; var s = S(); if ((s.stats.recoltes || 0) === 0) { var a = A(), q = a.parcPos(1);
      /* nouvelle partie : le premier maïs est mûr tout de suite, pour réussir dès la première seconde */
      try { var t = a.now(); for (var i = 0; i < a.nbParcelles(); i++) { var pc = s.parcelles[i]; if (pc && pc.c && a.prog(pc) < 1) pc.t0 = t - a.CULTURES[pc.c].temps * 1000 - 500; } } catch (x) {}
      setTimeout(function () { try { a.allerA(q.x + 45, q.y, a.zoomFerme() * 1.45); } catch (x) {} }, 600); } }
  }
  setInterval(tic, 500); setInterval(function () { if (pret && DOIGT) DOIGT.maj(); }, 120);

  window.FermeSimple = { but: but, butTxt: butTxt, allerAuBut: allerAuBut, ouvrirPanier: ouvrirPanier,
    panier: function () { return PAN && enJeu() ? PAN.etat() : { n: 0, seuil: 10, ouverts: 0 }; },
    palier: function () { return PAL ? PAL.palier() : 0; },
    calques: function () { return VEILLE ? VEILLE.etat() : { suivis: 0, endormis: 0, masques: 0 }; },
    coeur: function () { return K() ? K().version : null; } };
})();
