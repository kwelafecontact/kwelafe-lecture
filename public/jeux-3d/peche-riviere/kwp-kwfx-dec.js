/* Pêche de rivière : lot KwFX du 14 décembre 2026.
   Branche sur le jeu (2D, moteur de pêche inchangé) les évolutions récentes de KwFX, sans rien casser si un module manque :
   - Gardiens de l'île : fiche déclarée, vrais gestes (remise à l'eau, ateliers, questions), bouton « Ce que tu as protégé » à la fin ;
   - Plaisir : petite célébration à chaque prise et à chaque remise à l'eau ;
   - Calque 3D transparent (three.js du Studio, Bestiaire) : demoiselles et libellules de La Réunion au-dessus de l'eau,
     papillons sur la rive, rendu WebGPU si disponible (KwFX_WEBGPU) sinon WebGL2, résolution dynamique par KwFX Perf ;
   - tout s'éteint avec ?kwdec=0 ; le calque 3D seul avec ?insectes=0.
   Ne change ni le moteur de pêche ni KwFX. Aucun achat, aucun minuteur, aucune voix. Les animations ignorent
   « Réduire les animations » (demande de KWélafé). */
(function () {
  'use strict';
  if (window.__kwpDec || /[?&]kwdec=0/.test(location.search)) return;
  window.__kwpDec = { version: '1.0', gardiens: false, insectes: 0, rendu: null, lettres: 0 };
  var ETAT = window.__kwpDec;
  var stage = null;

  function attendre(test, fin, essais) {
    var n = 0, h = setInterval(function () {
      var ok = false; try { ok = test(); } catch (e) {}
      if (ok || ++n >= (essais || 80)) { clearInterval(h); if (ok) { try { fin(); } catch (e) {} } }
    }, 250);
  }

  /* ---------- Gardiens de l'île ---------- */
  function gardiens() {
    var G = window.KwFX_GARDIENS; if (!G) return;
    try {
      G.declarer({
        nom: 'Pêche de rivière',
        richesse: 'Les rivières et les bassins de La Réunion, avec leurs poissons d\'eau douce et leurs bêtes d\'eau : anguilles, chevaquines, cabots, bichiques.',
        menace: 'Les espèces introduites comme le tilapia, la pêche hors des règles et les déchets jetés au bord de l\'eau fragilisent les rivières de l\'île.',
        action: 'Le joueur remet les poissons à l\'eau, choisit sa technique avec soin, apprend les règles des rivières et ne relâche jamais une espèce introduite dans une vraie rivière.',
        savoir: 'À reconnaître les poissons, à respecter les périodes et les secteurs de pêche, et à comprendre pourquoi une espèce introduite ne se relâche pas.',
        responsabilite: 'Chacun peut garder le bord de l\'eau propre, se renseigner avant de pêcher et partager ce qu\'il a appris.',
        sources: ['Fédération de pêche de La Réunion (règles locales, à vérifier avant de pêcher)', 'Parc national de La Réunion', 'OFB et DEAL Réunion, espèces exotiques envahissantes'],
        piliers: {
          nature: 'Les poissons sont remis à l\'eau et les espèces introduites restent à leur place.',
          patrimoine: 'Les gestes des pêcheurs de rivière, transmis de génération en génération.',
          richesse: 'Des rivières vivantes, avec des espèces qu\'on ne voit qu\'ici.',
          histoire: 'Des poissons et des crevettes de rivière pêchés depuis longtemps pour la table et la fête.',
          langue: 'Des mots créoles comme bichik, cabo et rivièr, dans la graphie de l\'Académie de La Réunion.',
          gardien: 'Le joueur veille sur la rivière : il pêche doucement et laisse l\'eau propre.'
        }
      });
      ETAT.gardiens = true;
    } catch (e) { return; }
    var C = window.KwFishingCampaign;
    if (C && typeof C.event === 'function') {
      var ev = C.event, w = Object.assign({}, C, {
        event: function (kind) {
          var r = ev.apply(C, arguments);
          try {
            if (kind === 'release') { G.geste('nature', 'poisson remis à l\'eau', 1); celebre('relache'); }
            else if (kind === 'catch') { celebre('prise'); }
            else if (kind === 'work') { G.geste('patrimoine', 'technique de pêche apprise', 1); }
            else if (kind === 'quiz') { G.geste('gardien', 'question des gardiens des rivières', 1); try { G.mot('rivièr', 'rivière'); } catch (e) {} }
          } catch (e) {}
          return r;
        }
      });
      try { window.KwFishingCampaign = Object.freeze(w); } catch (e) {}
    }
    /* bouton « Ce que tu as protégé » dans l'écran de fin */
    var fin = document.getElementById('kwp-end');
    if (fin) {
      var poser = function () {
        if (fin.querySelector('#kwp-gd-bilan')) return;
        var b = document.createElement('button'); b.type = 'button'; b.id = 'kwp-gd-bilan'; b.textContent = 'Ce que tu as protégé';
        b.style.cssText = 'display:block;margin:10px auto 0;min-height:48px;padding:0 20px;border-radius:24px;border:1px solid rgba(255,255,255,.35);background:rgba(10,38,42,.75);color:#fff;font:700 15px system-ui;cursor:pointer';
        b.addEventListener('click', function (e) { e.stopPropagation(); try { G.afficherBilan(document.body); } catch (x) {} });
        var ou = document.getElementById('kwp-end-again');
        (ou && ou.parentNode ? ou.parentNode : fin).appendChild(b);
      };
      poser();
      try { new MutationObserver(poser).observe(fin, { childList: true, subtree: true }); } catch (e) {}
    }
  }

  /* ---------- Plaisir : une petite célébration, jamais une récompense cachée ---------- */
  function celebre(moment) {
    try {
      var P = window.KwFX_PLAISIR, fx = window.__kwPecheFx, g = typeof game !== 'undefined' ? game : null;
      if (!P || !fx || !g) return;
      var x = (g.spot && g.spot.x) || (g.L || 600) / 2, y = (g.spot && g.spot.y) || (g.surf || 100) + 40;
      var cv = document.getElementById('game'), r = cv && cv.getBoundingClientRect();
      var sx = r && g.L ? r.left + x / g.L * r.width : x, sy = r && g.H ? r.top + y / g.H * r.height : y;
      P.celebrer(fx, moment === 'relache' ? 'pret' : 'presque', sx, sy);
    } catch (e) {}
  }

  /* ---------- Calque 3D : demoiselles, libellules et papillons ---------- */
  function insectes() {
    if (/[?&]insectes=0/.test(location.search)) return;
    stage = document.getElementById('stage'); if (!stage) return;
    var base = new URL('.', document.currentScript ? document.currentScript.src : location.href);
    var urlTHREE = new URL('../commun/three.module.js', base).href, urlBest = new URL('../bestiaire-labo/kwelafe-bestiaire.js', base).href;
    Promise.all([import(urlTHREE), import(urlBest)]).then(function (m) { demarrer(m[0], m[1]); }).catch(function () { ETAT.rendu = 'indisponible'; });
  }
  function demarrer(THREE, B) {
    var cv = document.createElement('canvas');
    cv.id = 'kwp-3d'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:3';
    stage.appendChild(cv);
    var ren;
    try { ren = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'low-power' }); }
    catch (e) { cv.remove(); ETAT.rendu = 'indisponible'; return; }
    ETAT.rendu = 'webgl2'; try { if (window.KwFX_WEBGPU && KwFX_WEBGPU.detecter) ETAT.webgpu = !!KwFX_WEBGPU.detecter(); } catch (e) {}
    ren.setClearColor(0x000000, 0);
    var scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-240, 240, 240, -240, -3000, 3000);   /* caméra droite : la profondeur ne change pas la taille */
    cam.position.set(0, 0, 800);
    scene.add(new THREE.HemisphereLight(0xfff3d6, 0x6aa9b0, 1.35));
    var soleil = new THREE.DirectionalLight(0xfff0c8, 1.6); soleil.position.set(-200, 300, 400); scene.add(soleil);

    var VIS = { w: 700, h: 350 }, bichons = [];
    function ligneEau() { try { var g = typeof game !== 'undefined' ? game : null; if (g && g.surf && g.H) return Math.max(0.12, Math.min(0.5, g.surf / g.H)); } catch (e) {} return 0.27; }
    function ajuste() {
      var w = stage.clientWidth || 1, h = stage.clientHeight || 1;
      var d = Math.min(window.devicePixelRatio || 1, 1.5) * (res ? res.echelle || 1 : 1);
      ren.setPixelRatio(d); ren.setSize(w, h, false);
      var hv = 420, wv = hv * w / h;                                   /* 420 unités de haut, quelle que soit la forme de l'écran */
      cam.left = -wv / 2; cam.right = wv / 2; cam.top = hv / 2; cam.bottom = -hv / 2; cam.updateProjectionMatrix();
      VIS.h = hv; VIS.w = wv;
      var eau = ligneEau(), yEau = VIS.h / 2 - eau * VIS.h;          // hauteur monde de la surface
      bichons.forEach(function (b) {
        /* juste au-dessus de la surface : jamais sur les boutons du haut ni dans l'eau où se joue la pêche */
        if (b.rive) b.zone = { cx: 0, cz: 0, r: VIS.w * 0.42, ymin: yEau + VIS.h * 0.07, ymax: yEau + VIS.h * 0.14 };
        else b.zone = { cx: 0, cz: 0, r: VIS.w * 0.42, ymin: yEau + VIS.h * 0.015, ymax: yEau + VIS.h * 0.09 };
      });
    }
    var res = null;
    try {
      if (window.KwFX_PERF && !/[?&]perf=(0|off)/.test(location.search)) res = KwFX_PERF.resolution({ min: 0.6, max: 1, cibleMs: 24, appliquer: function () { try { ajuste(); } catch (e) {} } });
    } catch (e) { res = null; }

    var liste = [['pseudagrion', 2, false], ['coenagriocnemis', 2, false], ['anax-imperator', 1, false], ['papillon-pature-m', 1, true], ['eurema', 1, true], ['danaide-goudot', 1, true]];
    var graine = 11;
    liste.forEach(function (l) {
      for (var i = 0; i < l[1]; i++) {
        try {
          var b = B.creer(l[0], { graine: graine++, echelle: l[2] ? 5 : 6 });
          b.rive = l[2]; scene.add(b.objet); bichons.push(b); ETAT.insectes++;
        } catch (e) {}
      }
    });
    ajuste();
    window.addEventListener('resize', ajuste); window.addEventListener('orientationchange', function () { setTimeout(ajuste, 200); });
    try { new ResizeObserver(ajuste).observe(stage); } catch (e) {}

    var dernier = 0, acc = 0, rafId = 0;
    function image(t) {
      rafId = requestAnimationFrame(image);
      if (document.hidden) { dernier = t; return; }
      var dtMs = dernier ? t - dernier : 16; dernier = t;
      if (res) { try { res.image(dtMs); } catch (e) {} }
      acc += dtMs; if (acc < 33) return;                // 30 images par seconde suffisent pour des insectes
      var dt = Math.min(0.05, acc / 1000); acc = 0;
      bichons.forEach(function (b) { try { b.maj(dt); } catch (e) {} });
      ren.render(scene, cam); ETAT.lettres++;
    }
    rafId = requestAnimationFrame(image);
    ETAT.insectesRendus = function () { return ETAT.lettres; };
    ETAT.arreter = function () { cancelAnimationFrame(rafId); cv.remove(); };
  }

  /* Dans le Studio (hors du site, où le dossier /jeux-3d/ n'existe pas), les scripts communs sont chargés depuis ../commun/ :
     sans cela KwFX de base, les letchis du site, les zones tactiles et les performances manquent. Sur le site, rien ne change. */
  function repliStudio() {
    if (/^\/jeux-3d\//.test(location.pathname)) return;
    var base = new URL('../commun/', document.currentScript ? document.currentScript.src : location.href).href;
    var charge = function (f, mod, apres) { var e = document.createElement('script'); e.src = base + f; if (mod) e.type = 'module'; e.onload = apres || null; e.onerror = function () {}; document.head.appendChild(e); };
    charge('zones-interactives.js?v=1'); charge('letchis-classique.js', true);
    if (!window.KwPerf) { try { import(base + 'performances.js').then(function (m) { window.KwPerf = { appareil: m.appareil, journal: m.journal }; }).catch(function () {}); } catch (e) {} }
    if (!window.KwFX) charge('kwelafe-fx.js?v=47', false, function () {
      try {
        if (!window.__kwPecheFx) window.__kwPecheFx = window.KwFX.init({ theme: 'lagon', public: 'enfant', mode: 'trankil', support: 'web', jeu: 'peche-riviere', sons: true, messages: false, secousses: false, vibrations: false, v5: true });
      } catch (e) {}
    });
  }

  function lancer() { repliStudio(); stage = document.getElementById('stage'); attendre(function () { return window.KwFX_GARDIENS && window.KwFX_PLAISIR; }, gardiens, 60); insectes(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lancer); else lancer();
})();
