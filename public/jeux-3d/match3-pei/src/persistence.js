/* Sauvegarde locale versionnée et contrôlée. Aucune donnée personnelle : progression, réglages, partie en cours.
   - Le stockage peut être refusé (navigation privée, quota) : le jeu continue avec une mémoire de session.
   - Toute donnée lue est validée ; une sauvegarde altérée est ignorée, jamais appliquée à moitié.
   - Les anciennes versions passent par migrer(). */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};
  var CLE = 'kwelafe.match3.pei', CLE_PARTIE = 'kwelafe.match3.pei.partie', VERSION = 1;

  var REGLAGES_DEFAUT = { son: true, vibrations: true, mouvement: 'auto', qualite: 'auto', indices: true };
  var QUALITES = ['auto', 'safe', 'low', 'medium', 'high', 'ultra'];

  function profilDefaut() {
    return { v: VERSION, debloque: 1, etoiles: {}, meilleur: {}, boosters: { maillet: 0, echange: 0 }, record60: 0, jour: '', trankil: { fruits: 0, seances: 0, record: 0 }, savoirs: {}, deja: {}, tutos: {}, reglages: Object.assign({}, REGLAGES_DEFAUT) };
  }
  function entier(v, min, max, def) { v = Math.floor(Number(v)); return isFinite(v) && v >= min && v <= max ? v : def; }
  function dictNombres(o, max) {
    var r = {}; if (!o || typeof o !== 'object') return r;
    Object.keys(o).slice(0, 200).forEach(function (k) { if (/^\d{1,3}$/.test(k)) { var n = entier(o[k], 0, max, null); if (n != null) r[k] = n; } });
    return r;
  }
  // Nettoie un profil lu (jamais de confiance aveugle).
  function assainir(o) {
    var d = profilDefaut();
    if (!o || typeof o !== 'object') return d;
    d.debloque = entier(o.debloque, 1, 150, 1);
    d.etoiles = dictNombres(o.etoiles, 3);
    d.meilleur = dictNombres(o.meilleur, 99999999);
    d.record60 = entier(o.record60, 0, 99999999, 0); // meilleur score du Défi 60 secondes
    d.jour = (typeof o.jour === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.jour)) ? o.jour : ''; // dernier Défi du jour réussi (date locale)
    d.trankil = { fruits: 0, seances: 0, record: 0 };
    if (o.trankil && typeof o.trankil === 'object') { d.trankil.fruits = entier(o.trankil.fruits, 0, 99999999, 0); d.trankil.seances = entier(o.trankil.seances, 0, 999999, 0); d.trankil.record = entier(o.trankil.record, 0, 99999999, 0); }
    d.savoirs = {}; if (o.savoirs && typeof o.savoirs === 'object') Object.keys(o.savoirs).slice(0, 60).forEach(function (k) { if (/^[a-z0-9_]{1,24}$/.test(k) && o.savoirs[k] === true) d.savoirs[k] = true; });
    if (o.boosters && typeof o.boosters === 'object') {
      d.boosters.maillet = entier(o.boosters.maillet, 0, 99, 0);
      d.boosters.echange = entier(o.boosters.echange, 0, 99, 0);
    }
    d.deja = {}; if (o.deja && typeof o.deja === 'object') Object.keys(o.deja).slice(0, 150).forEach(function (k) { if (/^\d{1,3}$/.test(k) && o.deja[k] === true) d.deja[k] = true; });
    d.tutos = {}; if (o.tutos && typeof o.tutos === 'object') Object.keys(o.tutos).slice(0, 30).forEach(function (k) { if (/^[a-z0-9_]{1,24}$/.test(k) && o.tutos[k] === true) d.tutos[k] = true; });
    var r = o.reglages;
    if (r && typeof r === 'object') {
      d.reglages.son = r.son !== false; d.reglages.vibrations = r.vibrations !== false; d.reglages.indices = r.indices !== false;
      d.reglages.mouvement = ['auto', 'oui', 'non'].indexOf(r.mouvement) >= 0 ? r.mouvement : 'auto';
      d.reglages.qualite = QUALITES.indexOf(r.qualite) >= 0 ? r.qualite : 'auto';
    }
    return d;
  }
  // Migration : version 0 (sans champ v) = anciens noms de champs éventuels.
  function migrer(o) {
    if (!o || typeof o !== 'object') return null;
    if (o.v === VERSION) return o;
    if (o.v == null) { // v0 : pas de version ; on récupère ce qui est reconnaissable
      return { v: VERSION, debloque: o.debloque || o.unlocked, etoiles: o.etoiles || o.stars, meilleur: o.meilleur || o.best, boosters: o.boosters, reglages: o.reglages || o.settings };
    }
    if (typeof o.v === 'number' && o.v > VERSION) return null; // sauvegarde d'une version future : on ne la comprend pas
    return null;
  }

  function Stockage(backend) {
    this.mem = {}; this.ok = true; this.backend = backend;
    if (!backend) this.ok = false;
    else { try { backend.setItem('kwelafe.match3.test', '1'); backend.removeItem('kwelafe.match3.test'); } catch (e) { this.ok = false; } }
    this.alerte = null; // message à montrer une fois si la sauvegarde ne marche pas
  }
  Stockage.prototype._lire = function (cle) {
    if (this.ok) { try { return this.backend.getItem(cle); } catch (e) { this.ok = false; } }
    return Object.prototype.hasOwnProperty.call(this.mem, cle) ? this.mem[cle] : null;
  };
  Stockage.prototype._ecrire = function (cle, txt) {
    this.mem[cle] = txt;
    if (this.ok) { try { this.backend.setItem(cle, txt); return true; } catch (e) { this.ok = false; } }
    return false;
  };
  Stockage.prototype.charger = function () {
    var txt = this._lire(CLE), brut = null;
    if (txt == null) return profilDefaut();
    try { brut = JSON.parse(txt); } catch (e) { this.alerte = 'sauvegarde illisible : progression réinitialisée'; return profilDefaut(); }
    var m = migrer(brut);
    if (!m) { this.alerte = 'sauvegarde incompatible : progression réinitialisée'; return profilDefaut(); }
    return assainir(m);
  };
  Stockage.prototype.sauver = function (profil) { return this._ecrire(CLE, JSON.stringify(profil)); };
  Stockage.prototype.effacer = function () {
    delete this.mem[CLE]; delete this.mem[CLE_PARTIE];
    if (this.ok) { try { this.backend.removeItem(CLE); this.backend.removeItem(CLE_PARTIE); } catch (e) {} }
  };

  /* ---------- partie en cours ---------- */
  function serialiser(state) {
    var b = state.board;
    return {
      v: VERSION, rv: state.version, niveau: state.levelId, seed: state.seed, pool: state.pool, objectifs: state.objectives,
      rng: state.rng.getState(), nextId: state.nextId, coups: state.movesLeft, coupsTotal: state.movesTotal, score: state.score,
      collecte: state.collected, obstaclesDetruits: state.obstaclesCleared, obstaclesTotal: state.obstaclesTotal, melanges: state.shuffles,
      rows: b.rows, cols: b.cols,
      p: b.p.map(function (p) { return p ? [p.id, p.t, p.s] : null; }),
      o: b.o.map(function (o) { return o ? [o.k, o.hp] : null; })
    };
  }
  var PIECES_OK = ['letchi', 'mangue', 'citron', 'vanille', 'feuille', 'cristal', 'ananas', 'passion', 'papaye', 'jamblon'];
  var POUV_OK = ['fusee_h', 'fusee_v', 'volcan', 'eclair', 'prisme'];
  var OBS_OK = ['roche', 'cagette', 'liane', 'caisse_lagon', 'cadenas'];
  // Restaure une partie. Renvoie null si quoi que ce soit ne correspond pas au niveau.
  function restaurer(s, niveau, Rng) {
    try {
      if (!s || s.v !== VERSION || s.niveau !== niveau.id || s.rows !== niveau.rows || s.cols !== niveau.cols) return null;
      var n = niveau.rows * niveau.cols;
      if (!Array.isArray(s.p) || s.p.length !== n || !Array.isArray(s.o) || s.o.length !== n) return null;
      if (!Array.isArray(s.pool) || s.pool.join() !== niveau.pool.join()) return null;
      var ids = {}, board = M.Rules.makeBoard(niveau.rows, niveau.cols), maxId = 0;
      for (var i = 0; i < n; i++) {
        var p = s.p[i], o = s.o[i];
        if (o) {
          if (!Array.isArray(o) || OBS_OK.indexOf(o[0]) < 0 || !(o[1] >= 1 && o[1] <= 9)) return null;
          board.o[i] = { k: o[0], hp: o[1] | 0 };
        }
        if (p) {
          if (!Array.isArray(p) || !(p[0] >= 1) || ids[p[0]]) return null;
          if (p[1] != null && niveau.pool.indexOf(p[1]) < 0) return null;
          if (p[2] != null && POUV_OK.indexOf(p[2]) < 0) return null;
          if (p[1] == null && p[2] !== 'prisme') return null;
          if (board.o[i] && M.Rules.BLOQUEURS[board.o[i].k]) return null;
          ids[p[0]] = 1; maxId = Math.max(maxId, p[0]);
          board.p[i] = { id: p[0] | 0, t: p[1], s: p[2] };
        } else if (!(board.o[i] && M.Rules.BLOQUEURS[board.o[i].k])) return null; // une case libre doit porter une pièce
      }
      var coups = entier(s.coups, 1, 200, null), score = entier(s.score, 0, 1e9, null);
      if (coups == null || score == null) return null;
      var collected = {}; niveau.pool.forEach(function (t) { collected[t] = entier(s.collecte && s.collecte[t], 0, 9999, 0); });
      return {
        version: M.Rules.VERSION_REGLES, levelId: niveau.id, seed: s.seed, pool: niveau.pool.slice(),
        objectives: niveau.objectives.map(function (o) { return { type: o.type, piece: o.piece || null, count: o.count }; }),
        rng: new Rng(1).setState(s.rng | 0), nextId: Math.max(maxId + 1, entier(s.nextId, 1, 1e9, maxId + 1)),
        movesLeft: coups, movesTotal: niveau.moves, score: score, collected: collected,
        obstaclesCleared: entier(s.obstaclesDetruits, 0, 999, 0), obstaclesTotal: niveau.obstacles.length,
        board: board, status: 'playing', shuffles: entier(s.melanges, 0, 999, 0), flags: {}
      };
    } catch (e) { return null; }
  }
  Stockage.prototype.sauverPartie = function (state) { return this._ecrire(CLE_PARTIE, JSON.stringify(serialiser(state))); };
  Stockage.prototype.chargerPartie = function (niveau, Rng) {
    var txt = this._lire(CLE_PARTIE); if (txt == null) return null;
    try { return restaurer(JSON.parse(txt), niveau, Rng); } catch (e) { return null; }
  };
  Stockage.prototype.partieEnCours = function () {
    var txt = this._lire(CLE_PARTIE); if (txt == null) return null;
    try { var o = JSON.parse(txt); return o && o.v === VERSION && typeof o.niveau === 'number' ? o.niveau : null; } catch (e) { return null; }
  };
  Stockage.prototype.effacerPartie = function () {
    delete this.mem[CLE_PARTIE];
    if (this.ok) { try { this.backend.removeItem(CLE_PARTIE); } catch (e) {} }
  };

  M.Persistence = { Stockage: Stockage, profilDefaut: profilDefaut, assainir: assainir, migrer: migrer, serialiser: serialiser, restaurer: restaurer, VERSION: VERSION, CLE: CLE, CLE_PARTIE: CLE_PARTIE, REGLAGES_DEFAUT: REGLAGES_DEFAUT, QUALITES: QUALITES };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
