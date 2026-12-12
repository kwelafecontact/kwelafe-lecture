/*!
 * KwFX Crise v1.0 « Kaz la préfecture » : ce que « Préfecture Péi » a appris sur la carte vue du dessus, les missions de répartition et les phases d'alerte
 * Kwélafé Production · kwelafeproduction.com
 *
 * Module de KwFX, né de « Préfecture Péi : cyclone sur l'île » (7 décembre 2026). Aucune dépendance, canvas 2D.
 *
 *   KwFX_CRISE.placerEtiquettes(g, items, opts)       // étiquettes sans chevauchement : items [{ x, y, txt, col, prio, r }] ; renvoie le nombre dessiné
 *   KwFX_CRISE.vehicule2D(g, kind, s, opts)           // car ('bus') ou camion ('truck') vu du dessus, centré en (0,0), pointe vers le haut
 *   KwFX_CRISE.ventEau(g, t, L, H, o)                 // vent (traînées, feuilles) et eau (ondes sur les points inondés) ; o = { vent 0..1, pluie 0..1, dpr, eau: [{x,y,r}] }
 *   KwFX_CRISE.guide(etapes)                          // tutoriel guidé : { courant(), avance(), fini() } ; étape = { id, texte, fait: function () { return bool } }
 *   KwFX_CRISE.PHASES                                 // les phases d'alerte (pré-alerte, orange, rouge, violette, sauvegarde) : nom, couleur, voile, vent, pluie
 *   KwFX_CRISE.savoir                                 // tout ce que KwFX sait là-dessus (aussi dans KwFX.iakwfx.savoirs)
 */
(function (global) {
  'use strict';
  var PHASES = {
    pre: { nom: 'Pré-alerte cyclonique', col: '#7fc7ff', voile: 0, vent: 0.1, pluie: 0 },
    orange: { nom: 'Alerte orange', col: '#ff9a3c', voile: 0.12, vent: 0.35, pluie: 0.2 },
    rouge: { nom: 'Alerte rouge', col: '#ff4a5c', voile: 0.3, vent: 0.75, pluie: 0.8 },
    violette: { nom: 'Alerte violette', col: '#b57cff', voile: 0.3, vent: 1, pluie: 1 },
    sauv: { nom: 'Sauvegarde', col: '#6ee0a0', voile: 0.05, vent: 0.2, pluie: 0.1 }
  };
  function chevauche(a, b, m) { return !(a.x + a.w + m <= b.x || b.x + b.w + m <= a.x || a.y + a.h + m <= b.y || b.y + b.h + m <= a.y); }
  // Étiquettes : on essaie dessous, dessus, à droite, à gauche ; on saute celles qui ne trouvent aucune place (les plus importantes passent d'abord).
  function placerEtiquettes(g, items, o) {
    o = o || {}; var dpr = o.dpr || 1, fs = o.fs || Math.round(11.5 * dpr), marge = (o.marge == null ? 3 : o.marge) * dpr, L = o.L || 1e9, H = o.H || 1e9;
    var occupe = (o.obstacles || []).map(function (r) { return { x: r.x, y: r.y, w: r.w, h: r.h }; }), n = 0;
    g.save(); g.font = '700 ' + fs + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    items.slice().sort(function (a, b) { return (b.prio || 0) - (a.prio || 0); }).forEach(function (it) {
      var w = g.measureText(it.txt).width + 12 * dpr, h = fs + 8 * dpr, r = it.r || 0, e = 4 * dpr;
      var essais = [[it.x - w / 2, it.y + r + e], [it.x - w / 2, it.y - r - e - h], [it.x + r + e, it.y - h / 2], [it.x - r - e - w, it.y - h / 2],
        [it.x - w / 2, it.y + r + e + h + 2 * dpr], [it.x - w / 2, it.y - r - e - 2 * h - 2 * dpr]];
      for (var i = 0; i < essais.length; i++) {
        var c = { x: essais[i][0], y: essais[i][1], w: w, h: h };
        if (c.x < 2 || c.y < 2 || c.x + w > L - 2 || c.y + h > H - 2) continue;
        if (occupe.some(function (q) { return chevauche(c, q, marge); })) continue;
        occupe.push(c); n++;
        g.fillStyle = 'rgba(8,28,44,.88)'; g.beginPath(); if (g.roundRect) g.roundRect(c.x, c.y, w, h, h / 2); else g.rect(c.x, c.y, w, h); g.fill();
        g.lineWidth = 2 * dpr; g.strokeStyle = it.col || '#fff'; g.stroke(); g.fillStyle = '#fff'; g.fillText(it.txt, c.x + w / 2, c.y + h / 2 + 0.5 * dpr);
        break;
      }
    });
    g.restore(); return n;
  }
  function rect(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  // Véhicules vus du dessus : pointe vers le haut, s = largeur de base.
  function vehicule2D(g, kind, s, o) {
    o = o || {}; var dpr = o.dpr || 1; g.save();
    g.fillStyle = 'rgba(0,0,0,.28)'; rect(g, -s * 0.42, -s * 0.9, s * 0.95, s * 2.0, s * 0.14); g.fill();
    if (kind === 'bus') {
      g.fillStyle = '#ffcf2a'; g.strokeStyle = '#fff'; g.lineWidth = 2 * dpr; rect(g, -s * 0.45, -s * 1.0, s * 0.9, s * 2.0, s * 0.16); g.fill(); g.stroke();
      g.fillStyle = '#27455f'; rect(g, -s * 0.34, -s * 0.92, s * 0.68, s * 0.2, s * 0.05); g.fill();
      for (var i = 0; i < 4; i++) { rect(g, -s * 0.34, -s * 0.55 + i * s * 0.36, s * 0.68, s * 0.24, s * 0.04); g.fill(); }
      g.fillStyle = '#e8442f'; g.fillRect(-s * 0.45, -s * 0.06, s * 0.9, s * 0.07);
      g.fillStyle = '#222'; [[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]].forEach(function (p) { g.fillRect(p[0] * s * 0.5 - s * 0.05, p[1] * s - s * 0.12, s * 0.1, s * 0.24); });
    } else {
      g.fillStyle = '#f2f2f2'; g.strokeStyle = '#fff'; g.lineWidth = 2 * dpr; rect(g, -s * 0.42, -s * 1.0, s * 0.84, s * 0.62, s * 0.12); g.fill(); g.stroke();
      g.fillStyle = '#27455f'; rect(g, -s * 0.32, -s * 0.94, s * 0.64, s * 0.2, s * 0.05); g.fill();
      g.fillStyle = '#2a7fb5'; rect(g, -s * 0.46, -s * 0.34, s * 0.92, s * 1.34, s * 0.1); g.fill(); g.stroke();
      g.fillStyle = '#7fc7ff'; g.fillRect(-s * 0.3, -s * 0.2, s * 0.6, s * 0.1); g.fillStyle = '#ffd35c'; g.fillRect(-s * 0.3, s * 0.05, s * 0.28, s * 0.28); g.fillRect(s * 0.02, s * 0.05, s * 0.28, s * 0.28);
      g.fillStyle = '#222'; [[-1, -0.7], [1, -0.7], [-1, 0.6], [1, 0.6]].forEach(function (p) { g.fillRect(p[0] * s * 0.5 - s * 0.05, p[1] * s - s * 0.12, s * 0.1, s * 0.24); });
    }
    g.restore();
  }
  // Vent : traînées inclinées + feuilles qui tournoient ; eau : ondes qui s'élargissent sur les points inondés.
  function ventEau(g, t, L, H, o) {
    o = o || {}; var dpr = o.dpr || 1, v = o.vent || 0, p = o.pluie || 0; g.save();
    if (v > 0.05) {
      var n = Math.round(10 + 40 * v); g.strokeStyle = 'rgba(235,245,255,' + (0.1 + 0.2 * v) + ')'; g.lineWidth = 1.2 * dpr; g.beginPath();
      for (var i = 0; i < n; i++) { var sp = 260 + 700 * v, a = (i * 131.7 + t * sp) % (L + 120) - 60, b = (i * 71.3 + Math.sin(t * 1.3 + i) * 12) % H; g.moveTo(a, b); g.lineTo(a - (14 + 30 * v) * dpr, b + 2 * dpr * Math.sin(t * 3 + i)); }
      g.stroke();
      var nf = Math.round(3 + 12 * v); for (var j = 0; j < nf; j++) {
        var fx = (j * 211.3 + t * (160 + 520 * v)) % (L + 80) - 40, fy = (j * 97.1 + 40 * Math.sin(t * 2 + j * 1.7)) % H, ang = t * 6 + j;
        g.save(); g.translate(fx, fy); g.rotate(ang); g.fillStyle = j % 3 ? 'rgba(80,170,90,.7)' : 'rgba(210,150,60,.7)'; g.beginPath(); g.ellipse(0, 0, 5 * dpr, 2.2 * dpr, 0, 0, 7); g.fill(); g.restore();
      }
    }
    if (p > 0.05) {
      g.strokeStyle = 'rgba(200,225,255,' + (0.18 + 0.2 * p) + ')'; g.lineWidth = 1.1 * dpr; g.beginPath();
      for (var k = 0; k < Math.round(70 * p); k++) { var a2 = (k * 97.3 + t * 620) % L, b2 = (k * 53.1 + t * 900) % H; g.moveTo(a2, b2); g.lineTo(a2 - 6 * dpr, b2 + 16 * dpr); } g.stroke();
    }
    (o.eau || []).forEach(function (e, idx) {
      for (var m = 0; m < 3; m++) { var ph = ((t * 0.7 + m / 3 + idx * 0.21) % 1), r = (e.r || 14 * dpr) * (0.5 + 1.6 * ph);
        g.strokeStyle = 'rgba(120,200,255,' + (0.55 * (1 - ph)) + ')'; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(e.x, e.y, r, 0, 7); g.stroke(); }
    });
    g.restore();
  }
  function guide(etapes) {
    var i = 0;
    return {
      courant: function () { while (i < etapes.length && etapes[i].fait()) i++; return i < etapes.length ? etapes[i] : null; },
      avance: function () { i = Math.min(etapes.length, i + 1); return this.courant(); },
      fini: function () { return this.courant() === null; }
    };
  }
  var SAVOIR = {
    sujet: 'gestion de crise cartographique', version: '1.0', date: '2026-12-07', moduleNom: 'KwFX_CRISE',
    resume: 'Carte vue du dessus : étiquettes sans chevauchement, cars et camions lisibles, vent et eau, tutoriel guidé, phases d\'alerte cyclonique et quiz par phase.',
    sources: [
      { titre: 'Préfecture Péi : cyclone sur l\'île (jeu)', url: 'documentation/KWFX-CRISE.md', apport: 'caméra du dessus, missions de répartition (cars, camions, dépôts), phases d\'alerte, 150 questions, 12 niveaux' },
      { titre: 'Météo-France La Réunion : vigilance cyclonique', url: 'https://meteofrance.re', apport: 'vocabulaire et ordre des phases : pré-alerte, orange, rouge, violette, sauvegarde' }
    ],
    types: Object.keys(PHASES).map(function (k) { return { id: k, nom: PHASES[k].nom, regle: 'vent ' + PHASES[k].vent + ', pluie ' + PHASES[k].pluie }; }),
    regles: [
      'Une carte dense reste lisible si les étiquettes se placent par priorité (mission en cours, point actif d\'abord) et sautent leur place quand rien n\'est libre : jamais deux étiquettes l\'une sur l\'autre.',
      'Les points (pastilles) comptent comme obstacles pour les étiquettes : on essaie dessous, dessus, à droite, à gauche.',
      'Un véhicule vu du dessus se reconnaît à sa silhouette (car long à fenêtres, camion à cabine et caisse), pas seulement à sa couleur.',
      'Le vent et l\'eau suivent la phase d\'alerte : plus l\'alerte monte, plus les traînées, les feuilles et la pluie sont denses.',
      'Premier niveau : un tutoriel guidé en 4 gestes (toucher une école, choisir un car, suivre le car, répondre à une question), qui disparaît dès que le geste est fait.',
      'Le tutoriel ne bloque jamais la partie et ne donne aucune récompense cachée.',
      'Les phases d\'alerte durent chacune assez longtemps pour une question de savoir ; le quiz s\'arrête quand le joueur agit (pas de question pendant une feuille de choix).'
    ],
    pieges: [
      'Les étiquettes placées sans test de collision se recouvrent dès que deux points sont proches au zoom d\'une grande ville.',
      'Un tutoriel en texte long est ignoré : une phrase, un geste.',
      'Mesuré dans Chromium (SwiftShader) seulement : à confirmer sur iPhone et iPad.'
    ]
  };
  var API = { version: '1.0', PHASES: PHASES, placerEtiquettes: placerEtiquettes, vehicule2D: vehicule2D, ventEau: ventEau, guide: guide, savoir: SAVOIR };
  global.KwFX_CRISE = API;
  if (global.KwFX_SAVOIRS && typeof global.KwFX_SAVOIRS.ajouter === 'function') global.KwFX_SAVOIRS.ajouter(SAVOIR, API);
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
