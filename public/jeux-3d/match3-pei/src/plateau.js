/* Plateau : rendu DOM/CSS du Match-3 (transformations composées par le GPU), entrées tactiles et clavier.
   - Chaque pièce a un état visuel (moteur de mouvement) indépendant de sa case logique.
   - Les zones de toucher sont calculées sur la grille, jamais sur les pièces déformées.
   - Les unités d'animation sont des cases : le plateau peut être redimensionné en pleine animation.
   - Les éléments des pièces sont recyclés (aucune création massive pendant les animations). */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};
  var Mo = M.Motion, R = M.Rules;
  var DOC = typeof document !== 'undefined' ? document : null;

  function el(tag, cls, parent) { var e = DOC.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function attente(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function Plateau(hote, opts) {
    this.hote = hote; this.opts = opts || {};
    this.moteur = opts.moteur; this.fx = opts.fx || null; this.onEvt = opts.onEvt || {};
    this.cs = 48; this.marge = 12; this.rows = 8; this.cols = 8; this.dpr = 1;
    this.recs = {}; this.grille = []; this.libres = []; this.obst = {}; this.actif = false; this.geste = null; this.curseur = null; this.clavier = false;
    this.etatGeste = null; this.detruit = false; this.auditeurs = [];
    this.moteur.surAppliquer = this._appliquer.bind(this);
    this._construire();
  }

  Plateau.prototype._ecouter = function (cible, evt, fn, o) { cible.addEventListener(evt, fn, o); this.auditeurs.push([cible, evt, fn, o]); };

  Plateau.prototype._construire = function () {
    var h = this.hote; h.textContent = '';
    this.racine = el('div', 'plateau', h);
    this.racine.setAttribute('tabindex', '0');
    this.racine.setAttribute('role', 'application');
    this.racine.setAttribute('aria-label', 'Plateau de jeu. Flèches pour déplacer le curseur, Entrée ou Espace pour choisir un fruit, puis une flèche pour l’échanger.');
    this.couchTuiles = el('div', 'tuiles', this.racine);
    this.couchBloq = el('div', 'bloqueurs', this.racine);
    this.couchPieces = el('div', 'pieces', this.racine);
    this.couchCouvr = el('div', 'couvrants', this.racine);
    this.couchSur = el('div', 'sur', this.racine);
    this.elSel = el('div', 'anneau sel', this.couchSur); this.elCur = el('div', 'anneau cur', this.couchSur);
    this.elInd1 = el('div', 'anneau ind', this.couchSur); this.elInd2 = el('div', 'anneau ind', this.couchSur);
    this.elMaillet = el('div', 'anneau maillet', this.couchSur);
    [this.elSel, this.elCur, this.elInd1, this.elInd2, this.elMaillet].forEach(function (e) { e.style.display = 'none'; });
    var self = this;
    this._ecouter(this.racine, 'pointerdown', function (e) { self._bas(e); });
    this._ecouter(this.racine, 'pointermove', function (e) { self._bouge(e); });
    this._ecouter(this.racine, 'pointerup', function (e) { self._haut(e, false); });
    this._ecouter(this.racine, 'pointercancel', function (e) { self._haut(e, true); });
    this._ecouter(this.racine, 'lostpointercapture', function (e) { if (self.geste && self.geste.id === e.pointerId) self._haut(e, true); });
    this._ecouter(this.racine, 'keydown', function (e) { self._touche(e); });
    this._ecouter(this.racine, 'focus', function () { self._majCurseur(); });
    this._ecouter(this.racine, 'blur', function () { self.clavier = false; self._majCurseur(); });
    this._ecouter(this.racine, 'contextmenu', function (e) { e.preventDefault(); });
  };

  /* ---------- chargement d'un niveau ---------- */
  Plateau.prototype.charger = function (state, niveau) {
    this.viderTout();
    this.rows = state.board.rows; this.cols = state.board.cols; this.niveau = niveau;
    this.grille = new Array(this.rows * this.cols).fill(null);
    this.couchTuiles.textContent = '';
    for (var i = 0; i < this.rows * this.cols; i++) { var t = el('div', 'tuile', this.couchTuiles); t.className = 'tuile ' + (((i % this.cols) + Math.floor(i / this.cols)) % 2 ? 'b' : 'a'); }
    this.redimensionner(this.cs, this.dpr);
    this.synchroniser(state);
    this.curseur = null; this.selection(null); this.indice(null, null); this.cibleMaillet(null);
  };
  Plateau.prototype.viderTout = function () {
    this.moteur.toutAnnuler();
    var self = this;
    Object.keys(this.recs).forEach(function (k) { self._recycler(self.recs[k]); });
    this.recs = {};
    Object.keys(this.obst).forEach(function (k) { var o = self.obst[k]; if (o.el.parentNode) o.el.parentNode.removeChild(o.el); });
    this.obst = {};
  };

  Plateau.prototype.redimensionner = function (cs, dpr) {
    this.cs = Math.max(20, cs | 0); this.dpr = dpr || this.dpr; this.marge = Math.round(this.cs * 0.3);
    var W = this.cols * this.cs, H = this.rows * this.cs, m = this.marge, st = this.racine.style;
    st.setProperty('--cs', this.cs + 'px'); st.width = W + 'px'; st.height = H + 'px';
    this.couchTuiles.style.gridTemplateColumns = 'repeat(' + this.cols + ',' + this.cs + 'px)';
    this.couchTuiles.style.gridAutoRows = this.cs + 'px';
    this.couchPieces.style.cssText = 'left:' + (-m) + 'px;top:' + (-m) + 'px;width:' + (W + 2 * m) + 'px;height:' + (H + 2 * m) + 'px';
    var self = this;
    Object.keys(this.recs).forEach(function (k) { var r = self.recs[k]; self._tailleSprite(r); self.moteur._marquer(r.v); });
    Object.keys(this.obst).forEach(function (k) { self._placerObstacle(+k); });
    this._majAnneaux();
    this.moteur.tick(this.moteur.now());
  };
  Plateau.prototype._cheminSprite = function (nom) { return 'assets/pieces/' + (this.cs * this.dpr > 190 ? '512' : '256') + '/' + nom + '.png'; };
  Plateau.prototype._tailleSprite = function (r) { r.f.src.indexOf('/pieces/') >= 0 && r._nom && (r.f.src = this._cheminSprite(r._nom)); };

  /* ---------- corps KwFX : ressorts, chutes, traînées (couche .h, séparée de la déformation du pack sur .s) ---------- */
  Plateau.prototype._nx = function () { return (this.fx && this.fx.visuel()) ? this.fx.nx : null; };
  Plateau.prototype._libererCorps = function (r) { var nx = this.fx && this.fx.nx; if (nx && r && r.h) try { nx.reinitialiser(r.h); } catch (e) {} };
  Plateau.prototype._mat = function (r) { return this.fx ? this.fx.matiere(r.t) : 'fruit'; };
  // Promesse résolue à la fin du mouvement KwFX, ou après un délai de sécurité (jamais de blocage).
  Plateau.prototype._attendreCorps = function (declencher, max) {
    return new Promise(function (res) { var fini = false, f = function () { if (!fini) { fini = true; res(); } }; try { declencher(f); } catch (e) { f(); } setTimeout(f, max || 1400); });
  };

  /* ---------- pièces ---------- */
  Plateau.prototype._creerPiece = function () {
    var r = this.libres.pop();
    if (!r) {
      var p = el('div', 'p'), s = el('div', 's', p), hh = el('div', 'h', s), f = el('img', 'f', hh), b = el('img', 'b', hh);
      f.alt = ''; b.alt = ''; f.draggable = false; b.draggable = false; p.setAttribute('aria-hidden', 'true');
      r = { p: p, s: s, h: hh, f: f, b: b, v: null, id: 0, t: null, sp: null, _nom: null };
    }
    r.v = this.moteur.visuel({ data: r });
    r.p.style.display = ''; this.couchPieces.appendChild(r.p);
    return r;
  };
  Plateau.prototype._recycler = function (r) {
    if (!r) return;
    this.moteur.annuler(r.v); this._libererCorps(r); r.p.style.display = 'none'; r.p.style.opacity = ''; r.p.style.transform = ''; r.s.style.transform = '';
    if (r.p.parentNode) r.p.parentNode.removeChild(r.p);
    r.v = null; this.libres.push(r);
  };
  Plateau.prototype._habiller = function (r, t, sp) {
    r.t = t; r.sp = sp;
    var nom = sp === 'volcan' ? 'volcan' : sp === 'eclair' ? 'eclair' : sp === 'prisme' ? null : t;
    r._nom = nom;
    if (nom) { r.f.src = this._cheminSprite(nom); r.f.style.display = ''; } else { r.f.removeAttribute('src'); r.f.style.display = 'none'; }
    if (sp === 'fusee_h' || sp === 'fusee_v') { r.b.src = 'assets/boosters/fusee.svg'; r.b.style.display = ''; r.b.style.transform = 'rotate(' + (sp === 'fusee_h' ? 45 : -45) + 'deg)'; r.b.className = 'b fusee'; }
    else if (sp === 'prisme') { r.b.src = 'assets/boosters/prisme.svg'; r.b.style.display = ''; r.b.style.transform = ''; r.b.className = 'b prisme'; }
    else { r.b.style.display = 'none'; r.b.removeAttribute('src'); }
    r.p.setAttribute('data-s', sp || ''); r.p.setAttribute('data-t', t || '');
    r.p.style.setProperty('--d', (-(Math.random() * 2.4)).toFixed(2) + 's'); // décale les animations des pouvoirs : jamais tous au même rythme
    r.e = Mo.elasticite(t, sp);
  };
  Plateau.prototype._appliquer = function (v) {
    var r = v.data; if (!r || !r.p) return;
    var cs = this.cs, m = this.marge;
    r.p.style.transform = 'translate3d(' + (v.x * cs + m).toFixed(2) + 'px,' + (v.y * cs + m).toFixed(2) + 'px,0) scale(' + v.echelle.toFixed(3) + ')';
    r.p.style.opacity = v.alpha.toFixed(3);
    r.s.style.transform = 'translate3d(' + (v.ox * cs).toFixed(2) + 'px,' + (v.oy * cs).toFixed(2) + 'px,0) rotate(' + v.rot.toFixed(2) + 'deg) scale(' + v.sx.toFixed(3) + ',' + v.sy.toFixed(3) + ')';
  };
  Plateau.prototype._nouvelle = function (piece, idx, depart) {
    var r = this._creerPiece(); r.id = piece.id;
    this._habiller(r, piece.t, piece.s);
    var c = idx % this.cols, row = depart != null ? depart : Math.floor(idx / this.cols);
    this.moteur.poser(r.v, { x: c, y: row, ox: 0, oy: 0, sx: 1, sy: 1, rot: 0, alpha: 1, echelle: 1 });
    this.recs[piece.id] = r;
    return r;
  };
  Plateau.prototype._obstacleEl = function (o) {
    var e = el('div', 'obs ' + o.k, R.estBloqueur({ o: [o], p: [null] }, 0) ? this.couchBloq : this.couchCouvr);
    var img = el('img', '', e); img.alt = ''; img.draggable = false; img.src = 'assets/obstacles/' + o.k + '.svg';
    var hp = el('i', 'hp', e); hp.setAttribute('aria-hidden', 'true');
    e.setAttribute('aria-hidden', 'true');
    return e;
  };
  Plateau.prototype._placerObstacle = function (idx) {
    var o = this.obst[idx]; if (!o) return;
    var c = idx % this.cols, row = Math.floor(idx / this.cols), cs = this.cs;
    o.el.style.width = o.el.style.height = cs + 'px';
    o.el.style.transform = 'translate3d(' + (c * cs) + 'px,' + (row * cs) + 'px,0)';
    o.el.setAttribute('data-hp', o.hp);
  };

  // Aligne entièrement l'affichage sur l'état logique (démarrage, reprise, redimensionnement, sécurité en fin de séquence).
  Plateau.prototype.synchroniser = function (state) {
    var b = state.board, vus = {}, self = this, i;
    this.moteur.toutAnnuler();
    for (i = 0; i < b.p.length; i++) {
      var p = b.p[i];
      if (!p) { this.grille[i] = null; continue; }
      vus[p.id] = 1;
      var r = this.recs[p.id] || this._nouvelle(p, i);
      if (r.t !== p.t || r.sp !== p.s) this._habiller(r, p.t, p.s);
      this._libererCorps(r);
      this.moteur.poser(r.v, { x: i % this.cols, y: Math.floor(i / this.cols), ox: 0, oy: 0, sx: 1, sy: 1, rot: 0, alpha: 1, echelle: 1 });
      this.grille[i] = r;
    }
    Object.keys(this.recs).forEach(function (k) { if (!vus[k]) { self._recycler(self.recs[k]); delete self.recs[k]; } });
    // obstacles
    for (i = 0; i < b.o.length; i++) {
      var o = b.o[i], cur = this.obst[i];
      if (!o) { if (cur) { if (cur.el.parentNode) cur.el.parentNode.removeChild(cur.el); delete this.obst[i]; } continue; }
      if (cur && cur.k !== o.k) { if (cur.el.parentNode) cur.el.parentNode.removeChild(cur.el); delete this.obst[i]; cur = null; }
      if (!cur) { cur = this.obst[i] = { k: o.k, hp: o.hp, el: this._obstacleEl(o) }; }
      cur.hp = o.hp; this._placerObstacle(i);
    }
    this.moteur.tick(this.moteur.now());
  };
  Plateau.prototype.rec = function (idx) { return this.grille[idx] || null; };

  /* ---------- géométrie et anneaux ---------- */
  Plateau.prototype.px = function (idx, stage) { // centre de la case en pixels, relativement à la scène des effets
    var rb = this.racine.getBoundingClientRect(), rs = (stage || this.opts.stage).getBoundingClientRect();
    return [rb.left - rs.left + ((idx % this.cols) + 0.5) * this.cs, rb.top - rs.top + (Math.floor(idx / this.cols) + 0.5) * this.cs];
  };
  Plateau.prototype.centre = function (cells) {
    var self = this, sx = 0, sy = 0; cells.forEach(function (i) { var p = self.px(i); sx += p[0]; sy += p[1]; });
    return [sx / cells.length, sy / cells.length];
  };
  Plateau.prototype.centrePlateau = function () {
    var rb = this.racine.getBoundingClientRect(), rs = this.opts.stage.getBoundingClientRect();
    return [rb.left - rs.left + rb.width / 2, rb.top - rs.top + rb.height / 2];
  };
  Plateau.prototype._poserAnneau = function (e, idx) {
    if (idx == null) { e.style.display = 'none'; return; }
    var cs = this.cs, c = idx % this.cols, row = Math.floor(idx / this.cols);
    e.style.display = 'block'; e.style.width = e.style.height = cs + 'px'; e.style.transform = 'translate3d(' + (c * cs) + 'px,' + (row * cs) + 'px,0)';
  };
  Plateau.prototype._majAnneaux = function () {
    this._poserAnneau(this.elSel, this._sel); this._poserAnneau(this.elInd1, this._ind1); this._poserAnneau(this.elInd2, this._ind2);
    this._poserAnneau(this.elMaillet, this._mail); this._majCurseur();
  };
  Plateau.prototype._majCurseur = function () { this._poserAnneau(this.elCur, this.clavier && this.curseur != null ? this.curseur : null); };
  Plateau.prototype.selection = function (idx) {
    this._sel = idx; this._poserAnneau(this.elSel, idx);
    if (this._stopSel) { try { this._stopSel(); } catch (e) {} this._stopSel = null; }
    var nx = this._nx(), r = idx != null ? this.grille[idx] : null;
    if (nx && r) { try { this._stopSel = nx.selection(r.h, { materiau: this._mat(r), couleur: this.fx.couleur(r.t) }); this.fx._noter('selection', 'selection()'); } catch (e) {} }
  };
  Plateau.prototype.indice = function (a, b) {
    this._ind1 = a; this._ind2 = b; this._poserAnneau(this.elInd1, a); this._poserAnneau(this.elInd2, b);
    if (this._apiIndice) { try { this._apiIndice.arreter(); } catch (e) {} this._apiIndice = null; }
    var nx = this._nx(), ra = a != null ? this.grille[a] : null, rb = b != null ? this.grille[b] : null;
    if (nx && ra && rb) { try { this._apiIndice = nx.indice([ra.h, rb.h], { apres: 1, max: 1, couleur: '#FFE08A', materiau: this._mat(ra) }); this.fx._noter('indice', 'indice()'); } catch (e) {} }
  };
  Plateau.prototype.cibleMaillet = function (idx) { this._mail = idx; this._poserAnneau(this.elMaillet, idx); };
  Plateau.prototype.cacherAnneauSelection = function () { this.selection(null); };

  /* ---------- entrées tactiles / souris ---------- */
  Plateau.prototype.caseSous = function (e) {
    var rb = this.racine.getBoundingClientRect(), c = Math.floor((e.clientX - rb.left) / this.cs), r = Math.floor((e.clientY - rb.top) / this.cs);
    return (r >= 0 && r < this.rows && c >= 0 && c < this.cols) ? r * this.cols + c : null;
  };
  Plateau.prototype._bas = function (e) {
    if (this.detruit) return;
    if (this.onEvt.premierContact) this.onEvt.premierContact();
    this.clavier = false; this._majCurseur();
    if (this.geste || (e.pointerType === 'mouse' && e.button !== 0)) return; // un seul doigt à la fois
    if (!this.actif) return;
    var idx = this.caseSous(e); if (idx == null) return;
    var rec = this.grille[idx];
    this.geste = { id: e.pointerId, idx: idx, x0: e.clientX, y0: e.clientY, franchi: false, rec: rec, vrec: rec && rec.v };
    try { this.racine.setPointerCapture(e.pointerId); } catch (x) {}
    if (this.onEvt.appui) this.onEvt.appui(idx);
    if (this._nx()) { try { this.fx.nx.sons.joue('tic', { hauteur: 0.95, volume: 0.45 }); this.fx.nx.haptique.pulse('tic', 0.4); } catch (x) {} }
    if (rec && rec.v && R.echangeable({ p: [rec], o: [null] }, 0)) this.moteur.deformer(rec.v, Mo.poseAppui(rec.e), Mo.DUREES.press, Mo.EASE.sortieQuad);
  };
  Plateau.prototype._bouge = function (e) {
    var g = this.geste; if (!g || e.pointerId !== g.id || g.franchi) return;
    var dx = e.clientX - g.x0, dy = e.clientY - g.y0, seuil = Math.max(10, this.cs * 0.19);
    if (g.rec && g.rec.v && g.vrec === g.rec.v) { // le doigt suit la pièce (translation limitée à 0,27 case), sans toucher à la zone de toucher
      this.moteur.annuler(g.rec.v, 'def'); this.moteur.poser(g.rec.v, Mo.poseGlisse(dx, dy, this.cs, g.rec.e));
    }
    if (Math.hypot(dx, dy) >= seuil) {
      g.franchi = true;
      var d = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? [0, 1] : [0, -1]) : (dy > 0 ? [1, 0] : [-1, 0]);
      var c = g.idx % this.cols + d[1], r = Math.floor(g.idx / this.cols) + d[0];
      var vers = (r >= 0 && r < this.rows && c >= 0 && c < this.cols) ? r * this.cols + c : null;
      this._relacher(g.rec);
      if (this.onEvt.geste) this.onEvt.geste(g.idx, vers);
    }
  };
  Plateau.prototype._haut = function (e, annule) {
    var g = this.geste; if (!g || e.pointerId !== g.id) return;
    this.geste = null;
    try { this.racine.releasePointerCapture(e.pointerId); } catch (x) {}
    if (!g.franchi) this._relacher(g.rec);
    if (annule) { if (this.onEvt.annule) this.onEvt.annule(); return; }
    if (!g.franchi && this.onEvt.tap) this.onEvt.tap(g.idx);
  };
  // Relâchement : rebond amorti (285 ms) depuis la pose courante.
  Plateau.prototype._relacher = function (rec) {
    if (!rec || !rec.v) return;
    var v = rec.v;
    this.moteur.imagesCles(v, Mo.imagesRelache({ sx: v.sx, sy: v.sy, rot: v.rot, ox: v.ox, oy: v.oy }, rec.e), Mo.DUREES.release);
  };
  // Annule tout geste en cours (changement d'orientation, arrière-plan, navigation).
  Plateau.prototype.annulerGeste = function () {
    var g = this.geste; this.geste = null;
    if (g) { try { this.racine.releasePointerCapture(g.id); } catch (x) {} this._relacher(g.rec); }
  };

  /* ---------- clavier ---------- */
  Plateau.prototype._touche = function (e) {
    var dirs = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }, d = dirs[e.key];
    if (e.key === 'Escape') { e.stopPropagation(); if (this.onEvt.echap) this.onEvt.echap(); return; }
    if (!d && e.key !== 'Enter' && e.key !== ' ') return;
    if (this.onEvt.premierContact) this.onEvt.premierContact();
    e.preventDefault(); this.clavier = true;
    if (this.curseur == null) this.curseur = 0;
    var r = Math.floor(this.curseur / this.cols), c = this.curseur % this.cols;
    if (d) {
      var nr = Math.max(0, Math.min(this.rows - 1, r + d[0])), nc = Math.max(0, Math.min(this.cols - 1, c + d[1]));
      if (this._sel != null) { // une pièce est choisie : la flèche l'échange avec sa voisine
        var vers = (r + d[0] >= 0 && r + d[0] < this.rows && c + d[1] >= 0 && c + d[1] < this.cols) ? (r + d[0]) * this.cols + (c + d[1]) : null;
        if (this.actif && this.onEvt.geste) this.onEvt.geste(this._sel, vers);
        this._majCurseur(); return;
      }
      this.curseur = nr * this.cols + nc;
      if (this.onEvt.curseur) this.onEvt.curseur(this.curseur);
    } else if (this.actif && this.onEvt.tap) { this.onEvt.tap(this.curseur); }
    this._majCurseur();
  };

  /* ---------- animations ---------- */
  Plateau.prototype._cellXY = function (idx) { return { x: idx % this.cols, y: Math.floor(idx / this.cols) }; };

  Plateau.prototype.animerEchange = function (step) {
    // après l'échange logique, la pièce idA est en step.b et idB en step.a
    var ra = this.recs[step.idA], rb = this.recs[step.idB], d = Mo.DUREES.swap, ps = [], self = this, nx = this._nx();
    if (this.fx) this.fx.son('echange', { force: true });
    this.grille[step.a] = rb || null; this.grille[step.b] = ra || null;
    if (nx && ra && rb) { // échange en arc avec traînée lumineuse (comportement du Studio) : le corps KwFX voyage, la case ne change qu'à l'arrivée
      this.moteur.annuler(ra.v, 'def'); this.moteur.annuler(rb.v, 'def');
      return this._attendreCorps(function (fin) { nx.permuter(ra.h, rb.h, { materiau: self._mat(ra), traine: true, couleur: self.fx.couleur(ra.t), fin: fin }); self.fx._noter('echange', 'permuter()'); }, 900).then(function () {
        nx.reinitialiser(ra.h); nx.reinitialiser(rb.h);
        if (ra.v) self.moteur.poser(ra.v, self._cellXY(step.b)); if (rb.v) self.moteur.poser(rb.v, self._cellXY(step.a)); self.moteur.tick(self.moteur.now()); /* M3-V1 : une pièce libérée pendant le voyage du corps KwFX ne doit pas interrompre la série */
      });
    }
    if (ra) { this.moteur.annuler(ra.v, 'def'); ps.push(this.moteur.deplacer(ra.v, this._cellXY(step.b), d, Mo.EASE.entreeSortie)); ps.push(this.moteur.imagesCles(ra.v, [{ t: 0, sx: ra.v.sx, sy: ra.v.sy, rot: 0, ox: ra.v.ox, oy: ra.v.oy }, { t: 0.5, sx: 1.06, sy: 0.96, rot: 0, ox: 0, oy: 0 }, { t: 1, sx: 1, sy: 1, rot: 0, ox: 0, oy: 0 }], d)); }
    if (rb) { this.moteur.annuler(rb.v, 'def'); ps.push(this.moteur.deplacer(rb.v, this._cellXY(step.a), d, Mo.EASE.entreeSortie)); }
    if (this.onEvt.son) this.onEvt.son('swap');
    return Promise.all(ps);
  };
  // Échange refusé : les deux pièces avancent à mi-chemin puis reviennent (190 ms), sans consommer de coup.
  Plateau.prototype.animerRefus = function (a, b) {
    var ra = this.grille[a], rb = this.grille[b], ps = [], self = this;
    if (!ra || !rb) return Promise.resolve();
    if (this.fx) { this.fx.son('erreur', { force: true }); }
    var nx = this._nx();
    if (nx) { // refus : avance à mi-chemin, retour élastique, son « non », petite secousse (Studio)
      return this._attendreCorps(function (fin) { nx.permuterInvalide(ra.h, rb.h, { materiau: self._mat(ra), fin: fin }); self.fx._noter('refus', 'permuterInvalide()'); }, 560).then(function () { nx.reinitialiser(ra.h); nx.reinitialiser(rb.h); });
    }
    var ca = this._cellXY(a), cb = this._cellXY(b), m = 0.38;
    var mid = function (p, q) { return { x: p.x + (q.x - p.x) * m, y: p.y + (q.y - p.y) * m }; };
    var allerRetour = function (rec, depart, vers) {
      return self.moteur.deplacer(rec.v, mid(depart, vers), 100, Mo.EASE.sortieQuad).then(function (r) {
        if (r.annule) return r;
        return self.moteur.deplacer(rec.v, depart, Mo.DUREES.invalid, Mo.EASE.sortieRetour);
      });
    };
    ps.push(allerRetour(ra, ca, cb), allerRetour(rb, cb, ca));
    return Promise.all(ps);
  };

  Plateau.prototype._recSupprimer = function (id) { var r = this.recs[id]; if (r) { this._recycler(r); delete this.recs[id]; } };
  Plateau.prototype._viderCase = function (idx, id) { if (this.grille[idx] && this.grille[idx].id === id) this.grille[idx] = null; };

  // Une vague : anticipation (60 ms), effets KwFX, puis disparition (210 ms) ; pouvoirs créés ; obstacles abîmés.
  var DELAI_EFFETS = 1; // millisecondes entre le début de la vague et le premier effet
  Plateau.prototype.animerVague = async function (v) {
    var self = this, mo = this.moteur, fort = v.activations.length > 0;
    // 1. anticipation : la pièce gonfle et s'éclaire avant d'éclater
    var cibles = v.cleared.slice();
    v.groupes.forEach(function (g) { g.cells.forEach(function (i) { if (!cibles.some(function (c) { return c.idx === i; })) { var r = self.grille[i]; if (r) cibles.push({ idx: i, id: r.id, ancre: true }); } }); });
    cibles.forEach(function (c) { var r = self.recs[c.id]; if (r) { r.p.classList.add('eclat'); mo.deformer(r.v, { sx: 1.1, sy: 1.1, rot: 0, ox: 0, oy: 0 }, Mo.DUREES.anticipation, Mo.EASE.sortieQuad); } });
    await attente(mo.reduit ? 40 : DELAI_EFFETS); // les effets débutent 0,001 s après l'éclat (demande de KWélafé, 2 déc. 2026) ; l'anticipation visuelle continue en parallèle
    if (this.detruit) return;
    // 2. effets et sons au moment de l'éclat
    if (this.onEvt.vague) this.onEvt.vague(v);
    // 3. temps d'avance des pouvoirs (la fusée, l'éclair, la fusion doivent se voir avant que les pièces disparaissent)
    if (fort && !mo.reduit) {
      var lead = 220; v.activations.forEach(function (a) { lead = Math.max(lead, a.power.indexOf('fusion') === 0 ? 560 : a.power === 'prisme' ? 380 : a.power === 'eclair' ? 300 : 220); });
      await attente(lead);
      if (this.detruit) return;
    }
    // 4. disparition
    var ps = [], ancres = {};
    v.crees.forEach(function (c) { ancres[c.id] = c; });
    v.cleared.forEach(function (c, k) {
      var r = self.recs[c.id]; if (!r) return;
      var d = mo.reduit ? 0 : Math.min(80, k * 6);
      ps.push(mo.fondu(r.v, { alpha: 0, echelle: c.s ? 1.5 : 0.2 }, Mo.DUREES.match, Mo.EASE.entreeQuad, d).then(function () { r.p.classList.remove('eclat'); self._viderCase(c.idx, c.id); self._recSupprimer(c.id); }));
    });
    // pièces d'une combinaison qui deviennent des pouvoirs (ou protégées) : retour à la normale
    v.groupes.forEach(function (g) { g.cells.forEach(function (i) { var r = self.grille[i]; if (r && !v.cleared.some(function (c) { return c.id === r.id; })) { r.p.classList.remove('eclat'); mo.deformer(r.v, { sx: 1, sy: 1 }, 120, Mo.EASE.sortieQuad); } }); });
    // 5. pouvoirs créés : transformation avec rebond
    v.crees.forEach(function (c) {
      var r = self.recs[c.id]; if (!r) return;
      r.p.classList.remove('eclat');
      self._habiller(r, c.t != null ? c.t : r.t, c.special);
      mo.imagesCles(r.v, [{ t: 0, sx: 0.4, sy: 0.4, rot: 0, ox: 0, oy: 0 }, { t: 0.6, sx: 1.28, sy: 1.28, rot: 0, ox: 0, oy: 0 }, { t: 1, sx: 1, sy: 1, rot: 0, ox: 0, oy: 0 }], 480);
    });
    // 6. obstacles
    v.degats.forEach(function (d) { ps.push(self._animerDegat(d)); });
    v.proteges.forEach(function (i) { var r = self.grille[i]; if (r) mo.imagesCles(r.v, [{ t: 0, sx: 1, sy: 1, rot: 0, ox: 0, oy: 0 }, { t: 0.4, sx: 0.93, sy: 1.06, rot: 0, ox: 0, oy: 0 }, { t: 1, sx: 1, sy: 1, rot: 0, ox: 0, oy: 0 }], 260); });
    await Promise.all(ps);
  };
  Plateau.prototype._animerDegat = function (d) {
    var o = this.obst[d.idx]; if (!o) return Promise.resolve();
    var self = this; o.hp = d.hp; o.el.setAttribute('data-hp', d.hp);
    if (!d.detruit) { o.el.classList.remove('touche'); void o.el.offsetWidth; o.el.classList.add('touche'); return attente(this.moteur.reduit ? 30 : 280); }
    o.el.classList.add('detruit');
    return attente(this.moteur.reduit ? 40 : 300).then(function () { if (o.el.parentNode) o.el.parentNode.removeChild(o.el); if (self.obst[d.idx] === o) delete self.obst[d.idx]; });
  };

  // Gravité et recharge : chute de 130 à 380 ms selon la distance, écrasement et rebond à l'atterrissage.
  Plateau.prototype.animerGravite = function (step) {
    var self = this, mo = this.moteur, ps = [], nx = this._nx();
    if (this.fx && step && step.moves && step.moves.length) root.setTimeout(function () { if (self.fx) self.fx.son('atterrissage', { demi: -1 }); }, 320);
    var atterrir = function (rec, dist) {
      var k = rec.e * Math.min(1, 0.5 + dist * 0.12);
      return mo.imagesCles(rec.v, [{ t: 0, sx: 1, sy: 1, rot: 0, ox: 0, oy: 0 }, { t: 0.28, sx: 1 + 0.1 * k, sy: 1 - 0.12 * k, rot: 0, ox: 0, oy: 0 }, { t: 0.62, sx: 1 - 0.04 * k, sy: 1 + 0.05 * k, rot: 0, ox: 0, oy: 0 }, { t: 1, sx: 1, sy: 1, rot: 0, ox: 0, oy: 0 }], Mo.DUREES.land);
    };
    // chute KwFX : la case est déjà à destination, le corps tombe depuis la hauteur de départ (accélération, rebond et impact selon la matière)
    var chuter = function (rec, dist, delai, portail) {
      return self._attendreCorps(function (fin) {
        setTimeout(function () { if (self.detruit || !rec.h) return fin(); nx.chute(rec.h, { hauteur: Math.max(0.6, dist) * self.cs, materiau: self._mat(rec), fin: fin }); self.fx._noter('chute', 'chute()'); }, delai || 0);
      }, 1500).then(function () { nx.reinitialiser(rec.h); });
    };
    step.moves.forEach(function (m) { var r = self.recs[m.id]; if (r && self.grille[m.from] === r) self.grille[m.from] = null; });
    step.moves.forEach(function (m) { var r = self.recs[m.id]; if (r) self.grille[m.to] = r; });
    step.moves.forEach(function (m) {
      var r = self.recs[m.id]; if (!r) return;
      var dist = Math.floor(m.to / self.cols) - Math.floor(m.from / self.cols);
      if (nx) { mo.poser(r.v, self._cellXY(m.to)); ps.push(chuter(r, dist, 0)); }
      else ps.push(mo.deplacer(r.v, self._cellXY(m.to), Mo.dureeChute(dist), Mo.EASE.chute).then(function (res) { return res.annule ? res : atterrir(r, dist); }));
    });
    step.spawns.forEach(function (s) {
      var r = self._nouvelle({ id: s.id, t: s.t, s: null }, s.idx, s.depart);
      self.grille[s.idx] = r;
      var row = Math.floor(s.idx / self.cols), dist = row - s.depart, dur = Mo.dureeChute(dist), delai = mo.reduit ? 0 : 40;
      if (s.portail) { mo.poser(r.v, { alpha: 0 }); mo.fondu(r.v, { alpha: 1 }, Math.round(dur * 0.55), Mo.EASE.sortieQuad, delai); }
      if (nx) { mo.poser(r.v, self._cellXY(s.idx)); ps.push(chuter(r, dist, delai)); }
      else ps.push(mo.deplacer(r.v, self._cellXY(s.idx), dur, Mo.EASE.chute, delai).then(function (res) { return res.annule ? res : atterrir(r, dist); }));
    });
    return Promise.all(ps);
  };

  // Mélange : les pièces glissent vers leur nouvelle place ; recoloration éventuelle.
  Plateau.prototype.animerMelange = function (step) {
    var self = this, mo = this.moteur, ps = [], nouvelleGrille = this.grille.slice();
    step.moves.forEach(function (m) { var r = self.recs[m.id]; if (r) { nouvelleGrille[m.to] = r; } });
    step.moves.forEach(function (m) { var r = self.recs[m.id]; if (r) ps.push(mo.deplacer(r.v, self._cellXY(m.to), 420, Mo.EASE.entreeSortie)); });
    this.grille = nouvelleGrille;
    (step.recolors || []).forEach(function (c) {
      var r = self.recs[c.id]; if (!r) return;
      ps.push(mo.fondu(r.v, { alpha: 0 }, 140, Mo.EASE.sortieQuad).then(function () { self._habiller(r, c.t, null); return mo.fondu(r.v, { alpha: 1 }, 180, Mo.EASE.sortieQuad); }));
    });
    return Promise.all(ps);
  };
  // Légère pulsation d'invitation (indice), coupée par le mouvement réduit.
  Plateau.prototype.pulser = function (idx) {
    var r = this.grille[idx]; if (!r || !r.v || this.moteur.reduit) return;
    this.moteur.imagesCles(r.v, [{ t: 0, sx: 1, sy: 1, rot: 0, ox: 0, oy: 0 }, { t: 0.5, sx: 1.07, sy: 1.07, rot: 0, ox: 0, oy: 0 }, { t: 1, sx: 1, sy: 1, rot: 0, ox: 0, oy: 0 }], 420);
  };

  Plateau.prototype.activer = function (a) { this.actif = !!a; this.racine.classList.toggle('inactif', !a); };
  Plateau.prototype.detruire = function () {
    this.detruit = true; this.moteur.toutAnnuler();
    this.auditeurs.forEach(function (x) { x[0].removeEventListener(x[1], x[2], x[3]); });
    this.auditeurs = []; this.moteur.surAppliquer = null;
    this.hote.textContent = '';
  };

  M.Plateau = Plateau;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
