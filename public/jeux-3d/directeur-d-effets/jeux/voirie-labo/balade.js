/*! Balade à pied dans le labo Voirie péi (24 déc. 2026). Le marcheur se tient sur les triangles dessinés (sol) et bute contre
 *  les parois dessinées (murs, façades, troncs, glissières). Feuillages, mer, ciel et pluie ne l'arrêtent pas.
 *  KwBalade.installer({ THREE, scene, cam, orb, hote, depart, dessiner, pause }) -> { entrer, sortir, actif, avancer, sol, heurte, noter } */
(function (g) {
  'use strict';
  var TUILE = 16, CASE = 2, OEIL = 1.65, RAYON = .32, PAS = .38, CHUTE = 1.6;
  function monde(T, scene, perce) {
    var maillages = [], grille = new Map(), tuiles = new Map(), v = new T.Vector3(), M = new T.Matrix4(), MI = new T.Matrix4();
    function ignorer(o) {
      var m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!m || m.transparent || m.alphaTest > 0 || m.visible === false) return true;
      if (/Sky/.test(m.name) || (m.uniforms && m.uniforms.sunPosition)) return true;
      for (var p = o; p; p = p.parent) if (/^(vegetation|feuillage|mer|nuage)$/.test(p.name) || p.visible === false) return true;
      return false;
    }
    function poser(cle, x0, x1, z0, z1, m, i) {
      if (!isFinite(x0 + x1 + z0 + z1) || x1 - x0 > 3000 || z1 - z0 > 3000) return;
      for (var a = Math.floor(x0 / TUILE); a <= Math.floor(x1 / TUILE); a++) for (var b = Math.floor(z0 / TUILE); b <= Math.floor(z1 / TUILE); b++) {
        var k = a + ',' + b, L = grille.get(k); if (!L) grille.set(k, L = []); L.push(m, i);
      }
    }
    var formes = [];
    function ajouter(o) {
      var geo = o.geometry, P = geo.attributes.position, I = geo.index, nt = ((I ? I.count : P.count) / 3) | 0, id = maillages.length, k, t;
      maillages.push(o); formes.push(geo);
      if (o.isInstancedMesh) {
        if (!geo.boundingBox) geo.computeBoundingBox();
        var box = new T.Box3();
        for (k = 0; k < o.count; k++) { o.getMatrixAt(k, MI); box.copy(geo.boundingBox).applyMatrix4(M.multiplyMatrices(o.matrixWorld, MI)); poser(0, box.min.x, box.max.x, box.min.z, box.max.z, id, -1 - k); }
        return;
      }
      var W = new Float32Array(P.count * 3);
      for (k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(o.matrixWorld); W[k * 3] = v.x; W[k * 3 + 1] = v.y; W[k * 3 + 2] = v.z; }
      geo.userData.kwMonde = W;
      for (t = 0; t < nt; t++) {
        var a = I ? I.getX(t * 3) : t * 3, b = I ? I.getX(t * 3 + 1) : t * 3 + 1, c = I ? I.getX(t * 3 + 2) : t * 3 + 2;
        poser(0, Math.min(W[a * 3], W[b * 3], W[c * 3]), Math.max(W[a * 3], W[b * 3], W[c * 3]), Math.min(W[a * 3 + 2], W[b * 3 + 2], W[c * 3 + 2]), Math.max(W[a * 3 + 2], W[b * 3 + 2], W[c * 3 + 2]), id, t);
      }
    }
    scene.updateMatrixWorld(true);
    scene.traverse(function (o) { if (o.isMesh && o.geometry && o.geometry.attributes.position && !ignorer(o)) ajouter(o); });
    /* un sol qui change de finesse en route (Route du Littoral) est relu : on marche sur ce qu'on voit */
    function actualiser() {
      var change = 0;
      for (var i = 0, n = maillages.length; i < n; i++) { var o = maillages[i]; if (o && o.geometry !== formes[i]) { maillages[i] = null; o.updateMatrixWorld(true); ajouter(o); change++; } }
      if (change) tuiles.clear();
      return change;
    }
    function tuile(a, b) {
      var k = a + ',' + b, U = tuiles.get(k); if (U) return U;
      var L = grille.get(k) || [], cases = new Map(), n = TUILE / CASE, x0 = a * TUILE, z0 = b * TUILE;
      function tri(o, ax, ay, az, bx, by, bz, cx, cy, cz) {
        var ux = bx - ax, uy = by - ay, uz = bz - az, wx = cx - ax, wy = cy - ay, wz = cz - az, nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz);
        if (l < 1e-7) return;
        var i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / CASE)), i1 = Math.min(n - 1, Math.floor((Math.max(ax, bx, cx) - x0) / CASE));
        var j0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - z0) / CASE)), j1 = Math.min(n - 1, Math.floor((Math.max(az, bz, cz) - z0) / CASE));
        if (i1 < i0 || j1 < j0) return;
        var f = [ax, ay, az, bx, by, bz, cx, cy, cz, Math.abs(ny / l), o];
        for (var i = i0; i <= i1; i++) for (var j = j0; j <= j1; j++) { var q = i * n + j, C = cases.get(q); if (!C) cases.set(q, C = []); C.push(f); }
      }
      for (var p = 0; p < L.length; p += 2) {
        var o = maillages[L[p]], e = L[p + 1]; if (!o) continue; var geo = formes[L[p]], I = geo.index, P = geo.attributes.position;
        if (e >= 0) {
          var W = geo.userData.kwMonde, ia = I ? I.getX(e * 3) : e * 3, ib = I ? I.getX(e * 3 + 1) : e * 3 + 1, ic = I ? I.getX(e * 3 + 2) : e * 3 + 2;
          tri(o, W[ia * 3], W[ia * 3 + 1], W[ia * 3 + 2], W[ib * 3], W[ib * 3 + 1], W[ib * 3 + 2], W[ic * 3], W[ic * 3 + 1], W[ic * 3 + 2]);
        } else {
          o.getMatrixAt(-1 - e, MI); M.multiplyMatrices(o.matrixWorld, MI);
          var S = new Float32Array(P.count * 3), s;
          for (s = 0; s < P.count; s++) { v.fromBufferAttribute(P, s).applyMatrix4(M); S[s * 3] = v.x; S[s * 3 + 1] = v.y; S[s * 3 + 2] = v.z; }
          var nt = ((I ? I.count : P.count) / 3) | 0;
          for (s = 0; s < nt; s++) { var x = I ? I.getX(s * 3) : s * 3, y = I ? I.getX(s * 3 + 1) : s * 3 + 1, z = I ? I.getX(s * 3 + 2) : s * 3 + 2; tri(o, S[x * 3], S[x * 3 + 1], S[x * 3 + 2], S[y * 3], S[y * 3 + 1], S[y * 3 + 2], S[z * 3], S[z * 3 + 1], S[z * 3 + 2]); }
        }
      }
      U = { x0: x0, z0: z0, cases: cases }; tuiles.set(k, U); return U;
    }
    function cellule(x, z) { var U = tuile(Math.floor(x / TUILE), Math.floor(z / TUILE)), n = TUILE / CASE; return U.cases.get(Math.floor((x - U.x0) / CASE) * n + Math.floor((z - U.z0) / CASE)) || []; }
    /* toutes les surfaces à peu près à plat sous (x, z) : [[hauteur, maillage], ...] */
    function surfaces(x, z) {
      var C = cellule(x, z), R = [];
      for (var k = 0; k < C.length; k++) {
        var f = C[k]; if (f[9] < .55) continue;
        var d = (f[5] - f[8]) * (f[0] - f[6]) + (f[6] - f[3]) * (f[2] - f[8]); if (Math.abs(d) < 1e-9) continue;
        var u = ((f[5] - f[8]) * (x - f[6]) + (f[6] - f[3]) * (z - f[8])) / d, w = ((f[8] - f[2]) * (x - f[6]) + (f[0] - f[6]) * (z - f[8])) / d;
        if (u < -1e-4 || w < -1e-4 || u + w > 1.0001) continue;
        var h = u * f[1] + w * f[4] + (1 - u - w) * f[7]; if (perce && perce(f[10], x, h, z)) continue; R.push([h, f[10]]);
      }
      return R;
    }
    /* le sol sous les pieds : la plus haute surface qu'on atteint d'un pas */
    function sol(x, z, pieds) { var S = surfaces(x, z), y = null; for (var k = 0; k < S.length; k++) if ((pieds == null || S[k][0] <= pieds + PAS) && (y == null || S[k][0] > y)) y = S[k][0]; return y; }
    /* segments des parois coupées à la hauteur h */
    function coupes(x, z, h, out) {
      for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) {
        var C = cellule(x + i * RAYON, z + j * RAYON);
        for (var k = 0; k < C.length; k++) {
          var f = C[k]; if (f[9] >= .55 || Math.min(f[1], f[4], f[7]) > h || Math.max(f[1], f[4], f[7]) < h) continue;
          var P = [];
          for (var a = 0; a < 3 && P.length < 4; a++) {
            var b = (a + 1) % 3, ya = f[a * 3 + 1], yb = f[b * 3 + 1];
            if ((ya <= h) === (yb <= h)) continue;
            var t = (h - ya) / (yb - ya); P.push(f[a * 3] + t * (f[b * 3] - f[a * 3]), f[a * 3 + 2] + t * (f[b * 3 + 2] - f[a * 3 + 2]));
          }
          if (P.length === 4 && !(perce && perce(f[10], x, h, z))) out.push(P, f[10]);
        }
      }
    }
    /* repousse le marcheur hors des parois ; rend le maillage touché */
    function pousser(p, pieds) {
      var touche = null;
      for (var tour = 0; tour < 3; tour++) {
        var S = [], bouge = false; coupes(p.x, p.z, pieds + PAS + .07, S); coupes(p.x, p.z, pieds + 1.15, S);
        for (var k = 0; k < S.length; k += 2) {
          var s = S[k], dx = s[2] - s[0], dz = s[3] - s[1], L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((p.x - s[0]) * dx + (p.z - s[1]) * dz) / L)) : 0;
          var ex = p.x - (s[0] + t * dx), ez = p.z - (s[1] + t * dz), d = Math.hypot(ex, ez);
          if (d < RAYON - 1e-3 && d > 1e-5) { p.x += ex / d * (RAYON - d); p.z += ez / d * (RAYON - d); touche = S[k + 1]; bouge = true; }
        }
        if (!bouge) break;
      }
      return touche;
    }
    return { surfaces: surfaces, sol: sol, pousser: pousser, coupes: coupes, maillages: maillages, actualiser: actualiser };
  }
  function nom(o) { var L = []; for (var p = o; p && p.parent; p = p.parent) if (p.name) L.unshift(p.name); return L.join('/') || (o.material && o.material.name) || 'objet'; }

  function installer(q) {
    var T = q.THREE, cam = q.cam, orb = q.orb, doc = g.document, W = null, on = false, pos = new T.Vector3(), lacet = 0, tang = 0, av = 0, dr = 0, touches = {}, avant = {}, t0 = 0, relu = 0, notes = [];
    var hote = q.hote;
    if (g.getComputedStyle(hote).position === 'static') hote.style.position = 'relative';
    var css = doc.createElement('style');
    css.textContent = '.kwb{position:absolute;z-index:8;min-height:44px;padding:8px 14px;border:0;border-radius:12px;background:#10283ce6;color:#fff;font:600 14px system-ui,sans-serif;touch-action:none}' +
      '#kwbm{right:12px;bottom:12px;background:#1f7a4d}#kwbn{right:12px;bottom:66px;display:none}#kwbj{position:absolute;z-index:8;left:14px;bottom:14px;width:112px;height:112px;border-radius:50%;background:#10283c99;border:2px solid #fff8;display:none;touch-action:none}' +
      '#kwbj i{position:absolute;left:34px;top:34px;width:44px;height:44px;border-radius:50%;background:#fffd}#kwbv{position:absolute;inset:0;z-index:7;display:none;touch-action:none}#kwbi{position:absolute;left:50%;transform:translateX(-50%);bottom:136px;z-index:8;display:none;padding:6px 12px;border-radius:10px;background:#10283ccc;color:#fff;font:13px system-ui,sans-serif;text-align:center;width:max-content;max-width:88%;pointer-events:none}';
    doc.head.appendChild(css);
    function el(tag, id, texte, cl) { var e = doc.createElement(tag); e.id = id; if (cl) e.className = cl; if (texte) e.textContent = texte; hote.appendChild(e); return e; }
    var vue = el('div', 'kwbv'), joy = el('div', 'kwbj'), info = el('div', 'kwbi'), bm = el('button', 'kwbm', 'Se balader', 'kwb'), bn = el('button', 'kwbn', 'Noter un défaut ici', 'kwb'), pouce = doc.createElement('i'), minuterie = 0;
    joy.appendChild(pouce);
    function dire(t) { info.textContent = t; info.style.display = 'block'; clearTimeout(minuterie); minuterie = setTimeout(function () { info.style.display = 'none'; }, 3500); }
    function viser() {
      var c = Math.cos(tang); cam.position.set(pos.x, pos.y + OEIL, pos.z);
      var v = new T.Vector3(Math.sin(lacet) * c, Math.sin(tang), Math.cos(lacet) * c).multiplyScalar(3).add(cam.position);
      if (orb) { orb.target.copy(v); orb.update(); } cam.lookAt(v);
      if (q.pause && q.dessiner) q.dessiner();
    }
    /* avance de a mètres devant et d mètres à droite, par petits pas */
    function avancer(a, d) {
      var n = Math.max(1, Math.ceil(Math.hypot(a, d) / .14)), s = Math.sin(lacet), c = Math.cos(lacet), buté = null;
      for (var k = 0; k < n; k++) {
        var p = { x: pos.x + (s * a - c * d) / n, z: pos.z + (c * a + s * d) / n };
        var mur = W.pousser(p, pos.y); if (mur) buté = nom(mur);
        var y = W.sol(p.x, p.z, pos.y);
        if (y == null || pos.y - y > CHUTE) { buté = buté || 'bord'; break; }
        pos.set(p.x, y, p.z);
      }
      return buté;
    }
    function placer(d) {
      /* cherche autour du point demandé un sol libre */
      for (var r = 0; r < 40; r++) for (var i = 0; i < (r ? 12 : 1); i++) {
        var x = d.x + Math.cos(i * .5236) * r, z = d.z + Math.sin(i * .5236) * r, y = W.sol(x, z, d.y == null ? null : d.y + 1);
        if (y == null || (d.y != null && y < d.y - 4)) continue;
        var p = { x: x, z: z }; if (W.pousser(p, y) && Math.hypot(p.x - x, p.z - z) > .05) continue;
        pos.set(x, y, z); return true;
      }
      return false;
    }
    function entrer(ou) {
      W = W && W.cle === cle() ? W : monde(T, q.scene, q.perce); W.cle = cle();
      var d = ou || q.depart();
      avant = { p: cam.position.clone(), t: orb && orb.target.clone(), fov: cam.fov, near: cam.near, pol: orb && orb.maxPolarAngle, mind: orb && orb.minDistance, en: orb && orb.enabled, zoom: orb && orb.zoomToCursor };
      if (!placer(d)) { dire('Pas de sol trouvé ici.'); return false; }
      lacet = d.lacet || 0; tang = 0; on = true;
      cam.fov = cam.aspect < 1 ? 78 : 66; cam.near = .08; cam.updateProjectionMatrix();
      if (orb) { orb.enabled = false; orb.maxPolarAngle = Math.PI; orb.minDistance = .1; orb.enableDamping = false; }
      vue.style.display = joy.style.display = bn.style.display = 'block'; bm.textContent = 'Arrêter la balade';
      dire('Rond à gauche : marcher. Glisser ailleurs : regarder.'); if (q.change) q.change(true); viser(); t0 = 0; g.requestAnimationFrame(boucle); return true;
    }
    function sortir() {
      if (!on) return; on = false; av = dr = 0;
      cam.position.copy(avant.p); cam.fov = avant.fov; cam.near = avant.near; cam.updateProjectionMatrix();
      if (orb) { orb.target.copy(avant.t); orb.enabled = avant.en; orb.maxPolarAngle = avant.pol; orb.minDistance = avant.mind; orb.enableDamping = !q.pause; orb.update(); }
      vue.style.display = joy.style.display = bn.style.display = info.style.display = 'none'; bm.textContent = 'Se balader';
      if (q.change) q.change(false); if (q.pause && q.dessiner) q.dessiner();
    }
    function boucle(t) {
      if (!on) return; var dt = t0 ? Math.min(.05, (t - t0) / 1000) : 0; t0 = t;
      var a = av + ((touches.z || touches.w || touches.ArrowUp) ? 1 : 0) - ((touches.s || touches.ArrowDown) ? 1 : 0);
      var d = dr + ((touches.d || touches.ArrowRight) ? 1 : 0) - ((touches.q || touches.a || touches.ArrowLeft) ? 1 : 0);
      if (t - relu > 700) { relu = t; W.actualiser(); }
      if (a || d) { var v = (touches.Shift || Math.hypot(a, d) > .95 ? 4.2 : 1.9) * dt; avancer(a * v, d * v); viser(); }
      g.requestAnimationFrame(boucle);
    }
    function cle() { return q.cle ? q.cle() : ''; }
    function noter() {
      var t = (q.nom ? q.nom() : doc.title) + ' · x ' + pos.x.toFixed(1) + ' · z ' + pos.z.toFixed(1) + ' · hauteur ' + pos.y.toFixed(1) + ' · cap ' + Math.round(((lacet * 180 / Math.PI) % 360 + 360) % 360);
      notes.push(t); var tout = notes.join('\n');
      var ok = function () { dire('Endroit noté et copié (' + notes.length + '). Collez-le dans la conversation.'); }, non = function () { dire(t); };
      if (g.navigator.clipboard) g.navigator.clipboard.writeText(tout).then(ok, non); else non();
      return t;
    }
    bm.addEventListener('click', function () { if (on) sortir(); else { bm.textContent = 'Préparation…'; setTimeout(function () { if (!entrer()) bm.textContent = 'Se balader'; }, 30); } });
    bn.addEventListener('click', noter);
    var jid = null, vid = null, vx = 0, vy = 0;
    function manche(e) { var r = joy.getBoundingClientRect(), x = (e.clientX - r.left - 56) / 44, y = (e.clientY - r.top - 56) / 44, l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } dr = Math.abs(x) < .12 ? 0 : x; av = Math.abs(y) < .12 ? 0 : -y; pouce.style.transform = 'translate(' + x * 34 + 'px,' + y * 34 + 'px)'; }
    function lache(e) { if (e.pointerId === jid) { jid = null; av = dr = 0; pouce.style.transform = ''; } if (e.pointerId === vid) vid = null; }
    joy.addEventListener('pointerdown', function (e) { jid = e.pointerId; joy.setPointerCapture(jid); manche(e); e.preventDefault(); });
    joy.addEventListener('pointermove', function (e) { if (e.pointerId === jid) manche(e); });
    vue.addEventListener('pointerdown', function (e) { vid = e.pointerId; vx = e.clientX; vy = e.clientY; vue.setPointerCapture(vid); e.preventDefault(); });
    vue.addEventListener('pointermove', function (e) { if (e.pointerId !== vid) return; lacet -= (e.clientX - vx) * .005; tang = Math.max(-1.3, Math.min(1.3, tang - (e.clientY - vy) * .004)); vx = e.clientX; vy = e.clientY; viser(); });
    [joy, vue].forEach(function (n) { n.addEventListener('pointerup', lache); n.addEventListener('pointercancel', lache); });
    g.addEventListener('keydown', function (e) { if (on) { touches[e.key.length === 1 ? e.key.toLowerCase() : e.key] = 1; if (/^Arrow/.test(e.key)) e.preventDefault(); } });
    g.addEventListener('keyup', function (e) { delete touches[e.key.length === 1 ? e.key.toLowerCase() : e.key]; });
    var api = { camera: cam, scene: q.scene, orb: orb, entrer: entrer, sortir: sortir, actif: function () { return on; }, avancer: function (a, d) { var r = avancer(a, d || 0); viser(); return r; }, tourner: function (l, t) { lacet = l; if (t != null) tang = t; viser(); },
      position: function () { return [pos.x, pos.y, pos.z]; }, monde: function () { if (!W || W.cle !== cle()) { W = monde(T, q.scene, q.perce); W.cle = cle(); } else W.actualiser(); return W; }, nom: nom, noter: noter };
    g.KwBaladeActive = api; return api;
  }
  g.KwBalade = { installer: installer, monde: monde, nom: nom, PAS: PAS, RAYON: RAYON };
})(typeof window !== 'undefined' ? window : this);
