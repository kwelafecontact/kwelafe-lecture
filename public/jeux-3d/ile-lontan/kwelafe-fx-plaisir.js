/*!
 * KwFX Plaisir v1.0 « Mi kontan » : les réflexes qui font monter le plaisir de jeu, prêts à brancher dans n'importe quel jeu Kwélafé
 * Kwélafé Production · kwelafeproduction.com
 *
 * Module de KwFX, né de « La ferme des écoles » (6 décembre 2026) : le Maître de jeu d'iakwfx a mesuré 37/100 sur une vraie partie, puis 99/100 (paysage)
 * et 97/100 (portrait) après ces corrections. Aucune dépendance. Aucune récompense cachée : tout vient d'un geste réel du joueur.
 *
 *   KwFX_PLAISIR.echoToucher(fx, opts)               // un éclat à chaque toucher (pointerdown) ; renvoie la fonction qui l'arrête
 *   KwFX_PLAISIR.celebrer(fx, moment, x, y)          // semis, pousse, presque, pret, livraison : événement KwFX + effet ; renvoie { texte, evenement, effet }
 *   KwFX_PLAISIR.refletsMer(g, t, L, H, estMer, n)   // reflets de soleil qui scintillent sur l'eau (canvas 2D) ; estMer(x, y) → true sur l'eau
 *   KwFX_PLAISIR.ombresNuages(g, t, L, H, n)         // ombres douces de nuages qui défilent
 *   KwFX_PLAISIR.papillons(g, t, zone, n)            // papillons qui voltigent dans { x, y, l, h }
 *   KwFX_PLAISIR.pailleEnQueue(g, t, x, y, u)        // le paille-en-queue (mascotte) en vol
 *   KwFX_PLAISIR.masquerSous(canvas, ouvert)         // cache le canvas recouvert par un écran plein (le décor mesuré est celui qu'on voit)
 *   KwFX_PLAISIR.RECOMPENSES, KwFX_PLAISIR.MOMENTS   // événements KwFX comptés comme récompenses ; moment du jeu → événement et effet
 *   KwFX_PLAISIR.savoir                              // tout ce que KwFX sait sur le plaisir de jeu (aussi dans KwFX.iakwfx.savoirs)
 */
(function (global) {
  'use strict';
  var RECOMPENSES = ['bonne', 'coupe', 'trouve', 'pepite', 'niveau', 'record', 'victoire'];
  var MOMENTS = {
    semis: { evenement: 'trouve', effet: 'petales', texte: '' },
    pousse: { evenement: 'trouve', effet: 'feuilles', texte: 'Ça pousse !' },
    presque: { evenement: 'trouve', effet: 'feuilles', texte: 'Presque grand !' },
    pret: { evenement: 'trouve', effet: 'anneau', texte: 'Prêt !' },
    livraison: { evenement: 'bonne', effet: 'etoiles', texte: '' }
  };
  function essaye(f) { try { return f(); } catch (e) { return null; } }

  function echoToucher(fx, o) {
    o = o || {}; var eff = o.effet || 'eclat', it = o.intensite == null ? 0.3 : o.intensite, actif = o.actif || function () { return true; };
    if (!global.addEventListener || !fx) return function () {};
    function f(e) { if (!actif(e)) return; essaye(function () { fx.joue(eff, { x: e.clientX, y: e.clientY, intensite: it }); }); }
    global.addEventListener('pointerdown', f, true);
    return function () { global.removeEventListener('pointerdown', f, true); };
  }
  function celebrer(fx, moment, x, y) {
    var m = MOMENTS[moment]; if (!m || !fx) return null;
    essaye(function () { fx.evenement(m.evenement, { x: x, y: y }); });
    essaye(function () { fx.joue(m.effet, { x: x, y: y - 20, intensite: 0.6 }); });
    return { texte: m.texte, evenement: m.evenement, effet: m.effet };
  }
  function refletsMer(g, t, L, H, estMer, n) {
    n = n || 70; g.save(); g.fillStyle = '#fff';
    for (var i = 0; i < n; i++) {
      var a = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 2.3); if (a < 0.55) continue;
      var x = (i * 53.7) % L, y = (i * 37.1) % H; if (estMer && !estMer(x, y)) continue;
      g.globalAlpha = (a - 0.5) * 1.1; g.beginPath(); g.ellipse(x, y, 2.4 + a * 2.5, 1, 0, 0, 7); g.fill();
    }
    g.restore();
  }
  function ombresNuages(g, t, L, H, n) {
    n = n || 4;
    for (var k = 0; k < n; k++) {
      var x = ((t * 18 + k * L * 0.32) % (L + 400)) - 200, y = H * (0.2 + 0.2 * k) + Math.sin(t * 0.2 + k) * 20, r = Math.min(L, H) * (0.35 + k * 0.05);
      var gr = g.createRadialGradient(x, y, r * 0.1, x, y, r); gr.addColorStop(0, 'rgba(20,45,80,.20)'); gr.addColorStop(1, 'rgba(20,45,80,0)');
      g.save(); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * 1.5, r * 0.8, 0, 0, 7); g.fill(); g.restore();
    }
  }
  function papillons(g, t, z, n) {
    n = n || 4; var C = ['#ffc53d', '#ff7aa8', '#fff', '#7ad0ff'];
    for (var b = 0; b < n; b++) {
      var x = z.x + z.l * (0.5 + 0.42 * Math.sin(t * 0.37 + b * 1.9)), y = z.y + z.h * (0.45 + 0.35 * Math.sin(t * 0.53 + b * 2.7)), fl = Math.abs(Math.sin(t * 14 + b)) * 6 + 1;
      g.fillStyle = C[b % 4]; g.strokeStyle = '#16315f'; g.lineWidth = 1; g.beginPath(); g.ellipse(x - fl * 0.7, y, fl, 5, 0.4, 0, 7); g.ellipse(x + fl * 0.7, y, fl, 5, -0.4, 0, 7); g.fill(); g.stroke();
    }
  }
  function pailleEnQueue(g, t, x, y, u) {
    u = u || 1; g.save(); g.translate(x, y); g.scale(u, u);
    g.strokeStyle = '#e0243a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-9, 1); g.lineTo(-30, 9); g.stroke();
    g.fillStyle = '#fff'; g.strokeStyle = '#16315f'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(0, 0, 12, 4.2, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-3, 0); g.lineTo(-1, -11 + Math.sin(t * 9) * 3); g.lineTo(6, -1); g.fill(); g.restore();
  }
  function masquerSous(canvas, ouvert) { if (canvas && canvas.style) canvas.style.visibility = ouvert ? 'hidden' : ''; }

  var SAVOIR = {
    sujet: 'plaisir de jeu', version: '1.0', date: '2026-12-06', moduleNom: 'kwelafe-fx-plaisir.js',
    resume: 'Les réflexes qui font passer un jeu de 37 à 99/100 au Maître de jeu : réponse à chaque toucher, petites victoires, décor vivant, objectif visible.',
    sources: [
      { titre: 'Maître de jeu d\'iakwfx (maitre.js), 11 composantes sur 100 points', url: 'iakwfx/maitre.js', apport: 'réactivité 20, latence 5, rythme des récompenses 15, imprévu 5, temps morts 10, séries 10, objectif visible 10, variété 10, décor vivant 5, douceur 5, démarrage 5' },
      { titre: 'La ferme des écoles : rapports mesurés', url: 'certification/iakwfx-ferme-des-ecoles-paysage.txt', apport: '37 avant, 99 paysage, 97 portrait après, partie jouée 75 s dans Chromium (pas sur iPhone)' }
    ],
    types: Object.keys(MOMENTS).map(function (k) { return { id: k, nom: k, regle: MOMENTS[k].evenement + ' + ' + MOMENTS[k].effet }; }),
    regles: [
      'Chaque toucher reçoit une réponse visible dans les 100 ms (éclat KwFX) : sans cela 42 % des touchers restaient muets et la note de réactivité tombait à 3,7/20.',
      'Viser 14 récompenses par minute ou plus : célébrer le semis, chaque étape de croissance et chaque livraison, pas seulement la récolte finale (5,5 par minute avant, plus de 14 après).',
      'La première récompense doit arriver en moins de 10 s : le premier geste utile est déjà une petite victoire.',
      'Aucun silence de plus de 3 s pendant que le joueur joue : une étape de croissance, un effet de décor ou un message doux comble l\'attente.',
      'Au moins 8 sortes d\'effets différents dans une partie (pétales, feuilles, anneaux, éclats, étoiles, confettis, bulles, pluie…).',
      'Décor vivant sur l\'écran que le joueur voit vraiment : reflets, ombres de nuages, papillons, oiseau. Un écran plein qui recouvre la carte doit la cacher (masquerSous), sinon la mesure regarde un canvas figé.',
      'Objectif et progression repérables à l\'écran (classes ou ids « objectif », « progress »).',
      'Aucune récompense cachée : les effets viennent de gestes réels, rien ne rapporte de points en secret.'
    ],
    pieges: [
      'Un effet sans geste du joueur (réclame, gain caché, minuteur) fait monter la note mais trahit la règle Kwélafé : ne jamais en ajouter.',
      'Mesure faite par script dans Chromium sur ordinateur : elle ne remplace ni un vrai joueur ni un test sur iPhone et iPad.',
      'Trop d\'événements « bonne » en rafale saturent les sons : un seul événement par geste.'
    ]
  };
  var API = { version: '1.0', RECOMPENSES: RECOMPENSES, MOMENTS: MOMENTS, echoToucher: echoToucher, celebrer: celebrer, refletsMer: refletsMer, ombresNuages: ombresNuages,
    papillons: papillons, pailleEnQueue: pailleEnQueue, masquerSous: masquerSous, savoir: SAVOIR };
  global.KwFX_PLAISIR = API;
  if (global.KwFX_SAVOIRS && typeof global.KwFX_SAVOIRS.ajouter === 'function') global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
