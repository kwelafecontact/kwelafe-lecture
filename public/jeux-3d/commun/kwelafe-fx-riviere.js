/*!
 * KwFX Rivière v1.0 « Gorge » : des rivières qui ont creusé la roche, avec berges rocheuses, rochers et eau qui coule.
 * Kwélafé Production · kwelafeproduction.com
 *
 * Module du cœur de KwFX, né du jeu « Paille-en-queue » (7 décembre 2026). Il prend le tracé d'une rivière
 * (KwFX_VOL.RELIEF.reseau) et en fait : (1) une gorge (deux parois de roche + lèvre + tablier de roche posé sur le sol),
 * (2) un trou dans le terrain le long du tracé pour que la gorge soit réellement creuse, (3) une eau à écoulement
 * (deux phases en fondu : pas de dérive, vitesse selon la pente, écume sur les bords et dans les rapides),
 * (4) des rochers sur les deux berges et quelques blocs dans le courant.
 *
 *   const S = KwFX_RIVIERE.sections(pts, { px2w, sol, petit });        // pts = [[px,py,m,acc]...] ; sol(x,z) = altitude du sol en km
 *   KwFX_RIVIERE.dessinerMasque(ctx, listeDeSections, { W, H, KM });   // trou à découper dans le terrain (canvas, rouge > .5 = trou)
 *   const R = KwFX_RIVIERE.construire(THREE, scene, listeDeSections, { sol, petit, graine });
 *   R.maj(t, dt, nuit)                                                  // à appeler à chaque image
 *   KwFX_RIVIERE.rayon(section)                                         // rayon à tenir dégagé (arbres, bâtiments)
 *
 * Unités : kilomètres (1 unité = 1 km). Aucune dépendance de logique ; THREE n'est utilisé que par `construire`.
 */
(function (global) {
  'use strict';
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(a, b, c) { var h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return h - Math.floor(h); }

  /* Largeur de l'eau, profondeur de la gorge et tablier de roche selon le débit (acc) : une rivière plus forte a creusé plus profond. */
  function profil(acc, petit) {
    var larg = Math.min(0.045, 0.0095 + 0.0055 * Math.sqrt(Math.max(acc, 1) / 110)) * (petit ? 1.25 : 1);
    var prof = Math.min(0.03, 0.006 + 0.5 * larg);
    return { larg: larg, prof: prof, bas: larg * 0.9, levre: larg * 1.15 + prof * 0.6, tablier: larg * 0.9 + 0.012 };
  }
  /* Rayon à tenir dégagé autour du tracé (lèvre + tablier). */
  function rayon(s) { return s.levre + s.tablier; }

  function lisse(P) {
    var a = P.map(function (q) { return q.slice(0, 4); });
    for (var it = 0; it < 2; it++) {
      var b = [a[0]];
      for (var i = 0; i < a.length - 1; i++) {
        var p = a[i], q = a[i + 1];
        b.push([p[0] * .75 + q[0] * .25, p[1] * .75 + q[1] * .25, p[2] * .75 + q[2] * .25, p[3] * .75 + q[3] * .25],
               [p[0] * .25 + q[0] * .75, p[1] * .25 + q[1] * .75, p[2] * .25 + q[2] * .75, p[3] * .25 + q[3] * .75]);
      }
      b.push(a[a.length - 1]); a = b;
    }
    return a;
  }

  /* Sections le long d'une rivière : position, direction, normale, distance cumulée, profil, vitesse et écume (selon la pente). */
  function sections(pts, o) {
    o = o || {};
    if (!pts || pts.length < 2) return [];
    var P = lisse(pts), S = [], L = 0, i, q;
    for (i = 0; i < P.length; i++) {
      q = P[i];
      var w = o.px2w(q[0], q[1]), nx = P[Math.min(P.length - 1, i + 1)], pv = P[Math.max(0, i - 1)];
      var dx = nx[0] - pv[0], dz = nx[1] - pv[1], n = Math.hypot(dx, dz) || 1; dx /= n; dz /= n;
      if (i) L += Math.hypot(w[0] - S[i - 1].x, w[1] - S[i - 1].z);
      var pr = profil(q[3], o.petit);
      S.push({ x: w[0], z: w[1], dx: dx, dz: dz, nx: -dz, nz: dx, L: L, m: q[2], acc: q[3], larg: pr.larg, prof: pr.prof, bas: pr.bas, levre: pr.levre, tablier: pr.tablier, vit: 1, ecume: 0 });
    }
    // pente sur 4 sections de chaque côté -> vitesse et écume (m = mètres réels d'altitude, L = km)
    for (i = 0; i < S.length; i++) {
      var a = S[Math.max(0, i - 3)], b = S[Math.min(S.length - 1, i + 3)], d = (b.L - a.L) * 1000 || 1;
      var pente = Math.max(0, (a.m - b.m) / d);
      S[i].pente = pente;
      S[i].vit = clamp(0.3 + pente * 6, 0.3, 1.5);
      S[i].ecume = clamp((pente - 0.04) * 7, 0, 1);
    }
    return S;
  }

  /* Distance d'un point au tracé (km) et rayon de la section la plus proche. */
  function distanceAuTrace(S, x, z) {
    var best = 1e9, r = 0;
    for (var i = 0; i < S.length; i++) { var d = Math.hypot(S[i].x - x, S[i].z - z); if (d < best) { best = d; r = rayon(S[i]); } }
    return { d: best, rayon: r };
  }

  /* Trou du terrain : rayon = lèvre + 30 % du tablier, pour que le tablier cache le bord crénelé du trou. */
  function rayonTrou(s) { return s.levre + s.tablier * 0.3; }
  function dessinerMasque(ctx, liste, o) {
    var cv = ctx.canvas, Sx = cv.width / o.W, Sy = cv.height / o.H;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = '#f00'; ctx.fillStyle = '#f00'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    liste.forEach(function (S) {
      for (var i = 1; i < S.length; i++) {
        var a = S[i - 1], b = S[i];
        ctx.lineWidth = Math.max(1.2, 2 * rayonTrou(b) / o.KM * Sx);
        ctx.beginPath(); ctx.moveTo((a.x / o.KM + o.W / 2) * Sx, (a.z / o.KM + o.H / 2) * Sy); ctx.lineTo((b.x / o.KM + o.W / 2) * Sx, (b.z / o.KM + o.H / 2) * Sy); ctx.stroke();
      }
    });
  }

  /* Gorge : 8 points par section (tablier G, lèvre G, mi-paroi G, fond G, fond D, mi-paroi D, lèvre D, tablier D). Données brutes. */
  function geometrieGorge(S, sol) {
    var pos = [], uv = [], col = [], idx = [], niveaux = [];
    for (var i = 0; i < S.length; i++) {
      var s = S[i];
      var xl = s.x + s.nx * s.levre, zl = s.z + s.nz * s.levre, xr = s.x - s.nx * s.levre, zr = s.z - s.nz * s.levre;
      var yL = sol(xl, zl), yR = sol(xr, zr), yC = sol(s.x, s.z);
      var yb = Math.max(-0.002, Math.min(yC, yL, yR) - s.prof), yw = yb + s.prof * 0.45;
      niveaux.push(yw);
      var jit = (hash(i, 3, 1) - .5) * 0.18 * (s.levre - s.bas), jit2 = (hash(i, 7, 2) - .5) * 0.18 * (s.levre - s.bas);
      var ml = (s.bas + s.levre) / 2 + jit, mr = (s.bas + s.levre) / 2 + jit2;
      var yml = yb + s.prof * 0.55 + (hash(i, 5, 3) - .5) * s.prof * 0.25, ymr = yb + s.prof * 0.55 + (hash(i, 9, 4) - .5) * s.prof * 0.25;
      var tl = s.levre + s.tablier, xtl = s.x + s.nx * tl, ztl = s.z + s.nz * tl, xtr = s.x - s.nx * tl, ztr = s.z - s.nz * tl;
      var rows = [
        [xtl, sol(xtl, ztl) + 0.0008, ztl, .82, -1.0],
        [xl, Math.max(yL, yw + 0.002) + 0.0014, zl, 1.0, -0.7],
        [s.x + s.nx * ml, yml, s.z + s.nz * ml, .62, -0.35],
        [s.x + s.nx * s.bas, yb, s.z + s.nz * s.bas, .30, -0.1],
        [s.x - s.nx * s.bas, yb, s.z - s.nz * s.bas, .30, 0.1],
        [s.x - s.nx * mr, ymr, s.z - s.nz * mr, .62, 0.35],
        [xr, Math.max(yR, yw + 0.002) + 0.0014, zr, 1.0, 0.7],
        [xtr, sol(xtr, ztr) + 0.0008, ztr, .82, 1.0]
      ];
      rows.forEach(function (r) { pos.push(r[0], r[1], r[2]); col.push(r[3], r[3], r[3] * .97); uv.push(r[4] * 0.5 + 0.5, s.L / 0.07); });
      if (i) { var b0 = (i - 1) * 8, b1 = i * 8; for (var k = 0; k < 7; k++) idx.push(b0 + k, b1 + k, b0 + k + 1, b0 + k + 1, b1 + k, b1 + k + 1); }
    }
    return { pos: pos, uv: uv, col: col, idx: idx, niveaux: niveaux };
  }

  /* Eau : ruban au niveau yw, qui rejoint exactement la paroi (largeur lue sur la paroi à 45 % de la hauteur). */
  function geometrieEau(S, niveaux) {
    var pos = [], uv = [], vit = [], ecu = [], idx = [];
    for (var i = 0; i < S.length; i++) {
      var s = S[i], t = 0.45, w = s.bas + t * (s.levre - s.bas) + 0.0006;
      pos.push(s.x + s.nx * w, niveaux[i], s.z + s.nz * w, s.x - s.nx * w, niveaux[i], s.z - s.nz * w);
      uv.push(0, s.L, 1, s.L); vit.push(s.vit, s.vit); ecu.push(s.ecume, s.ecume);
      if (i) { var a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    return { pos: pos, uv: uv, vit: vit, ecume: ecu, idx: idx };
  }

  /* Rochers : sur les deux berges (sur le tablier) et quelques blocs dans le courant. Déterministe. */
  function rochers(liste, o) {
    o = o || {}; var graine = o.graine || 7, max = o.max || 1500, out = [], pas = o.pas || 2;
    for (var r = 0; r < liste.length && out.length < max; r++) {
      var S = liste[r];
      for (var i = 0; i < S.length && out.length < max; i += pas) {
        var s = S[i];
        for (var c = 0; c < 2; c++) {
          var h = hash(r * 131 + i, c, graine);
          if (h > 0.78) continue;
          var cote = c ? 1 : -1, lat = s.levre + hash(i, c, graine + 3) * s.tablier * 0.85 + 0.002;
          var taille = (0.0045 + hash(i, c, graine + 5) * 0.011) * (0.8 + Math.min(1, s.larg / 0.03) * 0.6);
          out.push({ x: s.x + s.nx * cote * lat, z: s.z + s.nz * cote * lat, taille: taille, rot: hash(i, c, graine + 9) * 6.283, dans: false, i: i, r: r });
        }
        if (hash(r * 131 + i, 99, graine) > 0.88) {
          var dec = (hash(i, 4, graine + 1) - .5) * s.bas * 1.2;
          out.push({ x: s.x + s.nx * dec, z: s.z + s.nz * dec, taille: 0.003 + hash(i, 6, graine + 2) * 0.006, rot: hash(i, 8, graine) * 6.283, dans: true, i: i, r: r });
        }
      }
    }
    return out;
  }

  /* Texture de roche stratifiée (canvas) : bandes brun-gris, fissures, grain. */
  function textureRoche(T) {
    var cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; var c = cv.getContext('2d');
    c.fillStyle = '#6d6259'; c.fillRect(0, 0, 128, 128);
    for (var y = 0; y < 128; y += 3) { var v = 70 + hash(y, 1, 1) * 55; c.fillStyle = 'rgb(' + (v + 18) + ',' + (v + 8) + ',' + v + ')'; c.fillRect(0, y, 128, 2 + hash(y, 2, 2) * 3); }
    for (var i = 0; i < 90; i++) { c.fillStyle = 'rgba(' + (hash(i, 3, 3) > .5 ? '30,24,20,' : '170,155,140,') + (0.12 + hash(i, 4, 4) * 0.25) + ')'; c.fillRect(hash(i, 5, 5) * 128, hash(i, 6, 6) * 128, 1 + hash(i, 7, 7) * 7, 1 + hash(i, 8, 8) * 2); }
    for (i = 0; i < 14; i++) { c.strokeStyle = 'rgba(25,20,16,.5)'; c.lineWidth = 1; c.beginPath(); var x0 = hash(i, 9, 9) * 128; c.moveTo(x0, 0); c.lineTo(x0 + (hash(i, 10, 10) - .5) * 30, 128); c.stroke(); }
    var tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; return tx;
  }

  var VERT = 'attribute float aVit;attribute float aEcume;varying vec2 vUv;varying float vVit;varying float vEcume;\n#include <fog_pars_vertex>\nvoid main(){vUv=uv;vVit=aVit;vEcume=aEcume;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}';
  var FRAG = 'uniform float uTime;uniform float uNuit;varying vec2 vUv;varying float vVit;varying float vEcume;\n#include <fog_pars_fragment>\n'
    + 'float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n'
    + 'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\n'
    + 'float coule(vec2 uv,float vit,float ph){float s=uv.y-ph*vit*1.1;float a=vn(vec2(uv.x*9.,s*26.))*.6+vn(vec2(uv.x*21.+4.,s*60.))*.4;return a;}\n'
    + 'void main(){float u=vUv.x*2.-1.;float bord=abs(u);\n'
    + ' float t=uTime*.55;float p0=fract(t),p1=fract(t+.5);float w=abs(2.*p0-1.);\n'
    + ' float n=mix(coule(vUv,vVit,p1),coule(vUv,vVit,p0),w);\n'
    + ' vec3 prof=vec3(.07,.30,.40),clair=vec3(.30,.66,.74);vec3 col=mix(prof,clair,smoothstep(.0,1.,bord*.8+n*.45));\n'
    + ' float strie=smoothstep(.62,.9,n);col=mix(col,vec3(.82,.95,.98),strie*(.25+.5*vVit/1.5));\n'
    + ' float ec=smoothstep(.55,1.,bord+ (n-.5)*.35)*(.35+.65*vEcume);col=mix(col,vec3(.96,.99,1.),clamp(ec+vEcume*smoothstep(.55,.85,n)*.7,0.,1.));\n'
    + ' col*=1.-.55*uNuit;float a=(1.-smoothstep(.9,1.,bord))*.96;gl_FragColor=vec4(col,a);\n#include <fog_fragment>\n}';

  /* Construit les objets THREE : gorge, eau, rochers. Renvoie { gorge, eau, rochers, maj(t,dt,nuit), liberer() }. */
  function construire(T, scene, liste, o) {
    o = o || {}; var sol = o.sol, objets = [], niveauxTous = [];
    var pos = [], uv = [], col = [], idx = [], base = 0;
    var wpos = [], wuv = [], wvit = [], wecu = [], widx = [], wbase = 0;
    liste.forEach(function (S) {
      if (S.length < 2) return;
      var g = geometrieGorge(S, sol), e = geometrieEau(S, g.niveaux);
      g.pos.forEach(function (v) { pos.push(v); }); g.uv.forEach(function (v) { uv.push(v); }); g.col.forEach(function (v) { col.push(v); });
      g.idx.forEach(function (v) { idx.push(v + base); }); base += g.pos.length / 3;
      e.pos.forEach(function (v) { wpos.push(v); }); e.uv.forEach(function (v) { wuv.push(v); }); e.vit.forEach(function (v) { wvit.push(v); }); e.ecume.forEach(function (v) { wecu.push(v); });
      e.idx.forEach(function (v) { widx.push(v + wbase); }); wbase += e.pos.length / 3;
      niveauxTous.push(g.niveaux);
    });
    var res = { gorge: null, eau: null, rochers: null, maj: function () {}, liberer: function () {} };
    if (!pos.length) return res;
    var gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); gg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); gg.setIndex(idx); gg.computeVertexNormals(); gg.computeBoundingSphere();
    var tex = textureRoche(T);
    var gm = new T.Mesh(gg, new T.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 1, metalness: 0, flatShading: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    gm.frustumCulled = false; gm.name = 'gorges'; scene.add(gm); res.gorge = gm;

    var wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wpos, 3)); wg.setAttribute('uv', new T.Float32BufferAttribute(wuv, 2));
    wg.setAttribute('aVit', new T.Float32BufferAttribute(wvit, 1)); wg.setAttribute('aEcume', new T.Float32BufferAttribute(wecu, 1)); wg.setIndex(widx); wg.computeBoundingSphere();
    var uni = T.UniformsUtils.merge([T.UniformsLib.fog, { uTime: { value: 0 }, uNuit: { value: 0 } }]);
    var wm = new T.ShaderMaterial({ uniforms: uni, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: T.DoubleSide, fog: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    var em = new T.Mesh(wg, wm); em.frustumCulled = false; em.renderOrder = 2; em.name = 'rivieres'; scene.add(em); res.eau = em;

    var lr = rochers(liste, { graine: o.graine, max: o.petit ? 600 : 1500 });
    if (lr.length) {
      var ico = new T.IcosahedronGeometry(1, 0), p = ico.attributes.position;
      for (var i = 0; i < p.count; i++) { var f = 0.78 + hash(Math.round(p.getX(i) * 50), Math.round(p.getY(i) * 50), Math.round(p.getZ(i) * 50)) * 0.45; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.72, p.getZ(i) * f); }
      ico.computeVertexNormals();
      var im = new T.InstancedMesh(ico, new T.MeshStandardMaterial({ roughness: 1, flatShading: true }), lr.length), m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), ps = new T.Vector3(), up = new T.Vector3(0, 1, 0), cc = new T.Color();
      lr.forEach(function (r, k) {
        var y = r.dans ? niveauxTous[r.r][r.i] : sol(r.x, r.z);
        ps.set(r.x, y + (r.dans ? 0 : r.taille * 0.25), r.z); q.setFromAxisAngle(up, r.rot); sc.set(r.taille * (1 + hash(k, 1, 1) * .6), r.taille, r.taille * (1 + hash(k, 2, 2) * .5));
        m4.compose(ps, q, sc); im.setMatrixAt(k, m4);
        var g = 0.30 + hash(k, 3, 3) * 0.22; cc.setRGB(g * 1.08, g * 0.98, g * 0.88); im.setColorAt(k, cc);
      });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.frustumCulled = false; im.name = 'rochers-de-berge'; scene.add(im); res.rochers = im;
    }
    res.maj = function (t, dt, nuit) { uni.uTime.value = t; uni.uNuit.value = nuit || 0; };
    res.liberer = function () { [gm, em, res.rochers].forEach(function (m) { if (!m) return; scene.remove(m); m.geometry.dispose(); if (m.material.dispose) m.material.dispose(); }); tex.dispose(); };
    return res;
  }

  var SAVOIR = {
    sujet: 'riviere', version: '1.0', date: '2026-12-07', moduleNom: 'kwelafe-fx-riviere.js',
    resume: 'Faire des rivières qui ont creusé la roche : gorge à deux parois, lèvre et tablier de roche, trou découpé dans le terrain, rochers sur les berges, eau à écoulement en deux phases (vitesse selon la pente, écume sur les bords et dans les rapides).',
    regles: [
      'Une rivière a creusé : le terrain est percé le long du tracé (masque), la gorge se voit des deux côtés avec des parois de roche distinctes, jamais un simple ruban posé sur le sol.',
      'Plus le débit est fort, plus la gorge est large et profonde (profil(acc)).',
      'L\'eau coule sans dériver : deux phases décalées d\'une demi-période, fondues entre elles ; la vitesse suit la pente ; l\'écume apparaît sur les bords et dans les rapides.',
      'Garder les arbres et constructions hors de rayon(section) autour du tracé : aucun arbre dans l\'eau.',
      'Réseau plausible calculé par RELIEF.reseau, pas la carte réelle des rivières.'
    ],
    sources: [{ titre: 'Écoulement en deux phases (flow map) : technique publiée par Valve, « Water Flow in Portal 2 » (SIGGRAPH 2010)', url: 'https://advances.realtimerendering.com/s2010/Vlachos-Waterflow(SIGGRAPH%202010%20Advanced%20RealTime%20Rendering%20Course).pdf', apport: 'deux phases décalées en fondu pour éviter la dérive de la texture' }]
  };
  var API = { version: '1.0', profil: profil, rayon: rayon, rayonTrou: rayonTrou, sections: sections, distanceAuTrace: distanceAuTrace, dessinerMasque: dessinerMasque, geometrieGorge: geometrieGorge, geometrieEau: geometrieEau, rochers: rochers, construire: construire, savoir: SAVOIR };
  global.KwFX_RIVIERE = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
