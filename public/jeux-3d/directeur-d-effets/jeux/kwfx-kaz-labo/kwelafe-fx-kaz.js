/*!
 * KwFX Kaz v1.0 « Lakaz » (20 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Générateur de kaz créoles en 3D (three.js du Studio, r187). Né de l'artefact « Générateur de kaz créoles » (17-18 déc. 2026),
 * repris tel quel dans le Cœur pour que tout jeu, le Directeur d'effets et les livres puissent fabriquer une kaz.
 *
 *   const K = KwFX_KAZ.creer(THREE, { textures: KwFX_TEXTURES, GLTFLoader, objets: window.KAZ_OBJETS, onObjet: () => rebuild() });
 *   const p = KwFX_KAZ.parametres('lambrequins', { W: 10, wc: '#f6d27a' });   // recette (objet simple, copiable en JSON)
 *   const groupe = K.construire(p);                                            // THREE.Group prêt à poser dans la scène
 *   KwFX_KAZ.controler(p);                                                      // dimensions et couleurs plausibles ?
 *
 * Niveau de preuve : les types (paillote, case à lambrequins, case Tomi, tapenac, villa à arcades...) viennent de la typologie
 * des cases créoles (Habiter La Réunion, maisonscreoles.net, CAUE) : plan, toit, varangue et décor sont sourcés ; les dimensions
 * sont des REPÈRES de l'auteur (les sources n'en donnent presque pas) et sont à faire valider par un architecte du patrimoine.
 * Les poules, le linge, le hamac et les cultures du jardin sont des formes simples, pas des modèles détaillés.
 * Non mesuré sur iPhone ni iPad. Règle de KWélafé : tout modèle 3D passe par Blender ; les objets de jardin (brouette, arrosoir, pelle,
 * râteau) viennent de Blender (nombre d'or) et se chargent par `objets` ; la kaz elle-même est fabriquée par le code.
 */
(function (global) {
  'use strict';
  var VERSION = '1.0';

  // ---------- palettes
  var PW = ['#f4ecd8', '#f6d27a', '#e9b4a6', '#9fc7d9', '#b5d3a5', '#ffffff', '#c9a7d6', '#e7936b', '#f28c1e', '#f7d117', '#4fb3a9', '#2f9ad6', '#e8a0b4', '#8fb5e6'],
    PR = ['#b5412e', '#e0201c', '#3f7a4a', '#7d8790', '#2f5f9a', '#8a5a3a', '#b0425a', '#d98aa0', '#a8b0b6', '#5a3a2a'],
    PT = ['#ffffff', '#2c6f5c', '#7a3b2a', '#fff6df', '#2b4a7a', '#d9b33a', '#2f9ad6', '#d8352f'],
    PS = ['#3f7a4a', '#2f9ad6', '#d8352f', '#ffffff', '#f7d117', '#2c6f5c', '#7a3b2a', '#4fb3a9'],
    PZ = ['#ffffff', '#f28c1e', '#f7d117', '#d8352f', '#3f7a4a', '#2f9ad6'];

  // ---------- types (références : typologie des cases créoles de La Réunion)
  var TYPES = {
    paillote: { n: 'Paillote', I: 'Habitat des premiers habitants : plan rectangulaire, toit très bas en feuilles de vacoa ou paille de canne, sol en terre battue. En 1950 c\'était la maison de la majorité des Réunionnais.', p: { W: 4.5, D: 3.5, H: 1.7, roof: 'hip', rh: 1.5, rm: 'vacoa', varangue: 0, lamb: 0, vol: 0, bonnet: 0, nf: 1, fh: .12, wc: '#c9a96e', rc: '#b79a5a', tc: '#8a6a3a', win: 0 } },
    bois: { n: 'Kaz bois sous tôle', I: 'La petite case populaire : murs en planches peintes, toit de tôle à deux pentes, petite varangue sur le devant, dentelle de bois discrète.', p: { W: 6, D: 4.5, H: 2.4, roof: 'gable', rh: 1.5, rm: 'tole', varangue: 1, vd: 1.4, vit: 0, lamb: 1, vol: 1, bonnet: 0, nf: 1, fh: .5, wc: '#9fc7d9', rc: '#b5412e', tc: '#ffffff', win: 1 } },
    pavillon: { n: 'Maison pavillon', I: 'Le modèle le plus répandu au XVIIIe siècle : plan massé rectangulaire, toit à quatre pans, murs en planches ou bardeaux sur soubassement de pierre, varangue sur colonnes.', p: { W: 9, D: 7, H: 3.2, roof: 'hip', rh: 2.4, rm: 'bardeau', varangue: 1, vd: 2, lamb: 0, vol: 1, bonnet: 0, nf: 1, luc: 1, fh: .7, wc: '#f4ecd8', rc: '#7d8790', tc: '#ffffff', win: 1 } },
    lambrequins: { n: 'Case à lambrequins', I: 'La case créole la plus reconnaissable : varangue en façade, frise de dentelle de bois ou de métal sous l\'auvent, persiennes, bonnets de poinçon sur le toit à quatre pans.', p: { W: 10, D: 7.5, H: 3.4, roof: 'hip', rh: 2.6, rm: 'tole', varangue: 1, vd: 2.4, lamb: 1, vol: 1, bonnet: 0, nf: 1, fh: .8, wc: '#f6d27a', rc: '#b5412e', tc: '#ffffff', win: 1 } },
    etage: { n: 'Grande case à double varangue', I: 'Maison de notable néoclassique : deux niveaux, varangues superposées sur colonnes, garde-corps, bardeaux sur les côtés, toit à quatre pans.', p: { W: 11, D: 8, H: 3.1, roof: 'hip', rh: 2.4, rm: 'tole', varangue: 1, vd: 2.4, lamb: 3, vol: 1, bonnet: 0, nf: 1, fh: .9, wc: '#e9b4a6', rc: '#7d8790', tc: '#ffffff', win: 1, lv: 2 } },
    tomi: { n: 'Case Tomi (Carrousel)', I: 'Case sociale des années 1960-1970 : plan carré, quatre pièces, toit conique à quatre pans, petit bloc cuisine et salle de bains à l\'arrière.', p: { W: 6.5, D: 6.5, H: 2.6, roof: 'hip', rh: 2.2, rm: 'tole', varangue: 1, vd: 1.5, lamb: 0, vol: 0, bonnet: 0, fh: .4, wc: '#b5d3a5', rc: '#b5412e', tc: '#ffffff', win: 1 } },
    tapenac: { n: 'Case tapenac', I: 'Case des cités ouvrières : longue, toit à deux pans, appentis à l\'arrière, deux pièces devant et deux derrière, cuisine à l\'extérieur.', p: { W: 9, D: 4.5, H: 2.5, roof: 'gable', rh: 1.4, rm: 'tole', varangue: 0, vd: 0, lamb: 2, vol: 1, bonnet: 0, fh: .35, wc: '#e7936b', rc: '#7d8790', tc: '#fff6df', win: 1, app: 1 } },
    pignon: { n: 'Case à pignon et volets en Z', I: 'Case colorée à pignon en façade : dentelle de lambrequins le long du toit à deux pentes, volets en Z de couleur vive de chaque côté d\'une porte-fenêtre vitrée, petite terrasse carrelée devant.', p: { W: 8, D: 6.5, H: 2.7, roof: 'gable', gf: 1, rh: 2.3, rm: 'tole', varangue: 0, vd: 0, lamb: 3, vol: 1, bonnet: 0, fh: .3, wc: '#f28c1e', rc: '#b0425a', tc: '#2f9ad6', win: 1, sv: 1, sc: '#2f9ad6', zc: '#f28c1e', door: 1, terr: 1 } },
    villa: { n: 'Villa néoclassique à arcades', I: 'Grande demeure de notable : rez-de-chaussée en arcades, étage à balustrade, façade symétrique aux grandes fenêtres, toit à quatre pans très bas en ardoise ou bardeaux.', p: { W: 13, D: 9, H: 3.7, roof: 'hip', rh: 1.6, rm: 'bardeau', varangue: 1, vd: 2.6, lamb: 0, vol: 1, bonnet: 0, fh: .9, wc: '#8fb5e6', rc: '#7d8790', tc: '#ffffff', win: 1, lv: 2, arcade: 1, sv: 2, sc: '#ffffff', zc: '#c9d7e8', door: 1 } },
    ecran: { n: 'Maison à façade-écran', I: 'Une grande façade décorée, avec colonnes et balustrade, cache un corps de logis plus modeste à l\'arrière, comme à Saint-Denis et Saint-Pierre.', p: { W: 10, D: 7, H: 3.4, roof: 'hip', rh: 2, rm: 'tole', varangue: 1, vd: 2, lamb: 0, vol: 1, bonnet: 0, fh: .8, wc: '#ffffff', rc: '#7d8790', tc: '#d9b33a', win: 1, ecran: 1 } }
  };
  // jardin par défaut de chaque type (0 fleuri, 1 potager, 2 potager et arbres fruitiers)
  var JARDIN = { paillote: 1, bois: 1, tapenac: 1, pignon: 2, tomi: 1, pavillon: 2 };

  // recette de départ d'un type : objet simple, copiable en JSON
  function parametres(type, surcharge) {
    if (!TYPES[type]) throw new Error('KwFX_KAZ : type inconnu « ' + type + ' »');
    var b = TYPES[type].p;
    var P = Object.assign({ type: type, tod: 0, life: 1, wo: 2, gd: JARDIN[type] || 0, sv: 1, sc: '#3f7a4a', zc: '#ffffff', door: 0, gf: 0, terr: 0, jar: 1, gue: 0 }, b);
    P.fh = b.fh;
    return Object.assign(P, surcharge || {});
  }

  // contrôle d'une recette : dimensions et couleurs plausibles (calculs seulement)
  function controler(P) {
    var pb = [], ok = function (c, m) { if (!c) pb.push(m); }, col = /^#[0-9a-f]{6}$/i;
    ok(TYPES[P.type], 'type inconnu : ' + P.type);
    ok(P.W >= 3 && P.W <= 14, 'largeur hors de 3 à 14 m');
    ok(P.D >= 3 && P.D <= 10, 'profondeur hors de 3 à 10 m');
    ok(P.H >= 1.7 && P.H <= 4.2, 'hauteur des murs hors de 1,7 à 4,2 m');
    ['wc', 'rc', 'tc'].forEach(function (k) { ok(col.test(P[k] || ''), 'couleur invalide : ' + k); });
    ok(['tole', 'bardeau', 'vacoa'].indexOf(P.rm) >= 0, 'matière de toit inconnue');
    ok(!P.varangue || P.vd > 0, 'varangue sans profondeur');
    return { ok: pb.length === 0, problemes: pb };
  }

  // ---------- fabrique : tout ce qui a besoin de three.js
  function creer(T, opts) {
    opts = opts || {};
    var OBJ = {};
    var KT = opts.textures || global.KwFX_TEXTURES;
    // objets de jardin modélisés dans Blender (GLB en base64)
    (function () {
      var d = opts.objets || global.KAZ_OBJETS, GL = opts.GLTFLoader;
      if (!d || !GL) return;
      var ld = new GL();
      Object.keys(d).forEach(function (k) {
        try {
          var bin = atob(d[k].b64), u = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
          ld.parse(u.buffer, '', function (g) {
            g.scene.traverse(function (o) { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material) o.material.envMapIntensity = .6; } });
            OBJ[k] = g.scene;
            if (typeof opts.onObjet === 'function') opts.onObjet(k);
          }, function (e) { console.warn('objet', k, e); });
        } catch (e) { console.warn('objet', k, e); }
      });
    })();

    // ---------- textures
    var cv = function (w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); f(g, w, h); var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
    var TX = {
      clap: cv(128, 128, function (g, w, h) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (var i = 0; i < 8; i++) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, i * 16, w, 2); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, i * 16 + 2, w, 2); } }),
      tin: cv(128, 128, function (g, w, h) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (var i = 0; i < 10; i++) { var x = i * 12.8; var gr = g.createLinearGradient(x, 0, x + 12.8, 0); gr.addColorStop(0, 'rgba(0,0,0,.28)'); gr.addColorStop(.5, 'rgba(255,255,255,.3)'); gr.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = gr; g.fillRect(x, 0, 12.8, h); } }),
      shingle: cv(128, 128, function (g, w, h) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (var r = 0; r < 8; r++) for (var q = 0; q < 8; q++) { var o = (r % 2) * 8; g.fillStyle = 'rgba(0,0,0,' + (.05 + Math.random() * .16) + ')'; g.fillRect(q * 16 + o, r * 16, 15, 15); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(q * 16 + o, r * 16 + 14, 16, 2); } }),
      thatch: cv(128, 128, function (g, w, h) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (var i = 0; i < 260; i++) { g.strokeStyle = 'rgba(' + (Math.random() < .5 ? '60,40,0' : '255,255,235') + ',' + (.1 + Math.random() * .25) + ')'; g.lineWidth = 1 + Math.random() * 1.5; var x = Math.random() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (Math.random() - .5) * 6, h); g.stroke(); } }),
      slats: cv(64, 64, function (g, w, h) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (var i = 0; i < 12; i++) { g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(0, i * 5.3 + 2, w, 2.2); } }),
      stone: cv(128, 128, function (g, w, h) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (var r = 0; r < 6; r++) for (var q = 0; q < 5; q++) { var o = (r % 2) * 12; g.fillStyle = 'rgba(0,0,0,' + (.12 + Math.random() * .3) + ')'; g.fillRect(q * 26 + o, r * 22, 24, 20); } }),
      grass: cv(128, 128, function (g, w, h) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (var i = 0; i < 500; i++) { g.fillStyle = 'rgba(' + (Math.random() < .5 ? '0,40,0' : '255,255,200') + ',.12)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 4 + Math.random() * 4); } })
    };
    var MC = new Map();
    // matières de La Réunion de KwFX Textures (gris normalisé pour rester teintable) + relief
    var TXN = {};
    (function () {
      if (!KT || !KT.generer) return;
      var map = { clap: ['bois-peint-blanc', 0.55], tin: ['tole-rouge', 0.5], shingle: ['bardeau', 0.5], thatch: ['chaume-vetiver', 0.5], slats: ['bois-vieilli', 0.4], stone: ['mur-basalte', 0.55], grass: ['herbe', 0.35] };
      Object.keys(map).forEach(function (k) {
        try {
          var nom = map[k][0], fo = map[k][1], img = KT.generer(nom, { taille: 256, graine: 11 }), n = img.w * img.h, m = 0, L = new Float32Array(n);
          for (var i = 0; i < n; i++) { var o = i * 4; L[i] = .299 * img.data[o] + .587 * img.data[o + 1] + .114 * img.data[o + 2]; m += L[i]; }
          m /= n;
          var g = new Uint8ClampedArray(n * 4);
          for (i = 0; i < n; i++) { var v = Math.max(0, Math.min(255, L[i] / m * 215)); g[i * 4] = g[i * 4 + 1] = g[i * 4 + 2] = v; g[i * 4 + 3] = 255; }
          var gi = { w: img.w, h: img.h, data: g }, c = KT.versCanvas(gi), t = new T.CanvasTexture(c);
          t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; TX[k] = t;
          var nm = KT.normales(img, fo * 3), nt = new T.CanvasTexture(KT.versCanvas(nm));
          nt.wrapS = nt.wrapT = T.RepeatWrapping; nt.anisotropy = 8; TXN[k] = nt;
        } catch (e) { console.warn('KwFX Textures: repli', k, e); }
      });
    })();
    function mat(tex, col, rx, ry, extra) {
      rx = rx === undefined ? 1 : rx; ry = ry === undefined ? 1 : ry; extra = extra || {};
      var k = [tex, col, rx.toFixed(2), ry.toFixed(2), JSON.stringify(extra)].join('|');
      if (MC.has(k)) return MC.get(k);
      var m;
      if (tex) {
        var t = TX[tex].clone(); t.needsUpdate = true; t.repeat.set(rx, ry);
        var ex = {};
        if (TXN[tex]) { var n = TXN[tex].clone(); n.needsUpdate = true; n.repeat.set(rx, ry); ex.normalMap = n; ex.normalScale = new T.Vector2(tex == 'tin' ? .9 : .7, tex == 'tin' ? .9 : .7); }
        m = new T.MeshStandardMaterial(Object.assign({ map: t, color: col, roughness: tex == 'tin' ? .55 : .85, metalness: tex == 'tin' ? .35 : 0 }, ex, extra));
      } else m = new T.MeshStandardMaterial(Object.assign({ color: col, roughness: .8 }, extra));
      MC.set(k, m); return m;
    }

    // ---------- outils géométriques
    var sh1 = function (m) { m.castShadow = m.receiveShadow = true; return m; };
    function box(w, h, d, x, y, z, m, par) { var o = sh1(new T.Mesh(new T.BoxGeometry(w, h, d), m)); o.position.set(x, y, z); (par).add(o); return o; }
    function wallBox(W, H, D, x, y, z, tex, col, par) { var s = 1 / 1.2; var ms = [mat(tex, col, D * s, H * s), mat(tex, col, D * s, H * s), mat(null, col), mat(null, col), mat(tex, col, W * s, H * s), mat(tex, col, W * s, H * s)]; var o = sh1(new T.Mesh(new T.BoxGeometry(W, H, D), ms)); o.position.set(x, y + H / 2, z); par.add(o); return o; }
    function poly(pts, uvf, m, par) { var pos = [], uv = []; var tri = function (a, b, c) { [a, b, c].forEach(function (p) { pos.push(p[0], p[1], p[2]); var u = uvf(p, a, b, c); uv.push(u[0], u[1]); }); }; if (pts.length == 4) { tri(pts[0], pts[1], pts[2]); tri(pts[0], pts[2], pts[3]); } else tri(pts[0], pts[1], pts[2]); var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); var o = sh1(new T.Mesh(g, m)); par.add(o); return o; }
    function uvOf(sc2) { return function (p, a, b, c) { var e1 = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), e2 = new T.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = e1.cross(e2); return Math.abs(n.z) > Math.abs(n.x) ? [p[0] * sc2, Math.hypot(p[1], p[2] * .0) * sc2 * 1.4] : [p[2] * sc2, p[1] * sc2 * 1.4]; }; }
    function roofMat(P) { var k = P.rm; return k == 'tole' ? mat('tin', P.rc, 1, 1, { side: T.DoubleSide }) : k == 'bardeau' ? mat('shingle', P.rc, 1, 1, { side: T.DoubleSide }) : mat('thatch', P.rc, 1, 1, { side: T.DoubleSide }); }
    function hipRoof(W, D, h, ov, m, y, par) {
      var a = W / 2 + ov, b = D / 2 + ov, g = new T.Group(); g.position.y = y; var P1, P2;
      if (a >= b) { var r = a - b; P1 = [-r, h, 0]; P2 = [r, h, 0]; } else { var r2 = b - a; P1 = [0, h, -r2]; P2 = [0, h, r2]; }
      var c0 = [-a, 0, -b], c1 = [a, 0, -b], c2 = [a, 0, b], c3 = [-a, 0, b], u = uvOf(.55);
      if (a >= b) { poly([c3, c2, P2, P1], u, m, g); poly([c1, c0, P1, P2], u, m, g); poly([c2, c1, P2], u, m, g); poly([c0, c3, P1], u, m, g); } else { poly([c3, c2, P2, P1], u, m, g); poly([c1, c0, P1, P2], u, m, g); poly([c2, c1, P2, P1], u, m, g); poly([c0, c3, P1, P2], u, m, g); }
      par.add(g); return { g: g, P1: P1, P2: P2, a: a, b: b };
    }
    function lambGeo(len, hh, style) {
      var sh = new T.Shape(); var n = Math.max(2, Math.round(len / (style == 3 ? .34 : .3))), w = len / n; sh.moveTo(0, 0); sh.lineTo(len, 0);
      for (var i = n - 1; i >= 0; i--) { var x0 = i * w; if (style == 1) { sh.lineTo(x0 + w, -hh * .4); sh.quadraticCurveTo(x0 + w / 2, -hh * 1.5, x0, -hh * .4); } else if (style == 2) { sh.lineTo(x0 + w, -hh * .3); sh.lineTo(x0 + w / 2, -hh * 1.2); sh.lineTo(x0, -hh * .3); } else { sh.lineTo(x0 + w * .9, -hh * .4); sh.quadraticCurveTo(x0 + w * .8, -hh * 1.0, x0 + w * .5, -hh * 1.5); sh.quadraticCurveTo(x0 + w * .2, -hh * 1.0, x0 + w * .1, -hh * .4); } }
      sh.lineTo(0, 0); return new T.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: false });
    }
    function gableRoof(W, D, h, ov, m, wm, y, par, lm, lmm) {
      var a = W / 2 + .35, b = D / 2 + ov, g = new T.Group(); g.position.y = y; var u = uvOf(.55);
      poly([[-a, 0, b], [a, 0, b], [a, h, 0], [-a, h, 0]], u, m, g); poly([[a, 0, -b], [-a, 0, -b], [-a, h, 0], [a, h, 0]], u, m, g);
      [-1, 1].forEach(function (s) { poly([[s * W / 2, 0, -D / 2], [s * W / 2, 0, D / 2], [s * W / 2, h, 0]], function (p) { return [p[2] * .6, p[1] * .6]; }, wm, g); });
      if (lm) [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { var L = Math.hypot(b, h), f = Math.atan2(h, b), o = new T.Object3D(); o.position.set(sx * a, 0, sz * b); o.rotation.set(sz > 0 ? f : -f, sz > 0 ? Math.PI / 2 : -Math.PI / 2, 0, 'XYZ'); var mm = sh1(new T.Mesh(lambGeo(L, .34, lm), lmm)); o.add(mm); g.add(o); }); });
      par.add(g); return { g: g, a: a, b: b };
    }
    function lamb(len, hh, style, m, par, x, y, z, rotY) {
      rotY = rotY || 0; var g = lambGeo(len, hh, style); var o = sh1(new T.Mesh(g, m)); o.position.set(x - len / 2, y, z); o.rotation.y = rotY; if (rotY) { o.position.set(x, y, z); o.translateX(-len / 2); } par.add(o); return o;
    }
    function bonnet(x, y, z, m, par) { var g = new T.Group(); g.position.set(x, y, z); box(.05, .55, .05, 0, .28, 0, m, g); var c = sh1(new T.Mesh(new T.ConeGeometry(.09, .2, 8), m)); c.position.y = .62; g.add(c); var s = sh1(new T.Mesh(new T.SphereGeometry(.07, 8, 6), m)); s.position.y = .4; g.add(s); par.add(g); }
    function leaf(w, h, P, plain) {
      var g = new T.Group(), c = P.sc || '#3f7a4a'; var z = P.sv | 0; if (plain && z == 1) z = 3;
      var bc = mat(null, P.zc || '#ffffff'), dk = mat(null, '#2a2622', 1, 1, { metalness: .6, roughness: .5 }), gv = mat(null, '#000', 1, 1, { transparent: true, opacity: .28 });
      if (z == 0) {
        box(w, h, .03, 0, 0, 0, mat(null, c), g); var n = Math.max(6, Math.round((h - .2) / .1)), st = (h - .2) / n;
        box(.07, h, .05, -w / 2 + .035, 0, .01, mat(null, c), g); box(.07, h, .05, w / 2 - .035, 0, .01, mat(null, c), g); box(w, .08, .05, 0, h / 2 - .04, .01, mat(null, c), g); box(w, .08, .05, 0, -h / 2 + .04, .01, mat(null, c), g);
        for (var i = 0; i <= n; i++) { var o = box(w - .1, .05, .012, 0, -h / 2 + .1 + i * st, .03, mat(null, c), g); o.rotation.x = -.75; }
      } else { box(w, h, .04, 0, 0, 0, mat(null, c), g); var n2 = Math.max(3, Math.round(w / .13)); for (var j = 1; j < n2; j++) box(.012, h - .02, .005, -w / 2 + j * w / n2, 0, .022, gv, g); }
      if (z == 1) {
        var bh = .12, iw = w - .1, ih = h - 2 * bh; box(w - .02, bh, .05, 0, h / 2 - bh / 2 - .01, .035, bc, g); box(w - .02, bh, .05, 0, -h / 2 + bh / 2 + .01, .035, bc, g);
        var len = Math.hypot(iw, ih), d = box(.11, len, .045, 0, 0, .032, bc, g); d.rotation.z = -Math.atan2(iw, ih);
        [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { box(.025, .025, .03, q[0] * (w / 2 - .07), q[1] * (h / 2 - bh / 2 - .01), .065, dk, g); });
      } else if (z == 2) { box(w, .06, .05, 0, h / 2 - .03, .03, bc, g); box(w, .06, .05, 0, -h / 2 + .03, .03, bc, g); box(.06, h, .05, -w / 2 + .03, 0, .03, bc, g); box(.06, h, .05, w / 2 - .03, 0, .03, bc, g); box(w - .2, .05, .05, 0, 0, .03, bc, g); }
      [.28, -.28].forEach(function (y) { box(.2, .045, .05, w / 2 - .1, y * h, .06, dk, g); }); box(.05, .2, .05, -w / 2 + .05, 0, .06, dk, g);
      return g;
    }
    function glassMat(P, open) { var lit = P.tod > 0, k = P.tod == 2 ? 1.3 : .75; if (open) return lit ? mat(null, '#6a4a28', 1, 1, { emissive: '#ffcf80', emissiveIntensity: k }) : mat(null, '#141b22', 1, 1, { roughness: .9 }); return lit ? mat(null, '#5a4020', 1, 1, { emissive: '#ffb347', emissiveIntensity: k, roughness: .5 }) : mat(null, '#27394a', 1, 1, { roughness: .2, metalness: .4 }); }
    function windowG(w, h, vol, P, tm, open) {
      var g = new T.Group(); var fm = mat(null, tm); box(w + .14, h + .14, .07, 0, 0, 0, fm, g);
      box(w, h, .08, 0, 0, .005, glassMat(P, open), g); [-1, 1].forEach(function (s) { box(w, .025, .09, 0, s * h / 4, .012, fm, g); }); if (!open) [-1, 1].forEach(function (s) { box(.025, h, .09, s * w / 4, 0, .012, fm, g); });
      if (open) { box(w * .3, h * .88, .02, w * .28, -.04, .05, mat(null, '#f3e9d2'), g); box(w * .3, h * .88, .02, -w * .28, -.04, .05, mat(null, '#f3e9d2'), g); }
      else { box(.05, h, .09, 0, 0, .012, fm, g); box(w, .05, .09, 0, 0, .012, fm, g); }
      box(w + .26, .05, .14, 0, -h / 2 - .08, .035, fm, g); box(w + .22, .06, .1, 0, h / 2 + .1, .02, fm, g);
      if (vol) { [-1, 1].forEach(function (s) { var o = leaf(w / 2, h, P, !open); o.scale.x = s; o.position.set(s * (open ? w / 2 + w / 4 + .05 : w / 4), 0, open ? .075 : .1); g.add(o); }); }
      return g;
    }
    function doorG(P, tm) {
      var g = new T.Group(); var fm = mat(null, P.door ? '#ffffff' : tm);
      if (P.door) {
        box(1.4, 2.2, .08, 0, 1.1, 0, fm, g); box(1.18, 1.95, .09, 0, 1.15, .005, glassMat(P, false), g); box(.05, 1.95, .1, 0, 1.15, .01, fm, g); for (var i = 0; i < 5; i++) box(1.18, .03, .1, 0, .55 + i * .33, .01, fm, g); box(1.18, .5, .1, 0, .3, .01, fm, g);
        if (P.vol) [-1, 1].forEach(function (s) { var o = leaf(.6, 2.15, P); o.scale.x = s; o.position.set(s * 1.05, 1.1, .06); g.add(o); });
      } else { box(1.2, 2.15, .08, 0, 1.075, 0, fm, g); box(.95, 1.95, .1, 0, 1.05, .01, mat('slats', '#8a5a3a', 1, 1), g); box(.08, .3, .12, .3, 1.05, .05, mat(null, '#d9b33a'), g); }
      return g;
    }

    // ---------- constructeur de kaz
    function construire(P) {
      var root = new T.Group(); var PL = []; P.lv = P.lv || 1; var W = P.W, D = P.D, H = P.H, L = P.lv, fh = P.fh, tm = P.tc, rM = roofMat(P), trimM = mat(null, tm);
      var stoneM = mat('stone', '#8b8680', Math.max(W, D) / 1.5, 1);
      // soubassement
      box(W + .16, fh, D + .16, 0, fh / 2, 0, stoneM, root);
      // murs
      var wallsTex = 'clap';
      for (var l = 0; l < L; l++) wallBox(W, H, D, 0, fh + l * H, 0, wallsTex, P.wc, root);
      var top = fh + H * L;
      // corniche
      box(W + .1, .12, D + .1, 0, top - .06, 0, trimM, root); if (L > 1) box(W + .1, .1, D + .1, 0, fh + H - .05, 0, trimM, root);
      // angles
      [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) { for (var l2 = 0; l2 < L; l2++) box(.14, H, .14, sx * (W / 2 + .0), fh + l2 * H + H / 2, sz * (D / 2), trimM, root); }); });
      // fenêtres et portes : disposition calculée pour que rien ne dépasse du mur
      var vol = !!P.vol;
      var wn = 0; var placeW = function (x, y, z, ry, w, h) { var o = P.wo == 1 ? 1 : P.wo == 2 ? (wn++ % 3 == 1 ? 0 : 1) : 0; var g = windowG(w, h, vol, P, tm, o); g.position.set(x, y, z); g.rotation.y = ry; root.add(g); };
      var row = function (a, b, fn) { var len = b - a; if (len < .9) return; var n = Math.max(1, Math.round(len / 2.3)), f = vol ? 2 : 1, w = Math.min(1, (len / n - .24) / f); while (w < .55 && n > 1) { n--; w = Math.min(1, (len / n - .24) / f); } if (w < .45) return; for (var i = 0; i < n; i++) fn(a + (i + .5) * len / n, w); };
      var zf = D / 2 + .02, wh = Math.min(1.5, H * .55);
      for (var l3 = 0; l3 < L; l3++) {
        var y = fh + l3 * H + H * .55;
        if (P.win) {
          var hd;
          if (l3 == 0) { var d = doorG(P, tm); d.position.set(0, fh, zf); root.add(d); hd = P.door ? (vol ? 1.5 : .85) : .75; }
          else { var w0 = .9; placeW(0, y, zf, 0, w0, Math.min(1.6, H * .6)); hd = (vol ? w0 + .1 : w0 / 2 + .15) + .1; }
          row(hd + .05, W / 2 - .3, function (x, w) { placeW(x, y, zf, 0, w, wh); placeW(-x, y, zf, 0, w, wh); });
          if (!P.app) row(-W / 2 + .3, W / 2 - .3, function (x, w) { placeW(x, y, -D / 2 - .02, Math.PI, w, wh); });
          row(-D / 2 + .3, D / 2 - .3, function (z, w) { placeW(W / 2 + .02, y, z, Math.PI / 2, w, wh); placeW(-W / 2 - .02, y, z, -Math.PI / 2, w, wh); });
        } else if (l3 == 0) { var d2 = doorG(P, tm); d2.position.set(0, fh, zf); root.add(d2); }
      }
      // varangue
      var vdp = 0;
      if (P.varangue && P.vd > 0) {
        vdp = P.vd; var vd = vdp, zc = D / 2 + vd / 2, zcol = D / 2 + vd - .14, bT = top - .46;
        var woodM = mat(null, '#8a5a3a');
        if (fh > .15) box(W + .16, fh - .07, vd + .08, 0, (fh - .07) / 2, zc + .04, stoneM, root);
        for (var l4 = 0; l4 < L; l4++) {
          var yb = fh + l4 * H, upper = (l4 == L - 1);
          box(W, .14, vd, 0, yb, zc, woodM, root);
          var colTop = upper ? bT - .1 : yb + H - .14, colH = colTop - (yb + .07);
          var nC = Math.max(4, Math.round(W / 2.2) + 1); if (nC % 2) nC++;
          if (!(P.arcade && l4 == 0)) for (var i = 0; i < nC; i++) {
            var x = -W / 2 + i * W / (nC - 1) + (i == 0 ? .12 : i == nC - 1 ? -.12 : 0); if (l4 == 0 && Math.abs(x) < 1.1) continue;
            var cg = new T.Group(); cg.position.set(x, yb + .07, zcol);
            box(.28, .07, .28, 0, .035, 0, trimM, cg);
            var c = sh1(new T.Mesh(new T.CylinderGeometry(.085, .1, colH - .16, 14), trimM)); c.position.y = .07 + (colH - .16) / 2; cg.add(c);
            box(.26, .09, .26, 0, colH - .045, 0, trimM, cg); root.add(cg);
          }
          // poutre de rive (sous le plancher de l'étage ou sous le toit)
          box(W + .2, .2, .14, 0, upper ? bT - .1 : yb + H - .04, zcol, trimM, root);
          if (P.arcade && l4 == 0) {
            var nb0 = Math.max(3, Math.round(W / 2.6)), bw = W / nb0; for (var i2 = 0; i2 <= nb0; i2++) box(.36, H - .2, .36, -W / 2 + i2 * bw, yb + .07 + (H - .2) / 2, zcol, trimM, root);
            var r = bw / 2 - .18; for (var i3 = 0; i3 < nb0; i3++) { var t = sh1(new T.Mesh(new T.TorusGeometry(r, .09, 8, 24, Math.PI), trimM)); t.position.set(-W / 2 + (i3 + .5) * bw, yb + H - .38 - r, zcol); root.add(t); }
            continue;
          }
          // garde-corps
          var rm = mat(null, tm); var segs = l4 == 0 ? [[-W / 2, -.95], [.95, W / 2]] : [[-W / 2, W / 2]];
          segs.forEach(function (s0) { var a0 = s0[0], b0 = s0[1]; box(b0 - a0, .07, .07, (a0 + b0) / 2, yb + .95, zcol + .04, rm, root); box(b0 - a0, .06, .06, (a0 + b0) / 2, yb + .12, zcol + .04, rm, root); });
          if (l4 == 0) [-1, 1].forEach(function (s) { box(.09, 1.0, .09, s * .95, yb + .5, zcol + .04, trimM, root); });
          var nb = Math.round(W / .18); for (var i4 = 0; i4 <= nb; i4++) { var xx = -W / 2 + i4 * W / nb; if (l4 == 0 && Math.abs(xx) < .9) continue; box(.035, .82, .035, xx, yb + .5, zcol + .04, rm, root); }
          if (P.vit) {
            var y0v = yb + .98, y1v = yb + H - .16, gm = new T.MeshStandardMaterial({ color: 0xcfe6ee, transparent: true, opacity: .28, roughness: .1, metalness: .1 });
            segs.forEach(function (s0) {
              var a0 = s0[0], b0 = s0[1]; var n = Math.max(1, Math.round((b0 - a0) / 1.1)), pw = (b0 - a0) / n;
              for (var i5 = 0; i5 < n; i5++) { var gl = sh1(new T.Mesh(new T.BoxGeometry(pw - .05, y1v - y0v, .02), gm)); gl.position.set(a0 + (i5 + .5) * pw, (y0v + y1v) / 2, zcol + .04); gl.castShadow = false; root.add(gl); box(.04, y1v - y0v, .05, a0 + i5 * pw, (y0v + y1v) / 2, zcol + .04, trimM, root); box(pw, .03, .05, a0 + (i5 + .5) * pw, (y0v + y1v) / 2, zcol + .04, trimM, root); }
              box(.04, y1v - y0v, .05, b0, (y0v + y1v) / 2, zcol + .04, trimM, root);
            });
          }
          [-1, 1].forEach(function (s) { box(.07, .07, vd, s * (W / 2 - .04), yb + .95, zc, rm, root); for (var i6 = 1; i6 < vd / .18; i6++) box(.035, .82, .035, s * (W / 2 - .04), yb + .5, D / 2 + i6 * .18, rm, root); });
          // toit de varangue : pente basse sous l'avant-toit, posé sur la poutre
          if (upper) {
            var yA = top - .04, zA = D / 2 - .02, yB = bT + .08, zB = zcol + .2, Lr = Math.hypot(zB - zA, yA - yB), ang = Math.atan2(yA - yB, zB - zA);
            var vr = sh1(new T.Mesh(new T.BoxGeometry(W + .3, .06, Lr), rM)); vr.position.set(0, (yA + yB) / 2, (zA + zB) / 2); vr.rotation.x = ang; root.add(vr);
            box(W + .3, .1, .05, 0, yB - .05, zB, trimM, root);
            if (P.lamb) lamb(W + .2, .4, P.lamb, trimM, root, 0, bT - .2, zcol + .1);
          }
        }
        if (L > 1) lamb(W, .35, P.lamb || 1, trimM, root, 0, fh + H - .13, zcol + .1);
        // escalier central posé au sol, hauteur de marche régulière
        { var n = Math.max(2, Math.round((fh + .07) / .18)), sh = (fh + .07) / n; for (var k = 1; k <= n; k++) box(1.8, k * sh, .32, 0, k * sh / 2, D / 2 + vd + .16 + (n - k) * .32, stoneM, root); }
      } else {
        if (P.lamb && !P.gf) lamb(W + .4, .35, P.lamb, trimM, root, 0, top - .04, D / 2 + .25);
      }
      if (!(P.varangue && P.vd > 0) && !P.terr && fh > .05) box(1.8, fh, .6, 0, fh / 2, D / 2 + .3, stoneM, root);
      if (P.terr && !P.varangue) { box(W * .8, Math.max(.1, fh), 1.4, 0, Math.max(.1, fh) / 2, D / 2 + .7, mat(null, '#b8bcbf'), root); box(W * .8 + .06, .04, 1.46, 0, Math.max(.1, fh) + .0, D / 2 + .7, mat(null, '#9aa0a4'), root); }
      // toit principal
      var R; var ov = P.rm == 'vacoa' ? .45 : .55;
      if (P.roof == 'gable') { var gfm = !!P.gf; R = gableRoof(gfm ? D : W, gfm ? W : D, P.rh, ov, rM, mat('clap', P.wc, W * .3, P.rh * .3), top, root, P.lamb && gfm ? P.lamb : 0, trimM); if (gfm) R.g.rotation.y = Math.PI / 2; } else R = hipRoof(W, D, P.rh, ov, rM, top, root);
      // faîtage et bonnets de poinçon (absents des modèles réalistes : nf)
      if (P.nf) { } else if (P.roof == 'hip') {
        var pa = R.P1, pb = R.P2; if (Math.abs(pa[0] - pb[0]) + Math.abs(pa[2] - pb[2]) > .1) { var len = Math.hypot(pb[0] - pa[0], pb[2] - pa[2]); box(pa[0] != pb[0] ? len + .2 : .16, .1, pa[2] != pb[2] ? len + .2 : .16, 0, top + P.rh + .03, 0, mat(null, P.rc), root); }
        if (P.bonnet) { bonnet(pa[0], top + P.rh, pa[2], trimM, root); if (Math.abs(pa[0] - pb[0]) + Math.abs(pa[2] - pb[2]) > .1) bonnet(pb[0], top + P.rh, pb[2], trimM, root); }
      } else if (P.gf) { box(.16, .1, D + .7, 0, top + P.rh + .03, 0, mat(null, P.rc), root); if (P.bonnet) [-1, 1].forEach(function (s) { bonnet(0, top + P.rh - .05, s * (D / 2 + .35), trimM, root); }); }
      else { box(W + .7, .1, .16, 0, top + P.rh + .03, 0, mat(null, P.rc), root); if (P.bonnet) [-1, 1].forEach(function (s) { bonnet(s * (W / 2 + .35), top + P.rh - .05, 0, trimM, root); }); }
      // gouttières et descentes en zinc
      if (P.rm != 'vacoa' && !P.gf) {
        var zm = mat(null, '#aeb4b8', 1, 1, {}), gw = W + 2 * ov, ez = D / 2 + ov - .02; [-1, 1].forEach(function (s) { box(gw, .08, .09, 0, top - .06, s * ez, zm, root); });
        [-1, 1].forEach(function (sx) { var dp = sh1(new T.Mesh(new T.CylinderGeometry(.035, .035, top - .06 - fh, 8), zm)); dp.position.set(sx * (gw / 2 - .08), (top - .06 + fh) / 2, -ez + .04); root.add(dp); });
      }
      // lucarne (houteau) sur le pan avant : éclaire les combles
      if (P.luc && !P.gf && W >= D) {
        var b0 = D / 2 + ov, z0 = D / 2 - .5, ys = top + P.rh * (1 - z0 / b0) - .02, lw = 1.1, lh = .85, ld = .9;
        (W > 8 ? [-W / 4, W / 4] : [0]).forEach(function (x) {
          var lg = new T.Group(); lg.position.set(x, ys, z0); box(lw, lh, ld, 0, lh / 2, 0, mat('clap', P.wc, 1, 1), lg); var wg = windowG(.55, .5, false, P, tm, false); wg.position.set(0, lh / 2, ld / 2 + .01); lg.add(wg);
          var sh = new T.Shape(); sh.moveTo(-lw / 2 - .12, 0); sh.lineTo(lw / 2 + .12, 0); sh.lineTo(0, .6); sh.lineTo(-lw / 2 - .12, 0); var rg = sh1(new T.Mesh(new T.ExtrudeGeometry(sh, { depth: ld + .3, bevelEnabled: false }), rM)); rg.position.set(0, lh, -ld / 2 - .05); lg.add(rg); root.add(lg);
        });
      }
      // appentis arrière
      if (P.app) { var ad = 2.2; box(W - .4, .1, ad, 0, top - .15, -D / 2 - ad / 2 + .1, rM, root).rotation.x = -.28; wallBox(W - .4, H - .5, .12, 0, fh, -D / 2 - ad + .1, 'clap', P.wc, root); }
      // façade-écran
      if (P.ecran) {
        box(W + .6, 1.3, .25, 0, top + .5, D / 2 + .1, mat(null, P.wc), root); box(W + .8, .14, .4, 0, top + 1.2, D / 2 + .12, trimM, root); var nbE = Math.round(W / .3); for (var i7 = 0; i7 <= nbE; i7++) box(.07, .5, .07, -W / 2 - .2 + i7 * (W + .4) / nbE, top + 1.4, D / 2 + .15, trimM, root); box(W + .6, .07, .1, 0, top + 1.65, D / 2 + .15, trimM, root); for (var i8 = 0; i8 < 5; i8++) box(.2, 1.3, .3, -W / 2 + i8 * W / 4, top + .5, D / 2 + .12, trimM, root);
      }
      // jardin
      if (P.jar !== 0 && P.jar !== false) {
        var gr = sh1(new T.Mesh(new T.CircleGeometry(16, 48), mat('grass', '#6aa84a', 9, 9))); gr.rotation.x = -Math.PI / 2; gr.position.y = -.01; gr.receiveShadow = true; root.add(gr);
        var path = sh1(new T.Mesh(new T.PlaneGeometry(1.7, 9), mat(null, '#d8c7a0'))); path.rotation.x = -Math.PI / 2; path.position.set(0, .01, D / 2 + vdp + 4.9); root.add(path);
        var fz = D / 2 + vdp + 7.5, fw = Math.max(W, 10) * .9;
        var fm = mat(null, '#ffffff'); for (var i9 = 0; i9 <= Math.round(fw / .28); i9++) { var xf = -fw / 2 + i9 * .28; if (Math.abs(xf) < 1) continue; box(.07, .9, .04, xf, .45, fz, fm, root); } box(fw / 2 - 1, .06, .04, -(fw / 4 + .5), .7, fz, fm, root); box(fw / 2 - 1, .06, .04, (fw / 4 + .5), .7, fz, fm, root); box(fw / 2 - 1, .06, .04, -(fw / 4 + .5), .3, fz, fm, root); box(fw / 2 - 1, .06, .04, (fw / 4 + .5), .3, fz, fm, root);
        if (P.baro === 0) [-1, 1].forEach(function (s) { box(.14, 1.25, .14, s * .95, .62, fz, fm, root); });
        else { // baro : portail ombragé entre deux piliers de pierre ; guétali : kiosque surélevé à l'angle de la propriété
          var sm = mat('stone', '#a8a39a', 1, 1), cm = mat(null, '#e9e2d0');
          [-1, 1].forEach(function (s) { box(.46, 1.9, .46, s * 1.12, .95, fz, sm, root); box(.56, .1, .56, s * 1.12, 1.95, fz, cm, root); box(.3, .12, .3, s * 1.12, 2.06, fz, cm, root); });
          var bsh = new T.Shape(); bsh.moveTo(-1.55, 0); bsh.lineTo(1.55, 0); bsh.lineTo(0, .55); bsh.lineTo(-1.55, 0); var bg = sh1(new T.Mesh(new T.ExtrudeGeometry(bsh, { depth: 1.1, bevelEnabled: false }), rM)); bg.position.set(0, 2.0, fz - .55); root.add(bg);
          [-1, 1].forEach(function (s) { var lf = new T.Group(); lf.position.set(s * .88, 0, fz + .5); lf.rotation.y = s * 1.2; box(.7, 1.15, .05, -s * .0, .62, 0, fm, lf); box(.7, .06, .07, 0, 1.15, 0, fm, lf); box(.7, .06, .07, 0, .12, 0, fm, lf); root.add(lf); });
          var gs = 1.9, gy = 1.0, gx = fw / 2 - gs / 2 + .15, gz0 = fz - gs / 2 + .15, wo = mat(null, '#8a5a3a'), hh = 1.85, y0 = gy + .07;
          box(gs + .1, gy - .05, gs + .1, gx, (gy - .05) / 2, gz0, stoneM, root); box(gs + .18, .1, gs + .18, gx, gy - .05, gz0, cm, root); box(gs, .07, gs, gx, gy + .035, gz0, wo, root);
          for (var kk = 0; kk < 3; kk++) box(.28, .33 * (kk + 1), 1.0, gx - gs / 2 - .18 - (2 - kk) * .26 - .1, .165 * (kk + 1), gz0, stoneM, root);
          [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(function (q) { box(.1, hh, .1, gx + q[0] * (gs / 2 - .06), y0 + hh / 2, gz0 + q[1] * (gs / 2 - .06), cm, root); });
          var slat = function (len, ax, cx, cz, hgt, y) { var n = Math.round(len / .11); for (var i = 0; i <= n; i++) { var t = -len / 2 + i * len / n; if (ax == 'x') box(.03, hgt, .03, cx + t, y, cz, cm, root); else box(.03, hgt, .03, cx, y, cz + t, cm, root); } };
          { var gap = 1.0, Lg = (gs - gap) / 2, off = gap / 2 + Lg / 2, xs = gx + gs / 2 - .06; box(.05, .08, gs, xs, y0 + hh - .2, gz0, wo, root);
            [-1, 1].forEach(function (sg) { box(.05, .08, Lg, xs, y0 + .5, gz0 + sg * off, wo, root); for (var k2 = 0; k2 < 3; k2++) box(.05, .06, Lg, xs, y0 + .55 + k2 * .35, gz0 + sg * off, cm, root); var n = Math.max(2, Math.round(Lg / .11)); for (var i = 0; i <= n; i++) box(.03, hh - .7, .03, xs, y0 + .5 + (hh - .7) / 2 + .04, gz0 + sg * off - Lg / 2 + i * Lg / n, cm, root); }); }
          box(gs, .5, .06, gx, y0 + .25, gz0 + gs / 2 - .06, wo, root); box(gs, .06, .08, gx, y0 + .52, gz0 + gs / 2 - .06, cm, root);
          { var cz0 = gz0 - gs / 2 + .06; box(gs, .06, .06, gx, y0 + .9, cz0, cm, root); slat(gs - .2, 'x', gx, cz0, .8, y0 + .45);
            var gap2 = 1.0, L2 = (gs - gap2) / 2, off2 = gap2 / 2 + L2 / 2, xw = gx - gs / 2 + .06;
            [-1, 1].forEach(function (sg) { box(.06, .06, L2, xw, y0 + .9, gz0 + sg * off2, cm, root); var n = Math.max(2, Math.round(L2 / .11)); for (var i = 0; i <= n; i++) box(.03, .8, .03, xw, y0 + .45, gz0 + sg * off2 - L2 / 2 + i * L2 / n, cm, root); }); }
          box(.05, .08, gs, gx - gs / 2 + .06, y0 + .02, gz0, wo, root);
          var kr = sh1(new T.Mesh(new T.ConeGeometry(gs * .85, .75, 4), rM)); kr.rotation.y = Math.PI / 4; kr.position.set(gx, y0 + hh + .37, gz0); root.add(kr); box(gs + .5, .06, gs + .5, gx, y0 + hh + .02, gz0, cm, root);
          lamb(gs + .1, .3, P.lamb || 1, trimM, root, gx, y0 + hh - .02, gz0 + gs / 2 + .04);
        }
        var put = function (k, x, z, ry, sc) { if (!OBJ[k]) return; var g = OBJ[k].clone(true); g.position.set(x, 0, z); g.rotation.order = 'YXZ'; g.rotation.y = ry; if (k === 'rateau') g.rotation.x = .32; if (sc) g.scale.setScalar(sc); root.add(g); };
        var gzo = P.gd ? (vdp / 2 - .3 + Math.min(6, D + vdp) + .9) : (D / 2 + vdp + 2.2);
        if (P.obr) put('brouette', P.gd ? W / 2 + 2.1 : W / 2 + 3.6, gzo, P.gd ? Math.PI / 2 + .25 : -.55);
        if (P.oar) put('arrosoir', W / 2 + (P.gd ? 3.6 : 1.6), (P.gd ? vdp / 2 + .8 : D / 2 + vdp + 1.2), .9);
        if (P.ope) put('pelle', W / 2 + 3.0, (P.gd ? vdp / 2 + 1.4 : D / 2 + vdp + 3.4), .4, 1);
        if (P.ora) put('rateau', -W / 2 - 2.2, D / 2 + vdp + 4.2, 2.2, 1);
        // palmiers et arbustes
        var palm = function (x, z, hh) { var gp = new T.Group(); gp.position.set(x, 0, z); var tr = sh1(new T.Mesh(new T.CylinderGeometry(.1, .16, hh, 8), mat(null, '#8a7456'))); tr.position.y = hh / 2; tr.rotation.z = .07; gp.add(tr); for (var i = 0; i < 9; i++) { var f = sh1(new T.Mesh(new T.ConeGeometry(.2, 2.1, 4), mat(null, i % 2 ? '#3f8f3f' : '#4da04a'))); f.scale.z = .25; f.rotation.set(Math.PI / 2 + .7, 0, 0); var q = new T.Group(); q.position.y = 0; q.rotation.y = i * Math.PI * 2 / 9; q.add(f); f.position.set(0, hh, .85); gp.add(q); } root.add(gp); PL.push(gp); };
        palm(-W / 2 - 3.2, D / 2 + 2, 6.2); if (!P.gd) palm(W / 2 + 3.6, -1, 5.2); if (P.life === 0) palm(-W / 2 - 2.4, -D / 2 - 2.5, 4.4); else palm(-W / 2 - 5.8, -D / 2 - 3.4, 4.4);
        var bush = function (x, z, r, c) { var b = sh1(new T.Mesh(new T.SphereGeometry(r, 10, 8), mat(null, c))); b.scale.y = .75; b.position.set(x, r * .6, z); root.add(b); };
        bush(-W / 2 - .9, D / 2 + vdp + 1.4, .8, '#3f7a35'); bush(W / 2 + .9, D / 2 + vdp + 1.6, .9, '#4a8a3a'); bush(-W / 2 - 1.4, D / 2 + vdp + 3, .6, '#e0509a'); bush(W / 2 + 1.5, D / 2 + vdp + 3.2, .55, '#e8742a'); bush(-3.5, D / 2 + vdp + 5.5, .5, '#d8352f'); bush(3.4, D / 2 + vdp + 5.4, .5, '#f0c030');
        if (P.gd) {
          var x0 = W / 2 + 3.2, len2 = Math.min(6, D + vdp), z00 = vdp / 2 - .3, soil = mat(null, '#5a3a24'), wood = mat(null, '#8a6a44');
          var crops = [['#7fc04a', '#a6d65e', 0], ['#3f8f3f', '#d8352f', 1], ['#2f7a3a', '#f0c030', 2]];
          crops.forEach(function (c, bi) {
            var bx = x0 + bi * 1.45; box(1.0, .22, len2, bx, .11, z00, soil, root); box(1.1, .1, .06, bx, .2, z00 - len2 / 2, wood, root); box(1.1, .1, .06, bx, .2, z00 + len2 / 2, wood, root);
            for (var j = 0; j <= Math.floor(len2 / .62); j++) {
              var z = z00 - len2 / 2 + .3 + j * .62; if (z > z00 + len2 / 2 - .15) break; var gp = new T.Group(); gp.position.set(bx, .22, z);
              if (c[2] == 0) { for (var a = 0; a < 5; a++) { var l2 = sh1(new T.Mesh(new T.SphereGeometry(.17, 8, 6), mat(null, a % 2 ? c[0] : c[1]))); l2.scale.y = .5; l2.position.set(Math.cos(a * 1.26) * .16, .1, Math.sin(a * 1.26) * .16); gp.add(l2); } }
              else if (c[2] == 1) { box(.03, .8, .03, 0, .4, 0, wood, gp); var f = sh1(new T.Mesh(new T.SphereGeometry(.26, 8, 6), mat(null, c[0]))); f.position.y = .35; f.scale.y = 1.2; gp.add(f); for (var a2 = 0; a2 < 3; a2++) { var q = sh1(new T.Mesh(new T.SphereGeometry(.06, 6, 5), mat(null, c[1]))); q.position.set(Math.cos(a2 * 2.1) * .2, .25 + a2 * .12, Math.sin(a2 * 2.1) * .2); gp.add(q); } }
              else { var st = sh1(new T.Mesh(new T.CylinderGeometry(.015, .02, .9, 6), mat(null, '#6f9a3a'))); st.position.y = .45; gp.add(st); for (var a3 = 0; a3 < 3; a3++) { var lf = sh1(new T.Mesh(new T.ConeGeometry(.12, .55, 4), mat(null, c[0]))); lf.scale.z = .2; var q2 = new T.Group(); q2.rotation.y = a3 * 2.1; q2.add(lf); lf.position.set(0, .7, .2); lf.rotation.set(1.1, 0, 0); gp.add(q2); } var e = sh1(new T.Mesh(new T.SphereGeometry(.07, 6, 5), mat(null, c[1]))); e.scale.y = 1.6; e.position.set(.06, .55, .06); gp.add(e); }
              root.add(gp);
            }
          });
          // fût d'eau et épouvantail
          var br = sh1(new T.Mesh(new T.CylinderGeometry(.3, .28, .8, 12), mat(null, '#2f6fa8'))); br.position.set(x0 - 1.0, .4, z00 - len2 / 2 - .2); root.add(br);
          var sg2 = new T.Group(); sg2.position.set(x0 + 3.1 + .8, 0, z00 + len2 / 2 - .8); box(.05, 1.5, .05, 0, .75, 0, wood, sg2); box(1.0, .05, .05, 0, 1.2, 0, wood, sg2); box(.5, .6, .2, 0, 1.0, 0, mat(null, '#c0392b'), sg2); var hd2 = sh1(new T.Mesh(new T.SphereGeometry(.14, 8, 6), mat(null, '#e6c88a'))); hd2.position.y = 1.65; sg2.add(hd2); var ht = sh1(new T.Mesh(new T.ConeGeometry(.22, .22, 10), mat(null, '#d9b33a'))); ht.position.y = 1.82; sg2.add(ht); root.add(sg2);
          if (P.gd == 2) {
            var tree = function (x, z, hh, fc, fr) { var gt = new T.Group(); gt.position.set(x, 0, z); var tr = sh1(new T.Mesh(new T.CylinderGeometry(.14, .22, hh, 8), mat(null, '#6b4a2e'))); tr.position.y = hh / 2; gt.add(tr); [[0, hh + .6, 0, 1.6], [.9, hh + .2, .3, 1.1], [-.8, hh + .3, -.3, 1.2]].forEach(function (s) { var f = sh1(new T.Mesh(new T.SphereGeometry(s[3], 12, 9), mat(null, fc))); f.position.set(s[0], s[1], s[2]); f.scale.y = .85; gt.add(f); }); for (var a = 0; a < 9; a++) { var q = sh1(new T.Mesh(new T.SphereGeometry(.09, 6, 5), mat(null, fr))); var an = a * 2.4; q.position.set(Math.cos(an) * 1.4, hh + .2 + Math.sin(a * 1.7) * .5, Math.sin(an) * 1.4); gt.add(q); } root.add(gt); };
            tree(-W / 2 - 3.8, -1.5, 2.6, '#2f6b2f', '#c0202a'); tree(W / 2 + 2.6, -D / 2 - 3.6, 3.0, '#3a7a35', '#e8a020');
            var ban = function (x, z) { var gb = new T.Group(); gb.position.set(x, 0, z); var tr = sh1(new T.Mesh(new T.CylinderGeometry(.1, .14, 2.2, 8), mat(null, '#7a9a4a'))); tr.position.y = 1.1; gb.add(tr); for (var a = 0; a < 6; a++) { var lf = sh1(new T.Mesh(new T.ConeGeometry(.3, 2.0, 4), mat(null, a % 2 ? '#3f8f3f' : '#4da04a'))); lf.scale.z = .12; var q = new T.Group(); q.position.y = 2.2; q.rotation.y = a * Math.PI / 3; lf.rotation.x = Math.PI / 2 + .5; lf.position.set(0, 0, .9); q.add(lf); gb.add(q); } var rg = sh1(new T.Mesh(new T.SphereGeometry(.14, 6, 5), mat(null, '#e8c830'))); rg.scale.set(1, 1.8, 1); rg.position.set(.2, 1.8, 0); gb.add(rg); root.add(gb); };
            ban(W / 2 + 2.6, D / 2 + vdp + 3.4); ban(W / 2 + 3.4, D / 2 + vdp + 4.2); ban(-W / 2 - 2.2, D / 2 + vdp + 4.6);
          }
        }
      }
      // guétali
      if (P.gue) {
        var xg = -Math.max(W, 10) * .55 + .2, zg = D / 2 + vdp + 6.4; var gg = new T.Group(); gg.position.set(xg, 0, zg); var base = sh1(new T.Mesh(new T.CylinderGeometry(1.15, 1.2, .25, 6), stoneM)); base.position.y = .12; gg.add(base);
        for (var ig = 0; ig < 6; ig++) {
          var ag = ig * Math.PI / 3; box(.07, 1.9, .07, Math.cos(ag) * 1.0, 1.2, Math.sin(ag) * 1.0, trimM, gg); if (ig == 4) continue;
          var pn = box(.8, .45, .03, Math.cos(ag + Math.PI / 6) * .9, .6, Math.sin(ag + Math.PI / 6) * .9, mat(null, P.wc), gg); pn.rotation.y = -(ag + Math.PI / 6) + Math.PI / 2;
          for (var kg = 0; kg < 3; kg++) { var sl = box(.7, .05, .035, 0, 0, 0, trimM, gg); sl.position.set(Math.cos(ag + Math.PI / 6) * .9, 1.0 + kg * .22, Math.sin(ag + Math.PI / 6) * .9); sl.rotation.y = pn.rotation.y; }
        }
        var rgg = sh1(new T.Mesh(new T.ConeGeometry(1.55, .95, 6), mat('shingle', P.rc, 1, 1, { side: T.DoubleSide }))); rgg.position.y = 2.65; gg.add(rgg); bonnet(0, 3.05, 0, trimM, gg); root.add(gg);
      }

      // ---------- vie quotidienne (cour de derrière utilitaire, cour de devant symétrique)
      if (P.life !== 0) {
        var AN = root.userData.anim = [], M = function (c, e) { return mat(null, c, 1, 1, e || {}); }, vd2 = vdp, zcol2 = D / 2 + vd2 - .14, woodC = M('#8a5a3a'), y0 = vd2 ? fh + .07 : (P.terr ? Math.max(.1, fh) + .04 : 0);
        PL.forEach(function (g, i) { AN.push(function (t) { g.rotation.z = Math.sin(t * .9 + i * 1.7) * .03; g.rotation.x = Math.sin(t * .7 + i) * .02; }); });
        // cuisine créole à part, cheminée qui fume
        var kx = -W / 2 - 3.3, kz = -D / 2 + 1.7;
        { var g = new T.Group(); g.position.set(kx, 0, kz); box(2.6, .2, 2.4, 0, .1, 0, stoneM, g); wallBox(2.4, 2.0, 2.2, 0, .2, 0, 'clap', P.wc, g);
          box(.06, 1.6, .9, 1.21, 1.0, .25, M('#2a1f18'), g); box(.08, 1.7, 1.0, 1.2, 1.05, .25, trimM, g); box(.08, .5, .6, 1.2, 1.5, -.7, glassMat(P, true), g);
          gableRoof(2.4, 2.2, .8, .3, roofMat(P), mat('clap', P.wc, 1, 1), 2.2, g, 0, null);
          box(.4, .9, .4, -.7, 2.85, -.2, M('#8b8680'), g); box(.5, .08, .5, -.7, 3.33, -.2, M('#6f6a66'), g);
          for (var r = 0; r < 3; r++) for (var j = 0; j < 3 - r; j++) { var lg = sh1(new T.Mesh(new T.CylinderGeometry(.085, .085, .9, 8), M('#7a5230'))); lg.rotation.x = Math.PI / 2; lg.position.set(-.95 + j * .2 + r * .1, .3 + r * .17, -1.55); g.add(lg); }
          root.add(g); }
        var sm2 = []; for (var is = 0; is < 6; is++) { var s = new T.Mesh(new T.SphereGeometry(1, 8, 6), new T.MeshStandardMaterial({ color: '#d9d9d9', transparent: true, opacity: .5, depthWrite: false, roughness: 1 })); root.add(s); sm2.push(s); }
        AN.push(function (t) { sm2.forEach(function (s, i) { var q = (t * .3 + i / 6) % 1; s.position.set(kx - .7 + q * 1.6, 3.45 + q * 2.6, kz - .2 + q * .3); s.scale.setScalar(.12 + q * .42); s.material.opacity = .55 * (1 - q) * Math.min(1, q * 8); }); });
        // poulailler et poules
        { var gpo = new T.Group(); gpo.position.set(kx, 0, kz - 2.9); [-.45, .45].forEach(function (sx) { [-.3, .3].forEach(function (sz) { box(.06, .4, .06, sx, .2, sz, woodC, gpo); }); }); box(1.1, .6, .8, 0, .7, 0, M(P.wc), gpo); var rf = box(1.3, .06, 1.05, 0, 1.08, 0, roofMat(P), gpo); rf.rotation.z = .12; box(.35, .4, .04, .1, .65, .41, M('#2a1f18'), gpo); var rp = box(.3, .04, .5, .1, .12, .65, woodC, gpo); rp.rotation.x = .45; root.add(gpo); }
        var hen = function (x, z, ry, c, ph) {
          var g = new T.Group(); g.name = 'anim_poule_' + (root.userData.poules = (root.userData.poules == null ? -1 : root.userData.poules) + 1); g.position.set(x, 0, z); g.rotation.y = ry; var b = sh1(new T.Mesh(new T.SphereGeometry(.17, 10, 8), M(c))); b.scale.set(1.2, .9, .9); b.position.y = .3; g.add(b);
          var tl = sh1(new T.Mesh(new T.ConeGeometry(.1, .25, 6), M(c))); tl.rotation.z = 1.1; tl.position.set(-.2, .4, 0); g.add(tl);
          var nk = new T.Group(); nk.position.set(.14, .36, 0); var nc = sh1(new T.Mesh(new T.CylinderGeometry(.045, .06, .2, 6), M(c))); nc.position.y = .08; nk.add(nc); var hd = sh1(new T.Mesh(new T.SphereGeometry(.065, 8, 6), M(c))); hd.position.set(.03, .2, 0); nk.add(hd);
          box(.07, .05, .025, .03, .27, 0, M('#d8352f'), nk); var bk = sh1(new T.Mesh(new T.ConeGeometry(.02, .07, 5), M('#f2a516'))); bk.rotation.z = -Math.PI / 2; bk.position.set(.1, .2, 0); nk.add(bk); g.add(nk);
          [-.05, .05].forEach(function (s) { var lgm = sh1(new T.Mesh(new T.CylinderGeometry(.012, .012, .15, 5), M('#e0a030'))); lgm.position.set(0, .08, s); g.add(lgm); });
          root.add(g); AN.push(function (t) { nk.rotation.z = -Math.max(0, Math.sin(t * 2.6 + ph)) * .95; });
        };
        hen(kx + 1.9, kz - 1.9, .6, '#b5651d', 0); hen(kx + 2.5, kz - 2.8, 2.4, '#f2efe6', 1.7); hen(kx + 1.3, kz - 3.3, 4.1, '#7a4a22', 3.1);
        // citerne (récupérateur d'eau de pluie)
        { var gc = new T.Group(); gc.position.set(W / 2 + .75, 0, -D / 2 + .6); var cy = sh1(new T.Mesh(new T.CylinderGeometry(.55, .55, 1.5, 18), M('#3b7ea1'))); cy.position.y = .75; gc.add(cy); var lid = sh1(new T.Mesh(new T.CylinderGeometry(.5, .55, .12, 18), M('#2d6584'))); lid.position.y = 1.56; gc.add(lid); [.4, 1.1].forEach(function (y) { box(1.14, .04, 1.14, 0, y, 0, M('#2d6584'), gc).scale.set(.97, 1, .97); }); box(.08, .08, .2, 0, .3, .6, M('#c9b037'), gc); root.add(gc); }
        // linge sur la corde
        { var zl = -D / 2 - 2.6; [-1, 1].forEach(function (s) { var po = sh1(new T.Mesh(new T.CylinderGeometry(.05, .06, 2.3, 8), woodC)); po.position.set(s * 2.8, 1.15, zl); root.add(po); }); box(5.6, .015, .015, 0, 2.1, zl, M('#e8e0d0'), root);
          ['#d8352f', '#ffffff', '#2f9ad6', '#f7d117', '#e0509a', '#3f8f3f'].forEach(function (c, i) { var pv = new T.Group(); pv.position.set(-2.2 + i * .88, 2.1, zl); var m = new T.Mesh(new T.PlaneGeometry(i % 3 == 1 ? .5 : .62, i % 2 ? .85 : .7), new T.MeshStandardMaterial({ color: c, side: T.DoubleSide, roughness: .9 })); m.position.y = -.4; m.castShadow = true; pv.add(m); root.add(pv); AN.push(function (t) { pv.rotation.x = Math.sin(t * 1.6 + i * 1.3) * .14 + .04; }); }); }
        // cour de devant : massifs en miroir de chaque côté de l'allée, bougainvillier sur la clôture, boîte aux lettres
        if (P.jar !== 0 && P.jar !== false) {
          var fz2 = D / 2 + vd2 + 7.5, fw2 = Math.max(W, 10) * .9, cc = ['#d8352f', '#f28c1e', '#e0509a', '#f0c030'];
          for (var k = 0; k < 3; k++) [-1, 1].forEach(function (s) { var x = s * 1.55, z = D / 2 + vd2 + 1.9 + k * 1.9; var lf = sh1(new T.Mesh(new T.SphereGeometry(.4, 10, 8), M('#3a7a35'))); lf.scale.y = .55; lf.position.set(x, .2, z); root.add(lf); for (var a = 0; a < 4; a++) { var fl = sh1(new T.Mesh(new T.SphereGeometry(.1, 7, 6), M(cc[(k + a + (s > 0 ? 1 : 0)) % 4]))); fl.position.set(x + Math.cos(a * 1.57 + k) * .2, .42, z + Math.sin(a * 1.57 + k) * .2); root.add(fl); } });
          for (var xb = -fw2 / 2 + .4; xb < fw2 / 2; xb += 1.0) { if (Math.abs(xb) < 1.4) continue; var bg2 = sh1(new T.Mesh(new T.SphereGeometry(.22 + ((xb * 7) % 1 + 1) % 1 * .1, 8, 6), M(['#c2185b', '#e8499a', '#f08a24'][Math.floor(Math.abs(xb * 3)) % 3]))); bg2.position.set(xb, .88, fz2); root.add(bg2); }
          box(.06, 1.1, .06, 1.4, .55, fz2 + .3, woodC, root); box(.3, .22, .18, 1.4, 1.15, fz2 + .3, M('#f2c200'), root);
        }
        // sur la varangue ou devant la porte : balancelle avec une grand-mère, hamac, jardinières, lanterne
        var chair = function (x, y, z) {
          var g = new T.Group(); g.position.set(x, y, z); box(.5, .05, .5, 0, .45, 0, woodC, g); box(.5, .55, .05, 0, .75, -.22, woodC, g); [-1, 1].forEach(function (s) { box(.04, .04, .75, s * .27, .05, 0, woodC, g); box(.04, .4, .04, s * .27, .25, .2, woodC, g); box(.04, .4, .04, s * .27, .25, -.2, woodC, g); });
          var dr = sh1(new T.Mesh(new T.CylinderGeometry(.14, .2, .5, 10), M('#d8352f'))); dr.position.set(0, .74, -.02); g.add(dr); var hd = sh1(new T.Mesh(new T.SphereGeometry(.11, 10, 8), M('#8a5a3a'))); hd.position.set(0, 1.1, .0); g.add(hd);
          var kp = sh1(new T.Mesh(new T.CylinderGeometry(.27, .27, .02, 14), M('#e6c27a'))); kp.position.set(0, 1.2, 0); g.add(kp); var kc = sh1(new T.Mesh(new T.CylinderGeometry(.1, .12, .1, 10), M('#e6c27a'))); kc.position.set(0, 1.25, 0); g.add(kc);
          [-.08, .08].forEach(function (s) { box(.1, .1, .4, s, .5, .28, M('#8a5a3a'), g); }); root.add(g); AN.push(function (t) { g.rotation.x = Math.sin(t * 1.1) * .045; });
        };
        if (vd2 > 0) {
          var bb = L > 1 ? fh + H - .14 : top - .66, ceil = L > 1 ? fh + H - .16 : top - .24;
          chair(-W * .3, y0, D / 2 + vd2 * .55);
          { var hx = W * .27, hz = D / 2 + vd2 * .55, hy = y0 + .95, hmk = sh1(new T.Mesh(new T.SphereGeometry(1, 14, 8), M('#e8a020'))); hmk.scale.set(.85, .09, .32); hmk.position.set(hx, hy - .05, hz); root.add(hmk);
            [-1, 1].forEach(function (s) { var x = hx + s * .9, dy = bb - hy, dz = zcol2 - hz, len = Math.hypot(dy, dz), rp = box(.02, len, .02, x, (hy + bb) / 2, (hz + zcol2) / 2, M('#e8e0d0'), root); rp.rotation.x = Math.atan2(dz, dy); });
            AN.push(function (t) { hmk.rotation.z = Math.sin(t * .9) * .04; hmk.rotation.x = Math.sin(t * .9 + 1) * .05; }); }
          [-1, 1].forEach(function (s) { var x = s * W * .42; if (Math.abs(x) < 1.3) return; box(.8, .16, .22, x, y0 + 1.05 + .08, zcol2 + .04, woodC, root); for (var a = 0; a < 4; a++) { var fl = sh1(new T.Mesh(new T.SphereGeometry(.11, 7, 6), M(['#d8352f', '#e0509a', '#f0c030', '#ffffff'][a]))); fl.position.set(x - .27 + a * .18, y0 + 1.3, zcol2 + .04); root.add(fl); } });
          { var lx = -W * .1, lz = D / 2 + vd2 * .5, ly = ceil - .6; box(.012, ceil - ly, .012, lx, (ceil + ly) / 2, lz, M('#3a2a1a'), root); var lant = sh1(new T.Mesh(new T.CylinderGeometry(.09, .11, .22, 10), M('#f0d9a0', { emissive: '#ffcf70', emissiveIntensity: P.tod == 2 ? 1.6 : P.tod == 1 ? .9 : .15 }))); lant.position.set(lx, ly, lz); root.add(lant); box(.2, .03, .2, lx, ly + .13, lz, M('#2a1f18'), root);
            if (P.tod > 0) { var pl = new T.PointLight(0xffb060, P.tod == 2 ? 22 : 12, 12, 2); pl.position.set(lx, ly, lz); root.add(pl); } }
        } else chair(-Math.min(W * .3, 1.9), y0, D / 2 + 1.0);
        // paille-en-queue qui plane au-dessus de la kaz
        { var pv2 = new T.Group(), bird = new T.Group(), wm = M('#ffffff'); pv2.name = 'anim_oiseau'; pv2.add(bird); bird.scale.setScalar(1.3);
          var bd = sh1(new T.Mesh(new T.SphereGeometry(.2, 10, 8), wm)); bd.scale.set(2, .65, .65); bird.add(bd); var hd3 = sh1(new T.Mesh(new T.SphereGeometry(.1, 8, 6), wm)); hd3.position.set(.36, .03, 0); bird.add(hd3);
          var bk2 = sh1(new T.Mesh(new T.ConeGeometry(.03, .14, 6), M('#f2a516'))); bk2.rotation.z = -Math.PI / 2; bk2.position.set(.5, .02, 0); bird.add(bk2);
          [-.012, .012].forEach(function (z) { box(1.4, .012, .02, -1.1, .02, z, wm, bird); });
          var wg = []; [-1, 1].forEach(function (s) { var w = new T.Group(); w.position.set(0, .05, s * .08); var wb = sh1(new T.Mesh(new T.BoxGeometry(.34, .02, .85), wm)); wb.position.set(-.05, 0, s * .45); w.add(wb); bird.add(w); wg.push([w, s]); });
          root.add(pv2); var RR = Math.max(W, D) + 4; AN.push(function (t) { var a = t * .22; pv2.position.set(Math.cos(a) * RR, 10.5 + Math.sin(t * .4) * .8, Math.sin(a) * RR); pv2.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); bird.rotation.x = -.2; wg.forEach(function (q) { q[0].rotation.x = q[1] * Math.sin(t * 5) * .45; }); }); }
        // papillons
        for (var ip = 0; ip < 3; ip++) (function (i) {
          var g = new T.Group(), c = ['#f28c1e', '#f7d117', '#ffffff'][i], wl = []; [-1, 1].forEach(function (s) { var w = new T.Group(), m = new T.Mesh(new T.PlaneGeometry(.16, .14), new T.MeshStandardMaterial({ color: c, side: T.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.z = s * .07; w.add(m); g.add(w); wl.push([w, s]); }); g.name = 'anim_papillon_' + i; root.add(g);
          AN.push(function (t) { var a = t * (.6 + i * .15) + i * 2; g.position.set(Math.sin(a) * 2.2 + (i - 1) * 1.6, 1.1 + Math.sin(a * 2.3) * .35, D / 2 + vd2 + 3 + Math.cos(a * .8) * 1.5); g.rotation.y = a; wl.forEach(function (q) { q[0].rotation.x = q[1] * Math.sin(t * 14 + i) * .9; }); });
        })(ip);
      }
      root.userData.W = W; root.userData.D = D; return root;
    }
    return { construire: construire, objets: OBJ, textures: TX };
  }

  // ---------- le savoir inscrit dans iakwfx
  var SAVOIR = {
    sujet: 'kaz créoles : générateur 3D de maisons de La Réunion', version: VERSION, date: '2026-12-20', moduleNom: 'kwelafe-fx-kaz.js',
    resume: 'Fabriquer une kaz créole en 3D (paillote, case à lambrequins, case Tomi, tapenac, villa à arcades...) avec varangue, volets, toit, jardin, cour vivante et objets de jardin de Blender, à partir d\'une recette copiable en JSON.',
    sources: ['Habiter La Réunion, collection « Cases créoles de La Réunion » (typologie des cases)', 'maisonscreoles.net', 'CAUE et architectes des Bâtiments de France', 'three.js r187 (source jeux/commun/three.module.js du Studio)'],
    types: Object.keys(TYPES).map(function (k) { return { id: k, nom: TYPES[k].n, regle: TYPES[k].I }; }),
    regles: [
      'Une kaz se décrit par une recette (type + dimensions + couleurs) : la garder en JSON pour la retrouver et la partager.',
      'Les dimensions sont des repères : les sources ne donnent presque aucune mesure. À faire valider par un architecte du patrimoine avant tout usage scolaire.',
      'Rien ne doit dépasser du mur : fenêtres et volets sont placés par calcul, pas à l\'œil.',
      'La cour vit (poules, linge, hamac, oiseau, papillons) : couper la vie (life: 0) sur les appareils lents.',
      'Tout modèle 3D passe par Blender avec le nombre d\'or (objets de jardin) ; la kaz elle-même est fabriquée par le code.'
    ],
    pieges: [
      'Les poules, le linge et les cultures sont des formes simples, pas des modèles détaillés : ne pas les montrer en gros plan.',
      'Le jardin ajoute un disque d\'herbe de 16 m : ne pas l\'empiler avec le sol d\'un jeu.',
      'Lumière de nuit : une PointLight par kaz ; en poser une seule à la fois dans une scène chargée.'
    ]
  };

  /* ---------------- le dedans (25 décembre 2026) : meubles du kit Blender et objets des labos placés par calcul, lampes, fenêtres, clôture et portail.
     Il se pose sur une kaz faite dans Blender (extras « plan » du nœud KAZ). Rien n'est tiré au hasard : la même graine donne le même intérieur. */
  var PHI = 1.6180339887, OR = 2.39996323;
  function lirePlan(racine) { var p = null; racine.traverse(function (o) { if (!p && o.userData && o.userData.plan) p = o.userData.plan; }); return typeof p === 'string' ? JSON.parse(p) : p; }

  function dedans(o) {
    var T = o.THREE, racine = o.kaz, kit = o.kit, P = lirePlan(racine), objets = o.objets || {}, R = o.reserve || null;
    if (!P || !kit) throw new Error('KwFX_KAZ.dedans : il faut une kaz Blender (avec son plan) et le kit');
    var graine = (o.graine | 0) || 1, g = new T.Group(), meubles = new T.Group(), cour = new T.Group(), pieces = [], lampes = [], inter = [], mobiles = [], libre = [], mats = [], vivant = true;
    g.name = 'dedans'; meubles.name = 'meubles'; cour.name = 'cloture'; g.add(meubles); g.add(cour);
    var et = graine * 7919 % 2147483647 || 1; function hasard() { et = (et * 16807) % 2147483647; return (et - 1) / 2147483646; }
    var H = P.H, L = P.L, fh = P.fh, E = P.e, W = P.W, D = P.D, lontan = !P.win;
    if (lontan) racine.traverse(function (m) { if (m.isMesh && m.material && m.material.name === 'kw_plafond') m.visible = false; }); // la paillote montre son chaume : pas de plafond de bois à 1,60 m
    var solY = function (l) { return fh + l * H + (l ? 0.092 : 0.024); }, plafY = function (l) { return fh + (l + 1) * H - (l === L - 1 ? 0.155 : 0.045); };

    function copie(nom) { var src = kit.getObjectByName(nom); if (!src) return new T.Group(); var c = src.clone(true); c.position.set(0, 0, 0); c.traverse(function (m) { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); return c; }
    function boite(obj) { obj.updateMatrixWorld(true); return new T.Box3().setFromObject(obj); }
    function poser(obj, x, y, z, ry, parent) { obj.position.set(x, y, z); if (ry != null) obj.rotation.y = ry; (parent || meubles).add(obj); return obj; }
    /* une ampoule à soi (matière copiée : on allume pièce par pièce) */
    function allumable(obj) { var liste = []; obj.traverse(function (m) { if (m.isMesh && /ampoule|braise/.test(m.material.name)) { m.material = m.material.clone(); mats.push(m.material); liste.push(m.material); } }); return liste; }

    function lampe(nom, obj, lumY, force, portee, couleur, braise) {
      var l = { piece: nom, mats: allumable(obj), allumee: false, force: force, braise: !!braise, lumiere: null, objet: obj };
      if (lampes.filter(function (x) { return x.lumiere; }).length < (o.lumieresMax == null ? 9 : o.lumieresMax)) {
        var p = new T.PointLight(couleur || 0xffc57a, 0, portee, 2); obj.updateMatrixWorld(true); p.position.copy(obj.localToWorld(new T.Vector3(0, lumY, braise ? 0 : (nom === 'applique' ? 0.22 : 0)))); g.worldToLocal(p.position); g.add(p); l.lumiere = p;
      }
      obj.userData.kwLampe = l; lampes.push(l); inter.push(obj); return l;
    }

    /* ---- une pièce : les meubles contre les murs, sans boucher une porte ni se chevaucher */
    function atelier(piece) {
      var y = solY(piece.l), occupe = [], portes = [];
      P.ouvertures.forEach(function (ouv) { if (ouv.porte && piece.l === ouv.l && ouv.x > piece.x0 - 0.3 && ouv.x < piece.x1 + 0.3 && Math.abs(piece.z1 - (D / 2 - E)) < 0.05) portes.push([ouv.x - 0.75, ouv.x + 0.75, piece.z1 - 1.3, piece.z1]); });
      P.cloisons.forEach(function (c) {
        if (c.l !== piece.l || c.porte == null) return; var a = c.porte - 0.55, b = c.porte + 0.55;
        if (c.axe === 'x') { if (b > piece.z0 && a < piece.z1 && (Math.abs(c.p - piece.x0) < 0.05 || Math.abs(c.p - piece.x1) < 0.05)) portes.push([c.p - 0.85, c.p + 0.85, a, b]); }
        else if (b > piece.x0 && a < piece.x1 && (Math.abs(c.p - piece.z0) < 0.05 || Math.abs(c.p - piece.z1) < 0.05)) portes.push([a, b, c.p - 0.85, c.p + 0.85]);
      });
      if (P.esc) { var es = P.esc, tr = es.tremie, ex = es.axe === 'x', bas = Math.min(es.pied, es.haut), hau = Math.max(es.pied, es.haut);   // l'escalier en bas, avec de quoi s'y engager ; en haut le trou et son arrivée
        if (piece.l === 0) occupe.push(ex ? [bas - 0.1, hau, es.a - 0.1, es.b + 0.12] : [es.a - 0.1, es.b + 0.12, bas, hau + 0.2], ex ? [bas - 0.1, bas + 0.8, es.b, es.b + 0.8] : [es.b, es.b + 0.8, hau - 0.8, hau + 0.2]);
        if (piece.l === 1) occupe.push([tr[0] - 0.1, tr[1] + 0.1, tr[2] - 0.1, tr[3] + 0.1], ex ? [es.haut, es.haut + 0.95, es.a, es.b + 0.95] : [es.a, es.b + 0.95, es.haut - 0.95, es.haut]); }
      function croise(r) { var t = function (q) { return r[0] < q[1] - 0.01 && r[1] > q[0] + 0.01 && r[2] < q[3] - 0.01 && r[3] > q[2] + 0.01; }; return occupe.some(t) || portes.some(t); }
      function devantFenetre(cote, a, b) {
        var f = { ar: 'ar', av: 'av', g: 'g', d: 'd' }[cote], mur = { ar: [piece.z0, -(D / 2 - E)], av: [piece.z1, D / 2 - E], g: [piece.x0, -(W / 2 - E)], d: [piece.x1, W / 2 - E] }[cote];
        if (Math.abs(mur[0] - mur[1]) > 0.05) return false;
        return P.ouvertures.some(function (q) { var c = (f === 'av' || f === 'ar') ? q.x : q.z; return !q.porte && q.f === f && q.l === piece.l && a < c + q.w / 2 && b > c - q.w / 2; });
      }
      var A = {
        y: y, occupe: occupe, portes: portes,
        /* contre(nom, côtés, {haut: ne cache pas de fenêtre, dos: écart au mur}) ; renvoie l'objet posé ou null s'il n'y a pas la place */
        contre: function (nom, cotes, opt) {
          opt = opt || {}; var obj = opt.objet || copie(nom), bb = boite(obj), w = bb.max.x - bb.min.x, pr = bb.max.z - bb.min.z;
          var liste = cotes.slice(), dec = Math.floor(hasard() * liste.length); if (!opt.fixe) liste = liste.slice(dec).concat(liste.slice(0, dec));
          for (var i = 0; i < liste.length; i++) {
            var c = liste[i], horiz = c === 'ar' || c === 'av', u0 = (horiz ? piece.x0 : piece.z0) + w / 2 + 0.06, u1 = (horiz ? piece.x1 : piece.z1) - w / 2 - 0.06; if (u1 < u0) continue;
            for (var k = 0; k < 40; k++) {
              var u = u0 + ((hasard() * 0.15 + k * (PHI - 1)) % 1) * (u1 - u0), dos = (opt.dos || 0.05) + 0.04, x, z, ry, r;
              if (horiz) { x = u; z = c === 'ar' ? piece.z0 + dos + pr / 2 : piece.z1 - dos - pr / 2; ry = c === 'ar' ? 0 : Math.PI; r = [x - w / 2, x + w / 2, z - pr / 2, z + pr / 2]; }
              else { z = u; x = c === 'g' ? piece.x0 + dos + pr / 2 : piece.x1 - dos - pr / 2; ry = c === 'g' ? Math.PI / 2 : -Math.PI / 2; r = [x - pr / 2, x + pr / 2, z - w / 2, z + w / 2]; }
              if (croise(r) || (opt.haut && devantFenetre(c, u - w / 2, u + w / 2))) continue;
              var cz = (bb.min.z + bb.max.z) / 2; poser(obj, x - Math.sin(ry) * cz, y - (opt.sol ? 0 : 0), z - Math.cos(ry) * cz, ry); occupe.push(r); obj.userData.cote = c; return obj;
            }
          }
          return null;
        },
        libreAu: function (nom, x, z, ry, opt) {
          opt = opt || {}; var obj = opt.objet || copie(nom), bb = boite(obj), w = bb.max.x - bb.min.x, pr = bb.max.z - bb.min.z, q = Math.abs(Math.sin(ry || 0)) > 0.7, rx = (q ? pr : w) / 2, rz = (q ? w : pr) / 2;
          var r = [x - rx, x + rx, z - rz, z + rz]; if (!opt.tapis) { if (x - rx < piece.x0 || x + rx > piece.x1 || z - rz < piece.z0 || z + rz > piece.z1 || croise(r)) return null; occupe.push(r); }
          return poser(obj, x, y + (opt.dy || 0), z, ry || 0);
        },
        /* accroché au mur, à hauteur des yeux, hors des portes et des fenêtres */
        mur: function (nom, h) { var obj = A.contre(nom, ['ar', 'g', 'd', 'av'], { haut: true, dos: -0.035 }); if (obj) { occupe.pop(); obj.position.y = y + h; } return obj; },
        dessus: function (meuble, obj, dx, dz) { if (!meuble || !obj) return null; var bb = boite(meuble), v = new T.Vector3(dx || 0, 0, dz || 0).applyAxisAngle(new T.Vector3(0, 1, 0), meuble.rotation.y); var bo = boite(obj); return poser(obj, meuble.position.x + v.x, (meuble.userData.plateau != null ? y + meuble.userData.plateau : bb.max.y) - bo.min.y, meuble.position.z + v.z, meuble.rotation.y); }
      };
      return A;
    }
    function labo(id, echelle) { var s = objets[id]; if (!s) return null; var c = s.clone(true); c.traverse(function (m) { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); if (echelle) c.scale.multiplyScalar(echelle); var w = new T.Group(); w.add(c); var bb = boite(c); c.position.x -= (bb.min.x + bb.max.x) / 2; c.position.z -= (bb.min.z + bb.max.z) / 2; c.position.y -= bb.min.y; w.name = 'labo-' + id; return w; }
    function fruit(meuble, id, dx, dz, A) { if (!R || !meuble) return; libre.push(R.piece(id).then(function (p) { if (!vivant) return; var w = new T.Group(), m = p.maille({}); w.add(m); var bb = boite(m); m.position.y -= bb.min.y; w.name = 'fruit-' + id; A.dessus(meuble, w, dx, dz); }).catch(function () {})); }
    function pose(A, meuble, id, dx, dz, e) { var x = labo(id, e); if (x) A.dessus(meuble, x, dx, dz); return x; }
    var TOUS = ['ar', 'g', 'd', 'av'];

    function meubler(piece) {
      var A = atelier(piece), n = piece.n, cx = (piece.x0 + piece.x1) / 2, cz = (piece.z0 + piece.z1) / 2, w = piece.x1 - piece.x0, d = piece.z1 - piece.z0, m, t, i;
      if (L > 1 && piece.l === 0 && n === 'salon') {
        m = copie('escalier'); var e = P.esc;
        if (e) { m.scale.set((e.b - e.a) / 0.89, H * 1.0 / 3 + 0.02, Math.abs(e.haut - e.pied) / 3.71); if (e.axe === 'x') poser(m, e.pied + 0.13, y0(A) - 0.02, (e.a + e.b) / 2, e.haut > e.pied ? -Math.PI / 2 : Math.PI / 2); else poser(m, (e.a + e.b) / 2, y0(A) - 0.02, e.pied - 0.13, 0); }
        else { m.scale.set(1, H / 3, Math.min(1, (d - 0.3) / 3.9)); A.contre('escalier', ['g', 'd'], { objet: m, fixe: true }); }
      }
      if (o.meubler && o.meubler(piece, A, { copie: copie, lampe: lampe, labo: labo, pose: pose, poser: poser, boite: boite, plan: P })) return A; /* la kaz habitée (30 déc. 2026) : les habitants choisissent leurs meubles ; sans cette option rien ne change */
      if (n === 'piece' && lontan) {                     // la paillote : le foyer sur trois roches, la natte, pas d'électricité
        m = A.libreAu('foyer', cx + w * 0.22, cz - d * 0.18, 0); if (m) { lampe(n, m, 0.25, 3.2, 5, 0xff7a2a, true); pose(A, m, 'marmite', 0, 0, 0.8); if (m.parent) meubles.children[meubles.children.length - 1].position.y = y0(A) + 0.14; }
        A.contre('natte', ['g'], { fixe: true }); A.contre('coffre', ['ar', 'd']); A.contre('banc', ['d', 'ar', 'av']);
        var j = labo('jarre', 0.75); if (j) A.contre('jarre', TOUS, { objet: j });
        var pl = labo('pilon-bois', 0.8); if (pl) A.contre('pilon', TOUS, { objet: pl });
        return A;
      }
      if (n === 'salon' || (n === 'piece' && w > 3)) {
        var cons = A.contre('console', ['ar', 'd', 'g'], { haut: true }); if (cons) { A.dessus(cons, copie('radio'), -0.22, 0); var lp = A.dessus(cons, copie('lampe'), 0.3, 0); if (lp) lampe(n, lp, 0.26, 1.4, 3.5); }
        if (n === 'salon') {
          A.libreAu('tapis', cx, cz, 0, { tapis: true });
          A.contre('fauteuil', ['g', 'd', 'ar']); A.contre('fauteuil', ['d', 'g', 'av']); A.contre('bascule', ['av', 'g', 'd'], { dos: 0.35 });
          t = A.libreAu('gueridon', cx, cz, 0); if (t) fruit(t, 'mangue', 0.06, 0.02, A);
        }
        m = A.mur('horloge', 1.75); A.mur('cadre', 1.6); A.mur('cadre', 1.55);
      }
      if (n === 'salle' || (n === 'piece' && w > 3)) {
        var ry = d > w ? Math.PI / 2 : 0; t = A.libreAu('table', cx, cz, ry) || A.contre('table', TOUS);
        if (t) {
          t.userData.plateau = 0.797;
          var ux = Math.cos(t.rotation.y), uz = -Math.sin(t.rotation.y);
          [[-0.36, 0.72, Math.PI], [0.36, 0.72, Math.PI], [-0.36, -0.72, 0], [0.36, -0.72, 0]].forEach(function (q) { A.libreAu('chaise', t.position.x + q[0] * ux + q[1] * -uz, t.position.z + q[0] * uz + q[1] * ux, t.rotation.y + q[2]); });
          fruit(t, 'bananes', -0.3, 0, A); fruit(t, 'ananas', 0.12, 0.06, A); fruit(t, 'mangue', 0.36, -0.08, A); fruit(t, 'letchi', 0.3, 0.12, A);
        }
        m = A.contre('buffet', ['ar', 'g', 'd'], { haut: true }); if (m) m.userData.plateau = 0.89;
      }
      if (n === 'chambre' || n === 'chambre2' || (n === 'piece' && w <= 3)) {
        m = A.contre(n === 'chambre' && Math.min(w, d) > 2.4 ? 'lit' : 'lit1', ['ar', 'g', 'd'], {}) || A.contre('lit1', TOUS);
        if (n === 'chambre2') A.contre('lit1', ['g', 'd', 'av']);
        A.contre('armoire', ['d', 'g', 'av', 'ar'], { haut: true }); A.contre('coffre', TOUS); A.contre('chaise', TOUS);
        if (n !== 'chambre2') { var b = labo('bandege'); if (b) A.contre('bandege', TOUS, { objet: b }); }
        A.libreAu('natte', cx, cz, hasard() < 0.5 ? 0 : Math.PI / 2, { tapis: true }); A.mur('cadre', 1.6);
      }
      if (n === 'cuisine') {
        m = A.contre('potager', ['ar', 'd'], { haut: true }); if (m) { m.userData.plateau = 0.88; pose(A, m, 'marmite', -0.45, 0); lampe(n + '-feu', m, 0.95, 1.2, 2.8, 0xff7a2a, true); }
        t = A.libreAu('table', cx, cz + d * 0.12, d > w ? Math.PI / 2 : 0); if (t) { t.userData.plateau = 0.797; fruit(t, 'chouchou', -0.3, 0, A); fruit(t, 'tomate', 0.05, 0.1, A); fruit(t, 'bringelle', 0.28, -0.05, A); fruit(t, 'piment', 0.1, -0.15, A); }
        ['pilon-bois', 'moulin-mayi', 'jarre', 'karo'].forEach(function (id) { var x = labo(id, id === 'karo' ? 0.9 : 0); if (x) A.contre(id, TOUS, { objet: x }); });
        A.mur('etagere', 1.55);
      }
      if (n === 'palier') { A.contre('coffre', ['d', 'g']); A.contre('fauteuil', ['av', 'd', 'g']); A.contre('console', ['d', 'g', 'ar'], { haut: true }); A.libreAu('natte', cx + w * 0.2, cz + d * 0.2, 0, { tapis: true }); A.mur('cadre', 1.6); }
      if (n === 'bureau') { A.contre('console', ['ar', 'g', 'd']); A.contre('chaise', TOUS); A.contre('coffre', TOUS); A.contre('bascule', TOUS, { dos: 0.3 }); A.mur('cadre', 1.6); A.mur('horloge', 1.7); }
      return A;
    }
    function y0(A) { return A.y; }

    P.pieces.forEach(function (p, i) {
      var cx = (p.x0 + p.x1) / 2, cz = (p.z0 + p.z1) / 2, nom = p.n + (P.pieces.slice(0, i).filter(function (q) { return q.n === p.n; }).length ? ' ' + (i + 1) : '');
      var avant = lampes.length; meubler(p); lampes.slice(avant).forEach(function (l) { l.piece = nom; });
      if (!lontan) {   // l'ampoule au milieu du plafond, son abat-jour et son interrupteur près de la porte
        var a = copie('ampoule'); poser(a, cx, plafY(p.l), cz, 0); var court = Math.max(0.35, Math.min(1, (plafY(p.l) - solY(p.l) - 1.95) / 0.6)); a.scale.setScalar(court);
        lampe(nom, a, -0.56, 6.5, Math.max(p.x1 - p.x0, p.z1 - p.z0) * 0.9 + 2.2);
      }
      pieces.push({ nom: nom, type: p.n, l: p.l, x: cx, z: cz, y: solY(p.l), x0: p.x0, x1: p.x1, z0: p.z0, z1: p.z1 });
    });

    /* ---- la varangue et la façade : lanternes et fauteuils */
    var porte = P.ouvertures.filter(function (q) { return q.porte; })[0];
    if (porte && !lontan) [-1, 1].forEach(function (s, i) {
      if (i && !P.vd) return; var a = copie('applique'); poser(a, porte.x + s * (porte.w / 2 + 0.28), fh + 1.95, D / 2 + 0.005, 0); lampe('applique', a, -0.04, 3.4, 6);
    });
    if (P.vd > 1) {
      var vy = fh + 0.07, vz = D / 2 + P.vd * 0.42;
      var gu = copie('gueridon'); poser(gu, -W * 0.14 - 0.55, vy, vz, 0);
      var ba = copie(o.fauteuil || 'fauteuil'); ba.scale.setScalar(Math.min(1, P.vd / 1.9)); poser(ba, Math.min(W * 0.4, 3.2), vy, D / 2 + 0.45, 0);
      if (R) libre.push(R.piece('letchi').then(function (p) { [0, 1, 2, 3, 4].forEach(function (k) { var m = p.maille({}); m.position.set(gu.position.x + Math.cos(k * OR) * 0.04 * Math.sqrt(k), vy + 0.76, gu.position.z + Math.sin(k * OR) * 0.04 * Math.sqrt(k)); meubles.add(m); }); }).catch(function () {}));
    }

    /* ---- fenêtres, volets et porte : des nœuds « ouv_N_genre_côté » modelés fermés */
    var ANGLE = { volet: 2.85, vantail: 1.7, porte: 1.65 }, axeY = new T.Vector3(0, 1, 0), etat = { fenetres: 'quelques', volets: 'ouverts', porte: 'ouverte', portail: 'ferme' }, guetali = o.guetali || 'aucun', kiosque = !!o.kiosque;
    racine.traverse(function (n) {
      var m = /^ouv_(\d+)_(volet|vantail|porte)_([gd])$/.exec(n.name); if (!m) return; var s = m[3] === 'g' ? 1 : -1; if (m[2] === 'volet') s = -s;
      /* la pose fermée : les volets sont enregistrés ouverts dans le modèle, le reste fermé */
      if (!n.userData.q0) { n.userData.q0 = n.quaternion.clone(); if (m[2] === 'volet') n.userData.q0.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -s * ANGLE.volet)); n.userData.enreg = n.quaternion.clone(); }
      mobiles.push({ noeud: n, num: +m[1], genre: m[2], sens: s, q0: n.userData.q0, a: 0, but: 0 }); inter.push(n);
    });
    var qy = new T.Quaternion();
    function appliquer(mb) { qy.setFromAxisAngle(axeY, mb.sens * mb.a); mb.noeud.quaternion.copy(mb.q0).multiply(qy); }
    function viser(mb) {
      if (mb.genre === 'porte') mb.but = etat.porte === 'ouverte' ? ANGLE.porte : 0;
      else if (mb.genre === 'volet') mb.but = etat.volets === 'ouverts' || (etat.volets === 'quelques' && (mb.num * PHI) % 1 < 0.618) ? ANGLE.volet : 0;
      else mb.but = etat.fenetres === 'ouvertes' || (etat.fenetres === 'quelques' && (mb.num * PHI + graine * 0.381966) % 1 < 0.5) ? ANGLE.vantail : 0;
    }

    /* ---- la clôture et le portail (baro) */
    var battants = [];
    function cloture(genre) {
      while (cour.children.length) cour.remove(cour.children[0]); battants = []; for (var i = inter.length - 1; i >= 0; i--) if (inter[i].userData.kwPortail) inter.splice(i, 1);
      lampes.filter(function (l) { return l.piece === 'portail'; }).forEach(function (l) { if (l.lumiere) g.remove(l.lumiere); lampes.splice(lampes.indexOf(l), 1); var k = inter.indexOf(l.objet); if (k >= 0) inter.splice(k, 1); });
      etat.cloture = genre; etat.guetali = guetali; etat.kiosque = kiosque;
      var fw0 = Math.max(W, 10) * 0.9, fz0 = D / 2 + P.vd + 7.5, X0 = Math.max(fw0 / 2 + 3.2, W / 2 + 7.5);
      if (kiosque) { var ki = copie('kiosque'); poser(ki, -(Math.max(W / 2, 4) + 2.6), 0, D / 2 + P.vd + 2.6, 0.62, cour); }
      var avecG = guetali !== 'aucun';
      if (avecG) { var gt = copie('guetali-' + guetali); poser(gt, X0 - 1.0, 0, fz0 - 0.85, 0, cour); }
      if (!genre || genre === 'aucune') return;
      var fw = Math.max(W, 10) * 0.9, fz = D / 2 + P.vd + 7.5, X = Math.max(fw / 2 + 3.2, W / 2 + 7.5), Z = -D / 2 - 7, G = 1.14;
      function pan(x0, z0, x1, z1) { var dx = x1 - x0, dz = z1 - z0, lg = Math.hypot(dx, dz), n = Math.max(1, Math.round(lg / 2)), ry = Math.atan2(-dz, dx); for (var k = 0; k < n; k++) { var c = copie('cloture-' + genre); c.scale.x = lg / n / 2; poser(c, x0 + dx * (k + 0.5) / n, 0, z0 + dz * (k + 0.5) / n, ry, cour); } }
      pan(-X, fz, -G - 0.2, fz); pan(G + 0.2, fz, avecG ? X - 2.15 : X, fz); pan(X, avecG ? fz - 1.8 : fz, X, Z); pan(X, Z, -X, Z); pan(-X, Z, -X, fz);
      (avecG ? [[-X, fz], [X, Z], [-X, Z]] : [[-X, fz], [X, fz], [X, Z], [-X, Z]]).forEach(function (q) { var c = copie('pilier'); c.scale.set(0.7, 0.68, 0.7); poser(c, q[0], 0, q[1], 0, cour); });
      [-1, 1].forEach(function (s) {
        poser(copie('pilier'), s * G, 0, fz, 0, cour); var lt = copie('lanterne-pilier'); poser(lt, s * G, 2.2, fz, 0, cour); if (!lontan) lampe('portail', lt, 0.18, 2.6, 6);
        var v = copie('vantail'); v.position.set(s * (G - 0.22), 0, fz); if (s > 0) v.scale.x = -1; v.userData.kwPortail = true; cour.add(v); battants.push({ noeud: v, sens: -s, a: 0, but: etat.portail === 'ouvert' ? 1.55 : 0 }); inter.push(v);
      });
      battants.forEach(function (b) { b.a = b.but; b.noeud.rotation.y = b.sens * b.a; });
    }

    function allumer(l, on) { l.allumee = !!on; if (l.lumiere) l.lumiere.intensity = on ? l.force : 0; l.mats.forEach(function (m) { if (!m.userData.c) m.userData.c = m.emissive.clone(); m.emissiveIntensity = on ? (l.braise ? 1.4 : 3.2) : 0; if (!l.braise) m.color.set(on ? 0xfff1c8 : 0xd9d6cc); }); }

    var api = {
      groupe: g, meubles: meubles, plan: P, pieces: pieces, lampes: lampes, interactifs: inter, etat: function () { return Object.assign({}, etat); }, pret: null,
      ouvrir: function (q, direct) { Object.assign(etat, q || {}); mobiles.forEach(function (mb) { viser(mb); if (direct) { mb.a = mb.but; appliquer(mb); } }); battants.forEach(function (b) { b.but = etat.portail === 'ouvert' ? 1.55 : 0; if (direct) { b.a = b.but; b.noeud.rotation.y = b.sens * b.a; } }); return api; },
      cloture: function (genre) { var on = lampes.some(function (l) { return l.piece === 'portail' && l.allumee; }) || lampes.some(function (l) { return l.allumee; }); cloture(genre); lampes.forEach(function (l) { if (l.piece === 'portail') allumer(l, on); }); return api; },
      lumieres: function (on) { lampes.forEach(function (l) { allumer(l, on || l.braise); }); return api; },
      lumiere: function (nom, on) { lampes.forEach(function (l) { if (l.piece === nom) allumer(l, on == null ? !l.allumee : on); }); return api; },
      /* un toucher sur une ampoule, une fenêtre, un volet, la porte ou le portail */
      toucher: function (obj) {
        for (var x = obj; x; x = x.parent) {
          if (x.userData.kwLampe) { allumer(x.userData.kwLampe, !x.userData.kwLampe.allumee); return 'lampe ' + x.userData.kwLampe.piece; }
          if (x.userData.kwPortail) { etat.portail = etat.portail === 'ouvert' ? 'ferme' : 'ouvert'; battants.forEach(function (b) { b.but = etat.portail === 'ouvert' ? 1.55 : 0; }); return 'portail ' + etat.portail; }
          for (var i = 0; i < mobiles.length; i++) if (mobiles[i].noeud === x) { var m0 = mobiles[i], ouvre = m0.but === 0; mobiles.forEach(function (m) { if (m.num === m0.num && m.genre === m0.genre) m.but = ouvre ? ANGLE[m.genre] : 0; }); return m0.genre + ' ' + (ouvre ? 'ouvert' : 'fermé'); }
        }
        return null;
      },
      maj: function (dt) {
        var k = Math.min(1, dt * 5);
        mobiles.forEach(function (m) { if (Math.abs(m.a - m.but) > 0.002) { m.a += (m.but - m.a) * k; appliquer(m); } });
        battants.forEach(function (b) { if (Math.abs(b.a - b.but) > 0.002) { b.a += (b.but - b.a) * k; b.noeud.rotation.y = b.sens * b.a; } });
      },
      jardin: function (q) { if (q.guetali != null) guetali = q.guetali; if (q.kiosque != null) kiosque = !!q.kiosque; return api.cloture(etat.cloture); },
      liberer: function () { vivant = false; mobiles.forEach(function (m) { m.noeud.quaternion.copy(m.noeud.userData.enreg); }); mats.forEach(function (m) { m.dispose(); }); if (g.parent) g.parent.remove(g); }
    };
    racine.add(g); cloture(o.cloture || 'aucune'); api.ouvrir(o.etat || {}, true); api.lumieres(!!o.allumees);
    api.pret = Promise.all(libre).then(function () { return api; });
    return api;
  }

  function conseiller(besoin) {
    var t = String(besoin || '').toLowerCase();
    var ids = Object.keys(TYPES).filter(function (k) { return t.indexOf(k) >= 0 || t.indexOf(TYPES[k].n.toLowerCase()) >= 0; });
    if (!ids.length) ids = /ancien|lontan|pauvre|petit/.test(t) ? ['paillote', 'bois'] : /notable|riche|grand/.test(t) ? ['villa', 'etage'] : /hell-bourg|cilaos|hauts/.test(t) ? ['lambrequins'] : ['lambrequins', 'bois'];
    return ids.map(function (k) { return { type: k, nom: TYPES[k].n, pourquoi: TYPES[k].I }; });
  }

  var API = { version: VERSION, TYPES: TYPES, palettes: { murs: PW, toit: PR, decor: PT, volets: PS, croix: PZ }, types: function () { return Object.keys(TYPES).map(function (k) { return { id: k, nom: TYPES[k].n, description: TYPES[k].I }; }); },
    parametres: parametres, controler: controler, creer: creer, dedans: dedans, plan: lirePlan, conseiller: conseiller, regles: function () { return SAVOIR.regles.slice(); }, savoir: SAVOIR };
  global.KwFX_KAZ = API;
  if (global.KwFX) global.KwFX.kaz = API;
  if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } }
  if (typeof module === 'object' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
