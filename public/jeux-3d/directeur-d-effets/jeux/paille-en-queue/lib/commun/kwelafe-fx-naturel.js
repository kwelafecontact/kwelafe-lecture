/* KwFX Naturel 1.0 (2 janvier 2027) : les écorces, les feuilles et le sol d'un décor de nature, vus de tout près.
 *
 * Les décors du Bestiaire avaient une seule écorce étirée sur tous les troncs, des feuilles de 128 points et un sol en taches molles. Ce module rhabille un décor déjà fait,
 * sans toucher à ses formes :
 *   écorce  : cinq écorces modelées dans Blender (tamarin des Hauts, change-écorce, fanjan, palmier et vacoa, tronc lisse à lichens), posées à leur vraie grandeur :
 *             le shader mesure combien de mètres couvre la texture à cet endroit, un tronc et un rameau gardent la même taille d'écaille ;
 *   feuille : six limbes modelés (nervures, bombé, dents), bords nets, lumière du soleil qui traverse et que les nervures arrêtent ;
 *   sol     : les matières de KwFX Sols (litière, mousse, friche, savane, terre) à la place du sol peint, en suivant ses couleurs (chemins, clairières).
 *
 *   KwFX_NATUREL.charger({ THREE, base: '…/modeles/vrai/', sols: '…/sols/', qualite })  -> Promise<N | null>
 *   await N.decor(X, X => SCENES.foret(X))   fabrique le décor et le rhabille ; rend le décor
 *   N.apres(scène)                           après la chaîne de rendu, quand elle peint elle-même le sol
 *   N.habiller(racine)                        rhabille ce qui porte déjà userData.kwNat = { ecorce: 'tamarin' } ou { feuille: 'feuille-mangue' }
 *   ?naturel=0 : charger() rend null, le décor garde son ancien aspect.
 * WebGLRenderer seulement. Charger KwFX_SOLS avant pour le sol ; sans lui, écorces et feuilles seulement.
 */
(function (global) {
  'use strict';
  var VERSION = '1.0';
  /* mètres couverts par un carreau d'écorce ; force du relief ; rudesse */
  var ECORCES = { 'tamarin': [.42, 1, .93], 'change-ecorce': [.42, .8, .72], 'fanjan': [.36, 1, .97], 'annelee': [.36, .9, .86], 'lisse': [.30, .8, .88] };
  var FEUILLES = ['feuille', 'feuille-jardin', 'feuille-aphloia', 'feuille-hyper', 'feuille-mangue', 'feuille-phyllode'];
  /* décor (fichier), matière du modèle -> ce qu'on pose dessus, teinte */
  var TABLE = {
    foret: { 'bois.001': { ecorce: 'change-ecorce', teinte: [.86, .88, .92] }, 'bois.002': { ecorce: 'fanjan' }, 'bois': { ecorce: 'tamarin' }, 'feuille_aphloia': { feuille: 'feuille-aphloia' }, 'feuille_hyper': { feuille: 'feuille-hyper', teinte: [.85, .94, .8] }, 'feuille_tamarin': { feuille: 'feuille-phyllode', teinte: [.66, .80, .60] }, 'feuille_fanjan': { lumiere: 1 } },
    terre: { 'bois': { ecorce: 'lisse' }, 'bois.001': { ecorce: 'annelee', teinte: [.92, .9, .88] }, 'bois.002': { ecorce: 'annelee' }, 'bois.003': { ecorce: 'tamarin', taille: 2.1, teinte: [.86, .88, .9] }, 'bois.004': { ecorce: 'lisse', teinte: [.7, .66, .62] }, 'roche': { roche: 1 }, 'feuille_mangue': { feuille: 'feuille-mangue' }, 'feuille_a': { feuille: 'feuille' }, 'feuille_palme': { lumiere: 1 }, 'feuille_fougere': { lumiere: 1 }, 'feuille_vacoa': { lumiere: .5 } },
    falaise: { 'roche': { roche: 1 } },
    perchoir: { 'bois': { ecorce: 'lisse' } }, branche: { 'bois': { ecorce: 'lisse' }, 'feuille': { feuille: 'feuille-jardin', teinte: [.84, .94, .78] } }, prairie: { 'feuille': { feuille: 'feuille' }, 'herbe': { lumiere: .8 } }, etang: { 'bois': { ecorce: 'lisse' }, 'herbe': { lumiere: .8 } }
  };
  /* sol peint -> matière sous l'herbe, matière des endroits bruns (numéros de KwFX Sols), échelle */
  var SOLS = { 'herbe': ['gazon', 'friche'], 'terre-foret': ['mousse', 'litiere'], 'terre-labouree': ['friche', 'terre-canne'] };
  function voulu() { try { return !(global.location && new URLSearchParams(global.location.search).get('naturel') === '0'); } catch (e) { return true; } }
  /* sur un tronc de circonférence su (mètres), combien de fois le carreau de L mètres fait le tour : un nombre entier, sinon la couture se voit ; sous un tour, le carreau va et revient */
  function tours(su, L) { var n = Math.log2(Math.max(su, 1e-4) / L); return n <= 0 ? { miroir: true, n: Math.pow(2, n) } : { miroir: false, n: Math.pow(2, Math.floor(n)), m: Math.pow(2, Math.floor(n) + 1), part: n - Math.floor(n) }; }

  var PV = ['#include <common>', '#include <common>\nvarying vec3 kwNP;'], PP = ['#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nkwNP = (modelMatrix * q).xyz; }'];
  var BASE = 'varying vec3 kwNP; vec3 kwNG = vec3(0.); float kwNE = 0.; float kwNh(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); } float kwNn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(kwNh(i), kwNh(i + vec2(1., 0.)), f.x), mix(kwNh(i + vec2(0., 1.)), kwNh(i + vec2(1., 1.)), f.x), f.y); }\nfloat kwN3(vec3 p){ return (kwNn(p.xy) + kwNn(p.yz + 7.) + kwNn(p.zx + 13.)) / 3.; }\n'
    /* dérivées de la place par rapport à la texture : ce que couvre la texture, en mètres, et dans quelle direction */
    + 'void kwNdP(vec2 uv, out vec3 U, out vec3 V){ vec3 px = dFdx(kwNP), py = dFdy(kwNP); vec2 a = dFdx(uv), b = dFdy(uv); float d = a.x * b.y - b.x * a.y; d = abs(d) < 1e-14 ? 1e-14 : d; U = (px * b.y - py * a.y) / d; V = (py * a.x - px * b.x) / d; }\n';
  function graver(m, cle, f) { var av = m.onBeforeCompile, k = m.customProgramCacheKey ? m.customProgramCacheKey.call(m) : ''; m.onBeforeCompile = function (s, r) { if (av) av.call(m, s, r); s.vertexShader = s.vertexShader.replace(PV[0], PV[1]).replace(PP[0], PP[1]); f(s); }; m.customProgramCacheKey = function () { return k + 'kwnat' + cle; }; m.needsUpdate = true; }

  function charger(o) {
    o = o || {}; var T = o.THREE; if (!T || !voulu()) return Promise.resolve(null);
    var tl = new T.TextureLoader(), cache = {}, qual = o.qualite == null ? 2 : o.qualite, S = null, moy = {};
    function image(n, couleur) { if (cache[n]) return cache[n]; var t = tl.load(o.base + n + '.webp'); t.flipY = false; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = qual ? 8 : 4; if (couleur) t.colorSpace = T.SRGBColorSpace; return cache[n] = t; }
    function point(r, g, b) { var k = 'p' + r + g + b; if (!cache[k]) { cache[k] = new T.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); cache[k].needsUpdate = true; } return cache[k]; }
    function ecorce(m, c) {
      var e = ECORCES[c.ecorce]; if (!e) return; m.map = image(c.ecorce, true); m.normalMap = null; m.roughnessMap = null; m.roughness = e[2]; m.metalness = 0; m.color.setRGB.apply(m.color, c.teinte || [1, 1, 1]);
      graver(m, 'e' + c.ecorce, function (s) { s.uniforms.tNatN = { value: image(c.ecorce + '-n') }; s.uniforms.uNatL = { value: new T.Vector2(e[0] * (c.taille || 1), e[1]) };
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tNatN; uniform vec2 uNatL;\n' + BASE).replace('#include <map_pars_fragment>', `#include <map_pars_fragment>
void kwEc(vec2 uv, float ku, float kv, float mir, vec2 dx, vec2 dy, out vec4 c, out vec4 n){ float sg = 1.; vec2 q = vec2(uv.x * ku, uv.y * kv), e = vec2(ku, kv); if (mir > .5) { float u = fract(uv.x); sg = u < .5 ? 1. : -1.; q.x = (u < .5 ? u : 1. - u) * 2. * ku + .21; e.x *= 2.; } c = textureGrad(map, q, dx * e, dy * e); n = textureGrad(tNatN, q, dx * e, dy * e); n.xy = n.xy * 2. - 1.; n.x *= sg; }`)
          .replace('#include <map_fragment>', `{ vec3 U, V; kwNdP(vMapUv, U, V); float su = max(length(U), 1e-4), sv = max(length(V), 1e-4), lu = log2(su / uNatL.x), lv = log2(sv / uNatL.x), mir = step(lu, 0.), fu = mir > .5 ? 0. : smoothstep(.34, .66, fract(lu)), fv = smoothstep(.34, .66, fract(lv));
 float ku = mir > .5 ? exp2(lu) : exp2(floor(lu)), kv = exp2(floor(lv)); vec2 dx = dFdx(vMapUv), dy = dFdy(vMapUv); vec4 c, n, c2, n2; kwEc(vMapUv, ku, kv, mir, dx, dy, c, n);
 if (fu > .01) { kwEc(vMapUv, ku * 2., kv, mir, dx, dy, c2, n2); float h = smoothstep(.3, .7, fu + (n2.b - n.b) * .5 * fu * (1. - fu) * 4.); c = mix(c, c2, h); n = mix(n, n2, h); } if (fv > .01) { kwEc(vMapUv, fu > .5 ? ku * 2. : ku, kv * 2., mir, dx, dy, c2, n2); float h = smoothstep(.3, .7, fv + (n2.b - n.b) * .5 * fv * (1. - fv) * 4.); c = mix(c, c2, h); n = mix(n, n2, h); }
 float g = .66 + .42 * kwN3(kwNP * 3.1) + .28 * kwN3(kwNP * 1.1 + 2.), hu = smoothstep(.45, .75, kwN3(kwNP * 1.3 + 4.)) * .30; vec3 col = c.rgb * g; col = mix(col, dot(col, vec3(.3, .5, .2)) * vec3(.86, 1.02, .55), hu * (1. - n.b)); diffuseColor.rgb *= col; kwNG = (n.x * U / su - n.y * V / sv) * 2. * uNatL.y; kwNE = n.b; }`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + .10 * (.5 - kwNE), .3, 1.);')
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 g = (viewMatrix * vec4(kwNG, 0.)).xyz; normal = normalize(normal + g - normal * dot(g, normal)); }')
          .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= .62 + .38 * smoothstep(.15, .6, kwNE); reflectedLight.indirectSpecular *= smoothstep(.1, .5, kwNE);'); });
    }
    function feuille(m, c) {
      var neuf = c.feuille && FEUILLES.indexOf(c.feuille) >= 0, tr = c.lumiere == null ? 1 : c.lumiere; if (neuf) { m.map = image(c.feuille, true); m.normalMap = null; m.color.setRGB.apply(m.color, c.teinte || [1, 1, 1]); } m.metalness = 0; if (neuf) m.roughness = /mangue|aphloia|jardin/.test(c.feuille) ? .44 : .58;
      graver(m, 'f' + (neuf ? 1 : 0), function (s) { s.uniforms.uNatT = { value: tr }; if (neuf) s.uniforms.tNatN = { value: image(c.feuille + '-n') };
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNatT; uniform sampler2D tNatN;\n' + BASE)
          .replace('#include <map_fragment>', '#include <map_fragment>\n' + (neuf ? '{ float a = texture2D(map, vMapUv, -1.).a; diffuseColor.a = clamp((a - .5) / max(fwidth(a), .02) + .5, 0., 1.); vec4 n = texture2D(tNatN, vMapUv); vec3 U, V; kwNdP(vMapUv, U, V); n.xy = n.xy * 2. - 1.; kwNG = (n.x * normalize(U + 1e-9) - n.y * normalize(V + 1e-9)) * 1.6; kwNE = n.b; }\n' : 'kwNE = .25;\n')
            + '{ float a = kwN3(kwNP * 9.), b = kwN3(kwNP * 2.3 + 9.); diffuseColor.rgb *= mix(vec3(.92, 1.04, .80), vec3(1.34, 1.30, .74), smoothstep(.3, .7, a * .55 + b * .45)); if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.3, .6, .1))) * vec3(1.02, 1.16, .78), .30) * 1.12; }')
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 g = (viewMatrix * vec4(kwNG, 0.)).xyz; float q = gl_FrontFacing ? 1. : -1.; normal = normalize(normal + (g - normal * dot(g, normal)) * q); }')
          /* le soleil qui traverse la feuille : sa couleur, moins le bleu et le rouge que mange la chlorophylle ; l'ombre portée a déjà coupé directLight */
          .replace('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
vec3 kwNtr = vec3(0.); void RE_Direct_Nat( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) { RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); float k = max(0., -dot(geometryNormal, directLight.direction)); reflectedLight.directDiffuse += directLight.color * k * kwNtr; }
#undef RE_Direct
#define RE_Direct RE_Direct_Nat`)
          .replace('#include <lights_fragment_begin>', 'kwNtr = diffuseColor.rgb * vec3(1.25, 1.35, .42) * (1. - .72 * kwNE) * uNatT * .318;\n#include <lights_fragment_begin>'); });
    }
    /* couleur moyenne de l'ancien sol, pour garder les chemins et les clairières peints dans le décor */
    function moyenne(t) { var im = t && t.image; if (!im) return [.2, .22, .1]; var k = t.uuid; if (moy[k]) return moy[k]; try { var c = document.createElement('canvas'); c.width = c.height = 8; var x = c.getContext('2d'); if (im.data) { var s = [0, 0, 0], p = im.data, n = p.length / 4; for (var i = 0; i < n; i += 7) for (var j = 0; j < 3; j++) s[j] += p[i * 4 + j]; s = s.map(function (v) { return v / Math.ceil(n / 7); }); } else { x.drawImage(im, 0, 0, 8, 8); var d = x.getImageData(0, 0, 8, 8).data; s = [0, 0, 0]; for (i = 0; i < 64; i++) for (j = 0; j < 3; j++) s[j] += d[i * 4 + j] / 64; } return moy[k] = s.map(function (v) { return Math.pow(v / 255, 2.2); }); } catch (e) { return [.2, .22, .1]; } }
    function sol(m, c) {
      var p = SOLS[c.sol]; if (!p || !S) return; var id = p.map(function (n) { return S.noms.indexOf(n); }), mo = moyenne(m.map).slice(); mo[0] *= m.color.r; mo[1] *= m.color.g; mo[2] *= m.color.b; m.roughness = .96; m.metalness = 0;
      graver(m, 's', function (s) { Object.assign(s.uniforms, S.uniforms); s.uniforms.uNatS = { value: new T.Vector2(id[0], id[1]) }; s.uniforms.uNatM = { value: new T.Vector3(mo[0], mo[1], mo[2]) };
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uNatS; uniform vec3 uNatM;\n' + BASE + S.glsl)
          .replace('#include <color_fragment>', `{ vec3 V = vec3(1.);
#if defined( USE_COLOR_ALPHA ) || defined( USE_COLOR )
 V = vColor.rgb;
#endif
#ifdef USE_COLOR_ALPHA
 diffuseColor.a *= vColor.a;
#endif
 vec3 ci = max(uNatM * V, vec3(.004)), nn = kwSolNormale(kwNP); if (nn.y < 0.) nn = -nn; float d = distance(cameraPosition, kwNP), l = kwLum(ci), pres = 1. - kwSs(14., 40., d); int a = int(uNatS.x + .5), b = int(uNatS.y + .5);
 float t = clamp(kwSs(-.02, .30, (ci.r - ci.g) / l) * .8 + .9 * (kwSolN(kwNP.xz * .8 + 3.) * .6 + kwSolN(kwNP.xz * 2.9) * .4 - .42), 0., 1.); vec3 g1, g2; vec4 x = kwCarreauT(kwNP, nn, a, pres, g1), y = kwCarreauT(kwNP, nn, b, pres, g2); float h = kwSs(.15, .85, t + ((y.x - uSolK[b].y) / uSolK[b].z - (x.x - uSolK[a].y) / uSolK[a].z) * .13 * pres);
 vec3 k = mix(kwSolCouleur(x, a), kwSolCouleur(y, b), h); kwSolG = mix(g1, g2, h) * (1. - kwSs(30., 90., d)) * .9; k = mix(k, kwLum(k) * ci / l, .30); k *= clamp(pow(l / .13, .30), .8, 1.35) * 1.12 * (.82 + .36 * kwSolN(kwNP.xz * .37 + 5.)); float pr = 1. - kwSs(.5, 2.6, d); if (pr > .01) { /* de tout près, la même matière cinq fois plus petite remplit le carreau grossi */ int e = h > .5 ? b : a; vec3 g3; vec4 z = kwCarreauT(kwNP * 4.7 + 3.3, nn, e, 1., g3); k *= mix(1., clamp(1. + (z.x - uSolK[e].y) / uSolK[e].z * .34, .35, 1.9), pr); kwSolG += g3 * .7 * pr; }
 diffuseColor.rgb = k; }`)
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = kwSolBosse(normal);'); });
      /* l'ancien quadrillage à hexagones lit encore ses images : on lui en donne d'un seul point */ m.map = point(255, 255, 255); if (m.normalMap) m.normalMap = point(128, 128, 255); if (m.roughnessMap) m.roughnessMap = point(255, 255, 0); if (m.envMapIntensity != null) m.envMapIntensity = Math.min(m.envMapIntensity, .6);
    }
    /* roche : la couleur du modèle reste, lue floue (elle s'étirait en traînées) ; le grain et les cassures viennent du rocher de KwFX Sols, vu de face sur les parois */
    function roche(m) {
      if (!S || !m.map) return; m.normalMap = null; m.roughness = .94; var id = S.noms.indexOf('rocher');
      graver(m, 'r', function (s) { Object.assign(s.uniforms, S.uniforms);
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + BASE + S.glsl)
          .replace('#include <map_fragment>', `{ vec4 mo = texture2D(map, vMapUv, 4.5), fin = texture2D(map, vMapUv, 1.5); vec3 nn = kwSolNormale(kwNP), g1, g2; if (dot(nn, cameraPosition - kwNP) < 0.) nn = -nn; float d = distance(cameraPosition, kwNP), pr = 1. - kwSs(1.5, 7., d); int k = ${id}; vec4 x = kwCarreauT(kwNP, nn, k, 1. - kwSs(30., 62., d), g1); float v = clamp(1. + (x.x - uSolK[k].y) / uSolK[k].z * .24, .35, 1.8); kwSolG = g1;
 if (pr > .01) { vec4 z = kwCarreauT(kwNP * 6.3 + 2.1, nn, k, 1., g2); v *= mix(1., clamp(1. + (z.x - uSolK[k].y) / uSolK[k].z * .28, .4, 1.8), pr); kwSolG += g2 * .8 * pr; }
 diffuseColor.rgb *= mix(mo.rgb, fin.rgb, .3) * v; diffuseColor.a *= fin.a; kwSolG *= 1. - kwSs(60., 180., d); }`)
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = kwSolBosse(normal);'); });
    }
    function marquer(g, nom) { var t = TABLE[nom.replace(/^.*\//, '')]; if (!t || !g || !g.scene) return g; g.scene.traverse(function (m) { if (m.isMesh) [].concat(m.material).forEach(function (x) { if (t[x.name] && !x.userData.kwNat) x.userData.kwNat = t[x.name]; }); }); return g; }
    /* les sols peints par KwFX Textures disent leur nom : rien à changer dans les décors */
    function ecouter() { var K = global.KwFX_TEXTURES; if (!K || !K.sol || K.sol.kwNat) return; var f = K.sol; K.sol = function (t, q) { var r; try { r = f.apply(K, arguments); } catch (e) { /* matière inconnue de KwFX Textures : le décor tombait sur un aplat */ if (!q || !SOLS[q.nom] || !S) throw e; r = { materiau: new T.MeshStandardMaterial({ roughness: 1 }) }; } if (r && r.materiau && q) r.materiau.userData.kwNat = { sol: q.nom }; return r; }; K.sol.kwNat = true; }
    function habiller(racine) { var n = 0; racine.traverse(function (m) { if (!m.isMesh) return; [].concat(m.material).forEach(function (x) { var c = x.userData && x.userData.kwNat; if (!c || x.userData.kwNatFait) return; x.userData.kwNatFait = 1; n++; if (c.ecorce) ecorce(x, c); else if (c.sol) sol(x, c); else if (c.roche) roche(x); else feuille(x, c); }); }); return n; }
    ecouter();
    /* la chaîne de rendu repeint parfois le sol du décor : on repasse après elle */
    function apres(scene) { return habiller(scene); }
    var N = { version: VERSION, sols: null, apres: apres, marquer: marquer, habiller: habiller,
      decor: function (X, faire) { var c = X.charger; return Promise.resolve(faire(Object.assign({}, X, { charger: function (n) { return Promise.resolve(c(n)).then(function (g) { return marquer(g, n); }); } }))).then(function (d) { N.pose = habiller(d.G); return d; }); },
      liberer: function () { Object.keys(cache).forEach(function (k) { cache[k].dispose(); }); cache = {}; if (S) S.liberer(); } };
    var ps = global.KwFX_SOLS && o.sols ? global.KwFX_SOLS.charger({ THREE: T, base: o.sols, unite: 1, taille: qual > 1 ? 512 : qual ? 384 : 256, qualite: qual ? 1 : 0, falaise: false }) : Promise.resolve(null);
    return ps.then(function (s) { S = N.sols = s; return N; });
  }
  var SAVOIR = { sujet: 'naturel : écorces, feuilles et sol d\'un décor vus de tout près', version: VERSION, date: '2027-01-02', moduleNom: 'kwelafe-fx-naturel.js',
    resume: 'Rhabille un décor de nature sans toucher à ses formes : cinq écorces et six feuilles modelées dans Blender, posées à leur vraie grandeur, et les matières de KwFX Sols à la place du sol peint.',
    quand: ['un décor où la caméra s\'approche à moins d\'un mètre d\'un tronc, d\'une feuille ou du sol', 'un animal posé sur une branche'],
    regles: ['Une écorce a une taille : le shader mesure les mètres couverts par la texture, un rameau ne porte pas l\'écorce étirée du tronc.', 'Autour d\'un tronc, un nombre entier de carreaux (ou un aller-retour) : sinon la couture se voit.', 'Le bord d\'une feuille se tranche dans le shader (fwidth) : une image de 128 points ne fait plus de dents.', 'La lumière qui traverse une feuille est celle du soleil, coupée par l\'ombre ; les nervures l\'arrêtent. Jamais de lueur ajoutée.', 'Un décor de dix tons peints garde ses chemins et ses clairières : leur couleur choisit la matière du sol, elle ne la colorie pas.', 'Passer par N.decor : le module suit les matières même quand le décor les copie.'] };
  var API = { version: VERSION, voulu: voulu, charger: charger, tours: tours, ecorces: Object.keys(ECORCES), feuilles: FEUILLES.slice(), table: TABLE, sols: SOLS, savoir: SAVOIR, regles: function () { return SAVOIR.regles.slice(); }, etat: function () { return { version: VERSION, voulu: voulu() }; } };
  global.KwFX_NATUREL = API; if (global.KwFX) global.KwFX.naturel = API; if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
