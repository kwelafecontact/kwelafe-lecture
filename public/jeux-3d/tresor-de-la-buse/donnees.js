// Le trésor de La Buse : données du jeu (histoire, lieux, butin, parchemins, niveaux).
// Les faits viennent de sources publiques recoupées (voir credits.md). Quand deux sources se contredisent, le texte le dit.

export const rng = seed => { let a = (seed >>> 0) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

// ------------------------------------------------------------------ carnet d'histoire : chaque fait se débloque en jouant
export const FAITS = [
  { id: 'qui', ch: 0, t: 'Olivier Levasseur, dit La Buse', x: "La Buse est un pirate français né à Calais. Son surnom vient de la buse, un oiseau de proie rapide : il attaquait vite et fort. Sa date de naissance change selon les sources, entre 1688 et 1695." },
  { id: 'vierge', ch: 0, t: 'La Vierge du Cap', x: "Le 8 avril 1721, La Buse et son compagnon John Taylor capturent près de La Réunion un grand navire portugais, le Nossa Senhora do Cabo, la Vierge du Cap. Il était en réparation devant Saint-Denis." },
  { id: 'passagers', ch: 0, t: 'Des passagers de marque', x: "À bord se trouvaient le vice-roi de Goa qui rentrait au Portugal, le comte d'Ericeira, et l'archevêque de Goa. Le navire transportait de l'or, de l'argent, des perles, des diamants et des soieries." },
  { id: 'capitale', ch: 1, t: 'Saint-Paul, ancienne capitale', x: "Saint-Paul fut la capitale de l'île Bourbon jusqu'en 1738. Cette année-là, Saint-Denis a pris sa place, grâce à une rade jugée plus sûre." },
  { id: 'prise', ch: 1, t: 'La prise conduite à Saint-Paul', x: "Après leur victoire, les pirates ont conduit le grand navire dans la baie de Saint-Paul. La Buse l'a ensuite rebaptisé « Le Victorieux »." },
  { id: 'tombe', ch: 1, t: 'Une tombe symbolique', x: "La tombe de La Buse au cimetière marin de Saint-Paul est un mémorial. Le cimetière n'a été créé qu'en 1788, cinquante-huit ans après la mort du pirate : il n'y repose pas." },
  { id: 'galets', ch: 2, t: 'La Pointe des Galets', x: "La côte ouest garde des plages de galets, des cailloux lisses polis par la mer. Les pirates et les marins cherchaient des rades abritées pour réparer leurs navires." },
  { id: 'amnistie', ch: 2, t: 'Une amnistie refusée', x: "En 1724, La Buse envoie un négociateur au gouverneur de Bourbon pour obtenir le pardon offert aux pirates. Mais les autorités voulaient récupérer une grande part du butin, et l'accord n'a pas abouti." },
  { id: 'sable-noir', ch: 3, t: 'Le sable noir', x: "À l'Étang-Salé, le sable est noir : c'est de la roche volcanique broyée par l'océan. Les filaos, des arbres au feuillage léger, bordent la plage." },
  { id: 'croix', ch: 3, t: 'La croix de feu de Goa', x: "Selon la légende, le butin contenait une croix ornée de diamants, la « croix de feu de Goa ». Personne ne l'a jamais retrouvée." },
  { id: 'lagon', ch: 4, t: 'Le lagon de l\'ouest', x: "Sur la côte ouest, des récifs de corail forment un lagon d'eau calme et peu profonde. C'est un abri naturel, mais aussi un piège pour les navires qui s'en approchent trop." },
  { id: 'partage', ch: 4, t: 'La dispute et le partage', x: "En 1722, Taylor et La Buse se séparent après une dispute. Ils se sont partagé le butin de la Vierge du Cap, mais aucun inventaire fiable n'existe." },
  { id: 'sel', ch: 5, t: 'Les salines de la Pointe au Sel', x: "Près de Saint-Leu, la mer s'évapore dans des bassins : on y récolte du sel. Le littoral de l'ouest est sec et ensoleillé, bien différent des hauts de l'île." },
  { id: 'madagascar', ch: 5, t: 'Madagascar, base de pirates', x: "À la fin du XVIIe siècle, Madagascar devient une base importante pour les pirates de l'océan Indien : ils y réparent leurs navires, revendent leurs prises et font du commerce avec l'île Bourbon." },
  { id: 'grande-anse', ch: 6, t: 'Grande Anse', x: "Sur la côte sud, Grande Anse est l'une des plus belles plages de sable clair de l'île, bordée de cocotiers. Rare au milieu des côtes de roche volcanique." },
  { id: 'cacher', ch: 6, t: 'Où cacher un trésor ?', x: "Une légende dit que La Buse aurait caché son butin dans l'océan Indien, sur une île déserte. Mais on n'a trouvé aucune preuve certaine qu'un trésor enterré existe." },
  { id: 'lave', ch: 7, t: 'Sainte-Rose et la lave de 1977', x: "En 1977, la lave du volcan a coulé jusqu'à Piton Sainte-Rose et s'est arrêtée devant la petite église Notre-Dame-des-Laves. La côte est faite de roche noire." },
  { id: 'capture', ch: 8, t: 'La Buse est capturé', x: "Après des années de fuite, La Buse est pris à Madagascar, près de Fort-Dauphin selon la lettre du gouverneur Dumas, par le capitaine d'Hermitte du navire La Méduse. Il est ramené à Bourbon." },
  { id: 'fin', ch: 8, t: 'Le 7 juillet 1730', x: "La Buse est jugé puis exécuté à Bourbon le 7 juillet 1730. Selon la lettre du gouverneur Dumas, la scène se passe sur la plage de Saint-Denis ; certains auteurs citent Saint-Paul." },
  { id: 'parchemin', ch: 9, t: 'Mon trésor à qui saura comprendre', x: "La légende raconte qu'avant de mourir, La Buse aurait lancé à la foule un parchemin codé en criant cette phrase. Mais aucun document de l'époque ne parle de ce cryptogramme : il apparaît dans un livre de 1934." },
  { id: 'cryptogramme', ch: 9, t: 'Un cryptogramme de 17 lignes', x: "Le texte publié en 1934 par Charles de La Roncière compte 17 lignes de signes et de lettres. Personne n'a jamais réussi à le lire avec certitude." },
  { id: 'seychelles', ch: 9, t: 'Bel Ombre, aux Seychelles', x: "En 1923, Rose Savy découvre des signes gravés dans les rochers de Bel Ombre, sur l'île de Mahé. Reginald Cruise-Wilkins y cherche le trésor pendant 27 ans, jusqu'en 1977, puis son fils John continue." },
  { id: 'mystification', ch: 9, t: 'Un trésor, une légende ?', x: "Des historiens pensent que le cryptogramme est une mystification. Les estimations de la valeur du trésor varient énormément selon les auteurs. Et si le vrai trésor était l'histoire elle-même ?" },
];

// ------------------------------------------------------------------ les dix lieux (10 niveaux chacun)
export const CHAPITRES = [
  { id: 'saint-denis', nom: 'La rade de Saint-Denis', an: '1721', sable: ['#e8d3a0', '#c9ad78'], mer: ['#37c4c8', '#0a6e8c'], herbe: '#4d7a32', roche: '#4a4540', veg: 'filao', heure: 16.8, profil: 'plage' },
  { id: 'saint-paul', nom: 'La baie de Saint-Paul', an: '1721', sable: ['#d8c9a8', '#b3a280'], mer: ['#2bb0c0', '#0b6584'], herbe: '#55803a', roche: '#3f3b38', veg: 'cocotier', heure: 15.2, profil: 'plage' },
  { id: 'galets', nom: 'La Pointe des Galets', an: '1724', sable: ['#a9a59b', '#7f7b72'], mer: ['#2f9db4', '#0c5878'], herbe: '#5b7a3a', roche: '#3a3733', veg: 'vacoa', heure: 13.5, profil: 'galets' },
  { id: 'etang-sale', nom: 'Le sable noir de l\'Étang-Salé', an: '1724', sable: ['#4a4a50', '#2c2c32'], mer: ['#2e9aa8', '#0b4c66'], herbe: '#3f6a2c', roche: '#1f1f23', veg: 'filao', heure: 11.5, profil: 'plage' },
  { id: 'saint-gilles', nom: 'Le lagon de Saint-Gilles', an: '1722', sable: ['#f1e2b6', '#d8c28a'], mer: ['#52e0d0', '#16a7b8'], herbe: '#5d8f3c', roche: '#5a5148', veg: 'cocotier', heure: 12.5, profil: 'lagon' },
  { id: 'saint-leu', nom: 'La Pointe au Sel', an: '1722', sable: ['#ddc89a', '#b79b66'], mer: ['#2aa6c2', '#0a5a86'], herbe: '#7c8a44', roche: '#554a40', veg: 'vacoa', heure: 14.5, profil: 'falaise' },
  { id: 'grande-anse', nom: 'Grande Anse', an: '1725', sable: ['#f6ecc9', '#e0d09c'], mer: ['#4fd6cf', '#1a98ae'], herbe: '#4f8a38', roche: '#60564c', veg: 'cocotier', heure: 10.5, profil: 'plage' },
  { id: 'sainte-rose', nom: 'La côte de lave de Sainte-Rose', an: '1728', sable: ['#3b3a3e', '#232226'], mer: ['#2a8aa0', '#0a4358'], herbe: '#3f6030', roche: '#1b1a1d', veg: 'vacoa', heure: 9.2, profil: 'lave' },
  { id: 'fort-dauphin', nom: 'Fort-Dauphin, Madagascar', an: '1728', sable: ['#d4a070', '#a8744a'], mer: ['#2aa090', '#0b5a6a'], herbe: '#6a8a38', roche: '#6a4838', veg: 'filao', heure: 17.6, profil: 'plage' },
  { id: 'bel-ombre', nom: 'Bel Ombre, Seychelles', an: 'la légende', sable: ['#f4ead2', '#dcc9a0'], mer: ['#46e0e0', '#0fa0b8'], herbe: '#3f8a3a', roche: '#8a8a88', veg: 'cocotier', heure: 18.0, profil: 'granite' },
];

// ------------------------------------------------------------------ le butin de la Vierge du Cap (album à compléter) : 40 pièces, 8 pages de 5
export const BUTIN = [
  // page 1 : monnaies
  { id: 'doublon', n: 'Doublon d\'or', e: '🪙', p: 0, x: "Pièce d'or espagnole, la monnaie que les pirates préféraient : elle valait partout." },
  { id: 'piastre', n: 'Piastre d\'argent', e: '⚪', p: 0, x: "La « pièce de huit » circulait dans le monde entier au XVIIIe siècle." },
  { id: 'moidore', n: 'Moïdore portugaise', e: '🟡', p: 0, x: "Pièce d'or du Portugal, la patrie du navire capturé." },
  { id: 'roupie', n: 'Roupie de Goa', e: '🔘', p: 0, x: "Les marchands de Goa payaient en roupies d'argent." },
  { id: 'pagode', n: 'Pagode d\'or', e: '🏯', p: 0, x: "Pièce d'or de l'Inde du Sud, très recherchée." },
  // page 2 : pierres
  { id: 'diamant', n: 'Diamant brut', e: '💎', p: 1, x: "Les diamants venaient des mines de l'Inde, que Goa exportait vers l'Europe." },
  { id: 'perle', n: 'Perle fine', e: '🦪', p: 1, x: "Les coffres de perles de la Vierge du Cap sont cités dans les récits." },
  { id: 'rubis', n: 'Rubis de Ceylan', e: '🔴', p: 1, x: "Pierre rouge très prisée, venue de l'île de Ceylan." },
  { id: 'emeraude', n: 'Émeraude', e: '🟢', p: 1, x: "Pierre verte, symbole de richesse des cours d'Asie." },
  { id: 'saphir', n: 'Saphir bleu', e: '🔵', p: 1, x: "Gemme d'un bleu profond, comme la mer qui cachait les pirates." },
  // page 3 : objets précieux
  { id: 'lingot', n: 'Lingot d\'or', e: '🧈', p: 2, x: "Des barres d'or figurent parmi les richesses décrites à bord du navire." },
  { id: 'collier', n: 'Collier de perles', e: '📿', p: 2, x: "Bijou de cour, porté par les grandes familles de Goa." },
  { id: 'bague', n: 'Bague du vice-roi', e: '💍', p: 2, x: "Le vice-roi de Goa voyageait avec des objets de grande valeur." },
  { id: 'couronne', n: 'Couronne de bronze', e: '👑', p: 2, x: "Un objet d'apparat, comme ceux que les récits prêtent à la cour de Goa." },
  { id: 'coupe', n: 'Coupe d\'argent', e: '🏆', p: 2, x: "Vaisselle d'argent, utilisée lors des grands repas à bord." },
  // page 4 : objets de culte
  { id: 'croix', n: 'Croix ornée', e: '✝️', p: 3, x: "La légende parle d'une croix de diamants, la « croix de feu de Goa »." },
  { id: 'calice', n: 'Calice sacré', e: '🍷', p: 3, x: "L'archevêque de Goa transportait des vases sacrés, que La Buse aurait proposé de rendre en 1724." },
  { id: 'encensoir', n: 'Encensoir doré', e: '🔔', p: 3, x: "Objet de cérémonie qui diffuse l'encens." },
  { id: 'reliquaire', n: 'Reliquaire', e: '📦', p: 3, x: "Petit coffret précieux de l'Église." },
  { id: 'chapelet', n: 'Chapelet d\'ivoire', e: '🧿', p: 3, x: "Collier de prière, parfois en ivoire ou en bois précieux." },
  // page 5 : marchandises
  { id: 'soie', n: 'Rouleau de soie', e: '🧵', p: 4, x: "Les soieries d'Asie faisaient partie des cargaisons les plus recherchées." },
  { id: 'epices', n: 'Sac d\'épices', e: '🌶️', p: 4, x: "Poivre, clou de girofle, cannelle : les épices valaient de l'argent." },
  { id: 'porcelaine', n: 'Vase de porcelaine', e: '🏺', p: 4, x: "La porcelaine de Chine voyageait sur les mêmes routes." },
  { id: 'ivoire', n: 'Défense d\'ivoire', e: '🦷', p: 4, x: "L'ivoire d'Afrique et d'Asie était un commerce courant, aujourd'hui interdit." },
  { id: 'cafe', n: 'Sac de café', e: '☕', p: 4, x: "Bourbon est devenue célèbre pour son café au XVIIIe siècle." },
  // page 6 : navigation
  { id: 'boussole', n: 'Boussole de cuivre', e: '🧭', p: 5, x: "Sans elle, impossible de naviguer loin des côtes." },
  { id: 'longue-vue', n: 'Longue-vue', e: '🔭', p: 5, x: "Elle servait à repérer les voiles à l'horizon." },
  { id: 'sextant', n: 'Octant', e: '📐', p: 5, x: "Instrument pour mesurer la hauteur du soleil et trouver sa latitude." },
  { id: 'carte', n: 'Carte marine', e: '🗺️', p: 5, x: "Les cartes de l'océan Indien valaient parfois autant que l'or." },
  { id: 'cloche', n: 'Cloche du navire', e: '🛎️', p: 5, x: "Elle rythmait les quarts de l'équipage." },
  // page 7 : vie à bord
  { id: 'pipe', n: 'Pipe en terre', e: '🪈', p: 6, x: "Les pipes en terre cassent facilement : on en retrouve beaucoup dans les épaves." },
  { id: 'rhum', n: 'Bouteille de rhum', e: '🍾', p: 6, x: "Le rhum a longtemps fait partie de la ration à bord, dans l'océan Indien comme ailleurs." },
  { id: 'gobelet', n: 'Gobelet d\'étain', e: '🥤', p: 6, x: "Vaisselle simple de l'équipage." },
  { id: 'des', n: 'Dés en os', e: '🎲', p: 6, x: "Les marins jouaient aux dés pendant les longues traversées." },
  { id: 'pistolet', n: 'Pistolet à silex', e: '🔫', p: 6, x: "Arme de bord de l'époque ; John Cruise-Wilkins dit en avoir trouvé de semblables à Bel Ombre." },
  // page 8 : mystères
  { id: 'cle', n: 'Clé de fer', e: '🗝️', p: 7, x: "À Bel Ombre, une encoche en forme de serrure a été vue dans le rocher : la légende adore les clés." },
  { id: 'parchemin', n: 'Page du parchemin', e: '📜', p: 7, x: "Un morceau du fameux cryptogramme de 17 lignes." },
  { id: 'compas', n: 'Compas d\'Hercule', e: '⚙️', p: 7, x: "Reginald Cruise-Wilkins pensait que le texte parlait des douze travaux d'Hercule." },
  { id: 'etoile', n: 'Étoile de mer dorée', e: '⭐', p: 7, x: "Un clin d'œil de l'océan Indien : les étoiles de mer se cachent dans les lagons." },
  { id: 'letchi-or', n: 'Letchi précieux', e: '🍒', p: 7, x: "Le vrai trésor de La Réunion : le letchi rouge, sucré et brillant." },
];
export const PAGES_BUTIN = ['Monnaies', 'Pierres précieuses', 'Objets précieux', 'Objets de culte', 'Marchandises', 'Navigation', 'La vie à bord', 'Mystères'];

// ------------------------------------------------------------------ parchemins à déchiffrer : le texte est la clé de l'histoire
export const PARCHEMINS = [
  "LA BUSE EST NE A CALAIS",
  "LA VIERGE DU CAP VENAIT DE GOA",
  "LE VICE ROI ETAIT A BORD DU NAVIRE",
  "LE VICTORIEUX ETAIT LE NOM DU NAVIRE DE LA BUSE",
  "SAINT PAUL FUT LA CAPITALE JUSQU EN 1738",
  "TAYLOR ET LA BUSE SE SEPARENT EN 1722",
  "LE CRYPTOGRAMME COMPTE DIX SEPT LIGNES",
  "ON CHERCHE LE TRESOR A BEL OMBRE DEPUIS 1923",
  "LA BUSE FUT PRIS PRES DE FORT DAUPHIN",
  "LA TOMBE DE SAINT PAUL EST UN MEMORIAL",
  "LA LAVE DE 1977 S EST ARRETEE DEVANT L EGLISE",
  "LES PIRATES VENDAIENT LEURS PRISES A MADAGASCAR",
];

// ------------------------------------------------------------------ faveurs : une au choix parmi trois avant chaque niveau (aucun achat, aucun minuteur)
export const FAVEURS = [
  { id: 'perroquet', n: 'Perroquet éclaireur', e: '🦜', x: 'Un perroquet te montre où se cache le coffre.' },
  { id: 'maree', n: 'Marée amie', e: '🌊', x: 'La marée monte deux fois plus lentement.' },
  { id: 'pelle', n: 'Pelle d\'argent', e: '⛏️', x: 'Tu creuses presque deux fois plus vite.' },
  { id: 'bottes', n: 'Bottes de sept lieues', e: '🥾', x: 'Tu cours bien plus vite.' },
  { id: 'lanterne', n: 'Lanterne magique', e: '🏮', x: 'Ta lumière porte plus loin, même la nuit.' },
  { id: 'aimant', n: 'Aimant à doublons', e: '🧲', x: 'Les pièces viennent à toi de plus loin.' },
  { id: 'bouclier', n: 'Gilet de marin', e: '🦺', x: 'Le prochain coup ne te touche pas.' },
  { id: 'coquille', n: 'Coquille géante', e: '🐚', x: 'Ton détecteur entend beaucoup plus loin.' },
];

// ------------------------------------------------------------------ améliorations au camp (se gagnent avec les doublons trouvés, jamais avec de l'argent)
export const OUTILS = [
  { id: 'pelle', n: 'La pelle', e: '⛏️', max: 5, x: n => `Creuser prend ${(1.05 * Math.pow(0.9, n)).toFixed(2)} s.`, cout: n => 40 + n * 55 },
  { id: 'boussole', n: 'La coquille-boussole', e: '🐚', max: 5, x: n => `Elle entend à ${(7 + n * 1.2).toFixed(1)} pas.`, cout: n => 45 + n * 60 },
  { id: 'bottes', n: 'Les bottes', e: '🥾', max: 5, x: n => `Tu cours ${Math.round(100 + n * 6)} % plus vite.`, cout: n => 35 + n * 50 },
  { id: 'lanterne', n: 'La lanterne', e: '🏮', max: 5, x: n => `Elle éclaire ${(4 + n * 0.7).toFixed(1)} pas à la nuit.`, cout: n => 50 + n * 65 },
];

// ------------------------------------------------------------------ plan des 100 niveaux : une nouveauté tous les 2 ou 3 niveaux, un boss tous les 10
export const NOUVEAUTES = { 2: 'maree', 4: 'crabes', 7: 'ferraille', 9: 'perroquet', 12: 'pluie', 15: 'boulets', 18: 'nuit', 22: 'brume', 26: 'cle', 31: 'fantome', 38: 'tempete', 46: 'rapide', 55: 'dunes', 64: 'double', 77: 'mirage' };
export const TWIST_NOM = { maree: 'Marée montante', crabes: 'Crabes voleurs', ferraille: 'Trouvailles trompeuses', perroquet: 'Perroquet éclaireur', pluie: 'Pluie tropicale', boulets: 'Boulets rouillés', nuit: 'Nuit à la lanterne', brume: 'Brume du matin', cle: 'Coffre verrouillé', fantome: 'Le fantôme du Victorieux', tempete: 'Tempête', rapide: 'Marée rapide', dunes: 'Grandes dunes', double: 'Deux coffres', mirage: 'Faux coffres' };
export const TWIST_ICONE = { maree: '🌊', crabes: '🦀', ferraille: '🔩', perroquet: '🦜', pluie: '🌧️', boulets: '💣', nuit: '🌙', brume: '🌫️', cle: '🗝️', fantome: '👻', tempete: '⛈️', rapide: '⏩', dunes: '🏜️', double: '📦', mirage: '✨' };
export const TWIST_AIDE = {
  maree: 'La mer monte et descend : les trous près de l\'eau se découvrent à marée basse.',
  crabes: 'Les crabes volent tes pièces. Cours après eux pour les récupérer !',
  ferraille: 'Clous et bouchons trompent le détecteur : écoute le son et lis la couleur.',
  perroquet: 'Un perroquet te souffle où chercher.',
  pluie: 'La pluie brouille le détecteur : approche-toi.',
  boulets: 'Un anneau brun-rouge annonce un boulet rouillé : ne creuse pas là !',
  nuit: 'La nuit, ta lanterne est ta seule lumière.',
  brume: 'La brume cache le fond de la plage.',
  cle: 'Le coffre est verrouillé : trouve d\'abord la clé de fer.',
  fantome: 'Le fantôme s\'approche quand tu creuses. Bouge vite !',
  tempete: 'Vent, pluie et vagues : la plage change vite.',
  rapide: 'La marée va plus vite : choisis bien tes trous.',
  dunes: 'Des dunes plus grandes cachent des coins entiers.',
  double: 'Deux coffres sont cachés : un seul est le vrai.',
  mirage: 'Des faux coffres se cachent : le vrai brille plus fort.',
};
export const BOSS = [
  { id: 'crabe', nom: 'Le crabe géant', e: '🦀', x: 'Un crabe énorme garde les trois marques. Creuse-les dans l\'ordre 1, 2, 3 !' },
  { id: 'crabe', nom: 'Le crabe des galets', e: '🦀', x: 'Il est lent mais costaud. Creuse les marques dans l\'ordre !' },
  { id: 'fantome', nom: 'Le fantôme du capitaine', e: '👻', x: 'Il rôde dans l\'ombre. Garde ta lanterne et creuse dans l\'ordre !' },
  { id: 'crabe', nom: 'Le tourlourou noir', e: '🦀', x: 'Le sable noir cache bien les marques. Dans l\'ordre !' },
  { id: 'fantome', nom: 'L\'équipage du lagon', e: '👻', x: 'Les fantômes du Victorieux veillent. Dans l\'ordre !' },
  { id: 'tempete', nom: 'La grande vague', e: '🌊', x: 'La mer monte vite. Creuse les trois marques avant qu\'elle ne les couvre !' },
  { id: 'crabe', nom: 'La reine des crabes', e: '🦀', x: 'Elle vole plus vite qu\'une autre. Dans l\'ordre !' },
  { id: 'tempete', nom: 'La tempête de lave', e: '⛈️', x: 'Éclairs sur la roche noire. Dans l\'ordre, et vite !' },
  { id: 'fantome', nom: 'Le spectre de La Buse', e: '👻', x: 'Le capitaine lui-même te surveille. Dans l\'ordre !' },
  { id: 'final', nom: 'Le gardien du cryptogramme', e: '🔱', x: 'Crabe, fantôme et marée à la fois. Trois marques, dans l\'ordre !' },
];

// ------------------------------------------------------------------ génération d'un niveau (déterministe : même numéro, même plage)
export function paramsNiveau(n, mode) {
  const c = Math.min(9, Math.floor((n - 1) / 10)), i = (n - 1) % 10, boss = i === 9;
  const r = rng(n * 7919 + 101), doux = mode === 'trankil';
  const intro = NOUVEAUTES[n] || null;
  const dispo = Object.entries(NOUVEAUTES).filter(([k]) => +k <= n).map(([, v]) => v);
  const actifs = new Set();
  if (intro) actifs.add(intro);
  for (const t of dispo) { const p = t === 'maree' ? 0.9 : t === 'crabes' ? 0.55 : 0.34; if (r() < p) actifs.add(t); }
  if (doux) { actifs.delete('fantome'); actifs.delete('boulets'); if (r() < 0.5) actifs.delete('tempete'); }
  if (n >= 2 && !actifs.has('maree') && r() < 0.8) actifs.add('maree');
  if (actifs.has('tempete')) { actifs.add('pluie'); actifs.add('maree'); }
  if (actifs.has('fantome')) actifs.add('nuit');
  if (actifs.has('double') && actifs.has('mirage')) actifs.delete('double');
  const chap = CHAPITRES[c];
  const k = n / 100;
  const L = {
    n, c, i, boss, mode, chap, twists: [...actifs], intro,
    W: 20 + c * 0.7, H: 30 + c * 0.9,
    graine: n * 104729 + 7,
    pieces: Math.min(24, 6 + Math.floor(n / 6) + (boss ? 3 : 0)),
    bijoux: 1 + (n % 3 === 0 ? 1 : 0) + (n >= 40 ? 1 : 0),
    ferraille: Math.round((actifs.has('ferraille') ? 4 : 1) + n / 14 + (actifs.has('mirage') ? 3 : 0)),
    boulets: actifs.has('boulets') ? 2 + Math.floor(n / 25) : 0,
    crabes: (actifs.has('crabes') ? 2 : 0) + Math.floor(n / 28) + (boss ? 1 : 0),
    maree: { periode: Math.max(34, 72 - n * 0.32) * (actifs.has('rapide') ? 0.72 : 1) * (doux ? 1.25 : 1), amp: 0.2 + k * 0.14 + (actifs.has('tempete') ? 0.1 : 0), phase: r() * 6.28 },
    nuit: actifs.has('nuit'), pluie: actifs.has('pluie'), brume: actifs.has('brume'), fantome: actifs.has('fantome'), perroquet: actifs.has('perroquet'),
    cle: actifs.has('cle'), double: actifs.has('double'), mirage: actifs.has('mirage'),
    portee: (doux ? 10 : 7) , // portée du détecteur de base
    coeurs: doux ? 99 : 3,
    boite: boss ? BOSS[c] : null,
    heure: chap.heure,
    precieux: r() < (doux ? 0.5 : 0.36) && n >= 2,
  };
  if (L.pluie || L.brume) L.heure = Math.min(L.heure, 14); if (L.nuit) L.heure = 21.5;
  L.nom = boss ? BOSS[c].nom : chap.nom;
  return L;
}

// niveaux et expériences réellement présents dans le jeu (déclarés au Maître d'œuvre d'iakwfx)
export function compterExperiences() {
  const sig = new Set();
  for (const mode of ['trankil', 'probleme']) for (let n = 1; n <= 100; n++) { const L = paramsNiveau(n, mode); sig.add([L.c, L.boss ? 'boss' : '', L.twists.slice().sort().join('+'), L.nuit ? 'n' : '', L.pluie ? 'p' : '', mode].join('|')); }
  return sig.size + FAITS.length + BUTIN.length + PARCHEMINS.length + FAVEURS.length + OUTILS.length + CHAPITRES.length;
}

// ------------------------------------------------------------------ petites questions après un fait appris (une bonne réponse rapporte des doublons, une erreur n'enlève rien)
export const QUIZ = {
  qui: { q: "D'où vient le surnom « La Buse » ?", o: ["D'un oiseau de proie rapide", "D'un tuyau de bateau", "De sa ville natale"], b: 0 },
  vierge: { q: "Quel navire La Buse et Taylor capturent-ils en 1721 ?", o: ["La Vierge du Cap", "La Méduse", "Le Surcouf"], b: 0 },
  passagers: { q: "Qui voyageait à bord de la Vierge du Cap ?", o: ["Le vice-roi de Goa", "Le roi de France", "Le gouverneur de Bourbon"], b: 0 },
  capitale: { q: "Jusqu'en quelle année Saint-Paul fut-elle capitale ?", o: ["1738", "1638", "1838"], b: 0 },
  tombe: { q: "La tombe de La Buse à Saint-Paul est…", o: ["Un mémorial", "Sa vraie tombe", "Une cachette"], b: 0 },
  'sable-noir': { q: "Pourquoi le sable de l'Étang-Salé est-il noir ?", o: ["C'est de la roche volcanique broyée", "Il est brûlé par le soleil", "Il vient d'un autre pays"], b: 0 },
  croix: { q: "Comment s'appelle la croix de la légende ?", o: ["La croix de feu de Goa", "La croix du Sud", "La croix de Bourbon"], b: 0 },
  lagon: { q: "Que forment les récifs de corail de l'ouest ?", o: ["Un lagon d'eau calme", "Une falaise", "Un volcan"], b: 0 },
  sel: { q: "Que récolte-t-on aux salines de la Pointe au Sel ?", o: ["Du sel", "Du sucre", "Du café"], b: 0 },
  madagascar: { q: "Quelle grande île servait de base aux pirates ?", o: ["Madagascar", "Maurice", "Rodrigues"], b: 0 },
  lave: { q: "En quelle année la lave s'est-elle arrêtée devant l'église de Sainte-Rose ?", o: ["1977", "1877", "2007"], b: 0 },
  capture: { q: "Où La Buse a-t-il été capturé ?", o: ["Près de Fort-Dauphin, à Madagascar", "À Saint-Denis", "Aux Seychelles"], b: 0 },
  fin: { q: "Quand La Buse a-t-il été exécuté à Bourbon ?", o: ["Le 7 juillet 1730", "Le 14 juillet 1789", "Le 1er janvier 1700"], b: 0 },
  parchemin: { q: "Quelle phrase La Buse aurait-il lancée à la foule ?", o: ["Mon trésor à qui saura comprendre", "Adieu l'île Bourbon", "Le trésor est sous le cocotier"], b: 0 },
  cryptogramme: { q: "Combien de lignes compte le cryptogramme publié en 1934 ?", o: ["17", "7", "70"], b: 0 },
  seychelles: { q: "Sur quelle île des Seychelles est Bel Ombre ?", o: ["Mahé", "Praslin", "La Digue"], b: 0 },
  mystification: { q: "Que pensent des historiens du cryptogramme ?", o: ["Que c'est peut-être une mystification", "Qu'il a été déchiffré en 1750", "Qu'il vient de Chine"], b: 0 },
};
