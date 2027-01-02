/* KwFX Bestiaire, finesse (KwFX_FINESSE) : le détail de la peau et la physique du corps, pour tous les animaux de KwFX_BESTIAIRE et, depuis la 1.1, de KwFX_BASSE_COUR.
 * Rien n'est remodelé : le module habille l'animal déjà fait dans Blender.
 *   matière  : pelage ou duvet en volume (couches), relief tiré de la couleur, grain fin, brillance selon l'écaille, la plume ou la peau, corps mouillé, œil humide ;
 *   physique : respiration (fréquence d'après la masse), inertie et vent sur la queue, les plumes, la huppe et les oreilles, ébrouement qui chasse l'eau.
 * À charger après kwelafe-fx-bestiaire.js. ?finesse=0 coupe, 1 allégé (tablette), 2 complet. three.js WebGLRenderer. */
(function (R) {
  'use strict';
  var VERSION = '1.1', T = null, PI = Math.PI, borne = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  var q0 = (function () { try { var q = new URLSearchParams(R.location.search); if (q.has('finesse')) return borne(+q.get('finesse') || 0, 0, 2); return R.matchMedia && R.matchMedia('(pointer:coarse)').matches ? 1 : 2; } catch (e) { return 2; } })();
  /* poil : longueur en part de l'encombrement ; maille : écart entre deux poils, en part de la longueur ; hz : respirations par minute, m : masse en kg (sinon repère) */
  var OISEAU = { peau: 'plume', poil: .016, duvet: true, souffle: 'oiseau' }, GECKO = { peau: 'ecaille', parMin: 14 }, REQUIN = { peau: 'grain' }, LISSE = { peau: 'lisse' }, ARA = { peau: 'poilfin', poil: .013 }, TORTUE = { peau: 'corne' };
  var PEAUX = {
    papangue: { peau: 'plume', poil: .0052, duvet: true, souffle: 'oiseau', m: .6 }, endormi: { peau: 'ecaille', parMin: 6 }, agame: { peau: 'ecaille', parMin: 14 }, 'lezard-bourbon': GECKO, 'lezard-manapany': GECKO,
    chat: { peau: 'poil', poil: .024, souffle: 'mammifere', m: 4.7 }, rat: { peau: 'poil', poil: .034, souffle: 'mammifere', m: .2 }, souris: { peau: 'poil', poil: .046, souffle: 'mammifere', m: .02 }, tangue: { peau: 'poil', poil: .026, souffle: 'mammifere', m: 2 },
    'roussette-noire': { peau: 'poil', poil: .030, souffle: 'mammifere', m: .46 }, taphien: { peau: 'poil', poil: .030, souffle: 'mammifere', m: .028 }, 'petit-molosse': { peau: 'poil', poil: .030, souffle: 'mammifere', m: .0065 },
    'tortue-verte': TORTUE, 'tortue-imbriquee': TORTUE, 'baleine-a-bosse': LISSE, 'dauphin-long-bec': LISSE, 'grand-dauphin': LISSE, grenouille: { peau: 'humide' }, bichique: { peau: 'humide' }, 'anguille-marbree': { peau: 'humide' }, chevrette: { peau: 'corne' }
  };
  var MASSE = { tectec: .0128, vierge: .011, 'tuit-tuit': .0325, merle: .054, cardinal: .0175, moineau: .0275, ramier: .17, 'merle-maurice': .0325, 'oiseau-blanc': .0075, 'oiseau-vert': .0095, hirondelle: .022, salangane: .0086, 'paille-en-queue': .315, 'petrel-barau': .418, timize: .2845, butor: .225, 'poule-d-eau': .34 };
  /* la longueur d'envergure n'est pas celle du corps : les longs voiliers ont un duvet plus court en part d'encombrement */
  var DUVET = { 'paille-en-queue': .013, hirondelle: .018, salangane: .018 };
  /* la Basse-cour (KwFX_BASSE_COUR) : poil en mètres, masse en kg, tous repères ; nus : os sans poil ni duvet (peau de la tête du dindon, sabots) ; cornes : un morceau rigide de la tête n'a pas de poil */
  var VOLAILLE = function (long, m, nus) { return { peau: 'plume', duvet: true, souffle: 'oiseau', long: long, m: m, nus: nus }; }, BETAIL = function (long, m, plus) { return Object.assign({ peau: 'poil', souffle: 'mammifere', long: long, m: m, nus: /doigts/, cornes: true }, plus); };
  var KOUR = [
    [/^coq/, VOLAILLE(.012, 3)], [/^poule/, VOLAILLE(.012, 2.2)], [/^poussin/, VOLAILLE(.009, .05)], [/^kanar-male/, VOLAILLE(.010, 4.5)], [/^kanar/, VOLAILLE(.009, 2.5)], [/^caneton/, VOLAILLE(.010, .08)], [/^zwa/, VOLAILLE(.013, 5)],
    [/^dinde-male/, VOLAILLE(.012, 10, /^tete|^cou[34]/)], [/^dinde/, VOLAILLE(.011, 5.5, /^tete|^cou4/)], [/^pintade/, VOLAILLE(.008, 1.5, /^tete|^cou4/)], [/^pigeon/, VOLAILLE(.0065, .33)],
    [/^lapin-lapereau/, BETAIL(.012, .4, { nus: null, cornes: false })], [/^lapin/, BETAIL(.021, 3, { nus: null, cornes: false })], [/^cabri-ti/, BETAIL(.010, 4, { ras: .8 })], [/^cabri/, BETAIL(.014, 40, { ras: .8 })],
    [/^cochon-noir/, BETAIL(.012, 90, { ras: .5 })], [/^cochon/, { peau: 'lisse', souffle: 'mammifere', m: 90 }], [/^vache/, BETAIL(.009, 600, { ras: 1 })], [/^boeuf/, BETAIL(.008, 380, { ras: 1 })], [/^brebis/, BETAIL(.026, 45, { ras: .35 })], [/^chien/, BETAIL(.009, 16, { ras: 1 })]
  ];
  function peauKour(id) { for (var i = 0; i < KOUR.length; i++) if (KOUR[i][0].test(id)) return KOUR[i][1]; return null; }
  var hz = 1; function hasard() { hz = (hz * 16807) % 2147483647; return hz / 2147483647 * 6.28; }          // son propre hasard : puiser dans celui de l'animal changerait sa journée
  function peauDe(f) { if (f.kour) return peauKour(f.id); if (PEAUX[f.id]) return PEAUX[f.id]; if (MASSE[f.id]) return Object.assign({}, OISEAU, { m: MASSE[f.id], poil: DUVET[f.id] || OISEAU.poil }); if (f.moteur === 'araignee') return ARA; if (/^(requin|raie)/.test(f.id)) return REQUIN; return null; }
  /* respirations par minute au repos. Mammifères : 53,5 M^-0,26 (Stahl 1967) ; oiseaux : 17,2 M^-0,31 (Lasiewski et Calder 1971) ; reptiles : repère */
  function respiration(genre, masse) { return genre === 'mammifere' ? 53.5 * Math.pow(masse, -.26) : genre === 'oiseau' ? 17.2 * Math.pow(masse, -.31) : 0; }

  /* ------------------------------------------------------------ relevé du corps au repos : place de chaque point (mètres), longueur et sens du poil */
  var NU = /^(mandibule|museau|langue|oeil|paupiere|pli|pupille|tarse|d\d|f\d|pouce|orteils|crete|alula|c?main|p\d|s\d|r\d|t\d)/;
  function longueurOs(n, id, duvet) {
    if (NU.test(n)) return n === 'museau' && !duvet ? .22 : 0; if (/doigts|pied/.test(n)) return duvet || /rat|souris/.test(id) ? 0 : .28; if (/oreille/.test(n)) return .16; if (/^tete/.test(n)) return duvet ? .42 : .5;
    if (/^queue/.test(n)) return duvet ? 0 : id === 'chat' ? .95 : /rat|souris/.test(id) ? 0 : .5; if (/^q\d/.test(n)) return 0; if (/avant|cavant|cbras/.test(n)) return duvet ? 0 : .12; if (/bras/.test(n)) return duvet ? 0 : .5; if (/_inf/.test(n)) return /rat|souris/.test(id) ? .3 : .45; if (/_sup/.test(n)) return .8;
    if (/jambe/.test(n)) return duvet ? 1.15 : .5; if (/cuisse/.test(n)) return duvet ? 1.35 : .7; if (/^cou/.test(n)) return duvet ? .6 : 1; return duvet ? .62 : 1;
  }
  function relever(m, s, P) {
    var g = m.geometry; if (g.userData.kwFin) return g.userData.kwFin; var pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = pos.count, B = m.skeleton.bones, v = new T.Vector3(), w = new T.Vector3(), i, j;
    var r = new Float32Array(n * 3), l = new Float32Array(n), d = new Float32Array(n * 3), inv = new T.Matrix4().copy(s.objet.matrixWorld).invert(), Lg = B.map(function (b) { return P.nus && P.nus.test(b.name) ? 0 : longueurOs(b.name, s.fiche.id, P.duvet); }), jambe = B.map(function (b) { return /_(sup|inf)|cuisse|jambe|bras/.test(b.name) ? 1 : 0; }), tro = B.map(function (b) { return /^(thorax|corps|dos\d?)$/.test(b.name) ? 1 : /^cou1?$/.test(b.name) ? .25 : 0; }), tc = new Float32Array(n), tet = B.map(function (b) { return /^tete/.test(b.name) ? 1 : 0; });
    var oz = null, zm = -1e9, ou = 0, q = new T.Vector3(); if (s.os.oeil_G) { q.setFromMatrixPosition(s.os.oeil_G.matrixWorld).applyMatrix4(inv); oz = q.z; }
    for (i = 0; i < n; i++) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); r[i * 3] = v.x; r[i * 3 + 1] = v.y; r[i * 3 + 2] = v.z; var a = 0, jb = 0, te = 0, tk = 0; for (j = 0; j < 4; j++) { var k = si.getComponent(i, j), p = sw.getComponent(i, j); a += p * Lg[k]; jb += p * jambe[k]; te += p * tet[k]; tk += p * tro[k]; } l[i] = a; tc[i] = tk; if (te > .5 && v.z > zm) zm = v.z; w.set(0, -.25 - jb * 1.2, -1 + jb * .85).normalize(); d[i * 3] = w.x; d[i * 3 + 1] = w.y; d[i * 3 + 2] = te > .5 ? w.z : w.z; }
    /* le bec, la truffe et le tour de l'œil restent nus */
    if (oz != null) for (i = 0; i < n; i++) if (r[i * 3 + 2] > oz - (zm - oz) * .2) { var t = (r[i * 3 + 2] - oz) / Math.max(1e-6, zm - oz), nu = P.duvet ? borne((.34 - t) / .16, 0, 1) : borne((.98 - t) / .55, .0, 1), dx = Math.abs(r[i * 3]) - Math.abs(q.x), dd = Math.hypot(dx, r[i * 3 + 1] - q.y, r[i * 3 + 2] - q.z), ro = Math.abs(q.x) * (P.duvet ? .55 : .62); l[i] *= nu * borne((dd - ro * .7) / ro, 0, 1); }
    /* moustaches, dents, griffes : morceaux minuscules détachés du corps, sans poil */
    var par = new Int32Array(n), cle = {}, ix = g.index, cpt = {}, tr = function (x) { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; }, E = s.fiche.encombrement * 2e-5; for (i = 0; i < n; i++) { var ck = Math.round(r[i * 3] / E) + '_' + Math.round(r[i * 3 + 1] / E) + '_' + Math.round(r[i * 3 + 2] / E); if (cle[ck] == null) cle[ck] = i; par[i] = cle[ck]; }
    if (ix) { for (i = 0; i < ix.count; i += 3) { var x0 = tr(ix.getX(i)), x1 = tr(ix.getX(i + 1)), x2 = tr(ix.getX(i + 2)); par[x1] = x0; par[tr(x2)] = x0; } for (i = 0; i < n; i++) { var rc = tr(i); cpt[rc] = (cpt[rc] || 0) + 1; } for (i = 0; i < n; i++) if (cpt[tr(i)] < n * .012) l[i] = 0;
      if (P.cornes) { var mou = {}; for (i = 0; i < n; i++) { var tr_ = tr(i), rg = 0; for (j = 0; j < 4; j++) if (sw.getComponent(i, j) > .98 && B[si.getComponent(i, j)].name === 'tete') rg = 1; if (!rg) mou[tr_] = 1; } for (i = 0; i < n; i++) if (!mou[tr(i)]) l[i] = 0; } }
    /* unités du fichier allégé (quantifié) par mètre */
    var A = 0, Bq = 0, v2 = new T.Vector3(), st = Math.max(1, Math.floor(n / 200)); for (i = st; i < n; i += st) { A += v.fromBufferAttribute(pos, i).distanceTo(v2.fromBufferAttribute(pos, i - st)); Bq += Math.hypot(r[i * 3] - r[(i - st) * 3], r[i * 3 + 1] - r[(i - st) * 3 + 1], r[i * 3 + 2] - r[(i - st) * 3 + 2]); }
    g.setAttribute('kwRac', new T.BufferAttribute(r, 3)); g.setAttribute('kwPoil', new T.BufferAttribute(l, 1)); g.setAttribute('kwSens', new T.BufferAttribute(d, 3)); g.setAttribute('kwTronc', new T.BufferAttribute(tc, 1)); return g.userData.kwFin = { u: A / Math.max(1e-9, Bq), oeilZ: oz };
  }

  /* ------------------------------------------------------------ matières */
  var REGL = {          // relief tiré de la couleur, grain, taille du grain (part de l'encombrement), brillance creux et sommet
    ecaille: [1.5, .5, .0016, .86, .40], plume: [.95, .30, .0011, .92, .66], poil: [.5, .15, .002, .95, .80], corne: [.55, .55, .0024, .66, .34], lisse: [.25, .30, .0016, .52, .36], grain: [.35, .75, .0011, .70, .50], humide: [.6, .45, .0022, .44, .20], poilfin: [.9, .6, .004, .92, .72]
  };
  var BRUIT = '\nfloat kwH3(vec3 p){ p = fract(p * .3183099 + vec3(.71, .113, .419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }' +
    '\nfloat kwB3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(kwH3(i), kwH3(i + vec3(1,0,0)), f.x), mix(kwH3(i + vec3(0,1,0)), kwH3(i + vec3(1,1,0)), f.x), f.y), mix(mix(kwH3(i + vec3(0,0,1)), kwH3(i + vec3(1,0,1)), f.x), mix(kwH3(i + vec3(0,1,1)), kwH3(i + 1.), f.x), f.y), f.z); }\n';
  var SOUFFLE_V = 'attribute vec3 kwRac; attribute float kwPoil; attribute vec3 kwSens; attribute float kwTronc; varying vec3 vRac; uniform float kwAir, kwU; uniform vec4 kwCage;\n';
  var SOUFFLE_B = '\nvRac = kwRac; { vec3 dq = (kwRac - kwCage.xyz) / vec3(kwCage.w, kwCage.w, kwCage.w * 1.5); transformed += normalize(normal) * kwAir * kwTronc * exp(-dot(dq, dq)) * kwU; }\n';
  function habillerMatiere(mat, F) {
    /* le ciel dans l'œil (1.2) : une fenêtre claire en haut, du côté du soleil ; sans elle un œil noir paraît peint */
    if (mat.name === 'oeil') { mat.onBeforeCompile = function (s) { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ float nv = 1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))); outgoingLight *= 1.0 - .45 * smoothstep(.35, .9, nv); outgoingLight += vec3(.10, .13, .15) * pow(nv, 3.0) * saturate(dot(outgoingLight, vec3(6.0)) + .25);  vec3 kR = reflect(-normalize(vViewPosition), normalize(normal)); vec3 kH = normalize((viewMatrix * vec4(.35, 1., .25, 0.)).xyz); float kc = dot(kR, kH), kj = saturate(dot(reflectedLight.indirectSpecular + reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(4.0)) + .2); outgoingLight += vec3(.72, .82, .92) * (.55 * smoothstep(.80, .90, kc) + .07 * smoothstep(-.1, .7, kc)) * kj; }\n#include <opaque_fragment>'); }; mat.customProgramCacheKey = function () { return 'kwoeil'; }; mat.roughness = .05; mat.needsUpdate = true; return; }
    if (mat.name === 'membrane') return; var g = REGL[F.P.peau], u = F.u, avant = mat.onBeforeCompile, cle = mat.customProgramCacheKey(), plumes = mat.name === 'plumes';
    if (mat.normalScale) mat.normalScale.multiplyScalar(F.P.peau === 'ecaille' ? 1.35 : 1.15);
    mat.onBeforeCompile = function (s, r) {
      avant.call(mat, s, r); Object.assign(s.uniforms, u); var souffle = !plumes;
      if (souffle) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SOUFFLE_V).replace('#include <begin_vertex>', '#include <begin_vertex>' + SOUFFLE_B);
      var f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (souffle ? 'varying vec3 vRac;' : '') + 'uniform float kwMouille, kwGrain;' + BRUIT + 'float kwFin = 0.0;\nfloat kwLum(vec3 c){ return dot(c, vec3(.3, .59, .11)); }');
      f = f.replace('#include <color_fragment>', '#include <color_fragment>\n{ diffuseColor.rgb *= 1.0 - .38 * kwMouille; }');
      f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifdef USE_MAP\n{ float a0 = sqrt(kwLum(texture2D(map, vMapUv).rgb)), a1 = sqrt(kwLum(texture2D(map, vMapUv, 3.5).rgb)); kwFin = clamp((a0 - a1) * 3.0, -1.0, 1.0); roughnessFactor = mix(' + g[3].toFixed(2) + ', ' + g[4].toFixed(2) + ', smoothstep(-.35, .45, kwFin)); roughnessFactor = mix(roughnessFactor, .24, .75 * kwMouille); }\n#endif');
      f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n#ifdef USE_MAP\n{ vec2 sx = dFdx(vMapUv), sy = dFdy(vMapUv), tx = vec2(textureSize(map, 0)); float px = max(length(sx * tx), length(sy * tx)), pr = 1.0 / max(1.0, px); vec2 ex = sx * max(1.0, 1.0 / max(px, 1e-4)), ey = sy * max(1.0, 1.0 / max(px, 1e-4));' +
        ' float h0 = sqrt(kwLum(texture2D(map, vMapUv).rgb)); float hx = sqrt(kwLum(texture2D(map, vMapUv + ex).rgb)) - h0, hy = sqrt(kwLum(texture2D(map, vMapUv + ey).rgb)) - h0; float kf = ' + g[0].toFixed(2) + ';' +
        ' vec3 vp = -vViewPosition, dx = normalize(dFdx(vp)), dy = normalize(dFdy(vp)); vec3 n1 = normal; n1 -= (dx * clamp(hx, -.35, .35) + dy * clamp(hy, -.35, .35)) * kf;' +
        (souffle ? ' vec3 gq = vRac / kwGrain; float fw = length(fwidth(gq)), vis = 1.0 - smoothstep(.35, 1.1, fw); if (vis > 0.0) { float e = .35, b0 = kwB3(gq); vec3 gr = vec3(kwB3(gq + vec3(e,0,0)), kwB3(gq + vec3(0,e,0)), kwB3(gq + vec3(0,0,e))) - b0; vec3 qx = dFdx(gq), qy = dFdy(gq); n1 -= (dx * dot(gr, normalize(qx + 1e-9)) + dy * dot(gr, normalize(qy + 1e-9))) * ' + g[1].toFixed(2) + ' * vis; }' : '') + ' normal = normalize(n1); }\n#endif');
      s.fragmentShader = f;
    };
    mat.customProgramCacheKey = function () { return cle + 'fin' + F.P.peau + (plumes ? 'p' : ''); }; mat.needsUpdate = true;
  }

  /* pelage : la peau redessinée en couches, chaque couche un peu plus loin et plus trouée ; un seul appel de dessin (copies de la même géométrie) */
  function pelage(m, s, F, N) {
    var g0 = m.geometry, g = g0.userData.kwPelage; if (!g) { g = new T.InstancedBufferGeometry(); g.index = g0.index; for (var k in g0.attributes) g.setAttribute(k, g0.attributes[k]); var c = new Float32Array(N); for (var i = 0; i < N; i++) c[i] = (i + 1) / N; g.setAttribute('kwCouche', new T.InstancedBufferAttribute(c, 1)); g.instanceCount = N; g0.userData.kwPelage = g; }
    var mat = new T.MeshStandardMaterial({ name: 'pelage', map: m.material.map, color: m.material.color, roughness: F.P.duvet ? .9 : .72, metalness: 0 }), u = F.u; mat.color.copy(m.material.color); mat.envMapIntensity = .8;
    mat.onBeforeCompile = function (h) {
      Object.assign(h.uniforms, u); h.uniforms.kwLong = F.long; h.uniforms.kwMaille = F.maille; h.uniforms.kwBrise = F.brise; h.uniforms.kwRas = { value: F.P.ras || 0 };
      h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\n' + SOUFFLE_V + 'attribute float kwCouche; uniform float kwLong, kwMouille; uniform vec3 kwBrise; varying float vH, vL;\n')
        .replace('#include <begin_vertex>', '#include <begin_vertex>' + SOUFFLE_B + '{ vec3 nn = normalize(normal), se = kwSens + kwBrise * (.4 + .6 * kwCouche); se -= nn * dot(se, nn); float L = kwLong * kwPoil * (1.0 - .45 * kwMouille); vH = kwCouche; vL = kwPoil; transformed += (nn * kwCouche * mix(' + (F.P.duvet ? '.50' : '.62') + ', .28, kwMouille) + se * kwCouche * kwCouche * ' + (F.P.duvet ? '1.05' : '.95') + ') * L * kwU; }\n');
      h.fragmentShader = h.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRac; varying float vH, vL; uniform float kwMaille, kwMouille, kwRas;' + BRUIT)
        .replace('#include <map_fragment>', '#include <map_fragment>\n{ if (vL < .05) discard; vec3 co = diffuseColor.rgb; float rose = smoothstep(.05, .13, co.r - co.g) * smoothstep(.10, .03, abs(co.g - co.b)); if (rose > .5) discard;' +
          ' float fw = length(fwidth(vRac)) * .72, ech = kwMaille * exp2(max(0.0, ceil(log2(fw * 1.7 / kwMaille)))); vec3 q = vRac / ech; q += (kwB3(vRac / (kwMaille * 9.0)) - .5) * 1.4; vec3 ce = floor(q), fr = fract(q) - .5; float a = kwH3(ce + 3.1), b = kwH3(ce + 17.7), c = kwH3(ce + 41.3); vec3 o = (vec3(a, b, c) - .5) * .36; float d = length(fr - o), hl = .50 + .50 * kwH3(ce + 7.9); float me = .55 + .45 * kwB3(vRac / (kwMaille * 5.0)); hl *= mix(me, .92, kwRas);' +
          ' float ep = mix(.72, .14, pow(vH / max(hl, .05), ' + (F.P.duvet ? '1.5' : '1.15') + ')); if (vH > hl || d > ep) discard; diffuseColor.rgb = co * (' + (F.P.duvet ? '.92 + .16 * a) * mix(.66, 1.08' : 'mix(.80, .93, kwRas) + mix(.40, .14, kwRas) * a) * mix(mix(.42, .80, kwRas), mix(1.16, 1.06, kwRas)') + ', smoothstep(0.0, .85, vH)) * (1.0 - .35 * kwMouille); }')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .28, kwMouille * .8);')
        .replace('#include <opaque_fragment>', '{ float nv = 1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))); outgoingLight *= 1.0 + .55 * nv * nv * vH; }\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey = function () { return 'kwpelage' + (F.P.duvet ? 'd' : ''); };
    var x = new T.SkinnedMesh(g, mat); x.name = 'pelage'; x.position.copy(m.position); x.quaternion.copy(m.quaternion); x.scale.copy(m.scale); x.bind(m.skeleton, m.bindMatrix); x.bindMode = m.bindMode; x.frustumCulled = false; Object.defineProperty(x, 'castShadow', { get: function () { return false; }, set: function () { } }); x.receiveShadow = false; m.parent.add(x); F.pelages.push(x); F.mats.push(mat);
  }

  /* ------------------------------------------------------------ inertie : le bout de l'os suit avec un ressort ; seule l'accélération le fait plier, jamais la vitesse */
  var MOUS = [          // motif, fréquence propre (Hz), amorti, angle le plus grand (rad), prise au vent. Repères.
    [/^r\d_/, 5.5, .28, .10, .10], [/^p(6|7|8|9|10)b_/, 7, .30, .09, .10], [/^fa\db?_/, 3.4, .26, .16, .14], [/^barbe$/, 3.2, .28, .30, .20], [/^huppe$/, 4.2, .22, .30, .30], [/^oreille_/, 6.5, .30, .22, .12], [/^queue[5-8]$/, 2.6, .35, .16, .10]
  ];
  /* le bout de chaque partie souple, relevé sur le modèle au repos : le point le plus loin qui ne suit que cet os */
  function bouts(s, noms) {
    var c = s.modele.kwBouts; if (c) return c; c = {}; var d = {}, v = new T.Vector3(), o = new T.Vector3(); (s.niveaux.haut || []).forEach(function (m) {
      if (!m.isSkinnedMesh || m.name === 'pelage') return; var g = m.geometry, B = m.skeleton.bones, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, w = B.map(function (b) { return noms[b.name] ? 1 : 0; });
      for (var i = 0; i < g.attributes.position.count; i++) for (var j = 0; j < 4; j++) if (sw.getComponent(i, j) > .5) { var k = si.getComponent(i, j); if (!w[k]) break; var b = B[k]; m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); o.setFromMatrixPosition(b.matrixWorld); var e = v.distanceTo(o); if (!(d[b.name] >= e)) { d[b.name] = e; c[b.name] = b.worldToLocal(v.clone()); } break; }
    }); return s.modele.kwBouts = c;
  }
  function ressorts(s) {
    var L = [], noms = {}, n, i; for (n in s.os) { if (/^queue/.test(n) && s.fiche.id !== 'chat') continue; for (i = 0; i < MOUS.length; i++) if (MOUS[i][0].test(n)) { noms[n] = MOUS[i]; break; } }
    var B = bouts(s, noms); for (n in noms) if (B[n]) L.push({ b: s.os[n], r: noms[n], bout: B[n], d: new T.Vector3(), u: new T.Vector3(), c0: new T.Vector3(), v0: new T.Vector3(), pret: 0, ph: hasard() }); return L;
  }
  var a1, a2, a3, a4, q1, q2, q3, m1;
  /* d : écart entre le bout et sa place, u : vitesse de cet écart. Une vitesse constante ne donne rien ; un changement de vitesse du corps laisse le bout en arrière. */
  function plier(F, dt) {
    var s = F.s, M = s.monde, ve = (M && M.meteo && M.meteo.vent) || 0, vk = ve * (s.fiche.moteur === 'chiro' && s.mode === 'pose' ? .3 : 1), n = Math.min(8, Math.max(1, Math.ceil(dt / .008))), h = dt / n, i, j, mx = 0;
    for (i = 0; i < F.mous.length; i++) {
      var k = F.mous[i], b = k.b, R0 = k.r; a1.setFromMatrixPosition(b.matrixWorld); a2.copy(k.bout).applyMatrix4(b.matrixWorld); var L = a1.distanceTo(a2); if (!(L > 1e-6)) continue;
      a3.copy(a2).sub(k.c0).divideScalar(dt); k.c0.copy(a2); if (k.pret < 2 || a3.length() > 60) { k.pret++; k.v0.copy(a3); k.d.set(0, 0, 0); k.u.set(0, 0, 0); if (k.pret > 2) k.pret = 1; continue; }
      a4.copy(a3).sub(k.v0); k.v0.copy(a3); var w0 = 2 * PI * R0[1], c = 2 * R0[2] * w0, um = R0[3] * L * w0; k.u.sub(a4); if (k.u.length() > um) k.u.setLength(um);
      var g = vk * vk * R0[4] * w0 * w0 * L * (.55 + .45 * Math.sin(s.t * 3.1 + a2.x * .7) + .5 * Math.sin(s.t * 11.3 + k.ph) * vk);
      for (j = 0; j < n; j++) { k.u.x += (-w0 * w0 * k.d.x - c * k.u.x + g * .92) * h; k.u.y += (-w0 * w0 * k.d.y - c * k.u.y) * h; k.u.z += (-w0 * w0 * k.d.z - c * k.u.z + g * .38) * h; k.d.addScaledVector(k.u, h); }
      var dl = k.d.length(), mt = R0[3] * L; if (dl > mt) { k.d.multiplyScalar(mt / dl); k.u.multiplyScalar(.5); dl = mt; } mx = Math.max(mx, dl / L); if (dl < L * 1e-4) continue;
      a3.copy(a2).add(k.d).sub(a1).normalize(); a4.copy(a2).sub(a1).normalize(); q1.setFromUnitVectors(a4, a3); m1.extractRotation(b.parent.matrixWorld); q2.setFromRotationMatrix(m1); q3.copy(q2).invert(); b.quaternion.premultiply(q2).premultiply(q1).premultiply(q3); b.updateWorldMatrix(false, true);
    }
    F.pli = mx;
  }

  /* ============================================================ */
  function habiller(s, THREE, o) {
    T = T || THREE; o = o || {}; var niv = o.niveau == null ? q0 : o.niveau; if (!niv || !T) return null; var P = peauDe(s.fiche); if (!P) return null;
    if (!a1) { a1 = new T.Vector3(); a2 = new T.Vector3(); a3 = new T.Vector3(); a4 = new T.Vector3(); q1 = new T.Quaternion(); q2 = new T.Quaternion(); q3 = new T.Quaternion(); m1 = new T.Matrix4(); }
    var F = { s: s, P: P, niveau: niv, pelages: [], meches: [], mats: [], mous: [], phase: hasard(), mouille: 0, pli: 0, air: 0 };
    /* tout se relève sur le corps au repos, puis la pose revient */
    var pose = s.releverPose(), n; for (n in s.repos) { s.os[n].position.copy(s.repos[n].p); s.os[n].quaternion.copy(s.repos[n].q); s.os[n].scale.copy(s.repos[n].s); } s.objet.updateMatrixWorld(true);
    var tous = [], inv = new T.Matrix4().copy(s.objet.matrixWorld).invert(); s.objet.traverse(function (x) { if (x.isSkinnedMesh) tous.push(x); });
    var U = 1; tous.forEach(function (x) { if (x.material.name === 'corps') { var i = relever(x, s, P); U = i.u; x.userData.kwU = i.u; } });
    var c = s.os.thorax || s.os.dos1 || s.os.dos || s.os.corps, c2 = s.os.corps, A = new T.Vector3().setFromMatrixPosition(c.matrixWorld).applyMatrix4(inv), B = new T.Vector3().setFromMatrixPosition(c2.matrixWorld).applyMatrix4(inv), ref = tous.find(function (x) { return x.material.name === 'corps' && s.niveaux.haut.indexOf(x) >= 0; }) || tous.find(function (x) { return x.material.name === 'corps'; }); A.lerp(B, .45);
    var ra = 0; if (ref) { var ar = ref.geometry.attributes.kwRac, tk = ref.geometry.attributes.kwTronc, ls = []; for (var i = 0; i < ar.count; i++) { if (tk.getX(i) > .8 && Math.abs(ar.getZ(i) - A.z) < s.fiche.encombrement * .03) ls.push(Math.hypot(ar.getX(i), ar.getY(i) - A.y)); } ls.sort(function (x, y) { return x - y; }); ra = ls.length ? ls[Math.floor(ls.length * .5)] : s.fiche.encombrement * .1; }
    var kg = P.m; F.rayon = ra; F.enc = s.fiche.encombrement * (s.variante.k || 1);
    F.u = { kwAir: { value: 0 }, kwU: { value: U }, kwCage: { value: new T.Vector4(0, A.y, A.z, Math.max(1e-4, ra * 1.25)) }, kwMouille: { value: 0 }, kwGrain: { value: Math.max(1e-6, F.enc * REGL[P.peau][2]) } };
    F.long = { value: P.long || (P.poil || 0) * F.enc }; F.maille = { value: Math.max(1e-6, F.long.value * (P.duvet ? .13 : .085)) }; F.brise = { value: new T.Vector3() };
    F.parMin = P.souffle ? respiration(P.souffle, kg * (s.variante.id === 'jeune' ? .4 : 1)) : P.parMin || 0;
    s.mats.forEach(function (m) { if (m.name !== 'chair') habillerMatiere(m, F); });
    if ((P.poil || P.long) && s.niveaux.haut) s.niveaux.haut.slice().forEach(function (x) { if (x.material.name === 'corps') pelage(x, s, F, niv > 1 ? 22 : 10); });
    /* les mèches plates d'avant dépassent du pelage : elles ne servent plus que de loin (les piquants du tangue restent) */
    if (P.peau === 'poil' && !P.cornes && s.fiche.id !== 'tangue') F.meches = s.niveaux.haut.filter(function (x) { return x.material.name === 'plumes'; });
    F.mous = ressorts(s); s.rendrePose(pose); s.objet.updateMatrixWorld(true);
    F.maj = function (dt) { maj(F, dt); }; F.liberer = function () { F.mats.forEach(function (m) { m.dispose(); }); }; return s.finesse = F;
  }
  /* Une bête de la Basse-cour : même habillage, par un prête-nom qui parle comme un animal du Bestiaire. avant() rend la pose brute, à appeler avant le calcul de la bête ; maj(dt) après. */
  function habillerKour(k, THREE, o) {
    var a = k.ana, L = a.long ? a.long[0] - a.long[1] : (a.haut || .2) * 1.4, i, brut = [], G = { vent: 0, pluie: 0 }; if (!peauKour(k.id)) return null;
    var s = { kour: k, modele: k.modele, fiche: { id: k.id, kour: true, encombrement: L, moteur: 'pied' }, variante: { id: 'adulte', k: 1 }, os: k.os, repos: {}, objet: k.objet, niveaux: k.niveaux, mats: k.mats, besoins: k.besoins, monde: { meteo: G }, p: k.p, t: 0,
      releverPose: function () { var P = {}, n; for (n in k.os) { var b = k.os[n]; P[n] = { p: b.position.clone(), q: b.quaternion.clone(), s: b.scale.clone() }; } return P; },
      rendrePose: function (P) { for (var n in P) { k.os[n].position.copy(P[n].p); k.os[n].quaternion.copy(P[n].q); k.os[n].scale.copy(P[n].s); } } };
    for (i in k.rep) s.repos[i] = { p: k.rep[i].p, q: k.rep[i].q, s: k.rep[i].e }; var F = habiller(s, THREE, { niveau: o }); if (!F) return null;
    F.mous.forEach(function (m) { brut.push(m.b.quaternion.clone()); }); var pas = F.maj, plein = false;
    F.avant = function () { if (plein) F.mous.forEach(function (m, j) { m.b.quaternion.copy(brut[j]); }); plein = false; };
    F.maj = function (dt) { var M = k.monde || {}, mt = M.meteo || {}; s.t = k.t; s.niveau = k.niveau; s.pixels = k.px * 1.3; s.besoins = k.besoins; s.actif = !!k.enMarche; s.sommeil = k.comp === 'dormir' && k.ferme > .5; G.vent = mt.vent || M.vent || 0; G.pluie = mt.pluie || 0; F.mous.forEach(function (m, j) { brut[j].copy(m.b.quaternion); }); plein = true; pas(dt); };
    k.finesse = F; return F;
  }
  function maj(F, dt) {
    var s = F.s, b = s.besoins, M = s.monde, u = F.u;
    /* souffle : plus vite quand il a peur ou bouge, plus lent quand il dort ; montée plus courte que la descente */
    if (F.parMin) { var r = F.parMin * (1 + 1.3 * b.peur + (s.actif ? .5 : 0)) * (s.sommeil ? .65 : 1); F.phase += dt * r / 60 * 2 * PI; var p = (F.phase / (2 * PI)) % 1, a = p < .4 ? .5 - .5 * Math.cos(PI * p / .4) : .5 + .5 * Math.cos(PI * (p - .4) / .6); F.air = a; u.kwAir.value = F.rayon * (F.P.peau === 'ecaille' ? .055 : .06) * (s.sommeil ? 1.2 : 1) * (a - .3); }
    /* pluie : le corps se mouille en une vingtaine de secondes, sèche en une minute ; un ébrouement chasse la moitié de l'eau. Repères. */
    var pl = s.fiche.moteur === 'chiro' && s.mode === 'pose' ? 0 : (M && M.meteo && M.meteo.pluie) || 0, sec = !/lisse|grain|humide/.test(F.P.peau) && !(M && M.surface != null && s.p.y < M.surface) && s.fiche.moteur !== 'nage';
    if (sec) { F.mouille = borne(F.mouille + dt * (pl > .05 ? pl * .2 : -.016), 0, 1); if (s.geste && s.geste.n === 'secouer' && F.mouille > .02) F.mouille *= Math.pow(.5, dt / .7); u.kwMouille.value = F.mouille; }
    var v = (M && M.meteo && M.meteo.vent) || 0; F.brise.value.set(Math.sin(s.t * 2.3) * .22 + .3 * Math.sin(s.t * 7.1), .06 * Math.sin(s.t * 5.3), -.10).multiplyScalar(v * 1.1);
    if (F.mous.length && dt > 0 && s.niveau !== 'loin') plier(F, dt);
    var vu = s.niveau === 'haut' && (s.pixels == null || s.pixels > 170); for (var i = 0; i < F.pelages.length; i++) F.pelages[i].visible = vu; for (i = 0; i < F.meches.length; i++) F.meches[i].visible = s.niveau === 'haut' && !vu;
  }

  var SAVOIR = {
    sujet: 'finesse et physique du corps des animaux', version: VERSION, date: '2026-12-29', moduleNom: 'kwelafe-fx-bestiaire-finesse.js',
    types: [{ id: 'pelage', nom: 'Pelage et duvet', regle: 'La peau redessinée en couches, de près seulement.' }, { id: 'souffle', nom: 'Respiration', regle: 'Le tronc seul se gonfle, jamais la tête : la paupière recouvrirait l\'œil.' }, { id: 'inertie', nom: 'Parties souples', regle: 'Un ressort par plume de queue, huppe ou oreille, tiré par l\'accélération et le vent.' }],
    resume: 'Un animal bien modelé reste un jouet si sa peau est uniforme et si rien ne vit au repos. Ce module ajoute le pelage en couches, le relief fin, la brillance propre à chaque peau, le corps mouillé, la respiration et l\'inertie des parties souples.',
    regles: ['Le pelage est la peau redessinée en couches : un seul appel de dessin par animal (géométrie instanciée), seulement de près.', 'Le bec, la truffe, les pattes nues, les paupières et la queue du rat n\'ont pas de poil : la longueur vient de l\'os et de la place du point.', 'Une partie souple plie sous l\'accélération et le vent, jamais sous la vitesse : le ressort s\'amortit par rapport au corps.', 'La fréquence du souffle suit la masse (Stahl 1967 pour les mammifères) ; chez les reptiles et pour l\'amplitude, c\'est un repère.', 'L\'inertie passe après l\'animation, les pattes et les contacts ; la pose brute est rendue à chaque image par le moteur.'],
    pieges: ['Un maillage allégé (quantifié) n\'est plus en mètres : relever les places sur le corps au repos et mesurer l\'échelle.', 'Laisser le pelage porter une ombre : vingt couches de plus dans la carte d\'ombres.'],
    sources: ['W. R. Stahl, Scaling of respiratory variables in mammals, Journal of Applied Physiology 22 (1967)', 'R. C. Lasiewski et W. A. Calder, A preliminary allometric analysis of respiratory variables in resting birds, Respiration Physiology 11 (1971)']
  };
  var API = { version: VERSION, niveau: q0, habiller: habiller, habillerKour: habillerKour, peauKour: peauKour, respiration: respiration, peauDe: peauDe, savoir: SAVOIR, SAVOIR: SAVOIR };
  R.KwFX_FINESSE = API; if (R.KwFX_SAVOIRS) { try { R.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } } if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
