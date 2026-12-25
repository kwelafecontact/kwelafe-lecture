/*!
 * KwFX Empreintes v1.0 : un sol qu'on ne traverse pas et qui garde les traces
 * Kwélafé Production · kwelafeproduction.com
 *
 * Règle (24 décembre 2026) : dans un jeu avec une carte, ni le joueur, ni un véhicule, ni la caméra ne passent sous le sol ;
 * le sol réagit (traces de pneus, pas, trou d'explosion).
 *
 *   KwFX_EMPREINTES.corps(sol, x, z, r)                  plus haut point du sol sous un corps de rayon r
 *   KwFX_EMPREINTES.hauteurOeil(oeil, cible, sol, marge) hauteur minimale d'un œil : il reste dehors et voit par-dessus les crêtes
 *   KwFX_EMPREINTES.garder(cam, cible, sol, opt)         remonte la caméra three.js si besoin (à appeler juste avant le rendu)
 *   E = KwFX_EMPREINTES.creer({ THREE, scene, unite })   unite : unités de la scène pour un mètre
 *     E.pneu(cle, x, y, z, largeur, force, terre)        un point de contact d'une roue (y : le sol sous la roue) ; force 0 coupe la trace
 *     E.pas(cle, x, y, z, cap)                           une empreinte de pied (gauche et droite à tour de rôle)
 *     E.trou(x, z, rayon, sol)                           un trou d'explosion (rayon en mètres) ; seulement si le jeu a une explosion
 *     E.vider()
 *   Toutes les longueurs données à E sont en unités de la scène, sauf largeur et rayon (mètres).
 */
(function (global) {
  'use strict';
  function corps(sol, x, z, r) { var h = sol(x, z); if (r > 0) h = Math.max(h, sol(x + r, z), sol(x - r, z), sol(x, z + r), sol(x, z - r)); return h; }
  /* oeil, cible : {x,y,z}. Le long du regard, de la cible vers l'œil, rien ne doit passer au-dessus de la ligne. */
  function hauteurOeil(oeil, cible, sol, marge) {
    var y = sol(oeil.x, oeil.z) + marge, plafond = cible.y + Math.hypot(oeil.x - cible.x, oeil.z - cible.z) * 2.5 + marge;
    for (var i = 4; i < 16; i++) { var f = i / 16, h = sol(cible.x + (oeil.x - cible.x) * f, cible.z + (oeil.z - cible.z) * f) + marge * .4; y = Math.max(y, Math.min(plafond, cible.y + (h - cible.y) / f)); }
    return Math.max(oeil.y, y);
  }
  /* Les quatre coins du plan proche : c'est par eux qu'on voit sous le sol, avant même que l'œil y soit. */
  function degagement(cam, sol, marge) {
    var t = Math.tan(cam.fov * Math.PI / 360) / (cam.zoom || 1), n = cam.near, m = cam.matrixWorld.elements, manque = 0;
    for (var i = 0; i < 4; i++) {
      var a = (i & 1 ? 1 : -1) * n * t * cam.aspect, b = (i & 2 ? 1 : -1) * n * t, c = -n,
        x = cam.position.x + m[0] * a + m[4] * b + m[8] * c, y = cam.position.y + m[1] * a + m[5] * b + m[9] * c, z = cam.position.z + m[2] * a + m[6] * b + m[10] * c;
      manque = Math.max(manque, sol(x, z) + marge - y);
    }
    return manque;
  }
  function garder(cam, cible, sol, opt) {
    var marge = opt.marge, y = cible ? hauteurOeil(cam.position, cible, sol, marge) : Math.max(cam.position.y, sol(cam.position.x, cam.position.z) + marge), monte = y - cam.position.y;
    if (monte > marge * .2) { /* on garde le même regard, et son inclinaison */
      var haut = cam.up.clone().set(0, 1, 0).applyQuaternion(cam.quaternion); cam.position.y = y; if (cible) { var u = cam.up.clone(); cam.up.copy(haut); cam.lookAt(cible.x, cible.y, cible.z); cam.up.copy(u); }
    } else cam.position.y = y;
    cam.updateMatrixWorld(true); var d = degagement(cam, sol, marge * .25); if (d > 0) { cam.position.y += d; cam.updateMatrixWorld(true); }
    return monte + Math.max(0, d);
  }

  /* ---------------------------------------------------------------- les traces */
  function hasard(i) { var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function texture(THREE, peindre, l, h) { var c = document.createElement('canvas'); c.width = l; c.height = h; var g = c.getContext('2d'), d = g.createImageData(l, h); for (var y = 0; y < h; y++) for (var x = 0; x < l; x++) { var k = (y * l + x) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = 255; d.data[k + 3] = 255 * Math.max(0, Math.min(1, peindre((x + .5) / l, (y + .5) / h, x + y * l))); } g.putImageData(d, 0, 0); var t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
  function bord(u, a) { return Math.min(1, Math.min(u, 1 - u) / a); }
  /* la bande de roulement : deux rainures et des pavés en chevrons */
  function pneuTex(THREE) { return texture(THREE, function (u, v, i) { var chev = (v * 3 + Math.abs(u - .5) * 1.4) % 1, a = .92; if (Math.abs(u - .33) < .045 || Math.abs(u - .67) < .045) a = .22; else if (chev < .28) a = .34; return a * bord(u, .1) * (.72 + .28 * hasard(i)); }, 64, 128); }
  function piedTex(THREE) { return texture(THREE, function (u, v, i) { var x = (u - .5) * 2, y = (.5 - v) * 2, /* le haut du canevas est le bout du pied */ semelle = Math.hypot(x / .78, (y - .28) / .62), talon = Math.hypot(x / .62, (y + .62) / .34); return Math.max(1 - semelle, 1 - talon) * 3 * (.7 + .3 * hasard(i)) * (((1 - v) * 9) % 1 < .25 && y > -.2 ? .5 : 1); }, 64, 128); }

  function creer(o) {
    var THREE = o.THREE, scene = o.scene, U = o.unite || 1, CAP = o.capacite || 500, MAX = o.morceaux || 8;
    var LEVE = .025 * U, texP = pneuTex(THREE), texF = piedTex(THREE), trous = [];
    function Bandes(tex) {
      var m = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10 });
      var L = [], cur = null;
      function neuf(x, y, z) {
        var c;
        if (L.length < MAX) { var g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array(CAP * 12), 3), T = new THREE.BufferAttribute(new Float32Array(CAP * 8), 2), C = new THREE.BufferAttribute(new Float32Array(CAP * 16), 4), I = new Uint16Array(CAP * 6); P.setUsage(THREE.DynamicDrawUsage); T.setUsage(THREE.DynamicDrawUsage); C.setUsage(THREE.DynamicDrawUsage); for (var i = 0; i < CAP; i++) I.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6); g.setAttribute('position', P); g.setAttribute('uv', T); g.setAttribute('color', C); g.setIndex(new THREE.BufferAttribute(I, 1)); c = new THREE.Mesh(g, m); c.frustumCulled = false; c.renderOrder = 1; scene.add(c); }
        else c = L.shift();
        c.position.set(x, y, z); c.userData.n = 0; c.geometry.setDrawRange(0, 0); L.push(c); return c;
      }
      /* un quadrilatère : p0 p1 (arrière), p2 p3 (avant), en coordonnées de la scène. Les sommets sont comptés depuis le morceau : les nombres restent petits. */
      this.ajouter = function (p, v0, v1, coul, alpha0, alpha1) {
        if (!cur || cur.userData.n >= CAP || Math.abs(p[0] - cur.position.x) > 300 * U || Math.abs(p[2] - cur.position.z) > 300 * U) cur = neuf(p[0], p[1], p[2]);
        var g = cur.geometry, i = cur.userData.n++, P = g.attributes.position, T = g.attributes.uv, C = g.attributes.color;
        for (var k = 0; k < 4; k++) { P.setXYZ(i * 4 + k, p[k * 3] - cur.position.x, p[k * 3 + 1] - cur.position.y, p[k * 3 + 2] - cur.position.z); T.setXY(i * 4 + k, k % 2, k < 2 ? v0 : v1); C.setXYZW(i * 4 + k, coul[0], coul[1], coul[2], k < 2 ? alpha0 : alpha1); }
        [[P, 12], [T, 8], [C, 16]].forEach(function (a) { a[0].addUpdateRange(i * a[1], a[1]); a[0].needsUpdate = true; });
        g.setDrawRange(0, cur.userData.n * 6);
      };
      this.vider = function () { L.forEach(function (c) { scene.remove(c); c.geometry.dispose(); }); L = []; cur = null; };
      this.compte = function () { return L.reduce(function (s, c) { return s + c.userData.n; }, 0); };
      this.morceaux = function () { return L; };
    }
    var pneus = new Bandes(texP), pieds = new Bandes(texF), roues = {}, marches = {};
    var TERRE = [.10, .062, .032], GOMME = [.012, .012, .012];
    var E = {
      pneu: function (cle, x, y, z, largeur, force, terre) {
        var r = roues[cle], w = largeur * U / 2;
        if (!force) { delete roues[cle]; return; }
        if (!r) { roues[cle] = { x: x, y: y, z: z, v: 0, a: 0, g: null }; return; }
        var dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz);
        if (d > 3 * U || Math.abs(y - r.y) > 1.5 * U) { roues[cle] = { x: x, y: y, z: z, v: 0, a: 0, g: null }; return; }   /* saut ou reprise ailleurs */
        if (d < .22 * U) return;
        var nx = -dz / d * w, nz = dx / d * w, g0 = r.g || [r.x + nx, r.y + LEVE, r.z + nz, r.x - nx, r.y + LEVE, r.z - nz], g1 = [x + nx, y + LEVE, z + nz, x - nx, y + LEVE, z - nz], v1 = r.v + d / (.55 * U);
        pneus.ajouter(g0.concat(g1), r.v, v1, terre ? TERRE : GOMME, r.a, force);
        r.x = x; r.y = y; r.z = z; r.v = v1; r.a = force; r.g = g1;
      },
      pas: function (cle, x, y, z, cap) {
        var m = marches[cle] || (marches[cle] = { x: x, z: z, n: 0 });
        if (Math.hypot(x - m.x, z - m.z) < .65 * U) return;
        m.x = x; m.z = z; var g = m.n++ % 2 ? 1 : -1, s = Math.sin(cap), c = Math.cos(cap), cx = x + c * .11 * g * U, cz = z - s * .11 * g * U, lx = c * .075 * U, lz = -s * .075 * U, ax = s * .15 * U, az = c * .15 * U, h = y + LEVE;
        pieds.ajouter([cx - ax + lx, h, cz - az + lz, cx - ax - lx, h, cz - az - lz, cx + ax + lx, h, cz + az + lz, cx + ax - lx, h, cz + az - lz], 0, 1, TERRE, .6, .6);
      },
      trou: function (x, z, rayon, sol) { var t = trou(THREE, rayon, U, x, z, sol); scene.add(t); trous.push(t); if (trous.length > 12) oter(trous.shift()); return t; },
      vider: function () { pneus.vider(); pieds.vider(); roues = {}; marches = {}; trous.forEach(oter); trous = []; },
      etat: function () { return { pneus: pneus.compte(), pas: pieds.compte(), trous: trous.length }; },
      objets: function () { return pneus.morceaux().concat(pieds.morceaux(), trous); }
    };
    function oter(t) { scene.remove(t); t.traverse(function (m) { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); }
    return E;
  }

  /* ---------------------------------------------------------------- le trou d'explosion
     Un disque posé sur le sol : à l'intérieur, chaque pixel suit le regard jusqu'au fond d'une cuvette (la profondeur se voit sous tous les angles) ;
     autour, un bourrelet de terre en relief et des éclats. Le maillage du terrain n'est pas creusé. */
  var VS = 'varying vec3 vL; varying vec3 vO;\n#include <common>\n#include <logdepthbuf_pars_vertex>\nvoid main(){ vL = position; vO = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n#include <logdepthbuf_vertex>\n}';
  var FS = 'uniform float R, D; varying vec3 vL; varying vec3 vO;\n#include <common>\n#include <logdepthbuf_pars_fragment>\n' +
    'float h2(vec2 p){ return fract(sin(dot(p, vec2(41.7, 289.3))) * 43758.5); }\nfloat br(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }\n' +
    'float fond(vec2 p){ float q = clamp(1.0 - dot(p, p) / (R*R), 0.0, 1.0); return -D * q * (0.85 + 0.3 * br(p * 7.0 / R)); }\n' +
    'void main(){\n#include <logdepthbuf_fragment>\n float d = length(vL.xz) / R; float n = br(vL.xz * 9.0 / R) * .6 + br(vL.xz * 27.0 / R) * .4; vec3 terre = vec3(.20, .12, .065);\n' +
    ' if (d < 1.0) { vec3 p = vL; vec3 v = normalize(vL - vO); float pas = D * 2.4 / 40.0 / max(-v.y, 0.12); for (int i = 0; i < 40; i++) { if (p.y <= fond(p.xz)) break; p += v * pas; }\n' +
    '  float e = R * .04; vec3 N = normalize(vec3(fond(p.xz - vec2(e,0)) - fond(p.xz + vec2(e,0)), 2.0*e, fond(p.xz - vec2(0,e)) - fond(p.xz + vec2(0,e))));\n' +
    '  float prof = clamp(-p.y / D, 0.0, 1.0); float soleil = max(dot(N, normalize(vec3(.5, .75, .3))), 0.0); vec3 c = mix(terre * 1.25, vec3(.035, .026, .02), smoothstep(.35, 1.0, prof)); c *= (.35 + .95 * soleil) * (.65 + .7 * n);\n' +
    '  gl_FragColor = vec4(c, 1.0); }\n' +
    ' else { float a = 1.0 - smoothstep(1.15, 2.1, d + (n - .5) * .9); float brule = 1.0 - smoothstep(1.0, 1.55, d + (br(vL.xz*4.0/R) - .5) * .6); vec3 c = mix(terre * (.7 + .9 * n), vec3(.05, .04, .035), brule * .7);\n' +
    '  gl_FragColor = vec4(c, a); if (a < .02) discard; }\n#include <colorspace_fragment>\n}';
  function trou(THREE, rayon, U, x, z, sol) {
    var R = rayon * U, D = R * .55, AN = 48, AR = 14, P = [], I = [], y0 = sol(x, z), i, k;
    for (k = 0; k <= AR; k++) { var d = k / AR * 2.3; for (i = 0; i < AN; i++) { var a = i / AN * Math.PI * 2, px = Math.cos(a) * R * d, pz = Math.sin(a) * R * d, lev = d > 1 ? R * .14 * Math.exp(-Math.pow((d - 1.2) / .2, 2)) * (.6 + .8 * hasard(i * 7 + 3)) : 0; P.push(px, sol(x + px, z + pz) - y0 + lev + .03 * U, pz); } }
    for (k = 0; k < AR; k++) for (i = 0; i < AN; i++) { var u = k * AN + i, v = k * AN + (i + 1) % AN; I.push(u, v, u + AN, v, v + AN, u + AN); }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I);
    var m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { R: { value: R }, D: { value: D } }, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });
    var o = new THREE.Mesh(g, m); o.position.set(x, y0, z); o.renderOrder = 2;
    var cail = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0x4a3524, flatShading: true }), 60), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (i = 0; i < 60; i++) { var an = hasard(i) * 6.2832, dd = R * (1.08 + Math.pow(hasard(i + 60), 2) * 1.5), s = R * (.025 + .07 * Math.pow(hasard(i + 120), 3)), cx = Math.cos(an) * dd, cz = Math.sin(an) * dd; q.setFromEuler(e.set(hasard(i + 1) * 6, hasard(i + 2) * 6, 0)); M.compose(new THREE.Vector3(cx, sol(x + cx, z + cz) - y0 + s * .6, cz), q, new THREE.Vector3(s, s * .7, s)); cail.setMatrixAt(i, M); }
    cail.castShadow = true; o.add(cail); return o;
  }

  var API = { version: '1.0', corps: corps, hauteurOeil: hauteurOeil, degagement: degagement, garder: garder, creer: creer };
  var SAVOIR = {
    sujet: 'sol infranchissable et traces : joueur, véhicules et caméra hors du sol, pneus, pas, trou d\'explosion', version: API.version, date: '2026-12-24', moduleNom: 'kwelafe-fx-empreintes.js',
    resume: 'Dans un jeu avec une carte, rien ne passe sous le sol, pas même la caméra, et le sol garde les traces.',
    quand: ['faire marcher, rouler ou voler sur un terrain', 'placer une caméra près d\'un relief', 'montrer des traces de pneus ou de pas', 'montrer le trou d\'une explosion'],
    regles: [
      'Le joueur et les véhicules se posent sur le sol vraiment dessiné, chaussées et trottoirs compris.',
      'La caméra se garde juste avant le rendu, après tout lissage, par ses quatre coins du plan proche.',
      'Des traces de pneus : dans la terre et l\'herbe toujours, sur le goudron seulement quand le pneu glisse.',
      'Un trou ne vient qu\'après une explosion du jeu, jamais comme décoration.'
    ]
  };
  global.KwFX_EMPREINTES = API;
  if (global.KwFX_SAVOIRS) global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
