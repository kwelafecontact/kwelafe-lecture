/* Les scènes complètes du labo Pluie : une suite de plans. Chaque plan : d (secondes), de et a (cible puis place de l'œil, au début et à la fin), et ce qui change : type, pluie (mm/h), vent (km/h), heure, lent, sec, trempe, passer (minutes d'eau d'un coup), vite, vue (une vue du labo), faire (une action), dit (la légende). Kour imaginée ; temps et ordre des plans : repères. */
window.KwPluieScenes = {
  averse: { nom: 'Une averse d\'été', plans: [
    { d: 9, type: 'averse', pluie: 0, vent: 6, heure: 14, sec: 1, vide: 1, de: [[0.2, 2.6, 0], [10.2, 2.3, 18.5]], a: [[0.2, 2.1, 1.5], [8.6, 2.0, 16.2]], dit: 'Début d\'après-midi, l\'air est lourd. Les nuages ont monté le long des pentes.' },
    { d: 11, pluie: 5, vent: 9, heure: 14.25, de: [[2.3, 0.04, 6.9], [3.1, 0.75, 9.3]], a: [[2.3, 0.04, 6.9], [2.7, 0.42, 8.7]], dit: 'Les premières gouttes. La terre les boit et devient plus foncée.' },
    { d: 10, pluie: 45, vent: 18, de: [[1.2, 2.75, 3.6], [4.9, 4.2, 8.6]], a: [[1.0, 2.75, 3.4], [3.9, 3.7, 7.4]], dit: 'Puis elle tombe d\'un coup. C\'est la tôle qu\'on entend d\'abord.' },
    { d: 12, pluie: 60, vent: 14, trempe: 1, passer: 14, de: [[1.5, 1.75, 11], [-1.7, 2.0, 3.3]], a: [[1.9, 1.6, 11], [-0.9, 1.95, 4.0]], dit: 'Sous la varangue, on est au sec. Il faut parler plus fort.' },
    { d: 13, pluie: 60, vite: 240, de: [[2.35, 0.55, 5.1], [3.1, 2.2, 6.7]], a: [[2.35, 0.68, 5.1], [2.7, 2.15, 5.95]], dit: 'Le fût se remplit au bord du toit (240 fois plus vite ici). Plus l\'eau monte, plus sa note monte.' },
    { d: 11, pluie: 45, vite: 1, passer: 12, de: [[2.6, 0.08, 7.9], [1.7, 0.95, 10.4]], a: [[2.6, 0.08, 7.8], [2.2, 0.5, 9.6]], dit: 'L\'eau que la terre ne boit plus cherche les creux.' },
    { d: 11, type: 'fin', pluie: 0.6, vent: 8, heure: 16.2, de: [[7.6, 2.0, 6.6], [3.6, 1.4, 10.6]], a: [[7.8, 1.7, 6.6], [4.5, 1.5, 9.4]], dit: 'La pluie s\'en va. Le toit et le manguier gouttent encore.' },
    { d: 13, type: 'fin', pluie: 1.6, heure: 17.5, de: [[8, 5.2, 15.5], [-5.5, 1.7, 21.0]], a: [[8, 5.6, 15.5], [-4.2, 1.8, 19.9]], dit: 'Une dernière ondée, le soleil bas dans le dos : l\'arc-en-ciel est en face.' }
  ] },
  nuit: { nom: 'La nuit, sous la tôle', plans: [
    { d: 11, type: 'averse', pluie: 25, vent: 12, heure: 19.5, trempe: 1, passer: 18, de: [[0, 1.9, 3.5], [6.6, 1.8, 14.6]], a: [[-0.4, 1.8, 3.8], [4.6, 1.7, 12.4]], dit: 'La nuit est tombée. Une seule lampe sous la varangue.' },
    { d: 12, type: 'orage', pluie: 70, vent: 26, de: [[1.6, 1.6, 11], [-1.9, 1.95, 3.4]], a: [[1.4, 1.5, 11], [-1.2, 1.9, 3.9]], dit: 'L\'orage est là. Entre l\'éclair et le tonnerre, compte : trois secondes, un kilomètre.' },
    { d: 11, pluie: 60, de: [[-1.75, 0.3, 5.4], [-0.75, 1.0, 10.4]], a: [[-1.75, 0.3, 5.4], [-0.95, 0.8, 9.4]], dit: 'La lumière de la lampe court dans les flaques. Pendant l\'orage, on reste à l\'abri.' },
    { d: 11, type: 'fine', pluie: 1.2, vent: 6, de: [[0.6, 2.35, 4.9], [2.9, 1.7, 7.9]], a: [[0.3, 2.3, 4.9], [2.2, 1.65, 7.2]], dit: 'Elle se calme. Le bord du toit continue, goutte après goutte.' }
  ] },
  goutte: { nom: 'Le voyage d\'une goutte', plans: [
    { d: 10, type: 'averse', pluie: 45, vent: 6, heure: 14.5, trempe: 1, vue: 'course', dit: 'Dans le ciel, les grosses gouttes doublent les petites. Aucune n\'a la forme d\'une larme.' },
    { d: 9, lent: 0.005, de: [[2.5, 0.35, 6.6], [2.9, 0.75, 8.8]], a: [[2.5, 0.25, 6.6], [2.75, 0.55, 8.4]], dit: 'Deux cents fois plus lent : les traits redeviennent des gouttes (grossies cinq fois).' },
    { d: 9, lent: 1, mat: 'feuille', dit: 'Sur une feuille de songe : elle s\'étale, se resserre et roule.' },
    { d: 9, mat: 'terre', dit: 'Sur la terre nue : un petit cratère, et des grains qui partent avec l\'eau.' },
    { d: 9, mat: 'eau', dit: 'Dans l\'eau : un trou, une couronne, une petite colonne. Le « ploc » vient d\'une bulle d\'air.' },
    { d: 10, passer: 12, de: [[2.6, 0.08, 7.9], [1.7, 0.95, 10.4]], a: [[2.6, 0.06, 7.8], [2.3, 0.4, 9.3]], dit: 'Réunies, elles font la flaque.' }
  ] },
  lavoir: { nom: 'Le lavoir sous la pluie', plans: [
    { d: 9, type: 'alize', pluie: 7, vent: 14, heure: 15.5, trempe: 1, ras: 1, vue: 'lavoir', garder: 1, de: [[-3.58, 0.62, 11.92], [-1.6, 1.7, 15.2]], a: [[-3.58, 0.62, 11.92], [-2.6, 1.5, 14.0]], dit: 'Le bassin est plein. Chaque goutte y laisse son rond.' },
    { d: 9, faire: ['coco', -0.15, 0.05], de: [[-3.65, 0.66, 11.92], [-3.0, 1.5, 13.5]], a: [[-3.65, 0.66, 11.92], [-3.2, 1.35, 13.2]], dit: 'Un coco sec tombe du bord : il plonge, remonte et flotte.' },
    { d: 9, faire: ['galet', -0.35, -0.15], de: [[-3.8, 0.60, 11.85], [-3.6, 1.5, 13.2]], a: [[-3.8, 0.55, 11.85], [-3.7, 1.35, 12.9]], dit: 'Le galet, lui, va au fond.' },
    { d: 14, cadence: 1, de: [[-3.6, 0.62, 11.92], [-2.2, 1.95, 14.0]], a: [[-3.6, 0.62, 11.92], [-2.0, 1.75, 13.7]], dit: 'Pousser au bon rythme, un peu à chaque fois, et l\'eau passe par-dessus bord.' }
  ] }
};
