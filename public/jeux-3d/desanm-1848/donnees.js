// 20 désanm 1848 : les données du jeu.
// Créole : graphie de l'Académie de La Réunion (document cadre, exemples de la table des graphèmes) ;
// aucun mot n'est inventé : chaque mot vient du document cadre ou des textes officiels consultés (voir credits.md).
// Histoire : faits recoupés par au moins deux sources (voir credits.md).

// id : [créole, français]
export const MOTS = {
  bato: ['bato', 'bateau'], marsh: ['marsh', 'marcher'], kaz: ['kaz', 'maison'], mersi: ['mérsi', 'merci'], bord: ['bord', 'le bord, le rivage'],
  travay: ['travay', 'travail'], kann: ['kann', 'canne'], ankor: ['ankor', 'encore'], aster: ['astèr', 'maintenant'], avanse: ['avansé', 'avancer'],
  lib: ['lib', 'libre'], fet: ['fèt', 'fête'], desanm: ['désanm', 'décembre'], domoun: ['domoun', 'les gens, les personnes'], zordi: ['zordi', 'aujourd\'hui'],
  bann: ['bann', 'un groupe, les'], fanm: ['fanm', 'femme'], boug: ['boug', 'homme, gars'], marmay: ['marmay', 'enfant'], tonton: ['tonton', 'oncle'],
  kreol: ['kréol', 'créole'], lang: ['lang', 'langue'], koze: ['kozé', 'parler'], lekol: ['lékol', 'école'], kouzine: ['kouzine', 'cousine'],
  lontan: ['lontan', 'autrefois'], ravine: ['ravine', 'ravine'], ros: ['ros', 'roche'], pie: ['pié', 'pied'], liane: ['liane', 'liane'],
  gete: ['gété', 'regarder'], zie: ['zié', 'œil, yeux'], lev: ['lèv', 'se lever'], amare: ['amaré', 'attacher'], rale: ['ralé', 'tirer'],
  valiz: ['valiz', 'valise'], soulie: ['soulié', 'chaussure'], shapo: ['shapo', 'chapeau'], dann: ['dann', 'dans'], minui: ['minui', 'minuit'],
  tanbour: ['tanbour', 'tambour'], moring: ['moring', 'moringue (danse et jeu de combat)'], meyer: ['méyèr', 'meilleur'], poison: ['poison', 'poisson'], papa: ['papa', 'papa'],
  mang: ['mang', 'mangue'], zanana: ['zanana', 'ananas'], koko: ['koko', 'noix de coco'], gato: ['gato', 'gâteau'], fler: ['flèr', 'fleur'],
};

// ciel : [haut, milieu, bas] ; ambiance : aube | jour | pluie | soir | nuit
export const CHAPITRES = [
  { titre: 'Le bateau arrive', date: '13 octobre 1848', decor: 'Le port, au petit matin', ambiance: 'aube', ciel: ['#2b3f7a', '#f0a37a', '#ffd9a0'], mots: ['bato', 'marsh', 'kaz', 'mersi', 'bord'],
    fait: { t: 'Le 13 octobre 1848', x: 'Joseph Napoléon Sébastien Sarda Garriga, appelé Sarda Garriga, débarque à Saint-Denis. Il apporte le décret d\'abolition de l\'esclavage, voté en France le 27 avril 1848.' },
    quiz: [
      { q: 'Quel homme est envoyé à La Réunion pour appliquer le décret d\'abolition ?', c: ['Sarda Garriga', 'La Bourdonnais', 'Roland Garros', 'Edmond Albius'], b: 0 },
      { q: 'Dans quelle ville débarque-t-il ?', c: ['Saint-Denis', 'Saint-Pierre', 'Saint-Leu', 'Saint-Benoît'], b: 0 },
      { q: 'Quand le décret d\'abolition est-il voté en France ?', c: ['Le 27 avril 1848', 'Le 20 décembre 1848', 'En 1946', 'En 1983'], b: 0 },
    ] },
  { titre: 'Le décret est lu', date: '18 octobre 1848', decor: 'Les rues de la ville', ambiance: 'jour', ciel: ['#3a7fd0', '#a9dcf0', '#fff1c8'], mots: ['travay', 'kann', 'ankor', 'aster', 'avanse'],
    fait: { t: 'Deux mois pour finir la récolte', x: 'Le 18 octobre, Sarda Garriga promulgue le décret et le fait enregistrer. La liberté ne sera effective que deux mois plus tard, après la campagne sucrière.' },
    quiz: [
      { q: 'Combien de temps faut-il attendre, après la promulgation, pour que l\'abolition soit effective ?', c: ['Deux mois', 'Deux jours', 'Dix ans', 'Une semaine'], b: 0 },
      { q: 'Quelle récolte doit se terminer avant ?', c: ['La canne à sucre', 'Les letchis', 'Le café seulement', 'La vanille seulement'], b: 0 },
      { q: 'Quelle personne a promulgué le décret à La Réunion ?', c: ['Le commissaire général Sarda Garriga', 'Un roi', 'Un pirate', 'Un navigateur portugais'], b: 0 },
    ] },
  { titre: 'Le 20 décembre', date: '20 décembre 1848', decor: 'La place, en pleine lumière', ambiance: 'jour', ciel: ['#2f86e0', '#9fe0f5', '#fff6d6'], mots: ['lib', 'fet', 'desanm', 'domoun', 'zordi'],
    fait: { t: 'La proclamation', x: 'Le 20 décembre 1848, sur la place du Gouvernement, à Saint-Denis, Sarda Garriga proclame l\'abolition. Plus de 60 000 personnes deviennent libres.' },
    quiz: [
      { q: 'Quel jour l\'abolition est-elle proclamée à La Réunion ?', c: ['Le 20 décembre 1848', 'Le 14 juillet 1789', 'Le 1er janvier 1900', 'Le 19 mars 1946'], b: 0 },
      { q: 'Environ combien de personnes deviennent libres ?', c: ['Plus de 60 000', 'Environ 600', 'Environ 6 000', 'Plus de 600 000'], b: 0 },
      { q: 'Comment dit-on « le 20 décembre » en créole ?', c: ['Le 20 désanm', 'Le 14 juillet', 'Le 1er janvier', 'Le 25 mars'], b: 0 },
    ] },
  { titre: 'Une île qui change', date: '1848 et après', decor: 'Les champs de canne', ambiance: 'jour', ciel: ['#4a8ad0', '#bfe6f0', '#fff0c0'], mots: ['bann', 'fanm', 'boug', 'marmay', 'tonton'],
    fait: { t: 'Six personnes sur dix', x: 'En 1848, les personnes esclavisées représentent environ 60 % de la population de l\'île. Avec l\'abolition, elles deviennent libres et citoyens français.' },
    quiz: [
      { q: 'Quelle part de la population représentent les personnes libérées ?', c: ['Environ 60 %', 'Environ 6 %', 'Environ 1 %', 'Environ 100 %'], b: 0 },
      { q: 'Que deviennent les « nouveaux libres » ?', c: ['Des citoyens français', 'Des gouverneurs', 'Des soldats', 'Des marins'], b: 0 },
      { q: 'Dans l\'île, qui est le plus nombreux en 1848 ?', c: ['Les personnes qui vont être libérées', 'Les marins de passage', 'Les touristes', 'Les ingénieurs'], b: 0 },
    ] },
  { titre: 'Un nom pour chacun', date: '1848-1849', decor: 'La mairie et ses registres', ambiance: 'jour', ciel: ['#5a7fc8', '#d6e4f0', '#ffe6b8'], mots: ['kreol', 'lang', 'koze', 'lekol', 'kouzine'],
    fait: { t: 'Plus de 21 000 noms', x: 'Les registres spéciaux donnent plus de 21 000 noms aux personnes libérées. Ils sont distribués dans les 12 communes de l\'époque et préparent l\'état civil moderne.' },
    quiz: [
      { q: 'Environ combien de nouveaux noms ont été donnés ?', c: ['Plus de 21 000', 'Environ 21', 'Environ 210', 'Plus de 2 millions'], b: 0 },
      { q: 'Combien de communes comptait l\'île à cette époque ?', c: ['12', '24', '5', '40'], b: 0 },
      { q: 'À quoi servent ces registres ?', c: ['À inscrire chaque personne et à préparer l\'état civil', 'À compter les cyclones', 'À noter la météo', 'À vendre des terres'], b: 0 },
    ] },
  { titre: 'Une journée calme', date: '20 décembre 1848', decor: 'Les ravines et la forêt', ambiance: 'pluie', ciel: ['#5d6d7e', '#9fb0b8', '#d6dcd0'], mots: ['lontan', 'ravine', 'ros', 'pie', 'liane'],
    fait: { t: 'Un calme qui ne dit pas tout', x: 'À La Réunion, la proclamation se passe dans le calme. Les historiens rappellent que ce calme ne veut pas dire que l\'esclavage était plus doux : il y a eu des résistances, comme la révolte de Saint-Leu en 1811.' },
    quiz: [
      { q: 'Comment se passe la proclamation à La Réunion ?', c: ['Dans le calme', 'Dans un grand désordre', 'Elle n\'a pas lieu', 'Elle est annulée'], b: 0 },
      { q: 'En quelle année a lieu la révolte de Saint-Leu ?', c: ['1811', '1848', '1946', '1983'], b: 0 },
      { q: 'Que disent les historiens de ce calme ?', c: ['Il ne prouve pas un esclavage plus doux', 'Il prouve que tout était simple', 'Il n\'existe pas', 'Il est une légende'], b: 0 },
    ] },
  { titre: 'Citoyens !', date: 'Avril 1849', decor: 'La salle de vote', ambiance: 'jour', ciel: ['#3c7fd8', '#a8d8f4', '#fff2cf'], mots: ['gete', 'zie', 'lev', 'amare', 'rale'],
    fait: { t: 'Les premières élections', x: 'Inscrire chaque nom permet de préparer les élections d\'avril 1849. La IIe République instaure le suffrage universel masculin : les hommes adultes votent.' },
    quiz: [
      { q: 'Quelles élections les registres préparent-ils ?', c: ['Celles d\'avril 1849', 'Celles de 1983', 'Celles de 2000', 'Aucune'], b: 0 },
      { q: 'Qui peut voter avec le suffrage universel masculin ?', c: ['Les hommes adultes', 'Seulement les planteurs', 'Les enfants', 'Personne'], b: 0 },
      { q: 'Quel régime politique instaure ce suffrage ?', c: ['La IIe République', 'La monarchie absolue', 'L\'Empire romain', 'Un royaume voisin'], b: 0 },
    ] },
  { titre: 'Du travail pour tous', date: 'Après 1848', decor: 'Les routes de la canne', ambiance: 'soir', ciel: ['#4a3a7a', '#e0705a', '#ffc27a'], mots: ['valiz', 'soulie', 'shapo', 'dann', 'minui'],
    fait: { t: 'De nouveaux arrivants', x: 'Après l\'abolition, les grands propriétaires font venir des dizaines de milliers de travailleurs : des Africains, des Malgaches, des Indiens et d\'autres. L\'île devient de plus en plus métissée.' },
    quiz: [
      { q: 'Que font venir les grands propriétaires après 1848 ?', c: ['Des dizaines de milliers de travailleurs', 'Des fusées', 'Des trains électriques', 'Des cyclones'], b: 0 },
      { q: 'D\'où viennent ces travailleurs ?', c: ['D\'Afrique, de Madagascar, d\'Inde et d\'ailleurs', 'Seulement d\'un village voisin', 'De la Lune', 'D\'aucun endroit'], b: 0 },
      { q: 'Comment devient la population de l\'île ?', c: ['De plus en plus métissée', 'Identique pour toujours', 'Vide', 'Uniquement européenne'], b: 0 },
    ] },
  { titre: 'La mémoire s\'organise', date: '30 juin 1983', decor: 'Les tambours du soir', ambiance: 'soir', ciel: ['#3a2f6e', '#d85a7a', '#ffb070'], mots: ['tanbour', 'moring', 'meyer', 'poison', 'papa'],
    fait: { t: 'Un jour férié', x: 'Depuis la loi du 30 juin 1983, le 20 décembre est un jour férié à La Réunion. On l\'appelle la fête de la Liberté, ou Fèt Kaf, qu\'on a longtemps appelée « fête des Cafres ».' },
    quiz: [
      { q: 'Depuis quelle année le 20 décembre est-il férié à La Réunion ?', c: ['1983', '1848', '1946', '2020'], b: 0 },
      { q: 'Quel autre nom donne-t-on à cette fête ?', c: ['La fête de la Liberté (Fèt Kaf)', 'La fête du Nouvel an chinois', 'Le carnaval de Rio', 'La fête des Rois'], b: 0 },
      { q: 'Qu\'est-ce qui est devenu un jour férié ?', c: ['Le 20 décembre', 'Le 1er avril', 'Le 25 mars', 'Aucun jour'], b: 0 },
    ] },
  { titre: 'Fèt Kaf', date: 'Chaque 20 désanm', decor: 'La grande fête, de nuit', ambiance: 'nuit', ciel: ['#050a24', '#1c2a6a', '#6a3a7a'], mots: ['gato', 'zanana', 'mang', 'koko', 'fler'],
    fait: { t: 'Hommage et vivre ensemble', x: 'Chaque 20 désanm, on rend hommage aux ancêtres et on célèbre le vivre ensemble, avec le maloya, musique inscrite au patrimoine immatériel de l\'humanité par l\'UNESCO. Le Gran 20 Désanm se tient au musée de Villèle depuis 2018.' },
    quiz: [
      { q: 'Quelle musique accompagne souvent la fête du 20 désanm ?', c: ['Le maloya', 'L\'opéra', 'Le jazz de la Nouvelle-Orléans', 'La valse viennoise'], b: 0 },
      { q: 'Que rend-on au 20 désanm ?', c: ['Hommage aux ancêtres', 'Hommage aux cyclones', 'Hommage au volcan seulement', 'Aucun hommage'], b: 0 },
      { q: 'Où se tient le Gran 20 Désanm depuis 2018 ?', c: ['Au musée de Villèle', 'Au Piton des Neiges', 'Au port de Maurice', 'Dans un avion'], b: 0 },
    ] },
];

export const NB_CHAP = CHAPITRES.length, NB_NIVEAUX = NB_CHAP * 10;

// Les 10 niveaux d'un chapitre : type, mots joués (indices dans mots du chapitre), nom du niveau
const PLAN = [
  { type: 'run', m: [0], nom: 'Attrape les lettres' },
  { type: 'run', m: [1], nom: 'Attrape les lettres' },
  { type: 'paires', m: [0, 1], nom: 'Relie les mots' },
  { type: 'run', m: [2], nom: 'Attrape les lettres' },
  { type: 'quizmots', m: [0, 1, 2], nom: 'Que veut dire ?' },
  { type: 'run', m: [3], nom: 'Attrape les lettres' },
  { type: 'run', m: [4], nom: 'Attrape les lettres' },
  { type: 'paires', m: [0, 1, 2, 3, 4], nom: 'Relie les mots' },
  { type: 'quizhist', m: [], nom: 'Questions d\'histoire' },
  { type: 'run', m: [3, 4, 0], nom: 'Le grand relais', finale: true },
];

export function niveauInfo(n) {                      // n de 1 à 100
  const c = Math.floor((n - 1) / 10), k = (n - 1) % 10, ch = CHAPITRES[c], p = PLAN[k];
  return { n, c, k: k + 1, ch, type: p.type, nom: p.nom, finale: !!p.finale, mots: p.m.map(i => ch.mots[i]), d: (n - 1) / 99 };
}
export const graphemes = s => Array.from(s.normalize('NFC'));
export const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const LETTRES_LEURRES = 'abdefgiklmnoprstuvyzéèou'.split('');
