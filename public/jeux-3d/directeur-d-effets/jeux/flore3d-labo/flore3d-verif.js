/* Vérificateur de Plante 3D (17 déc. 2026).
 * Onglet « Vérifier » du labo flore3d : mesure la plante affichée et dit si elle ressemble à ce qu'on attend.
 * Ce n'est PAS un modèle de langage : ce sont des règles écrites et une mesure d'image.
 *   1. rendu de la plante sur fond uni (silhouette exacte, sol et brouillard coupés), vue de face puis de côté ;
 *   2. mesures : largeur sur hauteur de la couronne, remplissage, part de vert, de tronc, de fleurs, par couleur ;
 *   3. contrôles du moteur : budget de triangles (flore.audit), fleurs présentes quand l'espèce en a ;
 *   4. photos de référence (facultatives) : même mesure des couleurs sur chaque photo, écart avec le rendu.
 * Limites : les photos sont mesurées sans détourage (ciel et sol comptent), donc on compare seulement les teintes
 * (le blanc, trop confondu avec le ciel, n'est pas comparé) ; les intervalles attendus sont des repères tirés de photos
 * et de la botanique, pas des mesures de laboratoire ; ne remplace pas l'œil d'un botaniste.
 * Aucun réseau, aucun fichier envoyé : les photos restent dans la page.
 */
(function () {
  'use strict';
  var F = function () { return window.__flore; };

  /* ---- couleurs ---- */
  function classe(r, g, b) {
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx / 255, s = mx ? (mx - mn) / mx : 0, h = 0, d = mx - mn;
    if (d) { h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; }
    if (v < 0.16) return 'ombre';
    if (s < 0.14) return v > 0.78 ? 'blanc' : v > 0.3 ? 'gris' : 'ombre';
    if (h >= 65 && h < 200) return 'vert';
    if (h >= 35 && h < 65) return v < 0.55 ? 'brun' : 'jaune';
    if (h >= 15 && h < 35) return v < 0.7 ? 'brun' : (s > 0.5 ? 'orange' : 'jaune');
    if (h >= 345 || h < 15) return s > 0.4 && v > 0.45 ? 'rouge' : 'brun';
    if (h >= 290) return 'rose';
    return 'bleu';
  }
  var CLASSES = ['vert', 'jaune', 'blanc', 'rose', 'rouge', 'orange', 'bleu', 'brun', 'gris', 'ombre'];

  function mesurer(canvas, cle) {
    var w = canvas.width, h = canvas.height, d = canvas.getContext('2d').getImageData(0, 0, w, h).data, n = w * h, i, x, y;
    var fond = new Uint8Array(n), vide = true;
    if (cle) for (i = 0; i < n; i++) { var r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2]; fond[i] = (r > 170 && b > 170 && g < 120 && Math.abs(r - b) < 70) ? 1 : 0; }
    var plant = new Uint8Array(n), x0 = w, x1 = -1, y0 = h, y1 = -1, tot = 0, cnt = {}, k;
    CLASSES.forEach(function (c) { cnt[c] = 0; });
    for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) {
      i = y * w + x;
      if (cle) { if (fond[i] || fond[i - 1] || fond[i + 1] || fond[i - w] || fond[i + w]) continue; }
      plant[i] = 1; tot++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      cnt[classe(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])]++; vide = false;
    }
    if (vide || tot < 50) return null;
    var bw = x1 - x0 + 1, bh = y1 - y0 + 1, part = {};
    CLASSES.forEach(function (c) { part[c] = cnt[c] / tot; });
    return { pixels: tot, largeur: bw, hauteur: bh, ratio: bw / bh, remplissage: tot / (bw * bh), part: part, boite: [x0, y0, x1, y1] };
  }
  /* photo : on ne garde que les teintes (le blanc et le gris, confondus avec le ciel, sont écartés) */
  function teintes(part, sansBleu) {
    var cl = ['vert', 'jaune', 'rose', 'rouge', 'orange', 'brun'].concat(sansBleu ? [] : ['bleu']), s = 0, o = {};
    cl.forEach(function (c) { s += part[c]; }); cl.forEach(function (c) { o[c] = s ? part[c] / s : 0; }); return o;
  }

  /* ---- ce qu'on attend de chaque plante (repères) ---- */
  var DEFAUT = { ratio: [0.3, 2.6], vert: [0.12, 1], tronc: [0, 0.7] };
  var EXIGENCES = {
    frangipanier: { ratio: [0.8, 2.0], vert: [0.18, 0.85], tronc: [0.04, 0.5], fleurs: { classes: ['blanc', 'jaune'], min: 0.02, nom: 'blanches et jaunes' }, note: 'photos : couronne large en parasol, branches épaisses nues, fleurs blanches à cœur jaune' },
    bougainvillier: { ratio: [0.6, 2.4], vert: [0.15, 0.85], fleurs: { classes: ['rose', 'rouge'], min: 0.04, nom: 'roses ou violacées' } },
    roseedouard: { ratio: [0.5, 2.0], vert: [0.2, 0.9], fleurs: { classes: ['rose', 'rouge'], min: 0.015, nom: 'roses' } },
    hortensia: { ratio: [0.7, 2.4], vert: [0.15, 0.85], fleurs: { classes: ['bleu', 'rose'], min: 0.05, nom: 'bleues, violettes ou roses' } },
    oiseauparadis: { ratio: [0.5, 2.0], vert: [0.25, 0.95], fleurs: { classes: ['orange', 'bleu', 'jaune'], min: 0.005, nom: 'orange et bleues' } },
    roseporcelaine: { ratio: [0.4, 1.8], vert: [0.12, 0.85], fleurs: { classes: ['rose', 'rouge'], min: 0.015, nom: 'roses ou rouges' } }
  };

  /* ---- les contrôles ---- */
  EXIGENCES['bl:rosedouard'] = JSON.parse(JSON.stringify(EXIGENCES.roseedouard));
  EXIGENCES['bl:rosedouardjeu'] = JSON.parse(JSON.stringify(EXIGENCES.roseedouard));
  if (EXIGENCES.hortensia) EXIGENCES['bl:hortensia'] = JSON.parse(JSON.stringify(EXIGENCES.hortensia));
  /* (les trois frangipaniers Blender d'avant sont remplacés par les plantes vivantes) */
  ['bl:blanc','bl:rose','bl:pourpre'].forEach(function (k) { EXIGENCES[k] = JSON.parse(JSON.stringify(EXIGENCES.frangipanier)); EXIGENCES[k].fleurs = { classes: k === 'bl:blanc' ? ['blanc', 'jaune'] : ['rose', 'rouge'], min: 0.01, nom: k === 'bl:blanc' ? 'blanches et jaunes' : 'roses ou rouges' }; EXIGENCES[k].ratio = [0.5, 2.6]; });
  function pct(x) { return Math.round(x * 100) + ' %'; }
  function controles(id, espece, m, vues, flAllumees, audit) {
    var ex = EXIGENCES[id] || {}, r = ex.ratio || DEFAUT.ratio, v = ex.vert || DEFAUT.vert, t = ex.tronc || DEFAUT.tronc, L = [];
    function ajoute(ok, nom, detail, grave) { L.push({ ok: ok, nom: nom, detail: detail, grave: !!grave }); }
    ajoute(!!m, 'La plante est visible', m ? m.pixels + ' pixels de plante' : 'rien à mesurer', true);
    if (!m) return L;
    ajoute(m.ratio >= r[0] && m.ratio <= r[1], 'Silhouette : largeur sur hauteur', 'mesuré ' + m.ratio.toFixed(2) + ', attendu entre ' + r[0] + ' et ' + r[1]);
    if (vues && vues.cote) { var ec = Math.abs(vues.cote.ratio - m.ratio) / Math.max(m.ratio, 0.01); ajoute(ec < 0.6, 'Forme à peu près ronde vue de face et de côté', 'face ' + m.ratio.toFixed(2) + ', côté ' + vues.cote.ratio.toFixed(2)); }
    ajoute(m.remplissage > 0.12 && m.remplissage < 0.92, 'Remplissage de la boîte', pct(m.remplissage) + ' (ni un trait, ni un bloc plein)');
    ajoute(m.part.vert >= v[0] && m.part.vert <= v[1], 'Part de feuillage vert', pct(m.part.vert) + ', attendu entre ' + pct(v[0]) + ' et ' + pct(v[1]));
    var tronc = m.part.brun + m.part.gris;
    ajoute(tronc >= t[0] && tronc <= t[1], 'Part de tronc et de branches visibles', pct(tronc) + ', attendu entre ' + pct(t[0]) + ' et ' + pct(t[1]));
    if (espece && espece.fleuri) {
      ajoute(flAllumees, 'Les fleurs sont allumées', flAllumees ? 'oui' : 'la case « fleurs » est décochée', true);
      if (ex.fleurs && flAllumees) {
        var s = 0; ex.fleurs.classes.forEach(function (c) { s += m.part[c]; });
        ajoute(s >= ex.fleurs.min, 'Fleurs ' + ex.fleurs.nom + ' visibles', pct(s) + ' des pixels, au moins ' + pct(ex.fleurs.min) + ' attendu');
        ajoute(s < 0.6, 'Les fleurs ne cachent pas toute la plante', pct(s) + ' des pixels');
      }
    }
    if (audit) ajoute(audit.ok, 'Budget de triangles (trois niveaux de détail)', audit.triangles.join(' / ') + ' pour un plafond de ' + audit.budget.join(' / '), true);
    return L;
  }

  /* ---- interface ---- */
  var etat = { photos: [], dernier: null };
  function el(t, a, h) { var e = document.createElement(t); if (a) for (var k in a) e.setAttribute(k, a[k]); if (h != null) e.innerHTML = h; return e; }
  function injecter() {
    var on = document.getElementById('onglets'); if (!on || document.getElementById('verif')) return;
    var b3 = el('button', { id: 'o3', type: 'button' }, 'Vérifier'); on.appendChild(b3);
    var css = el('style', null, '#verif{display:none;flex:1;min-height:0;overflow:auto;padding:10px;background:#fff;gap:10px;flex-direction:column;font-size:13px}#verif.on{display:flex}#verif .rang{display:flex;flex-wrap:wrap;gap:10px;align-items:center}#verif button{font-size:15px;padding:10px 16px;border-radius:10px;border:0;background:#2f6b3a;color:#fff;min-height:44px}#verif button.sec{background:#6b6a5a}#verif .vignettes{display:flex;flex-wrap:wrap;gap:8px}#verif .vignettes figure{margin:0;font-size:11px;text-align:center}#verif .vignettes canvas,#verif .vignettes img{width:150px;height:110px;object-fit:contain;background:#dfe9e0;border-radius:8px;border:1px solid #c9c4b0}#verif ul{list-style:none;margin:0;padding:0}#verif li{padding:6px 8px;border-radius:8px;margin:3px 0;background:#eef5ee}#verif li.non{background:#fbe8d8}#verif li.grave.non{background:#f8d4d0}#verif li b{display:inline-block;min-width:1.4em}#verif table{border-collapse:collapse;font-size:12px}#verif td,#verif th{border:1px solid #d6d2bf;padding:3px 7px;text-align:right}#verif th:first-child,#verif td:first-child{text-align:left}#verif .note{color:#6b6a5a;font-size:12px}#verif .bilan{font-size:15px;font-weight:700}');
    css.innerHTML += '#vVif{font-size:15px;line-height:1.5;max-width:860px}#vVif h2{font-size:19px;margin:4px 0}#vVif h3{font-size:16px;margin:18px 0 6px}#vVif p{margin:6px 0}#vVif table{border-collapse:collapse;width:100%;font-size:14px}#vVif th,#vVif td{text-align:left;vertical-align:top;padding:7px 6px;border-bottom:1px solid #d9d4be}#vVif .src{font-size:12.5px;color:#4a5548}#vVif .src a{color:#1c5b7a}#vVif .bon{color:#1a4a22;font-weight:700}#vVif .faux{color:#8f2a12;font-weight:700}#vVif .petit{font-size:13px;color:#4a5548}#vVif .contour{width:230px;height:310px;background:#f4f1e8;border-radius:10px;display:block}#vVif .pastille{width:110px;height:56px;border-radius:10px}#vVif .trio{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}#vVif figure{margin:0}#vVif figure div{aspect-ratio:4/3;border-radius:10px}#vVif figcaption{font-size:13px;margin-top:4px}';
    document.head.appendChild(css);
    var p = el('div', { id: 'verif' }, '<div class="note">Vérificateur automatique : il mesure la plante affichée et la compare à ce qu\'on attend (forme, feuillage, tronc, fleurs, budget de triangles). Ce sont des règles écrites et une mesure d\'image, pas un modèle de langage. Les photos restent dans la page.</div>' +
      '<div class="rang"><button id="vGo" type="button">Vérifier cette plante</button><label class="sec" style="display:flex;gap:6px;align-items:center">Photos de référence <input id="vPhotos" type="file" accept="image/*" multiple></label><button class="sec" id="vCopier" type="button">Copier le rapport</button><span id="vEtat" aria-live="polite"></span></div>' +
      '<div class="bilan" id="vBilan"></div><div class="vignettes" id="vVign"></div><ul id="vListe"></ul><div id="vTable"></div>');
    var app = document.getElementById('app'); app.appendChild(p);
    var cop = document.getElementById('copie');
    function montrer(v) {
      p.classList.toggle('on', v);
      /* plante vivante : tableau vrai / modèle / écart (labo-vivant.js) à la place des intervalles larges */
      var L = window.KwPlantesLabo, vif = !!(v && L && L.actif), z = document.getElementById('vVif'); if (!z) { z = el('div', { id: 'vVif' }); p.appendChild(z); }
      [].forEach.call(p.children, function (c) { if (c !== z) c.style.display = vif ? 'none' : ''; }); z.style.display = vif ? '' : 'none'; if (vif) L.verifier(z);
      var co = document.getElementById('corps'); if (co) co.style.display = v ? 'none' : ''; if (!v) { document.getElementById('zone').style.display = ''; document.getElementById('bar').style.display = ''; }
      if (v) { document.getElementById('bar').style.display = 'none'; document.getElementById('zone').style.display = 'none'; if (cop) cop.classList.remove('on'); document.getElementById('o1').classList.remove('on'); document.getElementById('o2').classList.remove('on'); }
      b3.classList.toggle('on', v);
    }
    b3.addEventListener('click', function () { montrer(true); });
    ['o1', 'o2'].forEach(function (i) { document.getElementById(i).addEventListener('click', function () { montrer(false); }, true); });
    document.getElementById('vGo').addEventListener('click', verifier);
    document.getElementById('vPhotos').addEventListener('change', function (e) { chargerPhotos([].slice.call(e.target.files)); });
    document.getElementById('vCopier').addEventListener('click', copier);
    window.__verif = { verifier: verifier, etat: function () { return etat.dernier; }, mesurer: mesurer, classe: classe, montrer: montrer, EXIGENCES: EXIGENCES };
  }

  function chargerPhotos(fichiers) {
    var cible = document.getElementById('vEtat'); etat.photos = []; var fait = 0;
    if (!fichiers.length) { cible.textContent = ''; return; }
    fichiers.slice(0, 6).forEach(function (f) {
      var img = new Image(), url = URL.createObjectURL(f);
      img.onload = function () {
        var k = Math.min(1, 320 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(8, Math.round(img.naturalWidth * k)); c.height = Math.max(8, Math.round(img.naturalHeight * k));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        etat.photos.push({ nom: f.name, canvas: c, m: mesurer(c, false) }); fait++;
        if (fait === Math.min(fichiers.length, 6)) cible.textContent = fait + ' photo(s) prête(s). Clique sur « Vérifier cette plante ».';
      };
      img.onerror = function () { fait++; cible.textContent = 'Une photo n\'a pas pu être lue.'; };
      img.src = url;
    });
  }

  function verifier() {
    var cible = document.getElementById('vEtat'), liste = document.getElementById('vListe'), vign = document.getElementById('vVign'), bilan = document.getElementById('vBilan'), tab = document.getElementById('vTable');
    var L = F(); if (!L || !L.capturer) { cible.textContent = 'Le labo n\'est pas prêt.'; return; }
    var e = L.etat(); if (e.mode !== 'plante') { cible.textContent = 'Passe en mode « Une plante » pour vérifier.'; return; }
    var id = document.getElementById('esp').value, espece = L.flore.especes().find(function (x) { return x.id === id; });
    var face = L.capturer(0.6, 0.1), cote = L.capturer(2.2, 0.1);
    if (!face) { cible.textContent = 'Aucune plante à mesurer.'; return; }
    var m = mesurer(face.canvas, true), mc = cote ? mesurer(cote.canvas, true) : null, audit = null;
    try { audit = L.flore.audit([id])[0]; } catch (x) { audit = null; }
    var fl = document.getElementById('fl') && document.getElementById('fl').checked;
    var C = controles(id, espece, m, { cote: mc }, fl, audit);
    vign.innerHTML = ''; var f1 = el('figure', null, ''), f2 = el('figure', null, '');
    f1.appendChild(face.canvas); f1.appendChild(el('figcaption', null, 'rendu, de face')); vign.appendChild(f1);
    if (cote) { f2.appendChild(cote.canvas); f2.appendChild(el('figcaption', null, 'rendu, de côté')); vign.appendChild(f2); }
    etat.photos.forEach(function (ph) { var f = el('figure', null, ''); f.appendChild(ph.canvas); f.appendChild(el('figcaption', null, ph.nom.slice(0, 22))); vign.appendChild(f); });
    liste.innerHTML = C.map(function (c) { return '<li class="' + (c.ok ? 'oui' : 'non') + (c.grave ? ' grave' : '') + '"><b>' + (c.ok ? '✓' : (c.grave ? '✗' : '!')) + '</b> ' + c.nom + ' : ' + c.detail + '</li>'; }).join('');
    var ok = C.filter(function (c) { return c.ok; }).length, graves = C.filter(function (c) { return !c.ok && c.grave; }).length;
    bilan.textContent = ok + ' contrôles sur ' + C.length + ' réussis' + (graves ? ', dont ' + graves + ' grave(s) à corriger' : (ok === C.length ? ', rien à signaler' : ', à regarder de près (repères, pas des mesures de laboratoire)')) + '.';
    var attendu = (EXIGENCES[id] || {}).fleurs, comp = '';
    if (m && etat.photos.length) {
      var rendu = teintes(m.part, true), cl = ['vert', 'jaune', 'rose', 'rouge', 'orange', 'brun'];
      comp = '<h4>Teintes : rendu et photos (sans le blanc, le gris ni le bleu du ciel)</h4><table><tr><th></th><th>rendu</th>' + etat.photos.map(function (p, i) { return '<th>photo ' + (i + 1) + '</th>'; }).join('') + '</tr>';
      cl.forEach(function (c) { comp += '<tr><td>' + c + '</td><td>' + pct(rendu[c]) + '</td>' + etat.photos.map(function (p) { return '<td>' + (p.m ? pct(teintes(p.m.part, true)[c]) : '-') + '</td>'; }).join('') + '</tr>'; });
      comp += '</table>';
      var ecarts = []; etat.photos.forEach(function (p, i) { if (!p.m) return; var t = teintes(p.m.part, true); cl.forEach(function (c) { if (Math.abs(t[c] - rendu[c]) > 0.3) ecarts.push('photo ' + (i + 1) + ' : ' + c + ' ' + pct(t[c]) + ' contre ' + pct(rendu[c]) + ' dans le rendu'); }); });
      comp += ecarts.length ? '<p class="note">Écarts de plus de 30 points : ' + ecarts.join(' ; ') + '. Une photo de fleur en gros plan n\'a pas le même cadrage qu\'un arbre entier : regarde-la avec ton œil.</p>' : '<p class="note">Aucun écart de teinte de plus de 30 points.</p>';
    }
    tab.innerHTML = '<h4>Mesures du rendu</h4><table><tr><th>mesure</th><th>face</th><th>côté</th></tr><tr><td>largeur sur hauteur</td><td>' + m.ratio.toFixed(2) + '</td><td>' + (mc ? mc.ratio.toFixed(2) : '-') + '</td></tr><tr><td>remplissage</td><td>' + pct(m.remplissage) + '</td><td>' + (mc ? pct(mc.remplissage) : '-') + '</td></tr>' + ['vert', 'brun', 'gris', 'blanc', 'jaune', 'rose', 'rouge', 'orange', 'bleu'].map(function (c) { return '<tr><td>' + c + '</td><td>' + pct(m.part[c]) + '</td><td>' + (mc ? pct(mc.part[c]) : '-') + '</td></tr>'; }).join('') + '</table>' + comp;
    cible.textContent = 'Vérifié.';
    etat.dernier = { id: id, nom: espece ? espece.nom : id, mesures: m, cote: mc, controles: C, ok: ok, total: C.length, graves: graves, photos: etat.photos.length, bilan: bilan.textContent, comparaison: !!comp };
  }

  function copier() {
    var d = etat.dernier, cible = document.getElementById('vEtat'); if (!d) { cible.textContent = 'Lance d\'abord la vérification.'; return; }
    var t = ['Rapport de vérification Plante 3D : ' + d.nom + ' (' + d.id + ')', d.bilan, '']
      .concat(d.controles.map(function (c) { return (c.ok ? '[ok] ' : (c.grave ? '[GRAVE] ' : '[à voir] ')) + c.nom + ' : ' + c.detail; }))
      .concat(['', 'Mesure automatique (règles et mesure d\'image, pas un modèle de langage ; repères, pas des mesures de laboratoire). Photos de référence comparées : ' + d.photos + '.']).join('\n');
    var fin = function (ok) { cible.textContent = ok ? 'Rapport copié.' : 'Copie impossible ici.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { fin(true); }, function () { fin(false); }); else fin(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', injecter); else injecter();
})();
