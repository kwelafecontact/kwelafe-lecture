// Lieux à découvrir sur la carte de l'île : musées, monuments historiques, lieux à voir.
// Les faits (dates, hauteurs, statuts) viennent des articles de Wikipédia lus le 29/11/2026
// (coordonnées comprises) ; rien n'est ajouté de mémoire. Les photos viennent de Wikimedia
// Commons (licences Creative Commons ou domaine public) : auteur et licence sont affichés sous chaque photo.
// Les positions x, y sont posées sur la carte peinte (image 1351 x 1164), contrôlées à l'écran.
export type CatLieu = "musee" | "monument" | "lieu";
export type Lieu = {
  id: string; cat: CatLieu; nom: string; sous: string; groupe: string; x: number; y: number;
  texte: string; saviez: string;
  photo: { src: string; auteur: string; licence: string; page: string };
};

export const CATS: Record<CatLieu, { nom: string; ico: string; couleur: string; intro: string }> = {
  musee: { nom: "Les musées", ico: "palette", couleur: "#7a2e8f", intro: "Pour comprendre l'histoire, la nature et les arts de l'île, ces musées te racontent tout." },
  monument: { nom: "Monuments historiques", ico: "kaz", couleur: "#c8361d", intro: "Églises, temples, ponts et maisons : des lieux qui gardent la mémoire de l'île." },
  lieu: { nom: "Lieux à voir", ico: "montagne", couleur: "#1f6fb2", intro: "Volcans, sommets, cascades et côtes sauvages : les grands paysages de La Réunion." },
};

/** Villes où plusieurs lieux se touchent sur la carte : une seule pastille avec un nombre. */
export const GROUPES: Record<string, { nom: string; x: number; y: number }> = {
  "saint-denis": { nom: "Saint-Denis", x: 496, y: 35 },
};

export const LIEUX: Lieu[] = [
  {
    "id": "museum",
    "cat": "musee",
    "nom": "Muséum d'histoire naturelle",
    "sous": "Saint-Denis, Jardin de l'État",
    "groupe": "saint-denis",
    "x": 502,
    "y": 53,
    "texte": "C'est le seul muséum de l'île. Il a été inauguré le 14 août 1855 et se trouve au cœur de Saint-Denis, dans le parc public du Jardin de l'État.",
    "saviez": "Le bâtiment est classé monument historique en totalité depuis le 29 décembre 1978.",
    "photo": {
      "src": "/kwelafe/lieux-carte/museum.webp",
      "auteur": "B.navez",
      "licence": "CC BY-SA 3.0",
      "page": "https://commons.wikimedia.org/wiki/File:Museum_Reunion.JPG"
    }
  },
  {
    "id": "dierx",
    "cat": "musee",
    "nom": "Musée Léon-Dierx",
    "sous": "Saint-Denis, rue de Paris",
    "groupe": "saint-denis",
    "x": 498,
    "y": 45,
    "texte": "C'est un musée d'art, dans la rue de Paris. Le public l'a découvert le 12 novembre 1912 : c'était le deuxième musée créé à La Réunion, après le Muséum. Il porte le nom de Léon Dierx, poète, peintre et sculpteur réunionnais.",
    "saviez": "Parmi ses collections, on trouve des œuvres de Cézanne et de Gauguin, et un bronze de Picasso.",
    "photo": {
      "src": "/kwelafe/lieux-carte/dierx.webp",
      "auteur": "Thierry Caro",
      "licence": "CC BY-SA 4.0",
      "page": "https://commons.wikimedia.org/wiki/File:Mus%C3%A9e-L%C3%A9on-Dierx.JPG"
    }
  },
  {
    "id": "villele",
    "cat": "musee",
    "nom": "Musée de Villèle",
    "sous": "Saint-Paul, dans les Hauts",
    "groupe": "",
    "x": 105,
    "y": 419,
    "texte": "Ce musée historique occupe l'ancienne habitation Desbassayns, une vaste plantation coloniale. Madame Desbassayns (1755-1846) y a vécu, à l'époque où l'île s'appelait encore Bourbon. Dans cette plantation, des personnes étaient réduites en esclavage.",
    "saviez": "On y voit du mobilier et de nombreux objets du quotidien d'autrefois, dans le domaine et ses bâtiments annexes.",
    "photo": {
      "src": "/kwelafe/lieux-carte/villele.webp",
      "auteur": "WCL21 Parny TMAPJCE20",
      "licence": "CC BY-SA 4.0",
      "page": "https://commons.wikimedia.org/wiki/File:Vill%C3%A8le1.jpg"
    }
  },
  {
    "id": "stella",
    "cat": "musee",
    "nom": "Stella Matutina",
    "sous": "Saint-Leu",
    "groupe": "",
    "x": 172,
    "y": 737,
    "texte": "Ce musée est installé dans une ancienne usine sucrière. Il raconte l'histoire de la canne à sucre et de l'industrie qui en est née.",
    "saviez": "« Stella Matutina » veut dire « Étoile du matin » en latin.",
    "photo": {
      "src": "/kwelafe/lieux-carte/stella.webp",
      "auteur": "Tucsouffle",
      "licence": "CC BY 2.5",
      "page": "https://commons.wikimedia.org/wiki/File:Fr_reunion_musee-stella-matutina_entree_20061009.JPG"
    }
  },
  {
    "id": "kelonia",
    "cat": "musee",
    "nom": "Kélonia",
    "sous": "Saint-Leu, bord de mer",
    "groupe": "",
    "x": 139,
    "y": 628,
    "texte": "Kélonia est à la fois un aquarium, un musée et un centre de recherche et de soins consacré aux tortues marines. Il est installé en bord de mer, près de Saint-Leu, et se présente comme « l'observatoire des tortues marines ».",
    "saviez": "Il appartient à la Région Réunion et il est géré par Réunion des Musées Régionaux.",
    "photo": {
      "src": "/kwelafe/lieux-carte/kelonia.webp",
      "auteur": "Philippe Bourjon",
      "licence": "CC BY-SA 3.0",
      "page": "https://commons.wikimedia.org/wiki/File:L%27entr%C3%A9e_de_K%C3%A9lonia.jpg"
    }
  },
  {
    "id": "citevolcan",
    "cat": "musee",
    "nom": "La Cité du Volcan",
    "sous": "Bourg-Murat, Plaine des Cafres",
    "groupe": "",
    "x": 762,
    "y": 738,
    "texte": "Ce musée propose des expositions sur les volcans du monde et surtout sur le Piton de la Fournaise, le volcan actif de l'île. Il se trouve à Bourg-Murat, un village de la Plaine des Cafres, dans les Hauts du Tampon.",
    "saviez": "De sa création en 1992 jusqu'en 2011, il s'appelait la Maison du Volcan.",
    "photo": {
      "src": "/kwelafe/lieux-carte/citevolcan.webp",
      "auteur": "Réunion des Musées Régionaux",
      "licence": "CC BY-SA 4.0",
      "page": "https://commons.wikimedia.org/wiki/File:Cit%C3%A9_du_Volcan.jpg"
    }
  },
  {
    "id": "cathedrale",
    "cat": "monument",
    "nom": "Cathédrale de Saint-Denis",
    "sous": "Saint-Denis",
    "groupe": "saint-denis",
    "x": 496,
    "y": 30,
    "texte": "On a commencé à la construire en novembre 1829 et elle était terminée en 1832. C'est la cathédrale catholique du chef-lieu de l'île.",
    "saviez": "Elle est classée monument historique en totalité depuis le 13 octobre 1975.",
    "photo": {
      "src": "/kwelafe/lieux-carte/cathedrale.webp",
      "auteur": "Bbb",
      "licence": "CC BY-SA 3.0",
      "page": "https://commons.wikimedia.org/wiki/File:ReU_StDenis_SaintSauveur.jpg"
    }
  },
  {
    "id": "prefecture",
    "cat": "monument",
    "nom": "Hôtel de la préfecture",
    "sous": "Saint-Denis, Barachois",
    "groupe": "saint-denis",
    "x": 490,
    "y": 27,
    "texte": "Ce bâtiment public, au Barachois, abrite la préfecture de La Réunion et la maison du préfet.",
    "saviez": "Ses façades et ses toitures sont classées depuis le 12 août 1970. Avec la chapelle Pointue de Saint-Paul, c'est le plus ancien édifice classé de l'île.",
    "photo": {
      "src": "/kwelafe/lieux-carte/prefecture.webp",
      "auteur": "Thierry Caro",
      "licence": "CC BY-SA 3.0",
      "page": "https://commons.wikimedia.org/wiki/File:H%C3%B4tel-de-pr%C3%A9fecture-de-Saint-Denis.JPG"
    }
  },
  {
    "id": "cimetiere",
    "cat": "monument",
    "nom": "Le cimetière marin",
    "sous": "Saint-Paul",
    "groupe": "",
    "x": 97,
    "y": 329,
    "texte": "Construit en 1788 au bord de l'océan Indien, dans la baie de Saint-Paul, il est connu pour ses allées de palmiers et de frangipaniers et pour sa plage de sable noir.",
    "saviez": "On dit que de nombreux pirates y reposent, dont Olivier Levasseur, dit La Buse. On cherche toujours son trésor. Le cimetière est inscrit aux monuments historiques depuis le 26 janvier 2012.",
    "photo": {
      "src": "/kwelafe/lieux-carte/cimetiere.webp",
      "auteur": "dalbera",
      "licence": "CC BY 2.0",
      "page": "https://commons.wikimedia.org/wiki/File:Marine_Cemetery_of_Saint-Paul_(R%C3%A9union_Island).jpg"
    }
  },
  {
    "id": "folio",
    "cat": "monument",
    "nom": "La maison Folio",
    "sous": "Hell-Bourg, cirque de Salazie",
    "groupe": "",
    "x": 643,
    "y": 438,
    "texte": "C'est une maison remarquable, au centre d'Hell-Bourg, un îlet du cirque de Salazie. Elle est inscrite aux monuments historiques depuis le 6 avril 1989.",
    "saviez": "Hell-Bourg est aussi connu pour ses cases créoles à lambrequins et ses jardins.",
    "photo": {
      "src": "/kwelafe/lieux-carte/folio.webp",
      "auteur": "Nanère",
      "licence": "CC BY 2.5",
      "page": "https://commons.wikimedia.org/wiki/File:Maison_Folio.jpg"
    }
  },
  {
    "id": "laves",
    "cat": "monument",
    "nom": "Notre-Dame-des-Laves",
    "sous": "Sainte-Rose, Piton Sainte-Rose",
    "groupe": "",
    "x": 1290,
    "y": 646,
    "texte": "Cette petite église rose est célèbre. En mars 1977, une coulée du Piton de la Fournaise est arrivée jusqu'à elle : la lave n'est entrée dans la nef que sur 3 mètres et a entouré l'église sans la brûler.",
    "saviez": "Elle abrite une statue appelée la Vierge au parasol.",
    "photo": {
      "src": "/kwelafe/lieux-carte/laves.webp",
      "auteur": "Pradigue",
      "licence": "CC BY-SA 4.0",
      "page": "https://commons.wikimedia.org/wiki/File:%C3%89glise_Notre-Dame-des-Laves_2.jpg"
    }
  },
  {
    "id": "pont",
    "cat": "monument",
    "nom": "Le pont suspendu de la rivière de l'Est",
    "sous": "Entre Saint-Benoît et Sainte-Rose",
    "groupe": "",
    "x": 1129,
    "y": 566,
    "texte": "On l'appelle aussi le pont des Anglais. Terminé en 1894, il était le pont le plus long du monde le jour de sa livraison, avec une portée maximale de 152 mètres.",
    "saviez": "Aujourd'hui, il est fermé : un nouveau pont l'a remplacé.",
    "photo": {
      "src": "/kwelafe/lieux-carte/pont.webp",
      "auteur": "B.navez",
      "licence": "CC BY-SA 3.0",
      "page": "https://commons.wikimedia.org/wiki/File:Pont_RiviereDeL%27Est.jpg"
    }
  },
  {
    "id": "lazarets",
    "cat": "monument",
    "nom": "Les lazarets de la Grande-Chaloupe",
    "sous": "Nord-ouest de l'île",
    "groupe": "",
    "x": 344,
    "y": 82,
    "texte": "Ils ont été créés à partir de 1860, quand l'île était encore une colonie. C'était un lieu de quarantaine pour les Indiens et les autres travailleurs engagés qui arrivaient à La Réunion.",
    "saviez": "Un lazaret est un endroit où l'on garde à l'écart les personnes arrivées par bateau, pour éviter que les maladies se propagent.",
    "photo": {
      "src": "/kwelafe/lieux-carte/lazarets.webp",
      "auteur": "Thierry Caro",
      "licence": "CC BY-SA 4.0",
      "page": "https://commons.wikimedia.org/wiki/File:Quartier-d%27isolement-lazaret-n%C2%B01-Grande-Chaloupe.JPG"
    }
  },
  {
    "id": "colosse",
    "cat": "monument",
    "nom": "Le temple du Colosse",
    "sous": "Saint-André, quartier du Colosse",
    "groupe": "",
    "x": 940,
    "y": 176,
    "texte": "C'est un important temple hindouiste. Un premier temple a été construit en 1900. L'actuel date de 1991, bâti sur le même emplacement par des artisans venus de Madras, et il est dédié à Pandialé.",
    "saviez": "Il doit son nom au quartier où il se trouve, Le Colosse.",
    "photo": {
      "src": "/kwelafe/lieux-carte/colosse.webp",
      "auteur": "Thierry Caro",
      "licence": "CC BY-SA 4.0",
      "page": "https://commons.wikimedia.org/wiki/File:Temple-du-Colosse.JPG"
    }
  },
  {
    "id": "fournaise",
    "cat": "lieu",
    "nom": "Le Piton de la Fournaise",
    "sous": "Volcan actif",
    "groupe": "",
    "x": 1042,
    "y": 825,
    "texte": "C'est le volcan actif de l'île, l'un des plus actifs de la planète. En moyenne, il entre en éruption à peu près tous les neuf mois (au cours des dix dernières années).",
    "saviez": "Son massif forme environ 40 % de l'île, dans sa partie sud-est.",
    "photo": {
      "src": "/kwelafe/lieux-carte/fournaise.webp",
      "auteur": "Alexandre Péribé",
      "licence": "CC BY-SA 4.0",
      "page": "https://commons.wikimedia.org/wiki/File:Piton_de_La_Fournaise_-_Paysage_de_l%27%C3%AEle_de_La_R%C3%A9union.jpg"
    }
  },
  {
    "id": "neiges",
    "cat": "lieu",
    "nom": "Le Piton des Neiges",
    "sous": "Point culminant",
    "groupe": "",
    "x": 560,
    "y": 512,
    "texte": "À 3 070 mètres d'altitude, c'est le point culminant de l'île et de tout l'océan Indien. Ce vieux volcan n'est plus en activité depuis plus de 12 000 ans.",
    "saviez": "Le massif du Piton des Neiges occupe les trois cinquièmes de la surface de l'île.",
    "photo": {
      "src": "/kwelafe/lieux-carte/neiges.webp",
      "auteur": "Dunog",
      "licence": "Public domain",
      "page": "https://commons.wikimedia.org/wiki/File:Piton_des_Neiges1.JPG"
    }
  },
  {
    "id": "maido",
    "cat": "lieu",
    "nom": "Le Maïdo",
    "sous": "Saint-Paul",
    "groupe": "",
    "x": 367,
    "y": 447,
    "texte": "Ce sommet de 2 205 mètres domine le cirque de Mafate. On peut y monter en voiture depuis Saint-Paul : c'est un point de vue panoramique très populaire.",
    "saviez": "On y découvre le cirque de Mafate, où aucune route n'arrive.",
    "photo": {
      "src": "/kwelafe/lieux-carte/maido.webp",
      "auteur": "Alexandre Péribé",
      "licence": "CC BY-SA 4.0",
      "page": "https://commons.wikimedia.org/wiki/File:Le_Ma%C3%AFdo_-_Paysage_de_l%27%C3%AEle_de_La_R%C3%A9union.jpg"
    }
  },
  {
    "id": "niagara",
    "cat": "lieu",
    "nom": "La cascade Niagara",
    "sous": "Sainte-Suzanne",
    "groupe": "",
    "x": 824,
    "y": 125,
    "texte": "Cette chute d'eau de 55 mètres de haut est l'une des cascades les plus emblématiques de l'île. Elle se jette dans un large bassin, tout en bas de la rivière Sainte-Suzanne, à moins de 100 mètres d'altitude.",
    "saviez": "Quand le débit est fort, le spectacle est impressionnant.",
    "photo": {
      "src": "/kwelafe/lieux-carte/niagara.webp",
      "auteur": "Jean-Marc Astesana from Voisins le Bretonneux, France",
      "licence": "CC BY-SA 2.0",
      "page": "https://commons.wikimedia.org/wiki/File:Niagara_falls_(Reunion_Island).jpg"
    }
  },
  {
    "id": "voile",
    "cat": "lieu",
    "nom": "Le Voile de la Mariée",
    "sous": "Salazie",
    "groupe": "",
    "x": 685,
    "y": 384,
    "texte": "Cette chute d'eau, à environ 500 mètres d'altitude, tombe le long du rempart qui sépare le cirque de Salazie de la forêt de Bélouve. On la voit depuis la route.",
    "saviez": "Elle est très connue pour la légende qui accompagne son nom.",
    "photo": {
      "src": "/kwelafe/lieux-carte/voile.webp",
      "auteur": "sebastien Delcoigne from Toulouse, France",
      "licence": "CC BY-SA 2.0",
      "page": "https://commons.wikimedia.org/wiki/File:Voile_de_la_Mari%C3%A9e_Salazie.jpg"
    }
  },
  {
    "id": "etang",
    "cat": "lieu",
    "nom": "Le Grand Étang",
    "sous": "Saint-Benoît",
    "groupe": "",
    "x": 901,
    "y": 506,
    "texte": "C'est le plus grand plan d'eau intérieur de l'île. Il est alimenté par de nombreuses chutes d'eau, comme les cascades du Bras d'Annette, et son niveau change beaucoup.",
    "saviez": "Il se trouve sur la commune de Saint-Benoît, dans l'Est.",
    "photo": {
      "src": "/kwelafe/lieux-carte/etang.webp",
      "auteur": "Jonathan CLAIN",
      "licence": "Public domain",
      "page": "https://commons.wikimedia.org/wiki/File:Grand_Etang_-_Ile_de_la_R%C3%A9union.JPG"
    }
  },
  {
    "id": "cap",
    "cat": "lieu",
    "nom": "Le Cap Méchant",
    "sous": "Saint-Philippe, Sud sauvage",
    "groupe": "",
    "x": 1051,
    "y": 1111,
    "texte": "C'est un cap sur une côte déchiquetée, frappée par la houle, typique de ce qu'on appelle le Sud sauvage. Il a donné son nom à un lieu-dit voisin.",
    "saviez": "Il se trouve sur la commune de Saint-Philippe.",
    "photo": {
      "src": "/kwelafe/lieux-carte/cap.webp",
      "auteur": "Froscha",
      "licence": "CC BY-SA 4.0",
      "page": "https://commons.wikimedia.org/wiki/File:Cap_M%C3%A9chant_drone.jpg"
    }
  },
  {
    "id": "souffleur",
    "cat": "lieu",
    "nom": "Le Souffleur",
    "sous": "Saint-Leu",
    "groupe": "",
    "x": 166,
    "y": 786,
    "texte": "Quand la houle frappe la côte, un violent jet d'embruns monte dans les airs, parfois jusqu'à plusieurs mètres. C'est une curiosité naturelle du littoral de Saint-Leu.",
    "saviez": "Il se trouve sur le littoral de la commune de Saint-Leu.",
    "photo": {
      "src": "/kwelafe/lieux-carte/souffleur.webp",
      "auteur": "Jean-Marc Astesana from Voisins le Bretonneux, France",
      "licence": "CC BY-SA 2.0",
      "page": "https://commons.wikimedia.org/wiki/File:Le_souffleur.jpg"
    }
  },
  {
    "id": "barachois",
    "cat": "lieu",
    "nom": "Le Barachois",
    "sous": "Saint-Denis",
    "groupe": "saint-denis",
    "x": 492,
    "y": 22,
    "texte": "C'est le quartier le plus au nord de Saint-Denis, le chef-lieu de l'île. C'est aussi le quartier historique, celui à partir duquel la ville s'est développée.",
    "saviez": "On y trouve l'hôtel de la préfecture.",
    "photo": {
      "src": "/kwelafe/lieux-carte/barachois.webp",
      "auteur": "Bbb",
      "licence": "CC BY-SA 3.0",
      "page": "https://commons.wikimedia.org/wiki/File:ReU_StDenis_BarachoisSteilk%C3%BCste.jpg"
    }
  }
];
