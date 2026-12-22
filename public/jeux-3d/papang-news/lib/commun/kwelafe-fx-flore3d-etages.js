/*!
 * KwFX Flore 3D « Étages »  v1.0 : les plantes de La Réunion qui manquaient pour garnir tous les étages de l'île
 * Kwélafé Production · kwelafeproduction.com
 *
 * Module de KwFX, né du jeu « Marcher sur l'île » (7 décembre 2026). Il ajoute à kwelafe-fx-flore3d.js (v1.2 ou plus) onze plantes
 * d'avant la colonisation : benjoin, grand natte, bois de nèfles, bois blanc, agarista, mahot, scaevola, branle, ambaville, calumet
 * et une fougère de sol. Même méthode que les autres espèces : tout est fabriqué par le code, aucune image.
 *
 *   <script src="kwelafe-fx-flore3d.js"></script>
 *   <script src="kwelafe-fx-flore3d-etages.js"></script>      (après flore3d)
 *   KwFX_FLORE3D_ETAGES.ids            // les identifiants ajoutés
 *
 * HONNÊTETÉ : ce sont des recettes de FORME (port, taille, teinte du feuillage et de l'écorce), pas des portraits botaniques.
 * Chaque espèce porte `controle: 'general'` : la silhouette suit la fiche (traits visibles) mais n'a pas été comparée côte à côte
 * à des photos. Plusieurs recettes servent à plusieurs plantes proches (bois blanc, bois de rempart, bois de pintade…) : la
 * bibliothèque de flore le note dans la fidélité (0,3 à 0,5). À affiner avec des photos de référence avant tout livre.
 */
(function (global) {
  'use strict';
  var F = global.KwFX_FLORE3D;
  if (!F || !F.ajouter || !F.outils) { if (global.console) console.warn('KwFX flore3d-étages : flore3d v1.2 absent'); return; }
  var O = F.outils, hex = O.hex, add = O.add, norm = O.norm, TAU = O.TAU, PI = O.PI;
  var a = F.ajouter;

  var VAR = {
    limbeBenjoin: ['limbe', { pm: 0.62, pw: 0.95, nerv: 7, lo: 0.1 }],
    limbeNatte: ['limbe', { pm: 0.5, pw: 0.7, nerv: 10, lo: 0.12 }],
    limbeSaule: ['limbe', { pm: 0.5, pw: 0.42, nerv: 7, lo: 0.18 }],
    amasNefles: ['amas', { type: 'compose', n: 13, paires: 4, fl: 24, graine: 41 }],
    amasBranle: ['amas', { type: 'compose', n: 14, paires: 6, fl: 18, graine: 53 }]
  };

  /* arbre à couronne réglé par quelques nombres : ce que les recettes ont en commun */
  function arbre(P) {
    return function (ctx) {
      O.arbreCouronne(ctx, {
        tronc: P.tronc, rayonTronc: P.rayonTronc, tortuTronc: P.tortuTronc == null ? 0.05 : P.tortuTronc, primaires: P.primaires, elevation: P.elevation, longueur: P.longueur,
        rayonPrimaire: 0.55, niveaux: 2, enfants: [3, 3], ouvre: P.ouvre || 0.6, reduit: 0.64, tortu: P.tortu || 0.28, photo: P.photo == null ? 0.08 : P.photo, grav: P.grav == null ? 0.14 : P.grav,
        centreCouronne: P.centre || 0.26, bois: hex(P.bois), bois2: hex(P.bois2 || P.bois),
        feuille: { tex: P.tex, amas: !!P.amas, L: P.L, W: P.W, n: P.n, col: hex(P.col), col2: hex(P.col2), jeune: hex(P.jeune || P.col2), jeunes: P.jeunes || 0.15, courbe: P.courbe == null ? 0.2 : P.courbe, suit: 0.8, haut: 0.1, melN: 0.55, segs: 2 }
      });
    };
  }
  var VIDE = function () { };

  a('benjoin', {
    nom: 'Benjoin', latin: 'Terminalia bentzoë', famille: 'Combrétacées', type: 'arbre endémique des Mascareignes', H: 11, origine: 'Endémique des Mascareignes', controle: 'general', creole: 'Benjoin',
    fiche: 'Arbre de la forêt semi-sèche et de la savane à lataniers : couronne large, étalée, feuilles groupées au bout des rameaux, écorce grise craquelée.',
    construire: arbre({ tronc: 0.4, rayonTronc: 0.045, primaires: 5, elevation: 0.32, longueur: 0.55, ouvre: 0.7, centre: 0.2, bois: '#6e665a', bois2: '#8a8070', tex: 'limbeBenjoin', amas: true, L: 1.5, W: 1.2, n: 16, col: '#55904a', col2: '#86b45e', jeune: '#b4cf78', jeunes: 0.2 }),
    decor: VIDE
  }, VAR);
  a('grandnatte', {
    nom: 'Grand natte', latin: 'Mimusops balata', famille: 'Sapotacées', type: 'grand arbre de forêt humide', H: 20, origine: 'Endémique des Mascareignes', controle: 'general', creole: 'Grand natte',
    fiche: 'Grand arbre des forêts humides de basse et moyenne altitude : fût droit et haut, couronne dense et sombre, feuilles luisantes allongées.',
    construire: arbre({ tronc: 0.55, rayonTronc: 0.04, primaires: 6, elevation: 0.85, longueur: 0.34, ouvre: 0.55, centre: 0.28, bois: '#5a4638', bois2: '#7a6250', tex: 'limbeNatte', amas: false, L: 2.1, W: 1.05, n: 18, col: '#2e6a3c', col2: '#4f9055', jeune: '#9cc070' }),
    decor: VIDE
  }, VAR);
  a('boisdenefles', {
    nom: 'Bois de nèfles', latin: 'Eugenia buxifolia', famille: 'Myrtacées', type: 'petit arbre de forêt semi-sèche', H: 7, origine: 'Endémique de La Réunion', controle: 'general', creole: 'Bois de nèfles',
    fiche: 'Petit arbre à couronne ronde et dense, petites feuilles serrées, écorce claire et lisse qui s\'écaille. Sert aussi de recette de forme aux petits arbres de la forêt semi-sèche (bois de pintade, de prune rat, de quivi, de rongue).',
    construire: arbre({ tronc: 0.34, rayonTronc: 0.04, primaires: 6, elevation: 0.55, longueur: 0.42, ouvre: 0.62, centre: 0.3, bois: '#8a6a52', bois2: '#a98a70', tex: 'amasNefles', amas: true, L: 1.0, W: 1.0, n: 9, col: '#4e8a46', col2: '#7ab05a', jeune: '#c0a058', jeunes: 0.25 }),
    decor: VIDE
  }, VAR);
  a('boisblanc', {
    nom: 'Bois blanc', latin: null, famille: null, type: 'arbre de forêt humide des bas', H: 10, origine: 'Endémique de La Réunion', controle: 'general', creole: 'Bois blanc',
    fiche: 'Recette de forme pour les arbres clairs de la forêt humide de basse altitude (bois blanc, bois de rempart) : écorce pâle, couronne légère, feuilles fines vert clair. Espèce exacte à vérifier.',
    construire: arbre({ tronc: 0.42, rayonTronc: 0.035, primaires: 6, elevation: 0.6, longueur: 0.4, ouvre: 0.6, centre: 0.28, bois: '#b2a794', bois2: '#cfc6b4', tex: 'limbeFin', amas: false, L: 2.0, W: 1.05, n: 16, col: '#5f9a4c', col2: '#92c070', jeune: '#c4dc88' }),
    decor: VIDE
  }, VAR);
  a('agarista', {
    nom: 'Agarista', latin: 'Agarista salicifolia', famille: 'Éricacées', type: 'arbre de forêt humide', H: 12, origine: 'Indigène de La Réunion', controle: 'general', creole: 'Bois de rempart (agarista)',
    fiche: 'Arbre aux feuilles longues et étroites, proches de celles d\'un saule, écorce brun-rouge ; pousses jeunes rougeâtres.',
    construire: arbre({ tronc: 0.4, rayonTronc: 0.036, primaires: 6, elevation: 0.62, longueur: 0.4, ouvre: 0.62, centre: 0.28, bois: '#7a5a48', bois2: '#9a7660', tex: 'limbeSaule', amas: false, L: 2.3, W: 0.82, n: 18, col: '#4c8a48', col2: '#78b05a', jeune: '#c47a5a', jeunes: 0.3 }),
    decor: VIDE
  }, VAR);
  a('mahot', {
    nom: 'Mahot', latin: 'Dombeya spp.', famille: 'Malvacées', type: 'arbre de forêt de montagne', H: 6, origine: 'Endémique de La Réunion', controle: 'general', creole: 'Mahot',
    fiche: 'Petit arbre des forêts de montagne, grandes feuilles en cœur, à fleurs roses ou blanches en boules pendantes (selon l\'espèce, à vérifier).',
    construire: arbre({ tronc: 0.34, rayonTronc: 0.045, primaires: 5, elevation: 0.5, longueur: 0.45, ouvre: 0.66, centre: 0.28, bois: '#6a5a48', bois2: '#8a7860', tex: 'limbeLarge', amas: false, L: 1.7, W: 1.4, n: 14, col: '#4a8a46', col2: '#78b060', jeune: '#b4cc78' }),
    decor: VIDE
  }, VAR);

  /* arbustes d'altitude et du littoral */
  a('scaevola', {
    nom: 'Veloutier', latin: 'Scaevola taccada', famille: 'Goodéniacées', type: 'arbuste du littoral', H: 2.4, origine: 'Indigène de La Réunion', controle: 'general', creole: 'Veloutier',
    fiche: 'Arbuste en dôme des plages, feuilles charnues vert clair regroupées au bout des rameaux, petites fleurs blanches en demi-éventail.',
    construire: arbre({ tronc: 0.16, rayonTronc: 0.05, tortuTronc: 0.08, primaires: 6, elevation: 0.5, longueur: 0.7, ouvre: 0.7, centre: 0.4, grav: 0.2, bois: '#8a7a5e', bois2: '#a89878', tex: 'limbeRonde', amas: true, L: 0.6, W: 0.46, n: 5, col: '#8cc05e', col2: '#b4d880', jeune: '#d0e8a0', jeunes: 0.2 }),
    decor: VIDE
  }, VAR);
  a('branle', {
    nom: 'Branle (bruyère)', latin: 'Erica reunionensis', famille: 'Éricacées', type: 'arbuste de lande d\'altitude', H: 3.4, origine: 'Endémique de La Réunion', controle: 'general', creole: 'Branle vert',
    fiche: 'Arbuste de la lande éricoïde d\'altitude : rameaux nombreux, feuillage fin et serré vert sombre, port rabougri par le vent. Sert aussi de recette de forme au branle filao et au branle blanc.',
    construire: arbre({ tronc: 0.22, rayonTronc: 0.05, tortuTronc: 0.1, primaires: 6, elevation: 0.62, longueur: 0.62, ouvre: 0.62, tortu: 0.34, centre: 0.4, grav: 0.1, bois: '#5a4a3c', bois2: '#7a6a58', tex: 'amasBranle', amas: true, L: 0.6, W: 0.6, n: 6, col: '#3a6a3a', col2: '#5a8a50', jeune: '#8ab070', jeunes: 0.15 }),
    decor: VIDE
  }, VAR);
  a('ambaville', {
    nom: 'Ambaville', latin: null, famille: 'Astéracées', type: 'arbuste de lande d\'altitude', H: 2.6, origine: 'Endémique de La Réunion', controle: 'general', creole: 'Ambaville',
    fiche: 'Arbuste des landes d\'altitude, feuillage petit et gris-vert, port en buisson serré. Espèce exacte à vérifier.',
    construire: arbre({ tronc: 0.2, rayonTronc: 0.045, tortuTronc: 0.1, primaires: 6, elevation: 0.55, longueur: 0.62, ouvre: 0.65, tortu: 0.36, centre: 0.42, grav: 0.1, bois: '#6a5a48', bois2: '#8a7a64', tex: 'limbeFin', amas: false, L: 0.85, W: 0.46, n: 11, col: '#7f9a78', col2: '#a8bea0', jeune: '#c8d8bc', jeunes: 0.2 }),
    decor: VIDE
  }, VAR);

  /* calumet : touffe de bambous qui s'arquent */
  a('calumet', {
    nom: 'Calumet', latin: 'Nastus borbonicus', famille: 'Poacées', type: 'bambou de montagne', H: 6, origine: 'Endémique de La Réunion', controle: 'general', creole: 'Calumet',
    fiche: 'Bambou endémique de la forêt de montagne : touffe de tiges fines qui s\'arquent, avec des bouquets de feuilles étroites au sommet.',
    construire: function (ctx) {
      var R = ctx.R, H = ctx.H, nb = 11 + ctx.q * 3, i, k, G = ctx.geo('ecorce'), Gf = ctx.geo('feuille', 'sabreLisse');
      ctx.centre = [0, H * 0.55, 0];
      for (i = 0; i < nb; i++) {
        var az = i / nb * TAU + R.a(-0.3, 0.3), lean = R.a(0.12, 0.42), h = H * R.a(0.65, 1.0), pts = [], rad = [], n = 7;
        for (k = 0; k <= n; k++) { var t = k / n, bend = lean * h * t * t; pts.push([Math.cos(az) * bend, h * t, Math.sin(az) * bend]); rad.push(H * 0.0065 * (1 - t * 0.5)); }
        O.tube(ctx, G, pts, rad, 5, function (t) { return O.melange(hex('#7a8a3a'), hex('#a8a448'), t); }, { k: H * 0.02 });
        var top = pts[n], j;
        for (j = 0; j < 8; j++) {
          var an = j / 8 * TAU + R.a(0, 1), dir = norm([Math.cos(an) * 0.8, R.a(0.1, 0.7), Math.sin(an) * 0.8]);
          O.lame(ctx, Gf, pts[n - 1 - (j % 2)], dir, H * R.a(0.22, 0.34), H * 0.07, { col: O.bruitCouleur(hex('#6a9a3e'), R, 0.1), col2: hex('#9cc460'), segs: 3, courbe: 0.5, centre: ctx.centre, melangeN: 0.3 });
        }
        ctx.ancres.push({ p: top, d: [0, 1, 0], k: ctx.ancres.length });
      }
    },
    decor: VIDE
  }, VAR);

  /* fougère de sol : rosette de frondes (jeunes fougères, sous-bois humide) */
  a('fougeresol', {
    nom: 'Fougère du sous-bois', latin: null, famille: 'Fougères', type: 'fougère terrestre', H: 0.9, origine: 'Fougères indigènes (espèces à préciser)', controle: 'general', creole: 'Fougère',
    fiche: 'Rosette de frondes finement découpées qui s\'arquent depuis le sol humide ; recette de forme pour les fougères terrestres de la forêt.',
    construire: function (ctx) {
      var H = ctx.H; ctx.centre = [0, H * 0.25, 0];
      O.rosette(ctx, ctx.geo('feuille', 'penneDense'), [0, H * 0.02, 0], 12 + ctx.q * 4, H * 1.0, H * 0.22, { col: hex('#4a9640'), col2: hex('#7cc05a'), elMax: 1.15, elMin: 0.2, courbe: 0.8, pli: 0.25, centre: ctx.centre, melN: 0.3 });
    },
    decor: VIDE
  }, VAR);

  global.KwFX_FLORE3D_ETAGES = { version: '1.0', ids: ['benjoin', 'grandnatte', 'boisdenefles', 'boisblanc', 'agarista', 'mahot', 'scaevola', 'branle', 'ambaville', 'calumet', 'fougeresol'] };
  if (typeof module !== 'undefined' && module.exports) module.exports = global.KwFX_FLORE3D_ETAGES;
})(typeof window !== 'undefined' ? window : this);
