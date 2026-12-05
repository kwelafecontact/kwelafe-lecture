/* Pêche de rivière : décor vivant par-dessus le bassin (rayons de soleil dans l'eau, poussières de lumière, éclats sur la surface,
   pétales de flamboyant, paille-en-queue qui passe). Calque transparent, jamais interactif. S'adapte à l'appareil (gouverneur KwFX),
   se met en pause avec le jeu, les menus et l'onglet caché. Aucune voix, aucun texte. */
(function () {
  'use strict';
  var stage = document.getElementById('stage');
  if (!stage || window.__kwpDecor) return;
  var cv = document.createElement('canvas');
  cv.id = 'kwp-decor'; cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2';
  stage.appendChild(cv);
  var x = cv.getContext('2d'), W = 0, H = 0, D = 1, t = 0, dernier = 0, q = 1;
  var rayons = [], motes = [], petales = [], vol = null, prochainVol = 8 + Math.random() * 10;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function palier() { try { var f = window.__kwPecheFx, g = f && f._gouverneur; return g ? g.palier() : 5; } catch (e) { return 5; } }
  function ligneEau() {
    try { var g = typeof game !== 'undefined' ? game : null; if (g && g.surf && g.H) return Math.max(0.12, Math.min(0.5, g.surf / g.H)); } catch (e) {}
    return 0.27;
  }
  function taille() {
    var w = stage.clientWidth || 0, h = stage.clientHeight || 0;
    D = Math.min(window.devicePixelRatio || 1, 1.5);
    if (w && h && (cv.width !== Math.round(w * D) || cv.height !== Math.round(h * D))) { cv.width = Math.round(w * D); cv.height = Math.round(h * D); }
    W = cv.width; H = cv.height;
  }
  function init() {
    rayons = []; for (var i = 0; i < 6; i++) rayons.push({ p: (i + 0.5) / 6 + rnd(-0.05, 0.05), l: rnd(0.05, 0.12), a: rnd(0.045, 0.09), ph: rnd(0, 6.28), v: rnd(0.08, 0.2) });
    motes = []; for (var j = 0; j < 46; j++) motes.push({ x: Math.random(), y: Math.random(), r: rnd(0.8, 2.6), vx: rnd(-0.012, 0.02), vy: rnd(-0.01, 0.012), ph: rnd(0, 6.28) });
    petales = []; for (var k = 0; k < 7; k++) petales.push(nouveauPetale(true));
  }
  function nouveauPetale(debut) {
    return { x: Math.random(), y: debut ? Math.random() : -0.02, vy: rnd(0.025, 0.05), sw: rnd(0.02, 0.05), ph: rnd(0, 6.28), r: rnd(0.0045, 0.008), rot: rnd(0, 6.28), vr: rnd(-1.2, 1.2), c: Math.random() < 0.6 ? '#e5392b' : '#f27b21' };
  }
  function actif() {
    var b = document.body;
    return !document.hidden && !b.classList.contains('kwp-open') && !b.classList.contains('work-active');
  }

  function dessinerRayons(y0) {
    x.save(); x.globalCompositeOperation = 'lighter';
    for (var i = 0; i < rayons.length; i++) {
      var r = rayons[i], cx = (r.p + Math.sin(t * r.v + r.ph) * 0.03) * W, haut = r.l * W, bas = haut * 2.6, ang = 0.22 + Math.sin(t * 0.1 + r.ph) * 0.03;
      var x1 = cx, x2 = cx + (H - y0) * 0.9 * ang;
      var g = x.createLinearGradient(0, y0, 0, y0 + (H - y0) * 0.8);
      g.addColorStop(0, 'rgba(255,244,200,' + (r.a * q * (0.8 + Math.sin(t * 0.7 + r.ph) * 0.2)) + ')'); g.addColorStop(1, 'rgba(255,244,200,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(x1 - haut / 2, y0); x.lineTo(x1 + haut / 2, y0); x.lineTo(x2 + bas / 2, y0 + (H - y0) * 0.8); x.lineTo(x2 - bas / 2, y0 + (H - y0) * 0.8); x.closePath(); x.fill();
    }
    x.restore();
  }
  function dessinerPoussieres(y0, dt) {
    x.save(); x.globalCompositeOperation = 'lighter';
    var n = Math.round(motes.length * q);
    for (var i = 0; i < n; i++) {
      var m = motes[i]; m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.x < -0.02) m.x = 1.02; if (m.x > 1.02) m.x = -0.02; if (m.y < y0 / H + 0.02) m.y = 1; if (m.y > 1.02) m.y = y0 / H + 0.03;
      var tw = 0.5 + 0.5 * Math.sin(t * 1.6 + m.ph), a = (0.12 + tw * 0.28) * (m.y > 0.5 ? 0.8 : 1);
      var rr = m.r * D, gx = m.x * W, gy = m.y * H, g = x.createRadialGradient(gx, gy, 0, gx, gy, rr * 3);
      g.addColorStop(0, 'rgba(255,248,220,' + a + ')'); g.addColorStop(1, 'rgba(255,248,220,0)');
      x.fillStyle = g; x.beginPath(); x.arc(gx, gy, rr * 3, 0, 6.2832); x.fill();
    }
    x.restore();
  }
  function dessinerEclats(y0) {
    x.save(); x.globalCompositeOperation = 'lighter';
    var n = Math.round(16 * q);
    for (var i = 0; i < n; i++) {
      var ph = i * 1.97, vis = Math.max(0, Math.sin(t * (0.9 + (i % 5) * 0.17) + ph));
      if (vis < 0.55) continue;
      var gx = ((i * 0.6180339) % 1) * W, gy = y0 + Math.sin(t * 0.5 + ph) * 3 * D + (i % 3) * 3 * D, w = (8 + (i % 4) * 5) * D * vis;
      x.fillStyle = 'rgba(255,255,240,' + (0.5 * vis) + ')'; x.beginPath(); x.ellipse(gx, gy, w, 1.4 * D, 0, 0, 6.2832); x.fill();
    }
    x.restore();
  }
  function dessinerPetales(y0, dt) {
    var n = Math.round(petales.length * q);
    for (var i = 0; i < n; i++) {
      var p = petales[i]; p.y += p.vy * dt; p.rot += p.vr * dt;
      var px = (p.x + Math.sin(t * 0.8 + p.ph) * p.sw) * W, py = p.y * y0 * 1.05;
      if (py > y0) { petales[i] = nouveauPetale(false); continue; }
      var a = Math.min(1, p.y * 6) * Math.min(1, (y0 - py) / (12 * D)), r = p.r * W;
      x.save(); x.globalAlpha = 0.85 * a; x.translate(px, py); x.rotate(p.rot); x.fillStyle = p.c;
      x.beginPath(); x.ellipse(0, 0, r * 1.5, r * 0.8, 0, 0, 6.2832); x.fill();
      x.globalAlpha = 0.5 * a; x.fillStyle = '#ffe3a0'; x.beginPath(); x.ellipse(-r * 0.3, 0, r * 0.6, r * 0.25, 0, 0, 6.2832); x.fill();
      x.restore();
    }
  }
  function lancerVol() {
    var sens = Math.random() < 0.5 ? 1 : -1;
    vol = { t: 0, d: rnd(13, 18), sens: sens, y: rnd(0.35, 0.7), s: Math.max(24, Math.min(46, W / D * 0.05)) * D };
  }
  function dessinerVol(y0, dt) {
    if (!vol) return;
    vol.t += dt; var u = vol.t / vol.d;
    if (u >= 1) { vol = null; return; }
    var px = (vol.sens > 0 ? -0.08 + u * 1.16 : 1.08 - u * 1.16) * W, py = y0 * vol.y + Math.sin(u * 9) * y0 * 0.05, s = vol.s;
    var bat = Math.sin(t * 5.5) * 0.5;      // battement d'ailes lent : il plane
    x.save(); x.translate(px, py); x.scale(vol.sens, 1); x.globalAlpha = 0.95;
    // longs brins rouges de la queue
    x.strokeStyle = '#d6232a'; x.lineWidth = Math.max(1.2, s * 0.045); x.lineCap = 'round';
    for (var k = 0; k < 2; k++) { x.beginPath(); x.moveTo(-s * 0.45, s * 0.03 * k); x.quadraticCurveTo(-s * 1.1, s * (0.12 + 0.1 * k) + Math.sin(t * 3 + k) * s * 0.05, -s * 1.9, s * (0.1 + 0.16 * k) + Math.sin(t * 2.4 + k) * s * 0.08); x.stroke(); }
    // ailes
    x.fillStyle = '#ffffff';
    x.beginPath(); x.moveTo(-s * 0.1, 0); x.quadraticCurveTo(s * 0.05, -s * (0.7 + bat * 0.6), s * 0.45, -s * (0.5 + bat * 0.4)); x.quadraticCurveTo(s * 0.2, -s * 0.15, s * 0.15, 0); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(-s * 0.1, 0); x.quadraticCurveTo(-s * 0.2, -s * (0.55 + bat * 0.5), -s * 0.45, -s * (0.35 + bat * 0.3)); x.quadraticCurveTo(-s * 0.3, -s * 0.1, -s * 0.15, 0); x.closePath(); x.fill();
    // corps
    x.beginPath(); x.ellipse(0, 0, s * 0.5, s * 0.14, 0, 0, 6.2832); x.fill();
    x.beginPath(); x.ellipse(s * 0.48, -s * 0.03, s * 0.14, s * 0.1, 0, 0, 6.2832); x.fill();
    // bec rouge et masque noir autour de l'œil
    x.fillStyle = '#d6232a'; x.beginPath(); x.moveTo(s * 0.58, -s * 0.05); x.lineTo(s * 0.8, -s * 0.01); x.lineTo(s * 0.58, s * 0.02); x.closePath(); x.fill();
    x.fillStyle = '#16181b'; x.beginPath(); x.ellipse(s * 0.5, -s * 0.05, s * 0.06, s * 0.035, 0, 0, 6.2832); x.fill();
    x.restore();
  }

  function image(now) {
    requestAnimationFrame(image);
    if (!actif()) { if (W) x.clearRect(0, 0, W, H); dernier = 0; return; }
    if (dernier && now - dernier < 33) return;
    var dt = dernier ? Math.min(0.1, (now - dernier) / 1000) : 0.033; dernier = now; t += dt;
    var p = palier(); q = p >= 4 ? 1 : p >= 2 ? 0.6 : 0;
    taille();
    x.clearRect(0, 0, W, H);
    if (!W || !H || q === 0) return;
    var y0 = H * ligneEau();
    dessinerRayons(y0); dessinerPoussieres(y0, dt); dessinerEclats(y0); dessinerPetales(y0, dt);
    prochainVol -= dt; if (prochainVol <= 0 && !vol) { lancerVol(); prochainVol = rnd(28, 50); }
    dessinerVol(y0, dt);
  }
  init(); taille(); requestAnimationFrame(image);
  window.__kwpDecor = { vol: function () { taille(); lancerVol(); vol.t = vol.d * 0.35; }, etat: function () { return { q: q, W: W, H: H, vol: !!vol }; } };
})();
