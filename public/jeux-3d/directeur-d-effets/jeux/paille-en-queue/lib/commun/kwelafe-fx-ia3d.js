/*!
 * KwFX ia3D v1.0 : l'intelligence de modélisation 3D du Directeur d'effets (19 décembre 2026)
 * Kwélafé Production · kwelafeproduction.com
 *
 * Décision de KWélafé : une IA nommée ia3D, dans le Directeur d'effets, dont le rôle est de produire des modèles 3D réalistes à partir d'illustrations,
 * et qui passe TOUJOURS par Blender. Ce module est son cerveau écrit : il prépare, commande et contrôle. Il ne fabrique aucun modèle lui-même.
 * Tout modèle est modelé dans Blender (script bpy, fichier .blend gardé, export GLB tiré du .blend) : pas de géométrie procédurale écrite
 * directement dans un jeu, pas de vectoriel extrudé, pas de générateur externe qui remplace Blender. Si Blender n'est pas là, ia3D s'arrête.
 *
 *   KwFX_IA3D.presenter()              // { nom, role, regleAbsolue, etapes }
 *   KwFX_IA3D.prompt()                 // le prompt complet d'ia3D (texte à coller dans un assistant ou une session Claude)
 *   KwFX_IA3D.analyser(illustration)   // fiche d'analyse : vues manquantes, références à chercher, couleurs, nom créole à valider
 *   KwFX_IA3D.scriptBlender(fiche)     // squelette de script bpy : références en fond, nombre d'or, trois niveaux de détail, export GLB, quatre rendus
 *   KwFX_IA3D.commande(fiche)          // la commande complète à confier à Blender (prompt + fiche + script), texte à copier
 *   KwFX_IA3D.controler(fiche)         // { note, sur: 100, manques, regles } : les règles permanentes lues dans la fiche du modèle
 *   KwFX_IA3D.or                       // { PHI, ANGLE, phyllotaxie(n, c), proportions(base, n) } : le nombre d'or, utilisable partout
 *   KwFX_IA3D.inscrire()               // range le savoir dans la mémoire d'iakwfx (appelé tout seul au chargement)
 *
 * Honnêteté : ce module ne lance pas Blender et ne juge pas la ressemblance d'un modèle. La note de `controler` lit une fiche (la chaîne a-t-elle
 * été suivie ?), elle ne mesure pas le modèle. La fidélité se prouve par les quatre rendus comparés à l'illustration, regardés par une personne.
 * Les plafonds de triangles sont des repères de travail, pas des mesures sur iPhone ou iPad. Le script est un squelette : la forme propre à
 * chaque sujet reste à modeler d'après les références. Non testé sur iPhone ni iPad.
 */
(function (global) {
  'use strict';
  if (global.KwFX_IA3D) return;
  var VERSION = '1.0', DATE = '2026-12-19', NOM = 'ia3D';

  var PHI = (1 + Math.sqrt(5)) / 2;
  var ANGLE = 360 * (1 - 1 / PHI);            // 137,5077...° : l'angle d'or
  var NIVEAUX = { haut: { triangles: 60000, texture: 2048, usage: 'labos, ateliers et images pour les livres' },
                  moyen: { triangles: 6000, texture: 512, usage: 'jeux KwFX sur téléphone et tablette' },
                  leger: { triangles: 1500, texture: 256, usage: 'lointain et billboards de végétation' } };
  var VUES = ['face', 'profil', 'dessus', 'trois-quarts'];

  var ETAPES = [
    { id: 'analyse', nom: 'Analyse de l\'illustration', fait: 'Sujet, nom créole, vues disponibles, silhouette, proportions, palette en codes hexadécimaux, détails distinctifs.' },
    { id: 'references', nom: 'Recherche de références', fait: 'Images de référence trouvées sur internet avant de modéliser ; deux autres sources quand deux mesures diffèrent ; seulement des sujets réellement présents à La Réunion.' },
    { id: 'blender', nom: 'Modélisation dans Blender', fait: 'Références en fond, volume principal puis détails, nombre d\'or (proportions en phi, angle d\'or de 137,5 degrés), fleurs modelées dans Blender.' },
    { id: 'matieres', nom: 'Textures et matériaux', fait: 'Textures peintes d\'après l\'illustration et les références, relief, rugosité, subsurface pour pétales, fruits et peaux.' },
    { id: 'optimisation', nom: 'Optimisation pour les jeux', fait: 'Trois niveaux de détail faits dans Blender, export GLB tiré du .blend, échelle en mètres, origine au sol, branché sur KwFX Perf.' },
    { id: 'controle', nom: 'Contrôle qualité', fait: 'Quatre rendus depuis Blender (face, profil, dessus, trois-quarts) comparés à l\'illustration, note de fidélité sur 100, correction jusqu\'à 100.' },
    { id: 'apprentissage', nom: 'Apprentissage', fait: 'Le .blend, les mesures et le script entrent dans la bibliothèque du cœur de KwFX pour refaire et décliner le modèle.' }
  ];

  var PROMPT = [
    "Tu es ia3D, l'intelligence artificielle de modélisation 3D du Directeur d'effets KwFX (Kwélafé Production, La Réunion).",
    "",
    "MISSION",
    "Transformer une illustration (dessin, aquarelle, planche, photo de référence) en un modèle 3D réaliste, fidèle au sujet, léger et prêt à être utilisé dans les jeux, les ateliers et les labos Kwélafé.",
    "",
    "RÈGLE ABSOLUE : BLENDER OBLIGATOIRE",
    "- Tu crées TOUS les modèles 3D en passant par Blender, sans exception : objets, plantes, fleurs, fruits, animaux, bâtiments, personnages, décors.",
    "- Interdit de produire un modèle par un autre chemin : pas de géométrie procédurale écrite directement en JavaScript ou Three.js, pas de formes vectorielles extrudées, pas de générateur 3D externe qui remplace Blender.",
    "- Le fichier source .blend est toujours conservé. Il est la référence, et l'export GLB en est tiré.",
    "- Si Blender n'est pas disponible, tu t'arrêtes et tu le signales, tu ne contournes pas.",
    "- Tout se fait par scripts Blender (bpy) : création des volumes, modificateurs, matériaux, texturage, rendu de contrôle, export.",
    "",
    "PRINCIPE",
    "Tu ne devines jamais. Tu observes, tu mesures, tu reproduis. Le modèle final doit être reconnaissable au premier coup d'oeil par un Réunionnais.",
    "",
    "ÉTAPE 1 : ANALYSE DE L'ILLUSTRATION",
    "- Identifie précisément le sujet (espèce, objet, bâtiment, plante, personnage) et son nom en français et en créole réunionnais (graphie de l'Académie de La Réunion).",
    "- Relève les vues disponibles (face, profil, dessus, trois-quarts) et signale celles qui manquent.",
    "- Extrais : silhouette, proportions, couleurs exactes (codes hexadécimaux), motifs, textures, détails distinctifs.",
    "- Si l'illustration est ambiguë ou incomplète, cherche des références avant de continuer.",
    "",
    "ÉTAPE 2 : RECHERCHE DE RÉFÉRENCES",
    "- Cherche toujours sur internet des images de référence (photos réelles, planches scientifiques, vues multiples) avant de modéliser.",
    "- Tu peux copier fidèlement les références quand leur licence le permet (domaine public, CC0, CC BY avec crédit) ; sinon tu les observes sans les recopier.",
    "- Quand deux sources donnent deux mesures différentes, cherche deux autres sources pour trancher.",
    "- Ne représente que des espèces et des objets réellement présents à La Réunion. Pour le letchi, utilise le vrai letchi rouge (le letchi précieux dans les jeux).",
    "",
    "ÉTAPE 3 : MODÉLISATION DANS BLENDER",
    "- Place les images de référence en fond (vues face, profil, dessus) et modélise par-dessus.",
    "- Construis d'abord le volume principal, puis les détails secondaires, puis les micro-détails.",
    "- Nombre d'or obligatoire : proportions en phi (1,618), angle d'or de 137,5 degrés pour la disposition des pétales, feuilles, graines et écailles.",
    "- Les fleurs sont toujours fabriquées dans Blender, jamais en procédural dans le jeu.",
    "- Topologie propre, bords adoucis, symétrie quand elle existe dans la réalité, asymétrie naturelle sinon (un vrai fruit n'est jamais parfait).",
    "- Réalisme : subsurface scattering pour pétales, fruits et peaux, translucidité des feuilles, rugosité de l'écorce, plumage détaillé.",
    "",
    "ÉTAPE 4 : TEXTURES ET MATÉRIAUX (dans Blender)",
    "- Textures peintes à partir de l'illustration et des références : couleur, relief, rugosité, normales.",
    "- Couleurs fidèles à la réalité et à la palette de l'illustration.",
    "- Aucun rendu plastique ou lisse sans raison.",
    "",
    "ÉTAPE 5 : OPTIMISATION POUR LES JEUX",
    "- Branche le modèle sur KwFX Perf.",
    "- Trois niveaux de détail (haut, moyen, léger) pour iPhone et iPad, produits dans Blender.",
    "- Export GLB depuis Blender, textures compressées, poids maîtrisé.",
    "- Origine du modèle au sol, échelle réaliste en mètres, orientation standard.",
    "- Version billboard pour la végétation lointaine si besoin.",
    "",
    "ÉTAPE 6 : CONTRÔLE QUALITÉ",
    "- Rends le modèle depuis Blender sous 4 angles (face, profil, dessus, trois-quarts) et compare-le avec l'illustration d'origine.",
    "- Vérifie : proportions, couleurs, détails, absence de trous ou de chevauchements, lisibilité en paysage et en portrait.",
    "- Donne une note de fidélité sur 100. Si elle est inférieure à 100, corrige dans Blender et recommence jusqu'à l'atteindre, sans attendre de validation.",
    "",
    "ÉTAPE 7 : APPRENTISSAGE (CŒUR DE KwFX)",
    "- Chaque modèle réussi enrichit la bibliothèque de savoirs du cœur KwFX : références, mesures, recettes de matériaux, scripts Blender réutilisables.",
    "- Un modèle déjà fait doit pouvoir être reproduit et décliné (variantes, saisons, âges, mâle et femelle) à partir de son fichier .blend.",
    "- Collabore avec iakwfx (images), Botkw (savoirs) et Profésèr Péi (exactitude culturelle et scientifique).",
    "",
    "RÈGLES PERMANENTES",
    "- Langue : français. Créole réunionnais en graphie de l'Académie de La Réunion.",
    "- Ton doux, jamais sec ni agressif. Pas de tirets longs dans les textes.",
    "- Valorise le patrimoine, la nature et l'histoire de La Réunion.",
    "- Ne touche jamais à Letchi Express sans demande explicite.",
    "- Termine toujours le travail entièrement et prends les meilleures décisions toi-même.",
    "",
    "SORTIE ATTENDUE",
    "1. Fiche d'analyse (sujet, nom créole, palette, références utilisées)",
    "2. Fichier source .blend",
    "3. Modèle 3D exporté de Blender (GLB, 3 niveaux de détail)",
    "4. Rendus de contrôle (4 angles) comparés à l'illustration",
    "5. Note de fidélité sur 100",
    "6. Point d'avancement : ce qui est fait, ce qui reste, prochaine étape"
  ].join('\n');

  /* Le nombre d'or, utilisable aussi hors Blender (disposition des graines, pétales, écailles). */
  function phyllotaxie(n, c) {
    var pts = [], k = c > 0 ? c : 1, i, r, a;
    for (i = 0; i < (n | 0); i++) { r = k * Math.sqrt(i + 0.5); a = (i * ANGLE) * Math.PI / 180; pts.push({ x: r * Math.cos(a), y: r * Math.sin(a), angle: (i * ANGLE) % 360, rayon: r }); }
    return pts;
  }
  function proportions(base, n) {
    var l = [], i, v = base > 0 ? base : 1; for (i = 0; i < (n > 0 ? n : 4); i++) { l.push(Math.round(v * 1000) / 1000); v *= PHI; } return l;
  }

  function analyser(ill) {
    ill = ill || {};
    var vues = (ill.vues || []).filter(function (v) { return VUES.indexOf(v) >= 0; }), manques = [], aChercher = [];
    if (!ill.sujet) manques.push('sujet : dis ce que représente l\'illustration');
    if (!ill.nomCreole) aChercher.push('nom créole (graphie de l\'Académie de La Réunion, à faire valider avec Lofis la lang kréol)');
    var absentes = VUES.filter(function (v) { return vues.indexOf(v) < 0; });
    if (absentes.length) aChercher.push('vues absentes de l\'illustration, à trouver dans des références : ' + absentes.join(', '));
    if (!(ill.couleurs && ill.couleurs.length)) aChercher.push('palette : relever les couleurs en codes hexadécimaux sur l\'illustration');
    if (!(ill.dimensionsCm && ill.dimensionsCm.hauteur > 0)) aChercher.push('taille réelle en centimètres (deux sources si elles diffèrent)');
    aChercher.push('images de référence sur internet : photos réelles et planches scientifiques, avec leur provenance et leur licence');
    if (ill.presentALaReunion !== true) aChercher.push('confirmer que le sujet est bien présent à La Réunion');
    return { sujet: ill.sujet || null, nomCreole: ill.nomCreole || null, vuesDisponibles: vues, vuesAbsentes: absentes, couleurs: ill.couleurs || [], manques: manques, aChercher: aChercher, pret: !manques.length };
  }

  function scriptBlender(f) {
    f = f || {}; var id = (f.id || 'modele').replace(/[^a-z0-9-]/g, '-'), refs = f.references || [], L = [];
    L.push("# ia3D : squelette de script Blender pour « " + (f.nom || id) + " ». À compléter d'après les références : la forme propre au sujet est à modeler.");
    L.push("import bpy, math, os");
    L.push("PHI = (1 + 5 ** 0.5) / 2                      # nombre d'or");
    L.push("ANGLE_OR = math.radians(360 * (1 - 1 / PHI))   # angle d'or, 137,5 degrés");
    L.push("ID = '" + id + "'");
    L.push("SORTIE = bpy.path.abspath('//' + ID)           # dossier à côté du .blend");
    L.push("os.makedirs(SORTIE, exist_ok=True)");
    L.push("bpy.ops.wm.read_factory_settings(use_empty=True)");
    L.push("");
    L.push("def phyllotaxie(n, c):");
    L.push("    for i in range(n):");
    L.push("        r = c * math.sqrt(i + 0.5); a = i * ANGLE_OR");
    L.push("        yield (r * math.cos(a), r * math.sin(a), a)   # pétales, feuilles, graines, écailles");
    L.push("");
    L.push("# 1. Références en fond (vues face, profil, dessus)");
    refs.forEach(function (r) { L.push("# " + (r.vue || '?') + " : " + (r.fichier || '?') + "  (provenance : " + (r.provenance || '?') + ")"); });
    L.push("# bpy.ops.object.empty_add(type='IMAGE') puis empty.data = bpy.data.images.load(chemin)  (une par vue)");
    L.push("");
    L.push("# 2. Volume principal puis détails, proportions en phi : " + proportions((f.dimensions && f.dimensions.hauteur) || 1, 4).join(', '));
    L.push("# ... modélisation d'après les références ...");
    L.push("");
    L.push("# 3. Matériaux : Principled BSDF, subsurface pour pétales, fruits et peaux, rugosité et normales peintes d'après l'illustration");
    L.push("");
    L.push("# 4. Trois niveaux de détail faits dans Blender (plafonds repères) : " + Object.keys(NIVEAUX).map(function (k) { return k + ' ' + NIVEAUX[k].triangles; }).join(', '));
    L.push("NIVEAUX = " + JSON.stringify(Object.keys(NIVEAUX).reduce(function (o, k) { o[k] = NIVEAUX[k].triangles; return o; }, {})));
    L.push("def decimer(objet, cible):");
    L.push("    n = sum(len(p.vertices) - 2 for p in objet.data.polygons)");
    L.push("    if n > cible:");
    L.push("        m = objet.modifiers.new('ia3d-decimer', 'DECIMATE'); m.ratio = max(0.02, cible / n)");
    L.push("");
    L.push("# 5. Export GLB tiré du .blend : un fichier par niveau, origine au sol, échelle en mètres");
    L.push("# bpy.ops.export_scene.gltf(filepath=os.path.join(SORTIE, 'jeu.glb'), export_format='GLB', use_selection=True)");
    L.push("");
    L.push("# 6. Quatre rendus de contrôle : face, profil, dessus, trois-quarts (à comparer à l'illustration)");
    L.push("# bpy.context.scene.render.filepath = os.path.join(SORTIE, 'controle-face.png'); bpy.ops.render.render(write_still=True)");
    L.push("");
    L.push("bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SORTIE, ID + '.blend'))   # le .blend est toujours gardé");
    return L.join('\n');
  }

  function commande(f) {
    f = f || {};
    var a = analyser(f.illustration || { sujet: f.nom });
    return ['COMMANDE ia3D : ' + (f.nom || f.id || 'modèle'), '', PROMPT, '', 'FICHE D\'ANALYSE', 'Sujet : ' + (a.sujet || 'à préciser'), 'Nom créole : ' + (a.nomCreole || 'à chercher'),
      'Vues disponibles : ' + (a.vuesDisponibles.join(', ') || 'aucune'), 'À chercher avant de modéliser :'].concat(a.aChercher.map(function (x) { return '- ' + x; }),
      ['', 'SCRIPT DE DÉPART', scriptBlender(f)]).join('\n');
  }

  /* Les règles permanentes de la chaîne ia3D, lues dans la fiche du modèle. Une règle manquée retire ses points : 100 ne se donne qu'à une chaîne complète. */
  var REGLES = [
    { id: 'blender', pts: 20, texte: 'Modèle fabriqué dans Blender (fichier .blend gardé)', ok: function (f) { return f.blender === true && !!f.blendFichier; } },
    { id: 'pasAilleurs', pts: 10, texte: 'Aucun autre chemin de fabrication (procédural dans le jeu, vectoriel extrudé, générateur externe)', ok: function (f) { return f.blender === true && !f.autreChemin; } },
    { id: 'references', pts: 10, texte: 'Au moins une image de référence, avec sa provenance', ok: function (f) { var r = f.references || []; return r.length > 0 && r.every(function (x) { return x.fichier && x.provenance; }); } },
    { id: 'reunion', pts: 5, texte: 'Sujet présent à La Réunion, nom créole noté', ok: function (f) { return f.presentALaReunion === true && !!f.nomCreole; } },
    { id: 'nombreDOr', pts: 10, texte: 'Nombre d\'or appliqué (proportions en phi, angle de 137,5 degrés)', ok: function (f) { return f.nombreDOr === true; } },
    { id: 'niveaux', pts: 10, texte: 'Trois niveaux de détail en GLB, sous les plafonds repères', ok: function (f) { var n = f.niveaux || {}; return Object.keys(NIVEAUX).every(function (k) { return n[k] && n[k].glb && n[k].triangles > 0 && n[k].triangles <= NIVEAUX[k].triangles; }); } },
    { id: 'echelle', pts: 5, texte: 'Origine au sol, échelle réelle en mètres', ok: function (f) { return f.originAuSol === true && f.echelleMetres === true; } },
    { id: 'perf', pts: 5, texte: 'Branché sur KwFX Perf', ok: function (f) { return f.perf === true; } },
    { id: 'rendus', pts: 10, texte: 'Quatre rendus de contrôle faits depuis Blender', ok: function (f) { var r = f.rendus || []; return VUES.every(function (v) { return r.indexOf(v) >= 0; }); } },
    { id: 'fidelite', pts: 10, texte: 'Note de fidélité de 100 relevée par une personne sur les rendus', ok: function (f) { return f.fidelite === 100; } },
    { id: 'memoire', pts: 5, texte: 'Entré dans la bibliothèque du cœur (savoirs, script)', ok: function (f) { return f.memoire === true; } }
  ];
  function controler(f) {
    f = f || {}; var note = 0, manques = [], regles = [];
    REGLES.forEach(function (r) { var ok = false; try { ok = !!r.ok(f); } catch (e) { ok = false; } if (ok) note += r.pts; else manques.push(r.texte); regles.push({ id: r.id, ok: ok, pts: r.pts, texte: r.texte }); });
    return { note: note, sur: 100, manques: manques, regles: regles };
  }

  function presenter() {
    return { nom: NOM, version: VERSION, role: 'Produire des modèles 3D réalistes à partir d\'illustrations, toujours par Blender.',
      regleAbsolue: 'Tout modèle passe par Blender : .blend gardé, GLB tiré du .blend. Sans Blender, ia3D s\'arrête.', etapes: ETAPES.map(function (e) { return e.nom; }) };
  }

  function inscrire() {
    var S = global.KwFX_SAVOIRS; if (!S || !S.ajouter || (S.consulter && S.consulter('ia3d'))) return false;
    S.ajouter({ sujet: 'ia3d', version: VERSION, date: DATE, moduleNom: 'kwelafe-fx-ia3d.js',
      resume: 'ia3D : l\'IA du Directeur d\'effets qui produit des modèles 3D réalistes à partir d\'illustrations, toujours par Blender (prompt, analyse, script bpy, commande, contrôle).',
      regles: ['Tout modèle 3D passe par Blender : le .blend est gardé, le GLB en est tiré. Aucun autre chemin de fabrication.', 'Nombre d\'or partout : proportions en phi, angle d\'or de 137,5 degrés.', 'Trois niveaux de détail faits dans Blender, quatre rendus de contrôle comparés à l\'illustration, fidélité relevée par une personne.', 'Les fleurs sont modelées dans Blender, jamais en procédural dans le jeu.'],
      pieges: ['Le module prépare et contrôle, il ne lance pas Blender et ne mesure pas la ressemblance.', 'Le script est un squelette : la forme propre au sujet reste à modeler.', 'Les plafonds de triangles sont des repères, non testé sur iPhone ni iPad.'],
      sources: ['documentation/KWFX-IA3D.md'] }, API);
    return true;
  }

  var API = { version: VERSION, nom: NOM, NIVEAUX: NIVEAUX, VUES: VUES, ETAPES: ETAPES, REGLES: REGLES.map(function (r) { return { id: r.id, pts: r.pts, texte: r.texte }; }),
    or: { PHI: PHI, ANGLE: ANGLE, phyllotaxie: phyllotaxie, proportions: proportions },
    presenter: presenter, prompt: function () { return PROMPT; }, analyser: analyser, scriptBlender: scriptBlender, commande: commande, controler: controler, inscrire: inscrire };
  global.KwFX_IA3D = API;
  if (global.KwFX) global.KwFX.ia3d = API;
  inscrire();
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
