/* Match-3 Péi : lien avec les letchis précieux de Kwélafé Lecture.
 * Les letchis se gagnent en jouant, ils ne s'achètent pas. Aucun minuteur, aucun message qui met la pression.
 * Le module commun (/jeux-3d/commun/letchis-jeu.js) n'existe que sur le site Kwélafé Lecture : partout ailleurs
 * (pack autonome, tests, aperçu) ce fichier ne fait rien et le jeu continue normalement. */
(function (root) {
  'use strict';
  var M = root.KwM3 = root.KwM3 || {};
  var JEU = 'match3-pei', MODULE = '/jeux-3d/commun/letchis-jeu.js';

  function Letchis() {
    this.lt = null; this.stats = { alignements: 0, multi: 0 };
    var chemin = (root.location && root.location.pathname) || '';
    if (chemin.indexOf('/jeux-3d/') !== 0) return; // hors du site : pas de letchis
    var self = this;
    try {
      import(MODULE).then(function (m) {
        self.lt = m.brancherLetchis({ jeu: JEU, THREE: null, camera: null, taille: function () { return { W: root.innerWidth, H: root.innerHeight }; }, boiteFin: null, mode: 'probleme' });
        self.placer(); [300, 1200, 3000].forEach(function (t) { setTimeout(function () { self.placer(); }, t); });
        root.addEventListener('resize', function () { self.placer(); });
      }).catch(function () { /* le jeu continue sans les letchis */ });
    } catch (e) { /* idem (navigateur sans import dynamique) */ }
  }
  /** La pastille se pose sous les objectifs, dans le ciel au-dessus du plateau, pour ne cacher ni les coups ni le score.
   * Si la place manque (écran très court, paysage), elle reste en haut au centre comme dans les autres jeux. */
  Letchis.prototype.placer = function () {
    try {
      var p = root.document.getElementById('ltPastille'), obj = root.document.querySelector('.ecran.jeu .objectifs'), pl = root.document.querySelector('.ecran.jeu .plateau');
      if (!p) return;
      if (!obj || !pl) { p.style.top = ''; return; }
      var paysage = !!root.document.querySelector('.ecran.jeu.paysage'), h = p.offsetHeight || 44, mb = (paysage || !p.classList.contains('on')) ? '' : (h + 10) + 'px';
      // on réserve la place sous les objectifs : la pastille ne les recouvre plus jamais, la grille se redimensionne en conséquence
      if (obj.style.marginBottom !== mb) { obj.style.marginBottom = mb; try { root.dispatchEvent(new root.Event('resize')); } catch (e) {} }
      var o = obj.getBoundingClientRect(), haut = o.bottom + 6;
      if (o.width && !paysage) p.style.top = haut + 'px'; else p.style.top = '';
    } catch (e) {}
  };
  /** Nouveau niveau : on repart de zéro (les gains affichés de la partie d'avant disparaissent). */
  Letchis.prototype.debut = function () { this.stats = { alignements: 0, multi: 0 }; try { if (this.lt) this.lt.cacherGains(); } catch (e) {} var self = this; setTimeout(function () { self.placer(); }, 80); setTimeout(function () { self.placer(); }, 700); };
  /** Une vague de combinaisons vient d'être jouée : alignements réussis et plus grande cascade. */
  Letchis.prototype.vague = function (v) { this.stats.alignements += (v.groupes || []).length; if ((v.index || 0) > this.stats.multi) this.stats.multi = v.index; };
  /** Fin de niveau (gagné ou perdu) : range la boîte des gains dans la fenêtre, avant le premier bouton, et envoie la partie. */
  Letchis.prototype.fin = function (score, corps) {
    try {
      var lt = this.lt; if (!lt || !lt.actif() || !corps) return;
      var avant = corps.querySelector('button'); corps.insertBefore(lt.boite, avant);
      lt.envoyerPartie({ score: score || 0, coupes: this.stats.alignements, precieux: 0, multi: Math.max(1, this.stats.multi) });
    } catch (e) { /* le jeu continue sans les letchis */ }
  };
  M.Letchis = Letchis;
})(typeof window !== 'undefined' ? window : globalThis);
