/* Adaptateur KwFX : relie les événements du jeu au moteur réel « KwFX Next 6.0 Lot Nivo » (vendor/kwelafe-fx-next.js).
   - Le moteur est copié tel quel (somme de contrôle dans docs/REGISTRE-KWFX.md) : il n'est jamais modifié ici.
   - Seules les méthodes constatées dans le code du moteur sont appelées (liste REQUIS ci-dessous, vérifiée au démarrage).
   - Si le moteur est absent ou si une méthode manque, l'adaptateur devient un « no-op » et le jeu reste jouable.
   - Profils : Safe = aucune particule ; Low à Ultra = profils LOW, MEDIUM, HIGH, ULTRA du moteur ; Auto = le moteur mesure et s'adapte.
   - Mouvement réduit : aucune particule, aucune secousse, aucun flash (réglage « reducedMotion.particles: 0 » du pack). */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};

  // Méthodes de KwFXNext (instance) et de la façade utilisées par le jeu : chacune a été relevée dans le code source du moteur.
  var REQUIS_INSTANCE = ['effet', 'match', 'evenement', 'fusionPouvoirs', 'collecter', 'jauge', 'regler', 'detruire', 'etat', 'suspendre', 'reprendre', 'vider', 'secousse', 'preset'];
  var REQUIS_SONS = ['debloquer', 'joue'];
  var NOM_POUVOIR = { fusee_h: 'fuseeH', fusee_v: 'fuseeV', volcan: 'bombe', eclair: 'eclair', prisme: 'prisme' };
  var MATERIAU = { letchi: 'fruit', mangue: 'fruit', citron: 'fruit', ananas: 'fruit', passion: 'fruit', papaye: 'fruit', jamblon: 'fruit', vanille: 'vegetal', feuille: 'vegetal', cristal: 'cristal' };
  var MAT_OBSTACLE = { roche: 'pierre', cagette: 'bois', liane: 'vegetal', caisse_lagon: 'verre', cadenas: 'metal' };
  var BUDGET_DETRUIRE = { safe: 0, low: 5, medium: 10, high: 16, ultra: 24 }; // pièces animées individuellement par vague (le reste est couvert par l'effet de groupe)
  var FEEDBACK = ['', '', 'Zoli !', 'Gayar !', 'Magnifique !', 'Éblouissant !']; // créole réunionnais, graphie de l'Académie (zoli = joli, gayar = formidable)

  function Fx(opts) {
    this.opts = opts || {}; this.nx = null; this.disponible = false; this.journal = []; this.manquants = [];
    this.qualite = 'auto'; this.reduit = false; this.cfg = { destruction: 'organique', theme: 'tropical' }; this.chapitre = null;
    this.stage = opts.stage; this.couleurs = opts.couleurs || {};
    this.stats = { appels: 0, ignores: 0, erreurs: 0 };
    var K = opts.moteur || (typeof root.KwFXNext !== 'undefined' ? root.KwFXNext : null);
    if (!K || typeof K.creer !== 'function') { this.manquants.push('KwFXNext'); return; }
    try {
      var qmax = this._plafond();
      this.nx = K.creer({ dans: this.stage, camera: opts.camera || null, qualite: 'auto', qualiteMax: qmax, zIndex: 40, mouvementReduit: !!opts.reduit });
      var self = this;
      REQUIS_INSTANCE.forEach(function (m) { if (typeof self.nx[m] !== 'function') self.manquants.push('nx.' + m); });
      REQUIS_SONS.forEach(function (m) { if (!self.nx.sons || typeof self.nx.sons[m] !== 'function') self.manquants.push('nx.sons.' + m); });
      if (this.manquants.length) { try { this.nx.detruire(); } catch (e) {} this.nx = null; return; }
      // Gain global des effets (+50 % demandé par KWélafé le 2 décembre 2026). Appliqué ici, sur l'instance, sans modifier le moteur KwFX Next.
      this.gain = (opts.gain != null ? opts.gain : GAIN_EFFETS);
      this.fines = (opts.fines != null ? opts.fines : GAIN_FINES); this.apparition = (opts.apparition != null ? opts.apparition : VITESSE_APPARITION); // +50 % de particules fines (étincelles, scintillements, poussière d'étoile)
      this.chaine = 1; // multiplicateur de la chaîne en cours (x1,5 par vague, remis à 1 à chaque coup)
      this.duree = (opts.duree != null ? opts.duree : DUREE_EFFETS); // allongement de la durée des effets (1 = durée d'origine)
      this._amplifier();
      // les bruitages enregistrés de la sonothèque KwFX mènent ; les sons synthétisés du moteur restent en fond, plus discrets
      try { this.nx.sons.regler(0.45); } catch (e2) {}
      this.disponible = true;
    } catch (e) { this.manquants.push('erreur création : ' + (e && e.message)); this.nx = null; }
  }
  // Plafond de qualité selon l'appareil (le moteur ajuste ensuite à la baisse d'après les temps d'image mesurés).
  Fx.prototype._plafond = function () {
    var ua = (root.navigator && root.navigator.userAgent) || '', mobile = /iPhone|iPad|Android|Mobile/i.test(ua) || (root.navigator && root.navigator.maxTouchPoints > 1 && /Mac/i.test(ua));
    this.mobile = mobile;
    return mobile ? 'MEDIUM' : 'ULTRA'; // stabilité : sur téléphone le moteur ne monte plus à HIGH (les montées et descentes de qualité faisaient saccader)
  };
  // Multiplie l'intensité et la taille de tous les effets, la force des secousses, zooms, arrêts sur image et aberrations.
  // Les options sont copiées : aucun objet de l'appelant n'est modifié. Un gain de 1 rend le comportement d'origine.
  // Durée des effets x1,4 (2 décembre 2026, demande de KWélafé) : à chaque effet, l'échelle de temps du moteur descend à 1/1,4 (particules, séquences et corps
  // durent donc 40 % plus longtemps) sans toucher au moteur KwFX Next. Un ralenti plus fort demandé par un effet est conservé.
  var DUREE_EFFETS = 1.4;
  // Particules fines +50 % (demande de KWélafé, 2 décembre 2026) : après chaque émission d'étincelles, de scintillements, d'étoiles ou de
  // poussière, on en émet la moitié en plus. Les plafonds de particules du moteur (par qualité) restent le garde-fou.
  var GAIN_FINES = 1.5, FINES = { etincelle: 1, scintille: 1, etoile: 1, poussiere: 1 }, EXTRA_MAX = 24;
  // Chaîne : l'intensité des effets monte de x1,5 à chaque vague d'une même série (vague 1 : x1, vague 2 : x1,5, vague 3 : x2,25...), plafonnée à x5.
  var CHAINE_PAS = 1.5, CHAINE_MAX = 5;
  // Vitesse d'apparition des effets +50 % (demande de KWélafé, 2 décembre 2026) : la gerbe de chaque émission jaillit 1,5 fois plus vite
  // (vitesse initiale des particules) et le ralenti de durée ne démarre qu'après 1 ms : le début de chaque effet garde donc la pleine vitesse du moteur.
  var VITESSE_APPARITION = 1.5, DELAI_RALENTI = 1;
  var GAIN_EFFETS = 2.25; // 1,5 x 1,5 : second palier +50 % demandé le 2 décembre 2026 (1,5 = palier précédent)
  Fx.prototype._amplifier = function () {
    var nx = this.nx, self = this; if (!nx || nx._gainFx) return; nx._gainFx = true;
    var G = function () { return self.gain == null ? 1 : self.gain; };
    var cp = function (o) { var r = {}; if (o) Object.keys(o).forEach(function (k) { r[k] = o[k]; }); return r; };
    var gros = function (o, cle) { o = cp(o); o[cle] = (o[cle] == null ? 1 : o[cle]) * G(); return o; };
    var CH = function () { return self.chaine || 1; };
    var ech = function (o) { o = cp(o); o.intensite = (o.intensite == null ? 1 : o.intensite) * G() * CH(); o.echelle = Math.min(3.6, (o.echelle == null ? 1 : o.echelle) * G() * Math.sqrt(CH())); return o; };
    var enrober = function (nom, f) { var orig = nx[nom]; if (typeof orig !== 'function') return; nx[nom] = function () { return orig.apply(nx, f.apply(null, arguments)); }; };
    // signature, match et fusionPouvoirs passent tous par effet() dans le moteur : un seul point d'amplification, sans doublon
    enrober('effet', function (n, o) { return [n, ech(o)]; });
    enrober('collecter', function (de, cible, o) { o = cp(o); if (o.nb != null) o.nb = Math.min(12, Math.round(o.nb * G())); return [de, cible, o]; });
    enrober('secousse', function (o) { o = gros(o, 'force'); o.force = Math.min(1, o.force); return [o]; });
    enrober('zoomImpact', function (o) { return [gros(o, 'force')]; });
    // l'arrêt sur image est un gel volontaire : jamais amplifié, plafonné à 45 ms, et supprimé dès que la machine a du mal
    enrober('hitStop', function (ms) { return [self.delestage >= 2 || self.reduit ? 0 : Math.min(45, ms || 0)]; });
    enrober('aberration', function (v, ms) { return [v * G(), ms]; });
    // particules fines : on ajoute la moitié de ce que le moteur vient d'émettre (jamais pour les gros sprites fixes)
    var P = nx.particules, emettre = P && P.emettre;
    if (typeof emettre === 'function') P.emettre = function (e, o, nb) {
      var ap = self.apparition || 1;
      if (ap !== 1 && e && !e.fixe && !self.reduit) { var o2 = {}; if (o) Object.keys(o).forEach(function (k) { o2[k] = o[k]; }); o2.forceVitesse = (o2.forceVitesse || 1) * ap; o = o2; }
      var avant = P.emises || 0, r = emettre.call(P, e, o, nb);
      try {
        var k = (self.fines || 1) - 1;
        var cap = (nx.qualite && nx.qualite.p && nx.qualite.p.particules) || 0, plein = cap > 0 && P.n > cap * 0.5; // garde-fou : plus de bonus quand l'écran est déjà bien rempli
        if (k > 0 && !plein && e && !e.fixe && FINES[e.sprite] && !self.reduit && !(self.delestage >= 2)) {
          var emis = (P.emises || 0) - avant, extra = Math.min(EXTRA_MAX, Math.round(emis * (self.delestage >= 1 ? k / 2 : k)));
          if (extra > 0) emettre.call(P, e, o, extra);
        }
      } catch (er) { self._err(er); }
      return r;
    };
    // allongement : après chaque effet, le moteur passe en léger ralenti (jamais si mouvement réduit, ni quand l'appareil peine)
    var effet = nx.effet;
    if (typeof effet === 'function') nx.effet = function () {
      var r = effet.apply(nx, arguments);
      try {
        var d = self.duree == null ? 1 : self.duree;
        if (d > 1 && !self.reduit && !(self.delestage >= 2)) {
          var f = 1 / d, ms = 900, lancer = function () {
            try {
              var now = (root.performance && root.performance.now) ? root.performance.now() : Date.now();
              if (!self.reduit && !(self.delestage >= 2) && nx._tempsCible >= f && now + ms > (nx._ralentiFin || 0)) nx.ralenti(f, ms);
            } catch (e2) { self._err(e2); }
          };
          if (self.apparition > 1) root.setTimeout(lancer, DELAI_RALENTI); else lancer();
        }
      } catch (e) { self._err(e); }
      return r;
    };
  };
  // Sonothèque KwFX (vrais bruitages) : jamais bloquant, jamais d'erreur visible.
  Fx.prototype.son = function (nom, o) { if (this.sono) try { this.sono.jouer(nom, o); } catch (e) { this._err(e); } };
  Fx.prototype._sonsVague = function (v) {
    var self = this, n = v.index, cap = Math.min(10, (n - 1) * 2);
    // 1. combinaisons : un « pop » par groupe, de plus en plus aigu dans une série
    v.groupes.forEach(function (g, i) {
      var gros = g.kind !== 'trio' && g.kind !== 'match3' && g.cells.length >= 4;
      self.son('pop', { demi: cap + i, vol: gros ? 1 : 0.8, retard: i * 70, force: true });
      if (gros) self.son('brillant', { demi: i, retard: 80 + i * 70 });
      if (g.cells.length >= 5) self.son('kw-trio', { retard: 120 });
    });
    // 2. pouvoirs et fusions
    v.activations.forEach(function (a, i) {
      var d = i * 140;
      if (a.power.indexOf('fusion:') === 0) { self.son('kw-fusiongros', { retard: d, force: true }); self.son('kw-explosion', { retard: d + 120 }); if (self.sono) self.sono.creux(1600); return; }
      if (a.power === 'fusee_h' || a.power === 'fusee_v') { self.son('whoosh', { retard: d, force: true }); self.son('petard', { retard: d + 160 }); }
      else if (a.power === 'volcan') { self.son('kw-grondement', { retard: d, force: true }); self.son('kw-explosion', { retard: d + 260 }); }
      else if (a.power === 'prisme') { self.son('cristal', { retard: d, force: true }); self.son('kw-diamant', { retard: d + 120 }); }
      else if (a.power === 'eclair') self.son('eclair', { retard: d, force: true });
    });
    // 3. obstacles
    v.degats.forEach(function (d, i) { self.son(d.detruit ? 'caillou' : 'impact', { retard: 60 + i * 60, demi: d.detruit ? 0 : -2 }); });
    // 4. collecte vers l'objectif
    var nbCol = Object.keys(v.collecte).length; if (nbCol) { self.son('piece', { retard: 260, demi: Math.min(6, n) }); }
    // 5. séries
    if (n === 3) self.son('montee', { retard: 200 });
    if (n >= 4) self.son('arpege', { retard: 200 });
  };
  Fx.prototype.brancherIA = function (ia) { this.ia = ia; if (ia) ia.regler({ reduit: this.reduit }); };
  Fx.prototype.regler = function (o) {
    if (o.reduit != null) { this.reduit = !!o.reduit; if (this.ia) this.ia.regler({ reduit: this.reduit }); if (this.nx) this.nx.regler({ mouvementReduit: this.reduit }); }
    if (o.qualite != null) {
      this.qualite = o.qualite;
      if (this.nx && o.qualite !== 'safe') this.nx.regler({ qualite: o.qualite === 'auto' ? 'auto' : o.qualite.toUpperCase() });
    }
    if (this.nx) { if (o.son != null) this.nx.regler({ son: !!o.son }); if (o.vibrations != null) this.nx.regler({ vibrations: !!o.vibrations }); }
  };
  Fx.prototype.chapitreActif = function (chap) {
    this.chapitre = chap;
    if (!this.nx || !chap) return;
    try { var c = this.nx.preset(chap.preset, { jouer: false }); if (c && c.destruction) this.cfg.destruction = c.destruction; this.nx.theme = chap.theme; } catch (e) { this._err(e); }
  };
  // Effets visuels autorisés ? (ni Safe ni mouvement réduit)
  Fx.prototype.visuel = function () { return !!this.nx && this.qualite !== 'safe' && !this.reduit; };
  Fx.prototype.debloquerSon = function () { if (this.nx) try { this.nx.sons.debloquer(); } catch (e) { this._err(e); } };
  Fx.prototype._err = function (e) { this.stats.erreurs++; if (this.opts.debug && root.console) root.console.warn('KwFX', e); };
  Fx.prototype._noter = function (evt, api) { this.stats.appels++; if (this.journal.length < 400) this.journal.push({ t: Math.round((root.performance ? root.performance.now() : Date.now())), jeu: evt, kwfx: api }); };
  Fx.prototype._appel = function (evt, api, fn) {
    if (!this.nx) { this.stats.ignores++; return null; }
    try { var r = fn(); this._noter(evt, api); return r; } catch (e) { this._err(e); return null; }
  };
  // Son seul (Safe et mouvement réduit) : note montante discrète, jamais de voix.
  Fx.prototype.note = function (degre, volume) {
    if (!this.nx || !this.nx.sons) return;
    try { this.nx.sons.joue('note', { degre: degre | 0, force: false, volume: volume == null ? 0.5 : volume }); this._noter('note', 'sons.joue(note)'); } catch (e) { this._err(e); }
  };
  Fx.prototype.matiere = function (t) { var p = M.DATA && M.DATA.assets.pieces.find(function(x){return x.id===t;}); return (p && p.material) || MATERIAU[t] || 'fruit'; };
  Fx.prototype.couleur = function (t) { return this.couleurs[t] || '#FFD27A'; };

  // Forme de match pour KwFX : '3', '4h', '4v', '5', 'T', 'L', 'carre'.
  Fx.prototype.formeDe = function (g, cols) {
    switch (g.kind) {
      case 'fusee_h': return '4h'; case 'fusee_v': return '4v'; case 'prisme': return '5'; case 'eclair': return 'carre';
      case 'volcan': { // T si le croisement est au milieu d'une des deux lignes, sinon L
        var c = g.cells, rows = {}, cs = {};
        c.forEach(function (i) { var r = Math.floor(i / cols), k = i % cols; (rows[r] = rows[r] || []).push(k); (cs[k] = cs[k] || []).push(r); });
        var hr = Object.keys(rows).filter(function (r) { return rows[r].length >= 3; })[0], vc = Object.keys(cs).filter(function (k) { return cs[k].length >= 3; })[0];
        if (hr == null || vc == null) return 'T';
        var hx = rows[hr].slice().sort(function (a, b) { return a - b; }), vy = cs[vc].slice().sort(function (a, b) { return a - b; });
        var bout = (+vc === hx[0] || +vc === hx[hx.length - 1]) && (+hr === vy[0] || +hr === vy[vy.length - 1]);
        return bout ? 'L' : 'T';
      }
    }
    return '3';
  };

  // Joue les effets d'une vague. ctx = { px(idx) -> [x, y] en pixels de la scène, cols, cible(type) -> [x, y] ou null }
  // Multiplicateur de chaîne : x1,5 par vague, plafonné ; plus bas quand l'appareil peine, absent en mouvement réduit.
  Fx.prototype._chaine = function (n) {
    var max = this.delestage >= 2 || this.reduit ? 1 : this.delestage >= 1 ? 2.25 : this.mobile ? 3.4 : CHAINE_MAX; // sur téléphone : plafond x3,4 (vague 4)
    this.chaine = Math.max(1, Math.min(max, Math.pow(CHAINE_PAS, Math.max(0, (n || 1) - 1))));
    if (this.chaine > 1 && this.journal.length < 400) this.journal.push({ ty: 'chaine', vague: n, x: Math.round(this.chaine * 100) / 100 });
  };
  Fx.prototype.vague = function (v, ctx) {
    var self = this, n = v.index;
    this._chaine(n);
    this._sonsVague(v); this._aJoue = (this._aJoue || 0) + 1;
    if (!this.visuel()) { this.note(Math.min(7, n * 2 - 1), 0.45); return; }
    var budget = BUDGET_DETRUIRE[this.qualite === 'auto' ? 'high' : this.qualite] || 10;
    var plan = this.ia ? this.ia.planVague(v, ctx, this) : null; // l'IA KwFX décide de l'ampleur et des effets en plus
    // 1. combinaisons
    v.groupes.forEach(function (g) {
      var xy = ctx.centre(g.cells), forme = self.formeDe(g, ctx.cols);
      self._appel('match:' + g.kind, 'match({forme:' + forme + '})', function () {
        return self.nx.match({ forme: forme, x: xy[0], y: xy[1], couleur: self.couleur(g.type), materiau: self.matiere(g.type), cascade: n - 1, nb: g.cells.length, echelle: Math.min(1.3, 0.9 + 0.1 * (n - 1)) });
      });
    });
    // 2. pouvoirs et fusions
    v.activations.forEach(function (a) {
      var xy = ctx.px(a.idx), col = '#FFE08A';
      if (a.power.indexOf('fusion:') === 0) {
        self._appel('fusion', 'fusionPouvoirs(' + NOM_POUVOIR[a.sa] + ',' + NOM_POUVOIR[a.sb] + ')', function () { return self.nx.fusionPouvoirs(NOM_POUVOIR[a.sa], NOM_POUVOIR[a.sb], { x: xy[0], y: xy[1], couleur: col }); });
        self._appel('fusion', 'secousse', function () { self.nx.secousse({ force: 0.45, duree: 500 }); });
        self._appel('fusion', 'effet(superExplosion)', function () { return self.nx.effet('superExplosion', { x: xy[0], y: xy[1], echelle: 0.7 }); });
        return;
      }
      var pts = a.zone.slice(0, 6).map(function (i) { var p = ctx.px(i); return { x: p[0], y: p[1] }; });
      if ((a.power === 'fusee_h' || a.power === 'fusee_v') && plan && plan.fusee) self._appel('fusee', 'effet(' + plan.fusee + ')', function () { return self.nx.effet(plan.fusee, { x: xy[0], y: xy[1], couleur: col, points: pts, cible: pts[pts.length - 1] }); });
      else if (a.power === 'fusee_h') self._appel('fusee', 'effet(pouvoir:projectileH)', function () { return self.nx.effet('pouvoir:projectileH', { x: xy[0], y: xy[1], couleur: col }); });
      else if (a.power === 'fusee_v') self._appel('fusee', 'effet(pouvoir:projectileV)', function () { return self.nx.effet('pouvoir:projectileV', { x: xy[0], y: xy[1], couleur: col }); });
      else if (a.power === 'volcan') { self._appel('volcan', 'effet(pouvoir:bombeMulticouche)', function () { return self.nx.effet('pouvoir:bombeMulticouche', { x: xy[0], y: xy[1], couleur: '#FF7A1A' }); }); }
      else if (a.power === 'prisme') self._appel('prisme', 'effet(pouvoir:boulePrismatique)', function () { return self.nx.effet('pouvoir:boulePrismatique', { x: xy[0], y: xy[1], couleur: col, points: pts }); });
      else if (a.power === 'eclair') {
        pts.unshift({ x: xy[0], y: xy[1] });
        self._appel('eclair', 'effet(pouvoir:chaineElectrique)', function () { return self.nx.effet('pouvoir:chaineElectrique', { x: xy[0], y: xy[1], points: pts, couleur: '#7FE9FF' }); });
      }
    });
    // 3. destruction des pièces (plafonnée par profil) : celles des groupes sont déjà couvertes par l'effet de combinaison
    var dansGroupe = {}; v.groupes.forEach(function (g) { g.cells.forEach(function (i) { dansGroupe[i] = 1; }); });
    var reste = v.cleared.filter(function (c) { return !dansGroupe[c.idx]; }), pas = Math.max(1, Math.ceil(reste.length / Math.max(1, budget)));
    reste.forEach(function (c, k) {
      if (k % pas) return;
      var xy = ctx.px(c.idx);
      var destr = plan ? plan.destruction(c, self.cfg.destruction) : (v.activations.length ? 'multicouche' : (v.groupes.some(function (g) { return g.kind === 'prisme'; }) ? 'prismatique' : self.cfg.destruction));
      self._appel('destruction', 'effet(detruire:' + destr + ')', function () { return self.nx.effet('detruire:' + destr, { x: xy[0], y: xy[1], couleur: self.couleur(c.t), materiau: self.matiere(c.t), echelle: 0.55, rarete: 0 }); });
    });
    // 4. obstacles
    v.degats.forEach(function (d) {
      var xy = ctx.px(d.idx), mat = MAT_OBSTACLE[d.k] || 'pierre';
      self._appel(d.detruit ? 'obstacle_detruit' : 'obstacle_touche', 'effet(detruire:' + (d.detruit ? 'fragmentation' : 'poussiere') + ')', function () { return self.nx.effet(d.detruit ? 'detruire:fragmentation' : 'detruire:poussiere', { x: xy[0], y: xy[1], materiau: mat, echelle: d.detruit ? 0.8 : 0.45 }); });
    });
    // 5. collecte vers l'objectif
    Object.keys(v.collecte).forEach(function (t) {
      var cible = ctx.cible(t); if (!cible || !v.cleared.length) return;
      var src = v.cleared.filter(function (c) { return c.t === t; })[0]; if (!src) return;
      var de = ctx.px(src.idx);
      self._appel('collecte', 'collecter()', function () { return self.nx.collecter(de, cible, { nb: Math.min(6, v.collecte[t]) }); });
    });
    // 5b. décisions de l'IA KwFX : effets en plus (double, triple, chaîne, signature du chapitre, objet rare, super combo) et caméra
    if (plan) {
      plan.extras.forEach(function (e) {
        var o = { x: e.pos[0], y: e.pos[1], echelle: e.echelle, couleur: '#FFE08A', n: n, jours: Math.min(7, n) };
        if (e.signature) { self.son('kw-constellation', { retard: 100 }); }
        else if (/recompense|objetRare/.test(e.nom)) self.son('kw-dore', { retard: 100 });
        else if (/superCombo/.test(e.nom)) self.son('kw-bonus', { retard: 80 });
        if (e.signature) self._appel('ia_signature', 'signature(' + e.signature + ')', function () { return self.nx.signature(e.signature, o); });
        else self._appel('ia_' + e.nom, 'effet(' + e.nom + ')', function () { return self.nx.effet(e.nom, o); });
      });
      if (self.delestage >= 2) { plan.zoom = 0; plan.aberration = 0; plan.hitstop = 0; }
      if (plan.zoom) self._appel('ia_camera', 'zoomImpact', function () { self.nx.zoomImpact({ force: plan.zoom }); });
      if (plan.hitstop) self._appel('ia_camera', 'hitStop', function () { self.nx.hitStop(plan.hitstop); });
      if (plan.aberration) self._appel('ia_camera', 'aberration', function () { self.nx.aberration(plan.aberration, 260); });
    }
    // 6. séries
    if (n >= 3) self._appel('cascade', 'effet(recompense:serie)', function () { var c = ctx.centrePlateau(); return self.nx.effet('recompense:serie', { x: c[0], y: c[1] * 0.35, jours: Math.min(7, n) }); });
  };
  Fx.prototype.texteSerie = function (n) { return n >= 2 ? FEEDBACK[Math.min(n, FEEDBACK.length - 1)] : ''; };

  Fx.prototype.refus = function () {
    var self = this;
    if (this.reduit || this.qualite === 'safe') { this.note(0, 0.35); return; }
    if (this.ia) this.ia.erreur();
    this._appel('invalidSwap', "evenement('erreur')", function () { return self.nx.evenement('erreur', {}); });
  };
  Fx.prototype.melange = function (c) {
    var self = this; if (!this.visuel()) { this.note(3, 0.4); return; }
    this._appel('melange', 'effet(KWFX_ISLAND_MAGIC)', function () { return self.nx.effet('KWFX_ISLAND_MAGIC', { x: c[0], y: c[1] }); });
  };
  Fx.prototype.victoire = function (c, etoiles) {
    var self = this, sig = this.chapitre && this.chapitre.signature, dec = this.ia ? this.ia.fin('win', { precision: 1 }) : { k: 0.8 };
    this.son('niveau', { force: true }); this.son('kw-etoile', { retard: 500, demi: 0 }); if (etoiles >= 2) this.son('kw-etoile', { retard: 800, demi: 4 }); if (etoiles === 3) this.son('kw-etoile', { retard: 1100, demi: 7 });
    root.setTimeout(function () { self.son('kw-pluieletchis'); }, 900); if (this.sono) this.sono.creux(3200);
    if (!this.nx) return;
    if (this.reduit || this.qualite === 'safe') { [0, 2, 4, 7].forEach(function (d, i) { root.setTimeout(function () { self.note(d, 0.5); }, i * 140); }); return; }
    this._appel('victory', 'effet(recompense:finNiveau)', function () { return self.nx.effet('recompense:finNiveau', { x: c[0], y: c[1] }); });
    root.setTimeout(function () {
      self._appel('victory', 'effet(recompense:victoire)', function () { return self.nx.effet('recompense:victoire', { x: c[0], y: c[1] }); });
      if (sig) self._appel('victory', 'signature(' + sig + ')', function () { return self.nx.signature(sig, { x: c[0], y: c[1] * 0.6 }); });
      // l'IA décide de la suite de la fête selon l'intensité et les étoiles
      if (dec.k >= 0.7 || etoiles === 3) self._appel('victory', 'effet(recompense:pluieRecompenses)', function () { return self.nx.effet('recompense:pluieRecompenses', { x: c[0], y: c[1] * 0.4 }); });
      if (etoiles === 3) self._appel('victory', 'effet(recompense:celebration)', function () { return self.nx.effet('recompense:celebration', { x: c[0], y: c[1] }); });
    }, 900);
  };
  Fx.prototype.defaite = function (c) {
    var self = this; if (this.ia) this.ia.fin('lose'); this.son('defaite', { force: true }); if (this.sono) this.sono.creux(2400); if (!this.visuel()) { this.note(0, 0.3); return; }
    this._appel('defaite', 'effet(KWFX_FRANGIPANI_RAIN)', function () { return self.nx.effet('KWFX_FRANGIPANI_RAIN', { x: c[0], y: 40 }); });
  };
  // « Presque » : l'IA décide d'inviter doucement à finir (pulsation douce sur les objectifs restants)
  Fx.prototype.presque = function (els) {
    var self = this, d = this.ia && this.ia.presque(); if (!d || !this.visuel() || !els.length) return;
    this.son('pitonpret', { retard: 0 });
    this.arreterPresque();
    this._appel('presque', 'pulsationAttente()', function () { self._stopPresque = self.nx.pulsationAttente(els, { periode: 2200 }); });
  };
  Fx.prototype.arreterPresque = function () { if (this._stopPresque) { try { this._stopPresque(); } catch (e) {} this._stopPresque = null; } };
  Fx.prototype.jauge = function (el, de, vers) {
    var self = this; if (!this.nx) return;
    if (!this.visuel()) { el.style.width = (vers * 100).toFixed(1) + '%'; return; }
    this._appel('score', 'jauge()', function () { return self.nx.jauge(el, de, vers, { duree: 500 }); });
  };
  // Garde-fou de fluidité : mesure les images lentes et allège les effets d'un cran quand l'appareil peine.
  // Jamais de remontée pendant la session : mieux vaut un jeu stable qu'un jeu qui saccade par à-coups.
  // Cran 1 : gain 1,5 (palier précédent). Cran 2 : gain 1, plus de zoom, d'aberration ni d'arrêt sur image. Cran 3 : qualité LOW.
  Fx.prototype.surveiller = function () {
    var self = this; if (this._surv || !this.nx || typeof root.requestAnimationFrame !== 'function') return; this._surv = true; this.delestage = 0; this.gainMax = this.gain;
    var last = 0, lentes = 0, fenetre = 0, calme = 0;
    var boucle = function (t) {
      if (!self.nx) { self._surv = false; return; }
      if (last && !self._susp && !(root.document && root.document.hidden)) {
        var dt = t - last;
        if (dt < 1000) { // au-delà : onglet caché ou pause, pas une lenteur du jeu
          if (dt > 55) lentes++; fenetre += dt;
          if (fenetre >= 1500) {
            if (lentes >= 3 && self.delestage < 3 && (self._aJoue || 0) > 0) self._delester(lentes);
            lentes = 0; fenetre = 0;
          }
        }
      }
      last = t; root.requestAnimationFrame(boucle);
    };
    root.requestAnimationFrame(boucle);
  };
  Fx.prototype._delester = function (lentes) {
    this.delestage++; var n = this.delestage;
    if (n === 1) { this.gain = Math.min(this.gain, 1.5); this.duree = Math.min(this.duree, 1.2); }
    else if (n === 2) { this.gain = 1; this.duree = 1; }
    else { try { this.nx.regler({ qualite: 'LOW' }); } catch (e) { this._err(e); } this.gain = 1; this.duree = 1; }
    this.journal.push({ ty: 'delestage', cran: n, lentes: lentes, gain: this.gain });
    if (this.journal.length > 300) this.journal.shift();
  };
  Fx.prototype.suspendre = function () { this._susp = true; if (this.sono) this.sono.suspendre(true); if (this.ia) this.ia.suspendre(); if (this.nx) try { this.nx.suspendre(); } catch (e) { this._err(e); } };
  Fx.prototype.reprendre = function () { this._susp = false; if (this.sono) this.sono.suspendre(false); if (this.ia) this.ia.reprendre(); if (this.nx) try { this.nx.reprendre(); } catch (e) { this._err(e); } };
  Fx.prototype.vider = function () { this.arreterPresque(); if (this.nx) try { this.nx.vider(); } catch (e) { this._err(e); } };
  Fx.prototype.etat = function () { return this.nx ? this.nx.etat() : null; };
  Fx.prototype.detruire = function () { this.arreterPresque(); if (this.ia) this.ia.detruire(); if (this.nx) { try { this.nx.detruire(); } catch (e) {} this.nx = null; this.disponible = false; } };

  M.Fx = Fx; M.Fx.REQUIS_INSTANCE = REQUIS_INSTANCE; M.Fx.REQUIS_SONS = REQUIS_SONS;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
