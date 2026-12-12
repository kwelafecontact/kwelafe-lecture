/* Labo « La forêt par étages » : données (Kwélafé Production · kwelafeproduction.com)
 * Étages de végétation de La Réunion d'après Cadet (1980), repris et recoupés par plusieurs sources citées dans LISEZ-MOI.md.
 * Les altitudes sont des ORDRES DE GRANDEUR : selon les sources, les limites varient de 100 à 300 m.
 * Sources (clés utilisées dans la colonne « s ») :
 *  PUI  = Plantes natives de La Réunion (CBNM, Presses universitaires indianocéaniques), extrait « Les milieux naturels »
 *  PN   = Parc national de La Réunion, palettes végétales (2024) et passeport « Sentié Fah'âme » (2025)
 *  D974 = Département de La Réunion, fiches « Espaces naturels sensibles » (forêts de bois de couleurs, tamarinaie, haute altitude, littoral, semi-sèche, envahissantes)
 *  CIRAD = Bois et Forêts des Tropiques n° 229 (1991) et n° 295 (2008)
 *  CBNM = Cahiers d'habitats de La Réunion (Conservatoire botanique de Mascarin)
 */
(function(){
'use strict';
var F=window.Flore={};

/* Les sept étages. lo/hi : altitude indicative (m) côté au vent (V) et côté sous le vent (S). */
F.E={
 LI:{n:'Le littoral',court:'Littoral',col:'#e6cf8a',txt:'#4a3a10',V:[0,100],S:[0,100],
  r:'Le long de la mer, les plantes supportent le sel, le vent et le sable. Elles tiennent le haut des plages, les galets et les falaises.',
  s:'PUI, D974, CBNM'},
 SS:{n:'La forêt semi-sèche (sous le vent)',court:'Semi-sèche',col:'#d19a3a',txt:'#3a2808',V:null,S:[100,750],
  r:'Sur les pentes de l\'ouest, une forêt basse et claire qui traverse la saison sèche. Elle monte vers 700 à 750 m, et jusqu\'à 1 000 m dans les cirques. Il n\'en reste qu\'environ 1 % : chaque arbre compte.',
  s:'PUI, CIRAD (2008), D974'},
 HB:{n:'La forêt humide de basse altitude (au vent)',court:'Humide, basse alt.',col:'#1f8a3f',txt:'#ffffff',V:[100,500],S:null,
  r:'Côté au vent, la forêt dense des « bois de couleurs des Bas ». Elle compte parfois 40 espèces d\'arbres sur un seul hectare, comme à Mare-Longue.',
  s:'PUI, D974, CIRAD'},
 HM:{n:'La forêt de moyenne altitude',court:'Moyenne altitude',col:'#6cc070',txt:'#0e2a14',V:[500,1000],S:[750,1200],
  r:'Un étage de transition, plus frais. Les vacoas marrons, les mahots et les premières fougères arborescentes y apparaissent.',
  s:'PUI, CIRAD, PN'},
 MO:{n:'La forêt de montagne (bois de couleurs des Hauts)',court:'Montagne',col:'#2a9d8f',txt:'#ffffff',V:[1000,1400],S:[1200,1500],
  r:'Une forêt fraîche et très humide, couverte de mousses, de fougères et d\'orchidées. Les grands fanjans dépassent 10 m. C\'est la plus grande surface de forêt primaire qui reste.',
  s:'PUI, PN, D974'},
 TA:{n:'La forêt de tamarins des Hauts',court:'Tamarinaie',col:'#a8b83a',txt:'#2a3004',V:[1400,1700],S:[1500,1900],
  r:'Presque un seul arbre, le tamarin des Hauts, avec en dessous du calumet, des mousses, des fougères et des bruyères. La température moyenne y est de 11 à 17 °C.',
  s:'D974, CIRAD, PUI'},
 AL:{n:'La végétation altimontaine (au-dessus de la forêt)',court:'Altimontain',col:'#9a8fb8',txt:'#ffffff',V:[1700,3071],S:[1900,3071],
  r:'Au-dessus de la forêt, des bruyères, des ambavilles et des pelouses rases. Il y fait 11 à 12 °C en moyenne, avec parfois du gel, et il pleut 2 000 à 3 000 mm par an.',
  s:'D974, PUI, CIRAD'}
};
F.ORDRE=['LI','SS','HB','HM','MO','TA','AL'];
F.SOMMET=3071;      /* Piton des Neiges (agriculture.gouv.fr) */
F.FOURNAISE=2632;   /* Piton de la Fournaise (cône sommital) */

/* Étage à une altitude donnée, côté 'V' (au vent) ou 'S' (sous le vent) */
F.etageA=function(a,cote){
  if(a<100)return 'LI';
  if(cote==='S'){return a<750?'SS':a<1200?'HM':a<1500?'MO':a<1900?'TA':'AL'}
  return a<500?'HB':a<1000?'HM':a<1400?'MO':a<1700?'TA':'AL';
};
/* Bandes pour le dessin de la coupe */
F.BANDES={
 S:[['LI',0,100],['SS',100,750],['HM',750,1200],['MO',1200,1500],['TA',1500,1900],['AL',1900,3071]],
 V:[['LI',0,100],['HB',100,500],['HM',500,1000],['MO',1000,1400],['TA',1400,1700],['AL',1700,3071]]
};

/* Plantes : [nom, nom latin, étages, type, note, sources]. Plusieurs étages séparés par un espace. */
F.P=[
 /* ---- Littoral ---- */
 ['Patate à Durand','Ipomoea pes-caprae','LI','liane','Liane rampante qui colonise le haut des plages de sable.','PUI, D974'],
 ['Liane cochon','Canavalia rosea','LI','liane','Pousse avec la patate à Durand sur le haut des plages.','PUI, CBNM'],
 ['Herbe pique-fesses','Zoysia matrella','LI','herbe','Gazon des bords de mer, en prairie sur les côtes rocheuses.','PUI, CBNM'],
 ['Lavangère','Delosperma napiforme','LI','herbe','Petite plante des sols salés près de la mer.','PUI'],
 ['Manioc bord de mer','Scaevola taccada','LI','arbuste','Forme des fourrés sur les galets et les plages de sable corallien.','PUI, CBNM'],
 ['Saliette','Psiadia retusa','LI','arbuste','Pousse sur les falaises et les côtes rocheuses.','PUI, CBNM'],
 ['Veloutier','Heliotropium foertherianum','LI','arbuste','Arbuste du bord de mer, le « veloutier de Maurice ».','PUI, D974'],
 ['Vacoa de bord de mer','','LI','arbre','Un des quatre vacoas (pimpins) de l\'île.','D974, PN'],
 ['Mahot bord de mer','','LI','arbuste','Arbuste du littoral.','D974'],
 ['Bois matelot','','LI','arbuste','Arbuste du littoral.','D974'],
 ['Souveraine des mers','','LI','herbe','Petite plante du bord de mer.','D974'],
 /* ---- Forêt semi-sèche ---- */
 ['Bois de judas','Cossinia pinnata','SS','arbre','Arbre de la forêt semi-sèche.','PN, PUI'],
 ['Bois d\'olive noir','Olea europaea cuspidata','SS','arbuste','Il pique les flancs escarpés du Piton Tortue.','CBNM, PUI'],
 ['Bois de nèfles','Eugenia buxifolia','SS HM MO TA AL','arbre','Très répandu : de la forêt sèche jusqu\'aux hauteurs.','PN'],
 ['Bois de chandelle','Dracaena reflexa','SS HB HM','arbre','On le retrouve dans plusieurs forêts, du sec à l\'humide.','PN'],
 ['Bois de senteur blanc','Ruizia cordata','SS','arbre','Rare et protégé. Il est replanté pour restaurer la forêt semi-sèche.','D974, PN'],
 ['Bois d\'éponge','Gastonia cutispongia','SS','arbre','Rare et protégé.','D974'],
 ['Mahot rempart','Hibiscus columnaris','SS','arbre','Espèce rare et protégée de la forêt semi-sèche.','D974, PUI'],
 ['Latanier','Latania lontaroides','SS','palmier','Palmier de la savane sèche, une formation aujourd\'hui presque disparue.','CIRAD, PUI'],
 ['Benjoin','Terminalia bentzoe','SS','arbre','Avec le latanier, il formait la savane sèche.','CIRAD, PN'],
 ['Palmiste blanc','Dictyosperma album','SS','palmier','Palmier cité dans la végétation semi-sèche.','PUI'],
 ['Petit vacoa','Pandanus sylvestris','SS','arbre','Endémique. Il vit dans les sous-bois clairs des forêts semi-sèches.','D974, PN'],
 ['Bois d\'arnette','Dodonaea viscosa','SS','arbuste','Arbuste pionnier, aussi appelé bois de reinette.','PN, PUI'],
 ['Bois de buis','Fernelia buxifolia','SS','arbuste','Petit arbuste, aussi appelé bois de balais.','PN, PUI'],
 ['Bois dur','Securinega durissima','SS','arbuste','Arbuste de la forêt sèche de basse altitude.','CIRAD, PUI'],
 ['Bois puant','Foetidia mauritiana','SS','arbre','Arbre de la forêt semi-sèche.','PUI, CIRAD'],
 ['Bois de pintade','Coptosperma borbonica','SS HB HM','arbuste','Arbuste pionnier présent dans plusieurs forêts.','PN'],
 ['Bois blanc rouge','Poupartia borbonica','SS HB','arbre','Arbre de la forêt sèche, aussi cité en basse altitude humide.','PN, CIRAD'],
 ['Mahot tantan','Dombeya acutangula','SS','arbuste','Arbuste de la végétation semi-sèche.','PUI, CBNM'],
 ['Petite comète','Angraecum eburneum','SS','orchidée','Orchidée de la forêt semi-sèche.','CBNM'],
 /* ---- Humide de basse altitude ---- */
 ['Petit natte','Labourdonnaisia calophylloides','HB','arbre','Grand arbre des bois de couleurs des Bas.','PUI, CIRAD'],
 ['Grand natte','Mimusops balata','HB','arbre','Un des grands arbres de la forêt de basse altitude.','PUI, D974'],
 ['Takamaka','Calophyllum tacamahaca','HB','arbre','Il n\'en reste que des vestiges, vers 500 m.','PN, PUI'],
 ['Bois de pomme blanc','Syzygium borbonicum','HB','arbre','Arbre de la forêt humide de basse altitude.','PN, PUI'],
 ['Bois de pêche marron','Psiloxylon mauritianum','HB HM','arbre','Arbre des forêts humides, du bas jusqu\'à mi-hauteur.','PN, PUI'],
 ['Bois de tambour','Tambourissa elliptica','HB','arbre','Arbre de la forêt humide de basse altitude.','PUI'],
 ['Bois de banane','Xylopia richardii','HB','arbre','Arbre de la forêt humide de basse altitude.','PUI'],
 ['Bois de fer','Sideroxylon majus','HB','arbre','Arbre de la forêt humide de basse altitude.','PUI'],
 ['Palmiste rouge','Acanthophoenix rubra','HB','palmier','Palmier de la forêt humide. Une forme d\'altitude existe plus haut.','PUI, CIRAD'],
 ['Palmiste poison','Hyophorbe indica','HB','palmier','Palmier de la forêt humide de basse altitude.','PUI'],
 ['Bois blanc','Hernandia mascarenensis','HB','arbre','Arbre de la forêt humide de basse altitude.','PUI, D974'],
 ['Bois de raisin','Bertiera borbonica','HB','arbuste','Arbuste de sous-bois en basse altitude.','PUI'],
 ['Affouche bâtard','Ficus reflexa','HB','arbre','Un figuier strictement de basse altitude.','PUI'],
 ['Figuier rouge','Ficus mauritiana','HB','arbre','Un figuier de basse altitude.','PUI'],
 ['Bois rouge','Elaeodendron orientale','HB SS','arbre','Son bois résiste naturellement à la pourriture.','PUI, CIRAD'],
 ['Bois de rongue','Erythroxylum laurifolium','HB SS','arbuste','Présent en basse altitude, côté humide comme côté sec.','PUI, PN'],
 ['Bois de rempart','Agarista salicifolia','HB MO','arbre','Arbre pionnier des forêts humides.','PN, D974'],
 ['Fougère nid-d\'oiseau','','HB','épiphyte','Elle vit sur les troncs, sans parasiter l\'arbre.','D974'],
 ['Calanthe','','HB','orchidée','Orchidée de 35 à 50 cm, à fleurs blanches, roses ou violettes.','D974'],
 /* ---- Moyenne altitude ---- */
 ['Bois d\'olive blanc','Olea lancea','HM MO','arbre','Arbre des forêts de moyenne altitude.','PUI, PN'],
 ['Bois de papaye','Polyscias repanda','HB HM','arbre','Arbre aux grandes feuilles découpées.','PUI, PN'],
 ['Vacoa marron rouge','Pandanus purpurascens','HM','arbre','Un des quatre vacoas de l\'île.','PUI, D974'],
 ['Vacoa marron','Pandanus montanus','HM MO','arbre','Aussi appelé pimpin des Hauts. Il forme des fourrés sur les pentes très humides.','PUI, CIRAD, D974'],
 ['Bois de pomme rouge','Syzygium cymosum','HB HM','arbre','Arbre des forêts humides.','PUI, PN'],
 ['Mahot','Dombeya ciliata','HM','arbre','Un des mahots de moyenne altitude.','PUI, PN'],
 ['Grand affouche','Ficus densifolia','HB HM MO','arbre','Un grand figuier des forêts humides.','PUI, PN'],
 ['Bois de savon','Badula borbonica','HM','arbre','Arbre de moyenne altitude.','PUI'],
 ['Bois de perroquet','Cordemoya integrifolia','HM','arbre','Typique des bois de couleurs de moyenne altitude.','CIRAD, D974'],
 ['Bois de bombarde','Tambourissa elliptica','HM MO','arbre','Arbre des forêts de moyenne altitude et de montagne.','PN'],
 ['Bois de merle','Allophylus borbonicus','HM MO','arbre','Arbre des forêts humides.','PN'],
 ['Bois de nèfles grande feuille','Eugenia mespiloides','HM','arbre','Cousin du bois de nèfles, à plus grandes feuilles.','PN'],
 ['Bois de négresse','Phyllanthus phillyreifolius','HM MO TA','arbuste','Présent de la moyenne altitude jusqu\'à la tamarinaie.','PN, CIRAD'],
 ['Bois de joli cœur','Pittosporum senacia','HB HM MO TA','arbre','Présent dans presque toutes les forêts humides.','PN'],
 ['Bois de cabris','Casearia coriacea','SS HB HM','arbre','Se rencontre du sec à l\'humide.','PN'],
 ['Fougère arborescente','','HM MO','fougère','Une fougère qui prend la forme d\'un petit arbre.','PUI, CIRAD'],
 /* ---- Montagne ---- */
 ['Mahot blanc','Dombeya pilosa','MO','arbre','Mahot de la forêt de montagne.','PUI, CIRAD'],
 ['Mahot rouge','Dombeya reclinata','MO','arbre','Mahot de la forêt de montagne.','PUI, CIRAD'],
 ['Grand catafaille','Melicope obtusifolia','MO','arbre','Arbre de la forêt humide de montagne.','PUI'],
 ['Mapou à grandes feuilles','Monimia rotundifolia','MO','arbre','Arbre de la forêt humide de montagne.','PUI, PN'],
 ['Bois de raisin de montagne','Bertiera rufa','MO','arbuste','Arbuste de la forêt de montagne.','PUI'],
 ['Canne marron','Cordyline mauritiana','MO','épiphyte','Une grande plante qui pousse sur les troncs.','PUI'],
 ['Bois de Laurent-Martin','Forgesia racemosa','MO TA AL','arbuste','Monte de la montagne jusqu\'aux bruyères.','PN'],
 ['Bois de punaise','Grangeria borbonica','MO','arbuste','Arbuste de la forêt de montagne.','PN'],
 ['Bois de source blanc','Boehmeria stipularis','MO','arbuste','Arbuste des lieux humides de montagne.','PN'],
 ['Bois de tabac','Psiadia laurifolia','MO','arbuste','Arbuste de la forêt de montagne.','PN'],
 ['Bois de violon','Acalypha integrifolia','MO','arbuste','Arbuste de la forêt de montagne.','PN'],
 ['Bois d\'oiseaux','Claoxylon parviflorum','MO TA','arbuste','Arbuste de la forêt de montagne et de la tamarinaie.','PN'],
 ['Ambaville','Hubertia ambavilla','MO TA AL','arbuste','Monte jusque dans les bruyères d\'altitude.','PN'],
 ['Bois de fer bâtard','Sideroxylon borbonicum','MO TA AL','arbre','De la montagne jusqu\'aux hauts.','PN, D974'],
 ['Fanjan','','MO','fougère','Fougère arborescente de plus de 10 m, reine de la forêt de Bébour.','PN, D974'],
 ['Tan rouge','','MO','arbre','Arbre de la forêt de bois de couleurs des Hauts. Les abeilles en font le « miel vert ».','D974, collège Élie Wiesel'],
 ['Palmiste des Hauts','','MO','palmier','Palmier de la forêt de bois de couleurs des Hauts.','D974, CIRAD'],
 ['Barbes de Saint-Antoine','','MO','épiphyte','Elles poussent sur d\'autres arbres sans les parasiter.','D974'],
 ['Liane marabit','','MO','liane','Liane de la forêt des Hauts.','D974'],
 ['Liane croc de chien','','MO','liane','Liane de la forêt des Hauts.','D974'],
 ['Orchidées et mousses','','MO','orchidée','La forêt humide de montagne en est couverte : lichens, fougères, orchidées.','PN, PUI'],
 /* ---- Tamarinaie ---- */
 ['Tamarin des Hauts','Acacia heterophylla','TA','arbre','Endémique, l\'arbre emblème de l\'île, le « chêne de Bourbon ». Il pousse de 1 200 à 1 900 m.','D974, CIRAD'],
 ['Calumet','Nastus borbonicus','TA','bambou','Bambou endémique qui s\'associe au tamarin des Hauts.','PN, D974'],
 ['Fougère bleue','Histiopteris incisa','TA','fougère','Fougère du sous-bois de la tamarinaie.','PUI'],
 ['Ambaville blanche','Hubertia tomentosa','TA AL','arbuste','Arbuste des hauts, à feuilles blanchâtres.','PN, PUI'],
 ['Bois maigre','Nuxia verticillata','TA','arbre','Présent à toutes les altitudes, jusqu\'à la tamarinaie.','PUI, PN'],
 ['Bouillon blanc','Psiadia anchusifolia','TA AL','arbuste','Arbuste de la tamarinaie et des hauts.','PN'],
 ['Branle blanc','Stoebe passerinoides','TA AL','arbuste','Domine la végétation de haute altitude.','PN, CIRAD'],
 ['Branle filao','Erica arborescens','TA AL','arbuste','Une bruyère arborescente.','PN, D974'],
 ['Change-écorce','Aphloia theiformis','TA AL','arbuste','Présent à toutes les altitudes, utilisé en tisane.','PUI, PN'],
 /* ---- Altimontain ---- */
 ['Branle vert','Erica reunionensis','AL','arbuste','Bruyère endémique, qu\'on voit à Bébour comme au volcan.','PN, D974'],
 ['Ambaville bâtard','Phylica nitida','AL','arbuste','Arbuste des hauts, aussi cité dans la lande éricoïde.','PUI, CIRAD'],
 ['Fleurs jaunes des Hauts','Hypericum lanceolatum','AL','arbuste','Arbuste à fleurs jaunes de la lande.','PN, PUI'],
 ['Petit bois de rempart','Agarista buxifolia','AL','arbuste','Il pousse sur la lave. Toute la plante est très toxique : on la regarde sans y toucher.','D974, PUI'],
 ['Thym marron','Erica galioides','AL','arbuste','Petite bruyère de haute altitude.','PUI'],
 ['Petit tamarin des Hauts','Sophora denudata','AL','arbuste','Il marque la limite haute de la forêt, vers 2 200 m. Il est en danger.','PUI, UICN'],
 ['Myosotis de Bourbon','Cynoglossum borbonicum','AL','herbe','Fleurs bleu pâle sur les lapilli, comme à la Plaine des Sables.','PN, D974'],
 ['Chasse vieillesse','Faujasia salicifolia','AL','arbuste','Arbuste de la végétation d\'altitude.','PN'],
 ['Velours blanc','Helichrysum heliotropifolium','AL','herbe','Plante à feuilles veloutées des prairies d\'altitude.','PN, D974'],
 ['Festuca de Bourbon','Festuca borbonica','AL','herbe','Graminée des prairies d\'altitude.','CIRAD'],
 ['Carex','','AL','herbe','Herbe des prairies sèches d\'altitude.','D974'],
 ['Orchidée des Hauts','Satyrium amoenum','AL','orchidée','Elle fleurit de février à avril.','D974'],
 ['Osmonde royale','','AL','fougère','Fougère très rare.','D974'],
 ['Fausse osmonde','','AL','fougère','À ne pas confondre avec l\'osmonde royale.','D974'],
 ['Lichens','','AL','lichen','Ils croissent très lentement sur les rochers.','D974'],
 ['Mousses','','AL','mousse','Elles se glissent dans les fissures, à l\'abri du plein soleil.','D974']
];

/* Envahisseuses : [nom, latin, étages, note, sources]. Chaque milieu son envahisseur. */
F.INV=[
 ['Filao','Casuarina equisetifolia','LI','Un arbre devenu envahissant sur le littoral.','PN, CIRAD'],
 ['Choka vert','','SS','Envahit la forêt semi-sèche.','PN, D974'],
 ['Galabert','','SS','Envahit la forêt semi-sèche.','D974'],
 ['Baie rose','Schinus terebinthifolius','SS HB','Forme des fourrés sous 800 m, tout autour de l\'île.','CIRAD, D974'],
 ['Liane papillon','Hiptage benghalensis','SS','Menace les derniers vestiges de la forêt semi-sèche.','PN, UICN'],
 ['Leucaena','Leucaena leucocephala','SS','Forme des fourrés dans les régions sèches.','CIRAD'],
 ['Corbeille d\'or','Lantana camara','SS','Plante envahissante signalée depuis le XIXe siècle.','CBNM, Cordemoy'],
 ['Tabac bœuf','','HB HM','Envahit les forêts humides de basse et moyenne altitude.','D974'],
 ['Jouvence','','HB HM','Envahit les forêts humides de basse et moyenne altitude.','D974'],
 ['Goyavier fraise','Psidium cattleianum','HB HM MO','Au-delà de 900 à 1 000 m, c\'est le seul qui subsiste en fourrés.','CIRAD, ONF'],
 ['Jamrosat','Syzygium jambos','HB','Forme des fourrés dans les friches de basse altitude, côté au vent.','CIRAD'],
 ['Vigne marronne','Rubus alceifolius','HB HM','Aussi appelée raisin marron. Elle a reculé de 75 % dans l\'est sous 800 m.','PN, CIRAD'],
 ['Acacia exotique','','HM','Colonise les friches de moyenne altitude.','PN'],
 ['Longose','','HM MO','Envahit la moyenne altitude et les bois de couleurs des Hauts.','PN, D974'],
 ['Mimosa','','MO','Envahit les forêts de bois de couleurs des Hauts.','D974'],
 ['Fuchsia','','MO','Envahit les forêts de bois de couleurs des Hauts.','D974'],
 ['Ajonc d\'Europe','Ulex europaeus','AL','L\'envahisseuse des hautes altitudes, difficile à arracher à cause de ses épines.','PN, D974']
];
})();
