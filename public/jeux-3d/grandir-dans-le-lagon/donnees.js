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
  ['Que fait un poisson du jour quand la nuit tombe ?', 'Il se met à l\'abri et se repose', ['Il monte sur la plage', 'Il part en haute mer'], 'La nuit, d\'autres poissons sortent et chassent.']
];
