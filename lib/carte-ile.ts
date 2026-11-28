// Carte de La Réunion peinte pour Kwélafé (relief coloré, fond transparent).
// Les huit points sont posés dessus en coordonnées de l'image d'origine (1351 x 1164).
export const ILE = { largeur: 1351, hauteur: 1164, image: "/kwelafe/carte-reunion.webp" };

export type Region = { id: string; nom: string; sous: string; texte: string; univers: string; x: number; y: number };

export const REGIONS: Region[] = [
  { id: "nord", nom: "Le Nord", sous: "Saint-Denis, Sainte-Marie, Sainte-Suzanne", texte: "Le chef-lieu et sa rue de Paris bordée de cases créoles, le Barachois face à la mer, les lazarets de la Grande Chaloupe plus loin sur la côte. C'est par là que tout est arrivé sur l'île, les navires, les langues, les religions.", univers: "patrimoine", x: 554, y: 140 },
  { id: "est", nom: "L'Est", sous: "Saint-André, Bras-Panon, Saint-Benoît, Sainte-Rose", texte: "La côte au vent, la plus arrosée, la plus verte. Les temples tamouls colorés, la vanille de Bras-Panon, les champs de canne jusqu'à la mer, et Notre-Dame-des-Laves que la coulée de 1977 a contournée.", univers: "patrimoine", x: 1081, y: 466 },
  { id: "volcan", nom: "Le volcan", sous: "Le Piton de la Fournaise", texte: "L'un des volcans les plus actifs du monde. La Plaine des Sables qu'on dirait une autre planète, l'enclos Fouqué, et le Grand Brûlé où la lave descend jusqu'à l'océan.", univers: "biodiversite", x: 1067, y: 757 },
  { id: "sud", nom: "Le Sud sauvage", sous: "Saint-Pierre, Saint-Joseph, Saint-Philippe", texte: "Les coulées de lave figées, le vacoa qu'on tresse depuis toujours, le bassin de Langevin, Grande Anse et ses filaos. Le Sud garde les gestes lontan plus longtemps qu'ailleurs.", univers: "patrimoine", x: 703, y: 978 },
  { id: "ouest", nom: "L'Ouest et le lagon", sous: "Saint-Paul, Saint-Gilles, Saint-Leu", texte: "La côte sous le vent, le lagon et son corail, le marché de Saint-Paul le vendredi. C'est à Saint-Paul que les premiers habitants se sont installés, et c'est là que repose, dit-on, le pirate La Buse.", univers: "biodiversite", x: 176, y: 582 },
  { id: "mafate", nom: "Mafate", sous: "Le cirque sans route", texte: "On n'y entre qu'à pied ou en hélicoptère. Les îlets de La Nouvelle, Marla, Grand Place vivent là depuis les marrons, ces esclaves qui s'étaient enfuis dans les Hauts pour être libres.", univers: "patrimoine", x: 405, y: 326 },
  { id: "salazie", nom: "Salazie", sous: "Le cirque vert", texte: "Le plus humide des trois cirques, plein de cascades, dont le Voile de la Mariée. Hell-Bourg et ses cases créoles à lambrequins, et le chouchou qui pousse partout sur les treilles.", univers: "cuisine", x: 757, y: 361 },
  { id: "cilaos", nom: "Cilaos", sous: "Le cirque sec", texte: "On y monte par la route aux quatre cents virages. Les lentilles, le vin, la broderie de Cilaos et les eaux thermales ont fait la renommée du cirque, au pied du Piton des Neiges.", univers: "cuisine", x: 527, y: 617 },
];
