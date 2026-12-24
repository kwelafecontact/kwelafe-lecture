/*!
 * KwFX Plateau v1.2 : le plateau de prise de vue en plein air des scènes three.js (21 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Une scène 3D paraît réelle quand tout vient de la même lumière : le ciel, le soleil, l'ombre, le sol et la brume. Ce module les pose
 * d'un seul geste, pour un labo ou un jeu three.js qui n'avait qu'un fond uni, un sol plat et deux lampes.
 *
 *   var P = KwFX_PLATEAU.creer({ THREE, scene, renderer, Sky, heure: 15.5 })
 *        // Sky = import('three/addons/objects/Sky.js').Sky (le ciel calculé de three.js, modèle de Preetham, avec ses nuages).
 *        // Options : sol: { nom: 'herbe', taille: 2400, maille: 3, teinte: [r, v, b], objet: <le sol du jeu, alors caché> } ou sol: false
 *        //           rayon (mètres couverts par l'ombre, 14), ombres: true, carte (côté de la carte d'ombres, 2048 ; 1024 en profil bas),
 *        //           biaisNormal (décalage de l'ombre le long de la normale, 0,03 : pour une scène de quelques centimètres, environ 4 * rayon / carte),
 *        //           brume: [près, loin] ou false, nuages (0 à 1), exposition, lumieres: [les lampes du jeu, alors éteintes], textures: KwFX_TEXTURES
 *   P.regler({ soleil: { direction: [x, y, z] } })   // v1.1 : le jeu impose son soleil (saison, éphéméride, KwFX_OMBRES) ; soleil: null rend la main à l'heure
 *   v1.2, ombres en cascade : creer({ ..., SunLight, cascades: true | { portee: 60 } })
 *        // SunLight = import('three/addons/lights/SunLight.js').SunLight (three r187 : deux cartes d'ombres, l'une serrée devant la caméra,
 *        // l'autre jusqu'à « portee », fondues l'une dans l'autre ; le moteur les cale seul sur la vue). Pour les grandes scènes et les
 *        // gros plans : dans une petite scène posée vue de loin, une seule carte bien cadrée (rayon) fait aussi bien, three le dit lui-même.
 *        // P.regler({ portee }) change la distance couverte. Le soleil n'a alors plus de cible (P.soleil.target absent) : KwFX_OMBRES ne s'y branche pas.
 *   P.regler({ heure, nuages, exposition })   // un nombre change, rien n'est refait sauf l'éclairage d'environnement (une fois, après 0,25 s de calme)
 *   P.cadrer([x, y, z], rayon)                 // l'ombre suit ce point (calé sur la grille de la carte : pas de tremblement)
 *   P.maj(dt)                                  // à chaque image : nuages qui dérivent, environnement refait si l'heure a bougé
 *   P.pause(true) / P.pause(false)             // rend la scène telle qu'elle était (mesure sur fond uni, capture), puis remet le plateau
 *   P.liberer() ; P.etat() ; P.soleil ; P.ciel ; P.sol
 *   KwFX_PLATEAU.soleilDe(h)                   // calcul pur : direction, hauteur, couleur et force du soleil de l'île pour l'heure h
 *
 * Ce qui fait le réalisme, dans l'ordre : (1) étalonnage ACES, (2) ciel calculé, (3) le même ciel sert d'éclairage d'environnement (PMREM),
 * (4) la brume prend la couleur relevée à l'horizon du ciel, (5) le soleil suit l'heure et se réchauffe en descendant, (6) ombre portée
 * douce, (7) sol en matière sans répétition visible (KwFX_TEXTURES, hex-tiling).
 *
 * WebGLRenderer seulement (le ciel Sky est un ShaderMaterial). Avec WebGPURenderer, prendre KwFX_TSL (lib.ciel, lib.heure) : creer() rend null.
 * ?plateau=0 coupe tout : la scène garde son fond, son sol et ses lampes. Aucun moteur KwFX modifié. Aucune voix, aucune récompense cachée.
 *
 * Honnêteté : mesuré dans Chromium (rendu logiciel) seulement. Le coût sur iPhone et iPad n'est pas mesuré : la carte d'ombres et le ciel
 * à nuages se paient ; « profil: 'bas' » prend une carte de 1024 et un ciel sans nuages. La course du soleil est un repère (heure solaire
 * simplifiée), pas une éphéméride. Si le jeu a déjà KwFX_OMBRES, passer ombres: false : un seul module règle la carte d'ombres.
 */
(function (global) {
  'use strict';
  if (global.KwFX_PLATEAU) return;
  var VERSION = '1.3', derniere = null;

  function voulu() { try { return !/[?&]plateau=0(&|$)/.test((global.location && global.location.search) || ''); } catch (e) { return true; } }
  function borne(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function melange(a, b, k) { return a + (b - a) * k; }
  function lisse(a, b, x) { var k = borne((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }

  /* Le soleil de l'île pour une heure (repère : lever vers 6 h, coucher vers 18 h 30, passage au nord). Convention : +X = est, +Z = nord. */
  function soleilDe(h) {
    h = ((+h % 24) + 24) % 24;
    var j = (h - 6) / 12.5, haut = Math.sin(borne(j, 0, 1) * Math.PI) * 76, jour = j > 0 && j < 1;
    var el = Math.max(jour ? haut : -6, -6) * Math.PI / 180, az = (0.5 - borne(j, 0, 1)) * Math.PI * 0.92;   /* matin à l'est, soir à l'ouest */
    var d = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
    var bas = 1 - lisse(2, 28, haut);   /* 1 au ras de l'horizon, 0 dès 28 degrés */
    return { heure: h, direction: d, elevation: jour ? haut : -6, jour: jour,
      couleur: [1, melange(0.97, 0.62, bas), melange(0.92, 0.34, bas)],
      intensite: jour ? melange(1, 0.42, bas) * lisse(-1, 6, haut) : 0 };
  }

  /* v1.1 : le soleil imposé par le jeu. La couleur et la force se déduisent de la hauteur, comme pour l'heure : un seul soleil dans la scène. */
  function soleilImpose(base, d) {
    var n = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) || 1, x = d[0] / n, y = d[1] / n, z = d[2] / n;
    var haut = Math.asin(borne(y, -1, 1)) * 180 / Math.PI, jour = haut > 0, bas = 1 - lisse(2, 28, haut);
    return { heure: base.heure, direction: [x, Math.max(y, Math.sin(-6 * Math.PI / 180)), z], elevation: jour ? haut : -6, jour: jour, impose: true,
      couleur: [1, melange(0.97, 0.62, bas), melange(0.92, 0.34, bas)], intensite: jour ? melange(1, 0.42, bas) * lisse(-1, 6, haut) : 0 };
  }

  /* v1.2 : ?cascades=0 garde la carte d'ombres unique */
  function cascadesVoulues() { try { return !/[?&]cascades=0(&|$)/.test((global.location && global.location.search) || ''); } catch (e) { return true; } }
  /* Décalage le long de la normale pour les cascades (calcul pur) : la portée divisée par le côté de la carte, soit un peu moins d'un texel de la carte lointaine (son rayon vaut à peu près 0,6 fois la portée) et deux à trois de la carte proche : assez pour éviter les stries, pas assez pour décoller l'ombre du pied. */
  function biaisCascade(portee, carte) { return Math.max(0, +portee || 0) / Math.max(256, +carte || 2048); }

  function creer(o) {
    o = o || {}; derniere = null;
    var THREE = o.THREE, scene = o.scene, renderer = o.renderer;
    function non(r) { derniere = r; return null; }
    if (!voulu()) return non('coupé par ?plateau=0');
    if (!THREE || !scene || !renderer) return non('THREE, scene et renderer sont nécessaires');
    if (renderer.isWebGPURenderer) return non('WebGPURenderer : le ciel Sky demande WebGLRenderer, prendre KwFX_TSL (lib.ciel, lib.heure)');

    var bas = o.profil === 'bas', T = o.textures || global.KwFX_TEXTURES || null;
    var avant = { ton: renderer.toneMapping, expo: renderer.toneMappingExposure, fond: scene.background, brume: scene.fog, env: scene.environment,
      envI: scene.environmentIntensity, ombres: renderer.shadowMap.enabled, type: renderer.shadowMap.type };
    var lampes = (o.lumieres || []).filter(Boolean), solJeu = o.sol && o.sol.objet || null;
    var G = new THREE.Group(); G.name = 'kw-plateau';
    var u = { heure: o.heure == null ? 15.5 : +o.heure, nuages: o.nuages == null ? 0.32 : +o.nuages, exposition: o.exposition == null ? 0.22 : +o.exposition };
    var actif = true, tEnv = 0, envSale = true, temps = 0, source = 'table', dernier = null;

    /* soleil et ciel de voûte */
    var rayon = o.rayon || 14, centre = new THREE.Vector3(0, 0, 0), carte = o.carte || (bas ? 1024 : 2048), ombres = o.ombres !== false;
    /* v1.2 : ombres en cascade, par la lampe SunLight de three r187 (deux cartes calées sur la vue). Sans la classe, ou sans ombres : la lampe d'avant. */
    var casc = !!(o.cascades && o.SunLight && ombres && cascadesVoulues()), cascOpt = (o.cascades && typeof o.cascades === 'object') ? o.cascades : {};
    var portee = +cascOpt.portee > 0 ? +cascOpt.portee : rayon * 6;
    var soleil = null, voute = new THREE.HemisphereLight(0xbcd8ff, 0x6a7a4a, 0.35);
    if (casc) { try { soleil = new o.SunLight(0xffffff, 1); } catch (e) { soleil = null; casc = false; } }
    if (!soleil) soleil = new THREE.DirectionalLight(0xffffff, 1);
    G.add(soleil, voute); if (soleil.target) G.add(soleil.target);
    if (ombres) {
      soleil.castShadow = true; soleil.shadow.mapSize.set(carte, carte);
      soleil.shadow.bias = -0.0004; soleil.shadow.normalBias = +o.biaisNormal > 0 ? +o.biaisNormal : 0.03;   /* petite scène (un fruit, un objet) : passer biaisNormal, environ deux texels de la carte (4 * rayon / carte) */ soleil.shadow.radius = bas ? 2 : 3.5;
    }
    function poserCascades() {   /* la portée est la distance couverte depuis la caméra ; le décalage le long de la normale suit la taille du texel de la carte lointaine */
      var c = soleil.shadow.camera; c.far = portee; c.near = Math.min(0.5, portee * 0.01); c.updateProjectionMatrix();
      soleil.shadow.normalBias = +cascOpt.biaisNormal > 0 ? +cascOpt.biaisNormal : biaisCascade(portee, carte); soleil.shadow.bias = -0.0002;
    }

    /* ciel calculé */
    var ciel = null, sceneEnv = null, pmrem = null, envRT = null, mire = null, camMire = null;
    if (o.Sky) {
      try {
        ciel = new o.Sky(); ciel.scale.setScalar(10000); ciel.frustumCulled = false; ciel.name = 'kw-plateau-ciel';
        var cu = ciel.material.uniforms;
        cu.turbidity.value = 2.2; cu.rayleigh.value = 1.35; cu.mieCoefficient.value = 0.004; cu.mieDirectionalG.value = 0.82;
        if (cu.cloudDensity) cu.cloudDensity.value = bas ? 0 : 0.42;
        if (cu.cloudElevation) cu.cloudElevation.value = 0.55;
        G.add(ciel);
      } catch (e) { ciel = null; }
    }

    /* sol en matière */
    var sol = null, solInfo = null, teinte = [1, 1, 1];
    if (o.sol !== false) {
      var so = o.sol || {}, taille = so.taille || 2400, nom = so.nom || 'herbe', mat = null;
      if (T && T.sol) {
        try { solInfo = T.sol(THREE, { nom: nom, taille: bas ? 128 : 256, graine: so.graine || 974, echelle: taille / (so.maille || 3), renderer: renderer }); mat = solInfo.materiau; } catch (e) { mat = null; }
      }
      if (!mat) mat = new THREE.MeshStandardMaterial({ color: so.couleur == null ? 0x6f8f45 : so.couleur, roughness: 0.95, metalness: 0 });
      teinte = so.teinte || (solInfo && nom === 'herbe' ? [1.9, 1.15, 1.15] : [1, 1, 1]);   /* l'herbe au soleil tire sur le jaune : la matière seule, sous un ciel bleu, vire à l'émeraude */
      if (solInfo && mat.color) mat.color.setRGB(teinte[0], teinte[1], teinte[2]);
      sol = new THREE.Mesh(new THREE.PlaneGeometry(taille, taille).rotateX(-Math.PI / 2), mat); sol.receiveShadow = true; sol.name = 'kw-plateau-sol';
      sol.position.y = so.y || 0; G.add(sol);
    }
    var brumeOpt = o.brume === false ? null : (o.brume || [60, 420]), brume = brumeOpt ? new THREE.Fog(0xbfd6ea, brumeOpt[0], brumeOpt[1]) : null;

    /* la couleur de l'horizon et du zénith, relevée dans le ciel lui-même : la brume et la lumière de voûte s'accordent au ciel */
    function releve() {
      if (!ciel || !THREE.WebGLRenderTarget) return null;
      try {
        mire = mire || new THREE.WebGLRenderTarget(4, 4, { type: THREE.FloatType, depthBuffer: false });
        camMire = camMire || new THREE.PerspectiveCamera(8, 1, 0.1, 100);
        var d = dernier.direction, loin = new THREE.Vector3(-d[0], 0, -d[2]).normalize(), buf = new Float32Array(64), r = [];
        var disque = ciel.material.uniforms.showSunDisc; if (disque) disque.value = 0;
        var sc = sceneEnv || (sceneEnv = new THREE.Scene()), anc = renderer.getRenderTarget();
        sc.add(ciel);
        [[loin.x, 0.1, loin.z], [0.02, 1, 0.02]].forEach(function (v) {
          camMire.position.set(0, 0, 0); camMire.lookAt(v[0], v[1], v[2]); camMire.updateMatrixWorld();
          renderer.setRenderTarget(mire); renderer.render(sc, camMire); renderer.readRenderTargetPixels(mire, 0, 0, 4, 4, buf);
          var a = [0, 0, 0], i; for (i = 0; i < 16; i++) { a[0] += buf[i * 4]; a[1] += buf[i * 4 + 1]; a[2] += buf[i * 4 + 2]; }
          r.push([a[0] / 16, a[1] / 16, a[2] / 16]);
        });
        renderer.setRenderTarget(anc); G.add(ciel); if (disque) disque.value = 1;
        var ok = r.every(function (c) { return c.every(function (x) { return isFinite(x) && x >= 0; }) && c[0] + c[1] + c[2] > 1e-4; });
        return ok ? { horizon: r[0], zenith: r[1] } : null;
      } catch (e) { try { renderer.setRenderTarget(null); G.add(ciel); } catch (x) { /* rien */ } return null; }
    }
    function tableCiel(s) {   /* secours quand le relevé est impossible (pas de rendu en nombres réels) */
      var b = 1 - lisse(2, 28, s.elevation), k = s.jour ? 1 : 0.06;
      return { horizon: [melange(0.62, 0.9, b) * k, melange(0.74, 0.55, b) * k, melange(0.88, 0.42, b) * k], zenith: [0.2 * k, 0.4 * k, 0.85 * k] };
    }

    function environnement() {
      envSale = false;
      if (!ciel || o.environnement === false) return;
      try {
        pmrem = pmrem || new THREE.PMREMGenerator(renderer); sceneEnv = sceneEnv || new THREE.Scene();
        var disque = ciel.material.uniforms.showSunDisc; if (disque) disque.value = 0;   /* le disque du soleil ferait des points durs dans les reflets : le soleil est déjà une lampe */
        sceneEnv.add(ciel); var rt = pmrem.fromScene(sceneEnv); G.add(ciel); if (disque) disque.value = 1;
        if (actif) { scene.environment = rt.texture; scene.environmentIntensity = o.environnementForce == null ? 0.2 : o.environnementForce; }
        if (envRT) envRT.dispose(); envRT = rt;
      } catch (e) { try { G.add(ciel); } catch (x) { /* rien */ } }
    }

    function poserSoleil() {
      if (casc) { var dc = dernier.direction; soleil.position.set(dc[0], dc[1], dc[2]); soleil.updateMatrixWorld(); poserCascades(); return; }   /* la lampe à cascades éclaire depuis sa position vers l'origine */
      var d = dernier.direction, pas = (2 * rayon) / carte * 8;   /* le centre est calé sur une grille : l'ombre ne tremble pas quand le point suivi glisse */
      var cx = Math.round(centre.x / pas) * pas, cz = Math.round(centre.z / pas) * pas;
      soleil.target.position.set(cx, centre.y, cz); soleil.position.set(cx + d[0] * rayon * 4, centre.y + d[1] * rayon * 4, cz + d[2] * rayon * 4);
      soleil.target.updateMatrixWorld();
      if (ombres) { var c = soleil.shadow.camera; c.left = -rayon; c.right = rayon; c.top = rayon; c.bottom = -rayon; c.near = rayon * 0.5; c.far = rayon * 8; c.updateProjectionMatrix(); }
    }

    /* three.js ajoute la brume après l'étalonnage : dessinée droit à l'écran (profil bas), sa couleur doit donc être déjà étalonnée,
       sinon l'horizon se voile d'une bande cyan. Vers une image en vraie lumière (KwFX Cinéma), elle reste telle quelle. */
    var brumeVraie = null, avantScene = scene.onBeforeRender;
    function etalonner(c, e) {
      var k = e / 0.6, r = c[0] * k, v = c[1] * k, b = c[2] * k, f = function (x) { return (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.432951) + 0.238081); };
      var x = f(0.59719 * r + 0.35458 * v + 0.04823 * b), y = f(0.076 * r + 0.90834 * v + 0.01566 * b), z = f(0.0284 * r + 0.13383 * v + 0.83777 * b);
      return [borne(1.60475 * x - 0.53108 * y - 0.07367 * z, 0, 1), borne(-0.10208 * x + 1.10813 * y - 0.00605 * z, 0, 1), borne(-0.00327 * x - 0.07276 * y + 1.07602 * z, 0, 1)];
    }
    if (brume) scene.onBeforeRender = function (ren) {
      if (avantScene) avantScene.apply(this, arguments);
      if (!actif || !brumeVraie) return;
      var c = !ren.getRenderTarget() && ren.toneMapping === THREE.ACESFilmicToneMapping ? etalonner(brumeVraie, ren.toneMappingExposure) : brumeVraie; brume.color.setRGB(c[0], c[1], c[2]);
    };

    function appliquer() {
      var s = dernier = u.soleil ? soleilImpose(soleilDe(u.heure), u.soleil) : soleilDe(u.heure), cu = ciel && ciel.material.uniforms;
      soleil.color.setRGB(s.couleur[0], s.couleur[1], s.couleur[2]); soleil.intensity = (o.soleilForce == null ? 9 : o.soleilForce) * s.intensite * (1 - u.nuages * 0.35);
      poserSoleil();
      if (cu) { cu.sunPosition.value.set(s.direction[0], s.direction[1], s.direction[2]); if (cu.cloudCoverage) cu.cloudCoverage.value = bas ? 0 : u.nuages; }
      var c = releve(); source = c ? 'ciel' : 'table'; c = c || tableCiel(s);
      if (brume) { brumeVraie = [c.horizon[0] * 0.35, c.horizon[1] * 0.35, c.horizon[2] * 0.35]; brume.color.setRGB(brumeVraie[0], brumeVraie[1], brumeVraie[2]); }   /* un peu sous le ciel : la brume au sol reçoit moins de lumière que l'air de l'horizon */
      var m = Math.max(c.zenith[0], c.zenith[1], c.zenith[2], 1e-4), f = (o.vouteForce == null ? 1 : o.vouteForce);
      voute.color.setRGB(c.zenith[0] / m, c.zenith[1] / m, c.zenith[2] / m); voute.intensity = borne(m * 1.6, 0.05, 1.6) * f * (ciel && o.environnement !== false ? 1.4 : 2);
      var moy = solInfo && solInfo.image && solInfo.image.moyenne;   /* le sol renvoie sa couleur vers le dessous des feuilles */
      if (moy) voute.groundColor.setRGB(moy[0] * moy[0] * teinte[0], moy[1] * moy[1] * teinte[1], moy[2] * moy[2] * teinte[2]);   /* moyenne en sRGB de 0 à 1 : le carré approche la valeur linéaire */
      if (actif) { renderer.toneMappingExposure = u.exposition; if (!ciel) scene.background = new THREE.Color().setRGB(c.horizon[0], c.horizon[1], c.horizon[2]); }
      envSale = true; tEnv = 0;
    }

    function brancher(oui) {
      actif = !!oui;
      if (actif) {
        renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = u.exposition;
        if (ombres) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; }
        if (ciel) scene.background = null;
        if (brume) scene.fog = brume;
        if (envRT) { scene.environment = envRT.texture; scene.environmentIntensity = o.environnementForce == null ? 0.2 : o.environnementForce; }
        if (!G.parent) scene.add(G);
        lampes.forEach(function (l) { l.userData.kwPlateauVisible = l.visible; l.visible = false; });
        if (solJeu && sol) { solJeu.userData.kwPlateauVisible = solJeu.visible; solJeu.visible = false; }
      } else {
        renderer.toneMapping = avant.ton; renderer.toneMappingExposure = avant.expo; renderer.shadowMap.enabled = avant.ombres; renderer.shadowMap.type = avant.type;
        scene.background = avant.fond; scene.fog = avant.brume; scene.environment = avant.env; if (avant.envI != null) scene.environmentIntensity = avant.envI;
        if (G.parent) scene.remove(G);
        lampes.forEach(function (l) { l.visible = l.userData.kwPlateauVisible !== false; });
        if (solJeu && sol) solJeu.visible = solJeu.userData.kwPlateauVisible !== false;
      }
      scene.traverse(function (x) { if (x.material) [].concat(x.material).forEach(function (m) { m.needsUpdate = true; }); });   /* l'étalonnage et les ombres changent le programme des matériaux */
    }

    brancher(true); appliquer(); environnement();

    var P = {
      soleil: soleil, voute: voute, ciel: ciel, sol: sol, groupe: G,
      regler: function (r) {
        r = r || {}; var change = false;
        ['heure', 'nuages', 'exposition'].forEach(function (k) { if (r[k] != null && +r[k] !== u[k]) { u[k] = +r[k]; change = true; } });
        if ('soleil' in r) { var ds = r.soleil && (r.soleil.direction || r.soleil), ok = ds && ds.length === 3 && isFinite(ds[0] + ds[1] + ds[2]); var nv = ok ? [+ds[0], +ds[1], +ds[2]] : null; if (JSON.stringify(nv) !== JSON.stringify(u.soleil || null)) { u.soleil = nv; change = true; } }
        if (r.portee != null && +r.portee > 0 && +r.portee !== portee) { portee = +r.portee; if (casc && !change) poserCascades(); }
        if (change) appliquer();
        return P.etat();
      },
      cadrer: function (c, r) {
        if (c) { if (c.isVector3) centre.copy(c); else centre.set(c[0] || 0, c[1] || 0, c[2] || 0); }
        if (r && r !== rayon) rayon = r;
        poserSoleil();
      },
      maj: function (dt) {
        dt = dt || 0; temps += dt; tEnv += dt;
        if (ciel && ciel.material.uniforms.time) ciel.material.uniforms.time.value = temps;
        if (envSale && tEnv > 0.25 && actif) environnement();
      },
      pause: function (oui) { if (!!oui === !actif) return; brancher(!oui); if (!oui) { appliquer(); } },
      ombrer: function (objet, recoit) { if (objet && objet.traverse) objet.traverse(function (x) { if (x.isMesh && x !== sol && x !== ciel) { x.castShadow = true; if (recoit) x.receiveShadow = true; } }); },
      etat: function () {
        return { version: VERSION, actif: actif, heure: u.heure, elevation: Math.round(dernier.elevation * 10) / 10, nuages: u.nuages, exposition: u.exposition,
          ciel: !!ciel, environnement: !!envRT, ombres: ombres ? carte : 0, cascades: casc ? { nombre: 2, portee: portee, carte: carte } : 0, rayon: rayon, sol: sol ? (solInfo ? (o.sol && o.sol.nom) || 'herbe' : 'couleur') : null,
          brume: brume ? source : null, profil: bas ? 'bas' : 'normal' };
      },
      liberer: function () {
        if (brume) scene.onBeforeRender = avantScene;
        brancher(false);
        try { if (envRT) envRT.dispose(); if (pmrem) pmrem.dispose(); if (mire) mire.dispose(); if (ciel) { ciel.geometry.dispose(); ciel.material.dispose(); } if (sol) { sol.geometry.dispose(); sol.material.dispose(); } if (solInfo && solInfo.texture) solInfo.texture.dispose(); if (ombres && soleil.shadow.map) soleil.shadow.map.dispose(); if (casc && soleil.dispose) soleil.dispose(); } catch (e) { /* déjà libéré */ }
      }
    };
    return P;
  }

  var SAVOIR = {
    sujet: 'plateau : ciel, soleil, ombre, sol et brume accordés', version: VERSION, date: '2026-12-21', moduleNom: 'kwelafe-fx-plateau.js',
    resume: 'Le plateau de prise de vue en plein air d\'une scène three.js (WebGLRenderer), avec ombres en cascade en option (v1.2) : étalonnage ACES, ciel calculé (Sky, modèle de Preetham, nuages), le même ciel en éclairage d\'environnement, brume à la couleur relevée à l\'horizon, soleil selon l\'heure de l\'île, ombre portée douce calée sur une grille, sol en matière sans répétition.',
    sources: ['Documentation three.js consultée par Context7 le 21 décembre 2026 : Sky (modèle de Preetham, uniformes de nuages), exemples webgl_shaders_sky, webgl_shaders_ocean et webgl_lights_sunlight (ciel copié dans l\'environnement par PMREMGenerator, soleil réchauffé vers l\'horizon)', 'three.js r187, addons/lights/SunLight.js et SunLightShadow.js (consultés par Context7 le 21 décembre 2026) : deux cartes d\'ombres en cascade calées sur la vue, fondu entre les deux', 'A. J. Preetham, P. Shirley, B. Smits, A Practical Analytic Model for Daylight (1999) : le modèle du ciel', 'Epic Games, Lumen (Unreal Engine 5) : principe seulement, l\'éclairage indirect doit venir du ciel de la scène', 'documentation/KWFX-PLATEAU.md'],
    regles: [
      'Une scène paraît réelle quand tout vient de la même lumière : ciel, soleil, ombre, brume et reflets se règlent ensemble, par une seule heure.',
      'Étalonner d\'abord (ACES) : sans étalonnage, un ciel calculé et un soleil fort brûlent l\'image. Régler l\'exposition, pas les couleurs une à une.',
      'Le ciel sert trois fois : fond, éclairage d\'environnement (PMREM, sans le disque du soleil) et couleur de la brume, relevée à l\'horizon dans une petite cible de rendu en nombres réels.',
      'Refaire l\'éclairage d\'environnement seulement quand l\'heure a changé, et après un quart de seconde de calme : jamais à chaque cran d\'un curseur.',
      'Le soleil se réchauffe et faiblit en descendant ; sa lampe et le ciel partagent la même direction.',
      'Caler le centre de la carte d\'ombres sur une grille : l\'ombre ne tremble pas quand la caméra avance.',
      'Un sol en matière (KwFX_TEXTURES, hex-tiling) à maille de quelques mètres : pas de damier visible, la brume fond le lointain.',
      'Toujours pouvoir tout rendre comme avant (pause, ?plateau=0) : une mesure sur fond uni ne doit pas voir le plateau.',
      'Un seul module règle la carte d\'ombres : avec KwFX_OMBRES dans le jeu, créer le plateau avec ombres: false.',
      'Ombres en cascade (v1.2) : deux cartes, une serrée devant la caméra, une jusqu\'à la portée. Elles servent aux grandes scènes et aux gros plans ; pour une petite scène posée vue de loin, une seule carte bien cadrée fait aussi bien.',
      'Régler la portée des cascades sur ce que la caméra regarde (quelques fois la distance au sujet) : plus elle est courte, plus l\'ombre est fine.'
    ],
    pieges: [
      'Mesuré dans Chromium (rendu logiciel) seulement : le coût sur iPhone et iPad n\'est pas mesuré. profil: \'bas\' prend une carte de 1024 et un ciel sans nuages.',
      'WebGLRenderer seulement : avec WebGPURenderer, creer() rend null (prendre KwFX_TSL).',
      'three.js r187 n\'a plus PCFSoftShadowMap : PCFShadowMap, adouci par shadow.radius.',
      'Petite scène posée (un fruit, un objet de quelques centimètres) : le décalage de l\'ombre par défaut (0,03) vaut alors plusieurs texels et laisse un liseré de lumière sous l\'objet. Passer biaisNormal, environ deux texels (4 * rayon / carte).',
      'Changer l\'étalonnage ou activer les ombres recompile les matériaux : le faire une fois, pas en cours de jeu.',
      'Le ciel de Sky est très lumineux : l\'exposition utile est basse (0,3 à 0,5) et les lampes du jeu sont donc à renforcer ou à éteindre (option lumieres).',
      'La course du soleil est un repère (heure solaire simplifiée), pas une éphéméride : ne pas l\'enseigner comme une mesure.',
      'Ne pas empiler avec KwFX Cinéma ou un autre étalonnage : un seul étalonnage par rendu.',
      'Cascades : la lampe SunLight de three r187 a deux cascades, pas plus, et n\'a pas de cible ; chaque cascade se rend à chaque image (deux passes d\'ombre au lieu d\'une), coût non mesuré sur tablette.'
    ]
  };

  var API = { version: VERSION, voulu: voulu, creer: creer, soleilDe: soleilDe, biaisCascade: biaisCascade, etat: function () { return { version: VERSION, voulu: voulu(), raison: derniere }; }, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  global.KwFX_PLATEAU = API;
  if (global.KwFX) global.KwFX.plateau = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
