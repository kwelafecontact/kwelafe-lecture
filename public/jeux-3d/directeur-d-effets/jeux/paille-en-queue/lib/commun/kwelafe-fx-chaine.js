/*!
 * KwFX Chaîne v1.5 : la chaîne de rendu commune des scènes three.js (21 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Jusqu'ici chaque labo et chaque jeu 3D réglait son image à sa façon : l'un avait le ciel et l'étalonnage (KwFX Plateau), l'autre le
 * bloom et les ombres de contact (KwFX Cinéma), et les deux ne devaient pas être empilés. KwFX Chaîne les accorde et les pilote
 * d'un seul geste, avec des profils d'appareil : la même lumière et la même image partout.
 *
 *   var R = KwFX_CHAINE.creer({ THREE, renderer, scene, camera, Sky, heure: 15.5, profil: 'auto' })
 *        // Sky = le ciel calculé de three.js (addons/objects/Sky.js). Options passées au plateau : sol, rayon, carte, brume, nuages,
 *        // lumieres (les lampes du jeu, alors éteintes), ombres (false si KwFX_OMBRES règle déjà la carte d'ombres), biaisNormal (petites scènes).
 *        // image: { bloom, ao, aoRayon, rayons, vignette, grain, flou } pour retoucher la chaîne d'image du profil.
 *        // cadence: 33.3 pour une boucle limitée à 30 images par seconde ; adaptatif: false pour figer le niveau du profil.
 *   R.rendre()                                 // à la place de renderer.render(scene, camera)
 *   R.maj(dt)                                  // à chaque image : nuages qui dérivent, éclairage d'environnement refait si l'heure a bougé
 *   R.regler({ heure, nuages, exposition, soleil: { direction }, image: { ... }, profil })
 *   R.mouiller(0..1, { solY })                 // v1.1, après la pluie : des flaques sur le sol à plat, qui reflètent la scène et le ciel (profils haut et ciné)
 *   v1.2 : anti-crénelage temporel (profils haut et ciné ; image: { taa: false } le coupe) et ombres en cascade, à la demande :
 *        creer({ ..., SunLight, cascades: true | { portee } })   // SunLight = addons/lights/SunLight.js ; jamais en profil bas
 *        R.regler({ portee })                       // distance couverte par les cascades
 *        R.affinage()                               // images à rendre encore après un changement, pour une scène rendue à la demande (8 avec l'anti-crénelage temporel)
 *        R.mise(distance)                           // distance mise au point (profondeur de champ du profil ciné)
 *   R.cadrer([x, y, z], rayon) ; R.pause(true) ; R.etat() ; R.liberer() ; R.soleil (la lampe du soleil) ; R.plateau ; R.cinema
 *   KwFX_CHAINE.profils() ; KwFX_CHAINE.choisir({ largeur, hauteur, ratio, coeurs }) ; KwFX_CHAINE.adaptation(hauteurDuSoleil)   // calculs purs
 *   exposition : celle du plein jour (0,22 par défaut). L'adaptation de l'œil la monte quand le soleil descend (adaptation: false pour la couper).
 *
 *   v1.3 (28 déc. 2026) : avec kwelafe-fx-allege.js chargé avant, les lots en instances ne dessinent que ce que la caméra voit et la carte
 *        d'ombres se refait une image sur deux, sans changer l'image (allege: false ou ?allege=0 pour couper). R.allege = son état.
 *
 * Les profils (du plus léger au plus beau) :
 *   bas   : ciel sans nuages, carte d'ombres de 1024, pas de chaîne d'image (tonalité ACES du moteur, rendu direct)
 *   moyen : ciel à nuages, carte de 2048, bloom et anti-crénelage, sans ombres de contact
 *   haut  : + occlusion ambiante fine (v1.1), rayons de soleil, anti-crénelage temporel (v1.2), reflets d'écran quand la scène les demande (v1.1)
 *   cine  : + profondeur de champ discrète (pour une capture, un écran titre, une scène posée)
 * La chaîne d'image garde sa qualité adaptative : si l'image ralentit, elle descend seule d'un cran, sans jamais dépasser le profil.
 *
 * Ce que le module règle pour que les deux s'accordent : un seul étalonnage (la tonalité se fait une fois, au passage final), une seule
 * brume (celle du plateau, accordée au ciel ; la brume par la profondeur de la chaîne d'image est coupée), une seule heure, un seul
 * soleil (celui du plateau éclaire, projette l'ombre et guide les rayons), une seule exposition. Le ciel calculé est en lumière réelle : il
 * passe par la même tonalité que la scène (cielHDR). L'étalonnage chaud ou froid de la chaîne d'image est à mi-force, car le soleil et le
 * ciel du plateau portent déjà la couleur de l'heure.
 *
 * WebGLRenderer seulement. Avec WebGPURenderer, prendre KwFX_TSL : creer() rend null. ?chaine=0 coupe tout (la scène garde son rendu),
 * v1.4, « ordinateur » : dans le Directeur d'effets, quand l'appareil choisi est « Ordinateur », le profil haut est dessiné plus fin que l'écran
 *   (1,6 point par point, contours lissés) avec une carte d'ombres de 4096. R.ordinateur dit s'il est en service (pour semer plus d'herbe). La cadence
 *   est mesurée : si l'image ralentit, la finesse redescend seule. Un jeu n'est jamais concerné sans ?ordi=1 ou l'option ordinateur: true ; ?ordi=0 coupe.
 *
 * v1.5 (2 janv. 2027) : R.volume({ ... }), le brouillard en volume de KwFX Cinéma 1.6, et mouiller(k, { solY, marge, etale }) : sur une route en montagne, solY suit la route et
 *   marge dit de combien elle monte et descend autour (0,3 par défaut). Sans ces options, même image qu'avant.
 *
 * ?chaine=bas|moyen|haut|cine force un profil. Ne pas empiler avec KwFX Perf (résolution dynamique), fx.rendu3d ni fx.superRes3d. À ne pas confondre avec l'extension v5.2 « Rendu » (fx.rendu2d, fx.rendu3d : kwelafe-fx-rendu.js).
 *
 * Honnêteté : ce module réunit et accorde les techniques du cœur. La v1.1 y ajoute les reflets d'écran et l'occlusion fine de KwFX
 * Cinéma 1.2, avec leurs limites : un reflet ne montre que ce qui est déjà à l'écran, seules les surfaces à plat reflètent (pas de
 * réglage par matière), et l'occlusion reste un calcul d'écran. La v1.2 ajoute l'anti-crénelage temporel (sans vecteur de mouvement par
 * objet : ce qui bouge vite garde une légère traîne) et les ombres en cascade (deux cartes, celles de three r187). Il ne met pas KwFX au
 * niveau des moteurs natifs : pas d'éclairage global en temps réel, pas de reflets par matière, pas de géométrie illimitée. Mesuré dans Chromium (rendu logiciel) seulement : aucune preuve de fluidité sur iPhone ou iPad. Aucune voix, aucun effet caché.
 */
(function (global) {
  'use strict';
  if (global.KwFX_CHAINE) return;
  var VERSION = '1.5', derniere = null;

  var PROFILS = {
    bas:   { plateau: 'bas', carte: 1024, cinema: false, niveau: 0, fxaa: false, image: {} },
    moyen: { plateau: null,  carte: 2048, cinema: true,  niveau: 1, fxaa: true,  image: { bloom: 0.3, ao: 0, rayons: 0, flou: 0, vignette: 0.14, grain: 0.006 } },
    haut:  { plateau: null,  carte: 2048, cinema: true,  niveau: 2, fxaa: true,  image: { taa: true, bloom: 0.34, ao: 0.8, aoFin: true, aoRayon: 0.55, rayons: 0.5, flou: 0, vignette: 0.16, grain: 0.008 } },
    cine:  { plateau: null,  carte: 2048, cinema: true,  niveau: 3, fxaa: true,  image: { taa: true, bloom: 0.38, ao: 0.9, aoFin: true, aoRayon: 0.55, rayons: 0.6, flou: 0.6, vignette: 0.2, grain: 0.01 } }
  };
  var ORDRE = ['bas', 'moyen', 'haut', 'cine'];

  function param(nom) { try { var m = new RegExp('[?&]' + nom + '=([^&]*)').exec((global.location && global.location.search) || ''); return m ? decodeURIComponent(m[1]) : null; } catch (e) { return null; } }
  function voulu() { return param('chaine') !== '0'; }
  function copie(a) { return JSON.parse(JSON.stringify(a)); }

  /* Le profil qui convient à un écran. Repère de prudence, pas une mesure : petit écran ou peu de cœurs, on reste sobre. « cine » ne se choisit jamais seul. */
  function choisir(e) {
    e = e || {};
    var l = +e.largeur || 0, h = +e.hauteur || 0, petit = Math.min(l, h) > 0 && Math.min(l, h) < 500, points = l * h * Math.pow(Math.min(+e.ratio || 1, 2), 2), coeurs = +e.coeurs || 4;
    if (coeurs <= 2) return 'bas';
    if (petit || coeurs <= 4 || points > 5.2e6) return 'moyen';
    return 'haut';
  }
  /* Adaptation de l'œil (calcul pur) : quand le soleil descend, la scène reçoit moins de lumière et l'exposition monte, comme la pupille s'ouvre.
     hauteur en degrés ; rend le facteur à appliquer à l'exposition de plein jour (1 au-dessus de 32 degrés, jusqu'à « max » au ras de l'horizon). */
  function adaptation(hauteur, max) {
    var k = Math.max(0, Math.min(1, ((+hauteur || 0) - 4) / 28)); k = k * k * (3 - 2 * k);
    return 1 + ((max == null ? 1.9 : max) - 1) * (1 - k);
  }
  function ecran() { var n = global.navigator || {}; return { largeur: global.innerWidth || 0, hauteur: global.innerHeight || 0, ratio: global.devicePixelRatio || 1, coeurs: (/iPad|iPhone|iPod/.test(n.userAgent || '') || (n.platform === 'MacIntel' && n.maxTouchPoints > 1)) ? 8 : n.hardwareConcurrency || 4   /* Safari n'annonce que 2 ou 4 cœurs sur iPad et iPhone : voir KwFX_NETTETE */ }; }
  function nomProfil(p) { var q = param('chaine'); if (q && PROFILS[q]) return q; if (p && PROFILS[p]) return p; return choisir(ecran()); }

  /* ---------- l'image d'ordinateur (v1.4) ---------- */
  var FINESSES = [1.6, 1.25, 0], CARTE_ORDI = 4096, vifs = [];
  function ordinateurVoulu(o) {
    var q = param('ordi'); if (q === '0') return false; if (q === '1') return true;
    if (o && o.ordinateur != null) return !!o.ordinateur;
    try { return global.parent !== global && global.parent.document.documentElement.dataset.kwProfil === 'pc'; } catch (e) { return false; }   /* cadre d'une autre origine : on ne demande rien */
  }
  /* calcul pur : on donne la durée de chaque image, il rend le cran de finesse (0 le plus fin). Une pause ou un chargement n'est pas une image lente. */
  function jugeFinesse(lent) {
    var n = 0, som = 0, cran = 0; lent = lent || 21;
    return function (ms) {
      if (!(ms > 0) || ms > 250 || cran >= FINESSES.length - 1) return cran;
      if (++n <= 60) return cran; som += ms; if (n < 180) return cran;
      if (som / 120 > lent) cran++; n = 0; som = 0; return cran;
    };
  }
  function finesseOrdinateur(renderer, actif) {
    var poserVrai = renderer.setPixelRatio, voulue = renderer.getPixelRatio(), cran = 0, der = 0, juge = jugeFinesse();
    function poser() { var v = actif ? Math.max(voulue, FINESSES[cran]) : voulue; if (Math.abs(v - renderer.getPixelRatio()) > 1e-3) poserVrai.call(renderer, v); }
    function prevenir() { if (global.dispatchEvent && global.Event) global.dispatchEvent(new global.Event('resize')); }
    renderer.setPixelRatio = function (v) { if (v === undefined) return; voulue = v; poser(); };
    poser();
    var F = {
      image: function () { if (!actif) return; var t = global.performance ? global.performance.now() : 0, c = der ? juge(t - der) : cran; der = t; if (c !== cran) { cran = c; poser(); prevenir(); } },
      actif: function (b) { if (!!b === actif) return; actif = !!b; cran = 0; der = 0; juge = jugeFinesse(); poser(); prevenir(); },
      etat: function () { return { actif: actif, cran: cran, finesse: renderer.getPixelRatio() }; },
      liberer: function () { delete renderer.setPixelRatio; if (renderer.setPixelRatio !== poserVrai) renderer.setPixelRatio = poserVrai; renderer.setPixelRatio(voulue); vifs = vifs.filter(function (x) { return x !== F; }); }
    };
    vifs.push(F); return F;
  }

  function creer(o) {
    o = o || {}; derniere = null;
    var THREE = o.THREE, renderer = o.renderer, scene = o.scene, camera = o.camera;
    function non(r) { derniere = r; return null; }
    if (!voulu()) return non('coupé par ?chaine=0');
    if (!THREE || !renderer || !scene || !camera) return non('THREE, renderer, scene et camera sont nécessaires');
    if (renderer.isWebGPURenderer) return non('WebGPURenderer : prendre KwFX_TSL');
    var PL = o.PLATEAU || global.KwFX_PLATEAU, CI = o.CINEMA || global.KwFX_CINEMA;
    if (!PL) return non('KwFX_PLATEAU manque : charger kwelafe-fx-plateau.js avant');

    var nom = nomProfil(o.profil), prof = PROFILS[nom], heure = o.heure == null ? 15.5 : +o.heure, image = Object.assign({}, prof.image, o.image || {});
    var ordi = nom === 'haut' && ordinateurVoulu(o), fin = null;
    var P = null, C = null, en_pause = false, expoBase = o.exposition == null ? 0.22 : +o.exposition, expoVue = expoBase;

    function monter() {
      prof = PROFILS[nom]; image = Object.assign({}, prof.image, o.image || {});
      var po = { THREE: THREE, scene: scene, renderer: renderer, Sky: o.Sky, heure: heure, profil: prof.plateau || undefined, carte: ordi && nom === 'haut' ? Math.max(o.carte || 0, CARTE_ORDI) : o.carte || prof.carte,
        sol: o.sol, rayon: o.rayon, ombres: o.ombres, brume: o.brume, nuages: o.nuages, exposition: o.exposition, lumieres: o.lumieres, textures: o.textures,
        soleilForce: o.soleilForce, vouteForce: o.vouteForce, environnement: o.environnement, environnementForce: o.environnementForce,
        SunLight: o.SunLight, cascades: nom !== 'bas' ? o.cascades : false, biaisNormal: o.biaisNormal };
      P = PL.creer(po);
      if (!P) return false;
      if (o.soleil) P.regler({ soleil: o.soleil });
      adapter();
      C = null;
      if (prof.cinema && CI && CI.installer) {
        /* un seul étalonnage : le plateau a posé ACES et l'exposition sur le moteur, la chaîne d'image les reprend et les applique une fois, à la fin */
        var ci = Object.assign({ THREE: THREE, renderer: renderer, scene: scene, camera: camera, soleil: P.soleil, heure: heure, brume: 0, intensite: 0.5, cielHDR: !!P.ciel,
          adaptatif: o.adaptatif !== false, niveauMax: prof.niveau, cadence: o.cadence, trou: o.trou == null ? 250 : o.trou, fxaa: !!prof.fxaa,
          exposition: expoVue, seuil: seuilDe(expoVue), tonalite: 'aces', refletsCiel: cielReflet() }, image);
        C = CI.installer(ci);
        if (!C || !C.actif) C = null;
      }
      return true;
    }
    /* le bloom ne prend que ce qui dépasse le blanc une fois exposé : en lumière réelle, le seuil suit l'exposition (sinon tout le ciel déborde) */
    function seuilDe(expo) { return (o.seuilBloom || 0.85) / Math.max(0.02, +expo || 1); }
    function adapter() {
      if (!P) return;
      var e = P.etat(), f = o.adaptation === false ? 1 : adaptation(e.elevation, o.adaptationMax), v = Math.round(expoBase * f * 1000) / 1000;
      if (v !== expoVue || e.exposition !== v) { expoVue = v; P.regler({ exposition: v }); if (C) C.regler({ exposition: v, seuil: seuilDe(v) }); }
    }
    /* ce que le rayon rend quand il sort de l'image : l'horizon du ciel (la brume du plateau en est une part) */
    function cielReflet() { var f = scene.fog && scene.fog.color; return f ? [f.r / 0.35, f.g / 0.35, f.b / 0.35] : null; }
    function demonter() { if (C) { try { C.liberer(); } catch (e) {} C = null; } if (P) { try { P.liberer(); } catch (e2) {} P = null; } }

    var AL = o.ALLEGE || global.KwFX_ALLEGE, allege = AL && o.allege !== false ? AL.brancher({ THREE: THREE, renderer: renderer, scene: scene }) : null, omb = AL && o.allege !== false && o.ombres !== false ? AL.ombres(renderer) : null;
    if (!monter()) return non((PL.etat && PL.etat().raison) || 'le plateau n\'a pas pu être posé');

    if (nom === 'haut' && renderer.setPixelRatio && renderer.getPixelRatio) fin = finesseOrdinateur(renderer, ordi);

    var R = {
      version: VERSION,
      get ordinateur() { return ordi; }, get finesse() { return fin && fin.etat(); },
      get plateau() { return P; }, get cinema() { return C; }, get soleil() { return P && P.soleil; }, get profil() { return nom; },
      rendre: function () {
        if (fin) fin.image();
        if (omb) omb.avant();
        try { if (C && !en_pause) C.rendre(); else renderer.render(scene, camera); } finally { if (omb) omb.apres(); }
      },
      maj: function (dt) { if (P) P.maj(dt); },
      get allege() { return allege && allege.etat(); },
      cadrer: function (c, r) { if (omb) omb.refaire(); if (P) P.cadrer(c, r); return R; },
      regler: function (r) {
        r = r || {}; if (omb) omb.refaire();
        if (r.profil && PROFILS[r.profil] && r.profil !== nom) { var s = P && P.etat(); nom = r.profil; if (fin) fin.actif(ordi && nom === 'haut'); demonter(); if (s && s.nuages != null && o.nuages == null) o.nuages = s.nuages; monter(); }
        var pr = {}; ['heure', 'nuages'].forEach(function (k) { if (r[k] != null) pr[k] = r[k]; }); if ('soleil' in r) { pr.soleil = r.soleil; o.soleil = r.soleil; }
        if (r.heure != null) heure = +r.heure;
        if (r.exposition != null) { expoBase = +r.exposition; o.exposition = expoBase; }
        if (r.portee != null && +r.portee > 0) { pr.portee = +r.portee; o.cascades = Object.assign({}, typeof o.cascades === 'object' ? o.cascades : {}, { portee: +r.portee }); }
        if (P && Object.keys(pr).length) P.regler(pr);
        adapter();
        if (C) {
          if (r.heure != null) C.heure(heure);
          if (r.heure != null || 'soleil' in r || r.nuages != null) C.regler({ refletsCiel: cielReflet() });
          if (r.image) { Object.assign(image, r.image); o.image = Object.assign({}, o.image || {}, r.image); C.regler(r.image); }
        }
        return R.etat();
      },
      /* Après la pluie. k de 0 (sec) à 1 (très mouillé) : part du sol en flaques et force des reflets. solY = hauteur du sol dans le monde. */
      mouiller: function (k, opt) {
        k = Math.max(0, Math.min(1, +k || 0)); opt = opt || {};
        var y = opt.solY == null ? 0 : +opt.solY, im = { reflets: k > 0 ? 1.25 : 0, flaques: k > 0 ? 0.14 + 0.2 * k : 0, flaquesEchelle: opt.echelle || 0.3, refletsLoin: opt.loin || 90, refletsSol: 0.9, refletsY: opt.marge ? [y - opt.marge, y + opt.marge] : [y - 0.4, y + 0.2] }; if (opt.etale != null) im.refletsEtale = +opt.etale;
        return R.regler({ image: im });
      },
      /* v1.5 : l'air en volume, gardé si le profil change. Sans chaîne d'image (profil bas), rien. */
      volume: function (v) { if (v !== undefined) { image.volume = v && Object.assign({}, image.volume || {}, v); o.image = Object.assign({}, o.image || {}, { volume: image.volume }); if (C && C.volume) C.volume(v); } return C && C.volume ? C.volume() : null; },
      /* v1.2 */
      affinage: function () { return (C && !en_pause && C.affinage) ? C.affinage() : 0; },
      mise: function (d) { if (C && C.mise) C.mise(d); return R; },
      pause: function (b) { en_pause = !!b; if (omb) omb.refaire(); if (P) P.pause(en_pause); return R; },
      etat: function () {
        var e = { version: VERSION, actif: !!P && !en_pause, profil: nom, heure: heure, exposition: { jour: expoBase, vue: expoVue }, plateau: P ? P.etat() : null, image: null, reglages: copie(image) };
        if (C) { var c = C.etat(); e.image = { actif: c.actif, niveau: c.niveau, plafond: c.plafond, taa: !!c.taa, fxaa: c.fxaa, adaptatif: c.adaptatif, erreur: c.erreur, taille: c.taille }; }
        return e;
      },
      liberer: function () { if (fin) fin.liberer(); if (allege) allege.liberer(); demonter(); }
    };
    return R;
  }

  /* ================================================================ le savoir */
  var SAVOIR = {
    sujet: 'chaîne de rendu commune', version: VERSION, date: '2026-12-21', moduleNom: 'kwelafe-fx-chaine.js',
    resume: 'Une scène 3D paraît sortie d\'un grand moteur quand la lumière (ciel, soleil, ombre, environnement) et l\'image (bloom, ombres de contact, rayons, tonalité, anti-crénelage) sont réglées ensemble et de la même façon partout. KwFX Chaîne accorde KwFX Plateau et KwFX Cinéma et choisit un profil selon l\'appareil.',
    types: [
      { id: 'bas', nom: 'Profil bas', regle: 'Ciel sans nuages, carte d\'ombres de 1024, rendu direct avec tonalité ACES. Pour les appareils anciens.' },
      { id: 'moyen', nom: 'Profil moyen', regle: 'Ciel à nuages, carte de 2048, bloom et anti-crénelage, sans ombres de contact. Le choix prudent sur téléphone.' },
      { id: 'haut', nom: 'Profil haut', regle: 'Tout le moyen, plus ombres de contact, rayons de soleil et anti-crénelage temporel (v1.2). Tablette récente et ordinateur.' },
      { id: 'cine', nom: 'Profil ciné', regle: 'Tout le haut, plus une profondeur de champ discrète. Jamais choisi seul : capture, écran titre, scène posée.' }
    ],
    regles: [
      'Une seule tonalité : la scène est rendue en lumière réelle, la tonalité ACES et l\'encodage se font une fois, au dernier passage. Deux tonalités empilées donnent une image grise et plate.',
      'Une seule brume : celle du plateau, qui prend la couleur de l\'horizon du ciel. La brume par la profondeur de la chaîne d\'image est coupée quand le plateau est là.',
      'Un seul soleil : la même lampe éclaire, projette l\'ombre, colore le ciel et guide les rayons. Si le jeu a son propre calcul (saison, KwFX_OMBRES), il l\'impose avec regler({ soleil: { direction } }).',
      'Le seuil du bloom suit l\'exposition : en lumière réelle, un seuil fixe à 1 fait déborder tout le ciel. Seuls le soleil, ses reflets et les lumières vives doivent déborder.',
      'Le ciel calculé est en lumière réelle : il passe par la même tonalité que la scène (cielHDR), sinon il sort blanc.',
      'Adaptation de l\'œil : l\'exposition monte quand le soleil descend (jusqu\'à 1,9 fois au ras de l\'horizon), sinon le matin et le soir sortent noirs. Elle suit la hauteur du soleil, pas l\'image : rien n\'est relu à l\'écran.',
      'Reflets d\'écran (v1.1) : le rayon marche dans l\'image déjà rendue. Il ne voit ni ce qui est hors cadre ni l\'arrière des objets : toujours prévoir la couleur du ciel en secours et fondre le reflet près des bords.',
      'Sans réglage par matière, ne faire refléter que ce qui est à plat et dans une tranche de hauteur (le sol mouillé, l\'eau) ; les flaques en taches font plus vrai qu\'un sol entièrement miroir.',
      'Occlusion fine (v1.1) : 16 prises en spirale tournée par pixel, normale relue de chaque côté dans la profondeur, rebond de lumière approché sur les surfaces claires.',
      'Anti-crénelage temporel (v1.2, profils haut et ciné) : la caméra tremble d\'une fraction de pixel et les images s\'accumulent ; il remplace le MSAA et le FXAA. Sur une scène rendue à la demande, rendre encore R.affinage() images après le dernier changement.',
      'Feuillage fin découpé (arbres, herbes à texture ajourée) : préférer l\'anti-crénelage du moteur, image: { taa: false, fxaa: false }. Mesuré dans le labo Plante 3D contre une image seize fois plus échantillonnée : sa netteté reste proche de la référence et les folioles se lisent, là où le temporel et le FXAA la divisent par trois et fondent le feuillage en masses lisses ; l\'écart moyen à la référence est du même ordre pour les trois. Scène immobile : le scintillement au vent n\'est pas mesuré. Le temporel reste le bon choix pour les arêtes franches (kaz, objets, insectes).',
      'Ombres en cascade (v1.2, à la demande, jamais en profil bas) : deux cartes calées sur la vue. Pour les grandes scènes et les gros plans ; régler la portée avec R.regler({ portee }) sur quelques fois la distance au sujet.',
      'Une seule heure : regler({ heure }) règle à la fois le ciel, la couleur du soleil et l\'étalonnage chaud ou froid de l\'image.',
      'Le profil est un plafond : la qualité adaptative peut retirer des effets quand l\'image ralentit, elle ne dépasse jamais le profil.',
      'Remplacer renderer.render(scene, camera) par R.rendre(), et appeler R.maj(dt) à chaque image.',
      'Avec KwFX_OMBRES dans la scène, créer le rendu avec ombres: false et confier R.soleil à KwFX_OMBRES : un seul module règle la carte d\'ombres.',
      'Toujours garder un interrupteur (?chaine=0) et une comparaison « sans / avec » : c\'est l\'image qui juge, pas la liste des techniques.'
    ],
    pieges: [
      'Empiler KwFX Chaîne avec KwFX Perf (résolution dynamique), fx.rendu3d ou fx.superRes3d : deux compositeurs se disputent la cible de rendu.',
      'Créer la chaîne d\'image avant le plateau : elle retient alors l\'ancienne tonalité du moteur et l\'image sort trop claire.',
      'Croire qu\'un profil haut tient sur tous les appareils : rien n\'est mesuré sur iPhone ou iPad, le banc d\'essai sur l\'appareil décide.',
      'Rendre une scène immobile à chaque image : sur une scène posée, ne rendre que quand quelque chose a changé.',
      'Dire « au niveau des grands moteurs » : il manque l\'éclairage global en temps réel, les reflets par matière, les vecteurs de mouvement par objet et la géométrie illimitée.',
      'Attendre des cascades un miracle dans une petite scène : vue de loin, tout tombe dans la carte lointaine, et une seule carte bien cadrée fait aussi bien.',
      'Brancher KwFX_OMBRES sur le soleil des cascades : cette lampe n\'a ni cible ni caméra d\'ombre unique.',
      'Attendre d\'un reflet d\'écran ce qu\'il ne peut pas donner : un objet hors cadre ne se reflète pas, et le coût (26 pas par pixel de flaque) n\'est pas mesuré sur tablette.'
    ],
    sources: [
      'three.js : la tonalité du moteur ne s\'applique qu\'au rendu à l\'écran ; en post-traitement, elle se fait au dernier passage (guide de migration r155, OutputPass)',
      'Pratique courante des moteurs de jeu : rendu en lumière réelle (HDR), puis chaîne d\'image, puis tonalité filmique (ACES)',
      'KwFX Plateau et KwFX Cinéma (cœur KwFX) : les deux modules réunis ici',
      'B. Karis, High Quality Temporal Supersampling (SIGGRAPH 2014) et M. Salvi (2016) : principe de l\'anti-crénelage temporel, écrit ici sans code de moteur',
      'three.js r187, addons/lights/SunLight.js : la lampe à deux cascades (documentation consultée par Context7 le 21 décembre 2026)'
    ]
  };

  var API = { version: VERSION, jugeFinesse: jugeFinesse, ordinateurEtat: function () { return vifs.map(function (f) { return f.etat(); }); }, FINESSES: FINESSES, ordinateur: function (b) { vifs.forEach(function (f) { f.actif(b); }); return vifs.map(function (f) { return f.etat(); }); }, voulu: voulu, creer: creer, choisir: choisir, adaptation: adaptation, profils: function () { return copie(PROFILS); }, ordre: function () { return ORDRE.slice(); },
    etat: function () { return { version: VERSION, voulu: voulu(), raison: derniere }; }, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  global.KwFX_CHAINE = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
})(typeof window !== 'undefined' ? window : globalThis);
