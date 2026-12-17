/* Tapis mendiant 2 : couche 3D (three.js du Studio, non modifié).
 * Le jeu garde ses éléments .hx dans la page (ce sont eux qui reçoivent les doigts) ; cette couche les lit à chaque image et dessine
 * à leur place de vraies pièces de tissu en relief : coussin rembourré, coutures, ombres portées, gabarits de papier, table en bois, napperons.
 * Caméra en perspective très étroite calée sur les pixels de la page : un doigt tombe exactement sur la pièce qu'il touche.
 * ?3d=0 coupe tout (le jeu garde alors son dessin à plat). KwFX Perf règle la définition du rendu. */
import * as THREE from '../commun/three.module.js';

(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  if (Q.get('3d') === '0') return;
  var app = document.getElementById('app');
  if (!app) return;

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) { return; }
  var cv = renderer.domElement;
  cv.id = 'g3d';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;display:block';
  app.insertBefore(cv, app.firstChild);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setClearColor(0xe7d3a8, 1);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(20, 1, 10, 9000);
  var W = 1, H = 1, D = 2000;

  /* ---------- hasard et toiles de dessin ---------- */
  function mul(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, repeat) {
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    return t;
  }

  /* table : bois clair avec planches et fil du bois */
  function woodCanvas() {
    var c = canvas(1024, 1024), g = c.getContext('2d'), r = mul(77);
    g.fillStyle = '#e1c795'; g.fillRect(0, 0, 1024, 1024);
    var planks = 5, ph = 1024 / planks;
    for (var p = 0; p < planks; p++) {
      var y0 = p * ph, tint = (r() - .5) * 26;
      g.fillStyle = 'rgb(' + (226 + tint | 0) + ',' + (200 + tint | 0) + ',' + (150 + tint | 0) + ')'; g.fillRect(0, y0, 1024, ph);
      for (var k = 0; k < 90; k++) {
        var yy = y0 + r() * ph, amp = 1 + r() * 4, fr = .004 + r() * .01, ph0 = r() * 6, al = .05 + r() * .09;
        g.strokeStyle = r() < .5 ? 'rgba(120,80,30,' + al + ')' : 'rgba(255,240,205,' + al + ')'; g.lineWidth = .6 + r() * 1.6; g.beginPath();
        for (var x = 0; x <= 1024; x += 16) { var y = yy + Math.sin(x * fr + ph0) * amp; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
        g.stroke();
      }
      if (r() < .8) { var kx = 100 + r() * 800, ky = y0 + ph * (.3 + r() * .4); for (var q = 5; q > 0; q--) { g.strokeStyle = 'rgba(110,70,25,' + (.05 + q * .02) + ')'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(kx, ky, q * 7, q * 3.2, 0, 0, 6.3); g.stroke(); } }
      g.fillStyle = 'rgba(90,55,20,.45)'; g.fillRect(0, y0, 1024, 2.4);
      g.fillStyle = 'rgba(255,245,220,.35)'; g.fillRect(0, y0 + 2.4, 1024, 1.4);
    }
    return c;
  }
  /* napperon de lin sous chaque panneau */
  function linenCanvas() {
    var c = canvas(192, 192), g = c.getContext('2d'), r = mul(5);
    g.fillStyle = '#f7ecd3'; g.fillRect(0, 0, 192, 192);
    for (var i = 0; i < 192; i += 2) {
      g.fillStyle = 'rgba(150,115,60,' + (.05 + r() * .07) + ')'; g.fillRect(0, i, 192, 1);
      g.fillStyle = 'rgba(150,115,60,' + (.05 + r() * .07) + ')'; g.fillRect(i, 0, 1, 192);
    }
    for (var n = 0; n < 500; n++) { g.fillStyle = 'rgba(255,255,255,' + r() * .25 + ')'; g.fillRect(r() * 192, r() * 192, 1.5, 1); }
    return c;
  }
  /* gabarit de papier (case vide) : papier crème, bord piqué */
  function hexPath(g, cx, cy, rad) { for (var k = 0; k < 6; k++) { var a = Math.PI / 2 + k * Math.PI / 3, x = cx + Math.cos(a) * rad, y = cy - Math.sin(a) * rad; if (k === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.closePath(); }
  function paperCanvas(mode) {
    var c = canvas(256, 256), g = c.getContext('2d'), r = mul(mode === 'gold' ? 9 : 3);
    g.fillStyle = mode === 'miss' ? '#fff1e8' : '#f6ecd6'; g.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 300; i++) { g.fillStyle = 'rgba(140,105,55,' + r() * .06 + ')'; g.fillRect(r() * 256, r() * 256, 2 + r() * 8, 1); }
    g.lineWidth = 6; g.setLineDash([14, 10]);
    g.strokeStyle = mode === 'gold' ? '#e0a40b' : mode === 'miss' ? '#d7263d' : '#a98d4a';
    g.beginPath(); hexPath(g, 128, 128, 104); g.stroke();
    if (mode === 'gold') { g.setLineDash([]); g.lineWidth = 3; g.strokeStyle = '#f4c20d'; g.beginPath(); hexPath(g, 128, 128, 80); g.stroke(); g.fillStyle = '#e0a40b'; g.font = '700 70px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('✦', 128, 132); }
    if (mode === 'miss') { g.setLineDash([]); g.fillStyle = '#d7263d'; g.font = '800 110px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 128, 138); }
    return c;
  }
  /* dos d'une carte du memory : toile de lin et gros bouton */
  function backCanvas(gold) {
    var c = canvas(256, 256), g = c.getContext('2d'), r = mul(21);
    g.fillStyle = '#9a8a7d'; g.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 256; i += 3) { g.fillStyle = 'rgba(255,255,255,' + (.04 + r() * .06) + ')'; g.fillRect(0, i, 256, 1); g.fillStyle = 'rgba(40,25,10,' + (.04 + r() * .06) + ')'; g.fillRect(i, 0, 1, 256); }
    g.beginPath(); g.arc(128, 128, 62, 0, 6.3); g.fillStyle = gold ? '#f7d36a' : '#fff3d6'; g.fill();
    g.lineWidth = 5; g.strokeStyle = gold ? '#b9820a' : '#d7263d'; g.setLineDash([9, 7]); g.beginPath(); g.arc(128, 128, 50, 0, 6.3); g.stroke(); g.setLineDash([]);
    g.fillStyle = gold ? '#b9820a' : '#8f1425'; [[-12, -12], [12, -12], [-12, 12], [12, 12]].forEach(function (d) { g.beginPath(); g.arc(128 + d[0], 128 + d[1], 5, 0, 6.3); g.fill(); });
    return c;
  }

  /* ---------- géométrie : coussin hexagonal rembourré (pointe en haut, rayon 1) ---------- */
  function ring(r, z) { var a = []; for (var k = 0; k < 6; k++) { var t = Math.PI / 2 + k * Math.PI / 3; a.push([Math.cos(t) * r, Math.sin(t) * r, z]); } return a; }
  function padGeometry() {
    var rings = [ring(1, 0), ring(1, .09), ring(.94, .15), ring(.72, .19)], pos = [], uv = [], idx = [];
    function vtx(p) { pos.push(p[0], p[1], p[2]); uv.push(.5 + p[0] / 2, .5 + p[1] / 2); return pos.length / 3 - 1; }
    var ids = rings.map(function (rg) { return rg.map(vtx); });
    var c = vtx([0, 0, .215]);
    for (var l = 0; l < 3; l++) for (var k = 0; k < 6; k++) { var k1 = (k + 1) % 6, a = ids[l][k], a1 = ids[l][k1], b = ids[l + 1][k], b1 = ids[l + 1][k1]; idx.push(a, a1, b1, a, b1, b); }
    for (var j = 0; j < 6; j++) idx.push(c, ids[3][j], ids[3][(j + 1) % 6]);
    var f = ids[0]; for (var m = 1; m < 5; m++) idx.push(f[0], f[m + 1], f[m]); // dessous
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  /* points de couture : traits courts le long des six côtés */
  function threadGeometry() {
    var pos = [], idx = [], rr = .83, z = .185, N = 7, len = .085, wid = .024;
    for (var k = 0; k < 6; k++) {
      var a0 = Math.PI / 2 + k * Math.PI / 3, a1 = a0 + Math.PI / 3, x0 = Math.cos(a0) * rr, y0 = Math.sin(a0) * rr, x1 = Math.cos(a1) * rr, y1 = Math.sin(a1) * rr;
      var dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
      for (var i = 0; i < N; i++) {
        var t = (i + .5) / N, cx = x0 + dx * t, cy = y0 + dy * t, b = pos.length / 3;
        pos.push(cx - ux * len / 2 - nx * wid / 2, cy - uy * len / 2 - ny * wid / 2, z, cx + ux * len / 2 - nx * wid / 2, cy + uy * len / 2 - ny * wid / 2, z,
          cx + ux * len / 2 + nx * wid / 2, cy + uy * len / 2 + ny * wid / 2, z, cx - ux * len / 2 + nx * wid / 2, cy - uy * len / 2 + ny * wid / 2, z);
        idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  var PAD = padGeometry(), THREAD = threadGeometry();

  /* ---------- matières ---------- */
  var loader = new THREE.TextureLoader(), fabTex = {}, matCache = {}, hintMats = [];
  function pad2(n) { return String(n).padStart(2, '0'); }
  function fabricTexture(i) {
    if (fabTex[i]) return fabTex[i];
    var t = loader.load('tissus/' + pad2(i) + '.webp', function () { var arr = fabMats[i]; if (arr) arr.forEach(function (m) { m.needsUpdate = true; }); });
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; fabTex[i] = t; return t;
  }
  var fabMats = {};
  var STATE = {
    base: {}, sel: { emissive: 0xd7263d, ei: .22 }, bad: { emissive: 0xff1a1a, ei: .55 }, hint: { emissive: 0xffc83a, ei: .3, hint: true },
    found: { emissive: 0xffd45a, ei: .14 }, dim: { op: .3 }
  };
  function fabricMaterial(i, st) {
    var key = i + ':' + st; if (matCache[key]) return matCache[key];
    var t = fabricTexture(i), s = STATE[st] || STATE.base;
    var m = new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 1.1, roughness: .92, metalness: 0 });
    if (s.emissive) { m.emissive = new THREE.Color(s.emissive); m.emissiveIntensity = s.ei; }
    if (s.op) { m.transparent = true; m.opacity = s.op; }
    if (s.hint) hintMats.push(m);
    (fabMats[i] = fabMats[i] || []).push(m); matCache[key] = m; return m;
  }
  var TCACHE = {};
  function paperMaterial(mode, st) {
    var key = 'p' + mode + st; if (TCACHE[key]) return TCACHE[key];
    var m = new THREE.MeshStandardMaterial({ map: TCACHE['t' + mode] || (TCACHE['t' + mode] = tex(paperCanvas(mode))), roughness: .95 });
    if (st === 'sel') { m.emissive = new THREE.Color(0xd7263d); m.emissiveIntensity = .2; }
    if (st === 'bad') { m.emissive = new THREE.Color(0xff1a1a); m.emissiveIntensity = .5; }
    if (st === 'hint') { m.emissive = new THREE.Color(0xffc83a); m.emissiveIntensity = .3; hintMats.push(m); }
    TCACHE[key] = m; return m;
  }
  function backMaterial(gold, st) {
    var key = 'b' + gold + st; if (TCACHE[key]) return TCACHE[key];
    var m = new THREE.MeshStandardMaterial({ map: TCACHE['tb' + gold] || (TCACHE['tb' + gold] = tex(backCanvas(gold))), roughness: .95 });
    if (st === 'hint') { m.emissive = new THREE.Color(0xffc83a); m.emissiveIntensity = .3; hintMats.push(m); }
    TCACHE[key] = m; return m;
  }
  var threadMat = new THREE.MeshStandardMaterial({ color: 0xfff4dc, roughness: 1 });
  var threadGold = new THREE.MeshStandardMaterial({ color: 0xf4c20d, roughness: .6, emissive: 0x6a4a00, emissiveIntensity: .35 });

  /* ---------- lumière, table ---------- */
  var hemi = new THREE.HemisphereLight(0xfff4e0, 0xc9a56b, 1.15); scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xfff0d2, 2.6); sun.castShadow = true; scene.add(sun, sun.target);
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .6; sun.shadow.radius = 3;
  var table, tableMat = new THREE.MeshStandardMaterial({ map: tex(woodCanvas()), roughness: .85 });
  table = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), tableMat); table.receiveShadow = true; scene.add(table);

  function resize() {
    var r = app.getBoundingClientRect(); W = Math.max(2, r.width | 0); H = Math.max(2, r.height | 0);
    renderer.setSize(W, H, false);
    D = Math.max(W, H) * 2.2;
    camera.aspect = W / H; camera.fov = 2 * Math.atan(H / 2 / D) * 180 / Math.PI; camera.near = 10; camera.far = D * 3; camera.updateProjectionMatrix();
    camera.position.set(W / 2, H / 2, D); camera.lookAt(W / 2, H / 2, 0);
    table.position.set(W / 2, H / 2, -3); table.scale.set(W + 40, H + 40, 1);
    var S = Math.hypot(W, H) * .6, sc = sun.shadow.camera;
    sc.left = -S; sc.right = S; sc.top = S; sc.bottom = -S; sc.near = 10; sc.far = D * 3; sc.updateProjectionMatrix();
    sun.position.set(W / 2 - D * .45, H / 2 + D * .5, D * .85); sun.target.position.set(W / 2, H / 2, 0);
    var ms = Math.min(W, H) < 700 ? 1024 : 2048;
    if (sun.shadow.mapSize.x !== ms) { sun.shadow.mapSize.set(ms, ms); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  }
  resize();
  window.addEventListener('resize', resize); window.addEventListener('orientationchange', function () { setTimeout(resize, 120); });
  if (window.ResizeObserver) new ResizeObserver(resize).observe(app);

  /* ---------- pièces : une par élément .hx de la page ---------- */
  var live = new Map(), mats = new Map(), matGeo = {}, linen = tex(linenCanvas(), true);
  linen.repeat.set(1 / 192, 1 / 192);
  var linenMat = new THREE.MeshStandardMaterial({ map: linen, roughness: 1 });

  function pieceFor(el) {
    var p = live.get(el);
    if (!p) {
      var g = new THREE.Group(), pad = new THREE.Mesh(PAD, threadMat), th = new THREE.Mesh(THREAD, threadMat), paper = new THREE.Mesh(PAD, threadMat);
      pad.castShadow = pad.receiveShadow = true; paper.castShadow = paper.receiveShadow = true; th.receiveShadow = false;
      g.add(pad, th, paper); scene.add(g); p = { g: g, pad: pad, th: th, paper: paper, seen: 0 }; live.set(el, p);
    }
    return p;
  }

  var frame = 0, t0 = performance.now();
  function syncPieces(now) {
    frame++;
    var els = document.querySelectorAll('.screen.on .hx, body > .hx.ghost'), vw = window.innerWidth, vh = window.innerHeight, ar = app.getBoundingClientRect();
    for (var n = 0; n < els.length; n++) {
      var el = els[n], inner = el.firstElementChild; if (!inner) continue;
      var r = inner.getBoundingClientRect();
      if (r.width < 3 || r.height < 3 || r.right < 0 || r.left > vw || r.bottom < 0 || r.top > vh) continue;
      var p = pieceFor(el); p.seen = frame;
      var c = el.classList, ghost = c.contains('ghost'), s = el._s, st = 'base', z = 1;
      if (c.contains('bad')) st = 'bad'; else if (c.contains('hint')) st = 'hint'; else if (c.contains('sel')) st = 'sel';
      else if (c.contains('no') || (el.style.opacity !== '' && +el.style.opacity < .9)) st = 'dim';
      var sx = r.width / 1.7320508, sy = r.height / 2, cx = r.left - ar.left + r.width / 2, cy = ar.height - (r.top - ar.top + r.height / 2);
      var kind;
      if (c.contains('card') && !c.contains('f') && !c.contains('m')) kind = 'back';
      else if ((c.contains('slot') && !c.contains('ok')) || c.contains('miss')) kind = c.contains('miss') ? 'miss' : (c.contains('gold') ? 'gold' : 'paper');
      else kind = s ? 'fab' : 'paper';
      if (kind === 'fab' && c.contains('m') && st === 'base') st = 'found';
      var lift = 0;
      if (ghost) lift = .95; else if (st === 'sel') lift = .22; else if (st === 'hint') lift = .1 + .05 * Math.sin(now * .006);
      p.g.position.set(cx, cy, 1 + lift * sy); p.g.scale.set(sx, sy, sy);
      var fab = kind === 'fab', backK = kind === 'back';
      p.pad.visible = fab || backK; p.th.visible = fab || backK; p.paper.visible = !(fab || backK);
      if (fab) { p.pad.material = fabricMaterial(s.i, st); p.th.material = c.contains('gold') ? threadGold : threadMat; }
      else if (backK) { p.pad.material = backMaterial(c.contains('gold'), st === 'hint' ? 'hint' : 'base'); p.th.material = c.contains('gold') ? threadGold : threadMat; }
      else { p.paper.material = paperMaterial(kind, st === 'bad' ? 'bad' : st === 'sel' ? 'sel' : st === 'hint' ? 'hint' : 'base'); p.paper.scale.z = .35; }
      if (kind === 'paper' && st === 'dim') p.paper.material.opacity = 1;
    }
    live.forEach(function (p, el) { if (p.seen !== frame) { scene.remove(p.g); live.delete(el); } });
  }

  /* napperons : un tissu de lin sous chaque panneau de jeu */
  function syncMats() {
    var ps = document.querySelectorAll('.screen.on .panel'), ar = app.getBoundingClientRect(), used = new Set();
    ps.forEach(function (el) {
      var r = el.getBoundingClientRect(); if (r.width < 20 || r.height < 20) return;
      var m = mats.get(el);
      if (!m) { m = { mesh: new THREE.Mesh(new THREE.BufferGeometry(), linenMat), key: '' }; m.mesh.receiveShadow = true; m.mesh.castShadow = true; scene.add(m.mesh); mats.set(el, m); }
      var key = (r.width | 0) + 'x' + (r.height | 0);
      if (m.key !== key) {
        if (!matGeo[key]) { var w = r.width, h = r.height, rad = 16, s = new THREE.Shape(); s.moveTo(-w / 2 + rad, -h / 2); s.lineTo(w / 2 - rad, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + rad); s.lineTo(w / 2, h / 2 - rad); s.quadraticCurveTo(w / 2, h / 2, w / 2 - rad, h / 2); s.lineTo(-w / 2 + rad, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - rad); s.lineTo(-w / 2, -h / 2 + rad); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + rad, -h / 2); matGeo[key] = new THREE.ShapeGeometry(s, 6); }
        if (Object.keys(matGeo).length > 40) { for (var k in matGeo) if (k !== key) { matGeo[k].dispose(); delete matGeo[k]; } }
        m.mesh.geometry = matGeo[key]; m.key = key;
      }
      m.mesh.position.set(r.left - ar.left + r.width / 2, ar.height - (r.top - ar.top + r.height / 2), 0); m.mesh.visible = true; used.add(el);
    });
    mats.forEach(function (m, el) { if (!used.has(el)) { scene.remove(m.mesh); mats.delete(el); } });
  }

  /* ---------- étincelles de fils (courtes, au-dessus des pièces) ---------- */
  var NP = 160, pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3), pVel = new Float32Array(NP * 3), pLife = new Float32Array(NP), pNext = 0;
  var pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  var dot = canvas(32, 32), dg = dot.getContext('2d'); dg.beginPath(); dg.arc(16, 16, 12, 0, 6.3); dg.fillStyle = '#fff'; dg.fill();
  var pMat = new THREE.PointsMaterial({ size: 7, sizeAttenuation: false, vertexColors: true, map: new THREE.CanvasTexture(dot), transparent: true, alphaTest: .3, depthWrite: false });
  var pts = new THREE.Points(pg, pMat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  for (var i0 = 0; i0 < NP; i0++) { pPos[i0 * 3 + 2] = -999; }
  var CORDES = [0xd7263d, 0xf4c20d, 0x1f6fb5, 0x2e9e5b, 0xe75a9b, 0xf28c28];
  function burst(x, y, n, gold) {
    var ar = app.getBoundingClientRect(), wx = x - ar.left, wy = ar.height - (y - ar.top);
    for (var i = 0; i < n; i++) {
      var k = pNext++ % NP, a = Math.random() * 6.283, sp = 60 + Math.random() * 190, col = new THREE.Color(gold ? 0xf4c20d : CORDES[(Math.random() * CORDES.length) | 0]);
      pPos[k * 3] = wx; pPos[k * 3 + 1] = wy; pPos[k * 3 + 2] = 70; pVel[k * 3] = Math.cos(a) * sp; pVel[k * 3 + 1] = Math.sin(a) * sp + 40; pVel[k * 3 + 2] = 0; pLife[k] = .55 + Math.random() * .35;
      pCol[k * 3] = col.r; pCol[k * 3 + 1] = col.g; pCol[k * 3 + 2] = col.b;
    }
    pg.attributes.color.needsUpdate = true;
  }
  function stepParticles(dt) {
    for (var k = 0; k < NP; k++) {
      if (pLife[k] <= 0) { if (pPos[k * 3 + 2] > -900) pPos[k * 3 + 2] = -999; continue; }
      pLife[k] -= dt; pVel[k * 3 + 1] -= 260 * dt; pPos[k * 3] += pVel[k * 3] * dt; pPos[k * 3 + 1] += pVel[k * 3 + 1] * dt;
      if (pLife[k] <= 0) pPos[k * 3 + 2] = -999;
    }
    pg.attributes.position.needsUpdate = true;
  }

  /* ---------- pétales de frangipanier : seulement sur le menu et la liste des niveaux ---------- */
  var petalShape = new THREE.Shape(); petalShape.moveTo(0, -14); petalShape.bezierCurveTo(14, -8, 12, 12, 0, 16); petalShape.bezierCurveTo(-12, 12, -14, -8, 0, -14);
  var NPET = 12, petals = new THREE.InstancedMesh(new THREE.ShapeGeometry(petalShape, 6), new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide }), NPET);
  petals.castShadow = true; petals.frustumCulled = false; scene.add(petals);
  var PCOL = [0xfffaf0, 0xffe3ec, 0xf9d65a, 0xfff3c9], pet = [], rp = mul(99), dummy = new THREE.Object3D();
  for (var pi = 0; pi < NPET; pi++) { pet.push({ x: rp(), y: rp(), ph: rp() * 6.3, sp: .02 + rp() * .03, sw: 20 + rp() * 40, rot: rp() * 6.3, sc: .8 + rp() * .7 }); petals.setColorAt(pi, new THREE.Color(PCOL[pi % 4])); }
  function stepPetals(dt, now, show) {
    petals.visible = show; if (!show) return;
    for (var i = 0; i < NPET; i++) {
      var q = pet[i]; q.y -= q.sp * dt; if (q.y < -.05) { q.y = 1.05; q.x = Math.random(); }
      dummy.position.set(q.x * W + Math.sin(now * .0006 + q.ph) * q.sw, q.y * H, 40 + (i % 3) * 14);
      dummy.rotation.set(now * .0007 + q.ph, now * .0005 + q.rot, q.rot + Math.sin(now * .0004 + q.ph)); dummy.scale.setScalar(q.sc); dummy.updateMatrix(); petals.setMatrixAt(i, dummy.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;
  }

  /* ---------- boucle : KwFX Perf règle la définition du rendu ---------- */
  var perf = null;
  try { if (window.KwFX_PERF && KwFX_PERF.installer) perf = KwFX_PERF.installer({ nom: 'tapis-mendiant-2', renderer: renderer, pixelRatioMax: 2, cibleMs: 20 }); } catch (e) { perf = null; }
  var last = performance.now(), running = true, stats = { frames: 0, ms: 0 };
  document.addEventListener('visibilitychange', function () { running = !document.hidden; last = performance.now(); if (running) loop(last); });
  window.addEventListener('pagehide', function () { running = false; });
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); running = false; });
  cv.addEventListener('webglcontextrestored', function () { running = true; last = performance.now(); loop(last); });

  function loop(now) {
    if (!running) return;
    requestAnimationFrame(loop);
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    if (perf && perf.image) { try { perf.image(now); } catch (e) {} }
    var s0 = performance.now();
    var calm = document.querySelector('#game.on') == null;
    for (var h = 0; h < hintMats.length; h++) hintMats[h].emissiveIntensity = .28 + .2 * Math.sin(now * .006);
    syncMats(); syncPieces(now); stepParticles(dt); stepPetals(dt, now, calm);
    renderer.render(scene, camera);
    stats.frames++; stats.ms += performance.now() - s0;
  }

  document.body.classList.add('g3d');
  requestAnimationFrame(loop);
  window.KW3D = {
    actif: true, burst: burst, renderer: renderer, scene: scene,
    stats: function () { return { images: stats.frames, msParImage: stats.frames ? stats.ms / stats.frames : 0, pieces: live.size, pixelRatio: renderer.getPixelRatio(), perf: perf && perf.etat ? perf.etat() : null, appels: renderer.info.render.calls, triangles: renderer.info.render.triangles }; }
  };
})();
