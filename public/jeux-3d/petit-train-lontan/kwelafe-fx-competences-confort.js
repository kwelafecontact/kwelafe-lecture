/*! KwFX Compétences, lot 2 : confort et accessibilité (20 compétences). Kwélafé Production · kwelafeproduction.com */
(function (g) {
  'use strict';
  var C = g.KwFX_COMPETENCES; if (!C) throw new Error('Charger kwelafe-fx-competences.js avant ce lot.');
  var F = 'confort';
  function borne(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function hex(c) {
    var s = String(c).replace('#', ''); if (s.length === 3) s = s.replace(/(.)/g, '$1$1');
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  }
  function lin(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function delin(v) { v = v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; return Math.round(borne(v, 0, 1) * 255); }
  function lum(rgb) { return 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]); }
  var DALTO = {
    protanopie: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
    deuteranopie: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
    tritanopie: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]]
  };
  var SONS = { tonnerre: '[tonnerre au loin]', pluie: '[pluie sur les feuilles]', vent: '[le vent souffle]', vague: '[vagues sur le récif]', oiseau: '[chant d\'oiseau]', bonne: '[petit son joyeux]', erreur: '[son doux]', victoire: '[fanfare joyeuse]', pas: '[bruit de pas]', moteur: '[moteur qui ronronne]', cloche: '[cloche]', feu: '[crépitement du feu]', eau: '[eau qui coule]', volcan: '[grondement du volcan]' };
  var VIBRATIONS = { leger: [10], doux: [20], bravo: [15, 40, 15], pose: [12, 30, 12, 30, 12] };

  C.ajouter([
    { id: 'taille-texte-fluide', famille: F, titre: 'Taille du texte selon l\'écran', quand: 'Un texte de jeu lisible aussi bien sur un petit iPhone que sur un iPad.',
      resume: 'tailleTexte(largeur, hauteur, base) renvoie une taille en pixels : base (16 par défaut) agrandie selon le petit côté de l\'écran (390 px = taille de base), entre 16 et 28 px.',
      appliquer: function (L, H, base) { base = base || 16; return Math.round(borne(base * Math.sqrt(Math.min(L, H) / 390), 16, 28)); } },
    { id: 'contraste-wcag', famille: F, titre: 'Contraste des couleurs (WCAG)', quand: 'Vérifier qu\'un texte reste lisible sur son fond, par exemple sur une photo ou un dégradé.',
      resume: 'contraste(couleurTexte, couleurFond) avec des couleurs "#rrggbb" renvoie { ratio, AA, AAGrandTexte, AAA } : AA si le ratio vaut au moins 4,5 ; grand texte 3 ; AAA 7.',
      appliquer: function (a, b) {
        var la = lum(hex(a)), lb = lum(hex(b)), r = (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
        return { ratio: Math.round(r * 100) / 100, AA: r >= 4.5, AAGrandTexte: r >= 3, AAA: r >= 7 };
      } },
    { id: 'simulation-daltonisme', famille: F, titre: 'Voir comme une personne daltonienne', quand: 'Tester qu\'un jeu ne repose pas sur la seule différence rouge et vert.',
      resume: 'simulerDaltonisme("#rrggbb", type) avec type protanopie, deuteranopie ou tritanopie renvoie la couleur perçue "#rrggbb" (matrices de Machado, 2009, en lumière linéaire).',
      appliquer: function (couleur, type) {
        var M = DALTO[type]; if (!M) throw new Error('type inconnu : ' + type);
        var c = hex(couleur).map(lin), o = M.map(function (r) { return delin(r[0] * c[0] + r[1] * c[1] + r[2] * c[2]); });
        return '#' + o.map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join('');
      } },
    { id: 'cible-tactile', famille: F, titre: 'Zone tactile assez grande', quand: 'Un petit bouton ou une petite plante difficile à toucher avec un doigt d\'enfant.',
      resume: 'cibleTactile({ x, y, l, h }, min) renvoie le même rectangle agrandi autour de son centre pour mesurer au moins min pixels (44 par défaut) dans chaque sens.',
      appliquer: function (r, min) {
        min = min || 44; var l = Math.max(r.l, min), h = Math.max(r.h, min);
        return { x: r.x - (l - r.l) / 2, y: r.y - (h - r.h) / 2, l: l, h: h };
      } },
    { id: 'zone-sure', famille: F, titre: 'Zone sûre loin des bords', quand: 'Boutons et étoiles à garder éloignés des bords (sinon Apple Books tourne la page).',
      resume: 'z = appliquer(largeur, hauteur, marge) (24 px par défaut) renvoie { zone, contient(rect), ramener(rect) } : contient dit si un rectangle { x, y, l, h } est entièrement dans la zone, ramener le déplace pour qu\'il y entre.',
      appliquer: function (L, H, marge) {
        marge = marge == null ? 24 : marge; var z = { x: marge, y: marge, l: Math.max(0, L - 2 * marge), h: Math.max(0, H - 2 * marge) };
        return { zone: z,
          contient: function (r) { return r.x >= z.x && r.y >= z.y && r.x + r.l <= z.x + z.l && r.y + r.h <= z.y + z.h; },
          ramener: function (r) { return { x: borne(r.x, z.x, Math.max(z.x, z.x + z.l - r.l)), y: borne(r.y, z.y, Math.max(z.y, z.y + z.h - r.h)), l: r.l, h: r.h }; } };
      } },
    { id: 'detecteur-chevauchement', famille: F, titre: 'Détecteur d\'éléments qui se chevauchent', quand: 'Avant de livrer un écran : aucun texte, bouton ou image ne doit en recouvrir un autre.',
      resume: 'chevauchements(rects, seuil) avec rects [{ id, x, y, l, h }] renvoie [{ a, b, aire }] pour chaque paire qui se recouvre sur plus de seuil pixels carrés (1 par défaut).',
      appliquer: function (rects, seuil) {
        seuil = seuil == null ? 1 : seuil; var out = [], i, j;
        for (i = 0; i < rects.length; i++) for (j = i + 1; j < rects.length; j++) {
          var a = rects[i], b = rects[j], w = Math.min(a.x + a.l, b.x + b.l) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          if (w > 0 && h > 0 && w * h > seuil) out.push({ a: a.id, b: b.id, aire: w * h });
        }
        return out;
      } },
    { id: 'orientation-ecran', famille: F, titre: 'Paysage, portrait ou carré', quand: 'Choisir la bonne mise en page quand on tourne l\'appareil.',
      resume: 'orientation(largeur, hauteur) renvoie "paysage" si largeur/hauteur dépasse 1,1, "portrait" sous 0,9, sinon "carre".',
      appliquer: function (L, H) { var r = L / H; return r > 1.1 ? 'paysage' : r < 0.9 ? 'portrait' : 'carre'; } },
    { id: 'pause-onglet-cache', famille: F, titre: 'Pause quand l\'onglet est caché', quand: 'Le joueur change d\'application : le jeu se met en pause tout seul et reprend au retour.',
      resume: 'stop = surVisibilite(document, onPause, onReprise) ; appeler stop() pour arrêter d\'écouter.',
      appliquer: function (doc, onPause, onReprise) {
        function f() { if (doc.hidden) onPause(); else onReprise(); }
        doc.addEventListener('visibilitychange', f); return function () { doc.removeEventListener('visibilitychange', f); };
      } },
    { id: 'mode-economie', famille: F, titre: 'Mode économie d\'énergie', quand: 'Batterie faible ou données limitées : alléger les effets sans abîmer le jeu.',
      resume: 'modeEconomie({ niveau 0 à 1, charge, economieDonnees }) renvoie "normal", "sobre" ou "minimal". Minimal sous 20 % hors charge, sobre sous 40 % hors charge ou avec économie de données.',
      appliquer: function (o) { o = o || {}; var bas = o.niveau != null && !o.charge; return bas && o.niveau < 0.2 ? 'minimal' : (bas && o.niveau < 0.4) || o.economieDonnees ? 'sobre' : 'normal'; } },
    { id: 'sous-titres-des-sons', famille: F, titre: 'Sous-titres pour les sons', quand: 'Rendre le jeu compréhensible sans le son (sourd, malentendant, lieu silencieux).',
      resume: 'sousTitre(idDuSon) renvoie un texte entre crochets, par exemple "[tonnerre au loin]". Un son inconnu donne "[son : nom]". Sons connus : tonnerre, pluie, vent, vague, oiseau, bonne, erreur, victoire, pas, moteur, cloche, feu, eau, volcan.',
      appliquer: function (id) { return SONS[id] || '[son : ' + id + ']'; } },
    { id: 'vibration-douce', famille: F, titre: 'Petites vibrations douces', quand: 'Confirmer un geste par le toucher, jamais de façon agressive.',
      resume: 'vibrer(navigator, nom) avec nom leger, doux, bravo ou pose ; renvoie true si la vibration a été envoyée, false si l\'appareil ne sait pas vibrer (iPhone par exemple).',
      appliquer: function (nav, nom) { var p = VIBRATIONS[nom]; if (!p || !nav || typeof nav.vibrate !== 'function') return false; try { return !!nav.vibrate(p); } catch (e) { return false; } } },
    { id: 'duree-de-lecture', famille: F, titre: 'Temps pour lire un message', quand: 'Laisser un message à l\'écran juste assez longtemps pour le lire, sans le retirer trop vite.',
      resume: 'dureeLecture(texte, motsParMinute) renvoie une durée en millisecondes (120 mots par minute par défaut, pour un jeune lecteur), au moins 1500.',
      appliquer: function (texte, mpm) { var n = (String(texte).match(/\S+/g) || []).length; return Math.max(1500, Math.round(n * 60000 / (mpm || 120))); } },
    { id: 'miroir-gaucher', famille: F, titre: 'Interface pour gauchers', quand: 'Placer les commandes du côté de la main qui joue.',
      resume: 'miroirX(x, largeurEcran, gaucher) renvoie x inchangé pour un droitier et largeurEcran - x pour un gaucher (pour un rectangle, appliquer au bord et retrancher sa largeur).',
      appliquer: function (x, L, gaucher) { return gaucher ? L - x : x; } },
    { id: 'anti-double-toucher', famille: F, titre: 'Éviter les doubles touchers par erreur', quand: 'Un petit doigt qui tape deux fois : ne compter qu\'un seul geste.',
      resume: 'a = appliquer(delaiEnMs) (250 par défaut) ; a.autoriser(tempsEnMs) renvoie true pour le premier toucher puis false tant que le délai n\'est pas passé.',
      appliquer: function (delai) { delai = delai == null ? 250 : delai; var dernier = -Infinity; return { autoriser: function (t) { if (t - dernier >= delai) { dernier = t; return true; } return false; } }; } },
    { id: 'historique-annuler', famille: F, titre: 'Annuler et refaire', quand: 'Un jeu de construction ou de placement où l\'on peut se tromper sans conséquence.',
      resume: 'h = appliquer(max) (50 par défaut) ; h.faire(etat), h.annuler(), h.refaire() renvoient l\'état courant (ou null s\'il n\'y a plus rien à annuler ou refaire) ; h.peutAnnuler(), h.peutRefaire().',
      appliquer: function (max) {
        max = max || 50; var pile = [], i = -1;
        return {
          faire: function (e) { pile = pile.slice(0, i + 1); pile.push(e); if (pile.length > max) pile.shift(); i = pile.length - 1; return e; },
          annuler: function () { if (i <= 0) return null; i--; return pile[i]; },
          refaire: function () { if (i >= pile.length - 1) return null; i++; return pile[i]; },
          peutAnnuler: function () { return i > 0; }, peutRefaire: function () { return i < pile.length - 1; }
        };
      } },
    { id: 'action-annulable', famille: F, titre: 'Action qu\'on peut annuler pendant un instant', quand: 'Remplacer une fenêtre « Êtes-vous sûr ? » par un geste doux : l\'action part après quelques secondes sauf annulation.',
      resume: 'a = differer(action, delaiMs, minuteur) ; a.annuler() empêche l\'action ; a.etat() vaut "attente", "fait" ou "annule". minuteur facultatif : { set, clear } (setTimeout et clearTimeout par défaut).',
      appliquer: function (action, ms, minuteur) {
        var m = minuteur || { set: setTimeout, clear: clearTimeout }, etat = 'attente', id = m.set(function () { if (etat === 'attente') { etat = 'fait'; action(); } }, ms);
        return { annuler: function () { if (etat === 'attente') { etat = 'annule'; m.clear(id); } return etat === 'annule'; }, etat: function () { return etat; } };
      } },
    { id: 'pause-douce', famille: F, titre: 'Suggestion de pause, sans pression', quand: 'Après une longue session : proposer une pause gentiment, sans jamais bloquer le jeu.',
      resume: 'p = appliquer(seuilEnMs) (20 minutes par défaut) ; p.verifier(dureeDeSessionEnMs) renvoie { suggerer, message }. La suggestion n\'apparaît qu\'une fois par tranche de durée et ne bloque rien.',
      appliquer: function (seuil) {
        seuil = seuil || 20 * 60000; var derniere = 0;
        return { verifier: function (duree) {
          var tranche = Math.floor(duree / seuil);
          if (tranche > derniere) { derniere = tranche; return { suggerer: true, message: 'Tu joues depuis un moment. Une petite pause pour boire de l\'eau et regarder au loin ?' }; }
          return { suggerer: false, message: '' };
        } };
      } },
    { id: 'zone-du-pouce', famille: F, titre: 'Zone atteignable au pouce', quand: 'Jouer d\'une seule main sur téléphone : garder les commandes importantes dans la zone facile.',
      resume: 'zonePouce(largeur, hauteur, gaucher) renvoie un rectangle { x, y, l, h } : le bas de l\'écran (55 % de la hauteur) et 85 % de la largeur, du côté de la main. Repère approximatif.',
      appliquer: function (L, H, gaucher) { var l = L * 0.85; return { x: gaucher ? 0 : L - l, y: H * 0.45, l: l, h: H * 0.55 }; } },
    { id: 'format-francais', famille: F, titre: 'Nombres et durées à la française', quand: 'Afficher 12 500,5 et « 1 min 05 s » plutôt que 12,500.5.',
      resume: 'formatFR(valeur, type, decimales) : type "nombre" donne "12 500,5" (espace fine insécable, virgule) ; type "duree" (valeur en ms) donne "1 min 05 s" ou "12 s".',
      appliquer: function (v, type, dec) {
        if (type === 'duree') { var s = Math.round(v / 1000), m = Math.floor(s / 60), r = s % 60; return m ? m + ' min ' + (r < 10 ? '0' : '') + r + ' s' : r + ' s'; }
        var d = dec == null ? 0 : dec, t = Math.abs(v).toFixed(d).split('.'), ent = t[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
        return (v < 0 ? '-' : '') + ent + (t[1] ? ',' + t[1] : '');
      } },
    { id: 'annonce-lecteur-ecran', famille: F, titre: 'Annonce pour lecteur d\'écran', quand: 'Dire à voix du lecteur d\'écran ce qui change dans le jeu (score, niveau, résultat).',
      resume: 'annoncer(document, texte) écrit le texte dans une zone invisible role="status" (aria-live="polite") créée au besoin, que VoiceOver lit à voix haute. Ce n\'est pas une voix du jeu : c\'est celle de l\'appareil de la personne.',
      appliquer: function (doc, texte) {
        var el = doc.getElementById('kw-annonce');
        if (!el) { el = doc.createElement('div'); el.id = 'kw-annonce'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); el.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap'; (doc.body || doc.documentElement).appendChild(el); }
        el.textContent = String(texte); return el;
      } }
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
