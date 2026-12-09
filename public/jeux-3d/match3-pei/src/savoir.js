/* Match-3 Péi : « Savoir péi », une petite fiche douce qui apprend quelque chose de vrai sur le fruit que le joueur récolte.
 * Jeu éducatif ET amusant : la fiche n'arrive jamais pendant une cascade, ne bloque aucun toucher, disparaît toute seule
 * et ne s'affiche qu'une fois par fruit et par appareil tant que d'autres fiches restent à découvrir.
 * Faits relevés le 9 déc. 2026 : DAAF La Réunion (mercuriales, notes de conjoncture), Département 974 (Edmond Albius), La Réunion Tourisme (Label Rouge du letchi),
 * france.fr (ananas Victoria). Orthographe créole : graphie de l'Académie de La Réunion. */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};
  var DOC = root.document;

  // seuil : nombre de fruits de ce type récoltés dans la séance avant d'afficher la fiche
  var FICHES = {
    letchi: { titre: 'Le letchi péi', texte: 'La saison du letchi arrive en fin d’année, de novembre à janvier. Le letchi de La Réunion a le Label Rouge depuis 2012.', seuil: 9 },
    vanille: { titre: 'La vanille et Edmond Albius', texte: 'En 1841, à Sainte-Suzanne, Edmond Albius, 12 ans, a trouvé comment féconder la fleur de vanille à la main. On fait encore ce geste aujourd’hui.', seuil: 9 },
    ananas: { titre: 'L’ananas Victoria', texte: 'Petit et très parfumé, l’ananas Victoria de La Réunion a le Label Rouge depuis 2006.', seuil: 9 },
    mangue: { titre: 'La mangue de fin d’année', texte: 'Les mangues arrivent en nombre sur les marchés de La Réunion à partir de la fin de l’année.', seuil: 9 },
    citron: { titre: 'Le citron galet', texte: 'Le citron galet est un petit citron vert que l’on trouve à la pièce sur les marchés forains de La Réunion.', seuil: 9 },
    passion: { titre: 'Le fruit de la passion', texte: 'On en trouve de beaux volumes sur les marchés de La Réunion en décembre.', seuil: 9 }
  };
  var ORDRE = ['letchi', 'vanille', 'ananas', 'mangue', 'citron', 'passion'];

  function Savoir(opts) {
    opts = opts || {};
    this.surFiche = opts.surFiche || null; this.scene = opts.scene; this.profil = opts.profil; this.sauver = opts.sauver || function () {}; this.reduit = opts.reduit || function () { return false; };
    this.compte = {}; this.dernier = 0; this.coups = 0; this.carte = null; this.timer = 0; this.actif = true;
    this._construire();
  }
  Savoir.prototype._construire = function () {
    if (!DOC || !this.scene) return;
    var c = this.carte = DOC.createElement('aside'); c.className = 'savoir'; c.setAttribute('role', 'status'); c.setAttribute('aria-live', 'polite'); c.hidden = true;
    var im = DOC.createElement('img'); im.alt = ''; im.draggable = false; c.appendChild(im);
    var tx = DOC.createElement('div'); tx.className = 'tx'; c.appendChild(tx);
    var t = DOC.createElement('b'); t.className = 'ti'; tx.appendChild(t);
    var p = DOC.createElement('span'); p.className = 'pa'; tx.appendChild(p);
    var self = this; c.addEventListener('pointerdown', function (e) { e.stopPropagation(); self.cacher(); });
    this.scene.appendChild(c);
    this.el = { img: im, titre: t, texte: p };
  };
  Savoir.prototype.nouvellePartie = function () { this.compte = {}; this.coups = 0; this.dernier = 0; this.cacher(); };
  /** Un coup vient d'être joué (toutes les vagues comprises). `cleared` : les pièces retirées pendant ce coup. */
  Savoir.prototype.coup = function (cleared) {
    this.coups++;
    var self = this;
    (cleared || []).forEach(function (c) { if (c && c.t) self.compte[c.t] = (self.compte[c.t] || 0) + 1; });
  };
  /** À appeler quand le plateau est de nouveau calme. Renvoie l'id de la fiche affichée, sinon null. */
  Savoir.prototype.proposer = function () {
    if (!this.actif || !this.carte || !this.profil) return null;
    var maintenant = Date.now(); if (maintenant - this.dernier < 25000 && this.dernier) return null;
    var vus = this.profil.savoirs || (this.profil.savoirs = {}), self = this, choix = null, meilleur = 0;
    ORDRE.forEach(function (id) {
      var f = FICHES[id], n = self.compte[id] || 0; if (!f || n < f.seuil) return;
      var inedit = !vus[id]; var score = n + (inedit ? 1000 : 0);
      if (!inedit && ORDRE.some(function (o) { return !vus[o] && FICHES[o]; })) return; // les fiches nouvelles d'abord
      if (score > meilleur) { meilleur = score; choix = id; }
    });
    if (!choix) return null;
    this.compte[choix] = -9999; // pas deux fois dans la même séance
    this.afficher(choix); return choix;
  };
  Savoir.prototype.afficher = function (id) {
    var f = FICHES[id]; if (!f) return; var self = this;
    this.profil.savoirs[id] = true; this.sauver(); this.dernier = Date.now();
    this.el.img.src = 'assets/pieces/256/' + id + '.png'; this.el.titre.textContent = f.titre; this.el.texte.textContent = f.texte;
    this.carte.hidden = false; this.carte.classList.remove('vu'); void this.carte.offsetWidth; this.carte.classList.add('vu');
    if (this.surFiche) { try { this.surFiche(id); } catch (e) {} }
    clearTimeout(this.timer); this.timer = setTimeout(function () { self.cacher(); }, 9000);
  };
  Savoir.prototype.cacher = function () { clearTimeout(this.timer); if (!this.carte) return; this.carte.classList.remove('vu'); var c = this.carte; setTimeout(function () { if (!c.classList.contains('vu')) c.hidden = true; }, 350); };
  Savoir.prototype.detruire = function () { this.cacher(); if (this.carte && this.carte.parentNode) this.carte.parentNode.removeChild(this.carte); this.carte = null; };
  Savoir.FICHES = FICHES;
  M.Savoir = Savoir;
})(typeof window !== 'undefined' ? window : globalThis);
