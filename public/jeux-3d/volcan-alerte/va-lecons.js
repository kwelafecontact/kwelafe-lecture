/*! Volcan en alerte : leçons, glossaire, plan de sécurité (14 décembre 2026). Kwélafé Production · kwelafeproduction.com
 *  Textes au ton doux, sans tiret long. Les faits viennent de l'OVPF, de la préfecture et du Smithsonian GVP ; à faire relire par l'OVPF. */
(function (g) {
  'use strict';
  var LECONS = [
    { id: 'chaud', parcours: 'Comprendre', intro: 'La Réunion est née d\'une source de chaleur très profonde qui ne bouge pas. Pendant ce temps, le sol de l\'océan glisse lentement au-dessus. Chaque île a eu son tour.',
      retenir: ['Un point chaud est une source de chaleur fixe, dans le manteau.', 'La plaque glisse de quelques centimètres par an.', 'Le Piton de la Fournaise est le volcan actif de l\'île, le Piton des Neiges est endormi.'] },
    { id: 'coupe', parcours: 'Comprendre', intro: 'Sous le sommet, le magma attend dans une chambre. Il monte par un conduit, ou se faufile dans une fissure vers le flanc. La lave, c\'est le magma qui est sorti.',
      retenir: ['Le magma est sous terre, la lave est à la surface.', 'Une fissure remplie de magma s\'appelle un dyke.', 'L\'Enclos Fouqué est la grande dépression où se passent presque toutes les éruptions.'] },
    { id: 'cycle', parcours: 'Comprendre', intro: 'Un volcan vit par cycles. Il se remplit, il gonfle, il fait trembler la roche, puis il laisse sortir la lave. Ensuite, il se repose et recommence.',
      retenir: ['Avant l\'éruption : le volcan gonfle et les séismes se multiplient.', 'On ne connaît pas l\'heure exacte, mais on voit les signes.', 'Après l\'éruption, le volcan se dégonfle.'],
      ordre: { titre: 'Remets le cycle dans l\'ordre', items: ['Le magma remonte dans la chambre', 'Le volcan gonfle', 'Le magma se fraie un chemin et fait trembler la roche', 'La lave sort à la surface'] } },
    { id: 'laves', parcours: 'Comprendre', intro: 'La lave prend plusieurs visages en refroidissant : lisse comme une corde, rugueuse comme un tas de blocs, ou étirée en fins fils de verre. Chacune raconte la façon dont elle a coulé.',
      retenir: ['La lave cordée est lisse, les gratons sont coupants.', 'Les cheveux de Pelé piquent : on ne les touche pas.', 'Une coulée peut cacher un tunnel de lave.'] },
    { id: 'instr', parcours: 'Surveiller', intro: 'L\'Observatoire écoute et regarde le volcan jour et nuit. Chaque instrument voit quelque chose de différent. C\'est en les croisant que l\'on comprend.',
      retenir: ['Sismomètres : les petits tremblements.', 'GNSS et inclinomètres : le gonflement du sol.', 'Capteurs de gaz et satellites : les gaz et les déformations de loin.'] },
    { id: 'alerte', parcours: 'Surveiller', intro: 'Le préfet décide du niveau d\'alerte à partir des analyses de l\'Observatoire. Chaque niveau dit ce que l\'on peut faire, et ce que l\'on doit éviter.',
      retenir: ['Vigilance : éruption possible, accès avec prudence.', 'Alerte 1 : éruption proche, Enclos fermé.', 'Alerte 2 : éruption en cours ; 2.1 dans l\'Enclos, 2.2 menace, 2.3 hors enclos.'],
      ordre: { titre: 'Range les niveaux, du moins grave au plus grave', items: ['Vigilance', 'Alerte 1', 'Alerte 2.1', 'Alerte 2.2', 'Alerte 2.3'] } },
    { id: 'carte', parcours: 'Protéger', intro: 'Pour se protéger, on connaît le terrain. Le sommet, l\'Enclos, le Grand Brûlé, la route de la côte : chaque lieu a son histoire et ses consignes.',
      retenir: ['Les coulées vont vers l\'est, par le Grand Brûlé.', 'La route nationale 2 peut être coupée par la lave.', 'Les éruptions hors enclos sont rares mais plus dangereuses.'] },
    { id: 'risques', parcours: 'Protéger', intro: 'Une éruption ne fait pas que de la lave. Les gaz irritent, la vapeur acide se forme en mer, et la route peut être coupée. Les consignes protègent de tout cela.',
      retenir: ['Le dioxyde de soufre irrite les yeux et la gorge.', 'Le laze est un nuage acide formé quand la lave touche la mer.', 'On observe de loin, depuis un point autorisé.'] }
  ];

  var PLAN = {
    niveaux: [
      { id: 'V', nom: 'Vigilance' }, { id: 'A1', nom: 'Alerte 1' }, { id: 'A21', nom: 'Alerte 2.1' }, { id: 'A22', nom: 'Alerte 2.2' }, { id: 'A23', nom: 'Alerte 2.3' }
    ],
    mesures: [
      { id: 'info', nom: 'Informer par les communiqués officiels', ok: ['V', 'A1', 'A21', 'A22', 'A23'], pourquoi: 'On informe à tous les niveaux, avec des sources officielles.' },
      { id: 'ouvert', nom: 'Laisser l\'Enclos ouvert, avec prudence', ok: ['V'], pourquoi: 'À la vigilance, l\'accès est encore possible. Dès l\'alerte 1, l\'Enclos est fermé.' },
      { id: 'ferme', nom: 'Fermer l\'Enclos au public', ok: ['A1', 'A21', 'A22', 'A23'], pourquoi: 'Dès que l\'éruption est proche ou en cours, personne ne doit entrer dans l\'Enclos.' },
      { id: 'route', nom: 'Fermer la route menacée par la lave', ok: ['A22', 'A23'], pourquoi: 'Quand la lave menace une zone, on protège les routes et les usagers.' },
      { id: 'abri', nom: 'Mettre à l\'abri les habitants menacés', ok: ['A23'], pourquoi: 'Quand l\'éruption sort de l\'Enclos et menace des habitations, la population est protégée.' }
    ],
    scenarios: [
      { niv: 'V', txt: 'Le volcan gonfle doucement et les séismes sont un peu plus nombreux que d\'habitude. Aucune éruption n\'est annoncée.' },
      { niv: 'V', txt: 'Après une éruption, le volcan est calme mais toujours surveillé.' },
      { niv: 'A1', txt: 'Une crise sismique commence sous le sommet : l\'éruption peut démarrer dans les heures qui viennent.' },
      { niv: 'A1', txt: 'Les capteurs de déformation montrent un gonflement rapide. Une éruption est probable.' },
      { niv: 'A21', txt: 'La lave sort dans l\'Enclos, loin de toute habitation et de toute route.' },
      { niv: 'A21', txt: 'Une éruption a démarré au sommet. La lave reste dans le cratère.' },
      { niv: 'A22', txt: 'La lave avance dans l\'Enclos et se dirige vers la route de la côte.' },
      { niv: 'A22', txt: 'La coulée descend vers le Grand Brûlé et pourrait menacer une zone proche de la mer.' },
      { niv: 'A23', txt: 'Une fissure s\'ouvre en dehors de l\'Enclos, près de maisons.' },
      { niv: 'A23', txt: 'La lave est sortie de l\'Enclos et descend vers un village.' }
    ]
  };

  var MOTS = [
    ['Magma', 'Roche en fusion sous terre.'], ['Lave', 'Magma sorti du volcan.'], ['Conduit', 'Tuyau par lequel monte le magma.'],
    ['Chambre magmatique', 'Poche où le magma s\'accumule.'], ['Dyke', 'Fissure remplie de magma.'], ['Enclos Fouqué', 'Grande dépression autour du sommet.'],
    ['Séisme', 'Tremblement de la roche, ici très petit.'], ['Trémor', 'Vibration continue du sol pendant une éruption.'],
    ['GNSS', 'Antenne qui mesure le gonflement du sol.'], ['Laze', 'Nuage de vapeur acide quand la lave touche la mer.'],
    ['Lave cordée', 'Lave lisse, plissée comme des cordes.'], ['Graton', 'Bloc de lave rugueux et coupant.'],
    ['Cheveux de Pelé', 'Fils de verre volcanique.'], ['Alerte', 'Niveau décidé par le préfet.'], ['Sauvegarde', 'Fin de l\'éruption, précautions encore en vigueur.']
  ];

  g.VA_LECONS = { liste: LECONS, plan: PLAN, mots: MOTS, parId: function (id) { for (var i = 0; i < LECONS.length; i++) if (LECONS[i].id === id) return LECONS[i]; return null; } };
})(typeof window !== 'undefined' ? window : globalThis);
