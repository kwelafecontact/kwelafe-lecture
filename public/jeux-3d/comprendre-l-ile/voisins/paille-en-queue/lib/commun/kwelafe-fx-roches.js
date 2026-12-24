/* KwFX Roches 1.0 (23 décembre 2026) : les roches et les sables de La Réunion.
 *
 * Calcul pur (testé sous Node) :
 *   const S = KwFX_ROCHES.sable('vert', { graine: 3, nombre: 2600 });   // S.grains, S.part() -> { olivine: 0.53, ... }
 *   S.vague(0.5);            // une vague : elle emporte les grains légers, laisse les lourds, et la coulée en apporte de nouveaux
 *   KwFX_ROCHES.chute(1.2, 3.3);     // vitesse de chute d'un grain dans la mer, en m/s (Ferguson et Church 2004)
 * Rendu three.js (WebGLRenderer), modèles faits dans Blender (jeux/kwfx-pierre-labo/modeles/roches.glb) :
 *   const V = KwFX_ROCHES.creer({ THREE, scene, modele });
 *   V.roche('oceanite'); V.ouvrir(0..1); V.sable(S); V.actualiser(); V.maj(dt);
 * Une unité vaut 1 cm pour les roches, 1 mm pour les sables. ?roches=0 coupe le rendu, jamais le calcul.
 * Les parts de chaque grain dans un sable sont des REPÈRES sauf quand la fiche dit « source ». Non testé sur iPhone ni iPad. */
(function (global) {
  'use strict';
  var VERSION = '1.0';
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function alea(g) { var s = (g >>> 0) || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function param(n) { try { return new URLSearchParams(global.location.search).get(n); } catch (e) { return null; } }

  /* densite : g/cm³ ; preuve : source (La Réunion ou minéralogie courante) ou repère */
  var GRAINS = {
    olivine:   { nom: 'Olivine', densite: 3.3, preuve: 'source', forme: 'g-olivine', couleur: [0.085, 0.115, 0.012], rug: 0.1, texte: 'Un cristal vert né sous le volcan, bien avant l\'éruption.' },
    basalte:   { nom: 'Basalte', densite: 2.9, preuve: 'repère', forme: 'g-basalte', couleur: [0.035, 0.034, 0.036], rug: 0.72, texte: 'Un petit bout de lave, arraché par les rivières ou par la mer.' },
    verre:     { nom: 'Verre de lave', densite: 2.7, preuve: 'repère', forme: 'g-verre', couleur: [0.012, 0.011, 0.012], rug: 0.12, texte: 'La lave a touché l\'eau : figée d\'un coup, elle est devenue du verre noir.' },
    magnetite: { nom: 'Magnétite', densite: 5.2, preuve: 'source', forme: 'g-magnetite', couleur: [0.03, 0.031, 0.036], rug: 0.34, metal: 0.4, texte: 'Un oxyde de fer très lourd. Un aimant l\'attire.' },
    pyroxene:  { nom: 'Pyroxène', densite: 3.3, preuve: 'source', forme: 'g-magnetite', couleur: [0.014, 0.02, 0.015], rug: 0.22, texte: 'Un cristal presque noir, un peu vert.' },
    corail:    { nom: 'Corail', densite: 2.5, preuve: 'repère', forme: 'g-corail', couleur: [0.56, 0.45, 0.32], rug: 0.86, texte: 'Une miette de branche, percée de petits trous : la maison des polypes.' },
    coquille:  { nom: 'Coquillage', densite: 2.7, preuve: 'repère', forme: 'g-coquille', couleur: [0.6, 0.44, 0.34], rug: 0.36, texte: 'Un éclat de coquille, lisse et courbe.' },
    piquant:   { nom: 'Piquant d\'oursin', densite: 2.4, preuve: 'repère', forme: 'g-piquant', couleur: [0.36, 0.24, 0.3], rug: 0.6, texte: 'Un petit bâton rayé, tombé d\'un oursin.' },
    foram:     { nom: 'Foraminifère', densite: 2.2, preuve: 'repère', forme: 'g-foram', couleur: [0.62, 0.53, 0.38], rug: 0.55, texte: 'La coquille d\'un être d\'une seule cellule, qui vivait dans l\'eau.' }
  };
  /* d : taille médiane en mm, e : étalement ; source : ce que la mer reçoit ; parts en repère sauf mention */
  var SABLES = {
    noir:  { nom: 'Le sable noir', lieu: 'L\'Étang-Salé', d: 1, e: 0.3, parts: { basalte: 0.62, olivine: 0.2, magnetite: 0.09, pyroxene: 0.05, verre: 0.02, corail: 0.02 },
      texte: 'Il vient des volcans : les rivières l\'ont porté jusqu\'à la mer. Grains d\'un millimètre, riches en minéraux lourds. Le vent, lui, n\'a pris que les grains fins : il en a fait les dunes derrière la plage.',
      sources: ['L. Michon, « Plage et dunes noires de l\'Étang-Salé », Université de La Réunion, 2017 (hal-01588895)'] },
    vert:  { nom: 'Le sable vert', lieu: 'Le Tremblet, Saint-Philippe', d: 1.25, e: 0.3, parts: { olivine: 0.53, verre: 0.37, basalte: 0.1 },
      texte: 'Il est né en avril 2007. La lave de l\'éruption, très riche en olivine, a éclaté en touchant la mer. Puis les vagues ont trié : elles ont gardé les cristaux verts, plus lourds.',
      sources: ['L. Michon, « Sable vert de la plage du Tremblet », Université de La Réunion, 2017 (hal-01583212) : 53 % d\'olivine dans un échantillon de la lave, densité 3,3'] },
    blanc: { nom: 'Le sable blanc', lieu: 'L\'Hermitage', d: 1.15, e: 0.42, parts: { corail: 0.56, coquille: 0.17, foram: 0.13, piquant: 0.06, basalte: 0.08 },
      texte: 'Il ne vient pas du volcan mais du récif. Ce sont des miettes de corail, de coquillages, de piquants d\'oursins et de foraminifères. Sans récif vivant, plus de sable blanc.',
      sources: ['Académie de La Réunion, fiche sur le sable blanc de Grande Anse : foraminifères, débris de coraux, piquants d\'oursins, particules de basalte', 'BRGM et DEAL : les plages de sable corallien font 7 % du littoral'] },
    mele:  { nom: 'Le sable mêlé', lieu: 'Là où une ravine rejoint le lagon', d: 1.1, e: 0.4, parts: { basalte: 0.36, olivine: 0.09, corail: 0.33, coquille: 0.1, foram: 0.07, piquant: 0.03, magnetite: 0.02 },
      texte: 'Moitié volcan, moitié récif : la ravine apporte le noir, le lagon apporte le blanc.', sources: ['Académie de La Réunion, sortie « Voir et comprendre l\'histoire de la Fournaise » : sable corallien et basaltique à l\'Hermitage'] }
  };
  /* ce que la cassure montre : type du dessin dans la masse (voir le shader) */
  var ROCHES = {
    oceanite: { nom: 'Océanite', court: 'Basalte à olivine', type: 0, forme: 'bloc', lieu: 'Piton de la Fournaise', pate: [0.055, 0.053, 0.055], peau: [0.12, 0.085, 0.062], texte: 'Une lave bourrée de cristaux verts d\'olivine. Celle d\'avril 2007 en contenait jusqu\'à 60 %. C\'est elle qui donne le sable vert.', sources: ['L. Michon 2017 (hal-01583212)', 'Upton et Wadsworth 1966, Bulletin volcanologique'] },
    bleue:    { nom: 'Roche bleue', court: 'Basalte serré', type: 1, forme: 'bloc', lieu: 'Rivières et coulées', pate: [0.1, 0.112, 0.128], peau: [0.16, 0.13, 0.1], texte: 'Un basalte fin et serré, sans gros cristaux ni bulles. C\'est la roche des pilons.', sources: ['Voir l\'atelier « Tailler un pilon »'] },
    pintade:  { nom: 'Roche pintade', court: 'Hawaiite à plagioclase', type: 2, forme: 'bloc', lieu: 'Piton des Neiges', pate: [0.095, 0.094, 0.1], peau: [0.17, 0.14, 0.11], texte: 'Des baguettes blanches de feldspath dans une pâte grise : on dirait le plumage d\'une pintade. Elle vient des laves plus récentes du Piton des Neiges.', sources: ['Lithothèque de l\'ENS de Lyon, échantillon REU5'] },
    zeolite:  { nom: 'Basalte à zéolites', court: 'Des bulles remplies', type: 3, forme: 'bloc', lieu: 'Cœur des cirques', pate: [0.1, 0.105, 0.088], peau: [0.17, 0.14, 0.1], texte: 'Une vieille lave à bulles. L\'eau chaude y a circulé et a rempli les bulles de minéraux blancs, les zéolites.', sources: ['Académie de La Réunion, sortie de terrain avec la mallette du BRGM : basaltes, roches pintades, gabbros et zéolites'] },
    gabbro:   { nom: 'Gabbro', court: 'Du magma resté au fond', type: 4, forme: 'bloc', lieu: 'Cirque de Salazie', pate: [0.2, 0.2, 0.19], peau: [0.19, 0.16, 0.12], texte: 'Le même magma que le basalte, mais il n\'est jamais sorti. Il a refroidi si lentement que toute la roche est en gros cristaux. L\'érosion l\'a mis au jour.', sources: ['L. Michon, « Cirque de Salazie », Université de La Réunion, 2017 (hal-01583150) : ancienne chambre magmatique de plus de 2 millions d\'années'] },
    scorie:   { nom: 'Scorie', court: 'De la lave pleine de gaz', type: 5, forme: 'scorie', lieu: 'Cônes et Plaine des Sables', pate: [0.1, 0.044, 0.032], peau: [0.13, 0.05, 0.034], texte: 'Un paquet de lave lancé en l\'air, tout gonflé de gaz. Le fer a rouillé pendant qu\'il était encore chaud : d\'où le rouge. Elle est très légère dans la main.', sources: ['Ph. Mairine, académie de La Réunion : les projections ne font que 1 à 2 % du volume émis par la Fournaise'] }
  };

  /* chute d'un grain dans l'eau de mer (Ferguson et Church 2004, grains naturels) ; d en mm, m/s */
  function chute(d, densite) { var D = d / 1000, R = densite / 1.025 - 1, g = 9.79, nu = 0.93e-6; if (R <= 0) return 0; return R * g * D * D / (18 * nu + Math.sqrt(0.75 * 1 * R * g * D * D * D)); }

  function sable(id, o) {
    o = o || {}; var F = SABLES[id]; if (!F) throw new Error('KwFX_ROCHES.sable : sable inconnu ' + id);
    var rnd = alea(o.graine == null ? 7 : o.graine), n = o.nombre || 2600, cles = Object.keys(F.parts), G = [], vagues = 0, change = [];
    function gauss() { return Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(6.28318 * rnd()); }
    function neuf() { var r = rnd(), k = 0; while (k < cles.length - 1 && (r -= F.parts[cles[k]]) > 0) k++; var d = borne(F.d * Math.exp(F.e * gauss()), 0.3, 2.3), g = GRAINS[cles[k]]; return { type: cles[k], d: d, w: chute(d, g.densite), teinte: 0.75 + 0.5 * rnd(), ne: vagues }; }
    for (var i = 0; i < n; i++) G.push(neuf());
    var S = {
      id: id, fiche: F, grains: G,
      part: function () { var p = {}, v = 0; G.forEach(function (g) { var k = g.d * g.d * g.d; p[g.type] = (p[g.type] || 0) + k; v += k; }); for (var c in p) p[c] /= v; return p; },
      compte: function () { var p = {}; G.forEach(function (g) { p[g.type] = (p[g.type] || 0) + 1; }); return p; },
      /* force 0 à 1. Le grain qui retombe lentement part avec le retour de la vague ; un grain neuf prend sa place */
      vague: function (force) { var u = 0.045 + 0.15 * borne(force == null ? 0.5 : force, 0, 1); vagues++; change = []; for (var j = 0; j < n; j++) { var p = 0.5 / (1 + Math.pow(G[j].w / u, 7)); if (rnd() < p) { G[j] = neuf(); change.push(j); } } return S; },
      vagues: function () { return vagues; }, changes: function () { return change; }
    };
    return S;
  }

  /* ---- rendu ---- */
  var GLSL = [
    'float kH(vec3 p){ p = fract(p*vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y)*p.z); }',
    'vec3 kH3(vec3 p){ return vec3(kH(p), kH(p + 17.3), kH(p + 41.7)); }',
    'float kN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(mix(kH(i), kH(i + vec3(1,0,0)), f.x), mix(kH(i + vec3(0,1,0)), kH(i + vec3(1,1,0)), f.x), f.y), mix(mix(kH(i + vec3(0,0,1)), kH(i + vec3(1,0,1)), f.x), mix(kH(i + vec3(0,1,1)), kH(i + vec3(1,1,1)), f.x), f.y), f.z); }',
    'float kF(vec3 p){ return kN(p)*.55 + kN(p*2.1 + 3.)*.29 + kN(p*4.3 + 7.)*.16; }',
    '/* cellules : x distance au centre, y au bord, z numéro */',
    'vec3 kV(vec3 p){ vec3 ip = floor(p), fp = fract(p); float a = 9., b = 9., id = 0.; for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec3 g = vec3(float(i), float(j), float(k)), r = g + kH3(ip + g)*.9 + .05 - fp; float d = dot(r, r); if (d < a) { b = a; a = d; id = kH(ip + g + 5.1); } else if (d < b) b = d; } return vec3(sqrt(a), sqrt(b) - sqrt(a), id); }',
    '/* baguettes de feldspath, chacune tournée au hasard */',
    'float kB(vec3 p, float L, float e, out float id){ vec3 ip = floor(p), fp = fract(p); float m = 9.; id = 0.; for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec3 g = vec3(float(i), float(j), float(k)), h = kH3(ip + g + 3.7), r = fp - g - .2 - .6*h; vec3 u = normalize(kH3(ip + g + 9.1) - .5), w = normalize(cross(u, vec3(.3, .9, .2))), q = abs(vec3(dot(r, u), dot(r, w), dot(r, cross(u, w)))); float s = .45 + .75*h.x, d = max(q.x/(L*s), max(q.y/(e*s*2.6), q.z/(e*s*.7))); if (d < m) { m = d; id = h.y; } } return m; }'
  ].join('\n');
  function creer(o) {
    o = o || {}; var T = o.THREE; if (param('roches') === '0' || !T || !o.scene || !o.modele) return null;
    var src = o.modele.scene || o.modele, grp = new T.Group(), gR = new T.Group(), gS = new T.Group(), libere = [], qual = o.qualite == null ? 2 : o.qualite, U = { uType: { value: 0 }, uPate: { value: new T.Color() }, uPeau: { value: new T.Color() }, uMouille: { value: 0 } }, courant = null, ouvert = 0, cible = 0, S = null, lots = {}, temps = 0, places = [], anim = [], mode = null;
    grp.add(gR, gS); o.scene.add(grp);
    /* un modèle allégé range ses points en petits entiers et l'échelle dans le nœud : on la remet dans la forme */
    src.updateMatrixWorld(true); src.traverse(function (m) { if (!m.isMesh || m.userData.kwPose) return; m.userData.kwPose = 1; var g = m.geometry.clone(), k; for (k in g.attributes) { var A = g.attributes[k], n = A.itemSize, F = new Float32Array(A.count * n); for (var i = 0; i < A.count; i++) for (var j = 0; j < n; j++) F[i * n + j] = A.getComponent(i, j); g.setAttribute(k, new T.BufferAttribute(F, n)); } g.applyMatrix4(m.matrixWorld); m.geometry = g; m.position.set(0, 0, 0); m.quaternion.identity(); m.scale.set(1, 1, 1); });
    var mat = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.8, vertexColors: true }); libere.push(mat);
    mat.onBeforeCompile = function (sh) {
      Object.assign(sh.uniforms, U); sh.vertexShader = 'varying vec3 vP0;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP0 = position;');
      sh.fragmentShader = 'uniform float uType, uMouille; uniform vec3 uPate, uPeau; varying vec3 vP0; float kRug = .8, kHau = 0., kMet = 0.;\n' + GLSL + '\n' + sh.fragmentShader
        .replace('#include <color_fragment>', [
          'float dedans = smoothstep(.35, .65, vColor.r); vec3 p = vP0, c = uPate; float g1 = kF(p*5.), g2 = kN(p*38.), fin = 1. - smoothstep(.03, .14, length(fwidth(p)));',
          'c *= .8 + .4*g1 + (.35*(g2 - .5) + .3*(kN(p*90.) - .5))*fin; kHau = g2*.012*fin + g1*.03; kRug = .78;',
          'if (uType < .5) { vec3 v = kV(p*2.6 + .4*kF(p*3.)), v2 = kV(p*6.1 + 5.); float a = step(.34, v.z)*smoothstep(.0, .13, v.y - .05*kN(p*14.))*smoothstep(.6, .52, v.x + .08*kN(p*9.)), b = step(.55, v2.z)*smoothstep(.02, .16, v2.y)*(1. - a); float k = max(a, b); vec3 ol = mix(vec3(.028, .038, .006), vec3(.085, .09, .018), fract((v.z + v2.z)*7.3)) * (.45 + 1.1*kF(p*9. + v.z*30.)); c = mix(c, ol, k); kRug = mix(kRug, .16, k); kHau += k*(.004 + .03*kN(p*6. + v.z*50.)); }',
          'else if (uType < 1.5) { float m = step(.985, kN(p*22.)); c = mix(c, c*2.1, m*fin); kRug = .7; }',
          'else if (uType < 2.5) { float id, id2; float a = kB(p*1.7, .66, .075, id), b = min(kB(p*3.3 + 4., .55, .075, id2), kB(p*2.4 + 11., .6, .07, id2)); float k = max(1. - smoothstep(.9, 1.03, a), .85*(1. - smoothstep(.88, 1.06, b))); c = mix(c, vec3(.4, .39, .35)*(.6 + .5*id)*(.75 + .5*kN(p*16.)), k); kRug = mix(kRug, .34, k); kHau += k*.008; }',
          'else if (uType < 3.5) { vec3 v = kV(p*1.9), v2 = kV(p*5.2 + 2.); float R = .16 + .24*v.z, R2 = .12 + .22*v2.z; float a = 1. - smoothstep(R - .03, R, v.x), b = (1. - smoothstep(R2 - .04, R2, v2.x))*(1. - a); float ray = .75 + .35*sin(atan(p.z*7. + v.z*9., p.x*7.)*22.)*kN(p*20.); vec3 z = mix(vec3(.46, .44, .39), vec3(.42, .33, .26), step(.7, v.z))*(.62 + .5*ray); float cr = a*smoothstep(R*.35, R*.6, v.x); c = mix(c, z, max(a*.98, b)); c = mix(c, vec3(.5, .5, .47), a*(1. - cr)*.4); kRug = mix(kRug, .38, max(a, b)); kHau += -a*.05*(1. - v.x/R) + b*.01; }',
          'else if (uType < 4.5) { vec3 v = kV(p*2.9 + .5*kN(p*4.)); float t = v.z; vec3 f = vec3(.25, .245, .22), n = vec3(.022, .024, .024), y = vec3(.12, .12, .045); vec3 q = t < .52 ? f*(.75 + .45*fract(t*31.)) : t < .87 ? n*(1. + 2.*fract(t*17.)) : y; float cl = step(.5, fract(dot(p, normalize(kH3(vec3(t*91.)) - .5))*11.)); q *= (.96 + .08*cl)*(.7 + .6*kF(p*5. + t*40.)); c = mix(q*.7, q, smoothstep(.0, .05, v.y)); kRug = t < .52 ? .4 : .3; kHau = .05*fract(t*13.) + .003*cl; }',
          'else { vec3 v = kV(p*2.3), v2 = kV(p*5.5 + 8.); float a = 1. - smoothstep(.36, .46, v.x), b = 1. - smoothstep(.34, .46, v2.x); c = mix(c*(.7 + .8*g1), vec3(.03, .018, .016), clamp(a*.75 + b*.5, 0., .88)); c = mix(c, vec3(.05, .045, .05), smoothstep(.5, .7, kF(p*1.1 + 3.))*.7); kRug = .9; kHau -= a*.14*(1. - v.x/.46) + b*.05; }',
          'vec3 e = uPeau*(.65 + .7*kF(p*3.3)); e = mix(e, vec3(.3, .3, .24), smoothstep(.66, .74, kF(p*2.1 + 9.))*.45); float usure = smoothstep(.45, .8, kF(p*1.7 + 2.)); vec3 ext = mix(e, c, .18 + .35*usure);',
          'c = mix(ext, c, dedans); kRug = mix(.9, kRug, max(dedans, .3*usure)); kHau = mix(kF(p*4.)*.03 + kN(p*26.)*.008*fin, kHau, dedans); c *= 1. - .45*uMouille; kRug = mix(kRug, kRug*.35, uMouille); diffuseColor.rgb = c;'].join('\n'))
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kRug, .08, 1.);')
        .replace('#include <normal_fragment_maps>', '{ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float de = dot(dx, r1); normal = normalize(abs(de)*normal - sign(de)*(dFdx(kHau)*r1 + dFdy(kHau)*r2)*1.1); }');
    };
    var blocs = {}; ['bloc', 'scorie'].forEach(function (f) { var a = src.getObjectByName(f + '-a'), b = src.getObjectByName(f + '-b'); if (!a || !b) return; blocs[f] = [a, b].map(function (m) { var x = new T.Mesh(m.geometry, mat); x.castShadow = x.receiveShadow = true; x.visible = false; gR.add(x); return x; }); });
    function placer() { var B = blocs[courant && ROCHES[courant].forme]; if (!B) return; var k = ouvert * ouvert * (3 - 2 * ouvert); B[0].position.set(-3.25 * k, B[0].userData.y || 0, 0.3 * k); B[1].position.set(3.25 * k, 0, 0.3 * k); B[0].rotation.set(-1.12 * k, 0.24 * k, 0); B[1].rotation.order = 'YXZ'; B[1].rotation.set(1.12 * k, Math.PI * k - 0.24 * k, 0); gR.position.y = 2.75 * (1 - k) + 1.75 * k; }
    /* les grains : un lot d'instances par sorte, posés en spirale (angle d'or) sur un petit tas */
    var matG = {};
    Object.keys(GRAINS).forEach(function (k) { var g = GRAINS[k], m = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: g.rug, metalness: g.metal || 0, clearcoat: k === 'olivine' || k === 'verre' ? 0.5 : 0, clearcoatRoughness: 0.12 });
      /* le grain de chaque grain : givre et fêlures de l'olivine, trous du corail, stries du coquillage ; dans l'olivine, la lumière traverse et les bords s'éclairent */
      var dessin = { olivine: 'float a = kF(vP0*2.2 + kDec), b = kV(vP0*1.7 + kDec).y; diffuseColor.rgb *= .45 + 1.1*a; diffuseColor.rgb = mix(diffuseColor.rgb*vec3(1.35, 1.3, 1.25), diffuseColor.rgb, smoothstep(0., .12, b + .1*kN(vP0*7.))); kR = .1 + .4*smoothstep(.45, .7, kF(vP0*3.7)); kH0 = .05*a;',
        corail: 'vec3 v = kV(vP0*4.2 + kDec); float t = smoothstep(.34, .2, v.x); diffuseColor.rgb *= (.72 + .5*kF(vP0*3.))*(1. - .62*t); kH0 = -.09*t; kR = .9;',
        coquille: 'float s = sin(length(vP0.xz + vec2(0., .75))*34.)*.5 + .5; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .66, .58), .5*kF(vP0*1.8 + kDec))*(.82 + .22*s); kH0 = .012*s; kR = .34;',
        foram: 'float a = atan(vP0.z, vP0.x), l = abs(sin(a*5.5 + length(vP0.xz)*4.)); diffuseColor.rgb *= .62 + .5*smoothstep(0., .25, l); kH0 = .05*l; kR = .55;' }[k] || 'float a = kF(vP0*3.3 + kDec), t = smoothstep(.62, .74, kF(vP0*5.1 + kDec)); diffuseColor.rgb *= (.55 + .95*a)*(1. - .5*t); kH0 = .07*a - .08*t; kR = ' + g.rug.toFixed(2) + ' + .15*(a - .5);';
      m.onBeforeCompile = function (sh) { sh.vertexShader = 'varying vec3 vP0; varying float kDec;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP0 = position; kDec = 0.;\n#ifdef USE_INSTANCING\n kDec = instanceMatrix[3].x*1.7 + instanceMatrix[3].z*.9;\n#endif');
        sh.fragmentShader = 'varying vec3 vP0; varying float kDec; float kR = .5, kH0 = 0.;\n' + GLSL + '\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { ' + dessin + ' }').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(kR*roughness/' + g.rug.toFixed(3) + ', .05, 1.);')
          .replace('#include <normal_fragment_maps>', '{ vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float de = dot(dx, r1); normal = normalize(abs(de)*normal - sign(de)*(dFdx(kH0)*r1 + dFdy(kH0)*r2)*.9); }')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + (k === 'olivine' ? '\n { float t = 1. - abs(dot(normalize(vNormal), normalize(vViewPosition))); totalEmissiveRadiance += diffuseColor.rgb*vec3(1.5, 1.35, .6)*(.1 + .7*t*t); }' : '')); };
      matG[k] = m; libere.push(m); });
    function lieu(i, n) { if (places[i]) return places[i]; var r = Math.sqrt((i + 0.5) / n) * 26, a = i * 2.399963, h = alea(i * 13 + 5), j = 0.45; return (places[i] = { x: r * Math.cos(a) + (h() - 0.5) * j, z: r * Math.sin(a) + (h() - 0.5) * j, y: 5.2 * Math.exp(-r * r / 210) + (h() - 0.5) * 0.7, q: new T.Quaternion().setFromEuler(new T.Euler(h() * 6.28, h() * 6.28, h() * 6.28)) }); }
    var M = new T.Matrix4(), P = new T.Vector3(), E = new T.Vector3(), Co = new T.Color();
    function remplir() {
      var n = S.grains.length, c = S.compte(), rang = {}, k;
      for (k in GRAINS) { var nb = c[k] || 0, L = lots[k]; if (L && L.instanceMatrix.count < nb) { gS.remove(L); L.dispose(); L = lots[k] = null; } if (!L && nb) { var f = src.getObjectByName(GRAINS[k].forme); if (!f) continue; L = lots[k] = new T.InstancedMesh(f.geometry, matG[k], Math.min(n, Math.ceil(nb * 1.5) + 60)); L.castShadow = L.receiveShadow = true; L.frustumCulled = false; L.setColorAt(0, Co); gS.add(L); } if (L) L.count = nb; rang[k] = 0; }
      for (var i = 0; i < n; i++) { var g = S.grains[i], G = GRAINS[g.type], LL = lots[g.type]; if (!LL) continue; var p = lieu(i, n), w = anim[i], e = g.d * 0.62 * (w != null ? w : 1); M.compose(P.set(p.x + (w != null ? (1 - w) * 3 : 0), p.y + (w != null ? (1 - w) * 2.2 : 0), p.z), p.q, E.set(e, e, e)); LL.setMatrixAt(rang[g.type], M); LL.setColorAt(rang[g.type]++, Co.setRGB(G.couleur[0] * g.teinte, G.couleur[1] * g.teinte, G.couleur[2] * g.teinte)); }
      for (k in lots) if (lots[k]) { lots[k].instanceMatrix.needsUpdate = true; lots[k].instanceColor.needsUpdate = true; }
    }
    var V = {
      actif: true, version: VERSION, groupe: grp, 
      roche: function (id) { var R = ROCHES[id]; if (!R) return V; mode = 'roche'; courant = id; gR.visible = true; gS.visible = false; for (var f in blocs) blocs[f].forEach(function (m) { m.visible = f === R.forme; }); U.uType.value = R.type; U.uPate.value.setRGB(R.pate[0], R.pate[1], R.pate[2]); U.uPeau.value.setRGB(R.peau[0], R.peau[1], R.peau[2]); placer(); return V; },
      ouvrir: function (k, net) { cible = borne(+k || 0, 0, 1); if (net) { ouvert = cible; placer(); } return V; },
      sable: function (s) { mode = 'sable'; S = s; gR.visible = false; gS.visible = true; places = []; anim = []; remplir(); return V; },
      actualiser: function () { if (S) { S.changes().forEach(function (i) { anim[i] = 0; }); remplir(); } return V; },
      regler: function (r) { if (r && r.mouille != null) { U.uMouille.value = borne(+r.mouille, 0, 1); for (var k in matG) { var g = GRAINS[k]; matG[k].roughness = g.rug * (1 - 0.6 * r.mouille); matG[k].clearcoat = Math.max(k === 'olivine' || k === 'verre' ? 0.5 : 0, r.mouille); } } return V; },
      /* le grain touché : { type, d } */
      toucher: function (ray) { var m = null; if (mode !== 'sable') return null; for (var k in lots) if (lots[k] && lots[k].count) { lots[k].computeBoundingSphere(); ray.intersectObject(lots[k]).forEach(function (h) { if (!m || h.distance < m.distance) m = { distance: h.distance, type: k }; }); } return m; },
      maj: function (dt) { dt = Math.min(0.1, dt || 0); temps += dt; if (mode === 'roche' && Math.abs(cible - ouvert) > 1e-4) { ouvert += borne(cible - ouvert, -dt * 1.1, dt * 1.1); placer(); } if (mode === 'sable') { var vif = false; for (var i in anim) { vif = true; anim[i] += dt * 2.2; if (anim[i] >= 1) delete anim[i]; } if (vif) remplir(); } return V; },
      etat: function () { return { actif: true, mode: mode, roche: courant, ouvert: ouvert, grains: S ? S.grains.length : 0 }; },
      liberer: function () { o.scene.remove(grp); for (var k in lots) if (lots[k]) lots[k].dispose(); libere.forEach(function (m) { m.dispose(); }); V.actif = false; }
    };
    return V;
  }

  var SAVOIR = {
    sujet: 'roches et sables de La Réunion : ce qu\'il y a dedans et comment la mer trie', version: VERSION, date: '2026-12-23', moduleNom: 'kwelafe-fx-roches.js',
    resume: 'Six roches de l\'île qu\'on ouvre pour voir la cassure (océanite, roche bleue, pintade, basalte à zéolites, gabbro, scorie) et quatre sables vus grain par grain (noir, vert, blanc, mêlé). Le tri par les vagues est calculé : le grain lourd reste, le léger part.',
    quand: ['jeu ou atelier sur le volcan, la plage, les rivières ou le récif', 'expliquer pourquoi une plage est noire, verte ou blanche'],
    regles: ['Le sable noir vient des volcans, le sable blanc vient du récif : ne jamais dire que le blanc est du basalte décoloré.', 'Le sable vert du Tremblet est né de l\'éruption d\'avril 2007 : un sable a une date de naissance.', 'Les parts de grains sont des repères sauf la part d\'olivine de la lave de 2007 (53 % dans un échantillon) : le dire à l\'écran.', 'On ne rapporte ni sable ni roche ni corail chez soi : on regarde et on repose.', 'Le dessin des cristaux se calcule dans la masse, au point de la pierre fermée : il ne glisse pas quand on ouvre.', 'Une unité vaut 1 cm pour les roches et 1 mm pour les sables : ne pas mélanger les deux dans une scène.'],
    sources: ['L. Michon, Université de La Réunion, fiches HAL 01583212, 01588895 et 01583150', 'Académie de La Réunion, fiches de terrain', 'Lithothèque de l\'ENS de Lyon, REU5', 'Ferguson et Church 2004 (vitesse de chute des grains)'],
    limites: ['Parts des grains et teintes en repères, à faire relire par un géologue de l\'île.', 'Ressemblance jugée à l\'œil.', 'Mesuré dans Chromium (rendu logiciel) seulement.', 'Non testé sur iPhone ni iPad.', 'Aucun jeu branché.']
  };
  var API = { version: VERSION, grains: GRAINS, sables: SABLES, roches: ROCHES, chute: chute, sable: sable, creer: creer, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  global.KwFX_ROCHES = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
