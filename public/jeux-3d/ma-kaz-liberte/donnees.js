// Ma kaz, ma liberté : données du jeu (époques, pièces de la maison, mots créoles, questions d'histoire).
// Créole écrit dans la graphie de l'Académie de La Réunion. Seuls des mots vérifiés sont utilisés (voir credits.md).

export const NB_NIVEAUX = 100;
export const NB_PAR_ERE = 20;

// petit générateur pseudo-aléatoire reproductible
export function rng(graine) { let s = (graine >>> 0) || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export function melanger(t, r) { const a = t.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

// ---------------------------------------------------------------- mots créoles (kr, français, savoir)
export const MOTS = {
  ter: ['tèr', 'la terre', 'Le sol d\'une case simple, c\'était la tèr.'],
  vakoa: ['vakoa', 'le vacoa (pandanus)', 'Les feuilles de vakoa servaient à couvrir et à tresser.'],
  kann: ['kann', 'la canne', 'La paille de kann servait aussi à faire des murs.'],
  bwa: ['bwa', 'le bois', 'Le bwa est le matériau des kaz d\'autrefois.'],
  kaz: ['kaz', 'la maison, la case', 'Une kaz, c\'est la maison créole.'],
  lapli: ['la pli', 'la pluie', 'Quand la pli tombe fort, le toit doit être solide.'],
  lanbrekin: ['lanbrekin', 'le lambrequin (dentelle de bois ou de tôle)', 'Le lanbrekin décore le bord du toit.'],
  zardin: ['zardin', 'le jardin', 'Le zardin créole est surtout fait de fleurs et de plantes venues par bateau.'],
  ash: ['ash', 'la hache', 'On taillait le bois avec une ash.'],
  goni: ['goni', 'le sac de jute', 'Le goni sert à porter et à ranger.'],
  zanfan: ['zanfan', 'les enfants', 'Les zanfan jouent dans la cour.'],
  momon: ['momon', 'maman', 'Momon prépare la maison pour la fête.'],
  travay: ['travay', 'le travail', 'Construire une kaz, c\'est du travay.'],
  lib: ['lib', 'libre', 'Après 1848, les femmes et les hommes sont lib.'],
  fet: ['fèt', 'la fête', 'On fait la fèt quand la kaz est finie.'],
  zordi: ['zordi', 'aujourd\'hui', 'Zordi, les kaz gardent la varangue.'],
  somin: ['somin', 'le chemin', 'Le somin mène à la kaz.'],
};
export const TOTAL_MOTS = Object.keys(MOTS).length;

// ---------------------------------------------------------------- les 5 époques
// slots : sol, murs, toit, porte, fenetre, varangue, lambrequin, cuisine, baro
export const ERES = [
  { id: 'paillote', nom: 'Ti paillote', dates: '1849 à 1870', cadre: 'Au bord d\'un chemin, juste après la liberté',
    intro: 'La liberté est toute neuve. Une famille veut un toit à elle. La paillote se monte avec ce que donne la terre : le vakoa, la paille de kann, le bwa.',
    ciel: 0xf6d9a0, brume: 0xf0d8b0, soleil: { elevation: 24, azimut: 120, intensite: 2.2, couleur: 0xffd7a0 }, famille: [0xd9534f, 0xf0ad4e],
    mots: ['ter', 'vakoa', 'kann', 'bwa', 'zardin', 'lib'],
    dossier: ['En 1849, une lithographie intitulée « Le Boucan, Cases de Noirs » montre déjà des paillotes.', 'Les paillotes de vacoa, de latanier, de paille de canne ou de vétiver ont duré jusqu\'au milieu des années 1960.', 'Après 1848, certains ont cherché des terres à défricher dans les Hauts, d\'autres sont restés près des anciens maîtres.'],
    slots: ['sol', 'murs', 'toit', 'porte', 'cuisine'],
    pieces: {
      sol: { nom: 'le sol', q: 'Sur quoi poser la paillote ?', ok: ['🟤', 'Terre battue', 'Une paillote simple se pose sur la terre. En créole : tèr.'], faux: [['🧱', 'Dalle de béton', 'Le béton est arrivé bien plus tard.'], ['🟦', 'Carrelage', 'Le carrelage est arrivé bien plus tard.'], ['🪵', 'Parquet vernis', 'Un parquet vernis, c\'est trop cher pour 1849.']] },
      murs: { nom: 'les murs', q: 'Avec quoi monter les murs ?', ok: ['🌾', 'Paille de canne tressée', 'Les paillotes étaient faites de vacoa, de latanier, de paille de canne ou de vétiver.'], faux: [['🧱', 'Parpaings', 'Les parpaings arrivent dans les années 1960.'], ['🏢', 'Béton armé', 'Le béton armé n\'existe pas encore dans les cases.'], ['🪟', 'Murs de verre', 'Le verre pour tout un mur, c\'est très récent.']] },
      toit: { nom: 'le toit', q: 'Avec quoi couvrir le toit ?', ok: ['🌿', 'Chaume de vakoa', 'Les feuilles de vakoa couvraient les paillotes.'], faux: [['🏗️', 'Dalle de béton', 'Pas de dalle de béton sur une paillote.'], ['☀️', 'Panneaux solaires', 'Les panneaux solaires sont très récents.'], ['🔴', 'Tuiles en plastique', 'Le plastique n\'existe pas encore.']] },
      porte: { nom: 'la porte', q: 'Quelle porte fermer l\'entrée ?', ok: ['🚪', 'Porte de planches simples', 'Une porte de bwa suffit pour une première kaz.'], faux: [['🔒', 'Porte blindée', 'Une porte blindée, c\'est moderne.'], ['🪟', 'Baie vitrée coulissante', 'Les baies vitrées n\'existaient pas.'], ['🤖', 'Porte automatique', 'Pas d\'électricité en 1849.']] },
      cuisine: { nom: 'la cuisine', q: 'Où faire la cuisine ?', ok: ['🔥', 'Dehors, au fond de la cour', 'La cuisine se faisait à l\'extérieur, au fond de la cour.'], faux: [['🍳', 'Cuisine équipée dans la maison', 'Les cuisines équipées sont modernes.'], ['📺', 'Dans le salon', 'La cuisine ne se faisait pas dans la pièce de vie.'], ['⚡', 'Plaque électrique', 'Pas d\'électricité en 1849.']] },
    },
    mot: [['ter', 'sol'], ['vakoa', 'toit'], ['kann', 'murs'], ['bwa', 'porte'], ['zardin', 'zardin'], ['somin', 'somin'], ['zanfan', 'zanfan']],
    atelier: { id: 'botte-vakoa', slot: 'toit', nom: 'une botte de vakoa', ingr: [['🌿', 'Feuilles de vakoa'], ['🌾', 'Paille de kann'], ['🪢', 'Liens de fibre']], note: 'Tu as fabriqué une botte de vakoa avec iakwfx. On posait ces bottes en couches pour couvrir le toit.' },
    quiz: [
      ['Combien de personnes ont été libérées le 20 décembre 1848 ?', ['Plus de 60 000', 'Environ 600', 'Plus de 600 000'], 0, 'Plus de 60 000 personnes ont été libérées. Plus de 21 000 nouveaux noms ont été créés.'],
      ['Jusqu\'à quand a-t-on vu des paillotes de vacoa ou de paille de canne ?', ['Jusqu\'au milieu des années 1960', 'Seulement avant 1850', 'Jusqu\'en 1900 puis plus jamais'], 0, 'On en voyait encore jusqu\'au milieu des années 1960.'],
      ['Que montre la lithographie de 1849 « Le Boucan, Cases de Noirs » ?', ['Des paillotes', 'Des gratte-ciel', 'Des cases en béton'], 0, 'Elle montre des paillotes, les cases de l\'époque.'],
      ['Que font certains après 1848 ?', ['Ils cherchent des terres à défricher dans les Hauts', 'Ils quittent tous l\'île', 'Ils construisent des villas'], 0, 'Beaucoup ont cherché des terres dans les Hauts, d\'autres sont restés près des anciens maîtres.'],
      ['Que veut dire « tèr » ?', ['La terre', 'Le toit', 'La tente'], 0, 'Tèr veut dire la terre.'],
      ['Que veut dire « vakoa » ?', ['Le vacoa, dont les feuilles couvrent le toit', 'La vache', 'Le vase'], 0, 'Le vakoa est le vacoa, un pandanus aux longues feuilles.'],
    ] },
  { id: 'bwa', nom: 'Kaz an bwa', dates: '1870 à 1930', cadre: 'Une rue de bourg, sous les flamboyants',
    intro: 'La kaz devient fière : planches, bardeaux taillés à la main, varangue et lanbrekin. Devant, un baro et un jardin pour montrer sa belle tenue.',
    ciel: 0xbfe3f5, brume: 0xcfe6f3, soleil: { elevation: 42, azimut: 215, intensite: 2.4, couleur: 0xfff0d0 }, famille: [0x2f8f5b, 0xd9534f],
    mots: ['bwa', 'lanbrekin', 'ash', 'lapli', 'zardin', 'travay'],
    dossier: ['Les bardeaux se coupent à la main : environ 8 cm sur 30 cm.', 'Les lambrequins de bois apparaissent dans les années 1860. La maison Foucque, de 1869, en est un exemple.', 'La varangue est une terrasse couverte. Le baro marque la limite avec la rue : devant, le jardin d\'apparat; derrière, la cuisine et les dépendances.'],
    slots: ['sol', 'murs', 'toit', 'varangue', 'lambrequin', 'baro', 'fenetre'],
    pieces: {
      sol: { nom: 'les fondations', q: 'Sur quoi poser la kaz ?', ok: ['🪨', 'Soubassement de pierres', 'Une base de pierres du pays tient la kaz au sec.'], faux: [['🏊', 'Piscine', 'Pas de piscine sous une kaz !'], ['🟦', 'Carrelage de salle de bain', 'Pas de carrelage en 1880.'], ['🧊', 'Plancher de glace', 'À La Réunion ? Non.']] },
      murs: { nom: 'les murs', q: 'Avec quoi monter les murs ?', ok: ['🪵', 'Planches de bois', 'Les kaz an bwa se montent en planches.'], faux: [['🏢', 'Murs en béton armé', 'Ce n\'est pas la façon de faire à l\'époque.'], ['🪟', 'Murs de verre', 'Le verre pour tout un mur, c\'est très récent.'], ['📦', 'Murs de carton', 'Le carton ne résiste pas à la pli.']] },
      toit: { nom: 'le toit', q: 'Comment couvrir le toit ?', ok: ['🏠', 'Bardeaux taillés à la main', 'Les bardeaux se coupaient à la main, environ 8 cm sur 30 cm.'], faux: [['☀️', 'Panneaux solaires', 'Les panneaux solaires sont très récents.'], ['🏗️', 'Dalle de béton', 'Pas de dalle sur une kaz an bwa.'], ['🔴', 'Tuiles en plastique', 'Le plastique n\'existe pas encore.']] },
      varangue: { nom: 'la varangue', q: 'Que construire devant la porte ?', ok: ['🛖', 'Une varangue couverte', 'La varangue est une terrasse couverte. Aujourd\'hui, c\'est souvent devenu un salon.'], faux: [['🚗', 'Un garage à deux voitures', 'Il n\'y a pas encore de voitures.'], ['🏊', 'Une piscine', 'Pas de piscine devant la kaz.'], ['🪟', 'Un balcon de verre', 'Pas de balcon de verre en 1880.']] },
      lambrequin: { nom: 'le lanbrekin', q: 'Quelle dentelle sous le toit ?', ok: ['🪚', 'Lanbrekin en bois découpé', 'Les lambrequins de bois apparaissent dans les années 1860. La maison Foucque, de 1869, en est un exemple.'], faux: [['🧴', 'Lambrequin en plastique', 'Pas encore de plastique.'], ['💡', 'Lambrequin lumineux', 'Pas encore d\'électricité.'], ['🕸️', 'Grillage', 'Le grillage ne fait pas une dentelle.']] },
      baro: { nom: 'le baro', q: 'Que mettre devant, côté rue ?', ok: ['🌺', 'Un baro et un jardin d\'apparat', 'Le baro marque la limite avec la rue. Devant, le jardin d\'apparat.'], faux: [['🧱', 'Un mur de huit mètres', 'Le baro est bas : on veut montrer son jardin.'], ['🤖', 'Un portail automatique', 'Pas d\'électricité à l\'époque.'], ['🪤', 'Des barbelés', 'Un baro accueille, il ne menace pas.']] },
      fenetre: { nom: 'les fenêtres', q: 'Comment fermer les fenêtres ?', ok: ['🪟', 'Volets en bois', 'Des volets de bois protègent du soleil et de la pluie.'], faux: [['🪞', 'Double vitrage', 'Le double vitrage est très récent.'], ['⚙️', 'Volets roulants électriques', 'Pas d\'électricité à l\'époque.'], ['📱', 'Moustiquaire connectée', 'Pas de téléphone en 1880 !']] },
    },
    mot: [['bwa', 'murs'], ['lanbrekin', 'lambrequin'], ['ter', 'sol'], ['lapli', 'toit'], ['zardin', 'zardin'], ['somin', 'somin']],
    atelier: { id: 'bardeau', slot: 'toit', nom: 'des bardeaux', ingr: [['🪵', 'Rondin de bois'], ['🪓', 'Ash pour fendre'], ['📏', 'Mesure 8 sur 30 cm']], note: 'Tu as fabriqué des bardeaux avec iakwfx. Ils se coupaient à la main, environ 8 cm sur 30 cm.' },
    quiz: [
      ['Quelle taille ont les bardeaux coupés à la main ?', ['Environ 8 cm sur 30 cm', 'Un mètre sur un mètre', '1 cm sur 2 cm'], 0, 'Un bardeau fait environ 8 cm sur 30 cm.'],
      ['Quand apparaissent les lambrequins de bois ?', ['Dans les années 1860', 'En 1990', 'Avant 1700'], 0, 'Dans les années 1860. La maison Foucque, de 1869, en est un exemple.'],
      ['Qu\'est-ce qu\'une varangue ?', ['Une terrasse couverte', 'Un type de poisson', 'Un grenier'], 0, 'La varangue est une terrasse couverte, devenue souvent un salon.'],
      ['À quoi sert le baro ?', ['À marquer la limite avec la rue', 'À arroser les fleurs', 'À fermer la cheminée'], 0, 'Le baro marque la limite avec la rue. Devant, le jardin d\'apparat.'],
      ['Où se trouvent la cuisine et les dépendances ?', ['Derrière ou à l\'extérieur de la maison', 'Devant, côté rue', 'Sur le toit'], 0, 'Derrière ou dehors, loin de la façade.'],
      ['Que veut dire « lanbrekin » ?', ['Le lambrequin, la dentelle du toit', 'Le lapin', 'La lampe'], 0, 'Le lanbrekin décore le bord du toit.'],
    ] },
  { id: 'tapenac', nom: 'Kaz tapenac et Savanna', dates: '1930 à 1960', cadre: 'Une cour de Savanna, en pleine campagne sucrière',
    intro: 'Les années passent. La kaz devient plus solide : une case en dur à Savanna, une cuisine toujours dehors, et des lambrequins de tôle découpés par le ferblantier.',
    ciel: 0xa9d8ef, brume: 0xc4e0ee, soleil: { elevation: 55, azimut: 200, intensite: 2.6, couleur: 0xfff4e0 }, famille: [0x1f6fd1, 0xf0ad4e],
    mots: ['kaz', 'lanbrekin', 'lapli', 'goni', 'somin', 'zanfan'],
    dossier: ['Dans les années 1930, on construit des cases tapenac à Savanna.', 'En 1936, une case en dur de Savanna a deux pièces devant, deux derrière, et la cuisine dehors.', 'Après la guerre, les lambrequins sont d\'abord en acier, puis en tôle découpée par le ferblantier.'],
    slots: ['murs', 'toit', 'varangue', 'lambrequin', 'cuisine', 'fenetre'],
    pieces: {
      murs: { nom: 'les murs', q: 'Comment monter la case de Savanna ?', ok: ['🧱', 'Murs en dur', 'La case en dur de Savanna date de 1936.'], faux: [['🌿', 'Murs de feuilles de vacoa', 'C\'est le temps des paillotes, plus ancien.'], ['🪟', 'Murs de verre', 'Pas de murs de verre en 1936.'], ['📦', 'Murs de carton', 'Le carton ne tient pas à la pli.']] },
      toit: { nom: 'le toit', q: 'Quel toit pour cette case ?', ok: ['🏠', 'Toit de tôle', 'Un toit de tôle résiste bien à la pluie.'], faux: [['☀️', 'Panneaux solaires', 'Pas encore.'], ['🏗️', 'Dalle-terrasse en béton', 'Pas pour une case de Savanna à cette époque.'], ['🔮', 'Toit de verre', 'Le soleil ferait de la case un four.']] },
      varangue: { nom: 'la varangue', q: 'Que garder devant la case ?', ok: ['🛖', 'Une varangue à l\'avant', 'La varangue reste la pièce où l\'on reçoit.'], faux: [['🚗', 'Un garage', 'Pas encore pour tout le monde.'], ['🏊', 'Une piscine', 'Pas dans une cour de Savanna.'], ['🛰️', 'Une antenne parabolique', 'Elle n\'existe pas encore.']] },
      lambrequin: { nom: 'le lanbrekin', q: 'Quel lanbrekin après la guerre ?', ok: ['🪚', 'Lanbrekin de tôle découpée', 'Après la guerre, les lambrequins sont d\'abord en acier, puis en tôle découpée par le ferblantier.'], faux: [['📄', 'Lambrequin en papier', 'Le papier fond à la pli.'], ['💡', 'Lambrequin lumineux', 'Trop moderne.'], ['🧴', 'Lambrequin en plastique moulé', 'Pas encore à cette époque.']] },
      cuisine: { nom: 'la cuisine', q: 'Où met-on la cuisine ?', ok: ['🔥', 'Dehors', 'À Savanna, en 1936, la case en dur avait deux pièces devant, deux derrière, et la cuisine dehors.'], faux: [['🍳', 'Cuisine équipée au centre', 'Pas encore.'], ['🛗', 'À l\'étage', 'La case n\'a pas d\'étage.'], ['📺', 'Dans le salon', 'On ne cuisine pas au salon.']] },
      fenetre: { nom: 'les fenêtres', q: 'Quelles fenêtres choisir ?', ok: ['🪟', 'Volets pleins en bois', 'Les volets pleins protègent du soleil et du vent.'], faux: [['📱', 'Écran tactile', 'Pas du tout.'], ['⚙️', 'Volets roulants électriques', 'Trop moderne.'], ['🧊', 'Fenêtre de glace', 'À La Réunion ? Non.']] },
    },
    mot: [['kaz', 'murs'], ['lanbrekin', 'lambrequin'], ['lapli', 'toit'], ['zanfan', 'zanfan'], ['somin', 'somin']],
    atelier: { id: 'lanbrekin-tole', slot: 'lambrequin', nom: 'un lanbrekin de tôle', ingr: [['🔩', 'Tôle plate'], ['✂️', 'Cisaille du ferblantier'], ['✏️', 'Dessin de dentelle']], note: 'Tu as fabriqué un lanbrekin avec iakwfx. Le ferblantier découpait la tôle à la main.' },
    quiz: [
      ['Comment est la case en dur de Savanna en 1936 ?', ['Deux pièces devant, deux derrière, cuisine dehors', 'Un grand salon et une piscine', 'Une seule pièce sans fenêtre'], 0, 'Deux pièces devant, deux derrière, et la cuisine dehors.'],
      ['Qui découpe les lambrequins de tôle ?', ['Le ferblantier', 'Le boulanger', 'Le facteur'], 0, 'Après la guerre, le ferblantier découpe la tôle.'],
      ['Où construit-on des cases tapenac dans les années 1930 ?', ['À Savanna', 'Au sommet du volcan', 'En pleine mer'], 0, 'Des cases tapenac sont construites à Savanna.'],
      ['Que veut dire « goni » ?', ['Le sac de jute', 'La gomme', 'Le gonflage'], 0, 'Le goni est un sac de jute.'],
      ['Que veut dire « zanfan » ?', ['Les enfants', 'Les fontaines', 'Les fanfares'], 0, 'Zanfan veut dire les enfants.'],
    ] },
  { id: 'tomi', nom: 'Case Tomi', dates: '1961 à 1967', cadre: 'Un nouveau lotissement, au bord de la route',
    intro: 'Une idée nouvelle : une case simple, vite montée, que les familles peuvent payer. Bois, parpaings, un toit tout rond, et un prêt du Crédit Agricole.',
    ciel: 0x9fd2ee, brume: 0xbcd9ea, soleil: { elevation: 62, azimut: 190, intensite: 2.8, couleur: 0xffffff }, famille: [0xd9534f, 0x2f8f5b],
    mots: ['kaz', 'travay', 'momon', 'fet', 'somin', 'lapli'],
    dossier: ['De 1961 à 1967, Louis Dubreuil et Maurice Tomi lancent les cases Tomi, en bois et en parpaings.', 'La case 61, dite « Carrousel », a un toit conique, quatre pièces, et la cuisine et la salle de bain dans une annexe à l\'arrière.', 'Le Crédit Agricole prête de l\'argent aux familles. Slogan : « une case pour le prix de trois œufs par jour ».'],
    slots: ['murs', 'toit', 'cuisine', 'porte', 'fenetre'],
    pieces: {
      murs: { nom: 'les murs', q: 'Avec quoi monter une case Tomi ?', ok: ['🧱', 'Bois et parpaings', 'Les cases Tomi mêlent bois et parpaings.'], faux: [['🌿', 'Feuilles de vacoa', 'C\'est l\'ancienne paillote.'], ['🔩', 'Verre et acier', 'Trop cher, trop moderne.'], ['🧊', 'Blocs de glace', 'À La Réunion ? Non.']] },
      toit: { nom: 'le toit', q: 'Quel toit pour la case 61 ?', ok: ['⛺', 'Toit conique « Carrousel »', 'La case 61, dite « Carrousel », a un toit conique.'], faux: [['🏊', 'Toit plat avec piscine', 'Ce n\'est pas la case 61.'], ['🌿', 'Toit de chaume', 'C\'est la paillote.'], ['🔮', 'Dôme de verre', 'Trop cher et trop chaud.']] },
      cuisine: { nom: 'l\'annexe', q: 'Où mettre la cuisine et la salle de bain ?', ok: ['🛁', 'Dans une annexe à l\'arrière', 'La case 61 a quatre pièces, et la cuisine et la salle de bain sont dans une annexe à l\'arrière.'], faux: [['🛗', 'À l\'étage', 'La case n\'a pas d\'étage.'], ['🚗', 'Dans le garage', 'Ce n\'est pas le plan.'], ['🏖️', 'Sur la plage', 'Trop loin !']] },
      porte: { nom: 'la porte', q: 'Quelle porte pour la case ?', ok: ['🚪', 'Porte en bois', 'Une bonne porte de bois, simple et solide.'], faux: [['🔒', 'Porte blindée', 'Trop chère pour une case simple.'], ['🤖', 'Porte automatique', 'Pas à cette époque.'], ['🧊', 'Porte de glace', 'À La Réunion ? Non.']] },
      fenetre: { nom: 'les fenêtres', q: 'Quelles fenêtres choisir ?', ok: ['🪟', 'Fenêtres à persiennes', 'Des persiennes laissent passer l\'air et protègent du soleil.'], faux: [['📱', 'Écran tactile', 'Pas du tout.'], ['🔥', 'Fenêtre chauffante', 'On a déjà assez chaud !'], ['🧱', 'Mur plein, sans fenêtre', 'Il faut de l\'air et de la lumière.']] },
    },
    mot: [['kaz', 'murs'], ['lapli', 'toit'], ['momon', 'momon'], ['zanfan', 'zanfan'], ['somin', 'somin']],
    atelier: { id: 'mur-tomi', slot: 'murs', nom: 'un mur mixte bois et parpaings', ingr: [['🪵', 'Planches de bois'], ['🧱', 'Parpaings'], ['📐', 'Plan de la case']], note: 'Tu as fabriqué un mur mixte avec iakwfx. Les cases Tomi mêlaient bois et parpaings.' },
    quiz: [
      ['Qui ont lancé les cases Tomi ?', ['Louis Dubreuil et Maurice Tomi', 'Napoléon et Joséphine', 'Les voisins de Savanna'], 0, 'Louis Dubreuil et Maurice Tomi, entre 1961 et 1967.'],
      ['Quel est le slogan des cases Tomi ?', ['Une case pour le prix de trois œufs par jour', 'Une case pour un million', 'Une case sans murs'], 0, 'Une case pour le prix de trois œufs par jour.'],
      ['Comment est le toit de la case 61 « Carrousel » ?', ['Conique', 'Plat', 'En chaume'], 0, 'Le toit est conique. La case a quatre pièces.'],
      ['Qui prête de l\'argent aux familles ?', ['Le Crédit Agricole', 'Le facteur', 'Le volcan'], 0, 'Le Crédit Agricole prête de l\'argent pour construire.'],
      ['Que veut dire « travay » ?', ['Le travail', 'La travée', 'Le trésor'], 0, 'Travay veut dire le travail.'],
    ] },
  { id: 'zordi', nom: 'Kaz zordi', dates: '1990 à aujourd\'hui', cadre: 'Un quartier d\'aujourd\'hui, entre mer et montagne',
    intro: 'Zordi, la kaz garde sa varangue et son zardin, mais elle sait résister aux cyclones et chauffer l\'eau au soleil. Les anciens et les nouveaux savoir-faire se rencontrent.',
    ciel: 0x8fd0f5, brume: 0xb8e0f2, soleil: { elevation: 58, azimut: 205, intensite: 2.8, couleur: 0xffffff }, famille: [0xd9534f, 0x1f6fd1],
    mots: ['zordi', 'zardin', 'lapli', 'fet', 'lib', 'kaz'],
    dossier: ['La varangue, terrasse couverte, est souvent devenue un salon.', 'Le zardin créole est d\'abord ornemental : ses plantes sont arrivées par bateau.', 'Pour un cyclone : on ferme les volets, on attache ce qui peut s\'envoler et on reste à l\'abri.'],
    slots: ['toit', 'murs', 'fenetre', 'varangue', 'porte'],
    pieces: {
      toit: { nom: 'le toit', q: 'Quel toit pour résister au cyclone ?', ok: ['🏠', 'Tôle bien fixée, avec chauffe-eau solaire', 'Un toit bien attaché résiste mieux au vent, et le soleil chauffe l\'eau.'], faux: [['🌿', 'Chaume léger sans attache', 'Le vent l\'emporterait.'], ['📄', 'Toit de papier', 'La pli le ferait fondre.'], ['🎈', 'Toit gonflable', 'Il s\'envolerait au premier vent.']] },
      murs: { nom: 'les murs', q: 'Quels murs pour une kaz d\'aujourd\'hui ?', ok: ['🧱', 'Béton peint, solide', 'Des murs solides résistent au vent et à la pli.'], faux: [['📦', 'Murs de carton', 'Ils ne tiendraient pas à la pli.'], ['🌾', 'Murs de paille légère', 'Le vent les emporterait.'], ['🧊', 'Murs de glace', 'À La Réunion ? Non.']] },
      fenetre: { nom: 'les fenêtres', q: 'Comment protéger les fenêtres ?', ok: ['🪟', 'Volets anticycloniques', 'On les ferme avant le cyclone.'], faux: [['🧵', 'Rideaux fins', 'Le vent les arracherait.'], ['🔓', 'Fenêtres grandes ouvertes', 'Le vent entrerait dans la kaz.'], ['📄', 'Papier collé', 'Ça ne protège de rien.']] },
      varangue: { nom: 'la varangue', q: 'Que devient la varangue ?', ok: ['🛋️', 'Un salon ouvert sur le jardin', 'La varangue est souvent devenue un salon.'], faux: [['🗑️', 'Un débarras fermé', 'On perdrait le meilleur coin de la kaz.'], ['🏭', 'Une usine', 'Ce n\'est pas fait pour ça.'], ['🛸', 'Un hangar à fusées', 'Pas encore !']] },
      porte: { nom: 'la porte', q: 'Quelle porte pour la kaz ?', ok: ['🚪', 'Porte solide, bien fermée', 'Une porte solide protège du vent.'], faux: [['🍥', 'Porte en papier', 'Le vent la déchirerait.'], ['🔓', 'Pas de porte du tout', 'Le vent entrerait.'], ['🪁', 'Porte en tissu léger', 'Elle s\'envolerait.']] },
    },
    mot: [['kaz', 'murs'], ['lapli', 'toit'], ['zardin', 'zardin'], ['momon', 'momon'], ['zanfan', 'zanfan']],
    atelier: { id: 'volet', slot: 'fenetre', nom: 'des volets solides', ingr: [['🪟', 'Cadre de volet'], ['🔩', 'Visserie solide'], ['🎨', 'Peinture']], note: 'Tu as fabriqué des volets avec iakwfx. On les ferme avant un cyclone.' },
    quiz: [
      ['Que fait-on avant un cyclone ?', ['On ferme les volets et on s\'abrite', 'On monte sur le toit', 'On sort regarder le vent'], 0, 'On ferme les volets, on attache ce qui peut s\'envoler et on reste à l\'abri.'],
      ['Que devient souvent la varangue ?', ['Un salon', 'Une cave', 'Un garage à bateaux'], 0, 'La varangue est souvent devenue un salon.'],
      ['Comment sont arrivées les plantes du zardin créole ?', ['Par bateau', 'Par la neige', 'Par le volcan'], 0, 'Beaucoup de plantes du jardin créole sont arrivées par bateau.'],
      ['Que veut dire « zordi » ?', ['Aujourd\'hui', 'Hier', 'Demain'], 0, 'Zordi veut dire aujourd\'hui.'],
      ['Que veut dire « lib » ?', ['Libre', 'Le lit', 'La liberté des livres'], 0, 'Lib veut dire libre.'],
    ] },
];

// ---------------------------------------------------------------- plantes du zardin
export const PLANTES = [
  { id: 'letchi', ico: '🍒', nom: 'Letchi', note: 'Le letchi rouge : le fruit de Noël à La Réunion.' },
  { id: 'bananier', ico: '🍌', nom: 'Bananier', note: 'Le bananier pousse vite, avec de grandes feuilles.' },
  { id: 'cocotier', ico: '🥥', nom: 'Cocotier', note: 'Le cocotier aime le bord de mer.' },
  { id: 'ananas', ico: '🍍', nom: 'Ananas', note: 'L\'ananas pousse au ras du sol.' },
  { id: 'piment', ico: '🌶️', nom: 'Piment', note: 'Le piment relève le rougail.' },
  { id: 'flamboyant', ico: '🌺', nom: 'Flamboyant', note: 'Le flamboyant fleurit en rouge.' },
];

// ---------------------------------------------------------------- niveaux : 5 époques x 20
const TYPES = ['poser', 'poser', 'mots', 'poser', 'cyclone', 'poser', 'fabriquer', 'mots', 'poser', 'quiz',
  'poser', 'mots', 'planter', 'poser', 'cyclone', 'poser', 'fabriquer', 'mots', 'planter', 'inauguration'];
const TITRES = { poser: 'On monte la kaz', mots: 'Les mots de la kaz', cyclone: 'Cyclone !', fabriquer: 'À l\'atelier iakwfx', quiz: 'Le dossier d\'histoire', planter: 'Le zardin', inauguration: 'L\'inauguration' };
const CONSIGNES = {
  poser: 'Glisse la bonne pièce sur la kaz.', mots: 'Glisse chaque mot créole sur la partie qu\'il désigne.',
  cyclone: 'Un cyclone arrive. Glisse les bons gestes sur la kaz, vite !', fabriquer: 'Glisse les trois ingrédients sur l\'établi.',
  quiz: 'Réponds aux questions du dossier d\'histoire.', planter: 'Glisse les plantes dans le zardin.', inauguration: 'Termine la kaz, puis fais la fèt !',
};
export function niveauInfo(n) {
  n = Math.max(1, Math.min(NB_NIVEAUX, n));
  const e = Math.floor((n - 1) / NB_PAR_ERE), i = (n - 1) % NB_PAR_ERE + 1, era = ERES[e], type = TYPES[i - 1];
  return { n, e, i, era, type, nom: TITRES[type], consigne: CONSIGNES[type], d: (i - 1) / 19 + e * 0.12, finale: i === NB_PAR_ERE };
}

// ---------------------------------------------------------------- étapes d'un niveau
// étape : { prompt, cartes:[{ico,txt,sub,dest,note}], cibles:[slot...], kind }
function carteDe(p, bon) { return { ico: p[0], txt: p[1], note: p[2], dest: bon ? 'OK' : null }; }
function etapePoser(era, slot, r, nbFaux) {
  const p = era.pieces[slot], faux = melanger(p.faux, r).slice(0, nbFaux).map(c => carteDe(c, false));
  const cartes = melanger([carteDe(p.ok, true), ...faux], r);
  cartes.forEach(c => { if (c.dest === 'OK') c.dest = slot; });
  return { kind: 'poser', prompt: p.q, cartes, cibles: [slot], savoir: p.ok[2], slot };
}
export function creerEtapes(info, graine) {
  const r = rng(graine || info.n * 7919), era = info.era, etapes = [], d = info.d, nbF = d < 0.35 ? 2 : 3;
  const slots = era.slots;
  if (info.type === 'poser' || info.type === 'inauguration') {
    const nb = info.type === 'inauguration' ? slots.length : Math.min(slots.length, 2 + Math.floor((info.i - 1) / 5));
    const choisis = info.type === 'inauguration' ? slots.slice() : melanger(slots, r).slice(0, nb);
    choisis.forEach(s => etapes.push(etapePoser(era, s, r, nbF)));
  } else if (info.type === 'mots') {
    const nb = Math.min(era.mot.length, 3 + Math.floor((info.i - 1) / 8)), paires = melanger(era.mot, r).slice(0, nb);
    etapes.push({ kind: 'mots', prompt: 'Glisse chaque mot créole sur la partie de la kaz qu\'il désigne.',
      cartes: paires.map(([id, slot]) => ({ ico: '🗣️', txt: MOTS[id][0], sub: MOTS[id][1], dest: slot, note: MOTS[id][2], mot: id })), cibles: paires.map(p => p[1]),
      savoir: paires.map(p => MOTS[p[0]][0] + ' = ' + MOTS[p[0]][1]).join(' ; '), slot: null });
  } else if (info.type === 'cyclone') {
    const justes = [['🪟', 'Fermer les volets', 'fenetre', 'On ferme les volets avant le cyclone.'], ['🏠', 'Attacher le toit', 'toit', 'Un toit bien attaché résiste mieux au vent.'], ['🚪', 'Bien fermer la porte', 'porte', 'Une porte bien fermée garde le vent dehors.']];
    const fausses = melanger([['🧗', 'Monter sur le toit', 'Monter sur le toit pendant le vent est très dangereux.'], ['🔓', 'Ouvrir grand les fenêtres', 'Le vent entrerait dans la kaz.'], ['👀', 'Sortir regarder le vent', 'Il faut rester à l\'abri.']], r).slice(0, nbF - 1);
    const cibles = ['fenetre', 'toit', 'porte'];
    etapes.push({ kind: 'cyclone', prompt: 'Cyclone ! Glisse les bons gestes sur la kaz.', cartes: melanger([...justes.map(j => ({ ico: j[0], txt: j[1], dest: j[2], note: j[3] })), ...fausses.map(f => ({ ico: f[0], txt: f[1], dest: null, note: f[2] }))], r),
      cibles, savoir: 'Avant un cyclone : on ferme les volets, on attache ce qui peut s\'envoler et on reste à l\'abri.', slot: null, temps: Math.round(34 - d * 8) });
  } else if (info.type === 'fabriquer') {
    const a = era.atelier;
    etapes.push({ kind: 'fabriquer', prompt: 'Glisse les trois ingrédients sur l\'établi pour fabriquer ' + a.nom + '.', cartes: melanger(a.ingr, r).map(x => ({ ico: x[0], txt: x[1], dest: 'etabli' })), cibles: ['etabli'], savoir: a.note, slot: a.slot, atelier: a });
  } else if (info.type === 'planter') {
    const nb = Math.min(PLANTES.length, 3 + (info.i > 15 ? 1 : 0) + (info.e > 2 ? 1 : 0)), ps = melanger(PLANTES, r).slice(0, nb);
    etapes.push({ kind: 'planter', prompt: 'Glisse chaque plante dans un carré du zardin.', cartes: ps.map(p => ({ ico: p.ico, txt: p.nom, dest: 'jardin', note: p.note, plante: p.id })), cibles: ['jardin'], savoir: 'Le zardin créole est d\'abord ornemental : ses plantes sont arrivées par bateau.', slot: null });
  } else if (info.type === 'quiz') {
    melanger(era.quiz, r).slice(0, 3).forEach(q => etapes.push({ kind: 'quiz', prompt: q[0], reponses: q[1], bonne: q[2], savoir: q[3] }));
  }
  if (info.type !== 'quiz' && info.type !== 'inauguration' && info.type !== 'cyclone' && info.i % 2 === 0) {
    const q = melanger(era.quiz, r)[0]; etapes.push({ kind: 'quiz', prompt: q[0], reponses: q[1], bonne: q[2], savoir: q[3] });
  }
  if (info.type === 'inauguration') { const q = melanger(era.quiz, r).slice(0, 2); q.forEach(x => etapes.push({ kind: 'quiz', prompt: x[0], reponses: x[1], bonne: x[2], savoir: x[3] })); }
  return etapes;
}
export function compterExperiences() { return 6; }
