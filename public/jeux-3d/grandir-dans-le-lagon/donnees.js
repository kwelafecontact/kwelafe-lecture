/* « Grandir dans le lagon » : les douze vies, les missions et les questions. Régimes, tailles et habitudes viennent des fiches de KwFX Lagon (jeux/lagon-labo/poissons.js, formes.js). */
export const VIES = [
  ['chaetodon-lunula', 'j'], ['coris-cuvieri', 's'], ['thalassoma-lunare', 'j'], ['chrysiptera-brownriggii', 'f'],
  ['halichoeres-hortulanus', 's'], ['labroides-dimidiatus', 'j'], ['zebrasoma-desjardinii', 'j'], ['chaetodon-trifascialis', 'j'],
  ['scarus-frenatus', 'f'], ['chlorurus-sordidus', 'j'], ['coris-aygula', 's'], ['variola-louti', 'f']
];
export const MISSIONS = [
  { k: 'manger', nom: 'Le premier repas' }, { k: 'abri', nom: 'Vite, à l\'abri' }, { k: 'station', nom: 'La toilette' },
  { k: 'sachet', nom: 'Le sachet qui dérive' }, { k: 'nuit', nom: 'La première nuit' }, { k: 'grandir', nom: 'Devenir grand' }
];
/* ce que l'on dit quand un moment est vécu : la mission suivante vient aussitôt, sans écran */
export const FINS = { manger: 'Ventre plein : tu grandis un peu.', abri: 'Le danger est passé. Le lagon reprend vie.', station: 'Tout propre ! Te voilà en forme.', sachet: 'Le sachet est ramassé. Le lagon respire mieux.', nuit: 'Tu as bien dormi. Le jour se lève.' };
export const PROIES = { p: 'plancton', a: 'algues', c: 'polypes de corail', f: 'éponge', v: 'petit ver', t: 'petit crustacé', k: 'crevette', m: 'coquillage', x: 'petit poisson', n: 'parasite' };
export const COULEURS = { p: '#9fe3ff', a: '#8fe39a', c: '#ffb3a1', f: '#ffd166', v: '#e6b3ff', t: '#ffc88f', k: '#ff9aa8', m: '#f3e3bd', x: '#c8d6ff', n: '#d9d9d9' };
export const ZONES = { h: [-9, -13.5], s: [5, -3], j: [2, 12], f: [-4, 23] };
export const LIEU = { h: 'dans l\'herbier', s: 'sur le sable, entre les patates de corail', j: 'dans le jardin de corail', f: 'sur le platier', r: 'à la barrière', a: 'au grand abri' };
/* les rencontres : animaux du Bestiaire (jeux/bestiaire-reunion) et capucins du lagon ; faits repris de leurs fiches. l : longueur en mètres (envergure si large), v : vitesse, haut : hauteur au-dessus du fond */
export const VISITES = {
  tortue: { nom: 'tortue verte', fichier: 'tortue-verte-femelle', l: 1.05, v: 0.3, haut: 0.5, rayon: 0.42, pose: 'respire', voir: 'Regarde ! Une tortue verte traverse le lagon.', but: 'Rejoins la tortue', sillage: 'Reste dans son sillage…', avec: 'Elle t\'a vu. Elle te laisse nager près d\'elle.', ditPose: 'Elle monte respirer : une tortue n\'est pas un poisson.', faits: ['Elle broute les herbes et les algues du lagon.', 'On la regarde sans la toucher et on lui laisse toujours la surface libre.', 'Les tortues vertes adultes reviennent pondre sur les plages, la nuit.'] },
  raie: { nom: 'raie aigle', fichier: 'raie-aigle-adulte', l: 1.5, large: true, v: 0.38, haut: 0.42, bas: 0.16, rayon: 0.5, pose: 'fouille', voir: 'Une raie aigle ! Elle vole dans l\'eau.', but: 'Rejoins la raie', sillage: 'Glisse à côté de son aile…', avec: 'Tu voles avec elle.', ditPose: 'Son museau retourne le sable : elle cherche des coquillages.', faits: ['Elle bat des ailes comme un grand oiseau.', 'Son aiguillon ne sert qu\'à se défendre : on la regarde sans la poursuivre.', 'Ses dents en plaque écrasent les coquillages.'] },
  banc: { nom: 'banc de capucins', espece: 'mulloidichthys-vanicolensis', v: 0.24, haut: 0.35, rayon: 0.3, voir: 'Un banc de capucins jaunes arrive !', but: 'Rejoins le banc', sillage: 'Nage au milieu d\'eux…', avec: 'Tu fais partie du banc.', faits: ['Ensemble, chacun est plus difficile à attraper.', 'Le jour, le banc se repose au-dessus du corail. La nuit, il fouille le sable.', 'Ici, on l\'appelle aussi le capucin jaune.'] }
};
/* « ton banc » : douze petits chromis verts (Chromis viridis, fiche du lagon), nommés d'après des fruits de l'île. Leur attachement au joueur est une règle de jeu, pas de la biologie. */
export const AMIS = ['Letchi', 'Goyavier', 'Bibasse', 'Combava', 'Zévi', 'Jamrosat', 'Papaye', 'Tamarin', 'Vavangue', 'Bilimbi', 'Longani', 'Carambole'];
export const POUVOIRS = {
  guide: { n: 3, nom: 'Montrer où manger', dit: 'À trois, le premier file devant et te montre où manger.' },
  pousse: { n: 6, nom: 'Pousser avec toi', dit: 'À six, ils poussent le sachet avec toi.' },
  masse: { n: 9, nom: 'Troubler le requin', dit: 'À neuf, le requin ne sait plus lequel regarder.' },
  ronde: { n: 12, nom: 'La grande ronde', dit: 'Ton banc est au complet ! Ils dansent autour de toi.' }
};
export const AIDES = {
  perdu: { voir: 'Un petit chromis vert tourne tout seul. Il a perdu son banc.', but: 'Approche doucement, sans élan', pres: 'Reste près de lui…', peur: 'Trop vite ! Il a eu peur. Approche doucement.', fait: 'Le jour, les chromis verts vivent en nuage au-dessus du corail.' },
  cache: { voir: 'Quelqu\'un tremble dans le corail.', but: 'Va près du corail et ne bouge plus', pres: 'Ne bouge plus… il sort.', fait: 'Au moindre danger, tout le nuage de chromis rentre dans les branches du corail.' },
  coince: { voir: 'Un petit est coincé sous un sachet !', but: 'Pousse le sachet pour le libérer', pres: 'Pousse encore !', fait: 'Le meilleur sachet est celui qui n\'arrive jamais à la mer.' }
};
/* le carnet : une page par lieu du lagon (le premier lieu de la fiche), et les grandes rencontres. Requin corail : fiche du Bestiaire (jeux/bestiaire-reunion/fiches-requins.js). */
export const PAGES = {
  j: { nom: 'Jardin de corail', dit: 'Entre les branches, chacun a son étage.' },
  s: { nom: 'Sable et patates', dit: 'Regarde au ras du sable et autour des gros blocs.' },
  f: { nom: 'Platier', dit: 'Là où l\'eau est la moins profonde.' },
  a: { nom: 'Grand abri', dit: 'Sous la voûte, les grands yeux attendent la nuit.' },
  h: { nom: 'Herbier', dit: 'La crèche du lagon.' },
  r: { nom: 'Barrière', dit: 'Au bout du platier : le passage s\'ouvre à marée haute. Dans la vraie vie, on n\'y va pas : la houle y est dangereuse.' },
  x: { nom: 'Rencontres', dit: 'Les grands visiteurs, entre deux moments de ta vie.', betes: {
    tortue: { nom: 'Tortue verte', latin: 'Chelonia mydas', indice: 'Elle traverse parfois le lagon. Nage dans son sillage.' },
    raie: { nom: 'Raie aigle', latin: 'Aetobatus ocellatus', indice: 'Elle vole dans l\'eau. Glisse à côté de son aile.' },
    requin: { nom: 'Requin corail', latin: 'Triaenodon obesus', indice: 'Il passe quand tu te caches dans le corail.', faits: ['Paisible, il dort le jour dans une cavité.', 'C\'est l\'un des rares requins qui respirent sans nager.', 'On le voit peu à La Réunion.'] } } }
};
export const PALIERS = [{ n: 10, nom: 'Curieux du lagon' }, { n: 25, nom: 'Bon observateur' }, { n: 50, nom: 'Ami du récif' }, { n: 80, nom: 'Naturaliste du lagon' }, { n: 120, nom: 'Mémoire du lagon' }, { n: 166, nom: 'Gardien de tout le lagon' }];
/* ce que l'on apprend de la mer, après un festin ou des vagues. Marée : annuaires de marée de La Réunion (deux pleines mers par jour, de 10 à 80 cm environ) ; lagon : Cordier et coll., 2013. */
export const MER_DITS = {
  haute: ['La vraie mer monte et descend deux fois par jour. Ici, elle va bien plus vite.', 'À La Réunion, la mer ne monte que de quelques dizaines de centimètres. Sur le platier, cela change tout.', 'L\'eau du large entre par-dessus la barrière et apporte du plancton.', 'À la pleine lune et à la nouvelle lune, les marées sont plus fortes.'],
  vague: ['La barrière casse la houle : ici, il n\'en reste qu\'une petite vague.', 'La houle pousse l\'eau vers la plage. Elle repart au large par les passes.', 'Les baigneurs restent loin des passes et de la barrière : le courant y est fort.']
};
/* les familles qui viennent à tour de rôle, selon le jour (lots de jeux/lagon-labo/modeles) */
export const INVITES = { 'demoiselles-2': 'des demoiselles et des grégoires', balistes: 'des balistes et des bourses', nuit: 'des soldats et des apogons', fond: 'des gobies et des blennies', ballons: 'des ballons et des coffres', longs: 'des murènes et des trompettes', large: 'des carangues et des mulets', papillons: 'des papillons', 'labres-1': 'des labres', 'labres-2': 'des labres', chirurgiens: 'des chirurgiens', perroquets: 'des perroquets', merous: 'des mérous', 'demoiselles-1': 'des sergents-majors', capucins: 'des capucins' };
/* [question, bonne réponse, deux autres, ce qu'il faut retenir] */
export const QUESTIONS = [
  ['Le corail, c\'est quoi ?', 'Des animaux', ['Des cailloux', 'Des plantes'], 'Un corail est une colonie de tout petits animaux, les polypes. Ils fabriquent le squelette de pierre.'],
  ['Pourquoi ne faut-il pas marcher sur le corail ?', 'On tue les polypes et on casse leur maison', ['Il colle aux pieds', 'Il fait de la mousse'], 'Une branche cassée met des années à repousser.'],
  ['Que fait le labre nettoyeur ?', 'Il enlève les parasites des autres poissons', ['Il balaie le sable', 'Il mange les cailloux'], 'Les gros poissons viennent à sa station et restent sages : c\'est leur toilette.'],
  ['Pourquoi un sachet plastique est-il dangereux en mer ?', 'Une bête peut le prendre pour de la nourriture', ['Il rend l\'eau plus salée', 'Il fait fuir les nuages'], 'Une tortue peut confondre un sachet avec une méduse. Le meilleur déchet est celui qui ne part pas à la mer.'],
  ['Que font les holothuries posées sur le sable ?', 'Elles avalent le sable et le rendent plus propre', ['Elles creusent des puits', 'Elles fabriquent du sel'], 'On les laisse au fond : elles font le ménage du lagon.'],
  ['D\'où vient une partie du sable blanc ?', 'Du corail et des coquilles réduits en grains', ['Des nuages', 'Du volcan'], 'Les poissons-perroquets raclent la roche et rejettent du sable fin. Le sable noir, lui, vient du volcan.'],
  ['Faut-il donner du pain aux poissons du lagon ?', 'Non, ils savent se nourrir seuls', ['Oui, tous les jours', 'Seulement le dimanche'], 'Le pain change leurs habitudes et salit l\'eau.'],
  ['Depuis quand La Réunion a-t-elle une réserve naturelle marine ?', 'Depuis 2007', ['Depuis 1807', 'Elle n\'en a pas'], 'La Réserve naturelle nationale marine de La Réunion protège une partie des récifs de l\'Ouest depuis 2007.'],
  ['À quoi sert la barrière de corail ?', 'Elle casse la houle et protège le lagon', ['Elle retient la pluie', 'Elle chauffe l\'eau'], 'Derrière la barrière l\'eau est calme : c\'est là que beaucoup de jeunes poissons grandissent.'],
  ['Combien de fois par jour la mer monte-t-elle à La Réunion ?', 'Deux fois', ['Une fois par semaine', 'Jamais'], 'Deux marées hautes et deux marées basses, à un peu plus de six heures d\'écart. Ici, elles sont petites.'],
  ['Qui fait monter et descendre la mer ?', 'La Lune et le Soleil, qui attirent l\'océan', ['Les baleines', 'Le vent du soir'], 'Quand ils tirent ensemble, à la pleine et à la nouvelle lune, les marées sont plus fortes.'],
  ['Que fait un poisson du jour quand la nuit tombe ?', 'Il se met à l\'abri et se repose', ['Il monte sur la plage', 'Il part en haute mer'], 'La nuit, d\'autres poissons sortent et chassent.']
];
