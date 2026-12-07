/* Pêche de rivière : couche « vrai jeu ».
   12 postes de rivière à débloquer (étoiles), un défi par poste, un carnet des poissons rencontrés, un score lisible
   (points, étoiles, temps) et un menu épuré : les réglages de simulation restent là, mais repliés.
   Ne change ni le moteur de pêche ni KwFX. Tout est facultatif : une erreur ici ne gêne jamais le jeu.
   Aucun achat, aucun minuteur qui culpabilise, aucune voix. */
(function () {
  'use strict';
  if (window.__kwpJeu) return;
/* pas de sélection bleue en touchant plusieurs fois l'écran */
  ['selectstart','dblclick','contextmenu'].forEach(function (ev) { document.addEventListener(ev, function (e) { var n = e.target && e.target.tagName; if (n === 'INPUT' || n === 'TEXTAREA') return; e.preventDefault(); }, { passive: false }); });
  var $ = function (i) { return document.getElementById(i); };
  var KEY = 'kw-peche-parcours';

  /* Les 12 postes : de vraies rivières et bassins de La Réunion. Le défi est un second objectif, à côté des points. */
  var POSTES = [
    { nom: 'Bras de la Plaine', defi: { t: 'prises', n: 3, txt: 'Attrape 3 poissons' } },
    { nom: 'Rivière Langevin', defi: { t: 'especes', n: 2, txt: 'Attrape 2 espèces différentes' } },
    { nom: 'Rivière des Roches', defi: { t: 'serie', n: 2, txt: 'Fais une série de 2 prises' } },
    { nom: 'Bassin La Paix', defi: { t: 'prises', n: 5, txt: 'Attrape 5 poissons' } },
    { nom: 'Rivière du Mât', defi: { t: 'especes', n: 3, txt: 'Attrape 3 espèces différentes' } },
    { nom: 'Rivière de l’Est', defi: { t: 'serie', n: 3, txt: 'Fais une série de 3 prises' } },
    { nom: 'Bassin Cormoran', defi: { t: 'chevaquine', n: 1, txt: 'Attrape une chevaquine' } },
    { nom: 'Rivière Saint-Jean', defi: { t: 'prises', n: 6, txt: 'Attrape 6 poissons' } },
    { nom: 'Rivière des Remparts', defi: { t: 'anguille', n: 1, txt: 'Attrape une anguille marbrée' } },
    { nom: 'Bras de Cilaos', defi: { t: 'serie', n: 4, txt: 'Fais une série de 4 prises' } },
    { nom: 'Rivière des Galets', defi: { t: 'especes', n: 4, txt: 'Attrape 4 espèces différentes' } },
    { nom: 'Rivière Saint-Étienne', defi: { t: 'prises', n: 8, txt: 'Attrape 8 poissons' } }
  ];

  /* Fiches du carnet : les infos de réglementation viennent du bestiaire du jeu. */
  var ESP = [
    { id: 'cabot', nom: 'Cabot bouche ronde', latin: 'Sicyopterus lagocephalus', statut: 'Pêche interdite (adultes)', ou: 'Au fond, entre les pierres', info: 'Il remonte les cours d’eau ; la protection de sa migration est essentielle.' },
    { id: 'chevaquine', nom: 'Chevaquine', latin: 'Crevette d’eau douce', statut: 'Vit dans les rivières de l’île', ou: 'Au fond, près des roches', info: 'Elle se cache dans les creux des roches du lit de la rivière.' },
    { id: 'anguille', nom: 'Anguille marbrée', latin: 'Anguilla marmorata', statut: 'Pêche encadrée', ou: 'Au fond, sur les roches', info: 'Ne pas confondre avec les anguilles bicolore et du Mozambique, interdites à la pêche.' },
    { id: 'truite', nom: 'Truite arc-en-ciel', latin: 'Oncorhynchus mykiss', statut: 'Introduite · pêche réglementée', ou: 'Près de la surface', info: 'Périodes et lieux de pêche strictement encadrés.' },
    { id: 'tilapia', nom: 'Tilapia', latin: 'Oreochromis sp.', statut: 'Espèce introduite', ou: 'Près de la surface, eaux calmes', info: 'Espèce introduite. Ne jamais la relâcher dans une rivière réelle.' }
  ];

  function lire() {
    try { var o = JSON.parse(localStorage.getItem(KEY) || '{}'); o.stars = o.stars || {}; o.defi = o.defi || {}; o.album = o.album || {}; return o; }
    catch (e) { return { stars: {}, defi: {}, album: {} }; }
  }
  function ecrire(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function ouvert(n, s) { return n === 1 || (s.stars[n - 1] || 0) >= 1; }
  function courant(s) { var n = 1; for (var i = 1; i <= 12; i++) if (ouvert(i, s)) n = i; return n; }
  function etoilesTxt(k) { var h = ''; for (var i = 0; i < 3; i++) h += '<i class="' + (i < k ? 'on' : 'off') + '">★</i>'; return h; }
  function niveauActuel() { var l = $('level'); return Math.max(1, Math.min(12, parseInt(l && l.value, 10) || 1)); }

  /* ---------- Style ---------- */
  var css = document.createElement('style');
  css.id = 'kwj-css';
  css.textContent = [
    '#kwp-top #hud{display:none!important}',
    '#kwp-score{display:flex;align-items:center;gap:10px;align-self:center;width:min(100%,430px);box-sizing:border-box;margin:0;padding:3px 14px;border-radius:999px;background:var(--kwp-glass,rgba(10,38,42,.82));border:1px solid rgba(255,255,255,.18);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#fff;font:700 13px system-ui;font-variant-numeric:tabular-nums;height:28px}',
    '#kwp-score b{font-size:17px;color:#ffe29a;min-width:30px;text-align:right}',
    '#kwp-score small{font:600 11px system-ui;opacity:.8;margin-left:-6px}',
    '#kwp-score .kwj-barre{position:relative;flex:1;height:10px;border-radius:5px;background:rgba(255,255,255,.18);overflow:visible}',
    '#kwp-score .kwj-barre i{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:linear-gradient(90deg,#f1b94f,#ffe29a);width:0;transition:width .25s}',
    '#kwp-score .kwj-barre u{position:absolute;top:50%;transform:translate(-50%,-52%);text-decoration:none;font-size:16px;line-height:1;color:rgba(255,255,255,.45);text-shadow:0 1px 2px rgba(0,0,0,.5)}',
    '#kwp-score .kwj-barre u.on{color:#ffd24a;text-shadow:0 0 8px rgba(255,210,74,.9)}',
    '#kwp-score .kwj-tps{min-width:38px;text-align:right}',
    '#kwj-combo{display:none;flex:none;font:800 13px system-ui;color:#14373a;background:linear-gradient(180deg,#ffe29a,#f1b94f);border-radius:999px;padding:2px 9px;box-shadow:0 0 10px rgba(255,210,74,.7);animation:kwjpop .35s}#kwj-combo.on{display:inline-block}',
    '@keyframes kwjpop{0%{transform:scale(.6)}60%{transform:scale(1.25)}100%{transform:scale(1)}}',
    '#kwj-chrono{display:none;align-self:center;width:min(100%,430px);box-sizing:border-box;margin:3px 0 0;padding:3px 12px;border-radius:999px;background:rgba(20,55,58,.94);color:#fff;font:700 12px system-ui;position:relative;overflow:hidden;text-align:center;line-height:20px}#kwj-chrono.on{display:block}',
    '#kwj-chrono i{position:absolute;left:0;top:0;bottom:0;background:rgba(241,185,79,.38);width:100%;transition:width .2s linear}#kwj-chrono span{position:relative}',
    '#kwj-chrono.ok{background:#2f9e5b}#kwj-chrono.ko{background:#a84040}',
    '#kwj-auto{position:relative;height:5px;border-radius:3px;background:rgba(255,255,255,.2);margin-top:8px;overflow:hidden}#kwj-auto i{position:absolute;left:0;top:0;bottom:0;background:#ffe29a;width:100%}',
    '#kwj-toast{position:fixed;z-index:30;right:max(20px,env(safe-area-inset-right));top:150px;width:min(44vw,250px);box-sizing:border-box;padding:12px 14px;border-radius:16px;background:rgba(10,38,42,.9);border:1px solid rgba(255,226,154,.55);color:#fff;font:600 14px/1.35 system-ui;pointer-events:none;opacity:0;transform:translateY(8px);transition:opacity .3s,transform .3s}',
    '#kwj-toast.on{opacity:1;transform:none}#kwj-toast b{display:block;color:#ffe29a;font-size:15px;margin-bottom:3px}',
    '.kwj-ecran{position:fixed;inset:0;z-index:70;background:linear-gradient(180deg,rgba(6,34,38,.97),rgba(8,52,56,.97));color:#fff;font-family:system-ui;overflow:auto;padding:max(16px,env(safe-area-inset-top)) max(20px,env(safe-area-inset-right)) max(20px,env(safe-area-inset-bottom)) max(20px,env(safe-area-inset-left));box-sizing:border-box}',
    '.kwj-ecran[hidden]{display:none}',
    '.kwj-tete{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px}.kwj-tete h2{margin:0;font-size:21px;color:#ffe29a}',
    '.kwj-tete button,.kwj-btn{min-height:46px;padding:0 18px;border-radius:23px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.12);color:#fff;font:700 15px system-ui;cursor:pointer}',
    '.kwj-sous{margin:0 0 12px;font-size:14px;color:#cfe8e0}',
    '.kwj-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:12px}',
    '.kwj-poste{position:relative;min-height:104px;padding:10px 10px 8px;border-radius:18px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.09);color:#fff;text-align:left;font:600 13px/1.25 system-ui;cursor:pointer;display:flex;flex-direction:column;gap:3px}',
    '.kwj-poste b{font-size:22px;color:#ffe29a;line-height:1}.kwj-poste .et{font-size:18px;letter-spacing:2px;color:#ffd24a;margin-top:auto}',
    '.kwj-poste .et i,#kwj-stars-dep i{font-style:normal}.kwj-poste .et i.off,#kwj-stars-dep i.off{color:rgba(255,255,255,.28)}#kwj-stars-dep{font-size:24px;letter-spacing:3px;color:#ffd24a}.kwj-poste .df{font-size:11px;color:#9fe3b3}.kwj-poste.cur{border-color:#ffe29a;box-shadow:0 0 0 2px rgba(255,226,154,.35)}',
    '.kwj-poste.ferme{opacity:.55;cursor:default}.kwj-poste.ferme .et{color:#9fb7b2;font-size:15px;letter-spacing:0}',
    '#kwj-cartes{grid-template-columns:repeat(auto-fill,minmax(210px,1fr))}.kwj-carte{padding:12px;border-radius:18px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.09);display:flex;flex-direction:column;gap:4px;font:500 13px/1.35 system-ui}',
    '.kwj-carte canvas{width:100%;max-width:150px;height:auto;aspect-ratio:2/1;align-self:center}.kwj-carte.inconnu canvas{filter:brightness(0);opacity:.35}',
    '.kwj-carte strong{font-size:15px;color:#ffe29a}.kwj-carte em{color:#cfe8e0;font-style:italic;font-size:12px}.kwj-carte .rec{color:#9fe3b3;font-size:12px}',
    '#kwp-start .kwj-ligne{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin:12px 0 2px}',
    '#kwp-start .kwj-ligne button{min-height:46px;padding:0 18px;border-radius:23px;border:1px solid rgba(255,255,255,.35);background:rgba(10,38,42,.7);color:#fff;font:700 15px system-ui;cursor:pointer}',
    '#kwp-start .kwj-mission{display:block;margin-top:6px;font-size:15px;color:#ffe9a8}',
    '#kwp-end .kwj-suite{display:none}#kwp-end.kwj-ok #kwp-end-next{display:block;background:linear-gradient(180deg,#ffe29a,#f1b94f);color:#14373a;border:0}',
    '#kwp-end.kwj-ok #kwp-end-back{background:rgba(10,38,42,.82);color:#fff;border:1px solid rgba(255,255,255,.28)}',
    '#kwj-reglages{margin:0 0 8px}#kwj-reglages>summary{min-height:46px;display:flex;align-items:center;font:700 15px system-ui;cursor:pointer;color:#ffe29a}',
    '#kwj-menu-jeu{display:flex;flex-wrap:wrap;gap:10px;margin:0 0 12px}#kwj-menu-jeu button{flex:1 1 130px;min-height:48px;border-radius:16px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.12);color:#fff;font:700 15px system-ui;cursor:pointer}',
    '#kwj-menu-jeu #kwj-m-rejouer{background:linear-gradient(180deg,#ffe29a,#f1b94f);color:#14373a;border:0}',
    '#kw-v2-modal.kwj-prise{background:rgba(6,27,29,.35);align-items:flex-end}',
    '#kw-v2-modal.kwj-prise .kw-v2-content{width:min(560px,100%);padding:12px 16px;border-radius:20px 20px 16px 16px;max-height:80dvh}',
    '#kw-v2-modal.kwj-prise .kw-v2-head{margin-bottom:2px}#kw-v2-modal.kwj-prise h2{font-size:20px;color:#ffe29a}',
    '#kw-v2-modal.kwj-prise #kw-v2-body canvas,#kw-v2-modal.kwj-prise #kw-v2-body img{max-height:64px;width:auto;max-width:40%;float:left;margin:0 12px 0 0}',
    '#kw-v2-modal.kwj-prise #kw-v2-body h3{margin:4px 0 2px;font-size:17px}#kw-v2-modal.kwj-prise #kw-v2-body p{margin:2px 0;font-size:14px}',
    '#kw-v2-modal.kwj-prise .kw-v2-actions{clear:both;flex-direction:row;gap:12px;margin-top:10px}#kw-v2-modal.kwj-prise .kw-v2-actions button{min-height:52px;font-size:16px;font-weight:700}',
    '#kw-v2-modal.kwj-prise .kw-v2-actions button:first-child{background:linear-gradient(180deg,#ffe29a,#f1b94f);color:#14373a;border:0}',
    '#kw-v2-modal.kwj-prise .kw-v2-note{clear:both;font-size:12px!important;opacity:.85}',
    'body.kwj-fin #bait-hud,body.kwj-fin #cast-hud,body.kwj-fin #fly-controls,body.kwj-fin #toc-controls{visibility:hidden}body.kwj-fin #result{font-size:14px;line-height:1.3;pointer-events:auto;overflow:auto;-webkit-overflow-scrolling:touch}@media (orientation:portrait){body.kwj-fin #result{top:38%;max-height:36dvh}}',
    '#kwj-mode{flex:1 1 100%;display:flex;gap:10px}#kwj-mode button{flex:1;min-height:48px;font-size:14px}#kwj-mode button[aria-pressed=true]{background:rgba(255,226,154,.28);border-color:#ffe29a;color:#ffe29a}',
    '@media (max-width:520px) and (orientation:portrait){#kwj-toast{top:auto;bottom:210px}}',
    '@media (max-height:520px){#kwj-chrono{margin-top:34px}#kwp-score{padding:2px 12px;height:26px}#kwj-toast{top:170px;font-size:12px;padding:6px 10px}.kwj-grille{grid-template-columns:repeat(auto-fill,minmax(112px,1fr))}.kwj-poste{min-height:92px}}'
  ].join('');
  document.head.appendChild(css);

  function mk(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }

  /* ---------- Démarrer un poste ---------- */
  function jouerPoste(n) {
    try {
      var l = $('level'); if (l) { l.value = String(n); l.dispatchEvent(new Event('change', { bubbles: true })); }
      fermer(ecranPostes); fermer(ecranCarnet);
      document.body.classList.remove('kwp-open');
      var r = $('restart'); if (r) r.click();
    } catch (e) {}
  }
  function fermer(e) { if (e) e.hidden = true; }

  /* ---------- Écran des postes ---------- */
  var ecranPostes = mk('div', 'kwj-ecran'); ecranPostes.id = 'kwp-postes'; ecranPostes.hidden = true;
  ecranPostes.setAttribute('role', 'dialog'); ecranPostes.setAttribute('aria-label', 'Les postes de la rivière');
  ecranPostes.innerHTML = '<div class="kwj-tete"><h2>Les postes de la rivière</h2><button type="button" id="kwj-x1">Fermer</button></div><p class="kwj-sous" id="kwj-total"></p><div class="kwj-grille" id="kwj-grille"></div>';
  document.body.appendChild(ecranPostes);
  function dessinerPostes() {
    var s = lire(), g = $('kwj-grille'), tot = 0; g.textContent = '';
    for (var i = 1; i <= 12; i++) tot += s.stars[i] || 0;
    $('kwj-total').textContent = tot + ' / 36 étoiles · Réussis un poste pour ouvrir le suivant.';
    POSTES.forEach(function (p, k) {
      var n = k + 1, open = ouvert(n, s), b = mk('button', 'kwj-poste' + (open ? '' : ' ferme') + (n === niveauActuel() ? ' cur' : ''));
      b.type = 'button'; b.setAttribute('data-n', n);
      b.innerHTML = '<b>' + n + '</b><span>' + p.nom + '</span>' + (open ? '<span class="et">' + etoilesTxt(s.stars[n] || 0) + '</span>' + (s.defi[n] ? '<span class="df">✓ défi réussi</span>' : '<span class="df">' + p.defi.txt + '</span>') : '<span class="et">🔒 fermé</span>');
      if (!open) b.setAttribute('aria-disabled', 'true');
      b.onclick = function () { if (open) jouerPoste(n); else $('kwj-total').textContent = 'Réussis d’abord le poste ' + (n - 1) + ' (au moins 1 étoile).'; };
      g.appendChild(b);
    });
  }
  function ouvrirPostes() { dessinerPostes(); ecranPostes.hidden = false; document.body.classList.remove('kwp-open'); }
  $('kwj-x1').onclick = function () { fermer(ecranPostes); };

  /* ---------- Carnet des poissons ---------- */
  var ecranCarnet = mk('div', 'kwj-ecran'); ecranCarnet.id = 'kwp-carnet'; ecranCarnet.hidden = true;
  ecranCarnet.setAttribute('role', 'dialog'); ecranCarnet.setAttribute('aria-label', 'Mon carnet de poissons');
  ecranCarnet.innerHTML = '<div class="kwj-tete"><h2>Mon carnet de poissons</h2><button type="button" id="kwj-x2">Fermer</button></div><p class="kwj-sous" id="kwj-nb"></p><div class="kwj-grille" id="kwj-cartes"></div>';
  document.body.appendChild(ecranCarnet);
  function vignette(id) {
    var c = document.createElement('canvas'); c.width = 192; c.height = 96;
    try {
      var t = window.riverBestiary && window.riverBestiary.texture(id, false);
      if (t) { c.getContext('2d').drawImage(t, 0, 0, 192, 96); return c; }
    } catch (e) {}
    var x = c.getContext('2d'); x.fillStyle = '#9ab'; x.beginPath(); x.ellipse(96, 48, 60, 24, 0, 0, 6.3); x.fill();
    return c;
  }
  function dessinerCarnet() {
    var s = lire(), g = $('kwj-cartes'), k = 0; g.textContent = '';
    ESP.forEach(function (e) {
      var a = s.album[e.id], d = !!a; if (d) k++;
      var c = mk('div', 'kwj-carte' + (d ? '' : ' inconnu'));
      c.appendChild(vignette(e.id));
      c.insertAdjacentHTML('beforeend', d
        ? '<strong>' + e.nom + '</strong><em>' + e.latin + '</em><span>' + e.statut + '</span><span>Où ? ' + e.ou + '</span><span>' + e.info + '</span><span class="rec">' + a.n + ' prise' + (a.n > 1 ? 's' : '') + ' · record ' + a.g + ' g</span>'
        : '<strong>?</strong><span>Pas encore attrapé. ' + e.ou + '.</span>');
      g.appendChild(c);
    });
    $('kwj-nb').textContent = k + ' / ' + ESP.length + ' espèces découvertes. Attrape-les toutes !';
  }
  function ouvrirCarnet() { dessinerCarnet(); ecranCarnet.hidden = false; document.body.classList.remove('kwp-open'); }
  $('kwj-x2').onclick = function () { fermer(ecranCarnet); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { fermer(ecranPostes); fermer(ecranCarnet); } });

  /* ---------- Défi du jour : un poste choisi chaque jour parmi ceux déjà ouverts, une raison de revenir demain ---------- */
  function aujourdhui() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function posteDuJour(s) {
    var d = new Date(), jour = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000), liste = [];
    for (var i = 1; i <= 12; i++) if (ouvert(i, s)) liste.push(i);
    return liste[jour % liste.length];
  }
  function jouerDuJour() {
    var s = lire(), n = posteDuJour(s);
    if (!s.jour || s.jour.date !== aujourdhui()) s.jour = { date: aujourdhui(), n: n, fait: false };
    ecrire(s); jouerPoste(s.jour.n);
  }
  function majJour() {
    var b = $('kwj-b-jour'); if (!b) return;
    var s = lire(), fait = s.jour && s.jour.date === aujourdhui() && s.jour.fait;
    b.textContent = fait ? 'Défi du jour ✓' : 'Défi du jour';
  }

  /* ---------- Écran de départ : un poste, un défi ---------- */
  var st = $('kwp-start');
  function majDepart() {
    if (!st) return;
    var s = lire(), n = niveauActuel(), p = POSTES[n - 1];
    var par = st.querySelector('p');
    if (par) par.textContent = 'Poste ' + n + ' · ' + p.nom;
    var m = $('kwj-mission');
    if (!m) { m = mk('span', 'kwj-mission'); m.id = 'kwj-mission'; if (par) par.insertAdjacentElement('afterend', m); }
    m.textContent = 'Défi : ' + p.defi.txt;
    var etoiles = s.stars[n] || 0;
    var b = $('kwj-stars-dep');
    if (!b) { b = mk('span', 'kwp-sub'); b.id = 'kwj-stars-dep'; var pl = $('kwp-play'); if (pl) pl.insertAdjacentElement('beforebegin', b); }
    b.innerHTML = etoiles ? etoilesTxt(etoiles) : '';
    majJour();
  }
  if (st) {
    var lg = mk('div', 'kwj-ligne', '<button type="button" id="kwj-b-jour">Défi du jour</button><button type="button" id="kwj-b-postes">Les postes</button><button type="button" id="kwj-b-carnet">Mon carnet</button>');
    var pl = $('kwp-play'); if (pl) pl.insertAdjacentElement('afterend', lg);
    $('kwj-b-postes').onclick = ouvrirPostes; $('kwj-b-carnet').onclick = ouvrirCarnet; $('kwj-b-jour').onclick = jouerDuJour;
    var s0 = lire(), l0 = $('level'); if (l0) l0.value = String(courant(s0));
    majDepart();
  }

  /* ---------- Score lisible (points, étoiles, temps) ---------- */
  var top = $('kwp-top');
  var sc = mk('div'); sc.id = 'kwp-score'; sc.setAttribute('aria-live', 'off');
  sc.innerHTML = '<b id="kwj-pts">0</b><small>pts</small><span class="kwj-barre"><i id="kwj-fill"></i><u id="kwj-e1" style="left:52.6%">★</u><u id="kwj-e2" style="left:73.7%">★</u><u id="kwj-e3" style="left:100%">★</u></span><span id="kwj-combo"></span><span class="kwj-tps" id="kwj-tps">2:00</span>';
  if (top) top.appendChild(sc);
  var chr = mk('div'); chr.id = 'kwj-chrono'; chr.innerHTML = '<i></i><span></span>'; if (top) top.appendChild(chr);

  /* ---------- Message bref ---------- */
  var toastEl = mk('div'); toastEl.id = 'kwj-toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl);
  var toastT = 0;
  function toast(titre, texte, ms) {
    toastEl.innerHTML = '<b>' + titre + '</b>' + texte; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('on'); }, ms || 3600);
  }

  /* ---------- Suivi d'une partie ---------- */
  var runs = new WeakMap();
  function run(g) { var r = runs.get(g); if (!r) { r = { esp: {}, defi: false, vu: false }; runs.set(g, r); } return r; }
  function defiAtteint(n, g, r) {
    var d = POSTES[n - 1].defi, k = Object.keys(r.esp).length;
    if (d.t === 'prises') return g.prises >= d.n;
    if (d.t === 'especes') return k >= d.n;
    if (d.t === 'serie') return g.serieMax >= d.n;
    if (d.t === 'chevaquine') return (r.esp.chevaquine || 0) >= d.n;
    if (d.t === 'anguille') return (r.esp.anguille || 0) >= d.n;
    return false;
  }
  function nomEsp(id) { for (var i = 0; i < ESP.length; i++) if (ESP[i].id === id) return ESP[i]; return null; }

  function enrober(nom, apres, avant) {
    try {
      var P = Riviere.prototype, o = P[nom];
      if (typeof o !== 'function' || o.__kwj) return;
      var n = function () {
        var ctx = null; try { ctx = avant ? avant(this) : null; } catch (e) {}
        var res = o.apply(this, arguments);
        try { apres(this, ctx); } catch (e) {}
        return res;
      };
      n.__kwj = 1; P[nom] = n;
    } catch (e) {}
  }

  /* Les prises passent par le choix « remettre ou garder » de l'atelier : on les repère donc dans la boucle (le score monte). */
  function surPrise(g, h) {
    if (!h) return;
    var r = run(g), s = lire(), id = h.id, a = s.album[id], n = niveauActuel();
    r.esp[id] = (r.esp[id] || 0) + 1;
    var nouv = !a; a = a || { n: 0, g: 0 };
    a.n++; a.g = Math.max(a.g, h.g | 0); s.album[id] = a; ecrire(s);
    /* Série : prises rapprochées = points multipliés et secondes gagnées (rythme à la Fishing Frenzy) */
    var delta = Math.max(0, (g.pts || 0) - (r.ptsVu || 0));
    r.combo = (r.dernierT != null && g.t - r.dernierT <= 14) ? (r.combo || 1) + 1 : 1;
    r.dernierT = g.t;
    var mult = Math.min(3, 1 + (r.combo - 1) * 0.5), bonus = Math.round(delta * (mult - 1)), plus = r.combo >= 3 ? 4 : 3;
    if (bonus > 0) g.pts += bonus;
    g.duree = (g.duree || 0) + plus; r.ptsVu = g.pts;
    var cb = $('kwj-combo'); if (cb) { cb.textContent = r.combo > 1 ? '🔥 ×' + mult + ' série' : '+' + plus + ' s'; cb.classList.remove('on'); void cb.offsetWidth; cb.classList.add('on'); }
    chronoPrise(g, r, h);
    var e = nomEsp(id), fait = !r.defi && defiAtteint(n, g, r);
    if (fait) r.defi = true;
    if (nouv && e) toast('Nouveau dans ton carnet !', e.nom + ' : ' + e.info, 5200);
    else if (fait) toast('Défi réussi ✓', POSTES[n - 1].defi.txt, 3200);
    else if (!nouv) saviez(r);
  }

  /* Le saviez-vous ? Une courte fiche vraie sur la rivière réunionnaise, au plus une prise sur trois, jamais deux fois la même d'affilée. */
  var SAVIEZ = [
    'Beaucoup de poissons et de crevettes des rivières de La Réunion naissent en rivière, descendent à la mer quand ils sont minuscules, puis remontent : ce sont des migrateurs.',
    'Le tilapia et la truite arc-en-ciel ne sont pas des poissons d’origine de La Réunion : ils ont été introduits par l’homme.',
    'Après une forte pluie ou un cyclone, une rivière réunionnaise peut monter très vite. On ne pêche jamais quand le niveau monte.',
    'Remettre un poisson à l’eau les mains mouillées protège la fine couche de mucus qui le défend contre les maladies.',
    'Dans ce jeu, tout est une simulation : dans la vraie vie, les règles de pêche en eau douce (périodes, tailles, carte de pêche) doivent être vérifiées.',
    'L’eau claire d’une rivière de montagne est riche en oxygène : c’est pour cela que la truite aime les eaux fraîches et vives.',
    'Jeter ses déchets près d’une rivière finit toujours par arriver à la mer et aux poissons. Garde ton coin de pêche propre !'
  ];
  function saviez(r) {
    r.nbPrises = (r.nbPrises || 0) + 1;
    if (r.nbPrises % 3 !== 0) return;
    var i = Math.floor(Math.random() * SAVIEZ.length);
    if (i === r.dernierSaviez) i = (i + 1) % SAVIEZ.length;
    r.dernierSaviez = i;
    toast('Le saviez-vous ?', SAVIEZ[i], 6200);
  }

  enrober('finir', function (g) {
    var n = niveauActuel(), s = lire(), r = run(g);
    var thr = [g.objectif, Math.round(g.objectif * 1.4), Math.round(g.objectif * 1.9)];
    var e = g.pts >= g.objectif ? thr.filter(function (v) { return g.pts >= v; }).length : 0;
    if (e > (s.stars[n] || 0)) s.stars[n] = e;
    var defi = r.defi || defiAtteint(n, g, r);
    if (defi) s.defi[n] = true;
    if (defi && s.jour && s.jour.date === aujourdhui() && s.jour.n === n) s.jour.fait = true;
    ecrire(s);
    var res = $('result');
    if (res) {
      var ligne = 'Défi du poste : ' + (defi ? 'réussi ✓' : 'à retenter (' + POSTES[n - 1].defi.txt.toLowerCase() + ')'), lignes = res.textContent.split('\n');
      lignes.splice(1, 0, ligne); res.textContent = lignes.join('\n');
    }
    document.body.classList.add('kwj-fin');
    var end = $('kwp-end');
    if (end) end.classList.toggle('kwj-ok', e >= 1 && n < 12);
    majDepart();
  });

  /* Bouton « Poste suivant » dans la barre de fin */
  var end = $('kwp-end');
  if (end && !$('kwp-end-next')) {
    var nx = mk('button', 'kwj-suite', 'Poste suivant ▶'); nx.id = 'kwp-end-next'; nx.type = 'button';
    nx.onclick = function () { var n = niveauActuel(); if (n < 12) jouerPoste(n + 1); };
    var again = $('kwp-end-again'); if (again) again.insertAdjacentElement('afterend', nx); else end.appendChild(nx);
  }

  /* ---------- Défis chronométrés : un mini-objectif à la fois, une course contre la montre ---------- */
  function nouveauChrono(g, r) {
    var n = niveauActuel(), k = (r.chronoN || 0), base = 1 + Math.floor(n / 5);
    var modeles = [
      { type: 'prises', n: 2 + base, lim: 45 + base * 5, txt: function (c) { return c.n + ' prises en ' + c.lim + ' s'; } },
      { type: 'vite', n: 1, lim: 20, txt: function () { return 'Une prise en 20 s'; } },
      { type: 'gros', n: 1, lim: 50, g: 180 + n * 12, txt: function (c) { return 'Un poisson de ' + c.g + ' g ou plus en 50 s'; } }
    ];
    var c = Object.assign({}, modeles[k % modeles.length]);
    c.t0 = g.t; c.compte = 0; c.etat = 'cours'; c.texte = c.txt(c);
    r.chrono = c; r.chronoN = k + 1;
    toast('Défi chrono ⏱', c.texte + ' · +' + chronoPrime(g) + ' pts et +5 s', 3200);
  }
  function chronoPrime(g) { return Math.max(5, Math.round((g.objectif || 40) * 0.15)); }
  function chronoFin(g, r, ok) {
    var c = r.chrono; if (!c || c.etat !== 'cours') return;
    c.etat = ok ? 'ok' : 'ko'; c.finT = g.t;
    if (ok) { var pr = chronoPrime(g); g.pts += pr; g.duree = (g.duree || 0) + 5; r.ptsVu = g.pts; r.chronoOk = (r.chronoOk || 0) + 1; toast('Défi chrono réussi ✓', '+' + pr + ' pts et +5 s', 2600); }
    else toast('Trop tard !', 'Le prochain défi arrive.', 2000);
  }
  function chronoPrise(g, r, h) {
    var c = r.chrono; if (!c || c.etat !== 'cours') return;
    if (c.type === 'gros' && (h.g | 0) < c.g) return;
    c.compte++;
    if (c.compte >= c.n) chronoFin(g, r, true);
  }
  function chronoTick(g) {
    var r = run(g), c = r.chrono;
    if (g.fini || g.t == null) { chr.classList.remove('on'); return; }
    if (!c) { if (g.t > 4) nouveauChrono(g, r); return; }
    var reste = c.lim - (g.t - c.t0);
    if (c.etat === 'cours') {
      if (reste <= 0) chronoFin(g, r, false);
      chr.className = 'on';
      chr.firstChild.style.width = Math.max(0, reste / c.lim * 100) + '%';
      chr.lastChild.textContent = '⏱ ' + c.texte + (c.n > 1 ? ' · ' + c.compte + '/' + c.n : '') + ' · ' + Math.max(0, Math.ceil(reste)) + ' s';
    } else {
      chr.className = 'on ' + c.etat;
      chr.firstChild.style.width = '0';
      chr.lastChild.textContent = c.etat === 'ok' ? '✓ Défi chrono réussi !' : '✗ Défi chrono manqué';
      if (g.t - c.finT > 3.5) { r.chrono = null; chr.classList.remove('on'); if (g.t - c.finT > 5.5) { /* petite pause avant le suivant */ } }
    }
  }

  /* ---------- Boucle légère : score, étoiles, temps, annonce du défi ---------- */
  var dernier = null, vuPrises = 0, accroche = null;
  setInterval(function () {
    try {
      var g = typeof game !== 'undefined' ? game : null; if (!g) return;
      if (g !== dernier) {
        dernier = g; vuPrises = g.prises | 0; accroche = null;
        if (end) end.classList.remove('kwj-ok');
        document.body.classList.remove('kwj-fin');
        var n = niveauActuel(); majDepart();
        if (!g.fini) toast('Poste ' + n + ' · ' + POSTES[n - 1].nom, 'Défi : ' + POSTES[n - 1].defi.txt, 3600);
      }
      if (g.prise && g.prise.hooked && g.prise.e) accroche = { id: g.prise.e.id, g: g.prise.g };
      while ((g.prises | 0) > vuPrises) { vuPrises++; surPrise(g, accroche); }
      chronoTick(g);
      var rr = run(g); if (rr.dernierT == null || (g.pts || 0) === rr.ptsVu || true) { if (g.phase !== 'combat' && g.phase !== 'touche') rr.ptsVu = g.pts || 0; }
      var cb2 = $('kwj-combo'); if (cb2 && cb2.classList.contains('on') && rr.dernierT != null && g.t - rr.dernierT > 14) cb2.classList.remove('on');
      var o = g.objectif || 1, p = g.pts || 0, max = o * 1.9;
      $('kwj-pts').textContent = p;
      $('kwj-fill').style.width = Math.min(100, p / max * 100) + '%';
      $('kwj-e1').classList.toggle('on', p >= o);
      $('kwj-e2').classList.toggle('on', p >= Math.round(o * 1.4));
      $('kwj-e3').classList.toggle('on', p >= Math.round(o * 1.9));
      var t = Math.max(0, Math.ceil((g.duree || 0) - (g.t || 0)));
      $('kwj-tps').textContent = Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2);
    } catch (e) {}
  }, 200);

  /* ---------- Choix de la prise : une feuille courte, des mots de jeu ---------- */
  var titreV2 = $('kw-v2-title'), corpsV2 = $('kw-v2-body'), modalV2 = $('kw-v2-modal');
  var autoIv = null;
  function armerAuto() {
    if (autoIv) return;
    var cont = corpsV2.querySelector('.kw-v2-actions'), bar = mk('div'); bar.id = 'kwj-auto'; bar.innerHTML = '<i></i>';
    if (cont) cont.insertAdjacentElement('afterend', bar);
    var t0 = Date.now(), DUREE = 5000;
    autoIv = setInterval(function () {
      var b0 = corpsV2.querySelector('.kw-v2-actions button'), vivant = modalV2.offsetParent !== null && b0;
      var fill = bar.firstChild; if (fill) fill.style.width = Math.max(0, 100 - (Date.now() - t0) / DUREE * 100) + '%';
      if (!vivant) { clearInterval(autoIv); autoIv = null; if (bar.parentNode) bar.parentNode.removeChild(bar); return; }
      if (Date.now() - t0 >= DUREE) { clearInterval(autoIv); autoIv = null; b0.click(); }
    }, 100);
  }
  function reecrireChoix() {
    try {
      if (!titreV2 || !modalV2) return;
      var prise = /^Poisson captur/.test(titreV2.textContent) || titreV2.textContent === 'Belle prise !';
      modalV2.classList.toggle('kwj-prise', prise);
      if (!prise) return;
      if (titreV2.textContent !== 'Belle prise !') titreV2.textContent = 'Belle prise !';
      var ps = corpsV2.querySelectorAll('p');
      for (var i = 0; i < ps.length; i++) {
        var m = /^Poids simulé : (\d+) g\./.exec(ps[i].textContent);
        if (m) ps[i].textContent = 'Poids : ' + m[1] + ' g. Que fais-tu de ce poisson ?';
      }
      armerAuto();
      var bs = corpsV2.querySelectorAll('.kw-v2-actions button');
      if (bs[0] && /^Remettre/.test(bs[0].textContent)) bs[0].textContent = 'Remettre à l’eau';
      if (bs[1] && /glacière/.test(bs[1].textContent)) bs[1].textContent = 'Le garder';
    } catch (e) {}
  }
  if (titreV2 && corpsV2) {
    var obs = new MutationObserver(reecrireChoix);
    obs.observe(titreV2, { childList: true, characterData: true, subtree: true });
    obs.observe(corpsV2, { childList: true });
  }

  /* ---------- Menu épuré : l'essentiel d'abord, les réglages de simulation repliés ---------- */
  function epurerMenu() {
    var menu = $('kwp-menu'); if (!menu || $('kwj-menu-jeu')) return !!$('kwj-menu-jeu');
    var titres = menu.querySelectorAll('h3'), partie = null;
    for (var i = 0; i < titres.length; i++) if (titres[i].textContent.trim() === 'Partie') partie = titres[i];
    if (!partie) return false;
    partie.textContent = 'Jouer';
    var rapide = mk('div'); rapide.id = 'kwj-menu-jeu';
    rapide.innerHTML = '<button type="button" id="kwj-m-rejouer">Rejouer ce poste</button><button type="button" id="kwj-m-postes">Les postes</button><button type="button" id="kwj-m-carnet">Mon carnet</button><div id="kwj-mode" role="group" aria-label="Mode de jeu"><button type="button" data-m="trankil">Mi vé zoué trankil</button><button type="button" data-m="probleme">Mi rode problèm</button></div>';
    partie.insertAdjacentElement('afterend', rapide);
    var det = mk('details'); det.id = 'kwj-reglages'; det.innerHTML = '<summary>Réglages de pêche (pour les curieux)</summary>';
    var cur = rapide.nextSibling, suite = [];
    while (cur && cur.tagName !== 'H3') { suite.push(cur); cur = cur.nextSibling; }
    rapide.insertAdjacentElement('afterend', det);
    suite.forEach(function (n) { det.appendChild(n); });
    $('kwj-m-rejouer').onclick = function () { jouerPoste(niveauActuel()); };
    $('kwj-m-postes').onclick = ouvrirPostes; $('kwj-m-carnet').onclick = ouvrirCarnet;
    var modeSel = $('mode'), bm = rapide.querySelectorAll('#kwj-mode button');
    function majMode() { for (var q = 0; q < bm.length; q++) bm[q].setAttribute('aria-pressed', modeSel && modeSel.value === bm[q].getAttribute('data-m') ? 'true' : 'false'); }
    for (var q = 0; q < bm.length; q++) bm[q].onclick = function () { if (modeSel) { modeSel.value = this.getAttribute('data-m'); modeSel.dispatchEvent(new Event('change', { bubbles: true })); } majMode(); };
    majMode();
    for (var j = 0; j < titres.length; j++) {
      var t = titres[j].textContent.trim();
      if (t === 'Découvrir') titres[j].textContent = 'Apprendre';
      if (t === 'Réglages') titres[j].textContent = 'Pour les curieux';
    }
    var mat = $('kw-v2-alert'); if (mat) mat.textContent = 'Les poissons du bassin sont fictifs. Ne relâche jamais une espèce exotique dans la nature.';
    return true;
  }
  var essais = 0, iv = setInterval(function () { essais++; if (epurerMenu() || essais > 40) clearInterval(iv); }, 250);

  window.__kwpJeu = { postes: POSTES.length, nomPoste: function () { return POSTES[niveauActuel() - 1].nom; }, ouvrirPostes: ouvrirPostes, ouvrirCarnet: ouvrirCarnet, jouerPoste: jouerPoste, etat: lire, effacer: function () { try { localStorage.removeItem(KEY); } catch (e) {} } };
})();
