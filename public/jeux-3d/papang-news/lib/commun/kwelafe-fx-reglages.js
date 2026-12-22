/*!
 * KwFX Réglages v2 — Kwélafé Production · kwelafeproduction.com
 *
 * Un bouton « Réglages » et un panneau pour tout modifier dans KwFX, au toucher (iPad, iPhone) comme à la souris :
 *   - Phrases : bravo, encouragements, pépite, victoire, « presque », début, record, onomatopées (changer, ajouter, retirer)
 *   - Joueurs : force des effets, secousse, taille du texte, volume selon l'âge ; Modes : force et combo
 *   - Thèmes : nom, couleurs, couleurs douces, effets de réussite, de grand moment, d'erreur, de victoire, ambiance
 *   - Effets : chaque couche de particules (nombre, durée, vitesse, taille, couleur, gravité...) avec bouton « Essayer »,
 *              duplication d'un effet pour en créer un nouveau
 *   - Sauvegarde : copier ou coller tous les réglages, tout rétablir
 *
 * Utilisation (après kwelafe-fx.js) :
 *   <script src="kwelafe-fx-reglages.js"></script>
 *   KwFX.reglages.installer();                              // bouton flottant « Réglages »
 *   KwFX.reglages.installer({ nav: '#kwnav .kwnav-in' });   // et un lien dans une barre de navigation
 *   KwFX.reglages.ouvrir();                                 // ouvrir le panneau à la main
 *
 * Tout est gardé sur l'appareil (localStorage) et réappliqué à chaque chargement, même sans installer(), dès que ce
 * fichier est présent. Les objets de KwFX sont modifiés sur place : le jeu en cours en profite tout de suite.
 * Les valeurs sont toujours vérifiées et bornées : un réglage absurde ne peut pas casser le moteur.
 */
(function (global) {
  'use strict';
  var KwFX = global.KwFX;
  if (!KwFX || !KwFX.messages) { if (global.console) console.error('KwFX Réglages : chargez kwelafe-fx.js avant ce fichier.'); return; }
  if (KwFX.reglages && KwFX.reglages.version >= 2) return;

  var CLE = 'kwfx-reglages-v1', CLE2 = 'kwfx-reglages-v2', MAX_PHRASES = 40, MAX_MSG = 40, MAX_ONO = 14;
  var HEX = /^#[0-9a-fA-F]{6}$/;
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function egal(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function nombre(v, lo, hi) { v = Number(v); if (!isFinite(v)) return null; return Math.min(hi, Math.max(lo, v)); }
  function arrondi(v) { return Math.round(v * 1000) / 1000; }

  /* ================================================================== PHRASES */
  var LIBELLES = {
    'm:serie': 'Bonne réponse (série)', 'm:encourage': 'Encouragement après une erreur', 'm:pepite': 'Pépite (bonus rare)',
    'm:victoire': 'Victoire', 'm:defaite': 'Partie terminée sans victoire', 'm:presque': '« Presque » (raté de peu)',
    'm:debut': 'Début de partie', 'm:record': 'Nouveau record',
    'o:coupe': 'Onomatopée : coupe', 'o:grave': 'Onomatopée : choc ou erreur grave', 'o:combo': 'Onomatopée : combo', 'o:victoire': 'Onomatopée : victoire'
  };
  var ORDRE = ['m:serie', 'm:encourage', 'm:pepite', 'm:victoire', 'm:defaite', 'm:presque', 'm:debut', 'm:record', 'o:coupe', 'o:grave', 'o:combo', 'o:victoire'];
  function source(cat) { var t = cat.charAt(0) === 'm' ? KwFX.messages : KwFX.onomatopees; return t ? t[cat.slice(2)] : null; }
  function valide(cat) { return /^[mo]:/.test(cat) && Array.isArray(source(cat)); }
  function categories() { return ORDRE.filter(valide); }
  var origine = {};
  categories().forEach(function (c) { origine[c] = source(c).slice(); });

  function nettoie(txt, cat) {
    var max = cat.charAt(0) === 'o' ? MAX_ONO : MAX_MSG;
    var t = String(txt == null ? '' : txt).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim();
    return t.length > max ? t.slice(0, max).trim() : t;
  }
  function liste(cat) { return valide(cat) ? source(cat).slice() : []; }
  function ecrireSur(cat, phrases) { var a = source(cat); a.splice.apply(a, [0, a.length].concat(phrases)); }
  function filtrePhrases(cat, phrases) {
    var vus = {}, net = [];
    phrases.forEach(function (p) { var t = nettoie(p, cat), k = t.toLowerCase(); if (t && !vus[k] && net.length < MAX_PHRASES) { vus[k] = 1; net.push(t); } });
    return net;
  }
  function lireCle(cle) { try { var s = JSON.parse(global.localStorage.getItem(cle)); return s && typeof s === 'object' ? s : {}; } catch (e) { return {}; } }
  function ecrireCle(cle, obj) { try { if (Object.keys(obj).length) global.localStorage.setItem(cle, JSON.stringify(obj)); else global.localStorage.removeItem(cle); } catch (e) { /* stockage indisponible : les réglages durent le temps de la page */ } }
  function prevenir(detail) { try { document.dispatchEvent(new CustomEvent('kwfx-reglages', { detail: detail || {} })); } catch (e) { /* rien */ } }
  function gardePhrases() {
    var out = {}; categories().forEach(function (c) { if (!egal(source(c), origine[c])) out[c] = source(c).slice(); });
    ecrireCle(CLE, out); prevenir(out);
  }
  function definir(cat, phrases) {
    if (!valide(cat) || !Array.isArray(phrases)) return false;
    var net = filtrePhrases(cat, phrases); if (!net.length) net = origine[cat].slice();
    ecrireSur(cat, net); gardePhrases(); return true;
  }
  function ajouter(cat, txt) {
    if (!valide(cat)) return false;
    var t = nettoie(txt, cat); if (!t) return false;
    var l = liste(cat); if (l.length >= MAX_PHRASES || l.some(function (p) { return p.toLowerCase() === t.toLowerCase(); })) return false;
    l.push(t); return definir(cat, l);
  }
  function retirer(cat, i) { var l = liste(cat); if (!valide(cat) || i < 0 || i >= l.length) return false; l.splice(i, 1); return definir(cat, l); }
  (function appliquerPhrases() { var s = lireCle(CLE); Object.keys(s).forEach(function (c) { if (valide(c) && Array.isArray(s[c])) { var net = filtrePhrases(c, s[c]); if (net.length) ecrireSur(c, net); } }); })();

  /* ================================================================== JOUEURS, MODES, THÈMES, EFFETS */
  var P = KwFX.publics || {}, M = KwFX.modes || {}, T = KwFX.themes || {}, S = KwFX.systemes || null, E = KwFX.effets || {};
  var NOMBRES_PUB = { force: [0.2, 2, 'Force des effets'], secousse: [0, 2, 'Secousse de l\'écran'], texte: [0.6, 2, 'Taille des messages'], son: [0, 1.5, 'Volume des sons'] };
  var NOMBRES_MODE = { force: [0.2, 2, 'Force des effets'], combo: [0.2, 3, 'Vitesse du combo'] };
  var CLES_SIG = { succes: 'Bonne réponse', grand: 'Grand moment', erreur: 'Erreur', victoire: 'Victoire' };

  var base = { p: clone(P), md: clone(M), t: clone(T), s: {}, ambiances: [] };
  if (S) Object.keys(S).forEach(function (n) { if (!S[n]._perso && Array.isArray(S[n])) base.s[n] = clone(Array.prototype.slice.call(S[n])); });
  var sprites = {};
  if (S) Object.keys(S).forEach(function (n) { S[n].forEach(function (c) { if (c && typeof c.sprite === 'string') sprites[c.sprite] = 1; }); });
  Object.keys(T).forEach(function (k) { var a = T[k].sig && T[k].sig.ambiance; if (a && base.ambiances.indexOf(a) < 0) base.ambiances.push(a); });

  /* ----- vérification et application d'un réglage (jamais de valeur hors limites) */
  function appliquerPublic(nom, v, cible, modeles, table) {
    var o = cible[nom]; if (!o || !v || typeof v !== 'object') return false;
    Object.keys(modeles).forEach(function (k) { if (typeof o[k] === 'number') { var n = nombre(v[k], modeles[k][0], modeles[k][1]); if (n != null) o[k] = arrondi(n); } });
    if (typeof v.nom === 'string') { var t = v.nom.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); if (t) o.nom = t; }
    return true;
  }
  function listeHex(a, n) { if (!Array.isArray(a) || a.length !== n || !a.every(function (c) { return HEX.test(c); })) return null; return a.map(function (c) { return c.toUpperCase(); }); }
  function nomsEffets() { return Object.keys(E).filter(function (n) { return S && S[n]; }); }
  function appliquerTheme(nom, v) {
    var o = T[nom]; if (!o || !v || typeof v !== 'object') return false;
    if (typeof v.nom === 'string') { var t = v.nom.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50); if (t) o.nom = t; }
    var c = listeHex(v.couleurs, o.couleurs.length); if (c) o.couleurs.splice(0, o.couleurs.length, c[0], c[1], c[2], c[3], c[4]);
    if (o.doux) { var d = listeHex(v.doux, o.doux.length); if (d) o.doux.splice(0, o.doux.length, d[0], d[1], d[2]); }
    if (v.sig && o.sig) {
      Object.keys(CLES_SIG).forEach(function (k) {
        if (!Array.isArray(o.sig[k]) || !Array.isArray(v.sig[k])) return;
        var vus = {}, l = v.sig[k].filter(function (n) { if (typeof n !== 'string' || !E[n] || vus[n]) return false; vus[n] = 1; return true; }).slice(0, 8);
        if (l.length) o.sig[k].splice.apply(o.sig[k], [0, o.sig[k].length].concat(l));
      });
      if (typeof v.sig.ambiance === 'string' && base.ambiances.indexOf(v.sig.ambiance) >= 0) o.sig.ambiance = v.sig.ambiance;
    }
    return true;
  }
  function valeurCouche(defaut, v, cle) {
    if (typeof defaut === 'number') { var hi = cle === 'nb' ? 150 : 5000, n = nombre(v, cle === 'nb' ? 0 : -5000, hi); return n == null ? undefined : arrondi(n); }
    if (typeof defaut === 'boolean') return typeof v === 'boolean' ? v : undefined;
    if (typeof defaut === 'string') {
      if (typeof v !== 'string') return undefined;
      if (cle === 'sprite') return sprites[v] ? v : undefined;
      if (cle === 'melange') return v === 'add' || v === 'normal' ? v : undefined;
      if (defaut === 'palette' || HEX.test(defaut)) return v === 'palette' || HEX.test(v) ? v : undefined;
      return v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').trim().slice(0, 40);
    }
    if (Array.isArray(defaut)) {
      if (!Array.isArray(v) || v.length !== defaut.length) return undefined;
      var tous = defaut.every(function (x) { return typeof x === 'number'; });
      if (tous) { var r = v.map(function (x) { return nombre(x, -5000, 5000); }); return r.some(function (x) { return x == null; }) ? undefined : r.map(arrondi); }
      var texte = defaut.every(function (x) { return typeof x === 'string'; });
      if (texte) return v.every(function (x) { return typeof x === 'string' && (x === 'base' || x === 'palette' || HEX.test(x)); }) ? v.slice() : undefined;
      return undefined;
    }
    if (defaut && typeof defaut === 'object') {
      if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
      var o = {}; Object.keys(defaut).forEach(function (k) { var n = typeof defaut[k] === 'number' ? nombre(v[k], -5000, 5000) : null; o[k] = n == null ? defaut[k] : arrondi(n); }); return o;
    }
    return undefined;
  }
  function appliquerEffet(nom, couches) {
    if (!S || !S[nom] || !Array.isArray(couches) || couches.length !== S[nom].length) return false;
    var def = base.s[nom] || clone(Array.prototype.slice.call(S[nom])), neuf = def.map(function (dc, i) {
      var c = clone(dc), v = couches[i] || {};
      Object.keys(dc).forEach(function (k) { var x = valeurCouche(dc[k], v[k], k); if (x !== undefined) c[k] = x; });
      if (c.melange === 'normal') delete c.melange;
      return c;
    });
    var s = S[nom], perso = s._perso, ver = (s._v || 0) + 1;
    s.splice.apply(s, [0, s.length].concat(neuf)); s._v = ver; if (perso) s._perso = true;
    return true;
  }
  function etatEffet(nom) { return clone(Array.prototype.slice.call(S[nom])); }

  /* ----- effets créés par copie : gardés puis recréés au chargement */
  function creerCopie(source_, nouveau, titre) {
    if (!S || !S[source_] || !/^[a-zA-Z][a-zA-Z0-9]{2,23}$/.test(nouveau) || S[nouveau] || E[nouveau]) return false;
    var couches = etatEffet(source_);
    try { KwFX.definirSysteme(nouveau, couches, { nom: (titre || nouveau).slice(0, 40) }); } catch (e) { return false; }
    E = KwFX.effets; gardeTout(); return true;
  }
  function supprimeCopie(nom) { if (!S || !S[nom] || !S[nom]._perso) return false; delete S[nom]; delete E[nom]; gardeTout(); return true; }

  /* ----- sauvegarde de tout ce qui n'est pas une phrase */
  function etatAutres() {
    var out = { p: {}, md: {}, t: {}, s: {}, c: {} };
    Object.keys(P).forEach(function (k) { if (!egal(P[k], base.p[k])) out.p[k] = clone(P[k]); });
    Object.keys(M).forEach(function (k) { if (!egal(M[k], base.md[k])) out.md[k] = clone(M[k]); });
    Object.keys(T).forEach(function (k) { if (!egal(T[k], base.t[k])) out.t[k] = clone(T[k]); });
    if (S) Object.keys(S).forEach(function (n) {
      if (S[n]._perso) out.c[n] = { titre: E[n] && E[n].nom || n, couches: etatEffet(n) };
      else if (base.s[n] && !egal(etatEffet(n), base.s[n])) out.s[n] = etatEffet(n);
    });
    Object.keys(out).forEach(function (k) { if (!Object.keys(out[k]).length) delete out[k]; });
    return out;
  }
  function gardeTout() { var o = etatAutres(); ecrireCle(CLE2, o); prevenir(o); }
  function appliquerAutres(o) {
    if (!o || typeof o !== 'object') return 0;
    var n = 0;
    if (o.c && S) Object.keys(o.c).forEach(function (nom) { var c = o.c[nom]; if (c && Array.isArray(c.couches) && !S[nom] && /^[a-zA-Z][a-zA-Z0-9]{2,23}$/.test(nom) && c.couches.length && c.couches.length <= 8) { try { KwFX.definirSysteme(nom, c.couches.map(function (l) { return l; }), { nom: String(c.titre || nom).slice(0, 40) }); E = KwFX.effets; if (S[nom]) { var cc = c.couches; var brut = clone(cc); base.s[nom] = null; appliquerEffet(nom, brut) && n++; } } catch (e) { /* effet copié invalide : ignoré */ } } });
    if (o.p) Object.keys(o.p).forEach(function (k) { if (appliquerPublic(k, o.p[k], P, NOMBRES_PUB)) n++; });
    if (o.md) Object.keys(o.md).forEach(function (k) { if (appliquerPublic(k, o.md[k], M, NOMBRES_MODE)) n++; });
    if (o.t) Object.keys(o.t).forEach(function (k) { if (appliquerTheme(k, o.t[k])) n++; });
    if (o.s && S) Object.keys(o.s).forEach(function (k) { if (!S[k]._perso && appliquerEffet(k, o.s[k])) n++; });
    return n;
  }
  appliquerAutres(lireCle(CLE2));

  function reglerPublic(nom, cle, v) { var m = {}; m[cle] = v; var o = clone(P[nom] || {}); if (cle === 'nom') o.nom = v; else o[cle] = v; var ok = appliquerPublic(nom, o, P, NOMBRES_PUB); gardeTout(); return ok; }
  function reglerMode(nom, cle, v) { var o = clone(M[nom] || {}); o[cle] = v; var ok = appliquerPublic(nom, o, M, NOMBRES_MODE); gardeTout(); return ok; }
  function reglerTheme(nom, partie) { var o = clone(T[nom] || {}); Object.keys(partie).forEach(function (k) { if (k === 'sig') { o.sig = Object.assign({}, o.sig, partie.sig); } else o[k] = partie[k]; }); var ok = appliquerTheme(nom, o); gardeTout(); return ok; }
  function reglerCouche(nom, i, cle, v) { if (!S || !S[nom] || !S[nom][i]) return false; var c = etatEffet(nom); c[i][cle] = v; var ok = appliquerEffet(nom, c); gardeTout(); return ok; }

  function reinitialiser(cat) {
    if (cat) { if (valide(cat)) { ecrireSur(cat, origine[cat].slice()); gardePhrases(); } return true; }
    categories().forEach(function (c) { ecrireSur(c, origine[c].slice()); }); gardePhrases();
    Object.keys(P).forEach(function (k) { if (base.p[k]) { Object.keys(base.p[k]).forEach(function (x) { P[k][x] = base.p[k][x]; }); } });
    Object.keys(M).forEach(function (k) { if (base.md[k]) { Object.keys(base.md[k]).forEach(function (x) { M[k][x] = base.md[k][x]; }); } });
    Object.keys(T).forEach(function (k) { if (base.t[k]) { var b = base.t[k]; T[k].nom = b.nom; T[k].couleurs.splice(0, T[k].couleurs.length, ...b.couleurs); if (b.doux) T[k].doux.splice(0, T[k].doux.length, ...b.doux); Object.keys(b.sig).forEach(function (x) { if (Array.isArray(b.sig[x])) T[k].sig[x].splice(0, T[k].sig[x].length, ...b.sig[x]); else T[k].sig[x] = b.sig[x]; }); } });
    if (S) Object.keys(S).forEach(function (n) { if (S[n]._perso) { delete S[n]; delete E[n]; } else if (base.s[n]) { var s = S[n], v = (s._v || 0) + 1, d = clone(base.s[n]); s.splice.apply(s, [0, s.length].concat(d)); s._v = v; } });
    gardeTout(); return true;
  }
  function reinitialiserEffet(nom) { if (!S || !S[nom] || !base.s[nom]) return false; var s = S[nom], v = (s._v || 0) + 1; s.splice.apply(s, [0, s.length].concat(clone(base.s[nom]))); s._v = v; gardeTout(); return true; }

  function exporter() { var o = { v: 2, phrases: {} }; categories().forEach(function (c) { o.phrases[c] = source(c).slice(); }); var a = etatAutres(); Object.keys(a).forEach(function (k) { o[k] = a[k]; }); return JSON.stringify(o, null, 2); }
  function importer(texte) {
    var o; try { o = JSON.parse(texte); } catch (e) { return false; }
    if (!o || typeof o !== 'object') return false;
    var n = 0, ph = o.phrases && typeof o.phrases === 'object' ? o.phrases : (o.v ? {} : o);
    Object.keys(ph).forEach(function (c) { if (valide(c) && Array.isArray(ph[c]) && definir(c, ph[c])) n++; });
    n += appliquerAutres(o); gardeTout(); return n > 0;
  }

  /* ================================================================== INTERFACE */
  var racine = null, onglet = 'phrases', cat = ORDRE[0], retour = null, ctx = { fx: null }, ouvert = { pub: Object.keys(P)[0], mode: Object.keys(M)[0], theme: Object.keys(T)[0], effet: null };
  var CSS = [
    '.kwfx-rg-btn{position:fixed;right:22px;bottom:22px;z-index:2147483000;min-height:48px;padding:0 18px;border:0;border-radius:99px;background:#1E5AA8;color:#fff;font:800 16px/1 system-ui,-apple-system,sans-serif;box-shadow:0 8px 22px rgba(0,0,0,.35);cursor:pointer;touch-action:manipulation}',
    '.kwfx-rg-btn:focus-visible,.kwfx-rg *:focus-visible{outline:3px solid #FFD23F;outline-offset:2px}',
    '.kwfx-rg{position:fixed;inset:0;z-index:2147483001;display:flex;align-items:center;justify-content:center;background:rgba(6,12,24,.7);font:16px/1.4 system-ui,-apple-system,sans-serif}',
    '.kwfx-rg *{box-sizing:border-box}.kwfx-rg[hidden]{display:none}.kwfx-rg.essai{background:transparent;pointer-events:none;align-items:flex-end}.kwfx-rg.essai .kwfx-rg-c{display:none}',
    '.kwfx-rg-c{width:min(720px,96vw);max-height:92vh;overflow:auto;background:#14213D;color:#EEF2F8;border-radius:22px;padding:18px 18px 16px;box-shadow:0 24px 60px rgba(0,0,0,.5);-webkit-overflow-scrolling:touch}',
    '.kwfx-rg-t{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 10px}',
    '.kwfx-rg-t h2{margin:0;font:800 22px/1.1 system-ui,-apple-system,sans-serif}',
    '.kwfx-rg h3{margin:14px 0 6px;font:800 17px/1.2 system-ui,-apple-system,sans-serif}',
    '.kwfx-rg p{margin:.2em 0 .8em;color:#B8C4DA;font-size:14px}',
    '.kwfx-rg-o{display:flex;gap:6px;overflow-x:auto;padding:2px 0 10px;margin:0 0 6px;border-bottom:1px solid #2A3A60}',
    '.kwfx-rg-o button{flex:none;background:#22335B}.kwfx-rg-o button[aria-selected=true]{background:#FFD23F;color:#14213D}',
    '.kwfx-rg select,.kwfx-rg input[type=text],.kwfx-rg input[type=number],.kwfx-rg textarea{width:100%;min-height:46px;padding:8px 12px;border-radius:12px;border:2px solid #34456B;background:#0E1626;color:#fff;font:16px system-ui,-apple-system,sans-serif}',
    '.kwfx-rg input[type=color]{width:56px;min-width:56px;height:46px;padding:2px;border:2px solid #34456B;border-radius:12px;background:#0E1626}',
    '.kwfx-rg input[type=range]{width:100%;min-height:46px;accent-color:#FFD23F}',
    '.kwfx-rg input[type=checkbox]{width:26px;height:26px;accent-color:#2A9D5C}',
    '.kwfx-rg textarea{min-height:150px;font:14px ui-monospace,Menlo,monospace}',
    '.kwfx-rg button{min-height:46px;min-width:46px;padding:0 14px;border:0;border-radius:12px;background:#2D4170;color:#fff;font:800 15px system-ui,-apple-system,sans-serif;cursor:pointer;touch-action:manipulation}',
    '.kwfx-rg button.ok{background:#2A9D5C}.kwfx-rg button.or{background:#FFD23F;color:#14213D}.kwfx-rg button.ko{background:#B3263A}',
    '.kwfx-rg-l{list-style:none;margin:10px 0;padding:0;display:grid;gap:8px}.kwfx-rg-l li{display:flex;gap:8px}.kwfx-rg-l li input{flex:1}',
    '.kwfx-rg-r{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center}',
    '.kwfx-rg-f{display:grid;grid-template-columns:minmax(110px,36%) minmax(0,1fr);gap:6px 10px;align-items:center;margin:6px 0}.kwfx-rg-f>*{min-width:0}.kwfx-rg-v input[type=number]{min-width:0}',
    '.kwfx-rg-f label{font-size:14px;color:#D5DEEE}.kwfx-rg-v{display:flex;gap:8px;align-items:center}.kwfx-rg-v output{min-width:52px;text-align:right;font:700 14px ui-monospace,Menlo,monospace;color:#FFD23F}',
    '.kwfx-rg details{background:#101A30;border-radius:14px;padding:4px 12px;margin:8px 0}.kwfx-rg summary{cursor:pointer;font-weight:800;min-height:44px;display:flex;align-items:center}',
    '.kwfx-rg-ch{display:flex;flex-wrap:wrap;gap:8px}.kwfx-rg-ch label{display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:99px;background:#22335B;font-size:14px;min-height:40px}',
    '.kwfx-rg-co{display:flex;flex-wrap:wrap;gap:8px}',
    '.kwfx-rg-ap{margin:12px 0 4px;min-height:54px;display:grid;place-items:center;border-radius:14px;background:#0E1626;color:#FFD23F;font:900 24px system-ui,-apple-system,sans-serif;text-align:center;padding:6px 10px}',
    '.kwfx-rg-m{min-height:20px;color:#8FE0B0;font-size:14px;margin-top:6px}',
    '.kwfx-rg-barre{pointer-events:auto;display:flex;gap:8px;margin:0 0 24px;padding:10px;border-radius:99px;background:rgba(20,33,61,.95);box-shadow:0 10px 30px rgba(0,0,0,.45)}'
  ].join('\n');

  function el(tag, attrs, texte) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (k === 'class') e.className = attrs[k]; else e.setAttribute(k, attrs[k]); });
    if (texte != null) e.textContent = texte;
    return e;
  }
  function bouton(texte, classe, f) { var b = el('button', { type: 'button', class: classe || '' }, texte); b.addEventListener('click', f); return b; }
  function message(txt) { var m = racine && racine.querySelector('.kwfx-rg-m'); if (m) m.textContent = txt || ''; }
  function style() { if (!document.getElementById('kwfx-rg-css')) { var st = el('style', { id: 'kwfx-rg-css' }); st.textContent = CSS; document.head.appendChild(st); } }

  function construire() {
    if (racine) return; style();
    racine = el('div', { class: 'kwfx-rg', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Réglages KwFX', hidden: '' });
    racine.appendChild(el('div', { class: 'kwfx-rg-c' }));
    racine.addEventListener('click', function (e) { if (e.target === racine && !racine.classList.contains('essai')) fermer(); });
    racine.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermer(); });
    document.body.appendChild(racine);
  }

  /* ----- champs réutilisables */
  function ligne(libelle, contenu) { var d = el('div', { class: 'kwfx-rg-f' }); d.appendChild(el('label', null, libelle)); d.appendChild(contenu); return d; }
  function curseur(val, lo, hi, pas, onChange) {
    var v = el('div', { class: 'kwfx-rg-v' }), r = el('input', { type: 'range', min: String(lo), max: String(hi), step: String(pas), value: String(val) }), o = el('output', null, String(arrondi(val)));
    r.addEventListener('input', function () { o.textContent = String(arrondi(Number(r.value))); });
    r.addEventListener('change', function () { onChange(Number(r.value)); });
    v.appendChild(r); v.appendChild(o); return v;
  }
  function champNombre(val, onChange) { var i = el('input', { type: 'number', step: 'any', value: String(val), inputmode: 'decimal' }); i.addEventListener('change', function () { onChange(Number(i.value)); }); return i; }
  function champCouleur(val, onChange) { var i = el('input', { type: 'color', value: HEX.test(val) ? val.toLowerCase() : '#ffffff', 'aria-label': 'Couleur' }); i.addEventListener('change', function () { onChange(i.value.toUpperCase()); }); return i; }
  function champTexte(val, max, onChange) { var i = el('input', { type: 'text', value: val, maxlength: String(max), autocomplete: 'off' }); i.addEventListener('change', function () { onChange(i.value); }); return i; }

  /* ----- onglet Phrases */
  function ongletPhrases(c) {
    c.appendChild(el('p', null, 'Choisis la situation, puis change, ajoute ou retire les phrases que le jeu affiche.'));
    var sel = el('select', { 'aria-label': 'Situation du jeu' });
    categories().forEach(function (k) { var o = el('option', { value: k }, LIBELLES[k] + ' (' + source(k).length + ')'); if (k === cat) o.selected = true; sel.appendChild(o); });
    sel.addEventListener('change', function () { cat = sel.value; dessiner(); }); c.appendChild(sel);
    var ul = el('ul', { class: 'kwfx-rg-l' });
    source(cat).forEach(function (p, i) {
      var li = el('li'), inp = el('input', { type: 'text', value: p, maxlength: String(cat.charAt(0) === 'o' ? MAX_ONO : MAX_MSG), 'aria-label': 'Phrase ' + (i + 1), autocomplete: 'off', autocapitalize: 'sentences' });
      inp.addEventListener('change', function () {
        var l = liste(cat), t = nettoie(inp.value, cat);
        if (!t) { inp.value = l[i]; return; }
        if (l.some(function (q, j) { return j !== i && q.toLowerCase() === t.toLowerCase(); })) { inp.value = l[i]; message('Cette phrase existe déjà.'); return; }
        l[i] = t; definir(cat, l); dessiner(); message('Phrase modifiée.');
      });
      var sup = bouton('Retirer', 'ko', function () { if (source(cat).length <= 1) { message('Il faut garder au moins une phrase.'); return; } retirer(cat, i); dessiner(); message('Phrase retirée.'); });
      sup.setAttribute('aria-label', 'Retirer cette phrase'); li.appendChild(inp); li.appendChild(sup); ul.appendChild(li);
    });
    c.appendChild(ul);
    var ajout = el('div', { class: 'kwfx-rg-r' });
    var nouv = el('input', { type: 'text', placeholder: 'Nouvelle phrase', maxlength: String(cat.charAt(0) === 'o' ? MAX_ONO : MAX_MSG), 'aria-label': 'Nouvelle phrase', autocomplete: 'off' }); nouv.style.flex = '1';
    function faireAjout() { if (ajouter(cat, nouv.value)) { dessiner(); message('Phrase ajoutée.'); } else message(source(cat).length >= MAX_PHRASES ? 'Liste pleine (' + MAX_PHRASES + ' phrases au plus).' : 'Écris une phrase nouvelle.'); }
    nouv.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); faireAjout(); } });
    ajout.appendChild(nouv); ajout.appendChild(bouton('Ajouter', 'ok', faireAjout)); c.appendChild(ajout);
    var ap = el('div', { class: 'kwfx-rg-ap', 'aria-live': 'polite' }, 'Aperçu'); c.appendChild(ap);
    var ac = el('div', { class: 'kwfx-rg-r' });
    ac.appendChild(bouton('Aperçu au hasard', 'or', function () { var l = source(cat); ap.textContent = l[Math.floor(Math.random() * l.length)]; }));
    ac.appendChild(bouton('Rétablir cette liste', '', function () { reinitialiser(cat); dessiner(); message('Liste d\'origine rétablie.'); }));
    c.appendChild(ac);
  }

  /* ----- onglet Joueurs et modes */
  function blocNombres(c, titre, table, modeles, base_, reglage, cleOuvert) {
    c.appendChild(el('h3', null, titre));
    var sel = el('select', { 'aria-label': titre });
    Object.keys(table).forEach(function (k) { var o = el('option', { value: k }, table[k].nom || k); if (k === ouvert[cleOuvert]) o.selected = true; sel.appendChild(o); });
    sel.addEventListener('change', function () { ouvert[cleOuvert] = sel.value; dessiner(); }); c.appendChild(sel);
    var k = ouvert[cleOuvert], o = table[k]; if (!o) return;
    c.appendChild(ligne('Nom affiché', champTexte(o.nom || k, 40, function (v) { reglage(k, 'nom', v); dessiner(); message('Nom modifié.'); })));
    Object.keys(modeles).forEach(function (cle) {
      if (typeof o[cle] !== 'number') return;
      var m = modeles[cle];
      c.appendChild(ligne(m[2], curseur(o[cle], m[0], m[1], 0.05, function (v) { reglage(k, cle, v); message('Réglé : ' + m[2] + ' = ' + arrondi(v)); })));
    });
    c.appendChild(bouton('Rétablir ce réglage', '', function () { if (base_[k]) { Object.keys(base_[k]).forEach(function (x) { o[x] = base_[k][x]; }); gardeTout(); dessiner(); message('Réglage d\'origine rétabli.'); } }));
  }
  function ongletJoueurs(c) {
    c.appendChild(el('p', null, 'Règle la force des effets selon l\'âge des joueurs et le mode de jeu. Les changements servent tout de suite.'));
    blocNombres(c, 'Âge du joueur', P, NOMBRES_PUB, base.p, reglerPublic, 'pub');
    blocNombres(c, 'Mode de jeu', M, NOMBRES_MODE, base.md, reglerMode, 'mode');
  }

  /* ----- onglet Thèmes */
  function ongletThemes(c) {
    c.appendChild(el('p', null, 'Change les couleurs et les effets que chaque thème utilise.'));
    var sel = el('select', { 'aria-label': 'Thème' });
    Object.keys(T).forEach(function (k) { var o = el('option', { value: k }, T[k].nom || k); if (k === ouvert.theme) o.selected = true; sel.appendChild(o); });
    sel.addEventListener('change', function () { ouvert.theme = sel.value; dessiner(); }); c.appendChild(sel);
    var k = ouvert.theme, t = T[k]; if (!t) return;
    c.appendChild(ligne('Nom affiché', champTexte(t.nom || k, 50, function (v) { reglerTheme(k, { nom: v }); dessiner(); message('Nom modifié.'); })));
    function couleurs(titre, cle, noms) {
      c.appendChild(el('h3', null, titre)); var w = el('div', { class: 'kwfx-rg-co' });
      t[cle].forEach(function (col, i) {
        var b = el('div'); b.appendChild(champCouleur(col, function (v) { var l = t[cle].slice(); l[i] = v; var p = {}; p[cle] = l; reglerTheme(k, p); message('Couleur modifiée.'); }));
        w.appendChild(b);
      });
      c.appendChild(w);
    }
    couleurs('Couleurs principales (la première sert aux messages)', 'couleurs');
    if (t.doux) couleurs('Couleurs douces (jeunes enfants)', 'doux');
    var noms = nomsEffets();
    Object.keys(CLES_SIG).forEach(function (sk) {
      if (!t.sig || !Array.isArray(t.sig[sk])) return;
      var d = el('details'); d.appendChild(el('summary', null, 'Effets : ' + CLES_SIG[sk] + ' (' + t.sig[sk].length + ')'));
      var w = el('div', { class: 'kwfx-rg-ch' });
      noms.forEach(function (n) {
        var l = el('label'), cb = el('input', { type: 'checkbox' }); cb.checked = t.sig[sk].indexOf(n) >= 0;
        cb.addEventListener('change', function () {
          var cur = t.sig[sk].slice(), i = cur.indexOf(n);
          if (cb.checked && i < 0) cur.push(n); if (!cb.checked && i >= 0) cur.splice(i, 1);
          if (!cur.length) { cb.checked = true; message('Garde au moins un effet.'); return; }
          if (cur.length > 8) { cb.checked = false; message('8 effets au plus.'); return; }
          var p = { sig: {} }; p.sig[sk] = cur; reglerTheme(k, p); dessiner(); message('Effets modifiés.');
        });
        l.appendChild(cb); l.appendChild(el('span', null, (E[n] && E[n].nom) || n)); w.appendChild(l);
      });
      d.appendChild(w); c.appendChild(d);
    });
    if (t.sig && typeof t.sig.ambiance === 'string') {
      var sa = el('select', { 'aria-label': 'Ambiance' });
      base.ambiances.forEach(function (a) { var o = el('option', { value: a }, a); if (a === t.sig.ambiance) o.selected = true; sa.appendChild(o); });
      sa.addEventListener('change', function () { reglerTheme(k, { sig: { ambiance: sa.value } }); message('Ambiance modifiée.'); });
      c.appendChild(ligne('Ambiance de fond', sa));
    }
    c.appendChild(bouton('Rétablir ce thème', '', function () {
      var b = base.t[k]; if (!b) return; t.nom = b.nom; t.couleurs.splice(0, t.couleurs.length, ...b.couleurs); if (b.doux) t.doux.splice(0, t.doux.length, ...b.doux);
      Object.keys(b.sig).forEach(function (x) { if (Array.isArray(b.sig[x])) t.sig[x].splice(0, t.sig[x].length, ...b.sig[x]); else t.sig[x] = b.sig[x]; });
      gardeTout(); dessiner(); message('Thème d\'origine rétabli.');
    }));
  }

  /* ----- onglet Effets */
  var ETIQ = { nb: 'Nombre de particules', fixe: 'Une seule, au centre', vie: 'Durée de vie (s)', vitesse: 'Vitesse', taille: 'Taille', tailleVie: 'Taille au fil du temps (×)', alphaVie: 'Transparence au fil du temps', sprite: 'Forme', melange: 'Mélange', couleur: 'Couleur', couleurVie: 'Couleurs au fil du temps', frein: 'Frein', gravite: 'Gravité', etirement: 'Étirement', curl: 'Tourbillon', delai: 'Délai (s)', scintille: 'Scintille', aLaMort: 'Effet à la fin', proba: 'Chance (0 à 1)', rotation: 'Rotation', spin: 'Rotation', angle: 'Angle', dispersion: 'Dispersion', zone: 'Zone', rayon: 'Rayon', derive: 'Dérive' };
  function champCouche(nom, i, cle, val) {
    var ref = (base.s[nom] && base.s[nom][i] && base.s[nom][i][cle] !== undefined) ? base.s[nom][i][cle] : val;
    function pose(v) { var ok = reglerCouche(nom, i, cle, v); message(ok ? 'Effet modifié. Essaie-le avec le bouton « Essayer ».' : 'Valeur refusée.'); if (!ok) dessiner(); }
    if (typeof val === 'number') {
      var lo = Math.min(0, val * 3), hi = Math.max(Math.abs(val) * 3, 1); if (cle === 'nb') { lo = 0; hi = 120; }
      var w = el('div'); w.appendChild(curseur(val, lo, hi, hi > 50 ? 1 : hi > 5 ? 0.1 : 0.01, pose)); return w;
    }
    if (typeof val === 'boolean') { var cb = el('input', { type: 'checkbox' }); cb.checked = val; cb.addEventListener('change', function () { pose(cb.checked); }); return cb; }
    if (typeof val === 'string') {
      if (cle === 'sprite') { var ss = el('select'); Object.keys(sprites).forEach(function (s) { var o = el('option', { value: s }, s); if (s === val) o.selected = true; ss.appendChild(o); }); ss.addEventListener('change', function () { pose(ss.value); }); return ss; }
      if (cle === 'melange') { var sm = el('select'); [['add', 'Lumineux (additif)'], ['normal', 'Normal']].forEach(function (a) { var o = el('option', { value: a[0] }, a[1]); if (a[0] === val) o.selected = true; sm.appendChild(o); }); sm.addEventListener('change', function () { pose(sm.value); }); return sm; }
      if (val === 'palette' || HEX.test(val)) {
        var w2 = el('div', { class: 'kwfx-rg-v' }), sc = el('select', { 'aria-label': 'Origine de la couleur' }), co = champCouleur(HEX.test(val) ? val : '#FFFFFF', pose);
        [['palette', 'Couleurs du thème'], ['fixe', 'Couleur fixe']].forEach(function (a) { var o = el('option', { value: a[0] }, a[1]); if ((a[0] === 'palette') === (val === 'palette')) o.selected = true; sc.appendChild(o); });
        co.style.display = val === 'palette' ? 'none' : '';
        sc.addEventListener('change', function () { if (sc.value === 'palette') { co.style.display = 'none'; pose('palette'); } else { co.style.display = ''; pose(co.value.toUpperCase()); } });
        w2.appendChild(sc); w2.appendChild(co); return w2;
      }
      return champTexte(val, 40, pose);
    }
    if (Array.isArray(val) && val.every(function (x) { return typeof x === 'number'; })) {
      var w3 = el('div', { class: 'kwfx-rg-v' }), cur = val.slice();
      val.forEach(function (x, j) { var inp = champNombre(x, function (v) { cur[j] = v; pose(cur.slice()); }); w3.appendChild(inp); }); return w3;
    }
    if (Array.isArray(val) && val.every(function (x) { return typeof x === 'string'; })) {
      var w4 = el('div', { class: 'kwfx-rg-co' }), cur2 = val.slice();
      val.forEach(function (x, j) {
        if (HEX.test(x)) w4.appendChild(champCouleur(x, function (v) { cur2[j] = v; pose(cur2.slice()); }));
        else { var s2 = el('select'); ['base', 'palette'].forEach(function (a) { var o = el('option', { value: a }, a === 'base' ? 'couleur de départ' : 'couleurs du thème'); if (a === x) o.selected = true; s2.appendChild(o); }); s2.style.width = 'auto'; s2.addEventListener('change', function () { cur2[j] = s2.value; pose(cur2.slice()); }); w4.appendChild(s2); }
      });
      return w4;
    }
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      var w5 = el('div', { class: 'kwfx-rg-v' }), cur3 = clone(val);
      Object.keys(val).forEach(function (kk) { var f = el('div'); f.appendChild(el('label', null, kk)); f.appendChild(champNombre(val[kk], function (v) { cur3[kk] = v; pose(clone(cur3)); })); w5.appendChild(f); }); return w5;
    }
    return el('span', null, '');
  }
  function ongletEffets(c) {
    if (!S) { c.appendChild(el('p', null, 'Cette version de KwFX ne permet pas de régler les particules.')); return; }
    var noms = nomsEffets(); if (!ouvert.effet || noms.indexOf(ouvert.effet) < 0) ouvert.effet = noms[0];
    c.appendChild(el('p', null, 'Choisis un effet, règle chaque couche de particules, puis appuie sur « Essayer » pour le voir dans le jeu.'));
    var sel = el('select', { 'aria-label': 'Effet' });
    noms.forEach(function (n) { var o = el('option', { value: n }, ((E[n] && E[n].nom) || n) + (S[n]._perso ? ' (à moi)' : '')); if (n === ouvert.effet) o.selected = true; sel.appendChild(o); });
    sel.addEventListener('change', function () { ouvert.effet = sel.value; dessiner(); }); c.appendChild(sel);
    var nom = ouvert.effet;
    var ac = el('div', { class: 'kwfx-rg-r' });
    ac.appendChild(bouton('Essayer', 'or', function () { essayer(nom); }));
    ac.appendChild(bouton('Rétablir cet effet', '', function () { if (reinitialiserEffet(nom)) { dessiner(); message('Effet d\'origine rétabli.'); } else message('Rien à rétablir.'); }));
    if (S[nom]._perso) ac.appendChild(bouton('Supprimer cet effet', 'ko', function () { if (global.confirm('Supprimer cet effet ?')) { supprimeCopie(nom); ouvert.effet = null; dessiner(); message('Effet supprimé.'); } }));
    c.appendChild(ac);
    S[nom].forEach(function (couche, i) {
      var d = el('details'); if (i === 0) d.open = true;
      d.appendChild(el('summary', null, 'Couche ' + (i + 1) + (couche.sprite ? ' : ' + couche.sprite : '') + ' (' + (couche.nb != null ? couche.nb : 0) + ')'));
      Object.keys(couche).forEach(function (cle) {
        if (cle.charAt(0) === '_') return;
        var champ = champCouche(nom, i, cle, couche[cle]);
        d.appendChild(ligne(ETIQ[cle] || cle, champ));
      });
      c.appendChild(d);
    });
    c.appendChild(el('h3', null, 'Créer un nouvel effet à partir de celui-ci'));
    var cp = el('div', { class: 'kwfx-rg-r' });
    var nn = el('input', { type: 'text', placeholder: 'Nom court, sans espace (ex. fleurDore)', maxlength: '24', autocomplete: 'off', autocapitalize: 'none' }); nn.style.flex = '1';
    cp.appendChild(nn);
    cp.appendChild(bouton('Dupliquer', 'ok', function () {
      var v = nn.value.trim(); if (creerCopie(nom, v, v)) { ouvert.effet = v; dessiner(); message('Nouvel effet créé. Tu peux le régler, puis le choisir dans un thème.'); } else message('Nom refusé : lettres et chiffres seulement (3 à 24), sans nom déjà pris.');
    }));
    c.appendChild(cp);
  }
  function jeuActif() { return ctx.fx || KwFX._derniere || null; }
  function essayer(nom) {
    var fx = jeuActif(); if (!fx || typeof fx.joue !== 'function') { message('Aucun jeu actif pour essayer l\'effet.'); return; }
    try { if (fx.conteneur && fx.conteneur.scrollIntoView) fx.conteneur.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* rien */ }
    racine.classList.add('essai');
    var barre = racine.querySelector('.kwfx-rg-barre'); if (barre) barre.remove();
    barre = el('div', { class: 'kwfx-rg-barre' });
    barre.appendChild(bouton('Rejouer', 'or', function () { try { fx.joue(nom, { intensite: 0.9 }); } catch (e) { /* rien */ } }));
    barre.appendChild(bouton('Revenir aux réglages', 'ok', function () { racine.classList.remove('essai'); barre.remove(); }));
    racine.appendChild(barre);
    setTimeout(function () { try { fx.joue(nom, { intensite: 0.9 }); } catch (e) { /* rien */ } }, 500);
  }

  /* ----- onglet Sauvegarde */
  function ongletSauvegarde(c) {
    c.appendChild(el('p', null, 'Copie tout le texte ci-dessous pour garder ou partager tes réglages. Pour les retrouver sur un autre appareil, colle-le dans la même case puis appuie sur « Appliquer ce texte ».'));
    var ta = el('textarea', { 'aria-label': 'Réglages au format texte', spellcheck: 'false' }); ta.value = exporter(); c.appendChild(ta);
    var ac = el('div', { class: 'kwfx-rg-r' });
    ac.appendChild(bouton('Appliquer ce texte', 'ok', function () { if (importer(ta.value)) { dessiner(); message('Réglages appliqués.'); } else message('Texte non reconnu : rien n\'a changé.'); }));
    ac.appendChild(bouton('Tout rétablir', 'ko', function () { if (global.confirm('Rétablir tous les réglages d\'origine ?')) { reinitialiser(); dessiner(); message('Tout est rétabli.'); } }));
    c.appendChild(ac);
  }

  var ONGLETS = [['phrases', 'Phrases', ongletPhrases], ['joueurs', 'Joueurs et modes', ongletJoueurs], ['themes', 'Thèmes', ongletThemes], ['effets', 'Effets', ongletEffets], ['sauvegarde', 'Sauvegarde', ongletSauvegarde]];
  function dessiner() {
    var c = racine.querySelector('.kwfx-rg-c'), haut = c.scrollTop; c.textContent = '';
    var tete = el('div', { class: 'kwfx-rg-t' }); tete.appendChild(el('h2', null, 'Réglages KwFX')); tete.appendChild(bouton('Fermer', '', fermer)); c.appendChild(tete);
    var barre = el('div', { class: 'kwfx-rg-o', role: 'tablist' });
    ONGLETS.forEach(function (o) { var b = bouton(o[1], '', function () { onglet = o[0]; dessiner(); }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', o[0] === onglet ? 'true' : 'false'); barre.appendChild(b); });
    c.appendChild(barre);
    ONGLETS.forEach(function (o) { if (o[0] === onglet) o[2](c); });
    c.appendChild(el('div', { class: 'kwfx-rg-m', role: 'status' }));
    c.scrollTop = haut;
  }
  function ouvrir(nomOnglet) { construire(); if (typeof nomOnglet === 'string') onglet = nomOnglet; racine.classList.remove('essai'); var b = racine.querySelector('.kwfx-rg-barre'); if (b) b.remove(); dessiner(); retour = document.activeElement; racine.hidden = false; var s = racine.querySelector('.kwfx-rg-o button[aria-selected=true]'); if (s) s.focus(); }
  function fermer() { if (racine) { racine.hidden = true; racine.classList.remove('essai'); var b = racine.querySelector('.kwfx-rg-barre'); if (b) b.remove(); } if (retour && retour.focus) { try { retour.focus(); } catch (e) { /* rien */ } } }

  function installer(o) {
    o = o || {}; if (o.fx) ctx.fx = o.fx;
    function pret() {
      style();
      if (o.bouton !== false && !document.querySelector('.kwfx-rg-btn')) {
        var b = el('button', { type: 'button', class: 'kwfx-rg-btn', 'aria-label': 'Réglages KwFX' }, 'Réglages');
        if (o.position === 'gauche') { b.style.right = 'auto'; b.style.left = '22px'; }
        b.addEventListener('click', function () { ouvrir(); }); document.body.appendChild(b);
      }
      if (o.nav) {
        var barre = document.querySelector(o.nav);
        if (barre && !barre.querySelector('[data-kwfx-rg]')) {
          var a = el('a', { href: '#reglages', 'data-kwfx-rg': '1' }, 'Réglages');
          a.addEventListener('click', function (e) { e.preventDefault(); ouvrir(); }); barre.insertBefore(a, barre.firstChild);
        }
      }
    }
    if (document.body) pret(); else document.addEventListener('DOMContentLoaded', pret);
    return KwFX.reglages;
  }

  KwFX.reglages = {
    version: 2, installer: installer, ouvrir: ouvrir, fermer: fermer,
    liste: liste, categories: categories, definir: definir, ajouter: ajouter, retirer: retirer, libelle: function (c) { return LIBELLES[c] || c; },
    reglerPublic: reglerPublic, reglerMode: reglerMode, reglerTheme: reglerTheme, reglerCouche: reglerCouche, dupliquerEffet: creerCopie, supprimerEffet: supprimeCopie, reinitialiserEffet: reinitialiserEffet,
    reinitialiser: reinitialiser, exporter: exporter, importer: importer
  };
})(typeof window !== 'undefined' ? window : this);
