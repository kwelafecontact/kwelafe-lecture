/* Match-3 Péi : le bocal magique.
 * Un bocal de verre sous le plateau reçoit, en vol, les paillettes, la poussière d'étoile et le liquide des combinaisons.
 * Il se remplit par couches colorées (comme du sable d'art), avec reflets, ondulations, bulles et éclaboussures.
 * Pur décor : aucune règle du jeu n'en dépend, rien n'est à gagner ni à perdre, aucun minuteur.
 * Deux canevas 2D légers : un petit pour le bocal (dessiné à ~30 images/s), un pour les particules en vol (dessiné seulement quand il y en a).
 * Allègement automatique : mouvement réduit = bocal figé et sans vol ; délestage du moteur d'effets = moins de particules, moins d'images/s. */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};
  var DOC = root.document, TAU = Math.PI * 2;
  var HEAD = 22;                    // marge au-dessus du bord du bocal, pour les éclaboussures
  var FILL_MAX = 0.94;              // niveau maximal (le bocal ne déborde jamais)
  var CASES_PAR_COUP = 24;          // à ce rythme (cases effacées par coup) le bocal est plein à la fin du niveau ; en dessous il reste partiel
  var COULEUR_OR = '#FFD27A', COULEUR_BLANC = '#FFFFFF';

  /* ---------- petits outils ---------- */
  function rgb(h) { // '#rrggbb' ou '#rgb' -> [r,g,b]
    h = String(h || '#FFD27A').replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16); if (isNaN(n)) n = 0xFFD27A; return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function css(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a == null ? 1 : a) + ')'; }
  function dist(a, b) { return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]); }
  function bornes(v, a, b) { return v < a ? a : v > b ? b : v; }
  function el(tag, cls, parent) { var e = DOC.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function maintenant() { return (root.performance && root.performance.now) ? root.performance.now() : Date.now(); }

  /* Sprite d'étoile à quatre branches avec halo, mis en cache par couleur : un seul drawImage par paillette. */
  var CACHE_SPRITES = {};
  function sprite(couleur) {
    var cle = couleur; if (CACHE_SPRITES[cle]) return CACHE_SPRITES[cle];
    var S = 32, cv = DOC.createElement('canvas'); cv.width = cv.height = S; var g = cv.getContext('2d'), c = rgb(couleur), m = S / 2;
    var halo = g.createRadialGradient(m, m, 0, m, m, m); halo.addColorStop(0, css(mix(c, [255, 255, 255], 0.6), 0.85)); halo.addColorStop(0.35, css(c, 0.35)); halo.addColorStop(1, css(c, 0));
    g.fillStyle = halo; g.fillRect(0, 0, S, S);
    g.fillStyle = css(mix(c, [255, 255, 255], 0.85), 1); g.beginPath();
    g.moveTo(m, 1.5); g.quadraticCurveTo(m + 1.2, m - 1.2, S - 1.5, m); g.quadraticCurveTo(m + 1.2, m + 1.2, m, S - 1.5); g.quadraticCurveTo(m - 1.2, m + 1.2, 1.5, m); g.quadraticCurveTo(m - 1.2, m - 1.2, m, 1.5); g.fill();
    return (CACHE_SPRITES[cle] = cv);
  }
  function goutteSprite(couleur) { // petite goutte lumineuse (liquide en vol)
    var cle = 'g' + couleur; if (CACHE_SPRITES[cle]) return CACHE_SPRITES[cle];
    var S = 24, cv = DOC.createElement('canvas'); cv.width = cv.height = S; var g = cv.getContext('2d'), c = rgb(couleur), m = S / 2;
    var d = g.createRadialGradient(m - 2, m - 2, 0, m, m, m - 2); d.addColorStop(0, css(mix(c, [255, 255, 255], 0.75), 1)); d.addColorStop(0.55, css(c, 0.95)); d.addColorStop(1, css(mix(c, [0, 0, 0], 0.2), 0.0));
    g.fillStyle = d; g.beginPath(); g.arc(m, m, m - 2, 0, TAU); g.fill();
    return (CACHE_SPRITES[cle] = cv);
  }

  /* ---------- le bocal ---------- */
  function Bocal(opts) {
    this.scene = opts.scene; this.plateauDe = opts.plateau; this.barre = opts.barre; this.fx = null;
    this.reduitDe = opts.reduit || function () { return false; };
    this.fill = 0; this.fillCible = 0; this.couches = []; this.paillettes = []; this.poussieres = []; this.bulles = []; this.rides = []; this.gouttes = []; this.vols = [];
    this.agitation = 0; this.visible = false; this.pret = false; this.sale = true; this.t = 0; this.dernier = 0; this.dernierDessin = 0; this.vide = false;
    this.mobile = /iPhone|iPad|Android|Mobile/i.test((root.navigator && root.navigator.userAgent) || '') || (root.navigator && root.navigator.maxTouchPoints > 1 && /Mac/i.test((root.navigator && root.navigator.userAgent) || ''));
    this._monter(); var self = this;
    this._boucle = function (now) { self._tic(now); self._raf = root.requestAnimationFrame(self._boucle); };
    this._raf = root.requestAnimationFrame(this._boucle);
    this._surResize = function () { self.placer(); }; root.addEventListener('resize', this._surResize);
  }
  Bocal.prototype._monter = function () {
    this.boite = el('div', 'bocal', this.scene); this.boite.setAttribute('aria-hidden', 'true'); this.boite.hidden = true;
    this.cv = el('canvas', 'bocal-cv', this.boite); this.g = this.cv.getContext('2d');
    this.cvVol = el('canvas', 'bocal-vol', this.scene); this.cvVol.setAttribute('aria-hidden', 'true'); this.gv = this.cvVol.getContext('2d'); this.volSale = false;
  };
  /** Calcule la place libre entre le plateau et les boutons, et dimensionne le bocal. Caché si la place manque. */
  Bocal.prototype.placer = function () {
    try {
      var pl = this.plateauDe && this.plateauDe(), barre = this.barre; if (!pl || !pl.racine || !barre) { this.boite.hidden = true; this.pret = false; return; }
      var sr = this.scene.getBoundingClientRect(), pr = pl.racine.getBoundingClientRect(), br = barre.getBoundingClientRect();
      var paysage = this.scene.parentNode && this.scene.parentNode.classList && this.scene.parentNode.classList.contains('paysage');
      var libre = br.top - pr.bottom - 10 - HEAD, h = Math.min(this.mobile ? 150 : 190, libre);
      if (paysage || h < 66 || !sr.width) { this.boite.hidden = true; this.pret = false; this.cvVol.style.display = 'none'; return; }
      var w = Math.round(h * 1.0), dpr = Math.min(root.devicePixelRatio || 1, 2);
      this.W = w; this.H = Math.round(h + HEAD); this.dpr = dpr;
      this.cv.width = Math.round(this.W * dpr); this.cv.height = Math.round(this.H * dpr); this.cv.style.width = this.W + 'px'; this.cv.style.height = this.H + 'px';
      var gauche = pr.left - sr.left + (pr.width - w) / 2, haut = pr.bottom - sr.top + 4;
      this.boite.style.left = Math.round(gauche) + 'px'; this.boite.style.top = Math.round(haut) + 'px'; this.boite.style.width = this.W + 'px'; this.boite.style.height = this.H + 'px';
      this.bouche = { x: gauche + w / 2, y: haut + HEAD + 4 }; // où tombent les particules (repère de la scène)
      var dv = Math.min(dpr, 1.5); this.cvVol.width = Math.round(sr.width * dv); this.cvVol.height = Math.round(sr.height * dv); this.cvVol.style.width = sr.width + 'px'; this.cvVol.style.height = sr.height + 'px'; this.dv = dv; this.cvVol.style.display = '';
      // géométrie du verre (repère du petit canevas)
      var cw = this.W, Hj = h, g = this.geo = {};
      g.cw = cw; g.nl = cw * 0.22; g.nr = cw * 0.78; g.bl = cw * 0.05; g.br = cw * 0.95; g.yt = HEAD; g.yn = HEAD + Hj * 0.15; g.ys = HEAD + Hj * 0.34; g.yb = this.H - 8; g.r = cw * 0.2; g.rimH = Math.max(7, Hj * 0.075);
      g.yMax = g.ys - (g.yb - g.ys) * 0.04;
      this.cheminInt = this._chemin(3); this.cheminExt = this._chemin(0);
      this.boite.hidden = !this.visible; this.pret = true; this.sale = true;
    } catch (e) { this.pret = false; }
  };
  Bocal.prototype._chemin = function (i) {
    var g = this.geo, p = new Path2D(), nl = g.nl + i, nr = g.nr - i, bl = g.bl + i, br = g.br - i, yt = g.yt, yn = g.yn, ys = g.ys, yb = g.yb - i, r = g.r, h = ys - yn;
    p.moveTo(nl, yt); p.lineTo(nl, yn); p.bezierCurveTo(nl, yn + h * 0.75, bl, yn + h * 0.25, bl, ys + h * 0.1); p.lineTo(bl, yb - r); p.quadraticCurveTo(bl, yb, bl + r, yb);
    p.lineTo(br - r, yb); p.quadraticCurveTo(br, yb, br, yb - r); p.lineTo(br, ys + h * 0.1); p.bezierCurveTo(br, yn + h * 0.25, nr, yn + h * 0.75, nr, yn); p.lineTo(nr, yt); p.closePath(); return p;
  };
  Bocal.prototype.afficher = function (oui) { this.visible = !!oui; if (!this.visible) { this.vols.length = 0; this._effacerVol(); } if (this.boite) this.boite.hidden = !this.visible || !this.pret; if (oui) { var s = this; setTimeout(function () { s.placer(); }, 60); setTimeout(function () { s.placer(); }, 600); } };
  /** Nouveau niveau : le bocal se vide doucement. */
  Bocal.prototype.reset = function () { this.fillCible = 0; this.vide = true; this.vols.length = 0; this._effacerVol(); this.rides.length = 0; this.gouttes.length = 0; this.sale = true; var s = this; setTimeout(function () { s.placer(); }, 80); };

  /* ---------- alimentation ---------- */
  function budget(me) { // nombre maximal de particules en vol selon l'appareil et l'état du moteur d'effets
    var d = (me.fx && me.fx.delestage) || 0, base = me.mobile ? 90 : 150; return d >= 2 ? 18 : d === 1 ? Math.round(base * 0.5) : base;
  }
  Bocal.prototype._lancer = function (x, y, couleur, type, n) {
    if (!this.pret) return; var cap = budget(this), reduit = this.reduitDe();
    for (var i = 0; i < n; i++) {
      if (this.vols.length >= cap) break;
      var cible = { x: this.bouche.x + (Math.random() - 0.5) * this.W * 0.3, y: this.bouche.y }, dx = (Math.random() - 0.5) * 120, dy = -20 - Math.random() * 70;
      var T = 0.75 + Math.random() * 0.55;
      this.vols.push({ x0: x, y0: y, cx: x + dx * 1.4, cy: y + dy, x1: cible.x, y1: cible.y, t: -Math.random() * 0.12, T: T, type: type, c: couleur, sz: type === 'poussiere' ? 7 + Math.random() * 5 : type === 'goutte' ? 12 + Math.random() * 7 : 16 + Math.random() * 12 });
    }
    if (reduit) this._atterrirTout();
  };
  /** Une vague de combinaisons vient d'être jouée : les particules partent des groupes et tombent dans le bocal. */
  Bocal.prototype.vague = function (v, centre, couleurDe, coupsTotal) {
    if (!this.pret || !this.visible) return;
    var self = this, chaine = (this.fx && this.fx.chaine) || 1, forte = 1 + 0.3 * (chaine - 1), parCase = FILL_MAX / (Math.max(6, coupsTotal || 15) * CASES_PAR_COUP);
    (v.groupes || []).forEach(function (g) {
      var xy = centre(g.cells), c = couleurDe(g.type), nb = Math.round(bornes(5 + g.cells.length * 2.2, 6, 26) * forte);
      var liquide = Math.max(2, Math.round(nb * 0.4)), pail = Math.max(2, Math.round(nb * 0.4)), pous = Math.max(1, nb - liquide - pail);
      self._lancer(xy[0], xy[1], c, 'goutte', liquide); self._lancer(xy[0], xy[1], c, 'paillette', pail); self._lancer(xy[0], xy[1], COULEUR_OR, 'poussiere', pous);
      self._nourrir(c, g.cells.length * parCase * (1 + 0.08 * ((v.index || 1) - 1)), liquide);
    });
    (v.activations || []).forEach(function (a, i) {
      var xy = a.cell != null ? centre([a.cell]) : (centre((v.groupes[0] || { cells: [0] }).cells)), gros = String(a.power).indexOf('fusion:') === 0;
      var cs = gros ? ['#FF6B8B', '#FFD27A', '#7BE0FF', '#9CF08B', '#C79BFF'] : ['#FFD27A', COULEUR_BLANC];
      for (var k = 0; k < (gros ? 5 : 2); k++) self._lancer(xy[0], xy[1], cs[k % cs.length], k % 2 ? 'paillette' : 'goutte', gros ? 7 : 6);
      self._nourrir('#FFD27A', (gros ? 6 : 2.5) * parCase, 3);
    });
  };
  /** Le liquide s'ajoute au niveau visé dès l'envoi : il monte au fil des arrivées (voir _recevoir). */
  Bocal.prototype._nourrir = function (couleur, quantite, parts) { this.reserve = this.reserve || []; this.reserve.push({ c: rgb(couleur), q: quantite, parts: Math.max(1, parts) }); if (this.reserve.length > 60) this.reserve.shift(); };
  Bocal.prototype._ajouterCouche = function (c, q) {
    if (this.vide) { this.vide = false; }
    var top = this.couches[this.couches.length - 1];
    if (top && dist(top.c, c) < 150) { top.q += q; top.c = mix(top.c, c, bornes(q / (top.q + 1e-6), 0, 0.5)); }
    else { this.couches.push({ c: c, q: q, ph: Math.random() * TAU }); if (this.couches.length > 10) { var a = this.couches[0], b = this.couches[1]; b.q += a.q; b.c = mix(a.c, b.c, 0.5); this.couches.shift(); } }
    this.fillCible = Math.min(FILL_MAX, this.fillCible + q);
  };
  Bocal.prototype._niveauY = function () { var g = this.geo; return g.yb - this.fill * (g.yb - g.yMax); };
  Bocal.prototype._recevoir = function (p) {
    var g = this.geo, x = bornes(p.x1 - (this.boite.offsetLeft || 0), g.nl + 6, g.nr - 6), ys = this._niveauY();
    this.agitation = Math.min(1, this.agitation + 0.12);
    if (p.type === 'goutte') {
      var r = this.reserve && this.reserve.length ? this.reserve[0] : null;
      if (r) { this._ajouterCouche(r.c, r.q / r.parts); if (--r.parts <= 0) this.reserve.shift(); } else this._ajouterCouche(rgb(p.c), 0.0008);
      if (this.rides.length < 8) this.rides.push({ x: x, t: 0 });
      if (this.gouttes.length < 24 && Math.random() < 0.7) this.gouttes.push({ x: x, y: ys - 2, vx: (Math.random() - 0.5) * 40, vy: -70 - Math.random() * 60, c: rgb(p.c), vie: 0 });
    } else if (p.type === 'paillette') {
      var cap = this.mobile ? 34 : 56; this.paillettes.push({ x: x, y: g.yt + 6, vx: (Math.random() - 0.5) * 24, vy: 60 + Math.random() * 60, ph: Math.random() * TAU, sz: 10 + Math.random() * 9, c: Math.random() < 0.25 ? COULEUR_BLANC : (Math.random() < 0.4 ? COULEUR_OR : p.c), repos: false, pose: Math.random() * 14 });
      if (this.paillettes.length > cap) this.paillettes.shift();
    } else {
      var capd = this.mobile ? 40 : 70; this.poussieres.push({ x: x, y: g.yt + 8, ph: Math.random() * TAU, v: 10 + Math.random() * 14, vie: 0, or: Math.random() < 0.7 });
      if (this.poussieres.length > capd) this.poussieres.shift();
    }
  };
  /** Mouvement réduit : tout atterrit tout de suite, sans vol. */
  Bocal.prototype._atterrirTout = function () { var v = this.vols; this.vols = []; for (var i = 0; i < v.length; i++) this._recevoir(v[i]); this.fill = this.fillCible; this.agitation = 0; this.sale = true; };
  /** Victoire : une fontaine de paillettes jaillit du bocal puis retombe dedans. */
  Bocal.prototype.gagne = function () {
    if (!this.pret || !this.visible) return;
    this.fillCible = Math.max(this.fillCible, 0.9); var cs = ['#FFD27A', '#FF6B8B', '#7BE0FF', '#9CF08B', '#FFFFFF'];
    if (this.reduitDe()) return;
    var n = Math.min(this.mobile ? 28 : 44, Math.max(0, budget(this) - this.vols.length));
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + (Math.random() - 0.5) * 1.5, v = 160 + Math.random() * 220;
      this.vols.push({ x0: this.bouche.x, y0: this.bouche.y - 4, cx: this.bouche.x + Math.cos(a) * v * 0.9, cy: this.bouche.y + Math.sin(a) * v * 1.1, x1: this.bouche.x + (Math.random() - 0.5) * this.W * 0.4, y1: this.bouche.y, t: -Math.random() * 0.25, T: 1.1 + Math.random() * 0.6, type: i % 3 === 0 ? 'poussiere' : 'paillette', c: cs[i % cs.length], sz: 14 + Math.random() * 14 });
    }
  };

  /* ---------- boucle ---------- */
  Bocal.prototype._effacerVol = function () { if (this.gv && this.volSale) { this.gv.setTransform(1, 0, 0, 1, 0, 0); this.gv.clearRect(0, 0, this.cvVol.width, this.cvVol.height); this.volSale = false; } };
  Bocal.prototype._tic = function (now) {
    if (!this.visible || !this.pret || (DOC && DOC.hidden)) { this.dernier = now; return; }
    var dt = Math.min(0.05, (now - (this.dernier || now)) / 1000); this.dernier = now;
    var reduit = this.reduitDe(), d = (this.fx && this.fx.delestage) || 0;
    // vols
    if (this.vols.length) this._volTic(dt); else if (this.volSale) this._effacerVol();
    // niveau : monte et descend en douceur
    var ecart = this.fillCible - this.fill; if (Math.abs(ecart) > 0.0004) { this.fill += ecart * Math.min(1, dt * (this.vide ? 2.4 : 3.2)); this.sale = true; }
    if (this.vide && this.fill < 0.012) { this.fill = 0; this.couches.length = 0; this.paillettes.length = 0; this.poussieres.length = 0; this.bulles.length = 0; this.vide = false; this.sale = true; }
    else if (this.vide) { this.sale = true; }
    this.agitation = Math.max(0, this.agitation - dt * 0.55);
    // images par seconde du bocal : 30 (20 si l'appareil peine) ; figé en mouvement réduit tant que rien ne change
    var pas = d >= 2 ? 50 : 33; if (now - this.dernierDessin < pas) return;
    if (reduit && !this.sale) return;
    var h = Math.min(0.05, (now - (this.dernierDessin || now)) / 1000); this.dernierDessin = now; this.t += h; this._dessiner(h, reduit); this.sale = !reduit || this.vols.length > 0;
  };
  Bocal.prototype._volTic = function (dt) {
    var g = this.gv, dv = this.dv || 1; g.setTransform(dv, 0, 0, dv, 0, 0); g.clearRect(0, 0, this.cvVol.width / dv, this.cvVol.height / dv); this.volSale = true;
    g.globalCompositeOperation = 'lighter';
    for (var i = this.vols.length - 1; i >= 0; i--) {
      var p = this.vols[i]; p.t += dt / p.T; if (p.t < 0) continue;
      if (p.t >= 1) { this._recevoir(p); this.vols.splice(i, 1); continue; }
      var u = p.t, e = u * u * (3 - 2 * u) * 0.35 + u * u * 0.65; // départ vif, chute accélérée
      for (var k = 0; k < 3; k++) {
        var uu = Math.max(0, e - k * 0.05), a = 1 - uu * uu * 0.3, iu = 1 - uu;
        var x = iu * iu * p.x0 + 2 * iu * uu * p.cx + uu * uu * p.x1, y = iu * iu * p.y0 + 2 * iu * uu * p.cy + uu * uu * p.y1, s = p.sz * (1 - k * 0.22) * (0.7 + 0.3 * Math.sin(u * 14 + i));
        g.globalAlpha = a * (1 - k * 0.32); var spr = p.type === 'goutte' ? goutteSprite(p.c) : sprite(p.type === 'poussiere' ? COULEUR_OR : p.c); g.drawImage(spr, x - s / 2, y - s / 2, s, s);
      }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  };

  /* ---------- dessin du bocal ---------- */
  Bocal.prototype._dessiner = function (dt, reduit) {
    var c = this.g, G = this.geo, dpr = this.dpr, t = this.t, F = this.fill, ys = this._niveauY();
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, this.W, this.H);
    var moyenne = [255, 210, 122]; if (this.couches.length) { var sx = 0, sy = 0, sz = 0, tot = 0; this.couches.forEach(function (l) { sx += l.c[0] * l.q; sy += l.c[1] * l.q; sz += l.c[2] * l.q; tot += l.q; }); if (tot) moyenne = [sx / tot, sy / tot, sz / tot]; }
    // halo de couleur derrière le verre, plus fort quand le bocal est plein
    c.globalCompositeOperation = 'lighter'; var halo = c.createRadialGradient(this.W / 2, G.ys + (G.yb - G.ys) * 0.4, 4, this.W / 2, G.ys + (G.yb - G.ys) * 0.4, this.W * 0.75); halo.addColorStop(0, css(moyenne, 0.10 + 0.22 * F + 0.1 * this.agitation)); halo.addColorStop(1, css(moyenne, 0)); c.fillStyle = halo; c.fillRect(0, 0, this.W, this.H); c.globalCompositeOperation = 'source-over';
    // ombre au sol
    c.fillStyle = 'rgba(0,0,0,.32)'; c.beginPath(); c.ellipse(this.W / 2, this.H - 4, this.W * 0.4, 4, 0, 0, TAU); c.fill();
    // fond du verre
    var verre = c.createLinearGradient(G.bl, 0, G.br, 0); verre.addColorStop(0, 'rgba(255,255,255,.16)'); verre.addColorStop(0.5, 'rgba(255,255,255,.05)'); verre.addColorStop(1, 'rgba(255,255,255,.12)');
    c.fillStyle = verre; c.fill(this.cheminExt);
    // contenu
    c.save(); c.clip(this.cheminInt);
    if (F > 0.002 && this.couches.length) this._dessinerLiquide(c, ys, t);
    this._dessinerPetits(c, dt, ys, t, reduit);
    c.restore();
    // verre : contour, reflets, bord doré
    var contour = c.createLinearGradient(0, G.yt, 0, G.yb); contour.addColorStop(0, 'rgba(255,255,255,.75)'); contour.addColorStop(0.5, 'rgba(255,255,255,.35)'); contour.addColorStop(1, 'rgba(255,255,255,.55)');
    c.strokeStyle = contour; c.lineWidth = 2; c.stroke(this.cheminExt);
    c.lineCap = 'round'; var l1 = c.createLinearGradient(0, G.ys, 0, G.yb); l1.addColorStop(0, 'rgba(255,255,255,0)'); l1.addColorStop(0.2, 'rgba(255,255,255,.55)'); l1.addColorStop(1, 'rgba(255,255,255,.05)');
    c.strokeStyle = l1; c.lineWidth = Math.max(3, this.W * 0.035); c.beginPath(); c.moveTo(G.bl + this.W * 0.07, G.ys + 8); c.lineTo(G.bl + this.W * 0.07, G.yb - this.W * 0.28); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 2; c.beginPath(); c.moveTo(G.br - this.W * 0.07, G.ys + 14); c.lineTo(G.br - this.W * 0.07, G.yb - this.W * 0.34); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(G.nl + 3, G.yt + G.rimH + 2); c.lineTo(G.nl + 3, G.yn - 2); c.stroke(); // reflet du goulot
    this._dessinerBord(c);
  };
  Bocal.prototype._dessinerBord = function (c) {
    var G = this.geo, x = G.nl - 5, w = G.nr - G.nl + 10, y = G.yt - 2, h = G.rimH;
    var or = c.createLinearGradient(0, y, 0, y + h); or.addColorStop(0, '#FFE9A8'); or.addColorStop(0.35, '#E8B544'); or.addColorStop(0.7, '#B5801F'); or.addColorStop(1, '#7A5214');
    c.fillStyle = or; c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, h / 2.4); else c.rect(x, y, w, h); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x + 4, y + 1.5, w - 8, 1.4); c.fillStyle = 'rgba(60,30,0,.35)'; c.fillRect(x + 2, y + h - 1.6, w - 4, 1.4);
  };
  Bocal.prototype._dessinerLiquide = function (c, ys, t) {
    var G = this.geo, total = 0, i; for (i = 0; i < this.couches.length; i++) total += this.couches[i].q; if (total <= 0) return;
    var hauteur = G.yb - ys, amp = 1.3 + this.agitation * 3.4, pas = 7, y0 = G.yb, tops = [];
    var cum = 0; for (i = 0; i < this.couches.length; i++) { cum += this.couches[i].q / total; tops.push(G.yb - cum * hauteur); }
    for (i = this.couches.length - 1; i >= 0; i--) { // du haut vers le bas : chaque couche recouvre ce qui est dessous
      var l = this.couches[i], base = tops[i], a = (i === this.couches.length - 1 ? 1 : 1.7) * amp, ph = l.ph + t * (1.3 + i * 0.07);
      c.beginPath(); c.moveTo(G.bl - 2, y0 + 2); c.lineTo(G.bl - 2, base + Math.sin(ph) * a);
      for (var x = G.bl; x <= G.br + pas; x += pas) c.lineTo(x, base + Math.sin(x * 0.085 + ph) * a + Math.sin(x * 0.17 - ph * 1.4) * a * 0.4);
      c.lineTo(G.br + 2, y0 + 2); c.closePath();
      var haut = mix(l.c, [255, 255, 255], 0.22), bas = mix(l.c, [10, 20, 40], 0.28), gr = c.createLinearGradient(0, base - 9, 0, Math.min(G.yb, base + Math.max(14, hauteur * 0.35)));
      if (i === this.couches.length - 1) { gr.addColorStop(0, css(haut, 0.97)); gr.addColorStop(1, css(bas, 0.97)); } else { gr.addColorStop(0, css(haut, 0)); gr.addColorStop(0.12, css(haut, 0.92)); gr.addColorStop(1, css(bas, 0.97)); }
      c.fillStyle = gr; c.fill();
    }
    // reflet et ménisque de la surface
    var top = this.couches[this.couches.length - 1], bt = tops[tops.length - 1], ph2 = top.ph + t * (1.3 + (this.couches.length - 1) * 0.07);
    c.beginPath(); for (var x2 = G.bl; x2 <= G.br + pas; x2 += pas) { var yy = bt + Math.sin(x2 * 0.085 + ph2) * amp + Math.sin(x2 * 0.17 - ph2 * 1.4) * amp * 0.4; if (x2 === G.bl) c.moveTo(x2, yy); else c.lineTo(x2, yy); }
    c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 1.6; c.stroke();
    var depth = c.createLinearGradient(0, bt, 0, G.yb); depth.addColorStop(0, 'rgba(255,255,255,.10)'); depth.addColorStop(0.25, 'rgba(255,255,255,0)'); depth.addColorStop(1, 'rgba(0,10,30,.30)'); c.fillStyle = depth; c.fillRect(G.bl, bt - 2, G.br - G.bl, G.yb - bt + 4);
  };
  /** Paillettes, poussière d'étoile, bulles, rides et gouttelettes (dessinées dans le verre). */
  Bocal.prototype._dessinerPetits = function (c, dt, ys, t, reduit) {
    var G = this.geo, i, p, fond = G.yb - 5;
    // gouttelettes de l'éclaboussure (au-dessus de la surface)
    for (i = this.gouttes.length - 1; i >= 0; i--) { p = this.gouttes[i]; p.vie += dt; p.vy += 520 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > ys || p.vie > 0.8) { this.gouttes.splice(i, 1); continue; } c.fillStyle = css(mix(p.c, [255, 255, 255], 0.4), 0.85); c.beginPath(); c.arc(p.x, p.y, 1.6, 0, TAU); c.fill(); }
    // rides à la surface
    for (i = this.rides.length - 1; i >= 0; i--) { p = this.rides[i]; p.t += dt; if (p.t > 0.9) { this.rides.splice(i, 1); continue; } var k = p.t / 0.9; c.strokeStyle = 'rgba(255,255,255,' + (0.6 * (1 - k)).toFixed(3) + ')'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(p.x, ys + 1, 4 + k * 20, 1.5 + k * 3, 0, 0, TAU); c.stroke(); }
    // bulles qui montent
    if (this.fill > 0.12 && this.bulles.length < (this.mobile ? 5 : 9) && Math.random() < dt * (0.8 + this.agitation * 4)) this.bulles.push({ x: G.bl + 8 + Math.random() * (G.br - G.bl - 16), y: fond - 4, v: 14 + Math.random() * 20, r: 1.2 + Math.random() * 2.2, ph: Math.random() * TAU });
    for (i = this.bulles.length - 1; i >= 0; i--) { p = this.bulles[i]; p.y -= p.v * dt; p.x += Math.sin(t * 3 + p.ph) * 6 * dt; if (p.y < ys + 2) { this.bulles.splice(i, 1); if (this.rides.length < 8) this.rides.push({ x: p.x, t: 0.4 }); continue; } c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(p.x - p.r * 0.5, p.y - p.r * 0.5, 1.2, 1.2); }
    c.globalCompositeOperation = 'lighter';
    // poussière d'étoile : petits points qui coulent lentement et scintillent
    for (i = this.poussieres.length - 1; i >= 0; i--) {
      p = this.poussieres[i]; p.vie += dt; if (p.y < ys) p.y += 90 * dt; else p.y += p.v * dt; p.x += Math.sin(t * 1.5 + p.ph) * 7 * dt;
      if (p.y > fond - Math.random() * 12 || p.vie > 9) { if (p.vie > 9 || p.y > fond) { this.poussieres.splice(i, 1); continue; } }
      var al = 0.35 + 0.65 * Math.abs(Math.sin(t * 4 + p.ph)); c.fillStyle = p.or ? 'rgba(255,226,150,' + al.toFixed(3) + ')' : 'rgba(210,235,255,' + al.toFixed(3) + ')'; c.fillRect(p.x, p.y, 1.6, 1.6);
    }
    // paillettes : tombent, ralentissent dans le liquide, puis flottent et scintillent
    for (i = 0; i < this.paillettes.length; i++) {
      p = this.paillettes[i];
      if (!p.repos) { if (p.y < ys) p.vy += 380 * dt; else { p.vy += (10 - p.vy) * Math.min(1, dt * 3); p.vx *= (1 - Math.min(1, dt * 2)); } p.x += (p.vx + Math.sin(t * 2 + p.ph) * 8) * dt; p.y += p.vy * dt; p.x = bornes(p.x, G.bl + 6, G.br - 6); if (p.y >= fond - p.pose) { p.y = fond - p.pose; p.repos = true; p.vy = 0; } }
      var tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 3.2 + p.ph)), s = p.sz * (0.8 + 0.4 * tw); c.globalAlpha = (p.y < ys ? 1 : p.repos ? 0.5 : 0.8) * tw; if (p.repos) s *= 0.75; c.drawImage(sprite(p.c), p.x - s / 2, p.y - s / 2, s, s);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  };
  Bocal.prototype.detruire = function () { try { root.cancelAnimationFrame(this._raf); root.removeEventListener('resize', this._surResize); if (this.boite.parentNode) this.boite.parentNode.removeChild(this.boite); if (this.cvVol.parentNode) this.cvVol.parentNode.removeChild(this.cvVol); } catch (e) {} };
  M.Bocal = Bocal;
})(typeof window !== 'undefined' ? window : globalThis);
