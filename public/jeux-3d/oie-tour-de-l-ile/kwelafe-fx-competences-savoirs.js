/*! KwFX Compétences, lot 6 : savoirs venus du web (13 compétences, sources citées). Kwélafé Production · kwelafeproduction.com
 * Les sources sont lues seulement : aucun texte ni code n'est copié, chaque compétence est écrite par KwFX.
 * Quand un seuil vient de KwFX et non de la source, la fiche le dit. */
(function (g) {
  'use strict';
  var C = g.KwFX_COMPETENCES; if (!C) throw new Error('Charger kwelafe-fx-competences.js avant ce lot.');
  var F = 'savoirs';
  function borne(v, a, b) { return Math.min(b, Math.max(a, v)); }

  function hash2(i, j, g) { var h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(g | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  function bruit2(x, y, g) {
    var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    var a = hash2(i, j, g), b = hash2(i + 1, j, g), c = hash2(i, j + 1, g), d = hash2(i + 1, j + 1, g);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  var S3 = 'https://discoverthreejs.com/tips-and-tricks/';
  var SRB = 'https://redblobgames.com/articles/noise/introduction.html';
  var SGAG = 'https://gameaccessibilityguidelines.com/basic/';
  var SDC = 'https://metadesignsolutions.com/blog/threejs-performance-optimization-best-practices';

  C.SOURCES[F] = [
    'Discover three.js, conseils de performance : ' + S3 + ' (lecture seule, licence non vérifiée)',
    'Red Blob Games, Noise : ' + SRB + ' (lecture seule ; les formules fBm, terrasses, masque d\'île sont des formules standard, pas tirées de la page)',
    'Game Accessibility Guidelines, niveau basique : ' + SGAG + ' (lecture seule)',
    'MetaDesign Solutions, Three.js performance : ' + SDC + ' (lecture seule)',
    'GameAnalytics, Squeezing more juice out of your game design : https://www.gameanalytics.com/blog/squeezing-more-juice-out-of-your-game-design',
    'Pichlmair et Johansen, Designing Game Feel, a survey : https://arxiv.org/abs/2011.09201',
    'Bellotti et al., Serious games for education : https://hal.archives-ouvertes.fr/hal-00985800/file/BELLOTTI_ET_AL.pdf',
    'Chorianopoulos et Giannakos, Design Principles for Serious Video Games : https://doaj.org/article/7d90cd249c89457caba8df29fd46c41c',
    'Van Eck, Shute et Rieber, Leveling Up : https://myweb.fsu.edu/vshute/pdf/levelingup.pdf',
    'GDC Vault, Empowering the Player (N++) : https://gdcvault.com/play/1023282/Empowering-the-Player-Level-Design',
    'Ressources à copier : Kenney (CC0) https://kenney.nl/ ; Freesound filtré sur CC0 https://freesound.org/ (vérifier la licence de chaque son)'
  ];
  C.REGLES[F] = [
    'Le juice doit faire écho au gameplay de base : pas d\'effet sans raison (GameAnalytics).',
    'Rien n\'apparaît de nulle part : chaque élément entre ou sort avec un mouvement (Game Developer, Slime Road).',
    'Ne jamais transmettre une information essentielle par la couleur seule (Game Accessibility Guidelines).',
    'Les conseils de performance ne sont pas tous vérifiés par leurs auteurs : mesurer sur l\'appareil (KwFX_PERF, ?banc=1).',
    'Pour copier une ressource : domaine public, CC0, ou CC BY avec crédit, sinon relevé seul (iakwfx Références).'
  ];

  C.ajouter([
    { id: 'diagnostic-cpu-gpu', famille: F, source: S3, titre: 'Qui ralentit : le processeur ou la carte graphique ?', quand: 'Un jeu 3D saccade et on ne sait pas où chercher.',
      resume: 'diagnosticCpuGpu(msNormal, msMateriauxSimples) compare le temps d\'une image avec les matériaux du jeu puis avec des matériaux basiques (scene.overrideMaterial = new THREE.MeshBasicMaterial()) et renvoie { limite: "gpu" ou "cpu", conseil }. Le seuil de 30 % de gain est choisi par KwFX ; la méthode vient de Discover three.js.',
      appliquer: function (normal, simple) {
        var gain = normal > 0 ? (normal - simple) / normal : 0;
        return gain >= 0.3
          ? { limite: 'gpu', conseil: 'Alléger les matériaux, les ombres, la résolution ou les passes d\'effets.' }
          : { limite: 'cpu', conseil: 'Réduire les draw calls (instancing), le JavaScript par image et les objets créés dans la boucle.' };
      } },
    { id: 'pixel-ratio-mobile', famille: F, source: S3, titre: 'Limiter la densité de pixels sur téléphone', quand: 'Un jeu WebGL chauffe ou saccade sur un écran très dense.',
      resume: 'pixelRatio(devicePixelRatio, haut) renvoie la densité à donner au moteur : au plus 2 (3 si haut est vrai), jamais moins de 1. Discover three.js conseille de limiter à 2 ou 3 car certains appareils montent à 5.',
      appliquer: function (dpr, haut) { return borne(dpr || 1, 1, haut ? 3 : 2); } },
    { id: 'rendu-a-la-demande', famille: F, source: S3, titre: 'Ne dessiner que quand quelque chose change', quand: 'Un jeu au tour par tour, un puzzle ou une carte : économiser batterie et ventilateur.',
      resume: 'r = appliquer() renvoie { demander(dureeMs, maintenant), doitRendre(maintenant) } : demander marque l\'image comme à refaire, éventuellement pour une durée (animation) ; doitRendre dit s\'il faut dessiner à cet instant.',
      appliquer: function () {
        var sale = true, jusque = 0;
        return {
          demander: function (duree, t) { sale = true; if (duree) jusque = Math.max(jusque, (t || 0) + duree); },
          doitRendre: function (t) { if (sale) { sale = false; return true; } return (t || 0) < jusque; }
        };
      } },
    { id: 'lod-par-distance', famille: F, source: S3, titre: 'Moins de détails quand c\'est loin', quand: 'Plantes, animaux ou maisons en grand nombre : les lointains coûtent moins cher.',
      resume: 'lodParDistance(distance, seuils) avec seuils croissants (par exemple [12, 30]) renvoie { niveau, majTousLesN } : niveau 0 = détaillé ; plus loin, mettre à jour seulement une image sur 2 ou 3, ou passer en billboard (conseil de Discover three.js).',
      appliquer: function (d, seuils) {
        var n = 0; seuils = seuils || [12, 30]; while (n < seuils.length && d >= seuils[n]) n++;
        return { niveau: n, majTousLesN: n === 0 ? 1 : Math.min(3, n + 1) };
      } },
    { id: 'budget-de-draw-calls', famille: F, source: SDC, titre: 'Combien d\'appels de dessin par image ?', quand: 'Vérifier le nombre de draw calls : qu\'une scène 3D reste dans un budget raisonnable pour téléphone.',
      resume: 'budgetDrawCalls(n) renvoie { statut: "excellent" (100 ou moins), "acceptable" (jusqu\'à 500) ou "trop", conseil }. Les seuils viennent de MetaDesign Solutions : moins de 500 en tout cas, idéalement moins de 100.',
      appliquer: function (n) {
        if (n <= 100) return { statut: 'excellent', conseil: 'Rien à faire.' };
        if (n <= 500) return { statut: 'acceptable', conseil: 'Regrouper les objets semblables (instancing, fusion de géométries).' };
        return { statut: 'trop', conseil: 'Instancier, fusionner, ou masquer ce qui est hors champ.' };
      } },
    { id: 'etat-sans-couleur-seule', famille: F, source: SGAG, titre: 'Dire l\'état avec une forme et un mot, pas seulement une couleur', quand: 'Bonne réponse, essai à refaire, attention : utile pour les enfants daltoniens.',
      resume: 'etatLisible("juste" | "presque" | "attention" | "neutre") renvoie { forme, libelle, couleur } : une forme (✓, ~, !), un mot doux et une couleur. Les Game Accessibility Guidelines demandent de ne jamais passer une information essentielle par la couleur seule.',
      appliquer: function (etat) {
        var T = { juste: { forme: '✓', libelle: 'Bravo', couleur: '#2e9e5b' }, presque: { forme: '~', libelle: 'Presque, on réessaie', couleur: '#e0a21b' }, attention: { forme: '!', libelle: 'Attention', couleur: '#d9531e' }, neutre: { forme: '·', libelle: '', couleur: '#5b6b7a' } };
        return T[etat] || T.neutre;
      } },
    { id: 'vitesse-reglable', famille: F, source: SGAG, titre: 'Laisser régler la vitesse du jeu', quand: 'Un jeu d\'action ou de réflexe pour des enfants de tous âges.',
      resume: 'vitesseReglable(dt, vitesse) renvoie le pas de temps ralenti ou accéléré ; la vitesse est bornée de 0,5 à 1,25. Les bornes sont choisies par KwFX ; l\'option elle-même est une directive de base des Game Accessibility Guidelines.',
      appliquer: function (dt, v) { return dt * borne(v == null ? 1 : v, 0.5, 1.25); } },
    { id: 'limite-de-flashs', famille: F, source: SGAG, titre: 'Éviter les éclairs trop rapides', quand: 'Contrôler un effet lumineux (éclair, fête, explosion) avant de le livrer.',
      resume: 'limiteFlashs(horodatagesMs, maxParSeconde) (3 par défaut) renvoie { maxFenetre, ok } : le plus grand nombre d\'éclairs dans une fenêtre glissante d\'une seconde. Les Game Accessibility Guidelines demandent d\'éviter les images clignotantes ; le seuil de 3 par seconde vient de WCAG, pas de cette page.',
      appliquer: function (ts, max) {
        max = max || 3; var t = (ts || []).slice().sort(function (a, b) { return a - b; }), best = 0, i = 0, j;
        for (j = 0; j < t.length; j++) { while (t[j] - t[i] >= 1000) i++; best = Math.max(best, j - i + 1); }
        return { maxFenetre: best, ok: best <= max };
      } },
    { id: 'redistribution-puissance', famille: F, source: SRB, titre: 'Aplatir les plaines, accentuer les sommets', quand: 'Un relief généré trop "bosselé" : on veut de grandes plaines et quelques pitons.',
      resume: 'redistribuer(h, e) avec h de 0 à 1 renvoie h puissance e : e plus grand que 1 creuse les basses valeurs, e plus petit que 1 les remonte. Red Blob Games montre ce remodelage (carré, racine) ; la forme générale h^e est une formule standard.',
      appliquer: function (h, e) { return Math.pow(borne(h, 0, 1), e == null ? 2 : e); } },
    { id: 'terrasses', famille: F, source: SRB, titre: 'Relief en paliers (cultures en terrasses)', quand: 'Un décor de champs en gradins, de rizières ou de marches.',
      resume: 'terrasses(h, n) avec h de 0 à 1 renvoie floor(h × n) / n : n paliers. Formule standard, non tirée de la page de Red Blob Games.',
      appliquer: function (h, n) { n = Math.max(1, Math.floor(n || 4)); return Math.floor(borne(h, 0, 1) * n) / n; } },
    { id: 'masque-d-ile', famille: F, source: SRB, titre: 'Faire de la terre une île', quand: 'Un bruit de relief qui doit retomber dans la mer vers les bords de la carte.',
      resume: 'masqueIle(h, d, k) avec d la distance au centre de 0 (centre) à 1 (bord) renvoie h × (1 − d puissance k), k valant 2 par défaut ; ensuite un seuil sépare la terre de la mer. Formule standard.',
      appliquer: function (h, d, k) { return h * (1 - Math.pow(borne(d, 0, 1), k == null ? 2 : k)); } },
    { id: 'biome-altitude-humidite', famille: F, source: SRB, titre: 'Quel décor selon l\'altitude et l\'humidité ?', quand: 'Choisir plantes et couleurs d\'une zone générée.',
      resume: 'biome(h, m) avec h et m de 0 à 1 renvoie { nom } : sommet rocheux, forêt de brume, lande, forêt humide, prairie, terrain sec, plage. Principe cité par Red Blob Games (altitude et humidité) ; les seuils sont choisis par KwFX. Pour La Réunion, voir aussi etage-selon-altitude.',
      appliquer: function (h, m) {
        h = borne(h, 0, 1); m = borne(m, 0, 1); var nom;
        if (h > 0.8) nom = 'sommet rocheux';
        else if (h > 0.55) nom = m > 0.5 ? 'forêt de brume' : 'lande';
        else if (h > 0.2) nom = m > 0.6 ? 'forêt humide' : (m > 0.3 ? 'prairie' : 'terrain sec');
        else nom = 'plage et littoral';
        return { nom: nom };
      } },
    { id: 'fbm-reglable', famille: F, source: SRB, titre: 'Superposer des bruits avec lacunarité et persistance', quand: 'Régler la finesse d\'un relief ou de nuages : plus ou moins de petits détails.',
      resume: 'fbmReglable(x, y, octaves, lacunarite, persistance, graine) renvoie une valeur de 0 à 1 : somme normalisée de persistance puissance k × bruit(lacunarité puissance k × position). Valeurs usuelles : lacunarité 2, persistance 0,5. Formule standard (Red Blob Games explique les octaves, pas cette écriture).',
      appliquer: function (x, y, oct, lac, per, graine) {
        oct = oct || 4; lac = lac || 2; per = per == null ? 0.5 : per; var s = 0, n = 0, a = 1, f = 1, k;
        for (k = 0; k < oct; k++) { s += a * bruit2(x * f, y * f, (graine || 0) + k); n += a; a *= per; f *= lac; }
        return s / n;
      } }
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
