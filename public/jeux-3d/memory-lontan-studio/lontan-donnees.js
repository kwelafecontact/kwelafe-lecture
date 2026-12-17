/* Memory lontan : données (objets d'autrefois de La Réunion, 5 pièces de la kaz).
 * Chaque objet : id, nom (nom créole quand il est attesté, sinon français), fr (en français), piece (0 à 4),
 * usage (à quoi ça sert), fait (un petit fait), v ('source' ou 'repère à valider'), img (fichier dans img/, remplaçable sans toucher au code).
 * Les 16 premiers objets ont une photo (livre « Les objets lontan », Kwélafé Production). Les 12 derniers (ph:true) ont une image à
 * venir : une forme propre les remplace tant que img/<id>.webp n'existe pas. Voir PROMPTS-ILLUSTRATIONS.md.
 * Sources : livre « Les objets lontan » (Kwélafé Production) ; exposition « Objets lontan » du Département de La Réunion (Mascarin) ;
 * devinettes et mots du corpus Zarlor. Les noms créoles marqués repère sont à faire valider (graphie de l'Académie de La Réunion). */
(function (g) {
  'use strict';
  var PIECES = [
    { id: 'cuisine', nom: 'La cuisine', court: 'Cuisine', emoji: '🍲', couleur: '#c2762b', fond: ['#7a4a22', '#2d1a0c'], texture: 'bois-vieilli' },
    { id: 'chambre', nom: 'La chambre', court: 'Chambre', emoji: '🛏️', couleur: '#5b7fb5', fond: ['#4d6a8f', '#1a2840'], texture: 'bois-peint-blanc' },
    { id: 'salle', nom: 'La salle', court: 'Salle', emoji: '🛋️', couleur: '#a8461f', fond: ['#8a3f1d', '#2e1209'], texture: 'bois-de-kaz' },
    { id: 'varangue', nom: 'La varangue', court: 'Varangue', emoji: '🌿', couleur: '#2f8f5a', fond: ['#2e7d52', '#0d3322'], texture: 'bois-peint-vert' },
    { id: 'cour', nom: 'La cour', court: 'Cour', emoji: '🏡', couleur: '#b8892b', fond: ['#7d6a2a', '#2c2410'], texture: 'tole-rouillee' }
  ];
  var OBJETS = [
    /* cuisine */
    { id: 'obj-kalou', nom: 'Le kalou', fr: 'le mortier et son pilon', piece: 0, usage: 'On y pile l\'ail, le gingembre et les épices du cari.', fait: 'Il est souvent taillé dans une roche volcanique sombre.', v: 'repère' },
    { id: 'obj-marmit', nom: 'La marmit', fr: 'la marmite en fonte', piece: 0, usage: 'Le cari y mijote longtemps sur le feu.', fait: 'En fonte, elle garde bien la chaleur.', v: 'source' },
    { id: 'obj-reso', nom: 'Le rézo', fr: 'le réchaud à pétrole ou à gaz', piece: 0, usage: 'Il fait chauffer la marmite, au pétrole ou au gaz.', fait: 'Le réchaud à pétrole a précédé le gaz dans bien des cuisines.', v: 'repère' },
    { id: 'obj-kalbas', nom: 'La kalbas', fr: 'la calebasse', piece: 0, usage: 'Ce fruit séché sert de récipient.', fait: 'Une devinette créole l\'appelle « un fruit séché qui devient récipient ».', v: 'source', ph: true },
    { id: 'obj-moulinkafe', nom: 'Le moulin kafé', fr: 'le moulin à café', piece: 0, usage: 'On y moud à la main les grains de café grillés.', fait: 'On le moulait juste avant de préparer le café, pour garder tout son parfum.', v: 'repère', ph: true },
    { id: 'obj-greg', nom: 'La grèg', fr: 'la cafetière à filtre', piece: 0, usage: 'On verse l\'eau chaude sur le café moulu, elle passe au goutte-à-goutte.', fait: 'Des ferblantiers réunionnais en fabriquaient en tôle.', v: 'source', ph: true },
    { id: 'obj-brouloir', nom: 'Le brûloir à café', fr: 'le brûloir à café', piece: 0, usage: 'On y fait griller le café vert avant de le moudre.', fait: 'En grillant, le grain vert devient brun et parfumé.', v: 'source', ph: true },
    /* chambre */
    { id: 'obj-lifer', nom: 'Le lit en fer', fr: 'solide et démontable', piece: 1, usage: 'On dort dessus, et on le démonte pour le déménager.', fait: 'Son cadre en fer se démonte en quelques pièces.', v: 'source' },
    { id: 'obj-larmoir', nom: 'Larmoir', fr: 'l\'armoire', piece: 1, usage: 'On y range le linge et les beaux habits.', fait: 'C\'est souvent le plus grand meuble de la chambre.', v: 'repère' },
    { id: 'obj-lanp', nom: 'La lanp', fr: 'la lampe à pétrole', piece: 1, usage: 'Elle éclaire la maison le soir, au pétrole.', fait: 'Des ferblantiers réunionnais en fabriquaient aussi.', v: 'source' },
    { id: 'obj-broc', nom: 'Le broc', fr: 'le broc en porcelaine', piece: 1, usage: 'On y gardait l\'eau pour la toilette du matin.', fait: 'Il fait partie des objets anciens de l\'exposition « Objets lontan » du Département.', v: 'source', ph: true },
    { id: 'obj-fer', nom: 'Les fers', fr: 'les fers à repasser en fonte', piece: 1, usage: 'On les chauffe avec des braises pour repasser le linge.', fait: 'Ils sont très lourds : un fer chauffe pendant que l\'autre sert.', v: 'repère' },
    /* salle */
    { id: 'obj-vesel', nom: 'Le buffet', fr: 'meuble de la salle', piece: 2, usage: 'On y range la vaisselle et on y montre les plus beaux verres.', fait: 'Ses vitrines montrent les plus beaux objets de la famille.', v: 'repère' },
    { id: 'obj-fotey', nom: 'Le fotey', fr: 'le fauteuil créole en rotin', piece: 2, usage: 'On s\'y repose, les jambes allongées.', fait: 'Son assise et son dossier sont cannés à la main.', v: 'source' },
    { id: 'obj-gerido', nom: 'Le guéridon', fr: 'et la sellette', piece: 2, usage: 'On pose dessus la lampe, un vase ou le café.', fait: 'La sellette, plus haute et plus fine, porte une plante ou un vase.', v: 'source' },
    { id: 'obj-radio', nom: 'Le poste radio', fr: 'à lampes', piece: 2, usage: 'On y écoute les nouvelles et la musique.', fait: 'Elle marche avec des lampes qui chauffent avant de parler.', v: 'source' },
    { id: 'obj-tele', nom: 'Le téléviseur', fr: 'arrivé en 1964', piece: 2, usage: 'On regarde les images en noir et blanc, à plusieurs.', fait: 'La télévision arrive à La Réunion en 1964.', v: 'source' },
    { id: 'obj-photo', nom: 'L\'appareil photo', fr: 'l\'appareil photographique ancien', piece: 2, usage: 'Il garde les visages de la famille sur une photo.', fait: 'Les appareils photo anciens figurent dans l\'exposition « Objets lontan » du Département.', v: 'source', ph: true },
    /* varangue */
    { id: 'obj-shezgol', nom: 'La chaise du Gol', fr: 'paillée à la main', piece: 3, usage: 'On s\'y assoit sur la varangue pour regarder la cour.', fait: 'Son assise est paillée à la main.', v: 'source' },
    { id: 'obj-bertel', nom: 'La bertel', fr: 'sac tressé en vacoa', piece: 3, usage: 'On la porte dans le dos, comme un sac à dos.', fait: 'Le vacoa est une plante de l\'île dont les feuilles se tressent.', v: 'source' },
    { id: 'obj-tant', nom: 'La tant', fr: 'panier en vacoa', piece: 3, usage: 'On y met le linge ou les provisions.', fait: 'Elle est tressée en vacoa, comme la bertel.', v: 'source' },
    { id: 'obj-shapo', nom: 'Le shapo', fr: 'le chapeau de paille', piece: 3, usage: 'Il protège la tête du soleil.', fait: 'Devinette : posé en haut il est plein, posé par terre il est vide.', v: 'source', ph: true },
    { id: 'obj-fanal', nom: 'Le fanal', fr: 'la lanterne', piece: 3, usage: 'On l\'emporte la nuit pour s\'éclairer sur le chemin.', fait: 'C\'est la lanterne qu\'on emporte quand il n\'y a pas de lampadaire.', v: 'source', ph: true },
    /* cour */
    { id: 'obj-ferblan', nom: 'Le ferblan', fr: 'seau du porteur d\'eau', piece: 4, usage: 'On y porte l\'eau de la fontaine ou de la rivière.', fait: 'Avant l\'eau courante, il fallait aller chercher l\'eau dehors.', v: 'source' },
    { id: 'obj-larozoir', nom: 'Larozoir', fr: 'l\'arrosoir', piece: 4, usage: 'Il arrose le jardin et les plantes.', fait: 'Des ferblantiers réunionnais en fabriquaient en tôle.', v: 'source', ph: true },
    { id: 'obj-goni', nom: 'Le goni', fr: 'le sac de jute', piece: 4, usage: 'On y met le riz, les grains ou le charbon.', fait: 'Solide, il se réemploie pour mille usages.', v: 'repère', ph: true },
    { id: 'obj-citern', nom: 'La citerne en tôle', fr: 'la citerne en tôle', piece: 4, usage: 'Elle recueille et garde l\'eau de pluie.', fait: 'Des ferblantiers réunionnais en fabriquaient.', v: 'source', ph: true },
    { id: 'obj-van', nom: 'Le van', fr: 'le plateau tressé', piece: 4, usage: 'On y secoue le grain pour séparer la balle.', fait: 'Le van est un plateau tressé qui sert à trier les grains.', v: 'repère', ph: true }
  ];
  /* Objets qui se ressemblent (mécanique « jumeaux ») : on les met ensemble pour apprendre à regarder les détails. */
  var JUMEAUX = [['obj-kalou', 'obj-marmit'], ['obj-lanp', 'obj-fanal'], ['obj-tant', 'obj-bertel'], ['obj-fotey', 'obj-shezgol'], ['obj-moulinkafe', 'obj-greg'], ['obj-radio', 'obj-tele'], ['obj-ferblan', 'obj-larozoir'], ['obj-larmoir', 'obj-vesel']];
  g.LONTAN = { PIECES: PIECES, OBJETS: OBJETS, JUMEAUX: JUMEAUX, NIVEAUX: 90, PAR_PIECE: 18 };
  if (typeof module !== 'undefined') module.exports = g.LONTAN;
})(typeof window !== 'undefined' ? window : globalThis);
