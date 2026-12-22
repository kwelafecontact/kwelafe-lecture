/* La kour du labo Ombres : une kaz à lambrequins, un bâton d'un mètre et un pied de mangue, sous le vrai soleil de l'île.
   Rien n'est peint : la lampe est à la place que donne KwFX_OMBRES_ILE. Quand l'image est posée, elle change de place sur le disque du soleil
   à chaque image et les images s'additionnent : l'ombre est nette au pied, floue au loin, et le feuillage fait des ronds de soleil. */
const RAD = Math.PI / 180, IMAGES = 64, KC = [-2, 14.5, 16.5, 14.5];      /* la kour : centre et demi-largeurs, dans le repère de la kaz */
const GLSL_SOL = `varying vec3 vM; uniform vec2 uTour;
float kh(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float kn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(kh(i), kh(i + vec2(1, 0)), f.x), mix(kh(i + vec2(0, 1)), kh(i + vec2(1, 1)), f.x), f.y); }
/* rend la couleur, et le relief du sol en mètres */
vec4 kourSol(vec3 M){ vec2 p = M.xz, q = vec2(p.x*uTour.x - p.y*uTour.y, p.x*uTour.y + p.y*uTour.x); float px = max(length(fwidth(p)), 1e-5), n1 = kn(p*.35), n2 = kn(p*1.9 + 7.), n3 = kn(p*9.), n4 = kn(p*41.);
  vec2 e = (q - vec2(-2., 14.5))/vec2(16.5, 14.5); float bord = pow(pow(abs(e.x), 3.) + pow(abs(e.y), 3.), 1./3.) + (n2 - .5)*.10 + (n3 - .5)*.05, terre = 1. - smoothstep(.93, 1.03, bord);
  vec3 t = mix(vec3(.300, .185, .108), vec3(.450, .310, .195), n1*.55 + n2*.3 + n3*.15); t *= .88 + .24*n4;
  /* le balai coco laisse des arcs fins, un coup de bras après l'autre */
  vec2 g = p/1.25, c = floor(g); float arc = 0., fa = 1. - smoothstep(.004, .012, px); for (int j = 0; j < 2; j++){ vec2 k = c + float(j)*.5, o = (k + vec2(kh(k + 3.), kh(k + 8.)))*1.25 + vec2(-.9, 1.1); float d = length(p - o); arc += (sin(d*175. + n3*5. + kn(p*vec2(3., 3.) + k)*4.)*.5 + .5)*smoothstep(.2, .6, kn(p*2.3 + k*1.7)); } arc *= .5*fa; t *= .93 + .16*arc;
  /* petits cailloux de basalte et grains clairs */
  float ha = arc*.0011 + n3*.004 + n4*.0012; for (int j = 0; j < 2; j++){ float ec = j == 0 ? 19. : 47.; vec2 u = p*ec, i = floor(u), f = fract(u) - .5; float r = kh(i + float(j)*31.), d = length(f - (vec2(kh(i + 5.), kh(i + 9.)) - .5)*.5), w = (j == 0 ? .82 : .70); if (r > w){ float s = .10 + .22*kh(i + 13.), m = 1. - smoothstep(s*.7, s, d); m *= 1. - smoothstep(.15, .6, px*ec); t = mix(t, r > w + (1. - w)*.55 ? vec3(.10, .095, .09) : vec3(.42, .36, .29), m*.85); ha += m*sqrt(max(0., 1. - d*d/(s*s)))*s*.5/ec; } }
  vec3 h = mix(vec3(.105, .135, .030), vec3(.200, .215, .062), n1*.5 + n2*.5)*(.7 + .5*n3); ha = mix(n3*.03 + n4*.012, ha, terre); return vec4(mix(h, t, terre), ha); }
`;
export async function creerKour({ T3, r3, K, qualite, Sky, etat, dire }) {
  const EXPO = qualite ? 0.40 : 0.27, TX = window.KwFX_TEXTURES, { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), ld = new GLTFLoader();
  /* dans l'artefact, un .glb est relu depuis son .glb.json */
  const modele = u => new Promise((ok, ko) => ld.load(u, g => ok(g.scene), undefined, () => { fetch(u + '.json').then(r => r.json()).then(j => { const b = atob(j.glb), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); ld.parse(a.buffer, '', g => ok(g.scene), ko); }).catch(ko); }));
  const [gk, ga] = await Promise.all([modele('../kwfx-kaz-labo/blender/kaz-lambrequins.glb'), modele('kour.glb')]);
  const sc = new T3.Scene(), cam = new T3.PerspectiveCamera(40, 1.6, 0.05, 1600), lampes = [new T3.HemisphereLight('#cfe4ff', '#6b7a4c', 1.1), new T3.DirectionalLight('#fff0d8', 2.6)]; sc.background = new T3.Color('#9fc8ea'); sc.fog = new T3.Fog('#bcd6ea', 120, 700); sc.add(...lampes);
  const A = {}; ga.traverse(o => { if (o.name) A[o.name] = o; });
  function matiere(nom, o) { o = o || {}; const i = TX.generer(nom, { taille: qualite ? 256 : 128, graine: 974 }), t = TX.versTexture(T3, i), n = TX.normales(i, o.relief || 2.2), tn = new T3.DataTexture(new Uint8Array(n.data.buffer), n.w || i.w, n.h || i.h, T3.RGBAFormat); tn.wrapS = tn.wrapT = T3.RepeatWrapping; tn.magFilter = T3.LinearFilter; tn.minFilter = T3.LinearMipmapLinearFilter; tn.generateMipmaps = true; tn.needsUpdate = true; if (o.fois) { t.repeat.set(o.fois, o.fois); tn.repeat.set(o.fois, o.fois); } return new T3.MeshStandardMaterial({ map: t, normalMap: tn, roughness: o.rug == null ? 0.9 : o.rug, color: o.teinte || '#ffffff' }); }

  /* ---- la kaz et son jardin tournent ensemble : on choisit de quel côté regarde la varangue ---- */
  const gK = new T3.Group(); gK.add(gk); sc.add(gK);
  ['jardin', 'vie', 'poulailler', 'anim_chaise', 'anim_hamac'].forEach(n => { const o = gk.getObjectByName(n); if (o) o.visible = false; }); gk.traverse(o => { if (/^anim_/.test(o.name)) o.visible = false; });
  /* les couleurs de la kaz restent celles du modèle ; on y ajoute le grain du bois peint, la tôle et la pierre */
  const MAT = { kw_mur: ['bois-peint-blanc', '#f3cf72', 1.2, 0.8], kw_boiserie: ['bois-peint-blanc', '#fffaf0', 1.2, 0.7], kw_toit: ['tole-rouge', '#ffffff', 1.0, 0.5], kw_pierre: ['mur-basalte', '#e8e4de', 1.1, 0.95], kw_bois: ['enduit-chaux', '#a8503a', 0.7, 0.42], kw_volet: ['bois-peint-vert', '#d8efd8', 1.0, 0.7], kw_porte: ['bois-peint-blanc', '#8a5a38', 1.0, 0.6] }, faites = {};
  const kaz = gk.getObjectByName('KAZ'); kaz.traverse(o => { if (!o.isMesh) return; const n = o.material.name, v = /vitre/.test(n), d = MAT[n]; o.castShadow = !v; o.receiveShadow = true; if (!d) return; faites[n] = faites[n] || matiere(d[0], { teinte: d[1], rug: d[3], relief: n === 'kw_toit' ? 4 : 1.6, fois: d[2] }); o.material = faites[n];
    const g = o.geometry, p = g.attributes.position, q = g.attributes.normal, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.abs(q.getX(i)), h = Math.abs(q.getY(i)), c = Math.abs(q.getZ(i)); if (n === 'kw_toit') { uv[2 * i] = c >= a ? x : z; uv[2 * i + 1] = c >= a ? z * 1.2 : x * 1.2; } else if (h > a && h > c) { uv[2 * i] = z; uv[2 * i + 1] = x; } else { uv[2 * i] = a > c ? z : x; uv[2 * i + 1] = y; } if (n === 'kw_mur' || n === 'kw_boiserie' || n === 'kw_volet' || n === 'kw_porte') { const t = uv[2 * i]; uv[2 * i] = uv[2 * i + 1]; uv[2 * i + 1] = t; } } g.setAttribute('uv', new T3.BufferAttribute(uv, 2)); });

  /* ---- le pied de mangue ---- */
  const gA = new T3.Group(); gK.add(gA); const P = JSON.parse(A.mangue_places.userData.bouquets), J = JSON.parse(A.mangue_places.userData.jeunes), FR = JSON.parse(A.mangue_places.userData.fruits), garde = qualite ? 1 : 0.55;
  const bois = new T3.Mesh(A.mangue_bois.geometry, matiere('ecorce', { teinte: '#ffffff', relief: 3 })); bois.material.color.setRGB(2.3, 2.2, 2.1); { const u = bois.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * 0.55, u.getX(i) * 1.6); u.needsUpdate = true; }; bois.castShadow = bois.receiveShadow = true; gA.add(bois);
  /* une feuille laisse passer un peu de soleil : vue à contre-jour, elle s'allume en vert clair */
  function feuillage(coul, passe) {
    const m = new T3.MeshStandardMaterial({ vertexColors: true, side: T3.DoubleSide, roughness: 0.5, color: coul, envMapIntensity: 0.35 });
    m.onBeforeCompile = s => { s.uniforms.uPasse = { value: new T3.Color(...passe) }; s.fragmentShader = 'uniform vec3 uPasse;\n' + s.fragmentShader.replace('#include <lights_fragment_begin>', T3.ShaderChunk.lights_fragment_begin.replace(/(directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*;)/, '$1\n reflectedLight.directDiffuse += directLight.color * max(dot(-normal, directLight.direction), 0.) * diffuseColor.rgb * uPasse;')); }; return m;
  }
  function semer(geo, mat, L, part, ombre) { const n = Math.round(L.length * part), me = new T3.InstancedMesh(geo, mat, n), M = new T3.Matrix4(), q = new T3.Quaternion(), p = new T3.Vector3(), s = new T3.Vector3(), c = new T3.Color(); for (let i = 0; i < n; i++) { const a = L[i]; M.compose(p.set(a[0], a[1], a[2]), q.set(a[3], a[4], a[5], a[6]), s.setScalar(a[7])); me.setMatrixAt(i, M); const t = 0.82 + 0.36 * ((i * 0.6180339) % 1); me.setColorAt(i, c.setRGB(t * (0.96 + 0.1 * ((i * 0.382) % 1)), t, t * 0.95)); } me.castShadow = ombre !== false; me.receiveShadow = true; me.frustumCulled = false; gA.add(me); return me; }
  semer(A.mangue_bouquet.geometry, feuillage('#ffffff', [0.9, 1.25, 0.35]), P, garde); semer(A.mangue_jeune.geometry, feuillage('#ffffff', [1.0, 0.7, 0.35]), J, 1); semer(A.mangue_fruit.geometry, new T3.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }), FR, 1);
  /* sous l'arbre : la terre nue, des feuilles sèches */
  { const S = [], h = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); }; for (let i = 0; i < 420; i++) { const a = i * 2.39996323, r = 0.5 + 4.6 * Math.sqrt((i + 0.5) / 420) * (0.8 + 0.35 * h(i)), t = h(i + 900) * 6.283; S.push([Math.cos(a) * r, 0.004, Math.sin(a) * r, 0.06 * (h(i + 50) - 0.5), Math.sin(t / 2), 0.05 * (h(i + 70) - 0.5), Math.cos(t / 2), 0.7 + 0.5 * h(i + 300)]); } semer(A.feuille_seche.geometry, new T3.MeshStandardMaterial({ vertexColors: true, side: T3.DoubleSide, roughness: 0.9 }), S, 1); }
  /* ---- le sol : la kour de terre battue, balayée au balai coco, et l'herbe autour ---- */
  const uKour = { uTour: { value: new T3.Vector2(1, 0) } }, mS = new T3.MeshStandardMaterial({ color: '#ffffff', roughness: 1, envMapIntensity: 0.7 });
  mS.onBeforeCompile = s => { s.uniforms.uTour = uKour.uTour; s.vertexShader = 'varying vec3 vM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vM = (modelMatrix*vec4(position, 1.)).xyz;'); s.fragmentShader = GLSL_SOL + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n vec4 kS = kourSol(vM); diffuseColor.rgb = kS.rgb;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float de = dot(dx, r1), pr = 1. - smoothstep(3., 16., length(vViewPosition)); normal = normalize(abs(de)*normal - sign(de)*(dFdx(kS.a)*r1 + dFdy(kS.a)*r2)*pr); }'); };
  { const g = new T3.CircleGeometry(900, 96); g.rotateX(-Math.PI / 2); const m = new T3.Mesh(g, mS); m.receiveShadow = true; m.name = 'sol'; sc.add(m); }
  { const S = [], N = [1200, 5200, 9000][qualite], h = i => { const x = Math.sin(i * 91.7 + 1.3) * 43758.5453; return x - Math.floor(x); }; for (let i = 0; S.length < N && i < N * 6; i++) { const a = h(i) * 6.2832, r = Math.pow(h(i + 0.5), 0.6) * 30, x = KC[0] + Math.cos(a) * (r + 1) * KC[2] / 15, z = KC[1] + Math.sin(a) * (r + 1) * KC[3] / 15; if (r < 13.6 + 2 * h(i + 0.25) || (Math.abs(x) < 6.4 && z < 8.3 && z > -5.2)) continue; const t = h(i + 0.75) * 3.14; S.push([x, -0.005, z, 0, Math.sin(t), 0, Math.cos(t), 0.75 + 0.9 * h(i + 0.1)]); } const ga2 = gA; const me = semer(A.touffe.geometry, new T3.MeshStandardMaterial({ vertexColors: true, side: T3.DoubleSide, roughness: 0.9, color: '#f2efd2' }), S, 1, false); ga2.remove(me); gK.add(me); }
  /* une haie basse ferme la kour derrière */
  if (qualite) { const S = [], h = i => { const x = Math.sin(i * 53.3 + 2.1) * 43758.5453; return x - Math.floor(x); }, N = qualite > 1 ? 2200 : 1300; for (let i = 0; i < N; i++) { const a = h(i) * 6.2832, k = 1.24 + 0.09 * h(i + 0.3), ca = Math.cos(a), sa = Math.sin(a), e = Math.pow(Math.pow(Math.abs(ca), 3) + Math.pow(Math.abs(sa), 3), -1 / 3), x = KC[0] + ca * e * KC[2] * k, z = KC[1] + sa * e * KC[3] * k, y = 0.15 + 1.5 * h(i + 0.6) * (0.75 + 0.35 * Math.sin(a * 11)); if (Math.abs(x) < 7 && z < 9) continue; const t = h(i + 0.8) * 6.28; S.push([x, y, z, 0.25 * (h(i + 0.2) - 0.5), Math.sin(t / 2), 0.25 * (h(i + 0.4) - 0.5), Math.cos(t / 2), 1.7 + 1.1 * h(i + 0.9)]); } const f = feuillage('#ffffff', [0.9, 1.2, 0.35]); f.color.setRGB(0.95, 1.0, 0.85); const me = semer(A.mangue_bouquet.geometry, f, S, 1, false); gA.remove(me); gK.add(me); me.name = 'haie'; }
  /* ---- la ligne des montagnes, celle du lieu choisi : le soleil passe vraiment derrière ---- */
  let monts = null, montsDe = '';
  function relief(l) {
    if (montsDe === l.id) return; montsDe = l.id; if (monts) { sc.remove(monts); monts.geometry.dispose(); } const N = 720, H = 14, v = [], c = [], ix = [], br = (a, f) => Math.sin(a * f) * 0.5 + Math.sin(a * f * 2 + 1.7) * 0.3 + Math.sin(a * f * 5 + 0.6) * 0.2;
    for (let i = 0; i <= N; i++) { const a = i / N * 360, m = Math.max(0, K.masque(l, a)); for (let k = 0; k <= H; k++) { const t = k / H, d = 520 + 260 * t + 46 * (1 - t * 0.7) * br(a * RAD, 23 + k) * Math.min(1, m / 4), y = Math.tan(m * t * RAD) * d; v.push(Math.sin(a * RAD) * d, y - 0.02, -Math.cos(a * RAD) * d); const g = 0.75 + 0.35 * br(a * RAD + t, 61), r = Math.max(0, br(a * RAD * 3 + t * 2, 47)) * 0.5 * Math.min(1, m / 8); c.push((0.060 + 0.07 * r) * g, (0.095 + 0.02 * r) * g, (0.038 + 0.045 * r) * g); if (i && k) { const p = i * (H + 1) + k; ix.push(p, p - 1, p - H - 2, p, p - H - 2, p - H - 1); } } }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(v, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); monts = new T3.Mesh(g, new T3.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T3.DoubleSide, envMapIntensity: 0.6 })); monts.frustumCulled = false; monts.name = 'montagnes'; sc.add(monts);
  }
  const banc = new T3.Mesh(A.banc.geometry, matiere('bois-peint-blanc', { rug: 0.85, teinte: '#b08a63' })); banc.castShadow = banc.receiveShadow = true; banc.position.set(1.9, 0, 1.6); banc.rotation.y = -0.9; gA.add(banc);

  /* ---- le bâton : son rond de terre, l'ombre d'heure en heure marquée par des galets ---- */
  const gB = new T3.Group(); sc.add(gB);
  const baton = new T3.Mesh(A.baton.geometry, new T3.MeshStandardMaterial({ color: A.baton.material.color.clone(), roughness: 0.55 })); baton.castShadow = baton.receiveShadow = true; gB.add(baton);
  const mg = matiere('basalte', { rug: 0.6, fois: 0.4, teinte: '#d9d5d2' }), galets = [0, 1, 2].map(i => A['galet_' + i].geometry), gG = new T3.Group(), gT = new T3.Group(); gB.add(gG, gT); let heures = [];
  /* un trait de craie : un ruban de deux centimètres posé sur la terre */
  function trait(pts, coul, larg, fort) { const n = pts.length; if (n < 2) return null; const v = [], ix = []; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, w = larg / 2; v.push(pts[i][0] - dz / l * w, 0, pts[i][1] + dx / l * w, pts[i][0] + dz / l * w, 0, pts[i][1] - dx / l * w); if (i) ix.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i); } const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new T3.MeshStandardMaterial({ color: coul, roughness: 1, transparent: true, opacity: fort, depthWrite: false, side: T3.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); m.onBeforeCompile = s => { s.vertexShader = 'varying vec2 vT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vT = position.xz;'); s.fragmentShader = 'varying vec2 vT; float th(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }\n' + s.fragmentShader.replace('#include <map_fragment>', ' diffuseColor.a *= .55 + .45*step(.28, th(floor(vT*260.)));'); }; const me = new T3.Mesh(g, m); me.position.y = 0.007; me.receiveShadow = true; me.renderOrder = 2; return me; }
  const CRAIE = [[6, 21, '#a9d2ff'], [9, 22, '#ffeab8'], [12, 22, '#ffc08e']], RMAX = 4.4;
  function jour(q, l) {
    [gT, gG].forEach(g => { g.children.slice().forEach(m => { if (g === gT) { m.geometry.dispose(); m.material.dispose(); } g.remove(m); }); }); heures = []; relief(l); lieuK = l; const li = { lat: l.lat, lon: l.lon }, tr = (m, j) => K.trace(1, { annee: q.annee, mois: m, jour: j, lat: li.lat, lon: li.lon }, RMAX).map(p => [p.est, p.sud]);
    CRAIE.forEach(([m, j, c]) => { const t = trait(tr(m, j), c, 0.012, 0.6); if (t) gT.add(t); }); const t = trait(tr(q.mois, q.jour), '#ffffff', 0.014, 0.95); if (t) gT.add(t);
    for (let h = 6; h <= 18; h++) { const s = K.soleil(Object.assign({}, q, { heure: h }, li)), b = K.baton(1, s); if (!b || b.longueur > RMAX) continue; const g = new T3.Mesh(galets[h % 3], mg); g.position.set(b.est, 0.004, b.sud); g.rotation.y = h * 2.39996; g.scale.setScalar(0.72); g.castShadow = g.receiveShadow = true; gG.add(g); heures.push({ heure: h, p: g.position }); }
    neuf = true;
  }

  /* ---- la lumière ---- */
  let R = null; const nomProfil = qualite >= 2 ? 'haut' : qualite === 1 ? 'moyen' : 'bas';
  if (window.KwFX_CHAINE && Sky && new URLSearchParams(location.search).get('chaine') !== '0') R = KwFX_CHAINE.creer({ THREE: T3, renderer: r3, scene: sc, camera: cam, Sky, heure: 10, lumieres: lampes, rayon: 14, carte: [1024, 2048, 4096][qualite], biaisNormal: 0.012, sol: false, brume: [120, 900], nuages: 0, exposition: EXPO, vouteForce: 0.6, adaptatif: false, profil: nomProfil, image: { taa: qualite > 0, net: 0, flou: 0, rayons: 0, bloom: 0.22 } });
  /* la terre éclairée renvoie une lumière chaude sous les toits et sous les feuilles : sans elle, l'ombre serait bleu nuit */
  const renvoi = new T3.HemisphereLight('#fff3e0', '#e0b48c', 0); renvoi.name = 'renvoi'; sc.add(renvoi);
  const lampe = R ? R.soleil : lampes[1]; if (!R) { lampe.castShadow = true; lampe.shadow.mapSize.set(2048, 2048); }
  const pose = K.poseLongue({ images: IMAGES }), VUES = {
    /* œil et cible : repère de la kour (elle tourne avec la kaz), sauf la vue du bâton, qui regarde toujours le nord */
    kour: { de: () => { const b = gB.position; return [[b.x + 0.85, 1.62, b.z + 3.0], [b.x - 0.05, 0.33, b.z - 0.2]]; }, ombre: () => [gB.position, 5.2], fov: 46 },
    varangue: { local: [[-4.2, 2.66, 5.15], [1.9, 0.92, 4.85]], ombre: () => [monde([0, 1.2, 4.6]), 7.5], fov: 58 },
    arbre: { arbre: [[2.9, 1.65, 6.4], [-0.3, 0.75, -0.6]], ombre: () => [new T3.Vector3().setFromMatrixPosition(gA.matrixWorld), 7.6], fov: 52 }
  };
  let lieuK = null, vueE = 'kour', neuf = true, rang = 0, der = new T3.Vector3(), images = 0, ctrl = null, angle = 0;
  const monde = p => gK.localToWorld(new T3.Vector3(...p));
  function cadrer() { const v = VUES[vueE], o = v.ombre(); if (R) R.cadrer([o[0].x, o[0].y, o[0].z], o[1]); neuf = true; }
  function vue(n) { vueE = VUES[n] ? n : 'kour'; const v = VUES[vueE], k = cam.aspect < 1 ? Math.min(1.7, 1 / cam.aspect) : 1; let e, c; if (v.de) { [e, c] = v.de(); e = new T3.Vector3(...e); c = new T3.Vector3(...c); } else if (v.local) { e = monde(v.local[0]); c = monde(v.local[1]); } else { e = gA.localToWorld(new T3.Vector3(...v.arbre[0])); c = gA.localToWorld(new T3.Vector3(...v.arbre[1])); } e.sub(c).multiplyScalar(k).add(c); cam.fov = v.fov; cam.updateProjectionMatrix(); cam.position.copy(e); if (ctrl) { ctrl.target.copy(c); ctrl.update(); } else cam.lookAt(c); cadrer(); }
  /* la varangue (devant la kaz, vers +z) regarde la direction demandée : 0 nord, 90 est */
  function facade(a) { angle = a; gK.rotation.y = Math.PI - a * RAD; uKour.uTour.value.set(Math.cos(gK.rotation.y), Math.sin(gK.rotation.y)); gA.position.set(PLACE.arbre[0], 0, PLACE.arbre[1]); gK.updateMatrixWorld(true); const b = monde([PLACE.baton[0], 0, PLACE.baton[1]]); gB.position.set(b.x, 0, b.z); gB.updateMatrixWorld(true); if (ctrl) vue(vueE); else cadrer(); }
  const PLACE = { arbre: [-13, 22], baton: [9, 22] };

  function dessiner(dt, s, calme) {
    const d = s.direction, bouge = der.distanceToSquared(new T3.Vector3(...d)) > 1e-9; if (ctrl) ctrl.update();
    if (R) {
      if (bouge) { R.regler({ soleil: { direction: [d[0], Math.max(d[1], -0.1), d[2]] }, exposition: EXPO * (1 + 0.7 * (1 - Math.min(1, Math.max(0, s.elevation / 25)))) }); neuf = true; } const C = R.cinema;
      const posee = C && qualite > 0 && calme > 1 && !bouge; if (!posee) rang = 0; else if (rang === 0) { if (C.reprendre) C.reprendre(); }
      if (C && (neuf || posee !== etatPose)) { C.regler(posee ? { taaBoite: 99, taaPoids: 0.985 } : { taaBoite: 1.25, taaPoids: 0.9 }); etatPose = posee; } neuf = false;
      if (posee && rang >= IMAGES) { R.rendre(); images++; return; }
      const t = lampe.target.position, L = lampe.position.distanceTo(t), q = posee ? pose.direction(s, rang) : d; if (bouge) renvoi.intensity = R ? 1.0 * Math.min(1, s.lumiere.sol / 90) + 0.08 : 0; if (bouge && lieuK) { const c = Math.min(1, Math.max(0, (s.elevation - K.masque(lieuK, s.azimut) + 0.2666) / 0.533)); lampe.intensity *= c * c * (3 - 2 * c); } if (s.elevation > 0.2) lampe.position.set(t.x + q[0] * L, t.y + q[1] * L, t.z + q[2] * L); lampe.shadow.radius = posee ? 1 : 2.5; lampe.updateMatrixWorld(); lampe.shadow.needsUpdate = true; if (posee) rang++; R.maj(dt); R.rendre();
    } else { lampe.position.set(d[0] * 40, d[1] * 40, d[2] * 40); r3.render(sc, cam); }
    der.set(...d); images++;
  }
  let etatPose = null;
  /* les heures écrites près des galets */
  function etiquettes() { return vueE === 'kour' ? heures.map(h => ({ texte: h.heure + ' h', p: new T3.Vector3().copy(h.p).add(gB.position).setY(0.06) })) : []; }
  function taille(a) { cam.aspect = a; cam.updateProjectionMatrix(); neuf = true; }
  facade(0);
  return { scene: sc, camera: cam, chaine: () => R, vue, facade, jour, dessiner, etiquettes, taille, controles(c) { ctrl = c; }, reprendre() { rang = 0; neuf = true; }, objets: { kaz: gk, groupe: gK, arbre: gA, baton: gB }, place(p) { Object.assign(PLACE, p); facade(angle); }, etat: () => ({ vue: vueE, facade: angle, images, pose: rang, profil: R ? R.etat().profil : null, taa: R && R.cinema ? R.cinema.etat().taaImages : 0, bouquets: P.length + J.length }), IMAGES };
}
