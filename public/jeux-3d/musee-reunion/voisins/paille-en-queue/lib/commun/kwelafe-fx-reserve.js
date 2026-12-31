/*!
 * KwFX Réserve v1.5 : les mêmes fruits, légumes, plantes et animaux dans tous les labos (et bientôt tous les jeux) (23 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Avant, chaque labo dessinait sa tomate (une boule rouge) ou son paille-en-queue (trois boîtes blanches). Maintenant une tomate est celle du Potager péi, un paille-en-queue
 * celui du Bestiaire, à leur vraie taille, partout. La réserve ne modèle rien : jeux/commun/reserve/ est recopié des modèles Blender du Directeur par outils/reserve/fabriquer.cjs.
 *
 *   const R = KwFX_RESERVE.creer({ THREE, GLTFLoader, base: '../commun/reserve/' });      // charge catalogue.js avant, ou catalogue: {...}
 *   const t = await R.piece('tomate');                    // t.info.taille en mètres, t.matiere, t.geometrie({ mur: .6, leger: true })  (mur 0 vert .. 1 mûr)
 *   scene.add(t.maille({ echelle: 10 }));                 // un seul fruit
 *   KwFX_RESERVE.disposer(12, { rx: .8, rz: .5, taille: [.6, .7, .6] })      // des places sans que rien ne se traverse (angle d'or, puis on empile)
 *   const o = await R.animal('paille-en-queue');  scene.add(o.objet);  o.geste('battement', .3);  o.maj(dt);      // les gestes du Bestiaire, sans son cerveau
 *
 *   const p = await R.animal('poule-rousse');  p.marcher(.4);  p.maj(dt);      // la poule de la Basse-cour ; elle avance à .4 m/s, la page la déplace, le pied posé ne glisse pas
 *
 *   const c = await R.coupe('avocat');  scene.add(c.objet({ echelle: 10 }));      // le même fruit ouvert en deux, la face vers le haut (R.coupables() : ceux qui ont un intérieur)
 *
 *   const q = await R.plante('letchi');  scene.add(q.objet());      // la plante entière, celle du labo : vraies feuilles, deux finesses selon la distance (q.info.haut, q.info.rayon en mètres)
 *   const f = await R.foret(5000);  scene.add(f.objet);  f.poser([[x, y, z, 'filao', taille, tour], ...]);      // vues de loin : une photo par plante, en une seule fois
 *
 *   const p = await R.paysage({ scene, especes: ['letchi', 'vacoa'], graine: 1, libre: (x, z) => distance au sentier, photos: '../commun/arbres-loin/reserve/', renderer });
 *   p.maj(camera, dt, { soleil: [x, y, z], vent: 1 });      // tout un pays sans fin : vraies plantes de près, leurs photos au loin (KwFX_PLANTES_LOIN) ; aucune n'en touche une autre
 *
 * Pour un animal qui pense, chasse et se pose : KwFX_BESTIAIRE ; pour une vraie basse-cour : KwFX_BASSE_COUR. Ici, ce sont les bêtes d'un décor. Pour une plante qui pousse : KwFX_POTAGER ou KwFX_PLANTES.
 * Unités : le mètre, haut = +Y, avant d'un animal = +Z. Mesuré dans Chromium (rendu logiciel) seulement, non testé sur iPhone ni iPad.
 */
(function (global) {
  'use strict';
  if (global.KwFX_RESERVE) return;
  var VERSION = '1.5', OR = 2.399963229728653;
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hach(n, g) { var x = Math.sin(n * 127.1 + (g || 0) * 311.7) * 43758.5453; return x - Math.floor(x); }
  /* couleur d'un fruit selon sa maturité (0 vert, 1 mûr, au-delà trop mûr) : le dégradé de la fiche du Potager, en lumière linéaire */
  function teinte(l, m) { if (!l || !l.length) return [1, 1, 1]; if (m <= l[0][0]) return l[0].slice(1); for (var i = 1; i < l.length; i++) if (m <= l[i][0]) { var a = l[i - 1], b = l[i], t = (m - a[0]) / (b[0] - a[0] || 1); return [1, 2, 3].map(function (k) { return a[k] + (b[k] - a[k]) * t; }); } return l[l.length - 1].slice(1); }
  /* Des places pour n objets dans un ovale rx × rz : l'angle d'or les écarte, puis chacun descend jusqu'à toucher ce qui est dessous. Rien ne se traverse, et le tas grandit par le haut.
   * o : { x, y, z, rx, rz, taille: [l, h, p], pose: 'couche' | 'debout', graine, creux (un bol : le bord est plus haut que le fond) } */
  function disposer(n, o) {
    var L = o.taille, r = (L[0] + L[2]) / 4, h = L[1] / 2, long = L[0] > L[2] * 1.7, res = [], g = o.graine || 1, rx = Math.max(1e-6, o.rx - r * .55), rz = Math.max(1e-6, o.rz - r * .55), tour = Math.max(1, Math.floor(Math.PI * o.rx * o.rz / (Math.PI * r * r) * .72));
    for (var i = 0; i < n; i++) {
      var j = i % tour, et = Math.floor(i / tour), u = Math.sqrt((j + .5) / Math.min(n, tour)) * (1 - et * .16), a = j * OR + g * 1.7 + et * 1.1, x = Math.cos(a) * u * rx, z = Math.sin(a) * u * rz, s = .92 + .16 * hach(i, g), y = h * s + (o.creux ? o.creux * u * u : 0), cap = long ? a * .5 + (hach(i, g + 3) - .5) * 1.4 : hach(i, g + 3) * 6.283, pente = 0;
      for (var k = 0; k < res.length; k++) { var q = res[k], dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), m = (r * s + q.r) * (long ? .62 : .96); if (d < m) { var haut = q.y + (h * s + q.h) * Math.sqrt(1 - d * d / (m * m)); if (haut > y) { y = haut; pente = .12 + .25 * hach(i, g + 5); } } }
      res.push({ x: x, y: y, z: z, s: s, r: r * s, h: h * s, cap: cap, penche: o.pose === 'couche' ? (hach(i, g + 7) - .5) * .2 + pente * .5 : (hach(i, g + 7) - .5) * .7 + pente, roule: o.pose === 'couche' ? (hach(i, g + 9) - .5) * .9 : (hach(i, g + 9) - .5) * .6 });
    }
    return res.map(function (q) { return { p: [(o.x || 0) + q.x, (o.y || 0) + q.y, (o.z || 0) + q.z], s: q.s, cap: q.cap, penche: q.penche, roule: q.roule }; });
  }
  /* Une poule qui vit sa vie dans un coin de cour : elle fait un bout de chemin en rond, s'arrête, picore, gratte, repart. Rend { x, z, cap } autour de sa place (mètres, avant = cap). */
  function promenade(i, t, r) { r = r || .32; var C = 13, W = 3.6, u = t / C + i * .381966, n = Math.floor(u), f = (u - n) * C, k = borne(f / W, 0, 1), s = k * k * (3 - 2 * k), sens = i % 2 ? -1 : 1, a = (n + s) * 2.4 * sens + i * OR; return { x: Math.cos(a) * r, z: Math.sin(a) * r, cap: Math.atan2(-Math.sin(a) * sens, Math.cos(a) * sens) }; }
  function lire(o, url) {      // un .glb ; là où il n'est pas servi (artefact), le même en texte : <fichier>.glb.json
    function analyser(b) { return new Promise(function (ok, ko) { new o.GLTFLoader().parse(b, '', ok, ko); }); }
    function texte(j) { var b = atob(j.glb), n = b.length, t = new Uint8Array(n); for (var i = 0; i < n; i++) t[i] = b.charCodeAt(i); if (t[0] === 31 && t[1] === 139) return new Response(new Blob([t]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); return t.buffer; }
    function repli() { return fetch(url + '.json').then(function (r) { if (!r.ok) throw new Error('introuvable : ' + url); return r.json(); }).then(texte); }
    return (lire.texte ? repli() : fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).then(function (b) { if (new DataView(b).getUint32(0, true) !== 0x46546C67) throw new Error(url); return b; }).catch(function () { return repli().then(function (b) { lire.texte = true; return b; }); })).then(analyser);
  }
  /* copie d'un modèle à os : chaque bête a son squelette, les formes et les images sont partagées */
  function copier(src) { var d = src.clone(true), A = [], B = [], m = new Map(); src.traverse(function (x) { A.push(x); }); d.traverse(function (x) { B.push(x); }); A.forEach(function (x, i) { m.set(x, B[i]); }); A.forEach(function (x, i) { if (x.isSkinnedMesh) { var s = x.skeleton.clone(); s.bones = x.skeleton.bones.map(function (b) { return m.get(b); }); B[i].bind(s, x.bindMatrix); } }); return d; }

  /* Un vrai coup de couteau dans une forme : garde ce qui est sous le plan (point o, normale n), coupe net les triangles traversés. seul : ne garder que le morceau le plus proche de o (une banane de la main). */
  function trancher(T, g, o, n, seul) {
    var A = g.attributes, noms = Object.keys(A), ix = g.index, N = ix ? ix.count : A.position.count, S = {}, P = A.position, garde = null, i, k; noms.forEach(function (a) { S[a] = []; });
    function dist(v) { return (P.getX(v) - o[0]) * n[0] + (P.getY(v) - o[1]) * n[1] + (P.getZ(v) - o[2]) * n[2]; }
    if (seul) {      // les morceaux séparés : points au même endroit réunis, puis triangles
      var cle = new Map(), pere = [], de = []; var chef = function (x) { while (pere[x] !== x) x = pere[x] = pere[pere[x]]; return x; };
      for (i = 0; i < P.count; i++) { var q = Math.round(P.getX(i) * 2e4) + ',' + Math.round(P.getY(i) * 2e4) + ',' + Math.round(P.getZ(i) * 2e4); if (!cle.has(q)) { cle.set(q, pere.length); pere.push(pere.length); } de[i] = cle.get(q); }
      for (i = 0; i < N; i += 3) { var c0 = de[ix ? ix.getX(i) : i]; for (k = 1; k < 3; k++) pere[chef(de[ix ? ix.getX(i + k) : i + k])] = chef(c0); }
      var M = new Map(); for (i = 0; i < P.count; i++) { var h = chef(de[i]), m = M.get(h) || [0, 0, 0, 0]; m[0] += P.getX(i); m[1] += P.getY(i); m[2] += P.getZ(i); m[3]++; M.set(h, m); }
      var mieux = 1e9, elu = -1; M.forEach(function (m, h) { if (m[3] < 60) return; var d = Math.hypot(m[0] / m[3] - o[0], m[1] / m[3] - o[1], m[2] / m[3] - o[2]); if (d < mieux) { mieux = d; elu = h; } }); garde = function (v) { return chef(de[v]) === elu; };
    }
    function met(a, b, t) { noms.forEach(function (x) { var B = A[x]; for (var c = 0; c < B.itemSize; c++) { var u = B.getComponent(a, c); S[x].push(b < 0 ? u : u + (B.getComponent(b, c) - u) * t); } }); }
    for (i = 0; i < N; i += 3) {
      var v = [0, 1, 2].map(function (j) { return ix ? ix.getX(i + j) : i + j; }); if (garde && !garde(v[0])) continue; var d = v.map(dist), L = [];
      for (k = 0; k < 3; k++) { var e = (k + 1) % 3; if (d[k] <= 0) L.push([v[k], -1, 0]); if ((d[k] <= 0) !== (d[e] <= 0)) L.push([v[k], v[e], d[k] / (d[k] - d[e])]); }
      for (k = 2; k < L.length; k++) [L[0], L[k - 1], L[k]].forEach(function (p) { met(p[0], p[1], p[2]); });
    }
    var G = new T.BufferGeometry(); noms.forEach(function (x) { G.setAttribute(x, new T.Float32BufferAttribute(S[x], A[x].itemSize)); }); return G;
  }

  function creer(o) {
    var T = o.THREE, C = o.catalogue || global.KwReserveCatalogue || { vivres: {}, animaux: {} }, base = o.base || 'reserve/', piecesC = {}, animauxC = {};
    function piece(id) {
      var I = C.vivres[id]; if (!I) return Promise.reject(new Error('la réserve n\'a pas : ' + id)); if (piecesC[id]) return piecesC[id];
      return piecesC[id] = lire(o, base + I.fichier).then(function (g) {
        var h = g.scene.getObjectByName('piece'), b = g.scene.getObjectByName('leger') || h, m0 = h.material, m = m0, geos = {};
        if (I.vernis) { m = new T.MeshPhysicalMaterial({ map: m0.map, normalMap: m0.normalMap, vertexColors: true, roughness: m0.roughness, metalness: 0, side: m0.side, clearcoat: I.vernis, clearcoatRoughness: .16 }); m.normalScale.copy(m0.normalScale); } m.name = 'réserve ' + id; [m.map, m.normalMap].forEach(function (t) { if (t) t.anisotropy = 4; });
        function socle(me) { me.updateWorldMatrix(true, false); var q = me.geometry.clone(); q.applyMatrix4(me.matrixWorld); return q; } var G = { h: socle(h), b: null }; G.b = b === h ? G.h : socle(b);
        function geometrie(p) {
          p = p || {}; var mur = I.couleurs ? Math.round(borne(p.mur == null ? (I.mur == null ? 1 : I.mur) : p.mur, 0, 1.4) * 14) / 14 : 0, k = (p.leger ? 'b' : 'h') + mur; if (geos[k]) return geos[k];
          var s = G[p.leger ? 'b' : 'h'], q = new T.BufferGeometry(), c = s.attributes.color, n = c.count, t = teinte(I.couleurs, mur), A = new Float32Array(n * 3); ['position', 'normal', 'uv'].forEach(function (a) { q.setAttribute(a, s.attributes[a]); }); q.setIndex(s.index);
          for (var i = 0; i < n; i++) { var pig = I.couleurs ? c.getW(i) : 0, v = [c.getX(i), c.getY(i), c.getZ(i)]; for (var a = 0; a < 3; a++) A[i * 3 + a] = v[a] * (1 - pig + pig * t[a]); } q.setAttribute('color', new T.BufferAttribute(A, 3)); s.computeBoundingSphere(); q.boundingSphere = s.boundingSphere; s.computeBoundingBox(); q.boundingBox = s.boundingBox; return geos[k] = q;
        }
        return { id: id, info: I, matiere: m, geometrie: geometrie, maille: function (p) { p = p || {}; var me = new T.Mesh(geometrie(p), m); me.castShadow = me.receiveShadow = true; me.name = id; if (p.echelle) me.scale.setScalar(p.echelle); return me; } };
      });
    }
    /* Un fruit ouvert en deux : la peau est celle de la pièce, tranchée ici ; la face vient de outils/reserve/dedans (chair, graines et noyau en relief, faits dans Blender). */
    var coupesC = {};
    function coupe(id) {
      var D = (C.dedans || {})[id]; if (!D) return Promise.reject(new Error('pas d\'intérieur pour : ' + id)); if (coupesC[id]) return coupesC[id];
      return coupesC[id] = Promise.all([piece(id), lire(o, base + D.fichier)]).then(function (r) {
        var p = r[0], face = null, peaux = {}; r[1].scene.updateMatrixWorld(true); r[1].scene.traverse(function (x) { if (x.isMesh) face = x; }); var fg = face.geometry.clone().applyMatrix4(face.matrixWorld), m0 = face.material, fm = new T.MeshPhysicalMaterial({ name: 'dedans ' + id, map: m0.map, normalMap: m0.normalMap, roughness: .52, metalness: 0, clearcoat: .1, clearcoatRoughness: .25, envMapIntensity: .75 }); fm.normalScale.copy(m0.normalScale); [fm.map, fm.normalMap].forEach(function (t) { if (t) t.anisotropy = 8; });
        var pm = p.matiere.clone(); pm.side = T.DoubleSide; pm.shadowSide = T.FrontSide; var q0 = new T.Quaternion().setFromUnitVectors(new T.Vector3().fromArray(D.n), new T.Vector3(0, 1, 0));
        return { id: id, info: D, piece: p, objet: function (a) {      // { echelle, mur, droit: false (reste dans le sens du fruit) }
          a = a || {}; var k = a.mur == null ? 'm' : a.mur, g = peaux[k] = peaux[k] || trancher(T, p.geometrie({ mur: a.mur }), D.o, D.n, D.seul), G = new T.Group(), I = new T.Group(), c = new T.Mesh(g, pm), f = new T.Mesh(fg, fm); c.name = 'peau'; f.name = 'dedans'; [c, f].forEach(function (x) { x.castShadow = x.receiveShadow = true; I.add(x); });
          I.position.set(-D.o[0], -D.o[1], -D.o[2]); G.add(I); if (a.droit !== false) G.quaternion.copy(q0); var H = new T.Group(); H.add(G); H.name = id + ' ouvert'; if (a.echelle) H.scale.setScalar(a.echelle); return H; } };
      });
    }
    function animal(id, p) {
      p = p || {}; var I = C.animaux[id]; if (!I) return Promise.reject(new Error('la réserve n\'a pas : ' + id));
      return (animauxC[id] = animauxC[id] || lire(o, base + I.fichier).then(function (g) {
        g.scene.traverse(function (x) { if (!x.isMesh) return; x.frustumCulled = false; var m = x.material; if (m.name === 'plumes') { m.alphaTest = .5; m.transparent = false; m.side = T.DoubleSide; } if (m.name === 'oeil') m.roughness = .1; }); return g;
      })).then(function (g) {
        var obj = copier(g.scene), niveau = p.niveau && I.niveaux.indexOf(p.niveau) >= 0 ? p.niveau : I.niveaux[0], M = new T.AnimationMixer(obj), actes = {}, joue = null, S = { id: id, info: I, objet: obj, melangeur: M };
        obj.traverse(function (x) { if (x.isMesh) { var n = x; while (n && I.niveaux.indexOf(n.name) < 0) n = n.parent; x.visible = !n || n.name === niveau; x.castShadow = p.ombre !== false; x.receiveShadow = true; if (p.simple) x.material = simple(x.material); } }); obj.name = id;
        g.animations.forEach(function (a) { actes[a.name] = M.clipAction(a); }); if (I.papillon) obj = S.objet = papillon(S, obj, I, p);
        S.gestes = Object.keys(actes); S.geste = function (n, fondu) { var a = actes[n]; if (!a || a === joue) return S; a.reset().play(); if (joue) joue.crossFadeTo(a, fondu == null ? .3 : fondu, false); joue = a; S.actuel = n; if (n === 'battement' && I.battement) a.timeScale = I.battement * (p.rythme || 1); return S; };
        /* une bête qui marche : le geste dont la vitesse est la plus proche, joué à la cadence juste */
        S.marcher = function (v, fondu) { var V = I.vitesses, n = null, k; for (k in V) if (!n || Math.abs(V[k] - v) < Math.abs(V[n] - v)) n = k; if (!n) return S.geste('marche', fondu); if (S.actuel && V[S.actuel] && Math.abs(V[S.actuel] - v) < Math.abs(V[n] - v) + .06) n = S.actuel; S.geste(n, fondu == null ? .2 : fondu); actes[n].timeScale = borne(v / V[n], .4, 2); return S; };
        var maj0 = S.maj; S.maj = function (dt) { if (maj0) maj0(dt); else M.update(dt); return S; }; S.pieds = function () { if (I._pieds == null) { var s = obj.scale.clone(), v = obj.position.clone(), r = obj.quaternion.clone(), pa = obj.parent; if (pa) pa.remove(obj); obj.position.set(0, 0, 0); obj.quaternion.identity(); obj.scale.set(1, 1, 1); obj.updateMatrixWorld(true); var b = new T.Box3(); obj.traverse(function (x) { if (x.isSkinnedMesh && x.visible) { x.skeleton.update(); x.computeBoundingBox(); b.union(x.boundingBox.clone().applyMatrix4(x.matrixWorld)); } }); I._pieds = b.min.y; obj.position.copy(v); obj.quaternion.copy(r); obj.scale.copy(s); if (pa) pa.add(obj); } return I._pieds; };      // hauteur des pattes sous le corps, dans la pose du moment
        S.liberer = function () { M.stopAllAction(); if (obj.parent) obj.parent.remove(obj); }; S.geste(p.geste || (actes.battement ? 'battement' : S.gestes[0]), 0); S.maj((p.decalage || 0) + .001); return S;
      });
    }
    /* un papillon : les deux ailes de chaque côté tournent autour du corps ; le vol est une suite de battements coupée de courts planés */
    function papillon(S, obj, I, p) {
      var G = new T.Group(), A = [], z = new T.Vector3(0, 0, 1), axe = new T.Vector3(), q = new T.Quaternion(), qp = new T.Quaternion(), t = 0; obj.scale.setScalar(.01); G.add(obj); G.name = obj.name; G.updateMatrixWorld(true); axe.copy(z);
      obj.traverse(function (b) { var m = /^aile[12]_([DG])$/.exec(b.name); if (m) { b.parent.getWorldQuaternion(qp); A.push({ b: b, s: m[1] === 'G' ? 1 : -1, q0: b.quaternion.clone(), p: qp.clone(), i: qp.clone().invert(), r: /2/.test(b.name) ? .35 : 0 }); } });
      S.maj = function (dt) { t += dt; var c = .5 + .5 * Math.sin(t * 1.7 + (p.decalage || 0) * 9), vol = c > .16 ? 1 : c / .16, f = t * I.battement * 6.283; A.forEach(function (a) { q.setFromAxisAngle(axe, a.s * (.28 + (.30 + .72 * Math.sin(f - a.r)) * vol)); a.b.quaternion.copy(a.i).multiply(q).multiply(a.p).multiply(a.q0); }); return S; }; return G;
    }
    /* scènes sans lumière (les cartes de l'île) : la même image, posée sur une matière qui n'attend pas de lampe */
    var sans = new Map(); function simple(m) { if (Array.isArray(m)) return m.map(simple); if (!sans.has(m)) sans.set(m, new T.MeshBasicMaterial({ name: m.name, map: m.map, color: m.color, alphaTest: m.alphaTest, side: m.side, vertexColors: m.vertexColors })); return sans.get(m); }
    /* Une plante entière : celle du labo Plante 3D ou du Potager, cuite une fois (outils/reserve/plantes/). Toutes partagent le même dessin de feuilles et la même matière. */
    var plantesC = {}, feuilles = null, vent = { value: 0 }, clair = { value: 1 };
    function image(f) { return new Promise(function (ok, ko) { new T.TextureLoader().load(base + f, ok, undefined, function () { ko(new Error('image introuvable : ' + f)); }); }).then(function (t) { t.flipY = false; t.colorSpace = T.NoColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; }); }
    function matiereFeuilles() {
      return feuilles = feuilles || image('plantes-feuilles.webp').then(function (t) {
        var m = new T.MeshStandardMaterial({ name: 'réserve plantes', map: t, vertexColors: true, alphaTest: .42, side: T.DoubleSide, roughness: .78, metalness: 0 });
        m.onBeforeCompile = function (sh) { sh.uniforms.kwVent = vent; sh.uniforms.kwClair = clair;
          sh.vertexShader = 'uniform float kwVent;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 kwO = (modelMatrix * vec4(0., 0., 0., 1.)).xyz;\n#ifdef USE_INSTANCING\nkwO += instanceMatrix[3].xyz;\n#endif\n float kwK = kwVent * 1.25 + kwO.x * .62 + kwO.z * .48, kwH = position.y * 40.; transformed.x += (sin(kwK) + .45 * sin(kwK * 2.3 + 1.7)) * kwH * .00022 + color.a * sin(kwVent * 3.1 + position.x * 240. + position.z * 190.) * .00012; transformed.z += cos(kwK * .83) * kwH * .0002; }');
          /* le dessin des feuilles est un gris multiplié par la couleur de la plante ; de loin, la découpe reste pleine ; la lumière d'un houppier suit la normale arrondie, des deux côtés de la feuille */
          sh.fragmentShader = 'uniform float kwClair;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'vec4 kwF = texture2D(map, vMapUv); vec2 kwQ = fwidth(vMapUv) * 2048.; diffuseColor = vec4(kwF.rgb * kwF.rgb * 2.3 * kwClair * vColor.rgb * vColor.rgb, clamp(kwF.a * (1. + .28 * max(0., log2(max(max(kwQ.x, kwQ.y), 1e-3)))), 0., 1.));').replace('#include <color_fragment>', '')
            .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
            .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\nvoid RE_Direct_Kw(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) { RE_Direct_Physical(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); reflectedLight.directDiffuse += saturate(dot(-geometryNormal, directLight.direction)) * directLight.color * RECIPROCAL_PI * material.diffuseColor * vec3(.42, .5, .16) * vColor.a; }\n#undef RE_Direct\n#define RE_Direct RE_Direct_Kw'); };
        m.customProgramCacheKey = function () { return 'kwreserveplante2'; }; return m;
      });
    }
    /* Le pied tient à la terre : un tronc cuit trop court (le manguier commençait 39 cm au-dessus du sol) descend jusqu'à elle, et une palme qui passait dessous s'y pose. Le bois a une lumière propre nulle (couleur, 4e valeur). */
    function enterrer(x) {
      var P = x.geometry.attributes.position, K = x.geometry.attributes.color, k = x.scale.y, bas = 1e9, i, y; if (!K || K.itemSize < 4) return;
      for (i = 0; i < P.count; i++) if (K.getW(i) < .05) bas = Math.min(bas, P.getY(i) * k);
      for (i = 0; i < P.count; i++) { y = P.getY(i) * k; if (K.getW(i) < .05) { if (bas > .02 && bas < 1 && y < bas + .06) P.setY(i, (y - bas - .05) / k); } else if (y < .02) P.setY(i, .02 / k); }
      P.needsUpdate = true; x.geometry.computeBoundingBox(); x.geometry.computeBoundingSphere();
    }
    function plante(id) {
      var I = (C.plantes || {})[id]; if (!I) return Promise.reject(new Error('la réserve n\'a pas la plante : ' + id)); if (plantesC[id]) return plantesC[id];
      return plantesC[id] = Promise.all([lire(o, base + I.fichier), matiereFeuilles()]).then(function (r) {
        var G = {}, m = r[1]; r[0].scene.traverse(function (x) { if (x.isMesh) { G[x.name] = x; enterrer(x); } });
        /* une version légère qui a perdu son feuillage (bananier et palmiste rouge n'y gardaient que leurs troncs) ne sert pas : on garde la belle */
        var bA = G.a.geometry.boundingBox, bB = G.b && G.b.geometry.boundingBox, tri = I.tri; if (!bB || (bB.max.x - bB.min.x) + (bB.max.z - bB.min.z) < .5 * ((bA.max.x - bA.min.x) + (bA.max.z - bA.min.z))) { G.b = G.a; tri = [I.tri[0], I.tri[0]]; }
        function maille(n) { var me = new T.Mesh(G[n].geometry, m); me.scale.copy(G[n].scale); me.castShadow = me.receiveShadow = true; me.name = id; return me; }
        return { id: id, info: I, tri: tri, matiere: m, geometrie: function (n) { return G[n || 'a'].geometry; }, echelle: G.a.scale.x,
          objet: function (p) { p = p || {}; var L = new T.LOD(), l = p.loin || Math.max(16, I.haut * 6); L.addLevel(maille('a'), 0); L.addLevel(maille('b'), l, .08); L.name = 'réserve ' + id; if (p.echelle) L.scale.setScalar(p.echelle); return L; },
          /* plusieurs pieds en une fois : places = [[x, y, z, taille, tour], ...] */
          rang: function (places, n) { var me = new T.InstancedMesh(G[n || 'a'].geometry, m, places.length), k = G.a.scale.x, M = new T.Matrix4(), q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0); places.forEach(function (a, i) { M.compose(new T.Vector3(a[0], a[1], a[2]), q.setFromAxisAngle(Y, a[4] || 0), new T.Vector3().setScalar(k * (a[3] || 1))); me.setMatrixAt(i, M); }); me.castShadow = me.receiveShadow = true; me.computeBoundingSphere(); me.name = 'réserve ' + id; return me; } };
      });
    }
    /* Une forêt vue de loin : chaque plante est sa photo, prise sous huit côtés et deux hauteurs ; un seul dessin pour toutes. simple : pas de lumière (cartes de l'île), f.lumiere(couleur) assombrit. p.vert : part de rouge gardée dans une feuille (0,64), pour s'accorder au vert du sol ; ni les fleurs ni les écorces grises (autant de bleu que de vert) ne changent, sinon les troncs deviennent turquoise. */
    function foret(cap, p) {
      p = p || {}; var Q = C.loin; if (!Q) return Promise.reject(new Error('la réserve n\'a pas de photos de plantes'));
      return image(Q.fichier).then(function (t) {
        t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; var noms = Object.keys(Q.plantes), nb = noms.length, g = new T.InstancedBufferGeometry(), A = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4), B = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); [A, B].forEach(function (a) { a.setUsage(T.DynamicDrawUsage); });
        g.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', A); g.setAttribute('iQ', B); g.instanceCount = 0;
        var m = new T.ShaderMaterial({ name: 'réserve forêt', fog: !!p.fog, uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { t: { value: null }, L: { value: new T.Color(1, 1, 1) } }]), side: T.DoubleSide,
          vertexShader: '#include <fog_pars_vertex>\nattribute vec4 iP, iQ; varying vec2 vU; varying vec2 vV; varying float vK; varying float vO;\nvoid main() { vec3 b = (modelMatrix * vec4(iP.xyz, 1.)).xyz; float c = iP.w; vec3 d = cameraPosition - b; float l = max(1e-6, length(d.xz)), haut = step(.45, atan(d.y, l)), el = mix(.10, .85, haut); vec3 h = vec3(d.x / l, 0., d.z / l), r = vec3(h.z, 0., -h.x), av = normalize(vec3(h.x * cos(el), sin(el), h.z * cos(el))), u = normalize(cross(av, r)); float az = mod(floor((atan(h.x, h.z) - iQ.y) / 6.2831853 * 8. + .5), 8.); vec3 w = b + vec3(0., iQ.z * .5, 0.) + r * position.x * c + u * (position.y - .5) * c; vU = vec2((az + .008 + (position.x + .5) * .984) / 8., (iQ.x + (1. - haut) * 0. + haut * .5 + (.008 + (1. - position.y) * .984) * .5) / ' + nb.toFixed(1) + '); vK = iQ.w; vO = position.y; vec4 mvPosition = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
          fragmentShader: '#include <common>\n#include <fog_pars_fragment>\nuniform sampler2D t; uniform vec3 L; varying vec2 vU; varying float vK; varying float vO;\nvoid main() { vec4 a = texture2D(t, vU); vec2 q = fwidth(vU * vec2(' + Q.taille[0] + '., ' + Q.taille[1] + '.)); if (a.a * (1. + .3 * max(0., log2(max(max(q.x, q.y), 1e-3)))) < .42) discard; a.rgb = min(a.rgb / max(a.a, .2), vec3(1.)); if (vK < 0. && a.r > a.g * 1.12) a.rgb = vec3(.46, .62, .24) * max(a.r, a.g) * 1.05; if (a.r <= a.g * 1.06) a.rgb = mix(vec3(min(a.r, a.g * ' + (p.vert || .64).toFixed(2) + '), a.g, max(a.b, a.g * .5)), a.rgb, smoothstep(.70, .88, a.b / max(a.g, .01))); gl_FragColor = vec4(a.rgb * a.rgb * (1.45 + .5 * vO) * abs(vK) * L, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}' });
        m.uniforms.t.value = t; var me = new T.Mesh(g, m); me.frustumCulled = false; me.name = 'réserve forêt';
        return { objet: me, matiere: m, noms: noms, lumiere: function (c) { m.uniforms.L.value.set(c); return this; },
          /* liste : [x, y, z, plante, taille (1 = sa vraie taille), tour, teinte (négative : hors floraison, les fleurs redeviennent des feuilles)] ; unite : ce que vaut un mètre dans la scène */
          poser: function (liste, unite) { var n = Math.min(cap, liste.length), u = unite || 1; for (var i = 0; i < n; i++) { var q = liste[i], P = Q.plantes[q[3]], k = u * (q[4] || 1); A.setXYZW(i, q[0], q[1], q[2], P.cote * k); B.setXYZW(i, P.rang, q[5] || 0, P.haut * k, (q[6] || 1) * (P.clair || 1)); } g.instanceCount = n; A.needsUpdate = B.needsUpdate = true; return n; } };
      });
    }
    /* La place que prend une plante, mètre par mètre de haut : le rayon le plus large de ses deux finesses, tous les 25 cm (les bords des triangles sont suivis, pas seulement leurs coins). pied : le tronc au ras du sol. */
    var TRANCHE = .25;
    function carrure(P) {
      if (P.carrure) return P.carrure; var L = [], k = P.echelle, pied = 0;
      ['a', 'b'].forEach(function (n) { var g = P.geometrie(n), V = g.attributes.position, K = g.attributes.color, ix = g.index, N = ix ? ix.count : V.count, i, j, s;
        for (i = 0; i < N; i += 3) for (j = 0; j < 3; j++) { var a = ix ? ix.getX(i + j) : i + j, b = ix ? ix.getX(i + (j + 1) % 3) : i + (j + 1) % 3, x0 = V.getX(a) * k, y0 = V.getY(a) * k, z0 = V.getZ(a) * k, x1 = V.getX(b) * k, y1 = V.getY(b) * k, z1 = V.getZ(b) * k, m = 1 + Math.ceil(Math.abs(y1 - y0) / TRANCHE * 2);
          for (s = 0; s <= m; s++) { var t = s / m, y = y0 + (y1 - y0) * t, q = Math.max(0, Math.floor(y / TRANCHE)), d = Math.hypot(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t); if (!(L[q] > d)) L[q] = d; if (y < .3 && K && K.getW(a) < .05 && d > pied) pied = d; } } });
      for (var q = 0; q < L.length; q++) L[q] = L[q] || 0; return P.carrure = { rayons: L, haut: L.length * TRANCHE, max: Math.max.apply(null, L), pied: pied };
    }
    function large(c, y, s) { var q = Math.floor(y / s / TRANCHE), L = c.rayons; return Math.max(L[q] || 0, L[q - 1] || 0, L[q + 1] || 0) * s; }
    /* deux plantes se touchent-elles, à la même hauteur ? une petite peut vivre sous une grande */
    function touche(a, ca, b, cb, jeu) { var d = Math.hypot(a.x - b.x, a.z - b.z); if (d > ca.max * a.s + cb.max * b.s + jeu) return false; var dy = (b.y || 0) - (a.y || 0), h = Math.min(ca.haut * a.s, cb.haut * b.s + dy); for (var y = Math.max(0, dy); y < h; y += TRANCHE * .8) if (large(ca, y, a.s) + large(cb, y - dy, b.s) + jeu > d) return true; return false; }
    /* Un pays sans fin autour de la caméra. Les places sont calculées (même graine, même pays, quel que soit le chemin) : carrés de 18 m remplis en quatre tours, chaque tour connaît ses voisins déjà remplis.
     * o : { scene, especes: ids, poids, graine, essais (par carré), taille: [min, max], jeu (vide gardé entre deux plantes, en m), libre(x, z) : distance à un sentier (m), passage: [bas, haut, vide], sol(x, z), photos, renderer, portee, plafond (triangles), pres: [m, m], ombreSol } */
    function paysage(o2) {
      var p = o2 || {}, ids = p.especes || ['letchi', 'manguier', 'vacoa', 'bananier', 'cocotier-jeune'], poids = p.poids || ids.map(function () { return 1; }), somme = poids.reduce(function (a, b) { return a + b; }, 0), gr = (p.graine == null ? 1 : p.graine) | 0, C0 = 18, essais = p.essais || 9, tail = p.taille || [.85, 1.2], jeu = p.jeu == null ? .3 : p.jeu, portee = p.portee || 170, plafond = p.plafond || 170000, pres = p.pres || [13, 42], sol = p.sol || function () { return 0; }, pas = p.passage || [1.2, 5, 1.3], LO = p.photos && global.KwFX_PLANTES_LOIN && global.KwFX_PLANTES_LOIN.voulu() ? global.KwFX_PLANTES_LOIN : null;
      var g = new T.Group(); g.name = 'réserve paysage'; if (p.scene) p.scene.add(g);
      return Promise.all(ids.map(plante)).then(function (PL) { return Promise.all(ids.map(function (id) { return LO ? LO.charger({ THREE: T, renderer: p.renderer, url: p.photos + id }).catch(function () { return null; }) : null; })).then(function (CL) {
        var CA = PL.map(carrure), cases = {}, seaux = {}, F = CL.map(function (c) { return c && LO.foret({ THREE: T, scene: g, cliche: c, max: 700, teinte: false, ombreSol: p.ombreSol !== false, reglage: p.reglage }); }), vu = null, st = {}, fr = new T.Frustum(), pv = new T.Matrix4(), sph = new T.Sphere(), M = new T.Matrix4(), Q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), V = new T.Vector3(), E = new T.Vector3(), mort = false;
        function tour(i, j) { return (i & 1) + 2 * (j & 1); }
        function carre(i, j) {
          var cle = i + ',' + j; if (cases[cle]) return cases[cle]; var L = [], moi = tour(i, j), vois = [], a, b, e, n = 0, h = ((i * 73856093) ^ (j * 19349663) ^ (gr * 83492791)) >>> 0;
          function u() { n++; h = (h + 0x6D2B79F5) >>> 0; var t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
          for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) if ((a || b) && tour(i + a, j + b) < moi) vois = vois.concat(carre(i + a, j + b));
          for (e = 0; e < essais; e++) { var q = { x: (i + u()) * C0, z: (j + u()) * C0, t: 0, s: tail[0] + (tail[1] - tail[0]) * u(), r: u() * 6.2832, l: 2 }, w = u() * somme, k; for (k = 0; k < poids.length - 1 && w >= poids[k]; k++) w -= poids[k]; q.t = k; q.y = sol(q.x, q.z);
            if (q.y == null || !isFinite(q.y)) continue; var c = CA[k];
            /* le sentier : rien n'y entre, ni à hauteur d'œil ni au pied */
            if (p.libre) { var ds = p.libre(q.x, q.z), ok = ds > c.pied * q.s + pas[2]; for (var yy = pas[0]; ok && yy <= pas[1]; yy += TRANCHE) if (large(c, yy, q.s) + pas[2] > ds) ok = false; if (!ok) continue; }
            if (vois.some(function (v) { return touche(q, c, v, CA[v.t], jeu); }) || L.some(function (v) { return touche(q, c, v, CA[v.t], jeu); })) continue; L.push(q); }
          return cases[cle] = L;
        }
        function autour(x, z, R0) { var L = [], i, j, i0 = Math.floor((x - R0) / C0), i1 = Math.floor((x + R0) / C0), j0 = Math.floor((z - R0) / C0), j1 = Math.floor((z + R0) / C0); for (i = i0; i <= i1; i++) for (j = j0; j <= j1; j++) carre(i, j).forEach(function (q) { if (Math.hypot(q.x - x, q.z - z) <= R0) L.push(q); }); return L; }
        function seau(t, n, cap) { var k = t + n, b = seaux[k]; if (!b || b.cap < cap) { if (b) { g.remove(b.im); b.im.dispose(); } cap = Math.max(8, Math.pow(2, Math.ceil(Math.log2(cap)))); var im = new T.InstancedMesh(PL[t].geometrie(n), PL[t].matiere, cap); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.name = 'réserve ' + ids[t] + ' ' + n; g.add(im); b = seaux[k] = { im: im, cap: cap }; } return b; }
        var N = {
          objet: g, especes: ids, autour: autour, touche: function (a, b) { return touche(a, CA[a.t], b, CA[b.t], 0); }, carrure: function (t) { return CA[t]; },
          /* les troncs près d'un point : pour que l'herbe ne pousse pas dedans */
          pieds: function (x, z, R0) { return autour(x, z, R0 + 2).map(function (q) { return [q.x, q.z, CA[q.t].pied * q.s]; }); },
          maj: function (cam, dt, r) {
            r = r || {}; if (r.soleil || r.vent != null || dt) F.forEach(function (f) { if (f) f.maj(dt || 0, cam, r); });
            var c = cam.position, q = cam.quaternion; if (!r.force && vu && Math.hypot(c.x - vu.x, c.z - vu.z) < 1 && Math.abs(q.dot(vu.q)) > .9998) return st; vu = { x: c.x, z: c.z, q: q.clone() };
            cam.updateMatrixWorld(); fr.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
            var L = autour(c.x, c.z, portee), S = {}, loin = ids.map(function () { return []; }), tri = 0, nb = [0, 0, 0], hors = 0, k; Object.keys(cases).length > 1600 && (cases = {});
            L.forEach(function (a) { a.d = Math.hypot(a.x - c.x, a.z - c.z); }); L.sort(function (a, b) { return a.d - b.d; });
            L.forEach(function (a) { var ca = CA[a.t]; sph.center.set(a.x, a.y + ca.haut * a.s * .5, a.z); sph.radius = Math.hypot(ca.haut * .5, ca.max) * a.s;
              /* hors de l'image : on garde les plus proches, leur ombre peut y entrer */
              if (a.d > 24 && !fr.intersectsSphere(sph)) { hors++; return; } var info = PL[a.t].tri, h = a.l === 0 ? 1.12 : 1 / 1.12, h2 = a.l < 2 ? 1.08 : 1 / 1.08; a.l = a.d < pres[0] * h ? 0 : a.d < pres[1] * h2 || !F[a.t] ? 1 : 2; if (a.l === 0 && tri + info[0] > plafond * .55) a.l = 1; if (a.l === 1 && tri + info[1] > plafond) { if (!F[a.t]) return; a.l = 2; }
              nb[a.l]++; if (a.l === 2) { loin[a.t].push([a.x, a.y, a.z, a.s, a.r]); return; } tri += info[a.l]; k = a.t + (a.l ? 'b' : 'a'); (S[k] = S[k] || []).push(a); });
            Object.keys(seaux).forEach(function (k) { seaux[k].im.count = 0; seaux[k].im.visible = false; });
            Object.keys(S).forEach(function (k) { var t = parseInt(k, 10), n = k.slice(-1), P = S[k], b = seau(t, n, P.length), e = PL[t].echelle; P.forEach(function (a, i) { M.compose(V.set(a.x, a.y, a.z), Q.setFromAxisAngle(Y, a.r), E.setScalar(e * a.s)); b.im.setMatrixAt(i, M); }); b.im.count = P.length; b.im.visible = true; b.im.instanceMatrix.needsUpdate = true; });
            F.forEach(function (f, i) { if (f) { f.placer(loin[i]); f.objet.visible = loin[i].length > 0; tri += loin[i].length * 4; } });
            return st = { plantes: nb[0] + nb[1] + nb[2], niveaux: nb, triangles: tri, horsChamp: hors, appels: Object.keys(S).length + F.filter(function (f, i) { return f && loin[i].length; }).length * 2, photos: F.filter(Boolean).length };
          },
          stats: function () { return st; },
          liberer: function () { if (mort) return; mort = true; if (g.parent) g.parent.remove(g); Object.keys(seaux).forEach(function (k) { seaux[k].im.dispose(); }); F.forEach(function (f, i) { if (f) { f.liberer(); CL[i].liberer(); } }); seaux = {}; cases = {}; }
        };
        return N;
      }); });
    }
    /* Le jardin d'une kaz : les noeuds « plante_<nom>_<n> », « rang_<nom> » et « anim_palm_<n> » reçoivent les vraies plantes, à leur vraie taille ; leur dessin simple se cache. */
    var PALMES = ['cocotier-jeune', 'latanier-rouge', 'palmiste-rouge'], PAS = { 'chou-de-chine': [.34, 2, .26], tomate: [.62, 1, 0], mais: [.42, 2, .24] };
    function jardiner(racine) {
      var l = []; racine.traverse(function (n) { var m; if (n.userData.plante) return; if ((m = /^plante_([a-z-]+)_\d+$/.exec(n.name)) || (m = /^rang_([a-z-]+)$/.exec(n.name))) l.push([n, m[1], /^rang/.test(n.name)]); else if ((m = /^anim_palm_(\d+)$/.exec(n.name))) l.push([n, PALMES[m[1] % 3], false]); });
      return Promise.all(l.map(function (q, i) { var n = q[0], id = q[1], pot = id === 'jardiniere'; n.userData.plante = id; return plante(pot ? 'geranium-rosat' : id).then(function (P) {
        var vieux = []; n.traverse(function (x) { if (x.isMesh) vieux.push(x); }); var b = new T.Box3(), inv = new T.Matrix4(); n.updateWorldMatrix(true, true); inv.copy(n.matrixWorld).invert(); vieux.forEach(function (x) { x.geometry.computeBoundingBox(); b.union(x.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, x.matrixWorld))); });
        var o3; if (q[2]) { var A = PAS[id] || [.5, 1, 0], pl = [], k = 0, x0 = (b.min.x + b.max.x) / 2; for (var z = b.min.z + .2; z < b.max.z - .08; z += A[0]) for (var c = 0; c < A[1]; c++, k++) pl.push([x0 + (A[1] > 1 ? (c - .5) * 2 * A[2] : 0), .22, z + (c % 2 ? A[0] / 2 : 0), .86 + .26 * hach(k, i), k * OR]); o3 = new T.LOD(); var mz = (b.min.z + b.max.z) / 2; ['a', 'b'].forEach(function (f, j) { var r = P.rang(pl.map(function (a) { return [a[0] - x0, a[1], a[2] - mz, a[3], a[4]]; }), f); o3.addLevel(r, j * 11, .08); }); o3.position.set(x0, 0, mz); }
        else if (pot) { o3 = new T.Group(); [-.26, 0, .26].forEach(function (x, j) { var e = P.objet({ echelle: .26 + .05 * hach(j, i) }); e.position.set(x, -.05, 0); e.rotation.y = j * OR + i; o3.add(e); }); }
        else { o3 = P.objet({ echelle: .92 + .16 * hach(i, 4) }); if (n.name.indexOf('anim_palm') === 0) o3.rotation.y = i * OR; }
        vieux.forEach(function (x) { if (x === n) { n.geometry = new T.BufferGeometry(); n.castShadow = false; } else x.visible = false; }); o3.userData.reserve = id; n.add(o3); return { noeud: n, id: id, objet: o3 };
      }); }));
    }
    /* La fumée d'une cuisine à bois : des bouffées de bruit qui montent, s'élargissent et penchent avec le vent, sans disque ni boule visible (technique de KwFX_BOUCAN). Tout le mouvement est dans la carte graphique : un seul dessin, rien à recalculer.
     * o : { haut, large (rayon au départ), n, penche: [x, z], opacite, duree }. Rend { objet, maj(dt) } ; maj accorde sa clarté aux lumières de la scène : grise le jour, presque effacée la nuit. */
    function fumee(o) {
      o = Object.assign({ haut: 3.3, large: .17, n: 40, penche: [.95, .35], opacite: .4, duree: 9 }, o || {}); var G = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1), A = new Float32Array(o.n * 4), i;
      for (i = 0; i < o.n; i++) { A[i * 4] = (i + .5) / o.n; A[i * 4 + 1] = hach(i, 3); A[i * 4 + 2] = i * OR; A[i * 4 + 3] = hach(i, 8); }
      G.index = q.index; G.setAttribute('position', q.attributes.position); G.setAttribute('uv', q.attributes.uv); G.setAttribute('kA', new T.InstancedBufferAttribute(A, 4)); G.instanceCount = o.n; G.boundingSphere = new T.Sphere(new T.Vector3(o.penche[0] / 2, o.haut / 2, o.penche[1] / 2), o.haut * .85);
      var U = T.UniformsUtils.merge([T.UniformsLib.fog, { t: { value: 0 }, haut: { value: o.haut }, large: { value: o.large }, duree: { value: o.duree }, opacite: { value: o.opacite }, penche: { value: new T.Vector2(o.penche[0], o.penche[1]) }, clair: { value: new T.Vector3(.62, .64, .68) } }]);
      var M = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, fog: true, vertexShader: 'attribute vec4 kA;uniform float t,haut,large,duree;uniform vec2 penche;varying vec2 v;varying float a,r;\n#include <fog_pars_vertex>\nvoid main(){v=uv-.5;a=fract(kA.x+t/duree);r=kA.y;float h=pow(a,.86),o=t*.35+kA.z;vec3 p=vec3(penche.x*h*h+sin(o+h*4.)*.16*h,haut*h,penche.y*h*h+cos(o*.8+h*3.)*.14*h);p.xz+=large*.45*vec2(cos(kA.z),sin(kA.z))*sqrt(kA.w);float c=cos(kA.z+a*(kA.y-.5)*2.4),s=sin(kA.z+a*(kA.y-.5)*2.4),e=length(modelMatrix[0].xyz);vec4 mvPosition=modelViewMatrix*vec4(p,1.);mvPosition.xy+=mat2(c,-s,s,c)*position.xy*2.*large*(1.+3.4*h)*(.75+.5*kA.w)*e;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
        fragmentShader: 'uniform float opacite;uniform vec3 clair;varying vec2 v;varying float a,r;\n#include <fog_pars_fragment>\nfloat kh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float kn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}\nvoid main(){float d=length(v)*2.;if(d>1.)discard;float n=kn(vec3(v*3.2+r*31.,a*2.4))*.62+kn(vec3(v*7.4+r*17.,a*4.))*.38;float k=smoothstep(1.,.1,d+(.5-n)*.9)*smoothstep(0.,.035,a)*pow(1.-a,1.35)*opacite;gl_FragColor=vec4(clair*(.86+.28*n),k*(.55+.7*n));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}' });
      var g = new T.Mesh(G, M), dep = 9, L = new T.Color(); g.name = 'fumee_reserve'; g.renderOrder = 7; g.castShadow = g.receiveShadow = false; g.raycast = function () { };
      return { objet: g, uniforms: U, maj: function (dt) { U.t.value += dt; dep += dt; if (dep < .4) return; dep = 0; var s = g; while (s.parent) s = s.parent; var E = s.isScene && s.environment ? .3 : 0; L.setRGB(E, E, E); s.traverse(function (l) { if (!l.isLight || !l.visible) return; var k = l.isHemisphereLight ? .22 : l.isAmbientLight ? .3 : l.isDirectionalLight ? .16 : 0; if (k) { L.r += l.color.r * l.intensity * k; L.g += l.color.g * l.intensity * k; L.b += l.color.b * l.intensity * k; } }); U.clair.value.set(Math.min(.72, L.r + .015), Math.min(.72, L.g + .015), Math.min(.74, L.b + .02)); } };
    }
    /* La cour d'une kaz (labo des kaz, faite dans Blender ou par KwFX_KAZ) : ses bêtes de fortune, nommées anim_oiseau, anim_poule_0.., anim_papillon_0.., cèdent la place aux vraies, à leur vraie taille.
     * Les noeuds continuent d'être déplacés par la page ; leur avant est +X. o2 : { poule: i => 'picorer' } impose un geste, { promener: true } laisse la réserve promener les poules autour de leur place, { reduite: true } garde l'échelle d'une kaz rapetissée (décor lointain). Rend { maj(dt), betes }. */
    function habiller(racine, o2) {
      o2 = o2 || {}; var w = new T.Vector3(), H = { betes: [], maj: function (dt) { H.t += dt; vent.value += dt; if (H.fumee) H.fumee.maj(dt); H.betes.forEach(function (b) {
        if (!b.noeud.visible) return;
        if (b.poule != null) { if (o2.promener) { var pr = promenade(b.poule, H.t), n0 = b.noeud; n0.position.x = b.p0.x + pr.x; n0.position.z = b.p0.z + pr.z; n0.rotation.y = pr.cap - Math.PI / 2; n0.updateWorldMatrix(true, false); }
          /* elle marche si on la déplace (à sa vraie vitesse), sinon elle picore, gratte ou regarde */
          b.noeud.getWorldPosition(w); if (dt > 1e-4) { var v = b.w ? Math.hypot(w.x - b.w.x, w.z - b.w.z) / dt : 0; b.v = b.v == null || v > 2.5 ? 0 : b.v + (v - b.v) * Math.min(1, dt * 14); } b.w = (b.w || new T.Vector3()).copy(w); var g = o2.poule && o2.poule(b.poule), c = (H.t * .06 + b.poule * .381966) % 1;
          if (g && !b.a.info.vitesses[g]) b.a.geste(g, .35); else if (b.v > .05 || g) b.a.marcher(Math.max(.14, b.v)); else b.a.geste(c < .52 ? 'picorer' : c < .72 ? 'gratter' : 'debout', .35);
        } else if (b.plane) b.a.geste(Math.sin(H.t * .6) > .35 ? 'plane' : 'battement', .5); b.a.maj(dt); }); }, t: 0 }, l = [], PAP = ['papillon-pature', 'eurema', 'monarque-africain'];
      racine.traverse(function (n) { var m = /^anim_(oiseau|poule|papillon)(?:_(\d+))?$/.exec(n.name); if (m && !n.userData.reserve) l.push([n, m[1], +(m[2] || 0)]); });
      var vert = o2.jardin === false ? Promise.resolve([]) : jardiner(racine).catch(function (e) { if (global.console) console.warn('réserve, jardin', e); return []; });
      /* les boules grises anim_fumee_0.. deviennent une vraie fumée ; elles restent là, sans être dessinées, pour répondre au toucher. o2.fumee === false : pas de fumée */
      var bo = []; racine.traverse(function (n) { if (/^anim_fumee_\d+$/.test(n.name) && !n.userData.reserve) { n.userData.reserve = 'fumee'; bo.push(n); } });
      if (bo.length) { bo.forEach(function (n) { n.traverse(function (x) { if (x.isMesh) { x.material = x.material.clone(); x.material.visible = false; x.castShadow = false; } }); }); if (o2.fumee !== false) { H.fumee = fumee(); /* sortie de la cheminée des kaz : 3,33 m (kaz_jardin.py) ; la page a pu déjà faire bouger les boules, on prend leur milieu */ H.fumee.objet.position.set(bo.reduce(function (a, n) { return a + n.position.x; }, 0) / bo.length, 3.33, bo[0].position.z); bo[0].parent.add(H.fumee.objet); } }
      return Promise.all(l.map(function (q) { var n = q[0], id = q[1] === 'oiseau' ? 'paille-en-queue' : q[1] === 'poule' ? 'poule-rousse' : PAP[q[2] % 3]; n.userData.reserve = id; return animal(id, { decalage: q[2] * 1.3 + .4, geste: q[1] === 'poule' ? 'debout' : undefined }).then(function (a) {
        var b0 = null; if (q[1] === 'poule') { n.updateWorldMatrix(true, true); var inv = new T.Matrix4().copy(n.matrixWorld).invert(); b0 = new T.Box3(); n.traverse(function (x) { if (x.isMesh) { x.geometry.computeBoundingBox(); b0.union(x.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, x.matrixWorld))); } }); }
        n.children.forEach(function (c) { c.visible = false; }); if (n.isMesh) { n.geometry = new T.BufferGeometry(); n.castShadow = false; } var g = new T.Group(), k = new T.Vector3(); g.add(a.objet); g.rotation.y = Math.PI / 2; n.updateWorldMatrix(true, false); n.matrixWorld.decompose(new T.Vector3(), new T.Quaternion(), k); if (o2.reduite) k.x = 1; g.scale.setScalar((q[1] === 'papillon' ? 1.6 : 1) / (k.x || 1)); g.position.y = b0 ? b0.min.y - a.pieds() * g.scale.y : 0; n.add(g);
        H.betes.push({ noeud: n, a: a, p0: n.position.clone(), poule: q[1] === 'poule' ? q[2] : null, plane: q[1] === 'oiseau' }); }); })).then(function () { return vert; }).then(function (v) { H.plantes = v; return H; });
    }
    return { piece: piece, coupe: coupe, coupables: function () { return Object.keys(C.dedans || {}); }, animal: animal, plante: plante, foret: foret, paysage: paysage, jardiner: jardiner, fumee: fumee, vent: function (t) { vent.value = t; }, clarte: function (v) { clair.value = v; } /* 1 : la couleur des jardins de kaz ; plus, pour une scène étalonnée plus sombre */, plantes: function () { return Object.keys(C.plantes || {}); }, habiller: habiller, pieces: function () { return Object.keys(C.vivres); }, animaux: function () { return Object.keys(C.animaux); }, info: function (id) { return C.vivres[id] || C.animaux[id] || null; }, simple: simple };
  }
  var REGLES = ['Une fumée se fait avec R.fumee() (ou KwFX_BOUCAN près du feu), jamais avec des boules ; elle suit les lumières de la scène.', 'Une plante du décor est une plante du labo Plante 3D ou du Potager : R.plante(id) de près, R.foret(capacité) au loin ; jamais une boule verte ; pour tout un pays, R.paysage(), où aucune plante n\'en touche une autre. Dans un modèle Blender, un noeud vide nommé plante_<id>_<n> dit où elle pousse, habiller() la pose.', 'Dans une forêt, aucune espèce rare ou protégée ; un flamboyant ne fleurit que de décembre à février.', 'Un fruit, un légume ou un animal du décor se prend dans la réserve, jamais dans une boule ou une boîte teintée.', 'La réserve garde la vraie taille : une tomate de 6 cm reste plus petite qu\'une citrouille ; un labo choisit une seule échelle pour tout.', 'S\'il manque quelqu\'un, on le modèle d\'abord dans Blender pour le Directeur (Potager, Bestiaire), puis on ajoute une ligne à outils/reserve/pieces.cjs.', 'Rien ne se traverse : disposer() écarte les objets par l\'angle d\'or puis les empile.', 'Une seule poule partout, celle de la Basse-cour : ses gestes viennent du calcul de KwFX_BASSE_COUR, enregistrés par outils/reserve/gestes.cjs ; une poule déplacée par la page marche à sa vraie vitesse (S.marcher), elle ne glisse pas.', 'Un fruit coupé reste le même fruit : R.coupe(id) tranche sa vraie forme et pose dessus sa chair, faite dans Blender (outils/reserve/dedans) ; si la pièce change, refaire son intérieur.', 'Une bête du décor n\'a pas de cerveau : pour la voir vivre, prendre KwFX_BESTIAIRE.'];
  global.KwFX_RESERVE = { VERSION: VERSION, creer: creer, trancher: trancher, disposer: disposer, promenade: promenade, teinte: teinte, regles: REGLES };
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter({ sujet: 'reserve', version: VERSION, moduleNom: 'kwelafe-fx-reserve.js', titre: 'La réserve péi : les mêmes objets partout', resume: 'Les fruits, légumes, graines, plantes et animaux communs à tous les labos et bientôt à tous les jeux, recopiés des modèles Blender du Directeur, à leur vraie taille.', regles: REGLES, limites: ['Une seule coupe par fruit, au milieu : pour émincer ou couper où l\'on veut, KwFX_CUISSON.', 'Épaisseur des peaux, taille et nombre des graines : repères, à l\'oeil sur des photos.', 'Tailles des compagnons (bibasse, cacao, raisin, thé, ylang, houblon...) en repères, à faire relire.', 'Mesuré dans Chromium (rendu logiciel) seulement.'] }, global.KwFX_RESERVE); } catch (e) { /* iakwfx absent */ } }
  if (typeof module !== 'undefined' && module.exports) module.exports = global.KwFX_RESERVE;
})(typeof window !== 'undefined' ? window : globalThis);
