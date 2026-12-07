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
  var rayons = [], motes = [], petales = [], bulles = [], lucioles = [], heure = 12, flash = 0, vol = null, prochainVol = 8 + Math.random() * 10;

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
    bulles = []; for (var b = 0; b < 14; b++) bulles.push(nouvelleBulle(true));
    lucioles = []; for (var l = 0; l < 14; l++) lucioles.push({ x: Math.random(), y: rnd(0.04, 0.95), ph: rnd(0, 6.28), v: rnd(0.2, 0.5), r: rnd(1.2, 2.4) });
  }
  function nouveauPetale(debut) {
    return { x: Math.random(), y: debut ? Math.random() : -0.02, vy: rnd(0.025, 0.05), sw: rnd(0.02, 0.05), ph: rnd(0, 6.28), r: rnd(0.0045, 0.008), rot: rnd(0, 6.28), vr: rnd(-1.2, 1.2), c: Math.random() < 0.6 ? '#e5392b' : '#f27b21' };
  }
  function actif() {
    var b = document.body;
    return !document.hidden && !b.classList.contains('kwp-open') && !b.classList.contains('work-active');
  }

  function nouvelleBulle(debut) {
    return { x: Math.random(), y: debut ? Math.random() : 1.02, v: rnd(0.04, 0.09), r: rnd(1.2, 3.4), sw: rnd(0.004, 0.012), ph: rnd(0, 6.28) };
  }
  /* Reflets de lumière qui dansent au fond de la rivière (réseau de caustiques) */
  function dessinerCaustiques(y0) {
    var haut = H - y0; if (haut < 40) return;
    var f = Math.min(1, Math.max(0, 1 - Math.abs(heure - 12.5) / 7)) * 0.7 + 0.3;
    x.save(); x.globalCompositeOperation = 'lighter'; x.beginPath(); x.rect(0, y0 + haut * 0.55, W, haut * 0.45); x.clip();
    x.lineWidth = Math.max(1, 1.3 * D); x.lineCap = 'round';
    var nl = Math.round(22 * q);
    for (var i = 0; i < nl; i++) {
      var yy = y0 + haut * (0.6 + 0.38 * ((i * 0.381966) % 1)), ph = i * 1.7, a = (0.05 + 0.05 * Math.sin(t * 0.9 + ph)) * f * q;
      x.strokeStyle = 'rgba(210,255,240,' + a + ')'; x.beginPath();
      for (var k = 0; k <= 14; k++) { var px = ((k / 14) + (i * 0.173) % 1 * 0.2 - 0.1) * W, py = yy + Math.sin(k * 0.9 + t * 0.8 + ph) * 5 * D + Math.sin(k * 2.1 - t * 1.3 + ph) * 2 * D; k ? x.lineTo(px, py) : x.moveTo(px, py); }
      x.stroke();
    }
    x.restore();
  }
  function dessinerBulles(y0, dt) {
    x.save(); x.lineWidth = Math.max(1, D);
    var n = Math.round(bulles.length * q);
    for (var i = 0; i < n; i++) {
      var b = bulles[i]; b.y -= b.v * dt;
      if (b.y * H < y0 + 6 * D) { bulles[i] = nouvelleBulle(false); continue; }
      var bx = (b.x + Math.sin(t * 1.3 + b.ph) * b.sw) * W, by = b.y * H, r = b.r * D, al = Math.min(1, (by - y0) / (30 * D)) * 0.55;
      x.strokeStyle = 'rgba(225,255,250,' + al + ')'; x.beginPath(); x.arc(bx, by, r, 0, 6.2832); x.stroke();
      x.fillStyle = 'rgba(255,255,255,' + al * 0.7 + ')'; x.beginPath(); x.arc(bx - r * 0.3, by - r * 0.3, r * 0.28, 0, 6.2832); x.fill();
    }
    x.restore();
  }
  /* Lucioles au bord de l'eau quand le jour baisse (à partir de 15 h 30) */
  function dessinerLucioles(y0, dt) {
    var k = Math.min(1, Math.max(0, (heure - 15.5) / 2)); if (k <= 0) return;
    x.save(); x.globalCompositeOperation = 'lighter';
    var n = Math.round(lucioles.length * q);
    for (var i = 0; i < n; i++) {
      var l = lucioles[i], gx = (l.x + Math.sin(t * l.v + l.ph) * 0.03) * W, gy = Math.min(y0 - 4 * D, (0.1 + l.y * 0.9) * y0 * 0.95 + Math.sin(t * l.v * 1.7 + l.ph) * 8 * D);
      var a = (0.35 + 0.65 * Math.max(0, Math.sin(t * 1.4 + l.ph))) * k, rr = l.r * D * 3, g = x.createRadialGradient(gx, gy, 0, gx, gy, rr);
      g.addColorStop(0, 'rgba(255,240,150,' + a + ')'); g.addColorStop(1, 'rgba(255,240,150,0)');
      x.fillStyle = g; x.beginPath(); x.arc(gx, gy, rr, 0, 6.2832); x.fill();
    }
    x.restore();
  }
  function dessinerFlash(y0) {
    if (flash <= 0.01) return;
    x.save(); x.globalCompositeOperation = 'lighter';
    var g = x.createLinearGradient(0, y0, 0, H); g.addColorStop(0, 'rgba(255,250,215,' + 0.16 * flash + ')'); g.addColorStop(1, 'rgba(255,250,215,0)');
    x.fillStyle = g; x.fillRect(0, y0, W, H - y0); x.restore();
  }

  function dessinerRayons(y0) {
    x.save(); x.globalCompositeOperation = 'lighter';
    for (var i = 0; i < rayons.length; i++) {
      var r = rayons[i], cx = (r.p + Math.sin(t * r.v + r.ph) * 0.03) * W, haut = r.l * W, bas = haut * 2.6, ang = 0.22 + Math.sin(t * 0.1 + r.ph) * 0.03;
      var x1 = cx, x2 = cx + (H - y0) * 0.9 * ang;
      var g = x.createLinearGradient(0, y0, 0, y0 + (H - y0) * 0.8);
      g.addColorStop(0, 'rgba(255,' + (heure > 15 ? 214 : 244) + ',' + (heure > 15 ? 150 : 200) + ',' + (r.a * q * (0.8 + Math.sin(t * 0.7 + r.ph) * 0.2)) + ')'); g.addColorStop(1, 'rgba(255,244,200,0)');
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
  /* KwFX Cascade (cœur du moteur) : une chute d'eau qui alimente le bassin, au bord droit, hors de la zone de pêche. Le profil dépend du poste, la météo suit celle du jeu. */
  function profilPoste() {
    var n = ''; try { n = (window.__kwpJeu && window.__kwpJeu.nomPoste && window.__kwpJeu.nomPoste()) || ''; } catch (e) {}
    return /Langevin/.test(n) ? 'langevin' : /Roches/.test(n) ? 'prisme' : /Mât|Remparts/.test(n) ? 'troudefer' : 'torrent';
  }
  function meteoJeu() {
    var l = document.getElementById('river-weather-status'), m = l ? l.textContent : '';
    return /^Crue/.test(m) ? 'crue' : /^(Pluie|Orage|Décrue)/.test(m) ? 'pluie' : 'normal';
  }
  function dessinerCascade(y0) {
    var C = window.KwFX_CASCADE; if (!C || !C.dessiner2D || y0 < 40) return;
    /* même géométrie que la chute du jeu (KwWaterfallPhysical.geometry) : le module habille la chute existante, il ne la déplace pas */
    var g = null; try { g = typeof game !== 'undefined' ? game : null; } catch (e) {}
    var L = g && g.L ? g.L : W / D, s = g && g.surf ? g.surf : y0 / D, sc = W / L, w0 = Math.max(28, L * 0.075), gx = L * 0.72 + w0 * 0.5, top = Math.max(4, s - Math.min(150, Math.max(75, s * 0.77)));
    var nom = profilPoste();
    C.dessiner2D(x, { x: (gx - w0 * 0.45) * sc, y: top * sc, w: w0 * 0.9 * sc, h: (s - top) * sc, profil: nom, meteo: meteoJeu(), heure: heure, t: t, graine: nom.length * 7 + 3, qualite: q >= 1 ? 'moyen' : 'faible', sens: -1 });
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
    flash *= Math.pow(0.12, dt);
    dessinerRayons(y0); dessinerCaustiques(y0); dessinerPoussieres(y0, dt); dessinerBulles(y0, dt); dessinerLucioles(y0, dt); dessinerFlash(y0); dessinerEclats(y0); dessinerCascade(y0); dessinerPetales(y0, dt);
    prochainVol -= dt; if (prochainVol <= 0 && !vol) { lancerVol(); prochainVol = rnd(28, 50); }
    dessinerVol(y0, dt);
  }
  init(); taille(); requestAnimationFrame(image);
  window.__kwpDecor = { heure: function (h) { heure = h; }, eclat: function () { flash = 1; }, vol: function () { taille(); lancerVol(); vol.t = vol.d * 0.35; }, etat: function () { return { q: q, W: W, H: H, vol: !!vol }; } };
})();
