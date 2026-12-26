/* KwFX Vitraux 1.0 (26 décembre 2026) : les vitres des bâtiments et les vitraux des églises.
 * Demande de KWélafé : « trouve dans quels labos sont les églises et ajoute-leur des vitraux ; pour les bâtiments, des vitres également ».
 * Les modèles Blender des monuments et des façades de rue rangent le verre dans une matière à part (VER, VIB, PALB, verre des garde-corps).
 * Ce module remplace ces matières, au chargement, par :
 *  - une vitre : verre sombre qui renvoie le ciel (environnement de KwFX Plateau ou Chaîne), reflet de Fresnel, léger défaut du verre,
 *    et derrière chaque carreau un intérieur deviné (pénombre, rideau clair ou lampe le soir) ;
 *  - un vitrail : verre coloré serti de plomb, en losanges ou en mosaïque, avec les barlotières de fer, qui laisse passer une lueur.
 * La géométrie n'est pas touchée : le dessin est calculé sur la surface (plan de la vitre), il n'y a pas d'image à charger.
 * Honnêteté : le dessin des vitraux est un motif géométrique générique, pas celui des vrais vitraux, qui n'est pas relevé (et peut être protégé).
 * Version 1.1 (26 déc. 2026) : `marquer` et `fondre`, pour les jeux qui fondent leurs bâtiments en un seul maillage coloré
 * (La tournée péi, Papang) : chaque morceau reçoit un attribut kwVerre (sorte, u, v) avant la fusion, et le matériau commun
 * dessine la vitre ou le vitrail là où il le trouve. Noms de verre de Papang reconnus : vitre, vitre sombre, vitrail, VIT.
 * VER et VIT ne comptent que s'ils sont sombres et pas verts (dans Papang, VER est parfois du vert).
 * WebGLRenderer de three.js (r150 et plus). Aucun moteur modifié. Non Stable, non testé sur iPhone/iPad. */
(function (global) {
  'use strict';
  var VERSION = '1.1';
  var VERRES = { VER: 'vitre', VIB: 'bleu', PALB: 'bleu', k9fb9bf: 'clair', VIT: 'vitre', 'vitre': 'vitre', 'vitre sombre': 'vitre', 'vitrail': 'vitrail' };
  var DOUTEUX = { VER: 1, VIT: 1 };   /* noms aussi pris pour d'autres couleurs : on regarde la couleur */   /* matières de verre des scripts Blender (villes.py, villes2.py, rues.py) ; VBL n'en est pas une (persiennes) */
  var EGLISE = /^(eglise|chapelle|notre-dame|cathedrale|clocher|basilique)/;

  function hash(s) { var h = 2166136261; s = String(s || ''); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }
  /* sorte du verre d'une matière (nom, couleur linéaire {r,g,b}) : null si ce n'est pas du verre */
  function sorteDe(nom, c) {
    nom = String(nom || '').replace(/\.\d+$/, ''); var so = VERRES[nom]; if (!so) return null;
    if (DOUTEUX[nom] && c && (Math.max(c.r, c.g, c.b) > .12 || c.g > c.b * 1.6 + .01)) return null;
    return so;
  }
  function estEglise(id, nom) { return EGLISE.test(String(id || '')) || /(église|chapelle|cathédrale|basilique)/i.test(String(nom || '')); }

  /* ---------------------------------------------------------------- shaders */
  var VERT_DECL = 'varying vec2 vKwUv;\nvarying float vKwPlat;\n';
  var VERT_CORPS =
    '{ vec3 kn = normalize(normal); vKwPlat = abs(kn.y);\n' +
    '  vec3 kt = vKwPlat > .7 ? vec3(1.,0.,0.) : normalize(vec3(-kn.z, 0., kn.x));\n' +
    '  vec3 kb = vKwPlat > .7 ? vec3(0.,0.,1.) : vec3(0.,1.,0.);\n' +
    '  vKwUv = vec2(dot(position, kt), dot(position, kb)); }\n';
  var FRAG_OUTILS =
    'varying vec2 vKwUv;\nvarying float vKwPlat;\nuniform float uKwLueur; uniform float uKwSoir; uniform float uKwGraine; uniform float uKwStyle; uniform vec3 uKwTeinte;\n' +
    'float kwH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + uKwGraine * 91.7) * 43758.5453); }\n' +
    'vec2 kwH2(vec2 p){ return vec2(kwH(p), kwH(p + 17.3)); }\n' +
    'float kwBruit(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(kwH(i), kwH(i+vec2(1,0)), f.x), mix(kwH(i+vec2(0,1)), kwH(i+vec2(1,1)), f.x), f.y); }\n' +
    /* palette des vitraux : bleu de cobalt, rubis, or, vert, violet, verre clair ; style 2 et 3 : le bleu domine (verre déjà bleu dans le modèle) */
    'vec3 kwPal(float t){ t = mix(t, t * t * t, step(1.5, uKwStyle)); if(t<.30) return vec3(.06,.16,.62); if(t<.48) return vec3(.62,.05,.07); if(t<.62) return vec3(.86,.58,.08); if(t<.74) return vec3(.08,.42,.18); if(t<.84) return vec3(.36,.10,.50); return vec3(.78,.80,.70); }\n' +
    /* vitrail : renvoie la couleur du verre (rgb) et la part de plomb (a) */
    'vec4 kwVitrail(vec2 uv){\n' +
    '  vec3 c; float plomb;\n' +
    '  if (mod(uKwStyle, 2.) < .5) {\n' +       /* losanges sertis, quelques losanges de couleur et une bordure tous les 0,9 m */
    '    vec2 q = uv * vec2(4.2, 3.0); vec2 r = vec2(q.x + q.y, q.y - q.x); vec2 id = floor(r); vec2 f = fract(r);\n' +
    '    plomb = 1. - smoothstep(.035, .075, min(min(f.x, 1.-f.x), min(f.y, 1.-f.y)));\n' +
    '    float t = kwH(id); c = t < .34 ? kwPal(kwH(id + 3.1) * .84) : mix(vec3(.80,.78,.62), vec3(.66,.72,.70), kwH(id + 9.));\n' +
    '    float bande = abs(fract(uv.y / .9) - .5); if (bande > .44) c = kwPal(.05 + .5 * kwH(vec2(floor(uv.x * 3.), floor(uv.y / .9))));\n' +
    '  } else {\n' +                  /* mosaïque de verres taillés (cellules de Voronoï), filet de plomb entre chaque pièce */
    '    vec2 p = uv * vec2(3.4, 2.6); vec2 i = floor(p), f = fract(p); float d1 = 8., d2 = 8.; vec2 best = vec2(0.);\n' +
    '    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); vec2 o = g + .15 + .7 * kwH2(i + g) - f; float d = dot(o, o);\n' +
    '      if (d < d1) { d2 = d1; d1 = d; best = i + g; } else if (d < d2) d2 = d; }\n' +
    '    plomb = 1. - smoothstep(.04, .10, sqrt(d2) - sqrt(d1)); c = kwPal(kwH(best));\n' +
    '  }\n' +
    '  float barre = 1. - smoothstep(.012, .024, (.5 - abs(fract(uv.y / .62) - .5)) * .62);\n' +   /* barlotières de fer tous les 62 cm */
    '  plomb = max(plomb, barre);\n' +
    '  c *= .82 + .36 * kwBruit(uv * 38.);\n' +    /* le verre ancien n'est jamais égal : bulles et épaisseurs */
    '  float kwLoin = clamp(length(fwidth(uv)) * 6. - .15, 0., 1.);\n' +   /* de loin, le dessin se fond au lieu de scintiller */
    '  plomb *= 1. - .75 * kwLoin; c = mix(c, kwPal(kwH(floor(uv * vec2(1.6, 1.1)) + 7.)) * .95, kwLoin * .8);\n' +   /* de loin, de grandes taches de couleur, pas un gris */
    '  return vec4(c, plomb);\n' +
    '}\n';

  function brancher(mat, type, reglages) {
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uKwLueur = reglages.lueur; sh.uniforms.uKwSoir = reglages.soir; sh.uniforms.uKwGraine = { value: mat.userData.kwGraine };
      sh.uniforms.uKwStyle = { value: mat.userData.kwStyle }; sh.uniforms.uKwTeinte = { value: mat.userData.kwTeinte };
      sh.vertexShader = VERT_DECL + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_CORPS);
      var f = FRAG_OUTILS + sh.fragmentShader;
      if (type === 'vitrail') {
        f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' +
          'vec4 kwV = kwVitrail(vKwUv); float kwVit = vKwPlat > .7 ? 0. : 1.;\n' +       /* un lanterneau couché reste une vitre claire */
          'vec3 kwVerre = mix(uKwTeinte, kwV.rgb * .28, kwVit);\n' +
          'diffuseColor.rgb = mix(kwVerre, vec3(.035, .034, .036), kwV.a * kwVit);')
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.12, .62, kwV.a * kwVit);')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' +
          'totalEmissiveRadiance += kwVit * kwV.rgb * (1. - kwV.a) * (uKwLueur + uKwSoir * .9) * (.75 + .25 * kwBruit(vKwUv * 3. + 5.));');
      } else {
        f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' +
          /* un carreau sur 1,2 m x 1,4 m : derrière, la pénombre, un rideau clair, ou une lampe le soir */
          'vec2 kwC = floor(vKwUv / vec2(1.2, 1.4)); float kwT = kwH(kwC); vec2 kwF = fract(vKwUv / vec2(1.2, 1.4));\n' +
          'vec3 kwDedans = kwT < .22 ? vec3(.30, .27, .22) * (.6 + .4 * smoothstep(.0, .5, kwF.y)) : vec3(.02, .022, .025);\n' +
          'diffuseColor.rgb = uKwTeinte * (.85 + .3 * kwBruit(vKwUv * 1.7)) + kwDedans * .35;')
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = .035 + .05 * kwBruit(vKwUv * 6.);')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' +
          'float kwLampe = step(.68, kwH(kwC + 4.2)) * uKwSoir; totalEmissiveRadiance += vec3(1., .72, .42) * kwLampe * .55 * (.6 + .4 * kwF.y);');
      }
      sh.fragmentShader = f;
    };
    mat.customProgramCacheKey = function () { return 'kwvitraux-' + type; };
    mat.needsUpdate = true;
  }

  function creer(o) {
    var THREE = o && o.THREE; if (!THREE) throw new Error('KwFX_VITRAUX.creer : THREE manque');
    var reglages = { lueur: { value: o.lueur == null ? .55 : o.lueur }, soir: { value: 0 } };
    var cache = {}, faits = [];
    function matiere(type, graine, style, teinte) {
      var cle = type + '|' + graine.toFixed(3) + '|' + style + '|' + teinte;
      if (cache[cle]) return cache[cle];
      var m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .1, metalness: 0, envMapIntensity: type === 'vitrail' ? 2.2 : 7, emissive: 0x000000, side: THREE.DoubleSide });
      m.name = type === 'vitrail' ? 'kw-vitrail' : 'kw-vitre';
      m.userData.kwGraine = graine; m.userData.kwStyle = style; m.userData.kwTeinte = new THREE.Color(teinte);
      brancher(m, type, reglages); cache[cle] = m; faits.push(m); return m;
    }
    /* objet : groupe chargé (GLTF) ; info : { id, nom } du bâtiment. Rend le nombre de matières remplacées. */
    function appliquer(objet, info) {
      info = info || {}; var eglise = info.vitraux != null ? !!info.vitraux : estEglise(info.id, info.nom);
      var g = hash(info.id || info.nom), style = g < .45 ? 0 : 1, n = 0;
      objet.traverse(function (m) {
        if (!m.isMesh || !m.material) return;
        var liste = Array.isArray(m.material) ? m.material : [m.material], change = false;
        var nouv = liste.map(function (mt) {
          var sorte = sorteDe(mt.name, mt.color);
          if (!sorte || mt.userData.kwVitraux) return mt;
          change = true; n++;
          var teinte = sorte === 'bleu' ? 0x2a3a4a : sorte === 'clair' ? 0x9fb9bf : 0x1d262c;
          var eg = eglise || sorte === 'vitrail';
          var r = eg && sorte !== 'clair' ? matiere('vitrail', g, sorte === 'bleu' ? style + 2 : style, 0x3a4650) : matiere('vitre', g, 0, teinte);
          r.userData.kwVitraux = true; if (sorte === 'clair') { r.transparent = true; r.opacity = .7; r.depthWrite = false; }
          return r;
        });
        if (change) m.material = Array.isArray(m.material) ? nouv : nouv[0];
      });
      return n;
    }
    /* heure : de 7 à 18 h ; le soir, les vitraux s'allument de l'intérieur et quelques fenêtres aussi */
    function regler(r) { r = r || {}; if (r.heure != null) reglages.soir.value = Math.max(0, Math.min(1, (r.heure - 16.6) / 1.4)); if (r.lueur != null) reglages.lueur.value = r.lueur; }
    function liberer() { faits.forEach(function (m) { m.dispose(); }); faits.length = 0; cache = {}; }
    return { appliquer: appliquer, regler: regler, liberer: liberer, etat: function () { return { version: VERSION, matieres: faits.length, soir: reglages.soir.value }; } };
  }

  /* ---------------------------------------------------------------- géométrie fondue (v1.1) */
  /* code de l'attribut kwVerre.x : 0 rien, 1 vitre, 2 vitrail en losanges, 3 vitrail en mosaïque, 4 et 5 les mêmes à dominante bleue, 6 verre clair */
  function codeDe(sorte, eglise, graine) {
    if (!sorte) return 0; if (sorte === 'clair') return 6;
    if (eglise || sorte === 'vitrail') return (graine < .45 ? 2 : 3) + (sorte === 'bleu' ? 2 : 0);
    return 1;
  }
  /* geometrie : un morceau non fondu, déjà dans le repère du modèle (positions en mètres) ; mat : sa matière d'origine.
     info : { id, nom } du bâtiment. Ajoute l'attribut kwVerre (code, u, v) ; rend le code. À appeler après avoir retiré les autres attributs. */
  function marquer(geometrie, mat, info, attr) {
    info = info || {}; var THREE_BA = attr;
    var code = codeDe(sorteDe(mat && mat.name, mat && mat.color), estEglise(info.id, info.nom), hash(info.id || info.nom));
    var P = geometrie.attributes.position, N = geometrie.attributes.normal, n = P.count, a = new Float32Array(n * 3);
    if (code) for (var i = 0; i < n; i++) {
      var nx = N ? N.getX(i) : 0, ny = N ? N.getY(i) : 0, nz = N ? N.getZ(i) : 1, x = P.getX(i), y = P.getY(i), z = P.getZ(i), u, v;
      if (Math.abs(ny) > .7) { u = x; v = z; } else { var l = Math.hypot(nz, nx) || 1; u = (-nz * x + nx * z) / l; v = y; }
      a[i * 3] = code; a[i * 3 + 1] = u; a[i * 3 + 2] = v;
    }
    geometrie.setAttribute('kwVerre', new THREE_BA(a, 3));
    return code;
  }
  /* mat : le matériau commun (Lambert ou Standard, couleurs par sommet). o.soir : nom d'un uniforme de nuit déjà présent (ex. 'uNuit'),
     sinon le module donne le sien, réglé par regler({ heure }). Garde l'onBeforeCompile d'avant. */
  function fondre(mat, o) {
    o = o || {}; var avant = mat.onBeforeCompile, cle = mat.customProgramCacheKey, soir = o.soir || 'uKwSoirF';
    var U = { uKwSoirF: { value: 0 }, uKwLueurF: { value: o.lueur == null ? .55 : o.lueur } };
    mat.onBeforeCompile = function (sh, r) {
      if (avant) avant.call(this, sh, r);
      sh.uniforms.uKwLueurF = U.uKwLueurF; if (!o.soir) sh.uniforms.uKwSoirF = U.uKwSoirF;
      sh.vertexShader = 'attribute vec3 kwVerre;\nvarying vec3 vKwV;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKwV = kwVerre;');
      var outils = FRAG_OUTILS.replace('varying vec2 vKwUv;\nvarying float vKwPlat;\nuniform float uKwLueur; uniform float uKwSoir; uniform float uKwGraine; uniform float uKwStyle; uniform vec3 uKwTeinte;\n',
        'varying vec3 vKwV;\nuniform float uKwLueurF;' + (o.soir ? '' : ' uniform float uKwSoirF;') + '\nfloat uKwStyle, uKwGraine;\n');
      var f = outils + sh.fragmentShader;
      f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' +
        'float kwC = floor(vKwV.x + .5); vec4 kwV = vec4(0.); float kwG = 0.; vec3 kwRefl = vec3(0.), kwCiel = vec3(0.);\n' +
        'if (kwC > .5) {\n' +
        '  if (kwC < 1.5 || kwC > 5.5) {\n' +            /* vitre : verre sombre, ciel qui s'y reflète, intérieur deviné */
        '    uKwGraine = 0.; vec2 kwCe = floor(vKwV.yz / vec2(1.2, 1.4)); float kwT = kwH(kwCe); vec2 kwFf = fract(vKwV.yz / vec2(1.2, 1.4));\n' +
        '    vec3 kwTe = kwC > 5.5 ? vec3(.30, .38, .40) : vec3(.035, .045, .055);\n' +
        '    vec3 kwDe = kwT < .22 ? vec3(.30, .27, .22) * (.6 + .4 * smoothstep(0., .5, kwFf.y)) : vec3(.02, .022, .025);\n' +
        '    diffuseColor.rgb = kwTe * (.85 + .3 * kwBruit(vKwV.yz * 1.7)) + kwDe * .35;\n' +
        '    kwCiel = vec3(.42, .55, .70) * (1. - ' + soir + ' * .85);\n' +
        '    kwRefl = vec3(1., .72, .42) * step(.68, kwH(kwCe + 4.2)) * ' + soir + ' * .55 * (.6 + .4 * kwFf.y);\n' +
        '  } else {\n' +                                     /* vitrail */
        '    uKwStyle = kwC - 2.; uKwGraine = .37; kwV = kwVitrail(vKwV.yz); kwG = 1.;\n' +
        '    diffuseColor.rgb = mix(kwV.rgb * .28, vec3(.035, .034, .036), kwV.a);\n' +
        '    kwRefl = kwV.rgb * (1. - kwV.a) * (uKwLueurF + ' + soir + ' * .9) * (.75 + .25 * kwBruit(vKwV.yz * 3. + 5.));\n    kwCiel = vec3(.05, .06, .07);\n' +
        '  }\n' +
        '}\n');
      if (f.indexOf('#include <roughnessmap_fragment>') >= 0)
        f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (kwC > .5) roughnessFactor = kwG > .5 ? mix(.12, .62, kwV.a) : .06;');
      f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (kwC > .5) { float kwFr = pow(1. - clamp(abs(dot(normalize(vViewPosition), normalize(normal))), 0., 1.), 3.); totalEmissiveRadiance += kwRefl + kwCiel * (.10 + .75 * kwFr); }');
      sh.fragmentShader = f;
    };
    mat.customProgramCacheKey = function () { return (cle ? cle.call(this) : '') + '|kwvitraux-fondu'; };
    mat.needsUpdate = true;
    return { regler: function (r) { r = r || {}; if (r.heure != null) U.uKwSoirF.value = Math.max(0, Math.min(1, (r.heure - 16.6) / 1.4)); if (r.lueur != null) U.uKwLueurF.value = r.lueur; },
      etat: function () { return { soir: U.uKwSoirF.value }; } };
  }

  var SAVOIR = {
    sujet: 'vitres et vitraux des bâtiments', version: VERSION, date: '2026-12-26', moduleNom: 'kwelafe-fx-vitraux.js',
    resume: 'Un bâtiment 3D paraît vrai quand ses fenêtres sont du verre : elles renvoient le ciel, on devine un intérieur, et les églises ont des vitraux sertis de plomb qui laissent passer la lumière. KwFX Vitraux remplace au chargement les matières de verre des modèles Blender (VER, VIB, PALB, verre des garde-corps) sans toucher la géométrie.',
    regles: [
      'Le verre des modèles Blender est une matière à part (VER, VIB, PALB) : garder cette convention dans tout nouveau modèle, sinon la vitre ne sera pas reconnue.',
      'Une vitre a besoin d\'un environnement pour renvoyer le ciel (KwFX Plateau ou Chaîne) : sans lui, elle reste sombre et plate.',
      'Les vitraux sont réservés aux églises et chapelles ; un lanterneau couché reste une vitre claire ; les temples ne reçoivent pas de vitraux.',
      'Le motif des vitraux est générique (losanges ou mosaïque) : ne jamais le présenter comme le vrai vitrail d\'une église, le dire à l\'écran.',
      'Le soir, appeler regler({ heure }) : les vitraux s\'éclairent de l\'intérieur et quelques fenêtres s\'allument.',
      'Jeu qui fond ses bâtiments (couleur par sommet) : marquer(morceau, matière, { id, nom }, THREE.BufferAttribute) sur CHAQUE morceau avant la fusion, puis fondre(matériau commun). VER et VIT ne comptent que s\'ils sont sombres et pas verts.'
    ]
  };
  var API = { version: VERSION, creer: creer, marquer: marquer, fondre: fondre, sorteDe: sorteDe, codeDe: codeDe, estEglise: estEglise, VERRES: VERRES, savoir: SAVOIR, regles: function () { return SAVOIR.regles.slice(); } };
  global.KwFX_VITRAUX = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
