/* KwFX Vivant 1.0 (27 déc. 2026) : le passage final qui rend un personnage plus vrai, pour tout modèle three.js (WebGLRenderer).
   Demande de KWélafé : « une version d'effet DLSS pour les personnages ». Le DLSS 5 de NVIDIA est un réseau de neurones qui tourne sur une carte GeForce RTX : ni l'iPad ni un navigateur ne peuvent s'en servir, et rien n'en est repris ici.
   Ce module vise les mêmes points par le calcul : lumière dans la chair, reflet le long du cheveu, duvet et trame du tissu, œil mouillé, ombre là où deux choses se touchent.
   const V = KwFX_VIVANT.poser({ THREE, racine, os, qui, dossier: '../commun/peau/' }); V.force = 0..1; V.charge = true; V.maj() à chaque image ; V.retirer(). ?vivant=0 coupe. */
(function (racine, fabrique) { const m = fabrique(); if (typeof module === 'object' && module.exports) module.exports = m; else racine.KwFX_VIVANT = m; })(typeof self !== 'undefined' ? self : this, function () {
  'use strict'; const VERSION = '1.1', NB = 13;
  /* la matière se lit dans son nom ; un modèle inconnu peut donner sa propre fonction `genre` */
  const GENRES = [['peau', /\.?body(\.|$)|^peau/], ['oeil', /high-poly|^oeil/], ['rien', /eyelash|eyebrow|teeth|^or(\.|$)|laiton|cuir_dore/], ['cheveu', /boucle|ponytail|short0|braid|afro|poil|cheveu/], ['tresse', /vacoa|tresse|panier|paille|feutre|^bois/], ['tissu', /haut|bas(\.|$)|jean|fil_|frange|ruban|casquette|savate|chaussure|bride|semelle|tissu/]];
  function genre(nom) { for (const [g, r] of GENRES) if (r.test(nom || '')) return g; return 'autre'; }
  const CODES = { autre: 0, peau: 1, cheveu: 2, tissu: 3, tresse: 4, oeil: 5 };
  /* ce qui peut faire de l'ombre de contact quand le corps bouge : [os, os suivant ou décalage, rayon en mètres pour 1,70 m] */
  const VOLUMES = [['head', null, 0.095], ['spine_03', 'neck_01', 0.125], ['pelvis', 'spine_02', 0.13], ['upperarm_l', 'lowerarm_l', 0.045], ['upperarm_r', 'lowerarm_r', 0.045], ['lowerarm_l', 'hand_l', 0.036], ['lowerarm_r', 'hand_r', 0.036], ['hand_l', 'middle_01_l', 0.04], ['hand_r', 'middle_01_r', 0.04], ['thigh_l', 'calf_l', 0.07], ['thigh_r', 'calf_r', 0.07], ['calf_l', 'foot_l', 0.048], ['calf_r', 'foot_r', 0.048]];
  const SOMMET_T = 'attribute vec3 kwCreux; attribute vec3 kwSens; varying vec3 vKwC; varying vec3 vKwT; varying vec3 vKwM; varying vec3 vKwL;\n';
  const SOMMET_N = '\nvec3 kwT_ = kwSens * 2. - 1.;\n#ifdef USE_SKINNING\nkwT_ = (skinMatrix * vec4(kwT_, 0.)).xyz;\n#endif\nvKwT = (modelViewMatrix * vec4(kwT_, 0.)).xyz; vKwC = kwCreux;\n';
  const SOMMET_P = '\nvKwM = (modelMatrix * vec4(transformed, 1.)).xyz; vKwL = (kwLocal * vec4(position, 1.)).xyz;\n';
  const TETE = `uniform float kwV0; uniform float kwCoupe;
#define kwV (gl_FragCoord.x < kwCoupe ? 0. : kwV0)
 uniform float kwUnite; uniform float kwCharge; uniform vec4 kwA[${NB}]; uniform vec3 kwB[${NB}]; uniform float kwJour;
varying vec3 vKwC; varying vec3 vKwT; varying vec3 vKwM; varying vec3 vKwL; vec3 kwN0; float kwAO = 1.; float kwAOs = 1.;
float kwH1(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float kwBruit(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(kwH1(i), kwH1(i + vec3(1, 0, 0)), f.x), mix(kwH1(i + vec3(0, 1, 0)), kwH1(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(kwH1(i + vec3(0, 0, 1)), kwH1(i + vec3(1, 0, 1)), f.x), mix(kwH1(i + vec3(0, 1, 1)), kwH1(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
/* le relief d'une hauteur quelconque, d'après ses pentes à l'écran */
vec3 kwBosse(vec3 n, float dx, float dy) { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), r1 = cross(b, n), r2 = cross(n, a); dx *= kwUnite; dy *= kwUnite; float d = dot(a, r1); return normalize(abs(d) * n - sign(d) * (dx * r1 + dy * r2)); }
/* le ciel caché par la tête, les bras, les jambes : une sphère glissée le long de chaque os */
float kwContact(vec3 p, vec3 n) { float o = 1.; for (int i = 0; i < ${NB}; i++) { vec3 a = kwA[i].xyz, ab = kwB[i] - a; float r = kwA[i].w; vec3 d = a + ab * clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-14), 0., 1.) - p; float l2 = dot(d, d), l = sqrt(l2); if (l < r * 1.08) continue; o *= 1. - .85 * clamp(dot(n, d) / l * .9 + .1, 0., 1.) * min(1., r * r / l2); } return o; }
`;
  /* ce que chaque matière fait d'une lampe, en plus du calcul ordinaire de three.js */
  const LAMPE = `
void kwDirect(const in IncidentLight L_, const in vec3 P_, const in vec3 N_, const in vec3 E_, const in vec3 C_, const in PhysicalMaterial M_, inout ReflectedLight R_) {
  IncidentLight l = L_; l.color *= mix(1., smoothstep(-.05, .42, kwAO), .75);
#if KW_GENRE == 2
  /* un cheveu n'a pas de face : il brille en travers de son fil (Kajiya et Kay, 1989 ; deux reflets décalés, Marschner, 2003) */
  ReflectedLight av = R_; RE_Direct_Physical(l, P_, N_, E_, C_, M_, R_);
  vec3 T_ = normalize(vKwT + 1e-5), H = normalize(l.direction + E_); float g = kwBruit(vKwL * vec3(900., 260., 900.)) - .5;
  vec3 T1 = normalize(T_ + N_ * (-.10 + .22 * g)), T2 = normalize(T_ + N_ * (.12 + .30 * g)); float h1 = dot(T1, H), h2 = dot(T2, H), nl = dot(N_, l.direction), tl = dot(T_, l.direction);
  float s1 = pow(sqrt(max(0., 1. - h1 * h1)), 110.), s2 = pow(sqrt(max(0., 1. - h2 * h2)), 22.), jour = smoothstep(-.25, .55, nl), dos = pow(clamp(dot(-E_, l.direction), 0., 1.), 6.) * (.35 + .65 * kwAO);
  vec3 c = M_.diffuseColor, vif = mix(vec3(1.), c / max(max(c.r, max(c.g, c.b)), .02), .5) * (.35 + .65 * smoothstep(.0, .35, max(c.r, max(c.g, c.b))));
  R_.directDiffuse = mix(R_.directDiffuse, av.directDiffuse + l.color * c * RECIPROCAL_PI * (sqrt(max(0., 1. - tl * tl)) * .65 * jour + .35 * max(nl, 0.)), kwV);
  R_.directSpecular = mix(R_.directSpecular, av.directSpecular + l.color * ((.05 * s1 + .045 * s2 * vif) * jour + .14 * dos * vif), kwV);
#elif KW_GENRE == 1
  RE_Direct_Physical(l, P_, N_, E_, C_, M_, R_);
  /* la lumière entre dans la chair et ressort plus loin, le rouge surtout : le bord de l'ombre est doux et chaud. Le rouge voit une peau lisse, le bleu voit les pores. */
  float a = dot(kwN0, l.direction), b = dot(N_, l.direction), nl = max(b, 0.), nv = clamp(dot(N_, E_), 0., 1.); vec3 w = vec3(.42, .15, .07), n3 = vec3(mix(a, b, .15), mix(a, b, .55), mix(a, b, .8));
  vec3 d = clamp((n3 + w) / ((1. + w) * (1. + w)), 0., 1.); R_.directDiffuse += kwV * l.color * BRDF_Lambert(M_.diffuseContribution) * (d - nl);
  /* le film gras (reflet serré, faible) et le duvet (à contre-jour) */
  PhysicalMaterial f = M_; f.roughness = max(.16, M_.roughness * .56); R_.directSpecular += kwV * .16 * nl * l.color * BRDF_GGX(l.direction, E_, N_, f);
  R_.directSpecular += kwV * .05 * pow(1. - nv, 4.) * clamp(b + .4, 0., 1.) * l.color * M_.diffuseColor;
#elif KW_GENRE == 3
  RE_Direct_Physical(l, P_, N_, E_, C_, M_, R_);
  /* des milliers de brins dressés : le bord du tissu s'éclaircit et l'ombre n'a pas de coupure nette */
  float nl = dot(N_, l.direction), nv = clamp(dot(N_, E_), 0., 1.); R_.directDiffuse += kwV * l.color * BRDF_Lambert(M_.diffuseContribution) * (clamp((nl + .16) / 1.3456, 0., 1.) - max(nl, 0.)) * .8;
  R_.directSpecular += kwV * .075 * pow(1. - nv, 3.) * clamp(nl + .35, 0., 1.) * l.color * (.35 + M_.diffuseColor);
#else
  RE_Direct_Physical(l, P_, N_, E_, C_, M_, R_);
#endif
}
#undef RE_Direct
#define RE_Direct kwDirect
`;
  const NORMALE = `
kwN0 = normal;
#if KW_GENRE == 3
{ /* la trame : mailles d'un peu plus de deux millimètres, qui s'effacent avant de scintiller, et le tombé irrégulier du tissu */
  vec3 q = vKwL * 2850., an = abs(normalize(cross(dFdx(vKwL), dFdy(vKwL)))); vec2 u = an.z > .5 ? q.xy : an.x > .5 ? q.zy : q.xz; float net = 1. - smoothstep(.7, 2.2, max(fwidth(u.x), fwidth(u.y)));
  float h = net > 0. ? .00007 * net * sin(u.x + .6 * sin(u.y)) * (.6 + .4 * sin(u.y)) : 0.; normal = kwBosse(normal, kwV * dFdx(h), kwV * dFdy(h));
}
#endif
`;
  const COULEUR = `
#if KW_GENRE == 3
#ifdef USE_MAP
{ /* les petits carrés laissés par la compression de l'image s'effacent, les vrais motifs restent */ vec3 l3 = textureLod(map, vMapUv, 3.).rgb, l5 = textureLod(map, vMapUv, 5.).rgb, lis = l3 * diffuse; diffuseColor.rgb = mix(diffuseColor.rgb, lis, kwV * (1. - smoothstep(.025, .06, length(sqrt(l5) - sqrt(l3)))) * (1. - smoothstep(.05, .16, length(sqrt(lis) - sqrt(diffuseColor.rgb))))); }
#endif
{ float n = kwBruit(vKwL * 620.) - .5, m = kwBruit(vKwL * vec3(38., 22., 38.)) - .5; diffuseColor.rgb *= 1. + kwV * (.10 * n * (1. - smoothstep(.3, 1.4, length(fwidth(vKwL * 620.)))) + .10 * m); }
#elif KW_GENRE == 2
{ float n = kwBruit(vKwL * vec3(420., 90., 420.)); diffuseColor.rgb *= mix(1., .72 + .62 * n, kwV * (1. - smoothstep(.4, 1.6, length(fwidth(vKwL.xz * 420.))))); }
#endif
`;
  /* le tressage prend son relief dans sa propre image : clair, il dépasse ; sombre, il rentre */
  const TRESSE = `
#if KW_GENRE == 4 && defined(USE_MAP)
{ vec2 px = 1. / vec2(textureSize(map, 0)), ux = dFdx(vMapUv), uy = dFdy(vMapUv); vec3 g = vec3(.333); float net = 1. - smoothstep(1., 3., max(length(ux / px), length(uy / px))), h = dot(texture2D(map, vMapUv).rgb, g), hx = dot(texture2D(map, vMapUv + ux).rgb, g) - h, hy = dot(texture2D(map, vMapUv + uy).rgb, g) - h; normal = kwBosse(normal, .0022 * kwV * net * hx, .0022 * kwV * net * hy); }
#endif
`;
  const FIN = `
{ vec3 wn = inverseTransformDirection(normal, viewMatrix); float o = clamp(kwAO * mix(1., kwAOs, kwV), .0001, 1.); /* au bord d'un triangle, l'interpolation peut passer sous zéro : sa puissance donnait des points noirs aux lèvres et aux yeux */
#if KW_GENRE == 1
  vec3 t = pow(vec3(o), vec3(.86, 1.02, 1.10));
#if NUM_DIR_LIGHTS > 0
  { /* à travers : oreilles, narines, doigts devant le soleil. La carte d'ombre dirait non (la chair se cache à elle-même), on prend donc la lampe nue */ vec3 L = directionalLights[0].direction; float a = dot(kwN0, L), e = clamp(vKwC.z * 1.25 - .06, 0., 1.), v = pow(clamp(dot(normalize(vViewPosition), -normalize(L + kwN0 * .35)), 0., 1.), 2.) + .25; reflectedLight.directDiffuse += kwV * kwJour * e * v * smoothstep(.1, -.5, a) * directionalLights[0].color * RECIPROCAL_PI * vec3(.62, .13, .045) * (.3 + diffuseColor.rgb); }
#endif
#elif KW_GENRE == 2
  vec3 t = vec3(mix(1., .38 + .62 * o, kwV));
  { /* le ciel aussi glisse sur le cheveu, en bande */ vec3 T_ = normalize(vKwT + 1e-5), H = normalize(normalize((viewMatrix * vec4(.0, 1., .0, 0.)).xyz) + normalize(vViewPosition)); float h = dot(normalize(T_ + normal * .06 * (kwBruit(vKwL * vec3(900., 260., 900.)) - .5) * 4.), H); reflectedLight.indirectSpecular += kwV * .07 * pow(max(0., 1. - h * h), 9.) * reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(.02)) * (.3 + .7 * o); }
#else
  vec3 t = vec3(o);
#endif
  reflectedLight.indirectDiffuse *= t; reflectedLight.indirectSpecular *= mix(1., o * o, kwV);
}
`;
  function programme(s, code) {
    const v = s.vertexShader, f = s.fragmentShader; s.vertexShader = 'uniform mat4 kwLocal;\n' + SOMMET_T + v.replace('#include <skinnormal_vertex>', '#include <skinnormal_vertex>' + SOMMET_N).replace('#include <project_vertex>', '#include <project_vertex>' + SOMMET_P);
    s.fragmentShader = '#define KW_GENRE ' + code + '\n' + f.replace('#include <common>', '#include <common>\n' + TETE).replace('reflectedLight.indirectDiffuse += s * vec3(.10', 'reflectedLight.indirectDiffuse += (1. - .75 * kwV) * s * vec3(.10').replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + LAMPE).replace('#include <color_fragment>', '#include <color_fragment>' + COULEUR).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>' + NORMALE).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + TRESSE)
      .replace('#include <lights_physical_fragment>', `{ float c = mix(vKwC.x, vKwC.y, kwCharge); kwAO = mix(1., c, kwV * ${code === 5 ? '.75' : code === 1 ? '.8' : '.92'}); kwAOs = kwContact(vKwM, inverseTransformDirection(kwN0, viewMatrix)); }\n${code === 5 ? 'roughnessFactor = mix(roughnessFactor, .09, kwV);\n' : ''}#include <lights_physical_fragment>`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>' + FIN); return s;
  }
  const LUS = new Map(); let table = null;
  async function lire(dossier, qui) {
    const cle = dossier + qui; if (!LUS.has(cle)) LUS.set(cle, (async () => { const va = async f => { const r = await fetch(dossier + f); if (!r.ok) throw new Error(f + ' : ' + r.status); return r; }; table = table || va('creux.json').then(r => r.json()).catch(e => { table = null; throw e; }); const [t, b] = await Promise.all([table, va(qui + '-creux.webp').then(r => r.blob())]), i = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); i.close(); const d = x.getImageData(0, 0, c.width, c.height).data; c.width = c.height = 0; return { liste: t[qui], d }; })().catch(e => { LUS.delete(cle); throw e; })); return LUS.get(cle);
  }
  /** @param o { THREE, racine (le modèle), os: { nom: Bone }, qui, dossier, taille (m), force 0..1, genre(nom), unite : longueur d'un mètre dans la scène (1 ; 0,001 quand elle compte en kilomètres), taille suit la même unité } */
  function poser(o) {
    const T = o.THREE, coupe = typeof location !== 'undefined' && /[?&]vivant=0/.test(location.search); let force = coupe ? 0 : o.force == null ? 1 : o.force, fini = false; const U = { kwV0: { value: force }, kwCoupe: { value: -1 }, kwUnite: { value: o.unite || 1 }, kwCharge: { value: 1 }, kwJour: { value: 1 }, kwA: { value: Array.from({ length: NB }, () => new T.Vector4(0, -99, 0, 0.001)) }, kwB: { value: Array.from({ length: NB }, () => new T.Vector3(0, -99, 0)) } }, p = new T.Vector3(), faits = [], k = (o.taille || 1.7) / 1.7;
    const V = { version: VERSION, coupe, get force() { return force; }, set force(x) { force = coupe ? 0 : Math.max(0, Math.min(1, +x || 0)); U.kwV0.value = force; }, /** comparaison : à gauche de cette colonne (en points de l'image dessinée), l'ancien rendu ; -1 pour rien */ set coupure(x) { U.kwCoupe.value = x == null ? -1 : x; }, set charge(b) { U.kwCharge.value = b ? 1 : 0; }, /** force du soleil sur la peau fine : 0 la nuit ou sous la pluie */ set jour(x) { U.kwJour.value = Math.max(0, +x || 0); }, matieres: () => faits.map(f => [f.mesh.name, f.genre]),
      maj() { if (!force) return; VOLUMES.forEach(([a, b, r], i) => { const A = o.os[a], B = b && o.os[b]; if (!A) return; A.getWorldPosition(p); if (a === 'head') p.y += 0.085 * k; U.kwA.value[i].set(p.x, p.y, p.z, r * k); if (B) B.getWorldPosition(p); U.kwB.value[i].copy(p); }); },
      retirer() { fini = true; for (const f of faits) { f.mat.onBeforeCompile = f.av; f.mat.customProgramCacheKey = f.cle; f.mat.needsUpdate = true; } faits.length = 0; } };
    V.pret = (o.qui ? lire(o.dossier || '', o.qui) : Promise.resolve(null)).catch(e => { console.warn('KwFX Vivant : creux', e); return null; }).then(R => {
      if (fini) return V; const vus = new Set(); o.racine.updateMatrixWorld(true);
      o.racine.traverse(m => { if (!m.isMesh || Array.isArray(m.material)) return; const t = m.material, g = (o.genre || genre)(t.name); if (g === 'rien' || !t.isMeshStandardMaterial) return; const G = m.geometry, n = G.attributes.position.count, l = R && R.liste && R.liste[m.name];
        const propre_ = G.attributes.kwCreux && G.userData.kwPropre !== false, c = propre_ ? null : new Uint8Array(n * 4), s = new Uint8Array(n * 4); if (propre_) { /* le modèle apporte ses propres creux (personne tirée au hasard) */ } else if (l && l[1] === n) for (let i = 0; i < n; i++) { const a = (l[0] + i) * 8; c[i * 4] = R.d[a]; c[i * 4 + 1] = R.d[a + 1]; c[i * 4 + 2] = R.d[a + 2]; s[i * 4] = R.d[a + 4]; s[i * 4 + 1] = R.d[a + 5]; s[i * 4 + 2] = R.d[a + 6]; } else { for (let i = 0; i < n; i++) { c[i * 4] = c[i * 4 + 1] = 255; s[i * 4] = s[i * 4 + 2] = 128; s[i * 4 + 1] = 255; } if (l) console.warn('KwFX Vivant : ' + m.name + ' a changé, refaire creux.py'); }
        if (!propre_) { G.setAttribute('kwCreux', new T.BufferAttribute(c, 4, true)); G.setAttribute('kwSens', new T.BufferAttribute(s, 4, true)); G.userData.kwPropre = false; }
        /* repère de la matière en mètres, collé au modèle : la trame ne nage pas quand il bouge */
        const w = { value: new T.Matrix4() }; { const S = new T.Vector3(); (m.isSkinnedMesh && m.skeleton.boneInverses[0] ? m.skeleton.boneInverses[0] : m.matrixWorld).decompose(new T.Vector3(), new T.Quaternion(), S); w.value.makeScale(S.x, S.y, S.z); }
        if (vus.has(t)) { const q = t.clone(); q.onBeforeCompile = t.userData.kwAv; if (t.userData.kwCle) q.customProgramCacheKey = t.userData.kwCle; m.material = q; } const mat = m.material, av = mat.onBeforeCompile, cle = mat.customProgramCacheKey, propre = Object.prototype.hasOwnProperty.call(mat, 'customProgramCacheKey') ? cle.call(mat) : ''; vus.add(mat); mat.userData.kwAv = av; mat.userData.kwCle = propre ? cle : null;
        mat.onBeforeCompile = (x, r) => { av.call(mat, x, r); Object.assign(x.uniforms, U, { kwLocal: w }); programme(x, CODES[g]); }; mat.customProgramCacheKey = () => propre + '|vivant-' + CODES[g]; mat.needsUpdate = true; faits.push({ mesh: m, mat, av, cle, genre: g }); });
      V.maj(); return V; });
    return V;
  }
  const API = { version: VERSION, poser, genre, volumes: () => VOLUMES.map(v => v.slice()), programme };
  const SAVOIR = { id: 'vivant', sujet: 'personnages : peau, cheveux, tissu et œil plus vrais', version: VERSION, date: '2026-12-27', moduleNom: 'kwelafe-fx-vivant.js',
    regles: ['Le DLSS 5 de NVIDIA demande une carte GeForce RTX et un jeu Windows : ne jamais promettre le vrai dans un navigateur ni sur iPad. KwFX Vivant vise les mêmes points par le calcul, sans réseau de neurones ; le dire.',
      'Ce qui trahit un personnage de jeu, c\'est d\'abord l\'absence d\'ombre là où deux choses se touchent (col, chapeau, bretelle, racine des cheveux) : la relever une fois sur le modèle, point par point, coûte presque rien à l\'écran.',
      'Un creux relevé bras écartés ne sait rien des bras qui bougent : ajouter une ombre calculée par os.',
      'Un cheveu brille en travers de son fil : il lui faut sa direction, relevée sur le modèle.',
      'La lumière traverse les oreilles, les narines et les doigts : il faut l\'épaisseur de la chair en chaque point.',
      'Un motif plus fin qu\'un pixel s\'efface avant de scintiller.', 'Refaire creux.py quand un modèle change : l\'ordre des points est celui du fichier.'] };
  { const g = typeof window !== 'undefined' ? window : globalThis; if (g.KwFX_SAVOIRS) { try { g.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } } }
  return API;
});
