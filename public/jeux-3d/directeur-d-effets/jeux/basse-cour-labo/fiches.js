/* fiches.js : ce que l'on sait des bêtes de la kour. p : 'source' (publié), 'calcul' (déduit d'une loi publiée) ou 'repere' (à faire valider).
 * m : valeur mesurée sur le modèle, lue dans anatomie.js ; pub : valeur publiée. Les photos observées sont dans references.json, aucune n'est collée sur un modèle. */
(function (g) {
  'use strict';
  var S = {
    bishop: 'Bishop et al. 2018, PLOS ONE, 21 espèces d\'oiseaux marcheurs, doi 10.1371/journal.pone.0192172', avonet: 'AVONET, mesures d\'oiseaux de musée (Tobias et al. 2022), forme sauvage', ghana: 'Poules de village du Ghana, Open Agriculture 2022, doi 10.1515/opag-2022-0218',
    barbarie: 'Oguntunji et Ayorinde 2014, 287 mâles et 733 femelles de Barbarie', pintade: 'Pintades de village, PMC9191719', oie: 'Oies domestiques, PMC10909896 et oies du Bangladesh (Cambridge)', oiemarche: 'Marche de l\'oie filmée, PMC12162510', daaf: 'DAAF de La Réunion, vente locale de volailles, fiche 2022',
    necker: 'Necker 2007, J. Comp. Physiol. A, doi 10.1007/s00359-007-0281-3 (PubMed)', troje: 'Troje et Frost 2000, J. Exp. Biol., doi 10.1242/jeb.203.5.935 (PubMed)', appel: 'Smith et Evans 2008, J. Exp. Biol., doi 10.1242/jeb.017194 (PubMed)', chant: 'Shimmura et al. 2015, Scientific Reports, doi 10.1038/srep11683 (PubMed)',
    poussiere: 'Vestergaard et al. 1997, Physiol. Behav., doi 10.1016/s0031-9384(97)00041-3 (PubMed)', perchoir: 'Olsson et Keeling 2000, Appl. Anim. Behav. Sci., doi 10.1016/s0168-1591(00)00097-6 (PubMed)', roucoule: 'Ware et al. 2017, Current Zoology, doi 10.1093/cz/zow066 (PubMed)', boitpigeon: 'Bout et Zeigler 1994, J. Comp. Physiol. A, doi 10.1007/BF00191710 (PubMed)', combine: 'COMBINE, base de mammifères (Soria et al. 2021)', penny: 'Pennycuick 1996, cadence des ailes'
  };
  function m(nom, pub, modele, p, src, note) { return { nom: nom, pub: pub, modele: modele, p: p, src: src || null, note: note || null }; }
  function c(id, nom, p, src, o) { return Object.assign({ id: id, nom: nom, p: p, src: src || null }, o || {}); }
  var R = 'repere', K = 'source', C = 'calcul';
  var volaille = [c('flaner', 'Marcher', K, S.necker, { dit: 'La tête reste immobile, puis avance d\'un coup, à chaque pas.' }), c('picorer', 'Picorer', R), c('boire', 'Boire', R, null, { dit: 'Elle prend l\'eau, puis lève le bec : l\'eau descend toute seule.' }), c('lisser', 'Lisser ses plumes', R), c('battre', 'Battre des ailes', R), c('guetter', 'Guetter', R), c('fuir', 'S\'enfuir', R), c('dormir', 'Dormir', R)];
  var F = [
    { id: 'poule', nom: 'Poule', creole: 'Poul', sci: 'Gallus gallus domesticus', famille: 'Volaille', perche: 'poulailler', irise: .5,
      intro: 'Elle gratte la terre de la kour toute la journée. Quand elle marche, sa tête reste sur place pendant que son corps avance dessous.',
      variantes: [{ fichier: 'poule-rousse', nom: 'Rousse' }, { fichier: 'poule-noire', nom: 'Noire, camail doré' }],
      mesures: [m('Du bec à la queue', '39,3 cm', 'ligne_cm', K, S.ghana), m('Tarse', '8,8 cm', 'tarse_cm', K, S.ghana), m('Hauteur de hanche', '25,7 cm pour 1,55 kg', 'hanche_cm', C, S.bishop), m('Aile pliée', '21,8 cm chez l\'ancêtre sauvage', 'aile_cm', K, S.avonet), m('Queue', null, 'queue_cm', R)],
      comportements: volaille.concat([c('gratter', 'Gratter la terre', R), c('poussiere', 'Bain de poussière', K, S.poussiere, { propre: 1, dit: 'Privée de poussière, une poule montre du stress : ce bain est un besoin.' }), c('percher', 'Se percher pour la nuit', K, S.perchoir, { dit: 'En dix minutes, neuf poules sur dix sont sur le perchoir, toutes sur la plus haute barre.' }), c('couver', 'Couver', R)]) },
    { id: 'coq', nom: 'Coq', creole: 'Kok', sci: 'Gallus gallus domesticus', famille: 'Volaille', perche: 'poulailler', irise: 1.1,
      intro: 'Haut sur pattes, crête droite, queue en faucilles : le coq des kours de l\'île. Il appelle les poules quand il trouve à manger.',
      variantes: [{ fichier: 'coq-pei', nom: 'Coq péi' }],
      mesures: [m('Hauteur de hanche', '30,2 cm pour 2,35 kg', 'hanche_cm', C, S.bishop), m('Barbillon', '4,4 cm', '4,4 cm', K, 'Coqs d\'Indonésie, PMC8304439'), m('Aile pliée', '21,9 cm', 'aile_cm', K, 'Coqs d\'Indonésie, PMC8304439'), m('Tarse', null, 'tarse_cm', R), m('Grande faucille', null, '34 cm', R)],
      comportements: volaille.concat([c('chanter', 'Chanter', K, S.chant, { propre: 1, dit: 'Au lever du jour, le coq le plus haut placé chante le premier. Les autres attendent leur tour.' }), c('appeler', 'Appeler à manger', K, S.appel, { propre: 1, dit: 'Il pique, relâche et appelle : les poules arrivent.' }), c('danser', 'Danser autour d\'une poule', R), c('gratter', 'Gratter la terre', R), c('percher', 'Se percher pour la nuit', K, S.perchoir)]) },
    { id: 'poussin', nom: 'Poussin', creole: 'Ti poulé', sci: 'Gallus gallus domesticus', famille: 'Petits', tete: .5, ailesFuite: 0, alerte: .8,
      intro: 'Une boule de duvet de 40 grammes. Il fait quatre pas quand sa mère en fait deux.',
      variantes: [{ fichier: 'poussin-jaune', nom: 'Jaune' }, { fichier: 'poussin-raye', nom: 'Rayé, comme l\'ancêtre sauvage' }],
      mesures: [m('Masse', null, '40 g', R), m('Hauteur de hanche', '6,2 cm pour 40 g', 'hanche_cm', C, S.bishop), m('Du bec à la queue', null, 'ligne_cm', R), m('Pas par seconde en flânant', null, 'pas', C, S.bishop)],
      comportements: [c('flaner', 'Marcher', K, S.necker), c('picorer', 'Picorer', R), c('suivre', 'Suivre sa mère', R), c('abriter', 'Se glisser sous sa mère', R), c('boire', 'Boire', R), c('fuir', 'S\'enfuir', R), c('dormir', 'Dormir', R), c('courir', 'Courir', R)] },
    { id: 'kanar', nom: 'Canard de Barbarie', creole: 'Kanar manila', sci: 'Cairina moschata domestica', famille: 'Volaille', palmipede: 1, tete: .35, levee: .75, becBas: .72, irise: .9, flane: .2,
      intro: 'Le masque rouge est fait de caroncules, de petites boules de chair. Il ne cancane pas, il souffle.',
      variantes: [{ fichier: 'kanar-male', nom: 'Mâle' }, { fichier: 'kanar-femelle', nom: 'Femelle' }],
      mesures: [m('Bec', '5,9 cm ; femelle 5,0', 'bec_cm', K, S.barbarie), m('Tarse', '5,7 cm ; femelle 4,6', 'tarse_cm', K, S.barbarie), m('Tour de poitrine', '46,9 cm ; femelle 38,7', 'poitrine_plumes_cm', K, S.barbarie, 'Le modèle est mesuré plumes comprises.'), m('Aile', '35,2 cm ; femelle 26,7', 'aile_cm', K, S.barbarie), m('Masse', '2,64 kg ; femelle 1,60', 'masse', K, S.barbarie)],
      comportements: volaille.filter(function (x) { return x.id !== 'flaner' && x.id !== 'boire'; }).concat([c('flaner', 'Marcher en se dandinant', C, null), c('barboter', 'Barboter', R), c('boire', 'Boire', R), c('remuer', 'Remuer la queue', R), c('saluer', 'Saluer en soufflant', R, null, { propre: 1, pour: ['kanar-male'] })].map(function (x) { if (x.p === C) { x.p = R; x.dit = 'Le balancement est calculé : pattes courtes et écartées, le corps passe d\'un pied à l\'autre comme un pendule à l\'envers.'; } return x; })) },
    { id: 'caneton', nom: 'Caneton', creole: 'Ti kanar', sci: 'Cairina moschata domestica', famille: 'Petits', palmipede: 1, tete: 0, levee: .75, becBas: .7, ailesFuite: 0, alerte: .8,
      intro: 'Brun dessus, jaune dessous, un trait sombre à travers l\'œil. Il suit sa mère à la queue leu leu.',
      variantes: [{ fichier: 'caneton-barbarie', nom: 'Barbarie' }], mesures: [m('Masse', null, '60 g', R), m('Hauteur de hanche', null, 'hanche_cm', R), m('Bec', null, 'bec_cm', R), m('Pas par seconde en flânant', null, 'pas', C, S.bishop)],
      comportements: [c('flaner', 'Marcher', R), c('picorer', 'Picorer', R), c('suivre', 'Suivre sa mère', R), c('abriter', 'Se glisser sous sa mère', R), c('barboter', 'Barboter', R), c('remuer', 'Remuer la queue', R), c('fuir', 'S\'enfuir', R), c('dormir', 'Dormir', R)] },
    { id: 'zwa', nom: 'Oie', creole: 'Zwa', sci: 'Anser anser domesticus', famille: 'Volaille', palmipede: 1, tete: .5, levee: .75, becBas: .85, flane: .2, alerte: 1.7, herbe: 1,
      intro: 'Elle garde la kour mieux qu\'un chien. Si vous approchez, elle tend le cou et siffle.',
      variantes: [{ fichier: 'zwa-blanche', nom: 'Blanche' }, { fichier: 'zwa-grise', nom: 'Grise' }],
      mesures: [m('Du bec à la queue', '71,3 à 73,5 cm', 'ligne_cm', K, S.oie), m('Tarse', '9,3 cm', 'tarse_cm', K, S.oie), m('Envergure', '134,5 cm', 'envergure_cm', K, S.oie), m('Bec', '6,1 cm chez l\'oie cendrée sauvage', 'bec_cm', K, S.avonet), m('Masse', '3,65 kg', 'masse', K, S.oie)],
      comportements: volaille.filter(function (x) { return x.id !== 'flaner'; }).concat([c('flaner', 'Marcher', K, S.oiemarche, { dit: 'Filmée, l\'oie tient sa tête immobile pendant 38 % du pas.' }), c('siffler', 'Siffler, cou tendu', R, null, { propre: 1 }), c('brouter', 'Brouter l\'herbe', R), c('barboter', 'Barboter', R), c('remuer', 'Remuer la queue', R)]) },
    { id: 'dinde', nom: 'Dindon', creole: 'Dinn', sci: 'Meleagris gallopavo domesticus', famille: 'Volaille', irise: 1., flane: .22,
      intro: 'Il fait la roue : dix-huit plumes en éventail, les ailes qui traînent, la tête qui rougit.',
      variantes: [{ fichier: 'dinde-male', nom: 'Dindon' }, { fichier: 'dinde-femelle', nom: 'Dinde' }],
      mesures: [m('Hauteur de hanche', '46,2 cm pour 7 kg', 'hanche_cm', C, S.bishop), m('Tarse', '14,9 cm à 5,8 kg', 'tarse_cm', K, S.avonet), m('Aile pliée', '44,9 cm à 5,8 kg', 'aile_cm', K, S.avonet), m('Queue', '35,1 cm à 5,8 kg', 'queue_cm', K, S.avonet), m('Masse', null, 'masse', R)],
      comportements: volaille.concat([c('roue', 'Faire la roue', R, null, { propre: 1, pour: ['dinde-male'] }), c('glouglou', 'Glouglouter', R, null, { propre: 1, pour: ['dinde-male'] })]) },
    { id: 'pintade', nom: 'Pintade', creole: 'Pintad', sci: 'Numida meleagris domesticus', famille: 'Volaille', perche: 'poulailler', flane: .28, alerte: 1.9,
      intro: 'Grise, semée de perles blanches rangées en quinconce. Elle court vite et crie fort dès que quelque chose bouge.',
      variantes: [{ fichier: 'pintade-perlee', nom: 'Perlée' }],
      mesures: [m('Tarse', '7,1 cm', 'tarse_cm', K, S.pintade), m('Hauteur de hanche', '20,2 cm à 1,26 kg', 'hanche_cm', K, S.bishop), m('Casque', '2,07 cm de haut', '2,07 cm', K, S.pintade), m('Barbillon', '2,35 cm', '2,35 cm', K, S.pintade), m('Masse', '1,49 kg', 'masse', K, S.pintade)],
      comportements: volaille.concat([c('crier', 'Crier à deux temps', R, null, { propre: 1 }), c('courir', 'Courir', R), c('gratter', 'Gratter la terre', R), c('percher', 'Se percher pour la nuit', R)]) },
    { id: 'pigeon', nom: 'Pigeon', creole: 'Pizon', sci: 'Columba livia domestica', famille: 'Volaille', perche: 'toit', aspire: 1, irise: 1.3, iriseClair: 1, flane: .32, becBas: .95,
      intro: 'Sa gorge change du vert au violet selon l\'angle. Il boit d\'un trait, le bec dans l\'eau, sans lever la tête.',
      variantes: [{ fichier: 'pigeon-biset', nom: 'Biset, deux barres noires' }],
      mesures: [m('Aile pliée', '22,0 cm', 'aile_cm', K, S.avonet), m('Queue', '10,6 cm', 'queue_cm', K, S.avonet), m('Tarse', '2,7 cm', 'tarse_cm', K, S.avonet), m('Masse', '354 g', 'masse', K, S.avonet), m('Cadence des ailes', null, 'ailes', C, S.penny)],
      comportements: [c('flaner', 'Marcher', K, S.troje, { dit: 'Sa tête est verrouillée dans l\'espace pendant l\'appui, ni devant, ni derrière, ni plus haut.' }), c('roucouler', 'Roucouler en tournant', K, S.roucoule, { propre: 1 }), c('boire', 'Boire d\'un trait', K, S.boitpigeon, { propre: 1 }), c('percher', 'S\'envoler sur le toit', R), c('picorer', 'Picorer', R), c('lisser', 'Lisser ses plumes', R), c('guetter', 'Guetter', R), c('fuir', 'S\'enfuir', R), c('dormir', 'Dormir', R)] },
    { id: 'lapin', nom: 'Lapin', creole: 'Lapin', sci: 'Oryctolagus cuniculus domesticus', famille: 'Lapins', herbe: 1,
      intro: 'Il ne marche pas, il bondit : les deux pieds arrière poussent ensemble, les mains se posent l\'une après l\'autre.',
      variantes: [{ fichier: 'lapin-gris', nom: 'Gris' }, { fichier: 'lapin-blanc', nom: 'Blanc' }, { fichier: 'lapin-lapereau', nom: 'Lapereau' }],
      mesures: [m('Longueur du corps', '45 cm chez le lapin de garenne', 'corps_cm', K, S.combine, 'Le modèle est assis, dos rond : mesuré le long du dos.'), m('Masse', '1,9 kg chez le lapin de garenne', 'masse', K, S.combine), m('Oreille', null, 'oreille_cm', R), m('Longueur d\'un bond', null, 'bond', R)],
      comportements: [c('bondir', 'Bondir', R, null, { propre: 1 }), c('brouter', 'Brouter', R), c('toilette', 'Se laver le visage', R), c('dresser', 'Se dresser', R), c('fuir', 'S\'enfuir', R), c('dormir', 'Dormir', R)] }
  ];
  g.KwBasseCourFiches = F; g.KwBasseCourSources = S; if (g.KwFX_BASSE_COUR) { g.KwFX_BASSE_COUR.anatomie(g.KwBasseCourAnatomie); g.KwFX_BASSE_COUR.inscrire(F); }
})(typeof window !== 'undefined' ? window : globalThis);
