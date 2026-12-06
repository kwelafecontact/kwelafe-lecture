/* Letchi Express : améliorations KwFX+ (KwJuice) et iakwfx, ajoutées sans modifier le moteur du jeu.
   - KwFX+ : effets jouissifs branchés sur les événements de KwFX (cueillette, pépite, niveau, victoire),
     et aspiration des letchis gagnés vers le compteur.
   - iakwfx : branché par l'adaptateur opt-in iakwfx/studio.js (fiche du jeu, aucune mesure inventée).
   - « Question péi » : tous les 3 livraisons, une question tirée des faits sourcés du jeu. Pas de chrono, pas de perte. */
(function () {
  'use strict';
  var D = document, W = window;
  function sur(f) { try { return f(); } catch (e) { if (W.console) console.warn('amelio', e); } }
  function attendre(cond, f, ms, max) {
    var n = 0, t = setInterval(function () {
      var r; try { r = cond(); } catch (e) { r = null; }
      if (r) { clearInterval(t); f(r); } else if (++n > (max || 400)) clearInterval(t);
    }, ms || 250);
  }
  function charger(liste, ok) {
    var i = 0;
    (function suite() {
      if (i >= liste.length) return ok();
      var s = D.createElement('script'); s.src = liste[i++];
      s.onload = suite; s.onerror = function () { console.warn('module absent : ' + s.src); suite(); };
      D.head.appendChild(s);
    })();
  }

  var J = null; /* instance KwJuice */

  /* ---------- 1. KwFX+ et iakwfx ---------- */
  charger(['runtime.js', 'juice.js', 'iakwfx/catalogue.js', 'iakwfx/iakwfx.js', 'iakwfx/maitre.js', 'iakwfx/mecaniques.js', 'iakwfx/oeuvre.js', 'iakwfx/studio.js'], function () {
    attendre(function () { return W.__carte && W.__carte.fx && W.__carte.fx() && W.KwJuice; }, function (fx) {
      sur(function () {
        J = W.KwJuice.create(D.body, { intensite: 0.8, secouer: false, zIndex: 30, graine: 7 });
        W.KwJuice.brancher(W.__carte.fx(), J, { correspondances: { trouve: 'collecte', pepite: 'etoile' } });
        W.__juice = J;
      });
      sur(function () {
        if (!W.KwIakwfxStudio) return;
        var NV = (W.KW_NIVEAUX || []).length;
        W.__iakwfx = W.KwIakwfxStudio.brancher(W.__carte.fx(), null, {
          jeu: 'letchi-express',
          def: { niveauxCrees: NV, theme: 'reunion', public: 'enfant', signature: 'Un coursier péi qui récolte des letchis sur la carte vivante de La Réunion.' }
        });
      });
      suivreScore();
      suivreLivraisons();
    }, 300, 600);
  });

  /* hauteur de la barre du bas, pour que la barre d'alerte se pose au-dessus sans la recouvrir (paysage court) */
  setInterval(function () {
    var p = D.getElementById('jpied'), h = 0;
    if (p && getComputedStyle(p).display !== 'none') { var b = p.getBoundingClientRect(); if (b.height > 0) h = Math.round(b.height + 8); }
    D.documentElement.style.setProperty('--hpied', h + 'px');
  }, 500);

  /* ---------- 2. aspiration des letchis vers le compteur ---------- */
  function suivreScore() {
    var last = null;
    setInterval(function () {
      var jeu = W.__carte && W.__carte.JEU; if (!jeu) return;
      var s = jeu.score;
      if (last === null) { last = s; return; }
      if (s > last && J) {
        var d = s - last, el = D.getElementById('jscore'), r = el && el.getBoundingClientRect();
        if (r && r.width > 0) {
          var x = innerWidth / 2, y = innerHeight * 0.55;
          sur(function () {
            J.aspirer(x, y, r.left + r.width / 2, r.top + r.height / 2, { palette: 'letchi', n: Math.min(26, 8 + Math.round(d / 2)) });
            J.nombre(x, y - 20, '+' + d, { couleur: '#ffd6dc', taille: 34 });
          });
        }
      }
      last = s;
    }, 200);
  }

  /* ---------- 3. Question péi ---------- */
  var QUIZ = [
    ['Le Piton de la Fournaise culmine à quelle altitude ?', ['2 632 m', '3 070 m', '2 205 m'], 'Il culmine à 2 632 m et c’est l’un des volcans les plus actifs du monde.'],
    ['Quel sommet est le point haut de l’océan Indien ?', ['Le Piton des Neiges', 'Le Piton de la Fournaise', 'Le Grand Bénare'], 'Le Piton des Neiges culmine à environ 3 070 m.'],
    ['Comment accède-t-on à Mafate ?', ['À pied ou en hélicoptère', 'Par une grande route', 'Par le train'], 'Mafate n’a pas de route : on y va à pied ou en hélicoptère.'],
    ['Quels sont les trois cirques de l’île ?', ['Mafate, Salazie et Cilaos', 'Mafate, Maïdo et Cilaos', 'Salazie, Hell-Bourg et Cilaos'], 'Mafate, Salazie et Cilaos forment un trèfle autour du Piton des Neiges.'],
    ['Quand le letchi est-il de saison ?', ['De mi-novembre à fin décembre', 'De juin à octobre', 'En février et mars'], 'La saison du letchi va de mi-novembre à fin décembre.'],
    ['Quand voit-on les baleines à bosse au large ?', ['De juin à octobre', 'De décembre à février', 'Seulement en avril'], 'Les baleines passent au large de juin à octobre.'],
    ['À quelle distance minimale un bateau doit-il rester d’une baleine ?', ['100 m', '10 m', '1 m'], 'Pour les protéger, un bateau ne doit pas s’approcher à moins de 100 m.'],
    ['Depuis quand les Pitons, cirques et remparts sont-ils à l’UNESCO ?', ['2010', '1990', '2025'], 'Ils sont au patrimoine mondial de l’UNESCO depuis 2010.'],
    ['Qui étaient les marrons, réfugiés dans les cirques ?', ['Des esclaves en fuite', 'Des pêcheurs', 'Des marchands de châtaignes'], 'Les cirques ont servi de refuge aux marrons, des esclaves en fuite.'],
    ['Combien de virages compte environ la route de Cilaos ?', ['Environ 400', 'Environ 40', 'Environ 4 000'], 'La route de Cilaos compte environ 400 virages.'],
    ['À quelle altitude se trouve le belvédère du Maïdo ?', ['2 205 m', '1 205 m', '3 205 m'], 'Le belvédère du Maïdo, à 2 205 m, domine le cirque de Mafate.']
  ];
  var vus = []; sur(function () { vus = JSON.parse(localStorage.getItem('kwquiz') || '[]'); });
  var carte = null;

  function css() {
    var st = D.createElement('style');
    st.textContent =
      '#kwq{position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;padding:14px;background:rgba(10,16,40,.45)}' +
      '#kwq .c{width:100%;max-width:340px;max-height:calc(100% - 8px);overflow:auto;padding:14px 16px;border-radius:20px;color:#fff;text-align:center;background:linear-gradient(160deg,rgba(66,46,140,.97),rgba(36,70,150,.95));border:2px solid #ffd86b;box-shadow:0 0 24px rgba(255,216,107,.45)}' +
      '#kwq .t{font-size:12px;letter-spacing:.06em;color:#ffd86b;text-transform:uppercase;margin-bottom:4px}' +
      '#kwq h3{margin:0 0 10px;font-size:16px;line-height:1.3}' +
      '#kwq button{display:block;width:100%;margin:6px 0;padding:11px 10px;border-radius:14px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.12);color:#fff;font:inherit;font-size:15px;touch-action:manipulation}' +
      '#kwq button.ok{background:#1fa971;border-color:#8ff0c4}#kwq button.ko{background:#a3364a;border-color:#ff9db0}' +
      '#kwq .r{font-size:14px;line-height:1.4;margin:8px 0}#kwq .x{background:linear-gradient(135deg,#f6533c,#ff9a2f);border:0;font-weight:700}' +
      '@media (max-height:460px){#kwq{padding:6px}#kwq .c{padding:8px 12px}#kwq h3{font-size:14px;margin-bottom:6px}#kwq button{margin:4px 0;padding:7px 8px;font-size:13px}#kwq .r{font-size:12.5px;margin:4px 0}}';
    D.head.appendChild(st);
    carte = D.createElement('div'); carte.id = 'kwq'; carte.setAttribute('role', 'dialog'); carte.setAttribute('aria-live', 'polite');
    D.body.appendChild(carte);
  }

  function gagner(n) {
    var jeu = W.__carte.JEU; jeu.score += n;
    var e = D.getElementById('jscore'); if (e) e.textContent = jeu.score;
    sur(function () { localStorage.setItem('kwcoursier', JSON.stringify({ score: jeu.score })); });
  }

  function poser() {
    if (!carte) css();
    if (carte.style.display === 'flex') return;
    var intro = D.getElementById('intro'); if (intro && intro.style.display !== 'none' && getComputedStyle(intro).display !== 'none') return;
    var libres = []; QUIZ.forEach(function (q, i) { if (vus.indexOf(i) < 0) libres.push(i); });
    if (!libres.length) { vus = []; libres = QUIZ.map(function (q, i) { return i; }); }
    var i = libres[Math.floor(Math.random() * libres.length)], q = QUIZ[i];
    vus.push(i); sur(function () { localStorage.setItem('kwquiz', JSON.stringify(vus)); });
    var ordre = [0, 1, 2].sort(function () { return Math.random() - 0.5; });
    carte.innerHTML = '<div class="c"><div class="t">❓ Question péi</div><h3></h3><div class="rep"></div><div class="r" hidden></div></div>';
    carte.querySelector('h3').textContent = q[0];
    var rep = carte.querySelector('.rep'), r = carte.querySelector('.r');
    ordre.forEach(function (k) {
      var b = D.createElement('button'); b.textContent = q[1][k];
      b.addEventListener('click', function () {
        var bon = k === 0;
        Array.prototype.forEach.call(rep.children, function (x, j) { x.disabled = true; if (ordre[j] === 0) x.classList.add('ok'); });
        if (bon) {
          b.classList.add('ok'); gagner(10); sur(function () { W.dispatchEvent(new CustomEvent('kw:quizok')); });
          r.textContent = 'Bravo ! +10 letchis. ' + q[2];
          sur(function () { var fx = W.__carte.fx(); fx.evenement('niveau', { x: innerWidth / 2, y: innerHeight * 0.4 }); fx.sonBiblio('base/bonne', { vol: 0.55 }); });
        } else {
          b.classList.add('ko');
          r.textContent = 'Presque ! ' + q[2];
        }
        r.hidden = false; sur(function () { carte.querySelector('.later').style.display = 'none'; });
        var f = D.createElement('button'); f.className = 'x'; f.textContent = 'Continuer';
        f.addEventListener('click', function () { carte.style.display = 'none'; });
        carte.querySelector('.c').appendChild(f);
      });
      rep.appendChild(b);
    });
    var f2 = D.createElement('button'); f2.className = 'later'; f2.textContent = 'Plus tard'; f2.style.opacity = '.75'; f2.style.fontSize = '13px';
    f2.addEventListener('click', function () { carte.style.display = 'none'; });
    carte.querySelector('.c').appendChild(f2);
    carte.style.display = 'flex';
  }

  function suivreLivraisons() {
    var last = null;
    setInterval(function () {
      var jeu = W.__carte && W.__carte.JEU; if (!jeu) return;
      var n = jeu.livr || 0;
      if (last === null) { last = n; return; }
      if (n > last && n % 3 === 0) setTimeout(poser, 1600);
      last = n;
    }, 300);
    W.__quiz = { poser: poser, total: QUIZ.length };
  }
})();
