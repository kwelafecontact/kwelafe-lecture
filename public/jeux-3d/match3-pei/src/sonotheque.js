/* Sonothèque KwFX dans Match-3 Péi : vrais bruitages (ElevenLabs, sans aucune voix) tirés de la sonothèque KwFX
   et du jeu Cascade Péi. Web Audio : lecture instantanée, hauteur variable, boucles pour la musique et les ambiances.
   Aucun son avant le premier toucher. Désactivable avec le réglage « Sons ». Suspendu quand l'onglet est caché. */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};
  // volume de base de chaque son (0 à 1)
  var VOL = {
    pop: 0.55, echange: 0.5, erreur: 0.5, selection: 0.4, tink: 0.35, atterrissage: 0.35, whoosh: 0.5, petard: 0.6, cristal: 0.55,
    'kw-diamant': 0.6, 'kw-grondement': 0.55, 'kw-explosion': 0.6, eclair: 0.6, 'kw-fusion': 0.6, 'kw-fusiongros': 0.7, caillou: 0.5,
    impact: 0.55, piece: 0.5, 'kw-etoile': 0.5, 'kw-dore': 0.55, arpege: 0.5, 'kw-constellation': 0.55, niveau: 0.6,
    'kw-pluieletchis': 0.55, defaite: 0.45, objectif: 0.5, montee: 0.45, pitonpret: 0.4, 'kw-trio': 0.55, brillant: 0.5, chute: 0.4,
    melange: 0.5, 'kw-bonus': 0.55
  };
  var ESSENTIELS = ['pop', 'echange', 'erreur', 'selection', 'tink', 'atterrissage'];
  function Sonotheque(base) {
    this.base = base || 'assets/audio/kwfx/'; this.actif = true; this.ctx = null; this.master = null; this.buffers = {}; this.chargement = {};
    this.boucles = {}; this.derniere = {}; this.joues = 0; this.refuses = 0; this.journal = []; this.suspendu = false; this.muetBoucles = false; this.gain = 1.5; // +50 % sur les bruitages (pas sur la musique ni les ambiances), plafonné à 1
    var self = this;
    if (root.document) root.document.addEventListener('visibilitychange', function () { self.suspendre(!!root.document.hidden); });
  }
  // À appeler dans un geste de l'utilisateur (politique des navigateurs).
  Sonotheque.prototype.debloquer = function () {
    if (this.ctx) { try { if (this.ctx.state === 'suspended' && !this.suspendu) this.ctx.resume(); } catch (e) {} return; }
    var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.gain.value = this.actif ? 0.9 : 0; this.master.connect(this.ctx.destination); } catch (e) { this.ctx = null; return; }
    var self = this; ESSENTIELS.forEach(function (n) { self.charger(n); });
  };
  Sonotheque.prototype.pret = function () { return !!this.ctx; };
  Sonotheque.prototype.charger = function (nom) {
    var self = this; if (!this.ctx || typeof root.fetch !== 'function') return Promise.resolve(null);
    if (this.buffers[nom]) return Promise.resolve(this.buffers[nom]);
    if (this.chargement[nom]) return this.chargement[nom];
    var p = root.fetch(this.base + nom + '.mp3').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })
      .then(function (ab) { return new Promise(function (ok, ko) { self.ctx.decodeAudioData(ab, ok, ko); }); })
      .then(function (b) { self.buffers[nom] = b; return b; })
      .catch(function () { delete self.chargement[nom]; return null; });
    this.chargement[nom] = p; return p;
  };
  // Précharge le reste au calme (après le début du niveau).
  Sonotheque.prototype.prechargerTout = function () {
    if (this._prech) return; this._prech = true; var self = this; // une seule fois, très étalé : jamais de décodage en rafale pendant une animation
    Object.keys(VOL).forEach(function (n, i) { root.setTimeout(function () { self.charger(n); }, 2500 + 400 * i); });
  };
  // jouer('pop', { vol: 0.8, demi: 3, retard: 80 }) : demi = demi-tons de décalage de hauteur
  Sonotheque.prototype.jouer = function (nom, o) {
    o = o || {}; if (!this.actif || !this.ctx || this.suspendu) return false;
    var now = root.performance ? root.performance.now() : Date.now();
    if (this.derniere[nom] && now - this.derniere[nom] < 40 && !o.force) { this.refuses++; return false; }
    this.derniere[nom] = now;
    var self = this, buf = this.buffers[nom];
    var lancer = function (b) {
      if (!b || !self.ctx || !self.actif) return;
      var s = self.ctx.createBufferSource(), g = self.ctx.createGain(), v = (o.vol == null ? 1 : o.vol) * (VOL[nom] == null ? 0.5 : VOL[nom]) * self.gain;
      s.buffer = b; s.playbackRate.value = Math.pow(2, (o.demi || 0) / 12); g.gain.value = Math.min(1, v);
      s.connect(g); g.connect(self.master); try { s.start(self.ctx.currentTime + (o.retard || 0) / 1000); } catch (e) { return; }
      self.joues++; if (self.journal.length > 120) self.journal.shift(); self.journal.push(nom);
    };
    if (buf) lancer(buf); else this.charger(nom).then(lancer);
    return true;
  };
  // boucle('musique', 'musique-calme', 0.2) : démarre en fondu (remplace l'ancienne boucle de la même clé)
  Sonotheque.prototype.boucle = function (cle, nom, vol, fondu) {
    var self = this; if (!this.ctx) return;
    if (this.boucles[cle] && this.boucles[cle].nom === nom) return;
    this.arreterBoucle(cle, 0.8);
    var rec = { nom: nom, s: null, g: null, vol: vol == null ? 0.2 : vol, annule: false }; this.boucles[cle] = rec;
    this.charger(nom).then(function (b) {
      if (!b || rec.annule || !self.ctx) return;
      var s = self.ctx.createBufferSource(), g = self.ctx.createGain(), t = self.ctx.currentTime, f = fondu == null ? 1.5 : fondu;
      s.buffer = b; s.loop = true; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, self.muetBoucles ? 0.0002 : rec.vol), t + f);
      s.connect(g); g.connect(self.master); try { s.start(); } catch (e) { return; } rec.s = s; rec.g = g;
    });
  };
  Sonotheque.prototype.arreterBoucle = function (cle, fondu) {
    var rec = this.boucles[cle]; if (!rec) return; rec.annule = true; delete this.boucles[cle];
    if (!rec.s || !this.ctx) return;
    try { var t = this.ctx.currentTime, f = fondu == null ? 0.8 : fondu; rec.g.gain.cancelScheduledValues(t); rec.g.gain.setValueAtTime(Math.max(0.0002, rec.g.gain.value), t); rec.g.gain.exponentialRampToValueAtTime(0.0001, t + f); rec.s.stop(t + f + 0.05); } catch (e) {}
  };
  Sonotheque.prototype.arreterBoucles = function (fondu) { var self = this; Object.keys(this.boucles).forEach(function (k) { self.arreterBoucle(k, fondu); }); };
  // Baisse la musique et les ambiances pendant un moment fort (victoire, fusion), puis les remonte.
  Sonotheque.prototype.creux = function (ms) {
    var self = this; if (!this.ctx) return; this.muetBoucles = true;
    Object.keys(this.boucles).forEach(function (k) { var r = self.boucles[k]; if (r.g) try { var t = self.ctx.currentTime; r.g.gain.cancelScheduledValues(t); r.g.gain.setValueAtTime(Math.max(0.0002, r.g.gain.value), t); r.g.gain.exponentialRampToValueAtTime(Math.max(0.0002, r.vol * 0.3), t + 0.2); } catch (e) {} });
    root.clearTimeout(this._tCreux);
    this._tCreux = root.setTimeout(function () {
      self.muetBoucles = false;
      Object.keys(self.boucles).forEach(function (k) { var r = self.boucles[k]; if (r.g && self.ctx) try { var t = self.ctx.currentTime; r.g.gain.cancelScheduledValues(t); r.g.gain.setValueAtTime(Math.max(0.0002, r.g.gain.value), t); r.g.gain.exponentialRampToValueAtTime(Math.max(0.0002, r.vol), t + 1.2); } catch (e) {} });
    }, ms || 1500);
  };
  Sonotheque.prototype.regler = function (o) {
    if (o.actif != null) { this.actif = !!o.actif; if (this.master && this.ctx) try { this.master.gain.setTargetAtTime(this.actif ? 0.9 : 0, this.ctx.currentTime, 0.05); } catch (e) {} }
  };
  Sonotheque.prototype.suspendre = function (s) {
    this.suspendu = !!s; if (!this.ctx) return;
    try { if (s) this.ctx.suspend(); else this.ctx.resume(); } catch (e) {}
  };
  Sonotheque.prototype.detruire = function () { this.arreterBoucles(0.1); try { if (this.ctx) this.ctx.close(); } catch (e) {} this.ctx = null; this.buffers = {}; this.chargement = {}; };
  Sonotheque.NOMS = Object.keys(VOL);
  M.Sonotheque = Sonotheque;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
