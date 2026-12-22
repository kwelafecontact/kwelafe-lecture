/* KwFX Interface 1.0 : le contrôle d'interface. Un écran de jeu tient-il sur un téléphone, en portrait comme en paysage ?
 *
 * La règle de la maison : aucun élément ne se chevauche, en paysage et en portrait ; les boutons se touchent du doigt (44 px), loin des
 * bords ; le texte se lit. Ce module le vérifie sur une page réelle, sans rien y changer :
 *
 *   const R = KwFX_INTERFACE.relever(document, window);           // ce qui est à l'écran : cibles tactiles et textes, avec leur place
 *   const B = KwFX_INTERFACE.controler(R, { support: 'web' });    // les constats (grave, à corriger, conseil), une note sur 100
 *   B.constats.forEach(c => console.log(c.gravite, c.texte));     // chaque constat porte les boîtes à montrer : c.boites = [[x, y, l, h], ...]
 *   KwFX_INTERFACE.rapport([{ format, bilan: B }, ...]);          // le rapport en clair, pour plusieurs formats
 *   KwFX_INTERFACE.formats();                                     // iPhone et iPad, portrait et paysage
 *   KwFX_INTERFACE.relever(document, window, { tout: true });     // une page qui défile : on la lit écran par écran, les places sont alors comptées dans la page
 *
 * relever() fonctionne sur le document d'un cadre de la même origine : un outil peut donc ouvrir un jeu à la taille d'un iPhone et le
 * contrôler de l'extérieur. controler() est du calcul pur : il se teste sans navigateur.
 * Ce module complète KwFX_AGENT.observer() (qui regarde le jeu où il tourne) et l'ergonomie d'iakwfx : mêmes seuils, plus le texte.
 *
 * Honnêteté : il mesure des boîtes et des couleurs déclarées. Il ne voit pas ce qui est dessiné dans un canvas (l'affichage d'un jeu
 * dessiné par le code lui échappe), ni un texte posé sur une photo. Une note de 100 ne dit pas qu'un écran est beau ni qu'il se joue bien.
 * Mesuré dans Chromium seulement. Non testé sur iPhone ni iPad.
 */
(function (global) {
  'use strict';
  var VERSION = '1.0';
  var SEUILS = { cible: 44, cibleGrave: 40, curseurGrave: 28, bord: 10, bordLivre: 24, espace: 8, texte: 12, texteConseil: 14, contraste: 4.5, contrasteGrand: 3, grandTexte: 24, recouvre: 0.25, recouvrePeu: 0.03, recouvreTexte: 0.3, cibles: 150, textes: 220 };
  var FORMATS = [
    { id: 'iphone-portrait', nom: 'iPhone, en portrait', court: 'iPhone portrait', l: 390, h: 844 },
    { id: 'iphone-paysage', nom: 'iPhone, en paysage', court: 'iPhone paysage', l: 844, h: 390 },
    { id: 'ipad-portrait', nom: 'iPad, en portrait', court: 'iPad portrait', l: 820, h: 1180 },
    { id: 'ipad-paysage', nom: 'iPad, en paysage', court: 'iPad paysage', l: 1180, h: 820 }
  ];
  var CIBLES = 'button, [role="button"], a[href], input, select, textarea, summary, .zone-interactive, [onclick]';
  function essaye(f, d) { try { return f(); } catch (e) { return d; } }

  /* ---- les couleurs : « rgb(…) », « rgba(…) », « #abc », « #aabbcc » vers [r, v, b, a] ; le contraste du WCAG ---- */
  function couleur(c) {
    var m; c = String(c == null ? '' : c).trim();
    if ((m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/i.exec(c))) { var a = m[4] == null ? 1 : /%$/.test(m[4]) ? parseFloat(m[4]) / 100 : parseFloat(m[4]); return [+m[1], +m[2], +m[3], a]; }
    if ((m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(c))) return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16), m[2] ? parseInt(m[2], 16) / 255 : 1];
    if ((m = /^#([0-9a-f]{3})$/i.exec(c))) return [parseInt(m[1][0] + m[1][0], 16), parseInt(m[1][1] + m[1][1], 16), parseInt(m[1][2] + m[1][2], 16), 1];
    if (c === 'transparent') return [0, 0, 0, 0];
    return null;
  }
  function luminance(c) { var r = [c[0], c[1], c[2]].map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2]; }
  function contraste(a, b) { a = typeof a === 'string' ? couleur(a) : a; b = typeof b === 'string' ? couleur(b) : b; if (!a || !b) return null; var x = luminance(a), y = luminance(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function sur(haut, bas) { var a = haut[3] == null ? 1 : haut[3]; return [haut[0] * a + bas[0] * (1 - a), haut[1] * a + bas[1] * (1 - a), haut[2] * a + bas[2] * (1 - a), 1]; }

  /* ---- le relevé : ce que la page montre, à cet instant. doc et win peuvent être ceux d'un cadre de la même origine ---- */
  function relever(doc, win, opt) {
    doc = doc || global.document; win = win || global; opt = opt || {};
    var L = win.innerWidth || 0, H = win.innerHeight || 0, racine = doc.documentElement, R = { largeur: L, hauteur: H, elements: [], zones: [], page: { largeur: racine ? racine.scrollWidth : L, hauteur: racine ? racine.scrollHeight : H }, meta: {} };
    if (!doc.querySelectorAll || !L) return R;
    function style(el) { return essaye(function () { return win.getComputedStyle(el); }, null); }
    /* l'étiquette d'un champ : <label for>, ou le <label> qui l'entoure */
    function etiquette(el) { return essaye(function () { return (el.id && doc.querySelector('label[for="' + String(el.id).replace(/"/g, '') + '"]')) || el.closest('label'); }, null); }
    function nom(el) {
      var champ = /^(input|select|textarea)$/i.test(el.tagName || ''), lab = champ ? etiquette(el) : null;
      var t = (el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('title')) || (lab && lab.textContent) || (champ ? el.getAttribute('placeholder') || el.name || el.id || el.type : el.textContent || el.value || el.id || el.className || el.tagName) || '').toString().replace(/\s+/g, ' ').trim();
      return t.slice(0, 32) || String(el.tagName || '').toLowerCase();
    }
    /* fixe : collé à l'écran, il ne suit pas la page. collant : il suit la page puis s'arrête au bord */
    function pose(el) { for (var e = el, n = 0; e && e.nodeType === 1 && n < 14; e = e.parentElement, n++) { var s = style(e); if (s && s.position === 'fixed') return 'fixe'; if (s && s.position === 'sticky') return 'collant'; } return ''; }
    /* la zone qui défile autour d'un élément (un panneau, une liste), s'il y en a une ; la page elle-même n'en est pas une */
    var zones = [];
    function zoneDe(n) { for (var e = n.nodeType === 1 ? n.parentElement : n.parentNode, k = 0; e && e.nodeType === 1 && e !== doc.body && e !== racine && k < 24; e = e.parentElement, k++) { var s = style(e); if (s && /(auto|scroll)/.test(s.overflowY || '') && e.scrollHeight > e.clientHeight + 4) return e; } return null; }
    function numero(z) { if (!z) return -1; var i = zones.indexOf(z); if (i < 0) { zones.push(z); i = zones.length - 1; } return i; }
    /* ce qui se voit d'une boîte : on la rogne à chaque parent qui coupe ce qui dépasse (une zone qui défile, un texte tronqué) */
    function rogner(n, r) {
      var b = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      for (var e = n.nodeType === 1 ? n.parentElement : n.parentNode, k = 0; e && e.nodeType === 1 && e !== doc.body && e !== racine && k < 24; e = e.parentElement, k++) {
        var s = style(e); if (!s) break; var ox = s.overflowX && s.overflowX !== 'visible', oy = s.overflowY && s.overflowY !== 'visible'; if (!ox && !oy) continue; var q = e.getBoundingClientRect();
        if (ox) { b.left = Math.max(b.left, q.left); b.right = Math.min(b.right, q.right); } if (oy) { b.top = Math.max(b.top, q.top); b.bottom = Math.min(b.bottom, q.bottom); }
      }
      b.width = Math.max(0, b.right - b.left); b.height = Math.max(0, b.bottom - b.top); return b;
    }
    /* un bloc : le premier parent qui n'est pas « en ligne ». Deux textes du même bloc ne se chevauchent pas, ils se suivent */
    var blocs = [];
    function bloc(el) { for (var e = el, n = 0; e && e.nodeType === 1 && n < 10; e = e.parentElement, n++) { var s = style(e); if (!s || !/^inline/.test(s.display) || /inline-(block|flex|grid)/.test(s.display)) { var i = blocs.indexOf(e); if (i < 0) { blocs.push(e); i = blocs.length - 1; } return i; } } return -1; }
    /* le fond réel d'un texte : la première couleur de fond opaque en remontant ; une image de fond ou un canvas, et l'on ne sait plus */
    function fond(el) {
      var pile = [], e, s, c;
      for (e = el; e && e.nodeType === 1; e = e.parentElement) { s = style(e); if (!s) break; if (s.backgroundImage && s.backgroundImage !== 'none') return null; c = couleur(s.backgroundColor); if (c && c[3] > 0.02) { pile.push(c); if (c[3] > 0.98) break; } }
      if (!pile.length || pile[pile.length - 1][3] <= 0.98) pile.push([255, 255, 255, 1]);
      var r = pile[pile.length - 1]; for (var i = pile.length - 2; i >= 0; i--) r = sur(pile[i], r); return r;
    }
    function visible(el, r) {
      if (r.width < 4 || r.height < 4 || r.right <= 0 || r.bottom <= 0 || r.left >= L || r.top >= H) return false;
      if (typeof el.checkVisibility === 'function' && !essaye(function () { return el.checkVisibility(); }, true)) return false;
      var s = style(el); if (s && (s.visibility === 'hidden' || s.display === 'none' || parseFloat(s.opacity) < 0.05)) return false;
      return true;
    }
    /* un élément posé par-dessus cache-t-il vraiment ce qui est dessous ? Oui s'il a un fond ; un texte sans fond laisse voir l'autre : les deux se lisent l'un sur l'autre */
    function opaque(el, jusque) { for (var e = el, n = 0; e && e.nodeType === 1 && e !== jusque && n < 8; e = e.parentElement, n++) { var s = style(e); if (!s) return true; if (s.backgroundImage && s.backgroundImage !== 'none') return true; var c = couleur(s.backgroundColor); if (c && c[3] > 0.5) return true; if (/^(img|canvas|video|svg|iframe)$/i.test(e.tagName)) return true; } return false; }
    function ancetreCommun(a, b) { for (var e = a; e; e = e.parentElement) if (e.contains(b)) return e; return null; }
    /* recouvert par un panneau : il n'est pas à l'écran. Recouvert par une autre cible : c'est un chevauchement, on le garde */
    function decouvert(el, r) {
      var cx = Math.min(L - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(H - 1, Math.max(0, r.top + r.height / 2)), dessus = essaye(function () { return doc.elementFromPoint(cx, cy); }, null);
      if (!dessus || dessus === el || el.contains(dessus) || dessus.contains(el)) return true;
      if (!essaye(function () { return dessus.closest(CIBLES); }, null)) return false;
      var coins = [], libre = false; [0.15, 0.5, 0.85].forEach(function (u) { [0.15, 0.5, 0.85].forEach(function (v) { if (u !== 0.5 || v !== 0.5) coins.push([r.left + r.width * u, r.top + r.height * v]); }); });   /* huit points dans la boîte, loin des coins arrondis */
      coins.forEach(function (c) { if (libre || c[0] < 0 || c[1] < 0 || c[0] >= L || c[1] >= H) return; var e = essaye(function () { return doc.elementFromPoint(c[0], c[1]); }, null); if (e && (e === el || el.contains(e))) libre = true; });
      return libre;
    }
    var els = essaye(function () { return Array.prototype.slice.call(doc.querySelectorAll(CIBLES)); }, []), cibles = [], vusC = [], textes = [], faits = [], vus = 0;
    /* une boîte coupée par sa zone, alors que la zone peut encore défiler : on la lira entière plus loin (quand on lit tout), ou on la note « partielle » */
    function coupee(z, plein, r) { return !!z && (r.height < plein.height - 0.5) && z.scrollHeight > z.clientHeight + 4; }
    /* une passe : ce que l'écran montre maintenant. dy = le défilement de la page ; seule = ne lire que cette zone (pendant qu'on la fait défiler) */
    function passe(dy, seule) {
      els.forEach(function (el) {
        if (cibles.length >= SEUILS.cibles || vusC.indexOf(el) >= 0) return; var z = zoneDe(el); if (seule && z !== seule) return;
        var r = el.getBoundingClientRect(), s = style(el), genre = '';
        if (/^input$/i.test(el.tagName)) { var ty = String(el.type || '').toLowerCase(); genre = ty === 'range' ? 'curseur' : ty === 'checkbox' || ty === 'radio' ? 'case' : ty === 'hidden' ? 'cache' : ''; }
        if (genre === 'cache') return;
        /* une case à cocher se touche avec son étiquette : c'est l'ensemble qui fait la cible */
        if (genre === 'case') { var lab = etiquette(el), ql = lab ? lab.getBoundingClientRect() : null; if (ql && ql.width > 0) r = { left: Math.min(r.left, ql.left), top: Math.min(r.top, ql.top), right: Math.max(r.right, ql.right), bottom: Math.max(r.bottom, ql.bottom) }; r.width = r.right - r.left; r.height = r.bottom - r.top; }
        var plein = r; r = rogner(el, r);
        if (!visible(el, r) || (s && s.pointerEvents === 'none') || el.disabled) return;
        var part = coupee(z, plein, r); if (part && opt.tout) return;   /* on la retrouvera entière en faisant défiler sa zone */
        if (!decouvert(el, r)) return; vusC.push(el);
        var lienSite = /kwelafeproduction\.com/.test(el.getAttribute('href') || ''), lienTexte = el.tagName === 'A' && s && s.display === 'inline', ps = pose(el), zy = z ? z.scrollTop : 0;
        cibles.push({ el: el, e: { type: 'cible', nom: nom(el), x: r.left, y: (ps === 'fixe' ? r.top : r.top + dy) + zy, l: r.width, h: r.height, flottant: !!ps, fixe: ps === 'fixe', lien: lienSite || lienTexte, balise: String(el.tagName).toLowerCase(), genre: genre, zone: numero(z), partiel: part } });
      });
      /* les textes : chaque bloc qui porte du texte à lui */
      var marche = essaye(function () { return doc.createTreeWalker(seule || doc.body || racine, 4, null); }, null), n;
      while (marche && (n = marche.nextNode()) && vus < SEUILS.textes) {
        var t = (n.nodeValue || '').replace(/\s+/g, ' ').trim(), p = n.parentElement; if (t.length < 2 || !p || faits.indexOf(p) >= 0) continue;
        var bal = String(p.tagName).toLowerCase(); if (bal === 'script' || bal === 'style' || bal === 'noscript' || bal === 'option' || bal === 'title') continue;
        var zt = zoneDe(n); if (seule && zt !== seule) continue;
        var pleinT = essaye(function () { var g = doc.createRange(); g.selectNodeContents(n); return g.getBoundingClientRect(); }, null) || p.getBoundingClientRect(), sp = style(p), rg = rogner(n, pleinT);
        if (!visible(p, rg)) continue; var partT = coupee(zt, pleinT, rg); if (partT && opt.tout) continue;
        faits.push(p); vus++;
        var milieu = essaye(function () { return doc.elementFromPoint(Math.min(L - 1, Math.max(0, rg.left + rg.width / 2)), Math.min(H - 1, Math.max(0, rg.top + rg.height / 2))); }, null);
        if (milieu && milieu !== p && !p.contains(milieu) && !milieu.contains(p) && opaque(milieu, ancetreCommun(milieu, p))) { faits.pop(); vus--; continue; }   /* caché derrière un panneau : il n'est pas à l'écran (on le relira s'il se montre plus bas) */
        var cf = fond(p), ct = sp ? couleur(sp.color) : null, pt = pose(p), zyt = zt ? zt.scrollTop : 0;
        textes.push({ el: p, e: { type: 'texte', nom: t.slice(0, 40), x: rg.left, y: (pt === 'fixe' ? rg.top : rg.top + dy) + zyt, l: rg.width, h: rg.height, bloc: bloc(p), fixe: pt === 'fixe', zone: numero(zt), partiel: partT, police: sp ? parseFloat(sp.fontSize) || 0 : 0, gras: sp ? (parseInt(sp.fontWeight, 10) || 400) >= 600 : false, couleur: ct, fond: cf, texte: t.slice(0, 160), longueur: t.length, coupe: !!(sp && (sp.textOverflow === 'ellipsis' || sp.overflow === 'hidden') && p.scrollWidth > p.clientWidth + 1) } });
      }
    }
    /* lire tout : après chaque écran de la page, on fait défiler chaque zone visible, pas à pas (dix au plus), puis on la remet où elle était */
    function ecran(dy) {
      passe(dy, null); if (!opt.tout) return;
      essaye(function () { return Array.prototype.slice.call(doc.querySelectorAll('*')); }, []).filter(function (e) { if (e === doc.body || e === racine || e.scrollHeight <= e.clientHeight + 4) return false; var s = style(e); if (!s || !/(auto|scroll)/.test(s.overflowY || '')) return false; var q = e.getBoundingClientRect(); return q.width > 20 && q.height > 20 && q.bottom > 0 && q.top < H && q.right > 0 && q.left < L; }).slice(0, 8).forEach(function (z) {
        numero(z); var z0 = z.scrollTop, fin = z.scrollHeight - z.clientHeight, pas = Math.max(60, Math.round(z.clientHeight * 0.8)), v = 0, k = 0;
        for (; k < 10; k++) { z.scrollTop = Math.min(v, fin); passe(dy, z); if (v >= fin) break; v += pas; }
        if (k >= 10 && v < fin) R.tronque = true; z.scrollTop = z0;
      });
    }
    /* toute la page, écran par écran (douze au plus), ou seulement ce qui est à l'écran */
    var ecrans = 1;
    if (opt.tout && R.page.hauteur > H + 1) {
      var y0 = win.scrollY || 0, max = R.page.hauteur - H, y = 0, pasY = Math.max(80, Math.round(H * 0.85)); ecrans = 0;
      function aller(v) { essaye(function () { win.scrollTo({ top: v, left: 0, behavior: 'instant' }); }, null); if (Math.abs((win.scrollY || 0) - v) > 2) essaye(function () { win.scrollTo(0, v); }, null); }
      for (; ecrans < 12; ecrans++) { aller(Math.min(y, max)); ecran(win.scrollY || 0); if (y >= max) { ecrans++; break; } y += pasY; }
      R.defile = true; if (y < max) R.tronque = true; aller(y0);
    } else ecran(0);
    R.tout = !!opt.tout && (R.defile || zones.length > 0); R.ecrans = ecrans;
    cibles.forEach(function (c, i) { c.e.id = i; c.e.dans = []; });
    cibles.forEach(function (a, i) { cibles.forEach(function (b, j) { if (i !== j && a.el.contains(b.el)) b.e.dans.push(i); }); });   /* une cible posée dans une autre n'est pas un chevauchement */
    cibles.forEach(function (c) { R.elements.push(c.e); });
    textes.forEach(function (t) { t.e.id = R.elements.length; var c = -1; cibles.forEach(function (k, i) { if (c < 0 && k.el.contains(t.el)) c = i; }); t.e.cible = c; R.elements.push(t.e); });
    /* les zones : leur place à l'écran, et (hors du relevé copiable) les éléments eux-mêmes, pour un outil qui veut suivre leur défilement */
    R.zones = zones.map(function (z) { var q = z.getBoundingClientRect(); return { x: q.left, y: q.top, l: q.width, h: q.height, haut: z.scrollHeight }; });
    essaye(function () { Object.defineProperty(R, 'zonesEls', { value: zones, enumerable: false }); }, null);
    /* la page elle-même */
    var vp = essaye(function () { var m = doc.querySelector('meta[name="viewport"]'); return m ? m.getAttribute('content') || '' : null; }, null), reduit = false;
    essaye(function () { Array.prototype.forEach.call(doc.styleSheets, function (f) { var regles = essaye(function () { return f.cssRules; }, null); if (!regles) return; Array.prototype.forEach.call(regles, function (r) { if (r.media && /prefers-reduced-motion/.test(r.media.mediaText || '')) reduit = true; }); }); });
    R.meta = { viewport: vp, reduit: reduit, lienSite: !!essaye(function () { return doc.querySelector('a[href*="kwelafeproduction.com"]'); }, null) || /kwelafeproduction\.com/.test(essaye(function () { return doc.body.textContent; }, '') || ''), toiles: essaye(function () { return doc.querySelectorAll('canvas').length; }, 0), titre: essaye(function () { return doc.title; }, '') };
    return R;
  }

  /* ---- le contrôle : du calcul pur sur le relevé ---- */
  function controler(R, opt) {
    opt = opt || {}; var S = {}, k; for (k in SEUILS) S[k] = opt[k] != null ? opt[k] : SEUILS[k];
    var L = R.largeur, H = R.hauteur, livre = opt.support === 'epub', bord = livre ? S.bordLivre : S.bord, C = [], els = R.elements || [], cibles = els.filter(function (e) { return e.type === 'cible'; }), textes = els.filter(function (e) { return e.type === 'texte'; });
    function boite(e) { return [Math.round(e.x), Math.round(e.y), Math.round(e.l), Math.round(e.h), e.fixe ? 1 : 0, e.zone >= 0 ? e.zone : -1]; }   /* 5e chiffre : 1 si la boîte est collée à l'écran ; 6e : le numéro de sa zone qui défile, ou -1 */
    function zone(e) { return e.zone >= 0 ? e.zone : -1; }
    function constat(code, gravite, texte, liste) { C.push({ code: code, gravite: gravite, texte: texte, elements: liste.map(function (e) { return e.id; }), boites: liste.map(boite) }); }
    var defileX = R.page && R.page.largeur > L + 1, defileY = R.page && R.page.hauteur > H + 1;
    if (defileX) constat('deborde', 'grave', 'La page est plus large que l\'écran (' + Math.round(R.page.largeur) + ' px pour ' + L + ') : elle glisse de côté.', []);
    cibles.forEach(function (e) {
      if (e.partiel) return;   /* à moitié sortie de sa zone qui défile : on ne juge pas une boîte qu'on ne voit pas entière */
      var petit = Math.min(e.l, e.h);
      if (e.genre === 'curseur') { if (e.h < S.curseurGrave) constat('cible', 'grave', 'Le curseur « ' + e.nom + ' » est trop bas pour un doigt : ' + Math.round(e.h) + ' px de haut (il en faut ' + S.cible + ').', [e]); else if (e.h < S.cible - 0.5) constat('cible', 'conseil', 'Le curseur « ' + e.nom + ' » est un peu bas : ' + Math.round(e.h) + ' px de haut (' + S.cible + ' conseillés).', [e]); }
      else if (!e.lien) { if (petit < S.cibleGrave) constat('cible', 'grave', '« ' + e.nom + ' » est trop petit pour un doigt : ' + Math.round(e.l) + ' × ' + Math.round(e.h) + ' px (il en faut ' + S.cible + ').', [e]); else if (petit < S.cible - 0.5) constat('cible', 'conseil', '« ' + e.nom + ' » est un peu petit : ' + Math.round(e.l) + ' × ' + Math.round(e.h) + ' px (' + S.cible + ' conseillés).', [e]); }
      /* coupé par le bord de l'écran, sur un axe où la page ne défile pas ; un élément collé à l'écran ne défile jamais */
      var dX = defileX && !e.fixe, dY = (defileY && !e.fixe) || zone(e) >= 0;   /* dans une zone qui défile, le haut et le bas ne sont pas des bords */
      var hors = (!dX && (e.x < -1 || e.x + e.l > L + 1)) || (!dY && (e.y < -1 || e.y + e.h > H + 1));
      if (hors) constat('coupe', 'grave', '« ' + e.nom + ' » dépasse de l\'écran.', [e]);
      else if (!e.lien && ((!dX && (e.x < bord || L - e.x - e.l < bord)) || (!dY && (e.y < bord || H - e.y - e.h < bord)))) constat('bord', livre ? 'grave' : 'corriger', '« ' + e.nom + ' » touche le bord de l\'écran (moins de ' + bord + ' px)' + (livre ? ' : dans Apple Books, la page tournerait.' : '.'), [e]);
    });
    for (var i = 0; i < cibles.length; i++) for (var j = i + 1; j < cibles.length; j++) {
      var A = cibles[i], B = cibles[j]; if ((A.dans && A.dans.indexOf(B.id) >= 0) || (B.dans && B.dans.indexOf(A.id) >= 0)) continue; if (zone(A) !== zone(B) || A.partiel || B.partiel) continue;   /* deux zones qui défilent chacune de leur côté ne se comparent pas */
      var ix = Math.min(A.x + A.l, B.x + B.l) - Math.max(A.x, B.x), iy = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
      /* page lue en entier : un bouton collé à l'écran passe sur tout ce qui défile. Le défaut, c'est ce qui reste dessous quand on ne peut plus faire défiler : tout en haut, ou tout en bas */
      if (R.defile && !!A.fixe !== !!B.fixe) {
        var F = A.fixe ? A : B, N = A.fixe ? B : A, fin = Math.max(0, R.page.hauteur - H), fx = Math.min(F.x + F.l, N.x + N.l) - Math.max(F.x, N.x), cache = 0;
        [0, fin].forEach(function (d) { var fy = Math.min(F.y + F.h, N.y - d + N.h) - Math.max(F.y, N.y - d); if (fx > 2 && fy > 2) cache = Math.max(cache, fx * fy / Math.max(1, Math.min(F.l * F.h, N.l * N.h))); });
        if (cache > S.recouvre) constat('flottant', 'corriger', '« ' + N.nom + ' » reste sous « ' + F.nom + ' », même quand la page est au bout de sa course.', [F, N]);
        continue;
      }
      var part = ix > 2 && iy > 2 ? ix * iy / Math.max(1, Math.min(A.l * A.h, B.l * B.h)) : 0;
      if (part > S.recouvre) { if (A.flottant !== B.flottant) constat('flottant', 'conseil', '« ' + (A.flottant ? A.nom : B.nom) + ' » reste posé par-dessus « ' + (A.flottant ? B.nom : A.nom) + ' » quand la page défile.', [A, B]); else constat('chevauche', 'grave', '« ' + A.nom + ' » et « ' + B.nom + ' » se chevauchent.', [A, B]); }
      else if (part > S.recouvrePeu && A.flottant === B.flottant) constat('chevauche', 'corriger', '« ' + A.nom + ' » et « ' + B.nom + ' » se recouvrent un peu (' + Math.round(part * 100) + ' % du plus petit).', [A, B]);
      else if (!A.lien && !B.lien) { var gx = -ix, gy = -iy, ecart = (iy > 6 && gx >= -2 && gx < S.espace - 0.5) ? gx : (ix > 6 && gy >= -2 && gy < S.espace - 0.5) ? gy : null;   /* voisins sur une ligne ou sur une colonne, presque sans écart */
        if (ecart != null) constat('serre', 'conseil', '« ' + A.nom + ' » et « ' + B.nom + ' » sont collés (' + Math.max(0, Math.round(ecart)) + ' px d\'écart, ' + S.espace + ' conseillés) : on peut toucher l\'un pour l\'autre.', [A, B]); }
    }
    textes.forEach(function (e) {
      if (e.police && e.police < S.texte - 0.25) constat('petit-texte', 'corriger', 'Texte trop petit (' + (Math.round(e.police * 10) / 10) + ' px, il en faut ' + S.texte + ') : « ' + e.nom + ' ».', [e]);
      else if (e.police && e.police < S.texteConseil - 0.25 && e.longueur > 40) constat('petit-texte', 'conseil', 'Texte long en petits caractères (' + (Math.round(e.police * 10) / 10) + ' px, ' + S.texteConseil + ' conseillés) : « ' + e.nom + ' ».', [e]);
      if (e.couleur && e.fond) { var c = contraste(sur(e.couleur, e.fond), e.fond), grand = e.police >= S.grandTexte || (e.gras && e.police >= 18.5), min = grand ? S.contrasteGrand : S.contraste; if (c != null && c < min - 0.05) constat('contraste', c < min * 0.67 ? 'grave' : 'corriger', 'Texte peu lisible sur son fond (contraste ' + (Math.round(c * 10) / 10) + ', il en faut ' + min + ') : « ' + e.nom + ' ».', [e]); }
      if (e.coupe) constat('texte-coupe', 'corriger', 'Texte coupé, la fin ne se lit pas : « ' + e.nom + ' ».', [e]);
      if (!defileX && (e.x < -1 || e.x + e.l > L + 1)) constat('texte-hors', 'grave', 'Texte qui dépasse de l\'écran : « ' + e.nom + ' ».', [e]);
    });
    /* deux textes de blocs différents posés l'un sur l'autre : on ne lit plus ni l'un ni l'autre */
    for (i = 0; i < textes.length; i++) for (j = i + 1; j < textes.length; j++) {
      var T = textes[i], U = textes[j]; if (T.bloc === U.bloc && T.bloc != null && T.bloc >= 0) continue; if (!!T.fixe !== !!U.fixe) continue; if (zone(T) !== zone(U) || T.partiel || U.partiel) continue;
      var tx = Math.min(T.x + T.l, U.x + U.l) - Math.max(T.x, U.x), ty = Math.min(T.y + T.h, U.y + U.h) - Math.max(T.y, U.y);
      if (tx > 2 && ty > 2 && tx * ty > S.recouvreTexte * Math.min(T.l * T.h, U.l * U.h)) constat('textes', 'grave', 'Deux textes sont l\'un sur l\'autre : « ' + T.nom + ' » et « ' + U.nom + ' ».', [T, U]);
    }
    if (R.tronque) constat('longue', 'conseil', 'Page ou liste très longue : seuls les premiers écrans ont été lus (douze pour la page, dix pour une liste).', []);
    if (R.meta) {
      if (R.meta.viewport === null) constat('viewport', 'grave', 'La page n\'a pas de balise « viewport » : sur un téléphone, elle s\'affichera en tout petit.', []);
      if (R.meta.reduit) constat('reduit', 'corriger', 'La page suit le réglage « Réduire les animations » : sur les appareils de KWélafé, les animations ne bougeraient plus.', []);
    }
    var compte = { grave: 0, corriger: 0, conseil: 0 }; C.forEach(function (c) { compte[c.gravite]++; });
    var ordre = { grave: 0, corriger: 1, conseil: 2 }; C.sort(function (a, b) { return ordre[a.gravite] - ordre[b.gravite]; });
    return { largeur: L, hauteur: H, orientation: L >= H ? 'paysage' : 'portrait', constats: C, compte: compte, note: note(compte), cibles: cibles.length, textes: textes.length, defile: { x: !!defileX, y: !!defileY }, vide: !cibles.length && !textes.length, toiles: R.meta ? R.meta.toiles : 0, tout: !!R.tout, page: !!R.defile, zones: (R.zones || []).length, ecrans: R.ecrans || 1 };
  }
  /* la note : un grave coûte 12 points, un « à corriger » 5, un conseil 1 ; jamais sous zéro */
  function note(compte) { return Math.max(0, 100 - 12 * (compte.grave || 0) - 5 * (compte.corriger || 0) - 1 * (compte.conseil || 0)); }
  var MOTS = { grave: 'Grave', corriger: 'À corriger', conseil: 'Conseil' };
  /* le rapport en clair : [{ format: { nom, l, h }, bilan }] */
  function rapport(liste, titre) {
    var l = ['Contrôle d\'interface' + (titre ? ' : ' + titre : ''), ''];
    (liste || []).forEach(function (r) {
      var B = r.bilan, f = r.format || {};
      l.push((f.nom || B.orientation) + ' (' + B.largeur + ' × ' + B.hauteur + ') : ' + B.note + ' sur 100' + (B.constats.length ? ' · ' + B.compte.grave + ' grave' + (B.compte.grave > 1 ? 's' : '') + ', ' + B.compte.corriger + ' à corriger, ' + B.compte.conseil + ' conseil' + (B.compte.conseil > 1 ? 's' : '') : ' · rien à signaler') + ' · ' + B.cibles + ' cible' + (B.cibles > 1 ? 's' : '') + ', ' + B.textes + ' texte' + (B.textes > 1 ? 's' : ''));
      B.constats.forEach(function (c) { l.push('  - ' + MOTS[c.gravite] + ' : ' + c.texte); });
      if (B.vide) l.push('  - Rien de mesurable : l\'écran est sans doute dessiné dans un canvas, que ce contrôle ne lit pas.');
    });
    l.push('', 'Mesuré dans un navigateur, sur des boîtes et des couleurs déclarées : ce qui est dessiné dans un canvas n\'est pas lu. À confirmer sur un vrai iPhone et un vrai iPad.');
    return l.join('\n');
  }

  var SAVOIR = {
    sujet: 'contrôle d\'interface : chevauchements, cibles tactiles, bords, lisibilité, en portrait et en paysage', version: VERSION, date: '2026-12-22', moduleNom: 'kwelafe-fx-interface.js',
    resume: 'Relève ce qu\'une page montre (cibles tactiles et textes, avec leur place, leur taille, leurs couleurs) et le contrôle : chevauchements, cibles trop petites, éléments coupés ou collés au bord, boutons collés entre eux, texte trop petit, peu lisible ou coupé, page qui déborde, balise viewport, réglage « Réduire les animations ». Fonctionne sur le document d\'un cadre de la même origine : un outil ouvre le jeu à la taille d\'un iPhone ou d\'un iPad, en portrait et en paysage, et le contrôle de l\'extérieur.',
    quand: ['avant de livrer un jeu ou une page', 'vérifier qu\'aucun élément ne se chevauche en paysage et en portrait', 'un écran titre, un menu, un bilan de fin de partie', 'un EPUB interactif (boutons loin des bords)'],
    regles: [
      'Un écran se contrôle dans les quatre formats : iPhone et iPad, en portrait et en paysage. Un écran juste en paysage peut se chevaucher en portrait.',
      'Aucune cible tactile ne chevauche une autre. C\'est le défaut le plus grave : on touche un bouton pour un autre.',
      'Une cible tactile fait 44 px au moins dans ses deux sens ; sous 40 px, c\'est une faute.',
      'Un curseur fait 44 px de haut pour se saisir sans viser ; sous 28 px, c\'est une faute. Une case à cocher se touche avec son étiquette.',
      'Rien d\'utile à moins de 10 px du bord ; 24 px dans un EPUB, où un toucher au bord tourne la page d\'Apple Books.',
      'Deux boutons voisins gardent 8 px d\'écart.',
      'Un bouton collé à l\'écran ne cache pas le dernier bouton de la page : laisser sa place libre en bas.',
      'Deux textes ne se posent jamais l\'un sur l\'autre : en portrait, un titre long passe souvent sur le score.',
      'Une page qui défile se lit en entier, écran par écran, et chaque panneau ou liste qui défile aussi (relever avec tout: true) : le défaut est souvent sous le premier écran.',
      'Un texte fait 12 px au moins, 14 px s\'il est long ; son contraste avec le fond est de 4,5 au moins (3 pour un grand titre).',
      'La page ne déborde jamais en largeur ; elle a une balise viewport.',
      'La page ne suit pas « Réduire les animations » : sur les appareils de KWélafé, plus rien ne bougerait.',
      'On contrôle chaque écran du jeu, pas seulement le premier : le titre, le jeu en cours, la pause, le bilan.',
      'Ce contrôle ne remplace pas les captures d\'écran : il ne lit pas ce qui est dessiné dans un canvas ni un texte posé sur une photo.',
      'Une note de 100 dit qu\'aucun défaut mesurable n\'a été trouvé, pas que l\'écran est beau.'
    ],
    sources: ['Apple, Human Interface Guidelines : cibles tactiles de 44 points.', 'W3C, WCAG 2.1 : contraste de 4,5 pour le texte, de 3 pour les grands textes ; formule de la luminance relative.', 'Règles de KWélafé : aucun chevauchement en paysage et en portrait, boutons loin des bords dans les EPUB, animations qui ne suivent pas « Réduire les animations ».', 'Seuils de l\'ergonomie d\'iakwfx et de KwFX_AGENT.observer() (40 et 44 px, 10 px du bord, 8 px d\'écart, un quart de recouvrement).'],
    limites: ['Ne lit pas ce qui est dessiné dans un canvas : un jeu entièrement dessiné par le code n\'a que ses boutons HTML de contrôlés.', 'Un texte sur une image de fond ou une photo n\'a pas de contraste mesurable.', 'Un texte à moitié recouvert par un bouton ou un panneau n\'est pas signalé : s\'il est recouvert en son milieu, il est tenu pour caché.', 'Ne contrôle que l\'écran affiché au moment du relevé.', 'Un cadre ne reproduit pas tout d\'un téléphone : ni l\'encoche, ni la barre du navigateur, ni le clavier.', 'Ne fonctionne que sur une page de la même origine.', 'Mesuré dans Chromium seulement.', 'Non testé sur iPhone ni iPad.']
  };
  var API = { version: VERSION, seuils: function () { var r = {}; for (var k in SEUILS) r[k] = SEUILS[k]; return r; }, formats: function () { return FORMATS.map(function (f) { return { id: f.id, nom: f.nom, court: f.court, l: f.l, h: f.h }; }); },
    couleur: couleur, contraste: contraste, relever: relever, controler: controler, note: note, rapport: rapport, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  global.KwFX_INTERFACE = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
