/*!
 * KwFX Bestiaire, requins et raies v1.0 (23 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Sept animaux vus autour de La Réunion, à charger après kwelafe-fx-bestiaire-mer.js : requin bouledogue, requin tigre, requin marteau halicorne,
 * requin corail, raie aigle, raie pastenague à taches noires, raie manta océanique.
 * Ils nagent avec le moteur « cetace » (virage, inertie, limites du fond et de la surface) ; ce qui change vient du modèle et des façons de vivre :
 * la queue bat de gauche à droite, personne ne monte respirer, et trois d'entre eux savent se poser ou fouiller le fond.
 * Requins : battements calculés (nombre de Strouhal de 0,25). Raies : battements en repère (fiche.cetace.freq), aucune mesure trouvée pour l'île.
 */
(function (global) {
  'use strict';
  var B = global.KwFX_BESTIAIRE || (typeof require !== 'undefined' ? require('./kwelafe-fx-bestiaire.js') : null); if (!B || global.KwFX_BESTIAIRE_REQUINS) return;
  var M_ = B.mer || (typeof require !== 'undefined' ? require('./kwelafe-fx-bestiaire-mer.js') : null); if (!M_ || !M_.aide) return;
  var H = M_.aide, mar = H.mar, large = H.large, X = B.outils(), PI = Math.PI, borne = X.borne, angle = X.angle, C = {}, Q = {};
  function T() { return B.outils().T; }
  function fond(s, k) { return s.monde.fond(s.p.x, s.p.z) + (k || 1) * s.fiche.cetace.ventre * s.L; }
  function meneur(s) { return s.monde.animaux.filter(function (a) { return a.fiche.id === s.fiche.id; })[0]; }
  /* aller d'un point à l'autre de la zone, entre deux profondeurs, un peu plus vite ou plus lentement */
  function croise(a, b, v, duree) {
    return mar({ debut: function (s) { s.et = { t: 0, b: large(s, a, b) }; }, tick: function (s, dt) { var e = s.et, m = meneur(s), i = s.monde.animaux.indexOf(s); e.t += dt; if (s.monde.visiteur && s.visD < 6 * s.L) s.regardBut = s.monde.visiteur.p;
      if (m && m !== s && s.fiche.groupe_ && m.mode !== 'saut') { H.accompagner(s, m, (i % 2 ? -1 : 1) * (.75 + .30 * i) * s.fiche.groupe_ * s.L, .16 * Math.sin(i * 2.3) * s.L, -.55 * i * s.fiche.groupe_ * s.L, dt); return e.t > duree ? 1 : 0; }
      if (Math.hypot(e.b.x - s.p.x, e.b.z - s.p.z) < 1.4 * s.L) e.b = large(s, a, b); s.but.copy(e.b); s.raide = .17; s.vBut = v * s.vm; return e.t > duree ? 1 : 0; } });
  }
  /* longer le fond, en suivant sa pente ; k : hauteur au-dessus du sol, en épaisseurs de ventre */
  function longer(k, v, posture, duree, effet) {
    return mar({ debut: function (s) { s.et = { t: 0, n: 0, b: large(s, 99, 99, .8) }; s.auFond = true; }, tick: function (s, dt) { var e = s.et; e.t += dt; if (Math.hypot(e.b.x - s.p.x, e.b.z - s.p.z) < 1.4 * s.L) e.b = large(s, 99, 99, .8); s.but.copy(e.b); s.but.y = s.p.y; s.vBut = v * s.vm; var y = fond(s, k); s.yBut = y; if (s.p.y > y + 2 * s.L) { s.but.y = y; return e.t > duree ? 1 : 0; } if (posture) { s.posture = posture; s.libre = true; } if (effet) effet(s, dt, e); return e.t > duree ? 1 : 0; } });
  }
  /* se poser sur le fond et n'y bouger presque plus */
  function pose(duree, repart, couvre) {
    return mar({ debut: function (s) { s.et = { t: 0, ph: 0, b: large(s, 99, 99, .7) }; s.auFond = true; }, tick: function (s, dt) { var e = s.et, y = fond(s, s.fiche.cetace.pose || 1); e.t += dt; if (e.ph === 0) { s.but.copy(e.b); s.but.y = y; s.vBut = .8 * s.vm; s.yBut = Math.hypot(e.b.x - s.p.x, e.b.z - s.p.z) < 3 * s.L ? y : null; if ((Math.hypot(e.b.x - s.p.x, e.b.z - s.p.z) < 1.2 * s.L && s.p.y < y + .6 * s.L) || e.t > 22) { e.ph = 1; e.t = 0; } return 0; }
      s.vBut = 0; s.capFixe = true; s.tangBut = 0; s.yBut = y; if (s.p.y < y + .12 * s.L) { s.posture = 'repos'; if (!e.s) { e.s = 1; if (s.monde.sable) s.monde.sable(s.p); } } if (couvre && s.posture && e.t < 7 && s.monde.sable) { e.n = (e.n || 0) - dt; if (e.n < 0) { e.n = .16; var a_ = s.r() * 6.28; s.monde.sable(new (T().Vector3)(s.p.x + Math.sin(a_) * .5 * s.L, y, s.p.z + Math.cos(a_) * .5 * s.L)); } } s.besoins.fatigue = Math.max(0, s.besoins.fatigue - dt * .03); if (repart && s.monde.visiteur && s.visD < 1.2 * s.L) return 1; return e.t > duree ? 1 : 0; } });
  }
  /* traverser le banc de petits poissons, coup de mâchoire de côté */
  var chasse = mar({ debut: function (s) { s.et = { t: 0, n: 0, pt: 0 }; }, tick: function (s, dt) {
    var e = s.et, b = s.monde.banc; if (!b) return 2; e.t += dt; if (!e.p) e.p = b.c.clone().add(new (T().Vector3)((s.r() - .5) * 1.4, (s.r() - .5) * .6, (s.r() - .5) * 1.4)); var d = s.p.distanceTo(e.p), ec = Math.abs(angle(Math.atan2(e.p.x - s.p.x, e.p.z - s.p.z) - s.cap)); s.but.copy(e.p); s.vif = 2.4; s.vBut = (d < 3 * s.L ? 2.6 : 1.2) * s.vm * (ec > .5 ? .5 : 1); e.pt += dt; if (e.pt > 7) { e.pt = 0; e.p = null; return 0; } s.regardBut = b.c;
    if (d < 1.1 * s.L && !s.geste) { s.jouer('mord'); b.effrayer(s.p); } if (d < .55 * s.L) { if (b.prendre) b.prendre(M_.CETACE.point(s, .04, -.01)); e.n++; e.p = null; e.pt = 0; s.besoins.faim = Math.max(0, s.besoins.faim - .35); if (e.n >= 2) return 1; } return e.t > 45 ? 2 : 0; } });
  /* venir voir : il tourne au large du visiteur (ou du milieu de la zone), un œil dessus, puis s'en va */
  function tourne(r) {
    return mar({ debut: function (s) { s.et = { t: 0, a: 0 }; }, tick: function (s, dt) { var e = s.et, v = s.monde.visiteur ? s.monde.visiteur.p : { x: s.monde.zone.c[0], y: s.p.y, z: s.monde.zone.c[1] }; e.t += dt; if (!e.i) { e.i = 1; e.a = Math.atan2(s.p.x - v.x, s.p.z - v.z); } e.a += dt * s.vm / (r * s.L); s.but.set(v.x + Math.sin(e.a + .35) * r * s.L, borne(v.y, fond(s, 1.4), s.monde.surface - s.L * .4), v.z + Math.cos(e.a + .35) * r * s.L); s.vBut = .95 * s.vm; s.regardBut = s.monde.visiteur ? s.monde.visiteur.p : null; return e.t > 26 ? 1 : 0; } });
  }
  function sableux(s, dt, e) { e.n -= dt; if (e.n < 0 && s.monde.sable) { e.n = .35 + .5 * s.r(); s.monde.sable(M_.CETACE.point(s, .06, -.06)); s.besoins.faim = Math.max(0, s.besoins.faim - .04); } }

  C['requin-bouledogue'] = { croise: croise(5, 8, 1, 30), fond: longer(2.0, .8, null, 26), chasse: chasse, tourne: tourne(2.6), riviere: longer(3.0, .6, null, 30), fuite: H.fuite(8) };
  C['requin-tigre'] = {
    croise: croise(4, 14, 1, 30), chasse: chasse, tourne: tourne(2.4), fuite: H.fuite(18), fond: longer(2.4, .8, null, 26),
    yoyo: mar({ debut: function (s) { s.et = { t: 0, ph: 0, n: 0 }; }, tick: function (s, dt) { var e = s.et, su = s.monde.surface; e.t += dt; H.dansZone(s); s.vBut = 1.1 * s.vm; var haut = e.ph % 2 === 0; H.finCap(s, 2.6 * s.L, haut ? su - .5 * s.L : fond(s, 1.6)); s.raide = .55; if (haut ? s.p.y > su - .9 * s.L : s.p.y < fond(s, 4)) { e.ph++; } return e.ph > 3 || e.t > 70 ? 1 : 0; } })
  };
  C['requin-marteau'] = { croise: croise(7, 15, 1, 34), balaye: longer(2.4, .75, 'balaye', 24), tourne: tourne(3.2), descend: croise(17, 22, .9, 30), pente: longer(5, 1, null, 26), fuite: H.fuite(16) };
  C['requin-corail'] = { repos: pose(40), dortoir: pose(36), tourne: tourne(2.4), croise: croise(6, 8.4, .9, 24), chasse: longer(1.5, 1.35, 'balaye', 24, function (s, dt, e) { e.n -= dt; if (e.n < 0) { e.n = 3 + 4 * s.r(); if (!s.geste) s.jouer('mord'); if (s.monde.sable) s.monde.sable(M_.CETACE.point(s, .02, -.02)); s.besoins.faim = Math.max(0, s.besoins.faim - .2); } }), fuite: H.fuite(8) };
  C['raie-aigle'] = { croise: croise(2, 7, 1, 30), fouille: longer(1.8, .30, 'fouille', 24, sableux), saut: H.saute({ prof: 2.6, angle: 1.0, v: 1, sortie: .05 }), tourne: tourne(3.4), plane: mar({ debut: function (s) { s.et = { t: 0, b: large(s, 3, 6) }; }, tick: function (s, dt) { var e = s.et; e.t += dt; if (Math.hypot(e.b.x - s.p.x, e.b.z - s.p.z) < 1.4 * s.L) e.b = large(s, 3, 6); s.but.copy(e.b); s.vBut = .8 * s.vm; s.planer = true; return e.t > 16 ? 1 : 0; } }), fuite: H.fuite(5) };
  C['raie-pastenague'] = { repos: pose(44, true), croise: longer(4, 1, null, 26), monte: croise(3, 6, 1.2, 24), cache: pose(30, true, true), fouille: longer(1.5, .25, 'fouille', 22, sableux), fuite: H.fuite(8) };
  C['raie-manta'] = {
    croise: croise(4, 14, 1, 34), tourne: tourne(1.8), toilette: longer(9, .25, null, 26), fuite: H.fuite(18),
    filtre: mar({ debut: function (s) { s.et = { t: 0, b: large(s, 2.2, 3.4) }; }, tick: function (s, dt) { var e = s.et; e.t += dt; if (Math.hypot(e.b.x - s.p.x, e.b.z - s.p.z) < 1.5 * s.L) e.b = large(s, 2.2, 3.4); s.but.copy(e.b); s.vBut = .85 * s.vm; if (e.t > 2) { s.posture = 'filtre'; s.libre = true; var A = s.action('filtre'); if (A) A.timeScale = s.freq; } s.besoins.faim = Math.max(0, s.besoins.faim - dt * .03); return e.t > 30 ? 1 : 0; } }),
    boucle: mar({ debut: function (s) { s.et = { t: 0, a: 0, n: 0 }; }, tick: function (s, dt) {          // la grande roue : elle monte, passe sur le dos et redescend, bouche ouverte, au même endroit
      var e = s.et; e.t += dt; if (!e.ok) { H.dansZone(s); H.finCap(s, 2 * s.L, s.monde.surface - 3.4 * s.L); s.vBut = s.vm; if (Math.abs(s.p.y - s.monde.surface + 3.4 * s.L) < .5 * s.L || e.t > 14) { e.ok = 1; s.capBut = null; } return 0; }
      s.capFixe = true; s.posture = 'filtre'; s.libre = true; var A = s.action('filtre'); if (A) A.timeScale = s.freq; s.vBut = .9 * s.vm; e.a += dt * .62; s.tangBut = s.tangage + 1; s.tangage = e.a; if (e.a >= 2 * PI) { e.a -= 2 * PI; s.tangage = e.a; e.n++; if (e.n >= 3) return 1; } return 0; } })
  };
  (function () { var f = C['raie-manta'].boucle.fin; C['raie-manta'].boucle.fin = function (s) { s.tangage = angle(s.tangage); f(s); }; })();
  function nuit(s) { var h = s.monde.heure; return h != null && (h > 18.2 || h < 6); }
  var libre = function () { return true; }, faim = function (n, k) { return [n, function (s) { return s.courant === n || s.besoins.faim > k; }]; }, jeu = function (n, k) { return [n, function (s) { return s.courant === n || s.besoins.curiosite > k; }]; }, las = function (n, k) { return [n, function (s) { return s.courant === n || s.besoins.fatigue > k; }]; };
  Q['requin-bouledogue'] = [H.peur(.7), ['chasse', function (s) { return s.courant === 'chasse' || (nuit(s) && s.besoins.faim > .5) || s.besoins.faim > .85; }], jeu('fond', .75), ['croise', libre]];
  Q['requin-tigre'] = [H.peur(.75), faim('chasse', .85), jeu('yoyo', .7), ['croise', libre]];
  Q['requin-marteau'] = [H.peur(.45), ['balaye', function (s) { return s.courant === 'balaye' || (nuit(s) && s.besoins.faim > .4) || s.besoins.faim > .85; }], ['croise', libre]];
  Q['requin-corail'] = [H.peur(.6), ['chasse', function (s) { return s.courant === 'chasse' || (nuit(s) && s.besoins.faim > .25); }], ['repos', function (s) { return s.courant === 'repos' || (!nuit(s) && s.besoins.fatigue > .35); }], ['croise', libre]];
  Q['raie-aigle'] = [H.peur(.5), faim('fouille', .6), ['croise', libre]];
  Q['raie-pastenague'] = [H.peur(.65), faim('fouille', .7), las('repos', .35), ['croise', libre]];
  Q['raie-manta'] = [H.peur(.6), faim('filtre', .6), jeu('boucle', .85), ['croise', libre]];
  Object.keys(C).forEach(function (k) { B.ajouterComportements(k, C[k], Q[k]); });

  var API = { version: '1.1', especes: Object.keys(C), aide: { croise: croise, longer: longer, chasse: chasse, tourne: tourne, yoyo: C['requin-tigre'].yoyo } };          // aide : reprise par les poissons du large (fiches-large.js)
  var SAVOIR = {
    sujet: 'requins et raies de La Réunion vivants', version: '1.0', date: '2026-12-23', moduleNom: 'kwelafe-fx-bestiaire-requins.js',
    resume: 'Quatre requins et trois raies qui nagent, longent le fond, s\'y posent, fouillent le sable ou filtrent l\'eau, avec le moteur de nage des cétacés et leurs propres façons de vivre.',
    types: [
      { id: 'serpent', nom: 'Nage de requin', regle: 'La vague naît à la tête, presque invisible, grandit jusqu\'à la queue et va de gauche à droite. Le lobe du haut de la queue porte la colonne : il est bien plus long que celui du bas.' },
      { id: 'vol', nom: 'Vol de raie', regle: 'La raie aigle et la manta battent des ailes : la racine part, le bout suit en retard. La pastenague fait courir une vague le long du bord de son disque.' },
      { id: 'pose', nom: 'Se poser au fond', regle: 'Le requin corail et la pastenague savent respirer sans avancer : eux seuls peuvent rester posés.' }
    ],
    regles: ['Un requin n\'est pas un monstre : montrer ce qu\'il fait de sa journée, dire où on se baigne en sécurité, jamais d\'attaque.', 'Requins et raies battent de gauche à droite ou avec leurs ailes, jamais de haut en bas comme un dauphin.', 'Un requin ne monte pas respirer.', 'Le bouledogue, le tigre et le marteau ne restent pas immobiles ; le corail, oui.', 'Le sable qu\'on soulève part du museau, pas du ventre.', 'Ne jamais donner de lieu de rencontre.'],
    pieges: ['Une nageoire en faux trop creusée donne un requin de dessin animé : le bord de fuite reste plein.', 'Un motif peint à part sur le corps et sur les ailes se voit à la couture : le poser par position dans l\'espace.'],
    sources: ['S. Jaquemet et al., rapport ECORECO-RUN (Université de La Réunion, 2017)', 'M. Soria et al. 2019, Marine Ecology Progress Series 630 (requin bouledogue, côte ouest de La Réunion)', 'IRD, premiers résultats du programme CHARC (2013)', 'Liste des requins et raies présents à La Réunion (DEAL 2011, Centre Sécurité Requin, UICN 2023)']
  };
  B.requins = API; global.KwFX_BESTIAIRE_REQUINS = API; if (global.KwFX_SAVOIRS) { try { global.KwFX_SAVOIRS.ajouter(SAVOIR, API); } catch (e) { /* iakwfx absent */ } } if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
