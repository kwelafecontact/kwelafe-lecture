/* Application : écrans, partie en cours (machine d'états), HUD, boosters, réglages, sauvegarde.
   Machine d'états : PRET -> ANIMATION -> PRET, puis FIN. Les règles (rules.js) calculent tout d'avance ;
   ce fichier rejoue la liste d'étapes sur le plateau, sans jamais décider d'un résultat lui-même. */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};
  var R = M.Rules, Mo = M.Motion, D = M.DATA, P = M.Persistence;
  var DOC = root.document;
  var QS = new URLSearchParams(root.location ? root.location.search : '');
  var BROUILLONS = QS.get('brouillons') === '1', PERF = QS.get('perf') === '1';

  function $(s, r) { return (r || DOC).querySelector(s); }
  function h(tag, cls, txt, parent) { var e = DOC.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; }
  function attente(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  var NOMS = { letchi: 'letchis', mangue: 'mangues', citron: 'citrons', vanille: 'vanilles', feuille: 'feuilles', cristal: 'cristaux', ananas: 'ananas', passion: 'fruits de la passion', papaye: 'papayes', jamblon: 'jamblons' };
  var NOMS_OBST = { roche: 'roches', cagette: 'cagettes', liane: 'lianes', caisse_lagon: 'caisses', cadenas: 'cadenas' };
  var COULEURS = {}; (D.assets.pieces || []).forEach(function (p) { COULEURS[p.id] = p.color; });
  var NB_JOUABLES = D.slice.niveaux.length, TEST_NIVEAUX = QS.get('test') === '1';
  D.assets.pieces.forEach(function(p){ if(p.plural) NOMS[p.id]=p.plural; });

  function App() {
    this.store = new P.Stockage((function () { try { if (!TEST_NIVEAUX) return root.localStorage; var m = {}; return { getItem: function(k){return Object.prototype.hasOwnProperty.call(m,k)?m[k]:null;}, setItem: function(k,v){m[k]=String(v);}, removeItem: function(k){delete m[k];} }; } catch (e) { return null; } })());
    this.profil = this.store.charger();
    this.zen = null; this.jour = null; this.ecran = 'accueil'; this.etat = 'PRET'; this.state = null; this.niveau = null; this.mode = null; this.occupe = false;
    this.journal = []; this.essais = {}; this.timerIndice = 0; this.libre = false; this.dialog = null; this.fx = null; this.plateau = null; this.sons = new M.Sons('assets/audio/'); this.sono = new M.Sonotheque('assets/audio/kwfx/'); this.letchis = M.Letchis ? new M.Letchis() : null;
    this.reduitSysteme = false; // décision KWélafé : le réglage système « Réduire les animations » est ignoré (sinon aucun effet sur ses appareils). Le réglage du jeu « Mouvement réduit » reste disponible.
    this.sessionId = 0;
    this._construire();
    this._ecouteursGlobaux();
    this.afficher('accueil');
    this._appliquerReglages();
    if (this.store.alerte) this.toast(this.store.alerte);
    if (PERF) this._perf();
  }

  /* ---------- structure ---------- */
  App.prototype._construire = function () {
    var self = this, rac = $('#app'); rac.textContent = '';
    this.racine = rac;
    // accueil
    var ac = this.eAccueil = h('section', 'ecran accueil', null, rac); ac.setAttribute('aria-label', 'Accueil');
    var logo = h('div', 'logo', null, ac); h('span', 'sur-titre', 'Kwélafé', logo); h('h1', '', 'Match-3 Péi', logo); h('p', 'sous-titre', 'Trois fruits, un geste, toute l’île qui s’éveille.', logo);
    this.bJouer = h('button', 'btn grand', 'Jouer', ac); this.bJouer.id = 'btn-jouer';
    this.bReprendre = h('button', 'btn clair', 'Reprendre la partie', ac); this.bReprendre.id = 'btn-reprendre';
    this.bTrankil = h('button', 'btn trankil', 'Mode Trankil', ac); this.bTrankil.id = 'btn-trankil'; // sans chrono, sans échec : jouer pour se détendre
    this.bNiveaux = h('button', 'btn clair', 'Niveaux', ac); this.bNiveaux.id = 'btn-niveaux';
    this.bJour = h('button', 'btn clair', 'Défi du jour', ac); this.bJour.id = 'btn-jour'; // un niveau par jour, le même pour tout le monde
    this.bDefi = h('button', 'btn clair', 'Défi 60 secondes', ac); this.bDefi.id = 'btn-defi60'; // mode choisi par le joueur : faire le maximum de points en une minute
    this.bReglagesA = h('button', 'btn discret', 'Réglages', ac); this.bReglagesA.id = 'btn-reglages';
    h('p', 'mention', (TEST_NIVEAUX ? 'Mode test : tous les niveaux ouverts, sauvegarde de session uniquement. ' : 'Édition candidate : 150 niveaux. ') + 'Aucun achat, aucune publicité. Le seul chronomètre est le Défi 60 secondes, que tu choisis toi-même.', ac);
    // niveaux
    var nv = this.eNiveaux = h('section', 'ecran niveaux', null, rac); nv.setAttribute('aria-label', 'Choix du niveau');
    var enteteN = h('header', 'entete', null, nv); this.bRetourN = h('button', 'btn rond', '‹', enteteN); this.bRetourN.setAttribute('aria-label', 'Retour'); h('h2', '', 'Niveaux', enteteN);
    this.gNiveaux = h('div', 'grille-niveaux', null, nv);
    // jeu
    var jeu = this.eJeu = h('section', 'ecran jeu', null, rac); jeu.setAttribute('aria-label', 'Partie');
    this.eScene = h('div', 'scene', null, jeu);
    this.eFond = h('div', 'fond', null, this.eScene);
    var hud = h('header', 'hud', null, this.eScene);
    this.bPause = h('button', 'btn rond', 'II', hud); this.bPause.id = 'btn-pause'; this.bPause.setAttribute('aria-label', 'Pause');
    var infos = h('div', 'infos', null, hud);
    this.eTitreN = h('div', 'titre-niveau', '', infos);
    this.eCoups = h('div', 'coups', '', infos); this.eCoups.id = 'coups';
    this.eScore = h('div', 'score', '', hud); this.eScore.id = 'score';
    this.eObjectifs = h('div', 'objectifs', null, this.eScene); this.eObjectifs.id = 'objectifs';
    this.eHote = h('div', 'hote', null, this.eScene); this.eHote.id = 'hote';
    this.eBarre = h('footer', 'barre', null, this.eScene);
    this.bMaillet = this._bouton('maillet', 'Maillet', 'assets/boosters/maillet.svg');
    this.bEchange = this._bouton('echange', 'Échange libre', 'assets/boosters/echange.svg');
    this.eToast = h('div', 'toast', '', this.eScene); this.eToast.setAttribute('role', 'status'); this.eToast.setAttribute('aria-live', 'polite');
    this.eCombo = h('div', 'combo', '', this.eScene); this.eCombo.setAttribute('aria-hidden', 'true');
    this.bocal = M.Bocal ? new M.Bocal({ scene: this.eScene, plateau: function () { return self.plateau; }, barre: this.eBarre, reduit: function () { return self._reduit(); } }) : null; // le bocal magique (décor)
    this.savoir = M.Savoir ? new M.Savoir({ scene: this.eScene, profil: this.profil, sauver: function () { self.sauverProfil(); }, surFiche: function () { if (self._fxp && root.KwFX_PLAISIR) root.KwFX_PLAISIR.celebrer(self._fxp, 'semis', root.innerWidth / 2, root.innerHeight * 0.62); } }) : null; // fiches « Savoir péi »
    this.ambiance = M.Ambiance ? new M.Ambiance({ scene: this.eScene, apres: this.eFond, reduit: function () { return self._reduit(); } }) : null; // pétales et lucioles (KwFX Perf)
    this.eDialogs = h('div', 'dialogs', null, rac);
    // événements
    this.bJouer.onclick = function () { self.jouerProchain(); };
    this.bReprendre.onclick = function () { var n = self.store.partieEnCours(); if (n) self.lancer(n, { reprise: true }); };
    this.bNiveaux.onclick = function () { self.afficher('niveaux'); };
    this.bTrankil.onclick = function () { self.lancer('trankil'); };
    this.bJour.onclick = function () { self.lancer('jour'); };
    this.bDefi.onclick = function () { self.lancer('defi60'); };
    this.bReglagesA.onclick = function () { self.reglages(); };
    this.bRetourN.onclick = function () { self.afficher('accueil'); };
    this.bPause.onclick = function () { self.pause(); };
    this.bMaillet.onclick = function () { self.basculerMaillet(); };
    this.bEchange.onclick = function () { self.basculerEchange(); };
  };
  App.prototype._bouton = function (id, nom, img) {
    var b = h('button', 'btn booster', null, this.eBarre); b.id = 'btn-' + id; b.setAttribute('aria-label', nom);
    var i = h('img', '', null, b); i.src = img; i.alt = ''; i.draggable = false;
    h('span', 'nom', nom, b); h('i', 'n', '0', b);
    return b;
  };
  App.prototype.afficher = function (nom) {
    this.ecran = nom;
    if (nom !== 'jeu' && this.sono) this.sono.arreterBoucles(0.8);
    this.eAccueil.hidden = nom !== 'accueil'; this.eNiveaux.hidden = nom !== 'niveaux'; this.eJeu.hidden = nom !== 'jeu';
    if (this.bocal) this.bocal.afficher(nom === 'jeu');
    if (nom !== 'jeu') { this._defiArreter(); this.defi = null; this.zen = null; this.jour = null; if (this.eJeu) { this.eJeu.classList.remove('defi60'); this.eJeu.classList.remove('trankil'); } if (this.ambiance) this.ambiance.arreter(); if (this.savoir) this.savoir.cacher(); }
    if (nom === 'accueil') {
      var n = this.store.partieEnCours(); this.bReprendre.hidden = !n; if (n) this.bReprendre.textContent = 'Reprendre le niveau ' + n;
      this.bDefi.textContent = 'Défi 60 secondes' + (this.profil.record60 ? ' · record ' + this.profil.record60 : '');
      var prochain = Math.min(this.profil.debloque, NB_JOUABLES); this.bJouer.textContent = prochain > 1 || this.profil.etoiles['1'] ? 'Jouer le niveau ' + prochain : 'Jouer';
    }
    if (nom === 'niveaux') this._grilleNiveaux();
    if (nom === 'jeu') this._layout();
  };
  App.prototype._grilleNiveaux = function () {
    var self = this, g = this.gNiveaux; g.textContent = '';
    D.niveaux.forEach(function (lv) {
      var jouable = D.slice.niveaux.indexOf(lv.id) >= 0 && (lv.id <= self.profil.debloque || TEST_NIVEAUX), brouillon = D.slice.niveaux.indexOf(lv.id) < 0;
      var b = h('button', 'case-niveau' + (jouable ? '' : ' ferme'), null, g);
      b.setAttribute('data-niveau', lv.id);
      h('span', 'num', String(lv.id), b);
      var et = self.profil.etoiles[lv.id] || 0;
      h('span', 'etoiles', et ? '★'.repeat(et) + '☆'.repeat(3 - et) : (jouable ? '☆☆☆' : (brouillon ? 'bientôt' : '')), b);
      if (jouable || (brouillon && BROUILLONS)) { b.onclick = function () { self.lancer(lv.id, { brouillon: brouillon }); }; if (brouillon) { b.className = 'case-niveau brouillon'; b.querySelector('.etoiles').textContent = 'brouillon'; } }
      else { b.disabled = true; b.setAttribute('aria-label', 'Niveau ' + lv.id + ', ' + (brouillon ? 'bientôt disponible' : 'verrouillé')); }
    });
  };

  /* ---------- réglages et profils ---------- */
  App.prototype._reduit = function () {
    var m = this.profil.reglages.mouvement; return m === 'oui' || (m === 'auto' && this.reduitSysteme);
  };
  App.prototype._appliquerReglages = function () {
    var r = this.profil.reglages, red = this._reduit();
    this.sons.regler({ actif: r.son }); this.sono.regler({ actif: r.son });
    if (this.plateau) this.plateau.moteur.regler({ reduit: red });
    if (this.moteur) this.moteur.regler({ reduit: red });
    if (this.fx) this.fx.regler({ reduit: red, qualite: r.qualite, son: r.son, vibrations: r.vibrations });
    this.racine.classList.toggle('mouvement-reduit', red);
  };
  App.prototype.sauverProfil = function () { this.store.sauver(this.profil); };
  App.prototype.reglages = function () {
    var self = this, r = this.profil.reglages;
    var d = this._dialog('Réglages');
    function interrupteur(lib, cle, id) {
      var l = h('label', 'ligne', null, d.corps), t = h('span', '', lib, l), c = h('input', '', null, l); c.type = 'checkbox'; c.id = id; c.checked = !!r[cle];
      c.onchange = function () { r[cle] = c.checked; self.sauverProfil(); self._appliquerReglages(); };
    }
    function liste(lib, cle, id, opts) {
      var l = h('label', 'ligne', null, d.corps); h('span', '', lib, l); var s = h('select', '', null, l); s.id = id;
      opts.forEach(function (o) { var e = h('option', '', o[1], s); e.value = o[0]; if (r[cle] === o[0]) e.selected = true; });
      s.onchange = function () { r[cle] = s.value; self.sauverProfil(); self._appliquerReglages(); };
    }
    interrupteur('Sons', 'son', 'r-son'); interrupteur('Vibrations (Android)', 'vibrations', 'r-vib'); interrupteur('Indices après quelques secondes', 'indices', 'r-ind');
    liste('Mouvement réduit', 'mouvement', 'r-mouv', [['auto', 'Non (par défaut)'], ['oui', 'Oui'], ['non', 'Non']]);
    liste('Qualité des effets', 'qualite', 'r-qual', [['auto', 'Automatique'], ['safe', 'Sûre (sans particules)'], ['low', 'Basse'], ['medium', 'Moyenne'], ['high', 'Haute'], ['ultra', 'Ultra']]);
    var b = h('button', 'btn clair', 'Effacer ma progression', d.corps); b.id = 'r-effacer';
    b.onclick = function () { if (b.getAttribute('data-sur')) { self.store.effacer(); self.profil = self.store.charger(); self._appliquerReglages(); self._fermerDialog(); self.afficher(self.ecran); } else { b.setAttribute('data-sur', '1'); b.textContent = 'Appuyer encore pour confirmer'; } };
    var f = h('button', 'btn grand', 'Fermer', d.corps); f.onclick = function () { self._fermerDialog(); };
  };

  /* ---------- fenêtres ---------- */
  App.prototype._dialog = function (titre, opts) {
    this._fermerDialog(true);
    var fond = h('div', 'voile', null, this.eDialogs), d = h('div', 'dialog', null, fond); d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', titre);
    h('h2', '', titre, d); var corps = h('div', 'corps', null, d);
    this.dialog = { fond: fond, corps: corps, titre: titre };
    this.eDialogs.classList.add('ouvert');
    this._focusAvant = DOC.activeElement; var premier = d.querySelector('button, select, input'); setTimeout(function () { var p = d.querySelector('button, select, input'); if (p) p.focus(); }, 0);
    return this.dialog;
  };
  App.prototype._fermerDialog = function (silencieux) {
    if (this.dialog && this.dialog.fond.parentNode) this.dialog.fond.parentNode.removeChild(this.dialog.fond);
    this.dialog = null; this.eDialogs.classList.remove('ouvert');
    if (!silencieux && this._focusAvant && this._focusAvant.focus) try { this._focusAvant.focus(); } catch (e) {}
  };
  App.prototype.toast = function (txt, ms) {
    var t = this.eToast; t.textContent = txt; t.classList.add('vu'); clearTimeout(this._tt);
    this._tt = setTimeout(function () { t.classList.remove('vu'); }, ms || 2400);
  };
  App.prototype.tuto = function (cle, txt) { if (this.profil.tutos[cle]) return; this.profil.tutos[cle] = true; this.sauverProfil(); this.toast(txt, 3600); };

  /* ---------- disposition ---------- */
  App.prototype._layout = function () {
    if (!this.plateau || this.ecran !== 'jeu') return;
    var p = this.plateau, dpr = Math.min(3, root.devicePixelRatio || 1);
    this.eJeu.classList.toggle('paysage', root.innerWidth >= root.innerHeight * 1.15); // l'orientation décide avant la mesure
    if (this.chapitre && this.ecran === 'jeu') this._fond(this.chapitre);
    var r = this.eHote.getBoundingClientRect();
    // grille un peu plus petite : marge de 20 px de chaque côté et une demi-case de respiration en hauteur, pour laisser de la place au zoom des combos
    var cs = Math.floor(Math.min((r.width - 8 - 40) / p.cols, (r.height - 8) / (p.rows + 0.6)));
    if (cs < 20) cs = 20;
    if (cs !== p.cs || dpr !== p.dpr) p.redimensionner(cs, dpr);
  };
  App.prototype._ecouteursGlobaux = function () {
    var self = this;
    var relayout = function () { self._layout(); if (self.plateau) self.plateau.annulerGeste(); };
    root.addEventListener('resize', relayout); root.addEventListener('orientationchange', relayout);
    if (root.ResizeObserver) { this._ro = new root.ResizeObserver(function () { self._layout(); }); this._ro.observe(this.eHote); }
    DOC.addEventListener('visibilitychange', function () {
      if (DOC.hidden) { if (self.plateau) self.plateau.annulerGeste(); if (self.fx) self.fx.suspendre(); self.clearIndice(); if (self.ecran === 'jeu' && self.state && self.state.status === 'playing' && !self.dialog) self._sauverPartie(); }
      else { if (self.fx) self.fx.reprendre(); self.armerIndice(); }
    });
    root.addEventListener('pagehide', function () { if (self.state && self.state.status === 'playing') self._sauverPartie(); });
    var debloque = function () { var avant = self.sono.pret(); self.sons.debloquer(); self.sono.debloquer(); if (self.fx) self.fx.debloquerSon(); if (!avant && self.ecran === 'jeu' && self.chapitre) self._ambiance(self.chapitre); };
    DOC.addEventListener('pointerdown', debloque, { capture: true, passive: true }); DOC.addEventListener('keydown', debloque, { capture: true, passive: true });
    DOC.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || !self.dialog) return; if (self.dialog.echap) self.dialog.echap(); else if (self.dialog.titre === 'Réglages') self._fermerDialog(); });
    if (root.matchMedia) { var mq = root.matchMedia('(prefers-reduced-motion: reduce)'); var f = function (e) { self.reduitSysteme = false; }; if (mq.addEventListener) mq.addEventListener('change', f); }
  };

  /* ---------- niveaux ---------- */
  App.prototype.jouerProchain = function () {
    var n = this.store.partieEnCours();
    this.lancer(Math.min(this.profil.debloque, NB_JOUABLES), { });
  };
  // Défi 60 secondes : un plateau 7 x 7 de 5 fruits, sans obstacle, sans limite de coups ; l'objectif factice n'est jamais atteint (le chrono décide de la fin).
  App.prototype._niveauDef = function (n) {
    if (n === 'defi60') {
      var base = D.niveaux.filter(function (l) { return l.id === 3; })[0]; if (!base) return null;
      var essai = this.essais.defi60 || 0;
      return Object.assign({}, base, { id: 'defi60', moves: 9999, objectives: [{ type: 'collect', piece: base.pool[0], count: 99999999 }], obstacles: [], seed: (Date.now() % 1000003) + essai * 7919 });
    }
    if (n === 'trankil') { // Mode Trankil : plateau 7 x 7, sans limite de coups, sans chrono, sans obstacle ; le décor change à chaque séance
      var b = D.niveaux.filter(function (l) { return l.id === 3; })[0]; if (!b) return null;
      var chapAlea = 1 + (Math.floor(Math.random() * 10)), pool = ['letchi', 'mangue', 'citron', 'vanille', 'feuille'];
      return Object.assign({}, b, { id: 'trankil', chapter: chapAlea, moves: 99999, pool: pool, objectives: [{ type: 'collect', piece: 'letchi', count: 99999999 }], obstacles: [], seed: (Date.now() % 1000003) });
    }
    if (n === 'jour') { // Défi du jour : un niveau du jeu choisi par la date, avec 3 coups de plus, le même pour tous les joueurs ce jour-là
      var dn = M.jourNumero(), ids = D.slice.niveaux.filter(function (i) { return i >= 5 && i <= 60; }), id = ids[(dn * 7) % ids.length];
      var lj = D.niveaux.filter(function (l) { return l.id === id; })[0]; if (!lj) return null;
      return Object.assign({}, lj, { id: 'jour', moves: lj.moves + 3, seed: dn * 131 + 17, _source: id });
    }
    return D.niveaux.filter(function (l) { return l.id === n; })[0];
  };
  M.jourCle = function () { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  M.jourNumero = function () { var d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };

  App.prototype.lancer = function (n, opts) {
    opts = opts || {}; var self = this, lv = this._niveauDef(n); if (!lv) return;
    this._fermerDialog(true); this.sessionId++; this.libre = false; this.mode = null; this.occupe = false; this.clearIndice();
    this._defiArreter(); this.defi = (n === 'defi60') ? { actif: true, restant: 60, demarre: false, fini: false, termine: false } : null; this.eJeu.classList.toggle('defi60', !!this.defi);
    this.zen = (n === 'trankil') ? { fruits: 0, palier: 0, debut: Date.now(), vagues: 0, serieMax: 0 } : null; this.jour = (n === 'jour') ? { date: M.jourCle() } : null; this.eJeu.classList.toggle('trankil', !!this.zen);
    var memeNiveau = !!(this.niveau && this.niveau.id === lv.id && this.ecran === 'jeu');
    this.niveau = lv; this.afficher('jeu'); if (this.letchis) this.letchis.debut(); if (this.bocal) this.bocal.reset();
    if (!this.moteur) this.moteur = new Mo.Moteur({});
    this.moteur.regler({ reduit: this._reduit() });
    if (!this.plateau) {
      this.plateau = new M.Plateau(this.eHote, {
        moteur: this.moteur, stage: this.eScene, fx: null,
        onEvt: {
          premierContact: function () { self.sons.debloquer(); self.sono.debloquer(); if (self.fx) self.fx.debloquerSon(); },
          appui: function () { if (self.sono.pret()) self.sono.jouer('tink', { force: true }); else self.sons.jouer('press', 0.7); self.clearIndice(); },
          geste: function (a, b) { self.surGeste(a, b); }, tap: function (i) { self.surTap(i); }, annule: function () { },
          curseur: function () { }, echap: function () { self.pause(); }, son: function (n) { if (!(self.fx && self.fx.visuel())) self.sons.jouer(n); },
          vague: function (v) { self._surVague(v); }
        }
      });
    }
    if (!this.fx) { this.fx = new M.Fx({ stage: this.eScene, camera: this.eHote, couleurs: COULEURS, reduit: this._reduit(), debug: QS.get('debug') === '1' }); }
    if (this.bocal) this.bocal.fx = this.fx;
    this.plateau.fx = this.fx; this.fx.sono = this.sono; this.fx.surveiller(); this._garde();
    if (!this.ia) { this.ia = new M.IA({ fx: this.fx, hote: this.eScene, debug: QS.get('debug') === '1' }); this.fx.brancherIA(this.ia); }
    if (!this._plaisir && root.KwFX_PLAISIR) { // KwFX Plaisir : un éclat doux à chaque toucher, joué par le Directeur KwFX (le Maître de jeu d'iakwfx le voit) ; tout vient d'un geste réel du joueur
      var FXP = {
        joue: function (nom, o) { try { if (!self.fx || self.ecran !== 'jeu') return; var d = self.ia && self.ia.dir; if (d && d.joue) { d.joue(nom, o); return; } if (!self.fx.visuel()) return; var r = self.eScene.getBoundingClientRect(); self.fx.nx.effet('etoiles', { x: o.x - r.left, y: o.y - r.top, echelle: 0.18 + (o.intensite || 0.3) * 0.5 }); } catch (e) {} },
        evenement: function (t, o) { try { var d = self.ia && self.ia.dir; if (d && d.evenement) d.evenement(t, o); } catch (e) {} }
      };
      this._fxp = FXP;
      this._plaisir = root.KwFX_PLAISIR.echoToucher(FXP, { effet: 'eclat', intensite: 0.3, actif: function () { return self.ecran === 'jeu' && !self.dialog && !self._reduit(); } });
    }
    this._appliquerReglages();
    var chap = D.chapitres.filter(function (c) { return c.id === lv.chapter; })[0] || D.chapitres[0];
    this.chapitre = chap; this.fx.chapitreActif(chap); this.fx.vider(); if (this.ia) this.ia.debut();
    this._ambiance(chap);
    this._fond(chap, lv.decor);
    var state = null, reprise = false;
    if (opts.reprise) { state = this.store.chargerPartie(lv, M.Rng); reprise = !!state; if (!state) this.toast('La partie sauvegardée ne peut pas être reprise : nouvelle partie.'); }
    if (opts.reprise && this.defi) { this.defi = null; }
    if (!state) { var seed = lv.seed + ((this.defi || this.jour) ? 0 : (this.essais[n] || 0) * 7919); if (QS.get('seed')) seed = +QS.get('seed') || seed; state = R.creerPartie(lv, { seed: seed }); this.store.effacerPartie(); }
    this.state = state; this.depart = { movesTotal: state.movesTotal };
    if (this.defi) this._defiPreparer();
    this.eTitreN.textContent = this.defi ? 'Défi 60 secondes' : this.zen ? 'Mode Trankil · ' + chap.nom : this.jour ? 'Défi du jour · ' + chap.nom : 'Niveau ' + n + (opts.brouillon ? ' (brouillon)' : '') + ' · ' + chap.nom;
    this._construireObjectifs(); this._majHud(true);
    this.plateau.charger(state, lv); this._layout();
    this.plateau.activer(true); this.etat = 'PRET'; this.armerIndice();
    if (this.savoir) this.savoir.nouvellePartie();
    if (this.ambiance) { this.ambiance.decor(chap.decor); this.ambiance.demarrer(); }
    this._don();
    this.journalAjouter('niveau', { n: n, seed: state.seed, reprise: reprise });
    if (memeNiveau && !reprise) this._evt('level.restarted', { n: n, seed: state.seed });
    this._tutosDebut();
    if (QS.get('debug') === '1') root.__kw = this;
  };
  // Ambiance du chapitre et musique douce (sonothèque KwFX), toutes deux sous le réglage « Sons ».
  var AMBIANCE = { lagon: 'ambiance-jour', hauts: 'vent', cascade: 'pluie', cirque: 'vent', volcan: 'volcan', canne: 'ambiance-jour' };
  /* ---------- Défi 60 secondes ---------- */
  // Le temps ne s'écoule qu'après le premier coup, s'arrête pendant une pause, une réglage ou quand l'application est en arrière-plan.
  App.prototype._defiPreparer = function () { this._majDefi(); };
  App.prototype._defiDemarrer = function () {
    var self = this, d = this.defi; if (!d || d.demarre) return; d.demarre = true; var dernier = root.performance.now();
    this._tDefi = root.setInterval(function () {
      var now = root.performance.now(), dt = (now - dernier) / 1000; dernier = now;
      if (!self.defi || self.dialog || DOC.hidden || self.ecran !== 'jeu') return;
      d.restant = Math.max(0, d.restant - Math.min(dt, 0.25)); self._majDefi();
      if (d.restant <= 0 && !d.fini) { d.fini = true; if (!self.occupe) self._terminer('temps'); }
    }, 100);
  };
  App.prototype._defiArreter = function () { if (this._tDefi) { root.clearInterval(this._tDefi); this._tDefi = null; } };
  App.prototype._majDefi = function () {
    var d = this.defi; if (!d || !d.t) return;
    d.t.textContent = Math.ceil(d.restant) + ' s'; if (d.barre) d.barre.style.width = (d.restant / 60 * 100).toFixed(1) + '%';
  };
  // Fond illustré : version verticale (illustrations de KWélafé, 9 déc. 2026) en portrait, panoramique en paysage.
  var FOND_V = { lagon: 'p6', hauts: 'p5', cascade: 'p2', cirque: 'p4', volcan: 'p3', canne: 'p7' }, FOND_V_CHAP = { 7: 'p1', 12: 'p1', 14: 'p1' };
  App.prototype._fond = function (chap, decor) {
    var portrait = root.innerHeight > root.innerWidth * 0.87, v = FOND_V_CHAP[chap.id] || FOND_V[chap.decor || decor];
    var url = (portrait && v) ? 'assets/decors/' + v + '.jpg' : (chap.image || ('assets/decors/' + (decor || chap.decor) + '.svg'));
    if (this._fondUrl === url) return;
    this._fondUrl = url; this.eFond.style.backgroundImage = 'url(' + url + ')';
  };
  App.prototype._ambiance = function (chap) {
    var self = this, s = this.sono; if (!s || !s.pret()) return;
    s.boucle('ambiance', AMBIANCE[chap.decor] || 'vent', 0.14, 2);
    root.setTimeout(function () { if (self.ecran === 'jeu') s.boucle('musique', 'musique-calme', 0.16, 2.5); }, 1800); // décodage de la musique après le départ, pas pendant
    s.prechargerTout(); if (this.fx) this.fx.son('montee', { vol: 0.8 });
  };
  // Garde-fou : si le jeu reste « occupé » plus de 15 s (animation bloquée), on resynchronise l'affichage et on rend la main.
  App.prototype._garde = function () {
    var self = this; if (this._tGarde) return; var depuis = 0;
    this._tGarde = root.setInterval(function () {
      if (!self.occupe || self.ecran !== 'jeu' || self.dialog) { depuis = 0; return; }
      depuis += 2; if (depuis < 15) return; depuis = 0;
      self.journalAjouter('garde', { etat: self.etat });
      try { self.plateau.synchroniser(self.state); self._majHud(false); } catch (e) {}
      self.occupe = false; self.etat = 'PRET'; self.plateau.activer(true); self.armerIndice();
    }, 2000);
  };
  App.prototype._don = function () { // cadeau unique de départ, jamais acheté ni conditionné
    if (!this.profil.tutos.cadeau) { this.profil.tutos.cadeau = true; this.profil.boosters.maillet = Math.max(this.profil.boosters.maillet, 2); this.profil.boosters.echange = Math.max(this.profil.boosters.echange, 2); this.sauverProfil(); }
    this._majBoosters();
  };
  App.prototype._tutosDebut = function () {
    if (this.niveau.id === 1) this.tuto('glisser', 'Glisse une pièce vers sa voisine pour aligner trois pièces identiques.');
    if (this.niveau.id === 2) this.tuto('special', 'Aligne quatre fruits ou plus : un pouvoir apparaît.');
    if (this.niveau.id === 3) this.tuto('booster', 'Le maillet casse une case, l’échange libre ne coûte aucun coup.');
  };

  /* ---------- HUD ---------- */
  App.prototype._construireObjectifs = function () {
    var self = this, c = this.eObjectifs; c.textContent = ''; this.chips = {};
    if (this.defi) { // Défi 60 secondes : une seule pastille, le temps restant, avec une barre douce
      var ch = h('div', 'chip defi', null, c); h('span', 'ic', '⏱', ch); this.defi.t = h('span', 't', '60 s', ch); var br = h('i', 'bar', null, ch); this.defi.barre = h('b', '', null, br); return;
    }
    if (this.zen) { // Mode Trankil : une seule pastille, les fruits récoltés, avec une barre douce vers le prochain palier (jamais de perte)
      var cz = h('div', 'chip zen', null, c); var imz = h('img', '', null, cz); imz.src = 'assets/pieces/256/letchi.png'; imz.alt = ''; imz.draggable = false;
      this.zen.t = h('span', 't', '0 fruit', cz); var bz = h('i', 'bar', null, cz); this.zen.barre = h('b', '', null, bz); return;
    }
    this.state.objectives.forEach(function (o, k) {
      var chip = h('div', 'chip', null, c); chip.setAttribute('data-obj', o.type + ':' + (o.piece || ''));
      if (o.type === 'collect') { var im = h('img', '', null, chip); im.src = 'assets/pieces/256/' + o.piece + '.png'; im.alt = ''; im.draggable = false; }
      else h('span', 'ic', o.type === 'obstacles' ? '▦' : '★', chip);
      var t = h('span', 't', '', chip), bar = h('i', 'bar', null, chip), rempli = h('b', '', null, bar);
      self.chips[k] = { chip: chip, t: t, rempli: rempli, v: 0 };
    });
  };
  App.prototype._majHud = function (init) {
    var s = this.state, prog = R.progression(s), self = this;
    this.eCoups.textContent = this.defi ? 'Un maximum de points !' : this.zen ? 'À ton rythme' : s.movesLeft + (s.movesLeft > 1 ? ' coups' : ' coup');
    this.eScore.textContent = String(s.score);
    this._majZen();
    prog.forEach(function (p, k) {
      var c = self.chips[k]; if (!c) return;
      var obj = s.objectives[k], total = obj.count, val = Math.min(p.value, total), reste = Math.max(0, total - p.value);
      c.t.textContent = p.done ? 'Terminé' : (obj.type === 'collect' ? reste + ' ' + (NOMS[obj.piece] || obj.piece) : (obj.type === 'obstacles' ? reste + ' obstacles' : reste + ' points'));
      c.chip.classList.toggle('fait', !!p.done);
      var f = total ? val / total : 1;
      if (init || !self.fx) c.rempli.style.width = (f * 100).toFixed(1) + '%'; else self.fx.jauge(c.rempli.parentNode, c.v, f);
      c.v = f;
    });
    this._majBoosters();
  };
  App.prototype._majZen = function () {
    var z = this.zen; if (!z || !z.t) return;
    z.t.textContent = z.fruits + (z.fruits > 1 ? ' fruits' : ' fruit'); if (z.barre) z.barre.style.width = (((z.fruits % 25) / 25) * 100).toFixed(1) + '%';
  };
  App.prototype._majBoosters = function () {
    var b = this.profil.boosters;
    this.bMaillet.querySelector('.n').textContent = b.maillet; this.bEchange.querySelector('.n').textContent = b.echange;
    this.bMaillet.disabled = b.maillet <= 0 && this.mode !== 'maillet'; this.bEchange.disabled = b.echange <= 0 && !this.libre;
    this.bMaillet.classList.toggle('actif', this.mode === 'maillet'); this.bEchange.classList.toggle('actif', this.libre);
    this.bMaillet.setAttribute('aria-pressed', this.mode === 'maillet'); this.bEchange.setAttribute('aria-pressed', this.libre);
  };
  App.prototype.basculerMaillet = function () {
    if (this.occupe || !this.state || this.state.status !== 'playing') return;
    if (this.mode === 'maillet') { this.mode = null; this.plateau.cibleMaillet(null); this._majBoosters(); return; }
    if (this.profil.boosters.maillet <= 0) return;
    this.libre = false; this.mode = 'maillet'; this.toast('Touche la case à casser.'); this._majBoosters(); this.clearIndice();
  };
  App.prototype.basculerEchange = function () {
    if (this.occupe || !this.state || this.state.status !== 'playing') return;
    this.mode = null; this.plateau.cibleMaillet(null);
    if (this.libre) { this.libre = false; this._majBoosters(); return; }
    if (this.profil.boosters.echange <= 0) return;
    this.libre = true; this.toast('Prochain échange gratuit, même sans combinaison.'); this._majBoosters();
  };

  /* ---------- indice ---------- */
  App.prototype.clearIndice = function () { clearTimeout(this.timerIndice); this.timerIndice = 0; if (this.plateau) this.plateau.indice(null, null); };
  App.prototype.armerIndice = function () {
    var self = this; this.clearIndice();
    if (!this.profil.reglages.indices || !this.state || this.state.status !== 'playing' || this.ecran !== 'jeu') return;
    var sid = this.sessionId;
    this.timerIndice = setTimeout(function () {
      if (sid !== self.sessionId || self.occupe || self.dialog || !self.state || self.state.status !== 'playing') return;
      var m = R.indice(self.state); if (!m) return;
      self.plateau.indice(m.a, m.b); self.plateau.pulser(m.a);
    }, this.ia ? this.ia.delaiIndice() : 7000);
  };

  /* ---------- gestes ---------- */
  App.prototype.surTap = function (idx) {
    if (this.occupe || !this.state || this.state.status !== 'playing' || this.dialog) return;
    if (this.mode === 'maillet') { this.jouerMaillet(idx); return; }
    var sel = this.plateau._sel;
    if (sel == null) { if (!this.plateau.rec(idx)) return; if (!R.echangeable(this.state.board, idx)) { this.plateau.selection(null); return; } this.plateau.selection(idx); this._evt('piece.selected', { idx: idx }); return; }
    if (sel === idx) { this.plateau.selection(null); return; }
    if (R.adjacentes(this.state.board, sel, idx)) { var a = sel; this.plateau.selection(null); this.jouerEchange(a, idx); }
    else if (this.plateau.rec(idx) && R.echangeable(this.state.board, idx)) this.plateau.selection(idx);
    else this.plateau.selection(null);
  };
  App.prototype.surGeste = function (a, b) {
    if (this.occupe || !this.state || this.state.status !== 'playing' || this.dialog) return;
    this.plateau.selection(null);
    if (this.mode === 'maillet') { this.jouerMaillet(a); return; }
    if (b == null) { this.fx && this.fx.refus(); return; }
    this.jouerEchange(a, b);
  };

  // KwMatch3 V1.0 : diffusion d'événements nommés (KwFXBridge). Jamais bloquant : une erreur d'auditeur est absorbée.
  App.prototype._evt = function (nom, data) { try { if (M.Events) M.Events.emit(nom, data); } catch (e) { } };
  App.prototype._evts = function (liste) { try { if (M.Events && liste) M.Events.publier(liste); } catch (e) { } };
  App.prototype.jouerEchange = async function (a, b) {
    // KwMatch3 V1.0 (M3-V1-029/030) : instantané de l'état logique, restauré si le moteur de règles lève une exception.
    var s = this.state, libre = this.libre, res, instantane = R.cloneState(s), progAvant = R.progression(s);
    try { res = R.jouerEchange(s, a, b, { libre: libre }); }
    catch (e) {
      Object.assign(s, instantane); this.journalAjouter('erreur', { m: 'moteur de règles : ' + String(e && e.message), restaure: true });
      this.occupe = false; this.etat = 'PRET'; if (this.plateau) { this.plateau.synchroniser(s); this.plateau.activer(true); } this.armerIndice(); return;
    }
    this.clearIndice();
    if (!res.ok) {
      this.journalAjouter('refus', { a: a, b: b, raison: res.raison }); this._evt('piece.swap.invalid', { a: a, b: b, raison: res.raison });
      this.occupe = true; this.etat = 'ANIMATION';
      // KwMatch3 V1.0 (M3-V1-014/029) : le verrou est toujours libéré, même si l'animation de refus échoue.
      try {
        if (res.raison === 'aucun_match') { if (!this.fx.visuel()) this.fx.refus(); else if (this.ia) this.ia.erreur(); await this.plateau.animerRefus(a, b); }
      } catch (e) { this.journalAjouter('erreur', { m: 'animation de refus : ' + String(e && e.message) }); }
      finally { this.occupe = false; this.etat = 'PRET'; this.armerIndice(); }
      return;
    }
    if (libre) { this.profil.boosters.echange--; this.libre = false; this.sauverProfil(); }
    this.journalAjouter('coup', { a: a, b: b, libre: libre, etapes: res.steps.length });
    await this._jouerEtapes(res.steps, progAvant);
  };
  App.prototype.jouerMaillet = async function (i) {
    var s = this.state; this.mode = null; this.plateau.cibleMaillet(null);
    var progAvantM = R.progression(s), res = R.jouerMaillet(s, i);
    if (!res.ok) { this._majBoosters(); return; }
    this.profil.boosters.maillet--; this.sauverProfil();
    this.journalAjouter('maillet', { i: i });
    await this._jouerEtapes(res.steps, progAvantM);
  };

  App.prototype._surVague = function (v) {
    var self = this, p = this.plateau;
    if (this.bocal) this.bocal.vague(v, function (cells) { return p.centre(cells); }, function (t) { return self.fx ? self.fx.couleur(t) : '#FFD27A'; }, (self.defi ? 14 : self.state && self.state.movesTotal));
    if (this.fx) this.fx.vague(v, {
      cols: p.cols, px: function (i) { return p.px(i); }, centre: function (c) { return p.centre(c); }, centrePlateau: function () { return p.centrePlateau(); },
      cible: function (t) {
        var chip = null; Object.keys(self.chips).forEach(function (k) { if (self.state.objectives[k].piece === t) chip = self.chips[k].chip; });
        if (!chip) return null; var rc = chip.getBoundingClientRect(), rs = self.eScene.getBoundingClientRect(); return [rc.left - rs.left + rc.width / 2, rc.top - rs.top + rc.height / 2];
      }
    });
    if (v.activations.some(function (a) { return a.power.indexOf('fusion:') === 0; })) this.toast('Fusion de pouvoirs !', 1500);
    if (v.activations.length) { this.sons.jouer('swap', 0.4); if (this.profil.reglages.vibrations && root.navigator.vibrate && !this._reduit()) try { root.navigator.vibrate(18); } catch (e) {} }
    var txt = this.fx && this.fx.texteSerie(v.index);
    if (txt) { var c = this.eCombo; c.textContent = txt; c.classList.remove('vu'); void c.offsetWidth; c.classList.add('vu'); }
    this.eScore.textContent = String(v.score);
    if (this.savoir) this.savoir.coup(v.cleared);
    if (this._fxp && root.KwFX_PLAISIR) { // petites victoires célébrées par KwFX Plaisir : pouvoir créé, grande cascade
      try { var Pl = root.KwFX_PLAISIR, sr = this.eScene.getBoundingClientRect(), spec = (v.groupes || []).filter(function (g) { return g.kind && g.kind !== 'match3'; })[0];
        if (spec) { var cx = p.centre(spec.cells); Pl.celebrer(this._fxp, 'pret', cx[0] + sr.left, cx[1] + sr.top); }
        else if ((v.index || 0) >= 3) { var c3 = p.centrePlateau(); Pl.celebrer(this._fxp, 'pousse', c3[0] + sr.left, c3[1] + sr.top); } } catch (e) {}
    }
    if (this.zen) { var z = this.zen, avant = Math.floor(z.fruits / 25); z.fruits += (v.cleared || []).length; z.vagues++; z.serieMax = Math.max(z.serieMax, v.index || 0); this._majZen();
      if (Math.floor(z.fruits / 25) > avant && this.fx) { this.sons.jouer('bonus', 0.5); try { var cc = this.plateau.centrePlateau(); this.fx.victoire(cc, 1); } catch (e) {} var c2 = this.eCombo; c2.textContent = 'Zoli ! ' + z.fruits + ' fruits'; c2.classList.remove('vu'); void c2.offsetWidth; c2.classList.add('vu'); } }
    this.journalAjouter('vague', { i: v.index, groupes: v.groupes.map(function (g) { return g.kind; }), pouvoirs: v.activations.map(function (a) { return a.power; }), score: v.scoreDelta });
  };

  // Rejoue la liste d'étapes du moteur de règles. Le verrou empêche tout geste pendant l'animation.
  App.prototype._jouerEtapes = async function (steps, progAvant) {
    var self = this, sid = this.sessionId, p = this.plateau, fin = null;
    this.occupe = true; this.etat = 'ANIMATION'; p.activer(false);
    if (this.defi && this.defi.actif && !this.defi.demarre) this._defiDemarrer();
    this._majBoosters();
    var progres = R.progression(this.state), suivi = M.Events ? new M.Events.Suivi(progAvant || progres) : null;
    try {
      for (var k = 0; k < steps.length; k++) {
        if (sid !== this.sessionId) return;
        var st = steps[k];
        if (suivi) this._evts(suivi.debut(st));
        if (st.type === 'echange') await p.animerEchange(st);
        else if (st.type === 'vague') { if (self.letchis) self.letchis.vague(st); await p.animerVague(st); }
        else if (st.type === 'gravite') await p.animerGravite(st);
        else if (st.type === 'melange') { this.toast('Pas de coup possible : les fruits se mélangent.'); this.fx.melange(p.centrePlateau()); await p.animerMelange(st); this.journalAjouter('melange', {}); }
        else if (st.type === 'impasse') { this.journalAjouter('impasse', {}); fin = 'impasse'; }
        else if (st.type === 'maillet') { p.cibleMaillet(st.idx); this.sons.jouer('press'); if (this.fx.visuel()) { var xy = p.px(st.idx); this.fx.nx.secousse({ force: 0.25, duree: 220 }); } await attente(this._reduit() ? 50 : 180); p.cibleMaillet(null); }
        else if (st.type === 'fin') fin = st.resultat;
        if (suivi) this._evts(suivi.fin(st));
      }
    } catch (e) { this.journalAjouter('erreur', { m: String(e && e.message), pile: String(e && e.stack).split('\n').slice(0, 4).join(' | ') }); }
    if (sid !== this.sessionId) return;
    if (suivi) this._evts(suivi.finSerie());
    if (this.fx) this.fx.chaine = 1; // la série est finie : le prochain coup repart de l'intensité normale
    // Sécurité : l'affichage doit refléter exactement l'état logique (compté dans le journal si ce n'est pas le cas)
    var ecart = this._ecart(); if (ecart) this.journalAjouter('desync', { cases: ecart });
    p.synchroniser(this.state);
    this._majHud(false);
    this.occupe = false; this.etat = 'PRET';
    if (this.zen && fin === 'impasse') { this.toast('Nouveau plateau, on continue !', 1800); return this.lancer('trankil'); }
    if (this.savoir && !fin) this.savoir.proposer();
    if (fin === 'win') return this._terminer('win');
    if (fin === 'lose') return this._terminer('lose');
    if (fin === 'impasse') return this._terminer('impasse');
    if (this.defi && this.defi.fini) return this._terminer('temps'); // le temps est écoulé : la série en cours est allée jusqu'au bout et compte
    p.activer(true); this._sauverPartie(); this._presque(); this.armerIndice();
  };
  App.prototype._ecart = function () {
    var b = this.state.board, p = this.plateau, n = 0;
    for (var i = 0; i < b.p.length; i++) { var r = p.grille[i], q = b.p[i]; if ((!!r) !== (!!q) || (r && (r.id !== q.id))) n++; }
    return n;
  };
  App.prototype._sauverPartie = function () { if (this.state && this.state.status === 'playing' && !this.defi && !this.zen) this.store.sauverPartie(this.state); };

  /* ---------- fin de partie ---------- */
  // Moment « presque » : l'IA KwFX décide d'inviter à finir quand il reste peu de coups et des objectifs à remplir
  App.prototype._presque = function () {
    var s = this.state; if (!s || s.status !== 'playing' || s.movesLeft > 3 || !this.fx) return;
    var self = this, els = [], prog = R.progression(s);
    prog.forEach(function (p, k) { if (!p.done && self.chips[k] && self.chips[k].chip) els.push(self.chips[k].chip); });
    if (els.length) this.fx.presque(els);
  };
  App.prototype._etoiles = function (s) { var r = s.movesLeft / s.movesTotal; return r >= 0.35 ? 3 : r >= 0.15 ? 2 : 1; };
  App.prototype._terminer = async function (res) {
    if (this.defi && this.defi.actif) { if (this.defi.termine) return; this.defi.termine = true; res = 'temps'; this._defiArreter(); }
    var self = this, s = this.state, n = this.niveau.id, c = this.plateau.centrePlateau(), sid = this.sessionId;
    this.plateau.activer(false); this.clearIndice(); this.store.effacerPartie(); if (this.fx) this.fx.arreterPresque();
    this.journalAjouter('fin', { resultat: res, coups: s.movesLeft, score: s.score });
    if (res === 'temps') {
      s.status = 'temps'; var nouveau = s.score > (this.profil.record60 || 0), ancien = this.profil.record60 || 0;
      if (nouveau) this.profil.record60 = s.score; this.sauverProfil();
      this.fx.victoire(c, nouveau ? 3 : 2); if (this.bocal) this.bocal.gagne();
      await attente(this._reduit() ? 300 : 1200); if (sid !== this.sessionId) return;
      var dt = this._dialog('Temps écoulé !'); h('p', 'score-defi', 'Score : ' + s.score, dt.corps).id = 'score-defi';
      h('p', '', nouveau ? (ancien ? 'Nouveau record ! Ton ancien record était de ' + ancien + '.' : 'Premier record enregistré !') : 'Ton record : ' + ancien + ' points.', dt.corps);
      var q1 = h('button', 'btn grand', 'Rejouer le défi', dt.corps); q1.id = 'btn-rejouer-defi'; q1.onclick = function () { self.essais.defi60 = (self.essais.defi60 || 0) + 1; self.lancer('defi60'); };
      var q2 = h('button', 'btn discret', 'Accueil', dt.corps); q2.onclick = function () { self._fermerDialog(true); self._defiArreter(); self.afficher('accueil'); };
      if (this.letchis) this.letchis.fin(s.score, dt.corps);
      return;
    }
    if (res === 'win' && this.jour) return this._victoireJour(s, c, sid);
    if (res === 'win') {
      var et = this._etoiles(s), prem = !this.profil.deja[n]; this.fx.victoire(c, et); if (this.bocal) this.bocal.gagne();
      if (et > (this.profil.etoiles[n] || 0)) this.profil.etoiles[n] = et;
      if (s.score > (this.profil.meilleur[n] || 0)) this.profil.meilleur[n] = s.score;
      if (D.slice.niveaux.indexOf(n + 1) >= 0) this.profil.debloque = Math.max(this.profil.debloque, n + 1);
      var gain = '';
      if (prem) { this.profil.deja[n] = true; if (et === 3) { this.profil.boosters.maillet = Math.min(99, this.profil.boosters.maillet + 1); gain = 'Récompense : un maillet.'; } }
      this.sauverProfil(); this.essais[n] = 0;
      await attente(this._reduit() ? 300 : 1400); if (sid !== this.sessionId) return;
      var d = this._dialog('Victoire'); h('div', 'etoiles-grand', '★'.repeat(et) + '☆'.repeat(3 - et), d.corps).id = 'etoiles';
      h('p', '', 'Score : ' + s.score, d.corps); if (gain) h('p', '', gain, d.corps);
      var suite = D.slice.niveaux.indexOf(n + 1) >= 0;
      if (suite) { var b1 = h('button', 'btn grand', 'Niveau suivant', d.corps); b1.id = 'btn-suivant'; b1.onclick = function () { self.lancer(n + 1); }; }
      else h('p', 'mention', 'Bravo, tu as terminé les 150 niveaux de Match-3 Péi !', d.corps);
      var b2 = h('button', 'btn clair', 'Rejouer', d.corps); b2.onclick = function () { self.essais[n] = (self.essais[n] || 0) + 1; self.lancer(n); };
      var b3 = h('button', 'btn discret', 'Niveaux', d.corps); b3.onclick = function () { self._fermerDialog(true); self.afficher('niveaux'); };
      if (this.letchis) this.letchis.fin(s.score, d.corps);
    } else {
      this.fx.defaite(c); this.essais[n] = (this.essais[n] || 0) + 1;
      await attente(this._reduit() ? 200 : 900); if (sid !== this.sessionId) return;
      var d2 = this._dialog(res === 'impasse' ? 'Plus de coups possibles' : 'Plus de coups');
      h('p', '', res === 'impasse' ? 'Le plateau est bloqué. On repart sur un nouveau plateau !' : 'Il t’en manquait un peu. On réessaie, sans rien perdre.', d2.corps);
      var r1 = h('button', 'btn grand', 'Rejouer', d2.corps); r1.id = 'btn-rejouer'; r1.onclick = function () { self.lancer(n); };
      var r2 = h('button', 'btn discret', 'Niveaux', d2.corps); r2.onclick = function () { self._fermerDialog(true); self.afficher('niveaux'); };
      if (this.letchis) this.letchis.fin(s.score, d2.corps);
    }
  };

  /* ---------- Mode Trankil et Défi du jour ---------- */
  // Fin d'une séance Trankil : aucune perte, un résumé doux, les letchis gagnés comme dans les autres jeux.
  App.prototype._finTrankil = async function () {
    var self = this, z = this.zen, s = this.state; if (!z || !s) return;
    this._fermerDialog(true); if (this.fx) this.fx.reprendre(); this.clearIndice(); this.plateau.activer(false); this.store.effacerPartie();
    var minutes = Math.max(1, Math.round((Date.now() - z.debut) / 60000)), nouveau = s.score > (this.profil.trankil.record || 0);
    this.profil.trankil.fruits += z.fruits; this.profil.trankil.seances += 1; if (nouveau) this.profil.trankil.record = s.score; this.sauverProfil();
    this.sessionId++; var c = this.plateau.centrePlateau(); try { this.fx.victoire(c, 2); } catch (e) {}
    var d = this._dialog('Belle séance'); h('p', 'score-defi', z.fruits + ' fruits récoltés en ' + minutes + (minutes > 1 ? ' minutes' : ' minute'), d.corps).id = 'resume-trankil';
    h('p', '', nouveau ? 'Ton meilleur score Trankil : ' + s.score + ' points.' : 'Score : ' + s.score + ' points. Ton record Trankil : ' + this.profil.trankil.record + '.', d.corps);
    var q1 = h('button', 'btn grand', 'Une autre séance', d.corps); q1.id = 'btn-autre-trankil'; q1.onclick = function () { self.lancer('trankil'); };
    var q2 = h('button', 'btn discret', 'Accueil', d.corps); q2.onclick = function () { self._fermerDialog(true); self.afficher('accueil'); };
    if (this.letchis) this.letchis.fin(s.score, d.corps);
  };
  App.prototype._victoireJour = async function (s, c, sid) {
    var self = this, et = this._etoiles(s), cle = this.jour.date, premier = this.profil.jour !== cle;
    this.fx.victoire(c, et); if (this.bocal) this.bocal.gagne();
    var gain = ''; if (premier) { this.profil.jour = cle; this.profil.boosters.maillet = Math.min(99, this.profil.boosters.maillet + 1); gain = 'Récompense du jour : un maillet.'; this.sauverProfil(); }
    await attente(this._reduit() ? 300 : 1400); if (sid !== this.sessionId) return;
    var d = this._dialog('Défi du jour réussi !'); h('div', 'etoiles-grand', '★'.repeat(et) + '☆'.repeat(3 - et), d.corps).id = 'etoiles';
    h('p', '', 'Score : ' + s.score, d.corps); h('p', '', gain || 'Tu l’avais déjà réussi aujourd’hui. Reviens demain pour un nouveau défi !', d.corps);
    var b1 = h('button', 'btn grand', 'Mode Trankil', d.corps); b1.id = 'btn-apres-jour'; b1.onclick = function () { self.lancer('trankil'); };
    var b2 = h('button', 'btn discret', 'Accueil', d.corps); b2.onclick = function () { self._fermerDialog(true); self.afficher('accueil'); };
    if (this.letchis) this.letchis.fin(s.score, d.corps);
  };

  App.prototype.pause = function () {
    var self = this; if (this.ecran !== 'jeu' || this.dialog || !this.state || this.state.status !== 'playing') return;
    this.clearIndice(); if (this.fx) this.fx.suspendre(); this.plateau.annulerGeste();
    var d = this._dialog('Pause'); var fermer = function () { self._fermerDialog(); if (self.fx) self.fx.reprendre(); self.armerIndice(); };
    var b = h('button', 'btn grand', 'Continuer', d.corps); b.id = 'btn-continuer'; b.onclick = fermer; d.echap = fermer;
    var b2 = h('button', 'btn clair', 'Recommencer le niveau', d.corps); b2.onclick = function () { self.store.effacerPartie(); self.fx.reprendre(); self.lancer(self.niveau.id); };
    var b3 = h('button', 'btn clair', 'Réglages', d.corps); b3.onclick = function () { self.reglages(); };
    if (this.zen) { var bz = h('button', 'btn clair', 'Terminer la séance', d.corps); bz.id = 'btn-fin-trankil'; bz.onclick = function () { self._finTrankil(); }; }
    var b4 = h('button', 'btn discret', 'Quitter vers l’accueil', d.corps); b4.onclick = function () { self._sauverPartie(); self._fermerDialog(true); if (self.fx) self.fx.reprendre(); self.sessionId++; self.plateau.moteur.toutAnnuler(); self.afficher('accueil'); };
  };

  /* ---------- journal et mesures ---------- */
  App.prototype.journalAjouter = function (type, d) { if (this.journal.length > 600) this.journal.shift(); this.journal.push({ t: Math.round(root.performance ? root.performance.now() : Date.now()), type: type, d: d }); };
  App.prototype._perf = function () {
    var self = this, dts = [], last = 0; this.perf = { dts: dts };
    var boucle = function (t) { if (last) { dts.push(t - last); if (dts.length > 6000) dts.shift(); } last = t; root.requestAnimationFrame(boucle); };
    root.requestAnimationFrame(boucle);
    root.__perfRapport = function () {
      var a = dts.slice().sort(function (x, y) { return x - y; }), q = function (p) { return a.length ? +a[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(2) : null; };
      return { images: a.length, p50: q(0.5), p95: q(0.95), p99: q(0.99), max: a.length ? +a[a.length - 1].toFixed(1) : null, fx: self.fx && self.fx.etat() };
    };
  };

  function demarrer() { var app = new App(); root.__app = app; return app; }
  M.App = App; M.demarrer = demarrer;
  if (DOC && !root.__KW_SANS_DEMARRAGE) { if (DOC.readyState === 'loading') DOC.addEventListener('DOMContentLoaded', demarrer); else demarrer(); }
})(typeof window !== 'undefined' ? window : globalThis);
