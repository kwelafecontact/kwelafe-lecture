/*!
 * KwFX Réglages — Kwélafé Production · kwelafeproduction.com
 *
 * Bouton « Réglages » et panneau pour modifier les phrases que KwFX affiche dans les jeux
 * (bravo, encouragements, pépite, victoire, « presque »...) et les onomatopées : changer,
 * ajouter, retirer, rétablir. Pensé pour le toucher (iPad, iPhone) comme pour la souris.
 *
 * Utilisation (après kwelafe-fx.js) :
 *   <script src="kwelafe-fx-reglages.js"></script>
 *   KwFX.reglages.installer();                    // bouton flottant « Réglages »
 *   KwFX.reglages.installer({ nav: '#kwnav .kwnav-in' });   // en plus, un lien dans une barre de navigation
 *   KwFX.reglages.ouvrir();                       // ouvrir le panneau à la main
 *
 * Les phrases choisies sont gardées sur l'appareil (localStorage) et réappliquées à chaque
 * chargement, même sans appeler installer(), dès que ce fichier est présent. Les listes de
 * KwFX sont modifiées sur place : le jeu en cours utilise les nouvelles phrases tout de suite.
 *
 * Autres appels : KwFX.reglages.liste(), .definir(cat, [phrases]), .ajouter(cat, texte),
 * .retirer(cat, index), .reinitialiser(cat), .exporter(), .importer(texteJson), .categories().
 * Une catégorie s'écrit « m:serie » (messages) ou « o:coupe » (onomatopées).
 */
(function (global) {
  'use strict';
  var KwFX = global.KwFX;
  if (!KwFX || !KwFX.messages) { if (global.console) console.error('KwFX Réglages : chargez kwelafe-fx.js avant ce fichier.'); return; }
  if (KwFX.reglages) return;

  var CLE = 'kwfx-reglages-v1', MAX_PHRASES = 40, MAX_MSG = 40, MAX_ONO = 14;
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

  /* phrases d'origine, relevées avant toute modification */
  var origine = {};
  categories().forEach(function (c) { origine[c] = source(c).slice(); });

  function nettoie(txt, cat) {
    var max = cat.charAt(0) === 'o' ? MAX_ONO : MAX_MSG;
    var t = String(txt == null ? '' : txt).replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim();
    return t.length > max ? t.slice(0, max).trim() : t;
  }
  function liste(cat) { return valide(cat) ? source(cat).slice() : []; }
  function ecrireSur(cat, phrases) { var a = source(cat); a.splice.apply(a, [0, a.length].concat(phrases)); }

  function lire() { try { var s = JSON.parse(global.localStorage.getItem(CLE)); return s && typeof s === 'object' ? s : {}; } catch (e) { return {}; } }
  function garder() {
    var out = {};
    categories().forEach(function (c) { if (JSON.stringify(source(c)) !== JSON.stringify(origine[c])) out[c] = source(c).slice(); });
    try { if (Object.keys(out).length) global.localStorage.setItem(CLE, JSON.stringify(out)); else global.localStorage.removeItem(CLE); } catch (e) { /* stockage indisponible : les réglages durent le temps de la page */ }
    try { document.dispatchEvent(new CustomEvent('kwfx-reglages', { detail: out })); } catch (e) { /* rien */ }
  }

  function definir(cat, phrases) {
    if (!valide(cat) || !Array.isArray(phrases)) return false;
    var vus = {}, net = [];
    phrases.forEach(function (p) { var t = nettoie(p, cat), k = t.toLowerCase(); if (t && !vus[k] && net.length < MAX_PHRASES) { vus[k] = 1; net.push(t); } });
    if (!net.length) net = origine[cat].slice();       // une liste vide casserait les messages : on garde l'origine
    ecrireSur(cat, net); garder(); return true;
  }
  function ajouter(cat, txt) {
    if (!valide(cat)) return false;
    var t = nettoie(txt, cat); if (!t) return false;
    var l = liste(cat); if (l.length >= MAX_PHRASES || l.some(function (p) { return p.toLowerCase() === t.toLowerCase(); })) return false;
    l.push(t); return definir(cat, l);
  }
  function retirer(cat, i) { var l = liste(cat); if (!valide(cat) || i < 0 || i >= l.length) return false; l.splice(i, 1); return definir(cat, l); }
  function reinitialiser(cat) {
    (cat ? [cat] : categories()).forEach(function (c) { if (valide(c)) ecrireSur(c, origine[c].slice()); });
    garder(); return true;
  }
  function exporter() { var o = {}; categories().forEach(function (c) { o[c] = source(c).slice(); }); return JSON.stringify(o, null, 2); }
  function importer(texte) {
    var o; try { o = JSON.parse(texte); } catch (e) { return false; }
    if (!o || typeof o !== 'object') return false;
    var n = 0; Object.keys(o).forEach(function (c) { if (valide(c) && Array.isArray(o[c]) && definir(c, o[c])) n++; });
    return n > 0;
  }

  /* on réapplique ce qui a été choisi lors d'une visite précédente */
  (function appliquer() { var s = lire(); Object.keys(s).forEach(function (c) { if (valide(c) && Array.isArray(s[c])) { var vus = {}, net = []; s[c].forEach(function (p) { var t = nettoie(p, c), k = t.toLowerCase(); if (t && !vus[k] && net.length < MAX_PHRASES) { vus[k] = 1; net.push(t); } }); if (net.length) ecrireSur(c, net); } }); })();

  /* ------------------------------------------------------------------ interface */
  var racine = null, cat = ORDRE[0], retour = null;
  var CSS = [
    '.kwfx-rg-btn{position:fixed;right:22px;bottom:22px;z-index:2147483000;min-height:48px;padding:0 18px;border:0;border-radius:99px;background:#1E5AA8;color:#fff;font:800 16px/1 system-ui,-apple-system,sans-serif;box-shadow:0 8px 22px rgba(0,0,0,.35);cursor:pointer;touch-action:manipulation}',
    '.kwfx-rg-btn:focus-visible,.kwfx-rg *:focus-visible{outline:3px solid #FFD23F;outline-offset:2px}',
    '.kwfx-rg{position:fixed;inset:0;z-index:2147483001;display:flex;align-items:center;justify-content:center;background:rgba(6,12,24,.7);font:16px/1.4 system-ui,-apple-system,sans-serif}',
    '.kwfx-rg[hidden]{display:none}',
    '.kwfx-rg-c{width:min(640px,94vw);max-height:92vh;overflow:auto;background:#14213D;color:#EEF2F8;border-radius:22px;padding:18px 18px 16px;box-shadow:0 24px 60px rgba(0,0,0,.5);-webkit-overflow-scrolling:touch}',
    '.kwfx-rg-t{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 10px}',
    '.kwfx-rg-t h2{margin:0;font:800 22px/1.1 system-ui,-apple-system,sans-serif}',
    '.kwfx-rg p{margin:.2em 0 .8em;color:#B8C4DA;font-size:14px}',
    '.kwfx-rg select,.kwfx-rg input,.kwfx-rg textarea{width:100%;min-height:46px;padding:8px 12px;border-radius:12px;border:2px solid #34456B;background:#0E1626;color:#fff;font:16px system-ui,-apple-system,sans-serif}',
    '.kwfx-rg textarea{min-height:150px;font:14px ui-monospace,Menlo,monospace}',
    '.kwfx-rg button{min-height:46px;min-width:46px;padding:0 14px;border:0;border-radius:12px;background:#2D4170;color:#fff;font:800 15px system-ui,-apple-system,sans-serif;cursor:pointer;touch-action:manipulation}',
    '.kwfx-rg button.ok{background:#2A9D5C}.kwfx-rg button.or{background:#FFD23F;color:#14213D}.kwfx-rg button.ko{background:#B3263A}',
    '.kwfx-rg-l{list-style:none;margin:10px 0;padding:0;display:grid;gap:8px}',
    '.kwfx-rg-l li{display:flex;gap:8px}',
    '.kwfx-rg-l li input{flex:1}',
    '.kwfx-rg-r{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}',
    '.kwfx-rg-ap{margin:12px 0 4px;min-height:54px;display:grid;place-items:center;border-radius:14px;background:#0E1626;color:#FFD23F;font:900 24px system-ui,-apple-system,sans-serif;text-align:center;padding:6px 10px}',
    '.kwfx-rg-m{min-height:20px;color:#8FE0B0;font-size:14px;margin-top:6px}'
  ].join('\n');

  function el(tag, attrs, texte) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (k === 'class') e.className = attrs[k]; else e.setAttribute(k, attrs[k]); });
    if (texte != null) e.textContent = texte;
    return e;
  }
  function message(txt) { var m = racine && racine.querySelector('.kwfx-rg-m'); if (m) { m.textContent = txt || ''; } }

  function construire() {
    if (racine) return;
    if (!document.getElementById('kwfx-rg-css')) { var st = el('style', { id: 'kwfx-rg-css' }); st.textContent = CSS; document.head.appendChild(st); }
    racine = el('div', { class: 'kwfx-rg', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Réglages des phrases KwFX', hidden: '' });
    var c = el('div', { class: 'kwfx-rg-c' }); racine.appendChild(c);
    racine.addEventListener('click', function (e) { if (e.target === racine) fermer(); });
    racine.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermer(); });
    document.body.appendChild(racine);
  }

  function dessiner() {
    var c = racine.querySelector('.kwfx-rg-c'); c.textContent = '';
    var tete = el('div', { class: 'kwfx-rg-t' }); tete.appendChild(el('h2', null, 'Réglages des phrases'));
    var x = el('button', { type: 'button', 'aria-label': 'Fermer' }, 'Fermer'); x.addEventListener('click', fermer); tete.appendChild(x); c.appendChild(tete);
    c.appendChild(el('p', null, 'Choisis la situation, puis change, ajoute ou retire les phrases que le jeu affiche. C\'est gardé sur cet appareil.'));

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
      var sup = el('button', { type: 'button', class: 'ko', 'aria-label': 'Retirer cette phrase' }, 'Retirer');
      sup.addEventListener('click', function () {
        if (source(cat).length <= 1) { message('Il faut garder au moins une phrase.'); return; }
        retirer(cat, i); dessiner(); message('Phrase retirée.');
      });
      li.appendChild(inp); li.appendChild(sup); ul.appendChild(li);
    });
    c.appendChild(ul);

    var ajout = el('div', { class: 'kwfx-rg-r' });
    var nouv = el('input', { type: 'text', placeholder: 'Nouvelle phrase', maxlength: String(cat.charAt(0) === 'o' ? MAX_ONO : MAX_MSG), 'aria-label': 'Nouvelle phrase', autocomplete: 'off' }); nouv.style.flex = '1';
    var bAj = el('button', { type: 'button', class: 'ok' }, 'Ajouter');
    function faireAjout() {
      if (ajouter(cat, nouv.value)) { dessiner(); message('Phrase ajoutée.'); }
      else message(source(cat).length >= MAX_PHRASES ? 'Liste pleine (' + MAX_PHRASES + ' phrases au plus).' : 'Écris une phrase nouvelle.');
    }
    bAj.addEventListener('click', faireAjout); nouv.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); faireAjout(); } });
    ajout.appendChild(nouv); ajout.appendChild(bAj); c.appendChild(ajout);

    var ap = el('div', { class: 'kwfx-rg-ap', 'aria-live': 'polite' }, 'Aperçu'); c.appendChild(ap);
    var actions = el('div', { class: 'kwfx-rg-r' });
    var bAp = el('button', { type: 'button', class: 'or' }, 'Aperçu au hasard');
    bAp.addEventListener('click', function () { var l = source(cat); ap.textContent = l[Math.floor(Math.random() * l.length)]; });
    var bRe = el('button', { type: 'button' }, 'Rétablir cette liste');
    bRe.addEventListener('click', function () { reinitialiser(cat); dessiner(); message('Liste d\'origine rétablie.'); });
    var bTout = el('button', { type: 'button' }, 'Tout rétablir');
    bTout.addEventListener('click', function () { if (global.confirm('Rétablir toutes les phrases d\'origine ?')) { reinitialiser(); dessiner(); message('Toutes les listes sont rétablies.'); } });
    actions.appendChild(bAp); actions.appendChild(bRe); actions.appendChild(bTout); c.appendChild(actions);

    var det = el('details'); det.style.marginTop = '12px';
    var sm = el('summary', null, 'Copier ou coller tous les réglages'); sm.style.cssText = 'cursor:pointer;font-weight:800;min-height:44px;display:flex;align-items:center';
    var ta = el('textarea', { 'aria-label': 'Réglages au format texte', spellcheck: 'false' }); ta.value = exporter();
    var bIm = el('button', { type: 'button', class: 'ok' }, 'Appliquer ce texte'); bIm.style.marginTop = '8px';
    bIm.addEventListener('click', function () { if (importer(ta.value)) { dessiner(); message('Réglages appliqués.'); } else message('Texte non reconnu : rien n\'a changé.'); });
    det.appendChild(sm); det.appendChild(ta); det.appendChild(bIm); c.appendChild(det);

    c.appendChild(el('div', { class: 'kwfx-rg-m', role: 'status' }));
  }

  function ouvrir() { construire(); dessiner(); retour = document.activeElement; racine.hidden = false; var s = racine.querySelector('select'); if (s) s.focus(); }
  function fermer() { if (racine) racine.hidden = true; if (retour && retour.focus) { try { retour.focus(); } catch (e) { /* rien */ } } }

  function installer(o) {
    o = o || {};
    function pret() {
      if (o.bouton !== false && !document.querySelector('.kwfx-rg-btn')) {
        if (!document.getElementById('kwfx-rg-css')) { var st = el('style', { id: 'kwfx-rg-css' }); st.textContent = CSS; document.head.appendChild(st); }
        var b = el('button', { type: 'button', class: 'kwfx-rg-btn', 'aria-label': 'Réglages des phrases' }, 'Réglages');
        if (o.position === 'gauche') { b.style.right = 'auto'; b.style.left = '22px'; }
        b.addEventListener('click', ouvrir); document.body.appendChild(b);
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

  KwFX.reglages = { installer: installer, ouvrir: ouvrir, fermer: fermer, liste: liste, categories: categories, definir: definir, ajouter: ajouter, retirer: retirer, reinitialiser: reinitialiser, exporter: exporter, importer: importer, libelle: function (c) { return LIBELLES[c] || c; } };
})(typeof window !== 'undefined' ? window : this);
