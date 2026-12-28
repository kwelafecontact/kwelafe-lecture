/*!
 * iakwfx v1.1 « Gardien AAA » (+ Maître de jeu : kwelafe-fx-iakwfx-maitre.js) — l'IA spécialiste du jeu vidéo de KwFX
 * Kwélafé Production · kwelafeproduction.com
 *
 * Un concepteur de jeux exigeant, qui veut l'excellence pour chaque jeu Kwélafé et qui est le gendarme de la qualité
 * AAA avant qu'un jeu soit mis en ligne. Elle fait six choses :
 *   1. ERGONOMIE   : mesure et range les boutons (cibles de 44 px au moins, loin des bords, jamais l'un sur l'autre,
 *                    à portée du pouce, rien sous la pastille des letchis). Elle peut corriger ce qui se corrige.
 *   2. PERFORMANCE : images par seconde, saccades, mémoire, nombre de calques et de triangles (si on lui donne le renderer).
 *   3. STABILITÉ   : erreurs JavaScript, fichiers introuvables, perte du contexte WebGL, fuite de mémoire.
 *   4. CONCEPTION  : modes, record, défi du jour, pause, niveaux, ambiance, album : ce que le jeu a, ce qui lui manque
 *                    par rapport aux autres jeux Kwélafé, ce qu'il faut retirer (achats, pression, culpabilité).
 *   5. EFFETS      : événements KwFX réellement joués, sons, ambiance ; propose et applique des effets KwFX.
 *   6. LETCHIS     : le letchi est l'objet commun à TOUS les jeux Kwélafé. Sans letchi, la porte AAA reste fermée.
 *
 * Elle connaît tous les autres jeux (catalogue généré par scripts/iakwfx-catalogue.mjs).
 * Elle note le jeu sur 100 ; « AAA » à partir de 90 et sans aucun point bloquant.
 *
 * Utilisation (après kwelafe-fx.js, sans jamais gêner le jeu) :
 *   <script src="./voisins/commun/kwelafe-fx-iakwfx-catalogue.js"></script>   (facultatif : la connaissance des autres jeux)
 *   <script src="./voisins/commun/kwelafe-fx-iakwfx.js"></script>
 *   const ia = fx.iakwfx({ jeu: 'koup-kann-v2', renderer });   // renderer Three.js facultatif ; observe tout de suite, en silence
 *   const r = await ia.auditer();          // rapport complet : r.total, r.verdict, r.bloquants, r.conseils, r.plan
 *   ia.corrigerBoutons();                  // range les boutons (zones de toucher, bords, noms)
 *   ia.appliquer(['brillanceBoutons', 'ambiance'])   // ajoute des effets KwFX sûrs
 *   const p = await ia.porte();            // la porte AAA : p.ok vrai seulement si le jeu peut sortir
 *   ia.panneau();                          // le tableau de bord à l'écran, avec les boutons à problème entourés
 *
 * Sans lancer de jeu :  KwFX.iakwfx.auditer({ jeu: '...' })  /  KwFX.iakwfx.catalogue()  /  KwFX.iakwfx.comparer('kar-pei')
 * Pour l'éditeur : ouvrir n'importe quel jeu avec  ?iakwfx=1  (kwelafe-fx.js charge alors ce fichier tout seul).
 * Le joueur ne voit jamais rien : le panneau n'apparaît que sur demande de l'éditeur.
 */
(function (global) {
  'use strict';
  var KwFX = global.KwFX;
  var doc = global.document;
  if (!KwFX) { if (global.console) console.error('iakwfx : chargez kwelafe-fx.js avant ce fichier.'); return; }
  if (KwFX.iakwfx && KwFX.iakwfx.version) return;

  var VERSION = '1.1';
  var SEUIL_AAA = 90;
  var ERGO = { cibleMin: 44, cibleBonne: 48, bordMin: 20, espaceMin: 8, texteMin: 14, distanceDestructif: 24 };
  var NOTE = { ergonomie: 20, performance: 20, stabilite: 20, effets: 15, conception: 15, letchis: 10 };
  var NOMS = { ergonomie: 'Ergonomie des boutons', performance: 'Performance', stabilite: 'Stabilité', effets: 'Effets et sons', conception: 'Conception du jeu', letchis: 'Letchis' };

  var SEL_BOUTONS = 'button, a[href], [role="button"], .zone-interactive, input[type="button"], input[type="submit"], [data-kw-bouton]';
  var RE_PRINCIPAL = /\b(jouer|rejouer|valider|suivant|continuer|commencer|d[ée]marrer|ok|go|lancer|reprendre)\b/i;
  var RE_DESTRUCTIF = /\b(quitter|recommencer|supprimer|effacer|abandon|abandonner|r[ée]initialiser|menu|retour)\b/i;
  var RE_PRESSION = /derni[eè]re chance|offre limit[ée]e|ne rate pas|tu vas perdre|tu perds ta s[ée]rie|d[ée]p[êe]che[- ]toi ou|acheter|achat|payer|\d\s?€|pack payant|abonne[- ]toi maintenant/i;
  var SNIPPET_LETCHIS =
    "import { brancherLetchis } from './voisins/commun/letchis-jeu.js';\n" +
    "const lt = brancherLetchis({ jeu: '<id-du-jeu>', THREE, camera, taille: () => ({ W, H }),\n" +
    "                             boiteFin: document.querySelector('#fin .voile'), avant: document.querySelector('#fin .modes') });\n" +
    "// un letchi précieux : briserLetchi(THREE, scene, p, { ...lt.retourVersCompteur(p.z) })   (module letchi-precieux.js)\n" +
    "// à la fin de la partie : lt.envoyerPartie({ score, coupes, precieux, multi })";

  /* La liste des piliers d'un grand jeu Kwélafé. « poids » : ce que vaut le pilier dans la note de conception (15 en tout). */
  var PILIERS = [
    { id: 'modes',      nom: 'Deux modes : « Mi vé zoué trankil » et « Mi rode problèm »', poids: 3, conseil: 'Ajouter les deux modes : un mode doux pour jouer sans pression, un mode plus exigeant pour les joueurs qui veulent du défi.' },
    { id: 'pause',      nom: 'Pause et retour au menu', poids: 3, conseil: 'Ajouter un bouton Pause (et un retour au menu) : sur téléphone, on est interrompu tout le temps.' },
    { id: 'niveaux',    nom: 'Progression par niveaux', poids: 3, conseil: 'Ajouter une progression : des niveaux ou des vagues qui montent doucement en difficulté, pour donner envie de continuer.' },
    { id: 'record',     nom: 'Record visible', poids: 2, conseil: 'Afficher le meilleur score avant la partie : c\'est la première raison de rejouer.' },
    { id: 'defiDuJour', nom: 'Défi du jour', poids: 2, conseil: 'Ajouter un défi du jour : une raison de revenir demain, sans jamais mettre de pression.' },
    { id: 'meteo',      nom: 'Ambiance vivante (météo, jour et nuit)', poids: 1, conseil: 'Donner vie au décor avec KwFX : fx.meteo(\'alize\') ou fx.cielVivant(). Un décor qui bouge, ça fait un jeu premium.' },
    { id: 'album',      nom: 'Album / collection', poids: 1, conseil: 'Relier le jeu à l\'album : un objet à collectionner donne un but à long terme.' }
  ];

  /* ============================================================== petits outils */
  function arrondi(x, n) { var k = Math.pow(10, n == null ? 1 : n); return Math.round(x * k) / k; }
  function borne(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function moyenne(t) { var s = 0; for (var i = 0; i < t.length; i++) s += t[i]; return t.length ? s / t.length : 0; }
  function percentile(t, p) { if (!t.length) return 0; var c = Array.prototype.slice.call(t).sort(function (a, b) { return a - b; }); return c[Math.min(c.length - 1, Math.floor(c.length * p))]; }
  function essaye(f, defaut) { try { return f(); } catch (e) { return defaut; } }
  function chemin() { return (global.location && global.location.pathname) || ''; }
  /* un fichier est-il chargé par la page ? (balises script, mais aussi imports de modules, vus dans les ressources) */
  function charge(re) {
    return Array.prototype.some.call(doc.scripts, function (x) { return re.test(x.src || ''); }) ||
      essaye(function () { return global.performance.getEntriesByType('resource').some(function (e) { return re.test(e.name); }); }, false);
  }
  /* Chrome sans carte graphique (SwiftShader, llvmpipe) : les images par seconde ne disent rien d'un iPad */
  function renduLogiciel() {
    return essaye(function () {
      var c = doc.createElement('canvas'), gl = c.getContext('webgl') || c.getContext('experimental-webgl'); if (!gl) return false;
      var e = gl.getExtension('WEBGL_debug_renderer_info'); if (!e) return false;
      return /swiftshader|llvmpipe|software|mesa offscreen/i.test(String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)));
    }, false);
  }
  function jeuDepuisUrl() { var m = chemin().match(/jeux-3d\/([^\/]+)/) || chemin().match(/\/jeux\/([^\/?#]+)/); return m ? m[1] : ''; }

  /* ============================================================== la connaissance des autres jeux */
  function cat() { return global.KwFX_IAKWFX_CATALOGUE || { jeux: [], genere: null }; }
  function fiche(id) {
    if (!id) return null; var l = cat().jeux;
    for (var i = 0; i < l.length; i++) if (l[i].id === id || l[i].cle === id) return l[i];
    return null;
  }
  function partDesPublies(pilier) {
    var l = cat().jeux.filter(function (j) { return j.publie; });
    if (!l.length) return null;
    return l.filter(function (j) { return j[pilier]; }).length / l.length;
  }
  function comparer(id) {
    var f = fiche(id), jeux = cat().jeux, manque = [], autres = jeux.filter(function (j) { return j.publie && (!f || j.cle !== f.cle); });
    PILIERS.concat([{ id: 'letchis', nom: 'Letchis' }, { id: 'kwfx', nom: 'Moteur KwFX' }]).forEach(function (p) {
      var part = partDesPublies(p.id);
      if (f && !f[p.id]) manque.push({ pilier: p.id, nom: p.nom, partDesAutres: part == null ? null : Math.round(part * 100) });
    });
    return { jeu: f, manque: manque, autresPublies: autres.map(function (j) { return j.cle; }), genere: cat().genere };
  }

  /* ============================================================== la sonde : ce que le jeu fait vraiment */
  var sondeGlobale = null;
  function sonde() {
    if (sondeGlobale) return sondeGlobale;
    var S = sondeGlobale = { depuis: Date.now(), erreurs: [], ressources: [], contexteChape: 0, longues: 0, sons: 0, plays: [], restaurer: [] };
    function surErreur(e) {
      if (e && e.target && e.target !== global && e.target.tagName && /^(IMG|SCRIPT|LINK|AUDIO|SOURCE|VIDEO)$/.test(e.target.tagName)) { S.ressources.push(String(e.target.src || e.target.href || e.target.tagName)); return; }
      S.erreurs.push(String((e && (e.message || (e.error && e.error.message))) || 'erreur'));
    }
    function surRejet(e) { S.erreurs.push('promesse rejetée : ' + String(e && e.reason && (e.reason.message || e.reason))); }
    function surContexte() { S.contexteChape++; }
    if (global.addEventListener) {
      global.addEventListener('error', surErreur, true);
      global.addEventListener('unhandledrejection', surRejet);
      global.addEventListener('webglcontextlost', surContexte, true);
      S.restaurer.push(function () { global.removeEventListener('error', surErreur, true); global.removeEventListener('unhandledrejection', surRejet); global.removeEventListener('webglcontextlost', surContexte, true); });
    }
    // les sons réellement joués (fichiers audio et Web Audio)
    if (global.HTMLMediaElement && global.HTMLMediaElement.prototype.play) {
      var play0 = global.HTMLMediaElement.prototype.play;
      global.HTMLMediaElement.prototype.play = function () { S.sons++; return play0.apply(this, arguments); };
      S.restaurer.push(function () { global.HTMLMediaElement.prototype.play = play0; });
    }
    if (global.AudioBufferSourceNode && global.AudioBufferSourceNode.prototype.start) {
      var start0 = global.AudioBufferSourceNode.prototype.start;
      global.AudioBufferSourceNode.prototype.start = function () { S.sons++; return start0.apply(this, arguments); };
      S.restaurer.push(function () { global.AudioBufferSourceNode.prototype.start = start0; });
    }
    if (global.PerformanceObserver) essaye(function () {
      var po = new global.PerformanceObserver(function (l) { S.longues += l.getEntries().length; });
      po.observe({ entryTypes: ['longtask'] }); S.restaurer.push(function () { po.disconnect(); });
    });
    return S;
  }

  /* ============================================================== les boutons : mesurer */
  function visible(el) {
    var cs = global.getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05 || cs.pointerEvents === 'none') return false;
    var r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  }
  /* un bouton caché sous une fenêtre ou un voile ne peut pas être touché : il n'est pas un défaut tant que la fenêtre est là */
  function masque(el) {
    var r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x > global.innerWidth || y > global.innerHeight) return false;
    var p = doc.elementFromPoint(x, y);
    if (!p || el.contains(p) || p.contains(el)) return false;
    var v = voileDe(p); if (v && !v.contains(el)) return true;   // un bouton sous une fenêtre ouverte
    return !(p.closest && p.closest(SEL_BOUTONS));
  }
  /* le voile (fenêtre plein écran) qui contient cet élément, s'il y en a un */
  function voileDe(el) {
    for (var n = el; n && n !== doc.body && n !== doc.documentElement; n = n.parentElement) {
      var cs = global.getComputedStyle(n);
      if (cs.position === 'fixed') { var r = n.getBoundingClientRect(); if (r.width >= global.innerWidth * 0.9 && r.height >= global.innerHeight * 0.9) return n; }
    }
    return null;
  }
  /* un bouton dans une liste qui défile peut être hors de l'écran sans que ce soit un défaut */
  function dansDefilement(el) {
    var p = el.parentElement;
    while (p && p !== doc.body && p !== doc.documentElement) {
      var cs = global.getComputedStyle(p);
      if (/(auto|scroll)/.test(cs.overflowY + cs.overflowX) && (p.scrollHeight > p.clientHeight + 2 || p.scrollWidth > p.clientWidth + 2)) return true;
      p = p.parentElement;
    }
    return false;
  }
  function nomBouton(el) {
    var t = el.getAttribute('aria-label') || el.getAttribute('title') || (el.textContent || '').replace(/\s+/g, ' ').trim() || el.getAttribute('alt') || '';
    if (!t) { var im = el.querySelector && el.querySelector('img[alt]'); t = im ? im.getAttribute('alt') : ''; }
    return t || el.id || '';
  }
  function zoneSure() {
    var s = doc.createElement('div');
    s.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
    doc.body.appendChild(s); var cs = global.getComputedStyle(s);
    var z = { haut: parseFloat(cs.paddingTop) || 0, droite: parseFloat(cs.paddingRight) || 0, bas: parseFloat(cs.paddingBottom) || 0, gauche: parseFloat(cs.paddingLeft) || 0 };
    doc.body.removeChild(s); return z;
  }
  function recouvrement(a, b) {
    var w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (w <= 0 || h <= 0) return 0;
    return (w * h) / Math.min(a.width * a.height, b.width * b.height);
  }
  function ecart(a, b) {
    var dx = Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right)), dy = Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom));
    return Math.sqrt(dx * dx + dy * dy);
  }

  function scannerBoutons(opt) {
    opt = opt || {};
    var vw = global.innerWidth, vh = global.innerHeight, sure = zoneSure();
    var tactile = ('ontouchstart' in global) || (global.navigator && global.navigator.maxTouchPoints > 0);
    var bord = ERGO.bordMin, liste = [];
    var tous = Array.prototype.slice.call(doc.querySelectorAll(SEL_BOUTONS)).filter(function (el) { return !el.closest('#kwia-panneau, #kwia-puce, .kwia-contour') && visible(el) && !masque(el); });
    // enfants d'un bouton déjà pris : on ne garde que le parent
    tous = tous.filter(function (el) { var p = el.parentElement; while (p) { if (tous.indexOf(p) >= 0 && p.matches('button, a[href], [role="button"]')) return false; p = p.parentElement; } return true; });
    if (tous.length > 90) tous = tous.slice(0, 90);
    var pastille = doc.getElementById('ltPastille'), rp = pastille && pastille.offsetWidth ? pastille.getBoundingClientRect() : null;

    // un clavier ou une grille : au moins 8 boutons de même hauteur dans le même parent (comme les touches d'un clavier iPhone)
    var parents = [], touches = [];
    tous.forEach(function (el) { var i = parents.indexOf(el.parentElement); if (i < 0) { parents.push(el.parentElement); touches.push([el]); } else touches[i].push(el); });
    function enGroupe(el) { var i = parents.indexOf(el.parentElement), g = touches[i] || []; return g.length >= 8 && Math.abs(el.getBoundingClientRect().height - g[0].getBoundingClientRect().height) < 6; }
    tous.forEach(function (el) {
      var r = el.getBoundingClientRect(), nom = nomBouton(el), pb = [], cs = global.getComputedStyle(el);
      var b = { el: el, nom: nom || '(sans nom)', rect: { x: arrondi(r.left, 0), y: arrondi(r.top, 0), l: arrondi(r.width, 0), h: arrondi(r.height, 0) }, principal: RE_PRINCIPAL.test(nom), destructif: RE_DESTRUCTIF.test(nom), problemes: pb };
      // une zone de toucher agrandie par iakwfx compte : elle est invisible mais elle reçoit le doigt
      var exs = parseFloat(el.style.getPropertyValue('--kwia-ex')) || 0, eys = parseFloat(el.style.getPropertyValue('--kwia-ey')) || 0;
      var cote = Math.min(r.width + 2 * exs, r.height + 2 * eys);
      var touche = enGroupe(el);
      if (touche) { if (r.width < 24 || r.height < 36) pb.push({ code: 'petit', gravite: 'important', texte: 'Touche de ' + arrondi(r.width, 0) + ' × ' + arrondi(r.height, 0) + ' px : trop petite, même pour un clavier (24 × 36 px au moins).' }); }
      else if (cote < ERGO.cibleMin) pb.push({ code: 'petit', gravite: cote < 32 ? 'bloquant' : 'important', texte: 'Cible de ' + arrondi(r.width + 2 * exs, 0) + ' × ' + arrondi(r.height + 2 * eys, 0) + ' px : sous les ' + ERGO.cibleMin + ' px recommandés pour le doigt.' });
      var largeBarre = r.width > vw * 0.9, hautBarre = r.height > vh * 0.9;
      var dG = r.left - sure.gauche, dD = vw - sure.droite - r.right, dH = r.top - sure.haut, dB = vh - sure.bas - r.bottom;
      if ((r.left < -4 || r.right > vw + 4 || r.top < -4 || r.bottom > vh + 4) && !dansDefilement(el)) pb.push({ code: 'hors-ecran', gravite: 'important', texte: 'Le bouton dépasse de l\'écran.' });
      else if (!dansDefilement(el)) {
        if (!largeBarre && (dG < bord || dD < bord)) pb.push({ code: 'bord', gravite: 'important', texte: 'Trop près du bord latéral (' + arrondi(Math.min(dG, dD), 0) + ' px) : dans Apple Books, un toucher près du bord tourne la page.' });
        else if (!hautBarre && (dH < bord / 2 || dB < bord / 2)) pb.push({ code: 'bord', gravite: 'mineur', texte: 'Très près du bord haut ou bas (' + arrondi(Math.min(dH, dB), 0) + ' px) : zone de gestes du système.' });
      }
      if (nom === '' && !el.id) pb.push({ code: 'sans-nom', gravite: 'mineur', texte: 'Aucun nom (texte, aria-label ou title) : illisible pour un lecteur d\'écran.' });
      var fs = parseFloat(cs.fontSize) || 16;
      if ((el.textContent || '').trim() && fs < ERGO.texteMin) pb.push({ code: 'texte-petit', gravite: 'mineur', texte: 'Texte de ' + arrondi(fs, 0) + ' px : trop petit pour être lu sur un téléphone.' });
      if (tactile && b.principal && r.top + r.height / 2 < vh * 0.3 && vh > vw) pb.push({ code: 'pouce', gravite: 'mineur', texte: 'Bouton principal en haut de l\'écran : difficile à atteindre au pouce.' });
      if (rp && recouvrement(r, rp) > 0.08) pb.push({ code: 'sous-letchis', gravite: 'important', texte: 'Le bouton est sous la pastille des letchis.' });
      if (tactile && global.KwZones && !el.__kwZone) pb.push({ code: 'propage', gravite: 'mineur', texte: 'Le toucher peut se propager (page tournée dans Apple Books) : ajouter la zone-interactive.' });
      liste.push(b);
    });
    // entre deux boutons
    for (var i = 0; i < liste.length; i++) for (var j = i + 1; j < liste.length; j++) {
      var A = liste[i], B = liste[j];
      if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
      var ra = A.el.getBoundingClientRect(), rb = B.el.getBoundingClientRect(), rec = recouvrement(ra, rb);
      if (rec > 0.2) { A.problemes.push({ code: 'chevauche', gravite: 'important', texte: 'Chevauche « ' + B.nom + ' ».' }); B.problemes.push({ code: 'chevauche', gravite: 'important', texte: 'Chevauche « ' + A.nom + ' ».' }); }
      else if (rec === 0 && ecart(ra, rb) < ERGO.espaceMin && !(enGroupe(A.el) && enGroupe(B.el))) { A.problemes.push({ code: 'proche', gravite: 'mineur', texte: 'À moins de ' + ERGO.espaceMin + ' px de « ' + B.nom + ' » : risque de toucher le mauvais.' }); B.problemes.push({ code: 'proche', gravite: 'mineur', texte: 'À moins de ' + ERGO.espaceMin + ' px de « ' + A.nom + ' ».' }); }
      var dest = A.destructif && B.principal ? A : (B.destructif && A.principal ? B : null);
      if (dest && ecart(ra, rb) < ERGO.distanceDestructif && rec === 0) dest.problemes.push({ code: 'destructif-proche', gravite: 'important', texte: 'Bouton qui fait quitter ou recommencer collé au bouton principal : on risque de perdre sa partie.' });
    }
    var comptes = { bloquant: 0, important: 0, mineur: 0 }, tousPb = [];
    liste.forEach(function (b) { b.problemes.forEach(function (p) { comptes[p.gravite]++; tousPb.push({ bouton: b.nom, code: p.code, gravite: p.gravite, texte: p.texte }); }); });
    return { boutons: liste, comptes: comptes, problemes: tousPb, ecran: { l: vw, h: vh, sure: sure, tactile: !!tactile }, nombre: liste.length };
  }

  /* ============================================================== les boutons : corriger (jamais de risque pour le jeu) */
  var CSS_CIBLE = '.kwia-cible::after{content:"";position:absolute;left:calc(var(--kwia-ex,0px)*-1);right:calc(var(--kwia-ex,0px)*-1);top:calc(var(--kwia-ey,0px)*-1);bottom:calc(var(--kwia-ey,0px)*-1)}';
  function corrigerBoutons() {
    if (!doc.getElementById('kwia-css')) { var st = doc.createElement('style'); st.id = 'kwia-css'; st.textContent = CSS_CIBLE; doc.head.appendChild(st); }
    var avant = scannerBoutons(), faits = [];
    if (global.KwZones && global.KwZones.proteger) { essaye(function () { global.KwZones.proteger(doc); faits.push('Zones de toucher protégées (la page ne tourne plus dans Apple Books).'); }); }
    avant.boutons.forEach(function (b) {
      var el = b.el, cs = global.getComputedStyle(el), r = el.getBoundingClientRect(), vide = /^(INPUT|IMG|BR|HR)$/.test(el.tagName);
      b.problemes.forEach(function (p) {
        if (p.code === 'sans-nom' && el.id) { el.setAttribute('aria-label', el.id.replace(/[-_]/g, ' ')); faits.push('Nom donné à #' + el.id); }
        if (p.code === 'petit' && !vide) {
          var ex = Math.max(0, (ERGO.cibleMin - r.width) / 2), ey = Math.max(0, (ERGO.cibleMin - r.height) / 2);
          // on ne mord jamais sur le voisin : l'agrandissement reste dans la moitié de l'espace libre
          avant.boutons.forEach(function (o) {
            if (o === b || o.el.contains(el) || el.contains(o.el)) return;
            var ro = o.el.getBoundingClientRect(), e = ecart(r, ro);
            if (e < ERGO.cibleMin) { var m = Math.max(0, e / 2); ex = Math.min(ex, m); ey = Math.min(ey, m); }
          });
          if (ex > 0.5 || ey > 0.5) {
            if (cs.position === 'static') el.style.position = 'relative';
            el.style.setProperty('--kwia-ex', arrondi(ex, 1) + 'px'); el.style.setProperty('--kwia-ey', arrondi(ey, 1) + 'px'); el.classList.add('kwia-cible');
            faits.push('Zone de toucher de « ' + b.nom + ' » agrandie de ' + arrondi(ex, 0) + ' × ' + arrondi(ey, 0) + ' px (invisible).');
          }
        }
        if (p.code === 'bord' && (cs.position === 'fixed' || cs.position === 'absolute')) {
          [['left', r.left - ERGO.bordMin], ['right', global.innerWidth - r.right - ERGO.bordMin]].forEach(function (c) {
            var manque = -c[1]; if (manque <= 0.5 || r.width > global.innerWidth * 0.9) return;
            var v = cs[c[0]]; if (!/px$/.test(v)) return;
            el.style[c[0]] = (parseFloat(v) + manque) + 'px'; faits.push('« ' + b.nom + ' » éloigné du bord ' + (c[0] === 'left' ? 'gauche' : 'droit') + ' de ' + arrondi(manque, 0) + ' px.');
          });
        }
      });
    });
    var apres = scannerBoutons();
    return { corriges: faits, avant: avant.comptes, apres: apres.comptes, restants: apres.problemes.filter(function (p) { return p.gravite !== 'mineur'; }) };
  }

  /* ============================================================== les letchis, les piliers */
  function detecterLetchis(opt, f) {
    var preuves = [], niveau = 'absent';
    if (doc.getElementById('ltPastille')) { niveau = 'branche'; preuves.push('pastille des letchis à l\'écran'); }
    if (essaye(function () { return global.performance.getEntriesByType('resource').some(function (e) { return /api\/letchis/.test(e.name); }); }, false)) { niveau = 'branche'; preuves.push('envoi au serveur des letchis'); }
    if (niveau !== 'branche') {
      if (opt.letchis === true) { niveau = 'present'; preuves.push('déclaré par le jeu'); }
      if (doc.querySelector('[data-letchi], .letchi, img[src*="letchi"]')) { niveau = 'present'; preuves.push('un letchi est dessiné'); }
      if (charge(/letchi/)) { niveau = 'present'; preuves.push('script des letchis chargé'); }
      if (f && f.letchis) { niveau = 'present'; preuves.push('le code du jeu utilise les letchis (catalogue)'); }
    }
    return { niveau: niveau, preuves: preuves };
  }
  function detecterPiliers(opt, f) {
    var texte = ((doc.body && doc.body.innerText) || '').toLowerCase(), declare = opt.fiche || {}, r = {};
    var motifs = { modes: /trankil|probl[eè]m/, record: /record|meilleur/, defiDuJour: /d[ée]fi du jour/, pause: /pause/, niveaux: /niveau|vague|saison|level/, meteo: /m[ée]t[ée]o|pluie|orage|vent/, album: /album/ };
    PILIERS.forEach(function (p) {
      var sources = [];
      if (declare[p.id]) sources.push('déclaré');
      if (motifs[p.id] && motifs[p.id].test(texte)) sources.push('visible à l\'écran');
      if (f && f[p.id]) sources.push('code du jeu');
      r[p.id] = { present: sources.length > 0, sources: sources };
    });
    return r;
  }

  /* ============================================================== l'IA */
  function IAKWFX(fx, opt) {
    this.fx = fx || null; this.opt = opt || {}; this.id = this.opt.jeu || jeuDepuisUrl();
    this.S = sonde(); this.t0 = Date.now(); this.dts = []; this.tas = [];
    this.evts = {}; this.nEvts = 0; this.nJoue = 0; this.appliques = []; this._pan = null; this._mort = false; this._lie = null;
    var moi = this;
    this._lier();
    if (this.opt.observer !== false) this._boucle();
    if (this.opt.corriger) { global.setTimeout(function () { if (!moi._mort) essaye(corrigerBoutons); }, 1200); }
    if (/[?&](iakwfx|maitre)=1/.test(global.location && global.location.search || '') || essaye(function () { return global.localStorage.getItem('kwfx-iakwfx') === '1' || global.localStorage.getItem('kwfx-maitre') === '1'; }, false)) {
      global.setTimeout(function () { if (!moi._mort) moi.panneau(); }, 1500);
    }
  }
  var P = IAKWFX.prototype;
  P.version = VERSION;

  /* le moteur KwFX du jeu : celui qu'on m'a donné, ou le dernier créé (quand je suis chargée avec ?iakwfx=1) */
  P._fx = function () { return this.fx || KwFX._derniere || null; };
  /* j'écoute les événements et les sons que le jeu envoie à KwFX, sans rien changer à leur comportement */
  P._lier = function () {
    var fx = this._fx(), moi = this; if (!fx || this._lie === fx) return;
    var ev0 = fx.evenement, jo0 = fx.joue, fp0 = fx.finPartie;
    if (typeof ev0 === 'function') fx.evenement = function (type, d) { moi.evts[type] = (moi.evts[type] || 0) + 1; moi.nEvts++; var r = ev0.apply(fx, arguments); moi._emettre('evenement', type, d, r); return r; };
    if (typeof jo0 === 'function') fx.joue = function (nom, d) { moi.nJoue++; var r = jo0.apply(fx, arguments); moi._emettre('joue', nom, d, r); return r; };
    if (typeof fp0 === 'function') fx.finPartie = function (score) { var r = fp0.apply(fx, arguments); moi._emettre('finPartie', score, null, r); return r; };
    this._lie = fx;
    this._retour = function () { if (typeof ev0 === 'function') fx.evenement = ev0; if (typeof jo0 === 'function') fx.joue = jo0; if (typeof fp0 === 'function') fx.finPartie = fp0; };
  };
  /* v1.1 : des abonnés écoutent ce que le jeu envoie à KwFX (evenement, joue, finPartie), sans jamais le gêner */
  P.abonner = function (fn) {
    var l = this._abonnes || (this._abonnes = []); l.push(fn);
    return function () { var i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); };
  };
  P._emettre = function (genre, a, b, c) {
    var l = this._abonnes; if (!l || !l.length) return;
    for (var i = 0; i < l.length; i++) { try { l[i](genre, a, b, c); } catch (e) { /* un abonné ne casse jamais le jeu */ } }
  };

  /* l'observation : images par seconde et mémoire, très légère */
  P._boucle = function () {
    var moi = this, dernier = 0, derniereMem = 0;
    function image(t) {
      if (moi._mort) return;
      if (dernier) { var d = t - dernier; if (d > 0 && d < 1000 && !doc.hidden) { moi.dts.push(d); if (moi.dts.length > 3600) moi.dts.shift(); } }
      dernier = t;
      if (!moi._lie && (image.n = (image.n || 0) + 1) % 60 === 0) moi._lier();
      if (t - derniereMem > 2000) { derniereMem = t; var m = global.performance && global.performance.memory; if (m) { moi.tas.push(m.usedJSHeapSize / 1048576); if (moi.tas.length > 120) moi.tas.shift(); } }
      global.requestAnimationFrame(image);
    }
    global.requestAnimationFrame(image);
  };
  P.detruire = function () { this._mort = true; if (this._retour) this._retour(); if (this._pan) this._pan.remove(); };

  /* la mesure de performance et de stabilité */
  P.mesures = function () {
    var d = this.dts, n = d.length, S = this.S, fps = n ? 1000 / moyenne(d) : 0;
    var lourdes = d.filter(function (x) { return x > 33.4; }).length, tres = d.filter(function (x) { return x > 100; }).length;
    var tas = this.tas, croissance = tas.length >= 4 ? tas[tas.length - 1] - tas[0] : 0;
    var canvases = Array.prototype.map.call(doc.querySelectorAll('canvas'), function (c) { return { l: c.width, h: c.height, px: c.width * c.height }; });
    var info = this.opt.renderer && this.opt.renderer.info ? { appels: this.opt.renderer.info.render.calls, triangles: this.opt.renderer.info.render.triangles, textures: this.opt.renderer.info.memory.textures, geometries: this.opt.renderer.info.memory.geometries } : null;
    var fxm = this._fx(), diag = fxm && typeof fxm.diagnostic === 'function' ? essaye(function () { return fxm.diagnostic(); }, null) : null;
    return {
      images: n, secondes: arrondi(n ? d.reduce(function (a, b) { return a + b; }, 0) / 1000 : 0, 1), fps: arrondi(fps, 1), p95ms: arrondi(percentile(d, 0.95), 1), piresMs: arrondi(n ? Math.max.apply(null, d) : 0, 0),
      partSaccades: n ? lourdes / n : 0, tresLongues: tres, tachesLongues: S.longues,
      memoireMo: tas.length ? arrondi(tas[tas.length - 1], 1) : null, croissanceMo: arrondi(croissance, 1),
      noeudsDom: doc.getElementsByTagName('*').length, logiciel: renduLogiciel(), canvas: canvases, pixelsCanvas: canvases.reduce(function (a, c) { return a + c.px; }, 0), renderer: info, kwfx: diag,
      erreurs: S.erreurs.slice(-8), nbErreurs: S.erreurs.length, ressourcesIntrouvables: S.ressources.slice(-8), nbRessources: S.ressources.length, contexteWebglPerdu: S.contexteChape
    };
  };

  /* la note, catégorie par catégorie */
  P._notes = function () {
    var o = this.opt, f = fiche(this.id), M = this.mesures(), E = scannerBoutons(), bloq = [], cons = [], fx = this._fx();
    function conseil(prio, cat, texte, moyen) { cons.push({ priorite: prio, categorie: cat, texte: texte, moyen: moyen || null }); }
    function bloquant(texte) { bloq.push(texte); }
    var notes = {}, details = {}, enCours = M.images < 60 || M.secondes < 3 || M.logiciel;

    /* 1. ergonomie */
    var pe = E.comptes.bloquant * 6 + Math.min(12, E.comptes.important * 3) + Math.min(6, E.comptes.mineur);
    notes.ergonomie = borne(NOTE.ergonomie - pe, 0, NOTE.ergonomie);
    if (E.comptes.bloquant) { bloquant('Bouton trop petit pour être touché sans se tromper (moins de 32 px).'); }
    E.problemes.slice(0, 12).forEach(function (p) { conseil(p.gravite === 'mineur' ? 3 : 2, 'ergonomie', '« ' + p.bouton + ' » : ' + p.texte, 'iakwfx.corrigerBoutons()'); });
    if (E.nombre > 14) { notes.ergonomie = Math.max(0, notes.ergonomie - 2); conseil(2, 'ergonomie', E.nombre + ' boutons à l\'écran en même temps : c\'est trop. Regrouper ou cacher les réglages derrière un seul bouton.'); }
    if (global.KwZones === undefined && !doc.querySelector('.zone-interactive') && !charge(/zones-interactives|\/kwelafe\.js/) && E.ecran.tactile && E.nombre) conseil(3, 'ergonomie', 'zones-interactives.js n\'est pas chargé : les touchers peuvent tourner la page dans Apple Books.', "<script src=\"./voisins/commun/zones-interactives.js\">");
    details.ergonomie = { boutons: E.nombre, problemes: E.comptes };

    /* 2. performance */
    var pp = 0;
    if (M.logiciel) conseil(3, 'performance', 'Mesure faite sans carte graphique : les images par seconde ne sont pas fiables. Refaire la mesure sur un iPad ou un iPhone (?iakwfx=1).');
    if (M.images >= 15 && !M.logiciel) {
      if (M.fps < 30) { pp += 20; bloquant('Moins de 30 images par seconde (' + M.fps + ') : le jeu n\'est pas fluide.'); }
      else if (M.fps < 40) pp += 12; else if (M.fps < 50) pp += 6; else if (M.fps < 55) pp += 2;
      if (M.p95ms > 50) pp += 6; else if (M.p95ms > 33) pp += 3;
      if (M.partSaccades > 0.05) pp += 4; if (M.tachesLongues > 8) pp += 3;
    }
    if (M.renderer) {
      var mobile = E.ecran.tactile;
      if (M.renderer.appels > (mobile ? 150 : 300)) { pp += 4; conseil(2, 'performance', M.renderer.appels + ' appels de dessin par image : regrouper les objets identiques (InstancedMesh) ou fusionner les géométries.'); }
      if (M.renderer.triangles > (mobile ? 800000 : 2000000)) { pp += 4; conseil(2, 'performance', Math.round(M.renderer.triangles / 1000) + ' 000 triangles par image : alléger les modèles ou utiliser des niveaux de détail.'); }
      if (M.renderer.textures > 96) { pp += 2; conseil(3, 'performance', M.renderer.textures + ' textures en mémoire : compresser ou regrouper en atlas.'); }
    }
    if (M.pixelsCanvas > 8000000) { pp += 3; conseil(2, 'performance', 'Le dessin fait ' + Math.round(M.pixelsCanvas / 1e6) + ' millions de pixels : limiter la résolution (dprMax 1,5 sur téléphone).', "KwFX.init({ dprMax: 1.5 })"); }
    if (M.noeudsDom > 3000) { pp += 2; conseil(3, 'performance', M.noeudsDom + ' éléments dans la page : en retirer ou les recycler.'); }
    if (M.images >= 15 && !M.logiciel && M.fps < 55) conseil(M.fps < 40 ? 1 : 2, 'performance', 'Seulement ' + M.fps + ' images par seconde (les 5 % pires images durent ' + M.p95ms + ' ms). Viser 60.', 'fx.particules.qualite plus bas, moins de lumières, moins de particules');
    notes.performance = borne(NOTE.performance - pp, 0, NOTE.performance);
    details.performance = { fps: M.fps, p95ms: M.p95ms, saccades: arrondi(M.partSaccades * 100, 1) + ' %', mesure: enCours ? 'trop courte' : 'ok' };

    /* 3. stabilité */
    var ps = 0;
    if (M.nbErreurs) { ps += Math.min(15, M.nbErreurs * 5); bloquant(M.nbErreurs + ' erreur(s) JavaScript : ' + M.erreurs[0]); }
    if (M.nbRessources) { ps += Math.min(6, M.nbRessources * 2); conseil(1, 'stabilité', 'Fichier(s) introuvable(s) : ' + M.ressourcesIntrouvables.slice(0, 3).join(', ')); }
    if (M.contexteWebglPerdu) { ps += 10; bloquant('Le contexte WebGL a été perdu : le jeu doit savoir se rétablir (voir performances.js).'); }
    if (M.croissanceMo > 40 && M.secondes > 10) { ps += 5; conseil(2, 'stabilité', 'La mémoire a augmenté de ' + M.croissanceMo + ' Mo pendant la partie : fuite probable. Libérer (dispose) les géométries, textures et écouteurs.'); }
    if (!global.KwPerf && !charge(/performances\.js/) && !o.performances) conseil(3, 'stabilité', 'Le gestionnaire de performances commun n\'est pas détecté (pause en arrière-plan, reprise après verrouillage, perte WebGL).', 'commun/performances.js');
    notes.stabilite = borne(NOTE.stabilite - ps, 0, NOTE.stabilite);
    details.stabilite = { erreurs: M.nbErreurs, ressources: M.nbRessources, contexteWebglPerdu: M.contexteWebglPerdu, croissanceMo: M.croissanceMo };

    /* 4. effets et sons */
    var types = Object.keys(this.evts), sonsJoues = this.S.sons + this.nJoue, pf = 0;
    if (fx) pf += 4; else { bloquant('KwFX n\'est pas utilisé : tous les jeux Kwélafé passent par le moteur KwFX.'); conseil(1, 'effets', 'Brancher le moteur KwFX.', "const fx = KwFX.init({ theme: 'reunion', public: 'enfant', mode: 'trankil', support: 'web' })"); }
    pf += types.length >= 4 ? 4 : types.length >= 2 ? 2 : types.length === 1 ? 1 : 0;
    if (types.length < 4 && fx) conseil(3, 'effets', types.length ? 'Seulement ' + types.length + ' type(s) d\'événement joué(s) (' + types.join(', ') + ') : ajouter niveau, victoire, record, presque, pepite.' : 'Aucun événement envoyé à KwFX pendant l\'observation : joue une partie, ou envoie bonne, erreur, niveau, victoire.', "fx.evenement('niveau')");
    pf += sonsJoues > 0 ? 4 : (f && f.sons ? 3 : 0);
    if (!sonsJoues && !(f && f.sons)) conseil(2, 'effets', 'Aucun son détecté. Un jeu premium sonne : bruitage de réussite, d\'erreur, de victoire.', "fx.joue('...')  (sonothèque KwFX)");
    var pil = detecterPiliers(o, f);
    pf += pil.meteo.present ? 3 : 0;
    if (!pil.meteo.present) conseil(3, 'effets', 'Pas d\'ambiance vivante : ajouter vent, nuages ou lumière du soir avec KwFX.', "ia.appliquer(['ambiance'])");
    notes.effets = borne(pf, 0, NOTE.effets);
    details.effets = { evenements: this.evts, sons: sonsJoues };

    /* 5. conception */
    var pc = 0, manquants = [];
    PILIERS.forEach(function (p) {
      if (pil[p.id].present) pc += p.poids;
      else { manquants.push(p); var part = partDesPublies(p.id); conseil(part != null && part >= 0.6 ? 2 : 3, 'conception', p.conseil + (part != null ? ' (' + Math.round(part * 100) + ' % des jeux publiés l\'ont)' : ''), null); }
    });
    var texteEcran = ((doc.body && doc.body.innerText) || ''), pression = texteEcran.match(RE_PRESSION);
    if (pression) { pc = Math.max(0, pc - 4); bloquant('Texte à retirer : « ' + pression[0] + ' ». Aucun achat caché, aucune pression, jamais de culpabilité.'); conseil(1, 'conception', 'Retirer « ' + pression[0] + ' » : pas d\'achats, pas de minuteur qui culpabilise, pas de message de pression.'); }
    notes.conception = borne(pc, 0, NOTE.conception);
    details.conception = { piliers: pil, manquants: manquants.map(function (p) { return p.id; }) };

    /* 6. letchis */
    var L = detecterLetchis(o, f);
    notes.letchis = L.niveau === 'branche' ? NOTE.letchis : L.niveau === 'present' ? 7 : 0;
    if (L.niveau === 'absent') { bloquant('Pas de letchi dans le jeu : le letchi est l\'objet commun à tous les jeux Kwélafé.'); conseil(1, 'letchis', 'Mettre le letchi dans le jeu (pastille, letchi précieux, gains en fin de partie).', SNIPPET_LETCHIS.replace('<id-du-jeu>', this.id || 'mon-jeu')); }
    else if (L.niveau === 'present') conseil(2, 'letchis', 'Le letchi est présent mais pas relié au système de jetons : brancher la pastille, le letchi précieux et l\'envoi de la partie.', SNIPPET_LETCHIS.replace('<id-du-jeu>', this.id || 'mon-jeu'));
    details.letchis = L;

    cons.sort(function (a, b) { return a.priorite - b.priorite; });
    return { notes: notes, details: details, bloquants: bloq, conseils: cons, mesures: M, ergonomie: E, enCours: enCours, fiche: f };
  };

  /* le rapport complet */
  P.rapport = function () {
    var N = this._notes(), total = 0, k;
    for (k in N.notes) total += N.notes[k];
    total = Math.round(total);
    var verdict = N.bloquants.length ? 'REFUSÉ' : total >= SEUIL_AAA ? 'AAA' : total >= 75 ? 'PRESQUE' : 'À RETRAVAILLER';
    if (N.enCours && verdict === 'AAA') verdict = 'À CONFIRMER';
    var plan = N.conseils.slice(0, 14).map(function (c, i) { return { n: i + 1, priorite: c.priorite === 1 ? 'critique' : c.priorite === 2 ? 'important' : 'amélioration', categorie: c.categorie, action: c.texte, moyen: c.moyen }; });
    return {
      iakwfx: VERSION, jeu: this.id || null, date: new Date().toISOString(), total: total, sur: 100, verdict: verdict, seuilAAA: SEUIL_AAA,
      notes: Object.keys(N.notes).map(function (c) { return { categorie: c, nom: NOMS[c], note: arrondi(N.notes[c], 1), sur: NOTE[c] }; }),
      bloquants: N.bloquants, conseils: N.conseils, plan: plan, mesures: N.mesures, boutons: { nombre: N.ergonomie.nombre, problemes: N.ergonomie.problemes, ecran: N.ergonomie.ecran }, details: N.details,
      autresJeux: comparer(this.id), mesureTropCourte: N.enCours
    };
  };

  /* l'audit : observe encore un peu si besoin, puis rend le rapport */
  P.auditer = function (o) {
    var moi = this, duree = o && o.duree != null ? o.duree : 4000, reste = Math.max(0, duree - (Date.now() - this.t0));
    return new Promise(function (ok) { global.setTimeout(function () { ok(moi.rapport()); }, reste); });
  };
  /* la porte AAA : rien ne sort si elle est fermée */
  P.porte = function (o) {
    return this.auditer({ duree: (o && o.duree) || 8000 }).then(function (r) {
      var pb = r.bloquants.length, ok = r.verdict === 'AAA';
      var message = ok ? 'AAA : ' + r.total + '/100, la porte est ouverte.' : (pb ? 'Porte fermée : ' + pb + ' point(s) bloquant(s) — ' + r.bloquants.join(' · ') : 'Porte fermée : ' + r.total + '/100, il faut au moins ' + SEUIL_AAA + '.');
      return { ok: ok, verdict: r.verdict, total: r.total, bloquants: r.bloquants, message: message, rapport: r };
    });
  };
  P.corrigerBoutons = function () { return corrigerBoutons(); };
  P.boutons = function () { var E = scannerBoutons(); return { nombre: E.nombre, comptes: E.comptes, problemes: E.problemes, ecran: E.ecran }; };
  P.comparer = function () { return comparer(this.id); };

  /* utiliser KwFX pour ajouter des effets, des options : seulement des choses sûres et réversibles */
  P.effetsRecommandes = function () {
    var fx = this._fx(), f = fiche(this.id), pil = detecterPiliers(this.opt, f), liste = [];
    liste.push({ id: 'brillanceBoutons', texte: 'Un éclat discret sur les boutons principaux (fx.brillance).', utile: !!(fx && fx.brillance) });
    liste.push({ id: 'apparitionHud', texte: 'Les boutons apparaissent en rebondissant (fx.apparait).', utile: !!(fx && fx.apparait) });
    liste.push({ id: 'ambiance', texte: 'Un alizé léger sur le décor (fx.meteo).', utile: !!(fx && fx.meteo) && !pil.meteo.present });
    liste.push({ id: 'etalonnage', texte: 'Un étalonnage « péi » doux avec une vignette légère et un peu de grain (KwFX v5.2, fx.rendu2d).', utile: !!(fx && (fx.rendu2d || (global.KwFX && global.KwFX.v5))) && !(fx && fx._rendu2d) });
    return liste;
  };
  P.appliquer = function (ids) {
    var fx = this._fx(), faits = [], saute = [];
    if (!fx) return { faits: faits, saute: ['KwFX absent'] };
    (ids || this.effetsRecommandes().filter(function (e) { return e.utile; }).map(function (e) { return e.id; })).forEach(function (id) {
      var ok = essaye(function () {
        if (id === 'brillanceBoutons' && fx.brillance) { var n = 0; Array.prototype.forEach.call(doc.querySelectorAll(SEL_BOUTONS), function (el) { if (RE_PRINCIPAL.test(nomBouton(el)) && visible(el) && !el.closest('#kwia-panneau') && n < 4) { fx.brillance(el); n++; } }); return n > 0; }
        if (id === 'apparitionHud' && fx.apparait) { var m = 0; Array.prototype.forEach.call(doc.querySelectorAll('button, [role="button"]'), function (el) { if (visible(el) && !el.closest('#kwia-panneau, #kwia-puce') && m < 6) { fx.apparait(el, 'rebond'); m++; } }); return m > 0; }
        if (id === 'ambiance' && fx.meteo) { fx.meteo('alize', { force: 0.35 }); return true; }
        if (id === 'etalonnage') {
          var poser = function () { if (fx.rendu2d && !fx._rendu2d) fx.rendu2d({ etalonnage: 'pei', vignette: 0.2, grain: 0.03 }); };
          if (fx.rendu2d) { poser(); return true; }
          if (global.KwFX && global.KwFX.v5) { global.KwFX.v5(['rendu']).then(poser); return true; }
          return false;
        }
        return false;
      }, false);
      (ok ? faits : saute).push(id);
    });
    this.appliques = this.appliques.concat(faits);
    return { faits: faits, saute: saute };
  };

  /* un texte lisible pour l'éditeur */
  P.texte = function (r) {
    r = r || this.rapport();
    var l = ['iakwfx — ' + (r.jeu || 'jeu') + ' : ' + r.total + '/100 · ' + r.verdict];
    r.notes.forEach(function (n) { l.push('  ' + n.nom + ' : ' + n.note + '/' + n.sur); });
    if (r.bloquants.length) { l.push('', 'BLOQUANTS'); r.bloquants.forEach(function (b) { l.push('  ✗ ' + b); }); }
    if (r.plan.length) { l.push('', 'PLAN'); r.plan.forEach(function (p) { l.push('  ' + p.n + '. [' + p.priorite + '] ' + p.action); }); }
    if (r.mesureTropCourte) l.push('', '(mesure de fluidité encore trop courte : jouer quelques secondes de plus)');
    return l.join('\n');
  };

  /* ============================================================== le tableau de bord (sur demande de l'éditeur seulement) */
  var CSS_PANNEAU =
    '#kwia-puce{position:fixed;z-index:2147483000;left:max(24px,env(safe-area-inset-left));bottom:max(24px,env(safe-area-inset-bottom));width:48px;height:48px;border-radius:50%;border:2px solid #fff;background:#1c3f94;color:#fff;font:800 14px/1 system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;padding:0;cursor:pointer}' +
    '#kwia-puce.aaa{background:#1f8a3a}#kwia-puce.non{background:#b3261e}' +
    '#kwia-panneau{position:fixed;z-index:2147483001;left:max(24px,env(safe-area-inset-left));right:max(24px,env(safe-area-inset-right));bottom:84px;max-height:68vh;overflow:auto;max-width:460px;background:rgba(14,18,34,.96);color:#fff;border:1.5px solid rgba(255,255,255,.3);border-radius:18px;padding:14px 16px;font:500 13.5px/1.4 system-ui,sans-serif;box-shadow:0 10px 36px rgba(0,0,0,.55)}' +
    '#kwia-panneau h3{margin:0 0 6px;font:800 17px/1.2 system-ui,sans-serif}#kwia-panneau .gros{font:800 34px/1 system-ui,sans-serif}' +
    '#kwia-panneau .ligne{display:flex;justify-content:space-between;gap:10px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,.1)}' +
    '#kwia-panneau .bloq{color:#ff9d94;margin:3px 0}#kwia-panneau .plan{margin:4px 0;padding-left:2px}' +
    '#kwia-panneau button{min-height:44px;min-width:44px;margin:8px 8px 0 0;padding:0 14px;border-radius:12px;border:1.5px solid rgba(255,255,255,.4);background:#1c3f94;color:#fff;font:700 14px system-ui,sans-serif}' +
    '.kwia-contour{position:fixed;z-index:2147482999;pointer-events:none;border:2px dashed #ff5a4a;border-radius:8px;box-sizing:border-box}.kwia-contour.imp{border-color:#ffb02e}.kwia-contour.min{border-color:#f4e04a}';
  P.panneau = function () {
    var moi = this; if (!doc.body) return this;
    if (!doc.getElementById('kwia-css-panneau')) { var st = doc.createElement('style'); st.id = 'kwia-css-panneau'; st.textContent = CSS_PANNEAU; doc.head.appendChild(st); }
    var puce = doc.getElementById('kwia-puce');
    if (!puce) { puce = doc.createElement('button'); puce.id = 'kwia-puce'; puce.type = 'button'; puce.setAttribute('aria-label', 'Ouvrir iakwfx'); puce.textContent = 'IA'; doc.body.appendChild(puce); puce.addEventListener('click', function () { moi._ouvrir(); }); }
    this._puce = puce; this._rafraichirPuce();
    if (!this._timerPuce) this._timerPuce = global.setInterval(function () { if (!moi._mort) moi._rafraichirPuce(); }, 5000);
    return this;
  };
  P._rafraichirPuce = function () { var r = this.rapport(); this._puce.textContent = r.total; this._puce.className = r.verdict === 'AAA' ? 'aaa' : r.bloquants.length ? 'non' : ''; };
  P._ouvrir = function () {
    var moi = this, ex = doc.getElementById('kwia-panneau'); if (ex) { ex.remove(); this._contours(false); this._pan = null; return; }
    var r = this.rapport(), p = doc.createElement('div'); p.id = 'kwia-panneau'; this._pan = p;
    var h = '<h3>iakwfx · ' + (r.jeu || 'jeu') + '</h3><div class="gros">' + r.total + '<small style="font-size:15px"> / 100 · ' + r.verdict + '</small></div>';
    h += '<button type="button" data-a="boutons">Corriger les boutons</button><button type="button" data-a="effets">Ajouter des effets</button><button type="button" data-a="copier">Copier</button>' + (API.maitre ? '<button type="button" data-a="maitre">Maître de jeu</button>' : '') + (API.oeuvre ? '<button type="button" data-a="oeuvre">Maître d\'œuvre</button>' : '') + '<button type="button" data-a="fermer">Fermer</button><div style="height:8px"></div>';
    r.notes.forEach(function (n) { h += '<div class="ligne"><span>' + n.nom + '</span><b>' + n.note + ' / ' + n.sur + '</b></div>'; });
    if (r.bloquants.length) { h += '<h3 style="margin-top:10px">Bloquants</h3>'; r.bloquants.forEach(function (b) { h += '<div class="bloq">✗ ' + b.replace(/</g, '&lt;') + '</div>'; }); }
    if (r.plan.length) { h += '<h3 style="margin-top:10px">Plan</h3>'; r.plan.slice(0, 8).forEach(function (q) { h += '<div class="plan"><b>' + q.n + '.</b> [' + q.priorite + '] ' + q.action.replace(/</g, '&lt;') + '</div>'; }); }
    if (r.mesureTropCourte) h += '<div class="plan" style="opacity:.8">Mesure encore courte : joue quelques secondes de plus.</div>';
    if (this._maitre && this._maitre.html) h += this._maitre.html();
    p.innerHTML = h; doc.body.appendChild(p); this._contours(true);
    p.addEventListener('click', function (e) {
      var a = e.target && e.target.getAttribute && e.target.getAttribute('data-a'); if (!a) return;
      if (a === 'boutons') { var c = moi.corrigerBoutons(); if (global.console) console.log('iakwfx', c); moi._ouvrir(); moi._ouvrir(); }
      if (a === 'effets') { console.log('iakwfx', moi.appliquer()); }
      if (a === 'maitre') { moi.maitre({ auto: true }); moi._ouvrir(); moi._ouvrir(); }
      if (a === 'oeuvre') { var oe = moi.oeuvre({}); oe.mesurer().then(function () { oe.chaine.tout(); moi._ouvrir(); moi._ouvrir(); if (global.console) console.log(oe.texte()); }); }
      if (a === 'copier') essaye(function () { global.navigator.clipboard.writeText(moi.texte(r)); });
      if (a === 'fermer') moi._ouvrir();
    });
  };
  P._contours = function (on) {
    Array.prototype.forEach.call(doc.querySelectorAll('.kwia-contour'), function (n) { n.remove(); });
    if (!on) return;
    scannerBoutons().boutons.forEach(function (b) {
      if (!b.problemes.length) return;
      var r = b.el.getBoundingClientRect(), g = b.problemes.some(function (p) { return p.gravite === 'bloquant'; }) ? '' : b.problemes.some(function (p) { return p.gravite === 'important'; }) ? ' imp' : ' min';
      var c = doc.createElement('div'); c.className = 'kwia-contour' + g; c.style.cssText = 'left:' + (r.left - 3) + 'px;top:' + (r.top - 3) + 'px;width:' + (r.width + 6) + 'px;height:' + (r.height + 6) + 'px';
      doc.body.appendChild(c);
    });
  };

  /* ============================================================== branchement à KwFX */
  function creer(fx, opt) { return new IAKWFX(fx, opt); }
  var API = {
    version: VERSION, seuilAAA: SEUIL_AAA, ergonomie: ERGO, piliers: PILIERS.map(function (p) { return { id: p.id, nom: p.nom, poids: p.poids }; }),
    creer: creer,
    auditer: function (opt) { var ia = creer(null, opt || {}); return ia.auditer(opt).then(function (r) { ia.detruire(); return r; }); },
    porte: function (opt) { var ia = creer(null, opt || {}); return ia.porte(opt).then(function (p) { ia.detruire(); return p; }); },
    boutons: function () { var E = scannerBoutons(); return { nombre: E.nombre, comptes: E.comptes, problemes: E.problemes, ecran: E.ecran }; },
    corrigerBoutons: corrigerBoutons,
    catalogue: cat, jeu: fiche, comparer: comparer,
    snippetLetchis: function (id) { return SNIPPET_LETCHIS.replace('<id-du-jeu>', id || 'mon-jeu'); }
  };
  API.PROTO = P;
  API.outils = { arrondi: arrondi, borne: borne, moyenne: moyenne, percentile: percentile, essaye: essaye, visible: visible, nomBouton: nomBouton, jeuDepuisUrl: jeuDepuisUrl, fiche: fiche, partDesPublies: partDesPublies, RE_PRESSION: RE_PRESSION, SEL_BOUTONS: SEL_BOUTONS };
  KwFX.iakwfx = API;

  // fx.iakwfx(opt) : une seule IA par partie (la méthode du moteur est dans kwelafe-fx.js ; ceci couvre un moteur plus ancien)
  function installerSur(fx) {
    if (!fx || fx.iakwfx) return fx;
    fx.iakwfx = function (opt) { if (!fx._iakwfx || fx._iakwfx._mort) fx._iakwfx = new IAKWFX(fx, opt); return fx._iakwfx; };
    return fx;
  }
  API.sur = function (fx, opt) { return installerSur(fx).iakwfx(opt); };
  if (typeof KwFX.init === 'function' && !KwFX.init.__kwia) {
    var init0 = KwFX.init;
    KwFX.init = function () { var fx = init0.apply(this, arguments); installerSur(fx); return fx; };
    KwFX.init.__kwia = true;
  }
  installerSur(KwFX._derniere);
  // chargée par ?iakwfx=1 : l'IA se met au travail toute seule, avec le moteur du jeu en cours
  if (/[?&]iakwfx=1/.test(global.location && global.location.search || '') && !(KwFX._derniere && KwFX._derniere._iakwfx)) {
    var seule = creer(null, {}); if (KwFX._derniere) KwFX._derniere._iakwfx = seule; global.kwiakwfx = seule;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
