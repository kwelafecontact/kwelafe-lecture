/* La tournée péi : un labo (ni score ni voix). Payanké, le car courant d'air, porte des letchis de kaz en kaz par un chemin de boue qui garde les traces de ses roues.
   Tout ce qui existe déjà est repris : véhicule et conduite (KwFX_VEHICULES, KwFX_CONDUITE), kaz faites dans Blender, plantes (KwFX_RESERVE, KwFX_PLANTES), image (KwFX_CHAINE).
   Le chemin et la forêt sont imaginés. ?pause=1 arrête la boucle (contrôles), ?qualite=0|1|2, ?chaine=0. */
import { creerChaussee, usures, GLSL } from './chaussee.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { creerSons } from './sons.js';
import { VILLES, placer, dessiner, creerPassants, creerEcran } from './rues.js';
import { creerMeteo } from './meteo.js';
import { creerEssuie } from './essuie.js';
import { creerCommandes } from './commandes.js';
const SON = creerSons();

const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), PAUSE = Q.has('pause');
const borne = (x, a, b) => x < a ? a : x > b ? b : x, lisse = (a, b, x) => { x = borne((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const angle = d => Math.atan2(Math.sin(d), Math.cos(d));
let grain = 7; const hasard = () => { grain = (grain + 0x6D2B79F5) | 0; let t = Math.imul(grain ^ (grain >>> 15), 1 | grain); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const QUALITE = Q.has('qualite') ? +Q.get('qualite') : (navigator.hardwareConcurrency || 4) <= 2 ? 0 : (navigator.maxTouchPoints || 0) > 0 || Math.min(innerWidth, innerHeight) < 500 ? 1 : 2;
import { RAPIDE, partRapide, emprise, allure, placerPassages, bosse, surPassage, MODELES, placerStands, dessinerVoies, dessinerStands } from './voies.js';
const COMMUN = './voisins/paille-en-queue/lib/commun/';

/* ---------------- le tour : littoral, cannes, vergers, forêt des Hauts, volcan, ravine (lieu imaginé, à l'image de l'île) ---------------- */
const lerp = (a, b, k) => a + (b - a) * k;
/* [x, z, altitude] : la côte est à l'ouest */
const POINTS = [[-532, -700, 4], [-540, -500, 2], [-534, -380, 2], [-538, -250, 2], [-540, -90, 1.8], [-538, 60, 2], [-532, 220, 3], [-538, 420, 3], [-536, 600, 4], [-450, 720, 8], [-310, 730, 12], [-190, 650, 14], [-90, 690, 12], [40, 760, 11], [190, 740, 15], [330, 690, 19], [360, 570, 17], [250, 470, 20], [300, 340, 26], [420, 300, 30], [520, 390, 26], [530, 540, 24], [660, 580, 30], [780, 480, 36], [720, 340, 34], [600, 230, 38], [470, 110, 48], [440, -30, 56], [520, -130, 54], [660, -70, 60], [800, -40, 68], [870, -200, 64], [760, -290, 72], [600, -260, 78], [480, -340, 86], [470, -460, 90], [520, -600, 96], [430, -790, 92], [240, -870, 100], [60, -790, 104], [20, -620, 92], [60, -470, 70], [-50, -390, 52], [-170, -390, 38], [-230, -500, 26], [-170, -660, 18], [-260, -790, 13], [-420, -800, 8]];
const courbe = new THREE.CatmullRomCurve3(POINTS.map(p => new THREE.Vector3(p[0], p[2], p[1])), true, 'centripetal');
let LONG = courbe.getLength(), N = Math.round(LONG / .5); const TR = [];
for (let i = 0; i < N; i++) { const u = i / N, p = courbe.getPointAt(u), t = courbe.getTangentAt(u), n = Math.hypot(t.x, t.z); TR.push({ x: p.x, z: p.z, tx: t.x / n, tz: t.z / n, s: u * LONG, y: p.y + Math.sin(u * LONG * .045) * .35 + Math.sin(u * LONG * .011) * .5 + Math.sin(u * LONG * .034) * 1.5 * lisse(.11, .15, u) * (1 - lisse(.95, .98, u)) }); } /* petites côtes et descentes, sauf sur le littoral */
const ZONES = [
  { id: 'cote', de: 0, nom: 'Le littoral', sol: 0xcbb58a, chemin: 0xd9c49a, bord: [.42, .36, .2], brume: .0022, dit: 'Le lagon est protégé par le récif. Les filaos et les vacoas tiennent le sable face au vent.' },
  { id: 'village', de: 9, nom: 'Le village créole', sol: 0x7d8f45, chemin: 0x9a9488, bord: [.17, .2, .08], brume: .0024, dit: 'Au village, la boutik, les kaz à varangue et les jardins fleuris bordent le chemin.' },
  { id: 'canne', de: 13, nom: 'Les champs de cannes', sol: 0x8f8a44, chemin: 0xb89a72, bord: [.24, .2, .07], brume: .0028, dit: 'La canne à sucre couvre une grande part des terres cultivées de l’île. On la coupe de juillet à décembre.' },
  { id: 'verger', de: 17, nom: 'Les vergers', sol: 0x5f7a35, chemin: 0xcdb49c, bord: [.12, .15, .05], brume: .0032, dit: 'Letchis, mangues et bananes poussent dans les kour et les vergers des mi-pentes.' },
  { id: 'jardins', de: 21, nom: 'Les jardins lontan', sol: 0x56752f, chemin: 0xc4a78c, bord: [.11, .16, .05], brume: .0030, dit: 'Thé, vigne, cacao, ylang : des cultures que des familles de l’île font vivre.' },
  { id: 'hauts', de: 25, nom: 'La forêt des Hauts', sol: 0x31471f, chemin: 0xc2a890, bord: [.07, .06, .022], brume: .0095, dit: 'Fanjans et tamarins vivent dans la brume. C’est la maison du tec-tec et du merle péi.' },
  { id: 'paturages', de: 29, nom: 'Les pâturages des Hauts', sol: 0x6f8f3c, chemin: 0xbfa58c, bord: [.16, .22, .07], brume: .0055, dit: 'Dans les Hauts, l’herbe reste verte et la brume monte l’après-midi.' },
  { id: 'volcan', de: 33, nom: 'La route du volcan', sol: 0x4a3830, chemin: 0x6e5a50, bord: [.09, .065, .05], brume: .0026, dit: 'Sur la plaine de graviers, presque rien ne pousse. La vie revient d’abord avec des lichens et des fougères.' },
  { id: 'ravine', de: 40, nom: 'La ravine', sol: 0x3f5c2a, chemin: 0xae9078, bord: [.08, .09, .03], brume: .006, dit: 'Les ravines descendent des remparts. On traverse un gué seulement quand l’eau est basse.' },
  { id: 'etang', de: 44, nom: 'L’étang', sol: 0x55743a, chemin: 0xb8a084, bord: [.1, .15, .06], brume: .0040, dit: 'Les zones humides abritent des oiseaux et des poissons. On les regarde sans les déranger.' }
];
let REPERE;
{ const L = courbe.getLengths(POINTS.length * 80); ZONES.forEach((z, i) => { z.debut = i ? ZONES[i - 1].fin : 0; const suite = ZONES[i + 1]; z.fin = suite ? L[suite.de * 80] / LONG : 1; });
  REPERE = pt => Math.round(L[Math.round(pt * 80)] / LONG * N) % N; }
const zoneDe = s => { const u = ((s / LONG) % 1 + 1) % 1; const i = ZONES.findIndex(z => u < z.fin); return i < 0 ? ZONES.length - 1 : i; };
/* le gué : la route descend sous la rivière */
const zoneId = id => ZONES.find(z => z.id === id), milieu = (id, k) => { const z = zoneId(id); return z.debut + (Math.min(1, z.fin) - z.debut) * (k == null ? .5 : k); };
/* les radiers : la route descend dans le lit et l'eau passe par-dessus la dalle */
const GUES = [['ravine', .5], ['verger', .8], ['hauts', .72]].map(([z, k]) => ({ s: milieu(z, k) * LONG, demi: 9 }));
for (const g of GUES) { const y0 = TR[Math.round(g.s / LONG * N) % N].y - .55; for (const q of TR) { const d = Math.abs(q.s - g.s); if (d < g.demi * 8) q.y = lerp(y0, q.y, lisse(g.demi, g.demi * 8, d)); } }
{ /* une vraie route de l'île grimpe, sans dépasser 15 % : on rabote ce qui est plus raide, puis on arrondit les bosses, sauf sur les dalles */
  const pas = LONG / N, max = .15 * pas; for (let t = 0; t < 2; t++) { for (let i = 0; i < N * 2; i++) { const a = TR[i % N], b = TR[(i + 1) % N]; if (b.y > a.y + max) b.y = a.y + max; } for (let i = N * 2; i > 0; i--) { const a = TR[i % N], b = TR[(i - 1) % N]; if (b.y > a.y + max) b.y = a.y + max; } }
  const r = Math.round(10 / pas), Y = TR.map(q => q.y); for (let i = 0; i < N; i++) { let m = 0; for (let j = -r; j <= r; j++) m += Y[(i + j + N) % N]; const d = Math.min(...GUES.map(g => Math.abs(TR[i].s - g.s) - g.demi)); TR[i].y = lerp(Y[i], m / (2 * r + 1), lisse(0, 14, d)); }
}
for (const g of GUES) { const q = TR[Math.round(g.s / LONG * N) % N]; Object.assign(g, { x: q.x, z: q.z, y: q.y, tx: q.tx, tz: q.tz, niveau: q.y + .2 }); }
const GUE = GUES[0];
/* ---------------- le carrefour : au bout des jardins, trois directions. Tout droit, la forêt (le tour d'avant) ; à droite, la route des remparts ou la ville. Chaque route rejoint le tour plus loin. ---------------- */
const LONG0 = LONG, N0 = N, CARREFOUR = REPERE(23), CARREFOUR2 = REPERE(36.5), CARREFOUR3 = REPERE(8.3), CARREFOUR4 = REPERE(46.18), PASR = LONG0 / N0;
const TRONCS = [{ i0: 0, n: N0, suite: 0, nom: 'La forêt des Hauts', dit: 'Fanjans, tec-tec et brume légère' }];
const ROUTES = [
  { nom: 'Les remparts', dit: 'Brouillard, vide et cascades, par Hell-Bourg', suite: REPERE(31), pts: [[850, 385, 42], [980, 330, 54], [1120, 380, 68], [1260, 330, 82], [1370, 200, 96], [1340, 50, 108], [1440, -90, 117], [1600, -150, 124], [1700, -290, 126], [1640, -430, 126], [1490, -470, 122], [1360, -400, 113], [1230, -450, 102], [1110, -380, 92], [1010, -270, 80], [930, -215, 70]], zones: [
    { id: 'remparts', a: 0, nom: 'La route des remparts', sol: 0x35502a, chemin: 0x8a8a88, bord: [.09, .11, .045], brume: .0036, bancs: 1, goudron: 1, regard: -1, expo: .92, dit: 'Comme sur la route de Cilaos, un muret sépare du vide. Le brouillard monte de la vallée, puis s’ouvre d’un coup.' },
    { id: 'hellbourg', a: 8, nom: 'Salazie, Hell-Bourg', sol: 0x4d6b33, chemin: 0x8a8a88, bord: [.12, .17, .06], brume: .0048, bancs: .45, goudron: 1, plat: 1, expo: .95, dit: 'Ancien village thermal de Salazie. Sa kaz à galerie et sa boutik sont d’Hell-Bourg ; les deux églises viennent de Salazie et de Grand-Îlet.' },
    { id: 'descente', a: 10.6, nom: 'Le balcon des remparts', sol: 0x35502a, chemin: 0x8a8a88, bord: [.09, .11, .045], brume: .0030, bancs: .7, goudron: 1, regard: -1, expo: 1, dit: 'En face, les remparts font plusieurs centaines de mètres. Après la pluie, l’eau y descend de partout.' }] },
  { nom: 'Saint-Denis', dit: 'La rue de Paris et le front de mer', suite: REPERE(22), pts: [[850, 492, 34], [925, 570, 30], [960, 680, 26], [1050, 765, 21], [1180, 792, 18], [1420, 800, 17], [1650, 800, 16], [1765, 870, 13], [1745, 990, 7], [1600, 1050, 4], [1400, 1058, 3.4], [1200, 1052, 4], [1030, 1010, 8], [880, 925, 15], [745, 845, 22], [655, 765, 27], [628, 670, 29]], zones: [
    { id: 'faubourg', a: 0, nom: 'La descente vers la ville', sol: 0x66803a, chemin: 0x8a8a88, bord: [.16, .19, .08], brume: .0026, goudron: 1, expo: 1, dit: 'Des Hauts à la côte, on descend vers la ville en quelques kilomètres, et l’air se réchauffe.' },
    { id: 'denis', a: 4.4, nom: 'Saint-Denis, la rue de Paris', sol: 0x758a4c, chemin: 0x8a8a88, bord: [.3, .29, .26], brume: .0020, goudron: 1, plat: 1, expo: 1.06, dit: 'Ancien hôtel de ville, cathédrale, villas créoles : les bâtiments sont modelés d’après les vrais. Leur ordre dans la rue est imaginé.' },
    { id: 'barachois', a: 7.6, nom: 'Le Barachois', sol: 0x7f9148, chemin: 0x8a8a88, bord: [.2, .22, .1], brume: .0019, goudron: 1, plat: 1, regard: 1, expo: 1.06, dit: 'Le front de mer de Saint-Denis : palmiers, vieux canons tournés vers le large et vent du matin.' },
    { id: 'retour', a: 11.6, nom: 'La montée du retour', sol: 0x6f8a3e, chemin: 0x8a8a88, bord: [.16, .19, .08], brume: .0026, goudron: 1, expo: 1, dit: 'La route remonte et rejoint le carrefour : on peut choisir une autre direction.' }] },
  /* le deuxième carrefour, sur la route du volcan : le Sud (Saint-Pierre, Saint-Leu, Cilaos) ou l'Est (Sainte-Rose, Sainte-Anne). La mer est au nord et à l'est de la carte. */
  { nom: 'Le Sud et Cilaos', dit: 'Saint-Pierre, Saint-Leu, puis la montée vers Cilaos', de: CARREFOUR2, av: 'volcan', suite: REPERE(39), pts: [[502, -800, 90], [560, -930, 80], [640, -1060, 66], [740, -1180, 54], [800, -1320, 40], [790, -1470, 26], [720, -1610, 14], [600, -1715, 8], [440, -1745, 6.5], [240, -1745, 6], [60, -1740, 5.5], [-60, -1775, 4], [-180, -1800, 3.2], [-300, -1795, 3.4], [-440, -1780, 4.4], [-560, -1760, 10], [-690, -1690, 23], [-740, -1560, 38], [-700, -1430, 53], [-760, -1300, 68], [-720, -1170, 83], [-600, -1080, 98], [-470, -1060, 109], [-330, -1060, 111], [-190, -1065, 111], [-70, -1060, 110], [40, -1000, 108], [85, -900, 106]], zones: [
    { id: 'descentesud', a: 0, nom: 'La descente vers le Sud', sol: 0x6f8a3e, chemin: 0x8a8a88, bord: [.16, .19, .08], brume: .0024, goudron: 1, rapide: [230, 170], expo: 1, dit: 'Du volcan à la mer, on quitte la fraîcheur des Hauts. La route s’élargit : quatre voies descendent du Tampon vers Saint-Pierre.' },
    { id: 'saintpierre', a: 8.2, nom: 'Saint-Pierre', sol: 0x7c8a4c, chemin: 0x8a8a88, bord: [.3, .29, .26], brume: .0019, goudron: 1, plat: 1, expo: 1.08, dit: 'L’hôtel de ville, l’église et le vieux magasin de pierre sont modelés d’après les vrais. Leur ordre dans la rue est imaginé.' },
    { id: 'souslevent', a: 11.2, nom: 'La côte sous le vent', sol: 0xb09c68, chemin: 0x8a8a88, bord: [.36, .31, .18], brume: .0018, goudron: 1, regard: -1, rapide: [30, 34], expo: 1.1, dit: 'Ici, la montagne arrête l’alizé : il pleut peu, le ciel est clair et l’herbe jaunit.' },
    { id: 'saintleu', a: 13.6, nom: 'Saint-Leu', sol: 0x8c9250, chemin: 0x8a8a88, bord: [.3, .28, .22], brume: .0018, goudron: 1, plat: 1, expo: 1.1, dit: 'L’église Notre-Dame-de-la-Salette et la mairie sont bâties en pierre de basalte, la roche de l’île.' },
    { id: 'cilaosroute', a: 15.9, nom: 'La route de Cilaos', sol: 0x3b5530, chemin: 0x8a8a88, bord: [.09, .11, .045], brume: .0021, bancs: .45, goudron: 1, regard: -1, vide: 1, expo: .95, dit: 'On l’appelle la route aux 400 virages. Elle monte entre la paroi et le vide jusqu’au cirque.' },
    { id: 'cilaos', a: 22.9, nom: 'Cilaos', sol: 0x4f6d35, chemin: 0x8a8a88, bord: [.2, .2, .15], brume: .0030, goudron: 1, plat: 1, expo: 1, dit: 'Le village est au fond d’un cirque, entouré de remparts. On y brode les jours, on y cultive la lentille et la vigne.' },
    { id: 'cilaosretour', a: 26.3, nom: 'La sortie du cirque', sol: 0x46632f, chemin: 0x8a8a88, bord: [.12, .15, .06], brume: .0040, goudron: 1, expo: 1, dit: 'La route quitte le village et rejoint celle du volcan.' }] },
  { nom: 'L’Est et sa lave', dit: 'La Plaine-des-Palmistes, Sainte-Rose, Saint-Benoît', de: CARREFOUR2, av: 'volcan', suite: REPERE(35.5), pts: [[565, -745, 91], [700, -815, 85], [850, -920, 80], [1010, -1040, 77], [1160, -1180, 58], [1290, -1340, 36], [1430, -1490, 28], [1600, -1590, 21], [1770, -1640, 10], [1920, -1610, 7.5], [2005, -1500, 7], [2020, -1380, 6.5], [2000, -1260, 5.5], [2010, -1150, 5.5], [2005, -1040, 6], [1992, -920, 6.5], [1985, -800, 6.5], [1985, -680, 7], [1950, -580, 9.5], [1870, -550, 14], [1795, -610, 20], [1735, -710, 27], [1620, -800, 35], [1460, -790, 46], [1300, -810, 57], [1140, -780, 68], [980, -760, 78], [820, -690, 86], [680, -612, 90]], zones: [
    { id: 'descenteest', a: 0, nom: 'La forêt de l’Est', sol: 0x3a5a2a, chemin: 0x8a8a88, bord: [.09, .12, .045], brume: .0048, goudron: 1, expo: .98, dit: 'L’Est reçoit l’alizé et beaucoup de pluie : la forêt descend presque jusqu’à la mer.' },
    { id: 'plaine', a: 2.4, nom: 'La Plaine-des-Palmistes', sol: 0x5c7a38, chemin: 0x8a8a88, bord: [.13, .17, .07], brume: .0046, goudron: 1, plat: 1, expo: .98, dit: 'À mille mètres d’altitude, l’air est frais et la brume passe souvent. Les goyaviers y poussent bien.' },
    { id: 'cannesest', a: 4.5, nom: 'Les cannes de l’Est', sol: 0x64803a, chemin: 0x8a8a88, bord: [.15, .19, .07], brume: .0028, goudron: 1, expo: 1, dit: 'Cannes, letchis et bananiers poussent dans cette terre bien arrosée.' },
    { id: 'rivest', a: 5.8, nom: 'La rivière de l’Est', sol: 0x4a6a32, chemin: 0x8a8a88, bord: [.12, .16, .06], brume: .0030, goudron: 1, expo: 1, dit: 'Le pont suspendu franchit la rivière de l’Est, entre Sainte-Anne et Sainte-Rose. Ici, sa place le long de la route est imaginée.' },
    { id: 'bourgrose', a: 8.3, nom: 'Sainte-Rose', sol: 0x587639, chemin: 0x8a8a88, bord: [.2, .2, .15], brume: .0024, goudron: 1, plat: 1, expo: 1.03, dit: 'Le bourg regarde la mer. L’église et son clocher séparé sont modelés d’après les vrais.' },
    { id: 'sainterose', a: 10.6, nom: 'Piton-Sainte-Rose', sol: 0x55713a, chemin: 0x8a8a88, bord: [.2, .2, .16], brume: .0021, goudron: 1, plat: 1, expo: 1.05, dit: 'En avril 1977, la lave a traversé le village et s’est arrêtée autour de l’église, qu’on appelle depuis Notre-Dame-des-Laves.' },
    { id: 'cotesauvage', a: 12.3, nom: 'La côte au vent', sol: 0x4d6b34, chemin: 0x8a8a88, bord: [.14, .18, .07], brume: .0022, goudron: 1, regard: 1, expo: 1.04, dit: 'Pas de lagon ici : la mer frappe la roche noire, et les ravines y tombent en cascade.' },
    { id: 'sainteanne', a: 14.6, nom: 'Sainte-Anne', sol: 0x5c793b, chemin: 0x8a8a88, bord: [.22, .22, .17], brume: .0021, goudron: 1, plat: 1, expo: 1.05, dit: 'Son église est couverte de fleurs, de pointes et de coquilles moulées à la main.' },
    { id: 'saintbenoit', a: 16.2, nom: 'Saint-Benoît', sol: 0x5f7d3c, chemin: 0x8a8a88, bord: [.22, .22, .17], brume: .0022, goudron: 1, plat: 1, expo: 1.05, dit: 'La grande ville de l’Est, là où la côte reçoit le plus de pluie. Son église, son vieux clocher et son tribunal sont modelés d’après les vrais.' },
    { id: 'retourest', a: 19.5, nom: 'La montée vers le volcan', sol: 0x5b7a36, chemin: 0x8a8a88, bord: [.13, .17, .06], brume: .0026, goudron: 1, rapide: [330, 260], expo: 1, dit: 'La route remonte et rejoint le carrefour du volcan : on peut choisir une autre direction.' }] },
  /* le troisième carrefour, au bout du littoral : Saint-Paul, puis la côte Nord. La mer est à l'ouest, puis au nord. */
  { nom: 'Saint-Paul et le Nord', dit: 'Saint-Paul, Sainte-Marie, Sainte-Suzanne, Saint-André', de: CARREFOUR3, av: 'cote', suite: REPERE(15.6), pts: [[-532, 745, 4.4], [-538, 860, 4.6], [-538, 980, 4.6], [-538, 1100, 4.6], [-508, 1200, 5], [-420, 1250, 5], [-300, 1262, 5], [-170, 1262, 5], [-40, 1260, 5.4], [90, 1262, 5.4], [220, 1262, 5.4], [340, 1256, 6], [440, 1226, 8], [505, 1150, 10.5], [522, 1040, 11.5], [522, 920, 12], [503, 810, 14], [450, 735, 16], [398, 688, 17]], zones: [
    { id: 'saintpaul', a: .7, nom: 'Saint-Paul', sol: 0x93945a, chemin: 0x8a8a88, bord: [.3, .28, .2], brume: .0018, goudron: 1, plat: 1, regard: 1, expo: 1.1, dit: 'La première ville de l’île, au fond de sa baie. Ses églises et son marché couvert sont modelés d’après les vrais. Leur ordre dans la rue est imaginé.' },
    { id: 'cotenord', a: 4.7, nom: 'La côte Nord', sol: 0x7c8d4a, chemin: 0x8a8a88, bord: [.24, .26, .14], brume: .0019, goudron: 1, expo: 1.08, dit: 'Entre la mer et les pentes, la route longe les galets noirs.' },
    { id: 'saintemarie', a: 6.3, nom: 'Sainte-Marie', sol: 0x708a42, chemin: 0x8a8a88, bord: [.26, .26, .2], brume: .0020, goudron: 1, plat: 1, expo: 1.07, dit: 'La mairie et ses galeries, l’église du bourg, La Salette et la Rivière-des-Pluies : quatre bâtiments modelés d’après les vrais.' },
    { id: 'cannesnord', a: 8.8, nom: 'Les cannes du Nord', sol: 0x7f8a44, chemin: 0x8a8a88, bord: [.2, .22, .09], brume: .0022, goudron: 1, expo: 1.05, dit: 'Autour de Bagatelle, la canne descend des pentes jusqu’à la côte.' },
    { id: 'saintesuzanne', a: 9.8, nom: 'Sainte-Suzanne', sol: 0x6f8a42, chemin: 0x8a8a88, bord: [.26, .26, .2], brume: .0020, goudron: 1, plat: 1, expo: 1.07, dit: 'Le phare de Bel-Air veille sur la côte. L’église et la mairie du bourg sont à deux pas.' },
    { id: 'letchinord', a: 12.7, nom: 'Les vergers de Saint-André', sol: 0x5e7d38, chemin: 0x8a8a88, bord: [.16, .2, .08], brume: .0026, goudron: 1, expo: 1.03, dit: 'Letchis, vanille et cannes : la terre de l’Est commence ici.' },
    { id: 'saintandre', a: 14, nom: 'Saint-André', sol: 0x668140, chemin: 0x8a8a88, bord: [.24, .23, .17], brume: .0023, goudron: 1, plat: 1, expo: 1.05, dit: 'Église et temples tamouls se côtoient. Leurs figures sculptées ne sont pas reproduites, par respect pour les fidèles et les artistes.' },
    { id: 'retournord', a: 17.2, nom: 'La montée vers les vergers', sol: 0x5f7d38, chemin: 0x8a8a88, bord: [.15, .19, .07], brume: .0028, goudron: 1, expo: 1.02, dit: 'La route quitte la plaine et rejoint les vergers des mi-pentes.' }] },
  /* la route rapide au-dessus du littoral : elle part après l'étang et arrive juste avant Saint-Paul */
  { nom: 'La route des Tamarins', dit: 'Deux chaussées, 110 km/h, jusqu’à Saint-Paul', de: CARREFOUR4, av: 'etang', suite: REPERE(7.75), pts: [[-338, -786, 12], [-385, -735, 15], [-413, -655, 19], [-424, -560, 23], [-427, -440, 26], [-426, -300, 28], [-424, -150, 29], [-423, 0, 29], [-424, 150, 28], [-428, 290, 25], [-438, 400, 20], [-462, 485, 13], [-500, 548, 7]], zones: [
    { id: 'tamarins', a: 0, nom: 'La route des Tamarins', sol: 0x9a9150, chemin: 0x8a8a88, bord: [.27, .24, .11], brume: .0016, goudron: 1, rapide: [150, 150], expo: 1.08, dit: 'Ouverte en 2009 entre Saint-Paul et l’Étang-Salé, elle passe au-dessus des plages de l’Ouest. Ici, son tracé est raccourci.' }] }];
/* les carrefours, et ce qu'on y propose : [route, flèche et nom, ce qu'on y voit] */
const CARREFOURS = [
  { i: CARREFOUR3, choix: [[0, '← Le village créole', 'boutik, cannes et vergers'], [5, '↑ Saint-Paul et le Nord', 'Sainte-Marie, Sainte-Suzanne, Saint-André']], panneau: ['← Le Village', '↑ Saint-Paul', '↑ Saint-André'] },
  { i: CARREFOUR, choix: [[0, '↑ La forêt des Hauts', 'fanjans et brume légère'], [1, '↗ Les remparts', 'brouillard, vide, Hell-Bourg'], [2, '→ Saint-Denis', 'rue de Paris, front de mer']], panneau: ['↑ La Forêt', 'Hell-Bourg', 'Saint-Denis'] },
  { i: CARREFOUR2, choix: [[0, '← La route du volcan', 'la plaine de graviers, la ravine'], [3, '↑ Le Sud et Cilaos', 'Saint-Pierre, Saint-Leu, Cilaos'], [4, '→ L’Est et sa lave', 'Plaine-des-Palmistes, Sainte-Rose, Saint-Benoît']], panneau: ['← Le Volcan', '↑ Cilaos', 'Ste-Rose →'] },
  { i: CARREFOUR4, choix: [[0, '↑ Le littoral', 'le lagon, les filaos, Ti Jean'], [6, '← La route des Tamarins', '110 km/h jusqu’à Saint-Paul']], panneau: ['← St-Paul 110', '↑ Le Lagon'] }];
const presCarrefour = (x, z, d) => CARREFOURS.some(c => Math.hypot(x - TR[c.i].x, z - TR[c.i].z) < d);
/* un raccord de carrefour : un arc de 14 m de rayon, tangent à la route qu'on quitte ou qu'on rejoint (sens : 1 au départ, -1 à l'arrivée). Un car ne tourne pas à angle vif. */
const RACCORD = 14;
function raccord(o, sens, vers) {
  const dx = o.tx * sens, dz = o.tz * sens, c = (vers[0] - o.x) * dz - (vers[1] - o.z) * dx > 0 ? 1 : -1, r = RACCORD, L = [], cx = o.x + dz * c * r, cz = o.z - dx * c * r;
  const pt = a => [cx - dz * c * r * Math.cos(a) + dx * r * Math.sin(a), cz + dx * c * r * Math.cos(a) + dz * r * Math.sin(a), o.y]; let fin = 0;
  /* on tourne jusqu'à regarder la suite de la route */
  for (let a = .05; a < 3.6; a += .02) { const p = pt(a), hx = dx * Math.cos(a) + dz * c * Math.sin(a), hz = dz * Math.cos(a) - dx * c * Math.sin(a), vx = vers[0] - p[0], vz = vers[1] - p[1]; fin = a; if ((vx * hz - vz * hx) * c <= 0 && vx * hx + vz * hz > 0) break; }
  const n = Math.max(1, Math.round(fin / .45)); for (let k = 1; k <= n; k++) L.push(pt(fin * k / n)); L.long = fin * r; return sens > 0 ? L : Object.assign(L.reverse(), { long: fin * r });
}
{ const total = [];
  for (const R0 of ROUTES) {
    const de = R0.de == null ? CARREFOUR : R0.de, J = TR[de];
    const G = TR[R0.suite], A = raccord(J, 1, R0.pts[0]), B = raccord(G, -1, R0.pts[R0.pts.length - 1]), P = [[J.x, J.z, J.y], ...A, ...R0.pts, ...B, [G.x, G.z, G.y]], c = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(p[0], p[2], p[1])), false, 'centripetal'), lg = c.getLength(), n = Math.round(lg / PASR), i0 = TR.length, t = TRONCS.length;
    const LL = c.getLengths(P.length * 80), rang = pt => pt < 1 ? pt * (A.length + 1) : pt + A.length, a = pt => LL[Math.round(rang(pt) / (P.length - 1) * P.length * 80)] / lg;
    for (let i = 0; i < n; i++) { const u = i / n, p = c.getPointAt(u), d = c.getTangentAt(u), h = Math.hypot(d.x, d.z), bout = lisse(0, .06, u) * (1 - lisse(.94, 1, u)); TR.push({ x: p.x, z: p.z, tx: d.x / h, tz: d.z / h, s: (i0 + i) * PASR, y: p.y + (Math.sin(i * .021) * .7 + Math.sin(i * .009) * 1.1) * bout, t, u, rac: u * lg < A.long + 2 || (1 - u) * lg < B.long + 2 ? 1 : 0 }); }
    TRONCS.push({ i0, n, de, suite: R0.suite, nom: R0.nom, dit: R0.dit });
    R0.zones.forEach((z, k) => total.push(Object.assign({ av: k ? undefined : ZONES.findIndex(q => q.id === (R0.av || 'jardins')), de0: i0 + a(z.a) * n, fin0: i0 + (R0.zones[k + 1] ? a(R0.zones[k + 1].a) : 1) * n }, z)));
  }
  N = TR.length; LONG = N * PASR; for (const z of ZONES) { z.debut *= N0 / N; z.fin *= N0 / N; } for (const z of total) { z.debut = z.de0 / N; z.fin = z.fin0 / N; ZONES.push(z); } ZONES[ZONES.length - 1].fin = 1.01;
  /* ce que chaque point du chemin sait de sa route : goudron ou terre, vide à droite, terrain plat de la ville */
  const hb = ZONES.find(z => z.id === 'hellbourg'), adouci = (i, f) => { let m = 0; for (let k = -4; k <= 4; k++) { const j = Math.max(TRONCS[TR[i].t || 0].i0, Math.min(TRONCS[TR[i].t || 0].i0 + TRONCS[TR[i].t || 0].n - 1, i + k * 8)); m += f(ZONES[zoneDe(TR[j].s)]) || 0; } return m / 9; };
  TR.forEach((q, i) => { q.t = q.t || 0; q.g = q.t ? adouci(i, z => z.goudron) : 0; q.p = q.t >= 1 ? adouci(i, z => z.plat) : 0; q.r = q.t ? partRapide(ZONES[zoneDe(q.s)], q.s, LONG) : 0;
    if (q.t === 1) { const T = TRONCS[1], l = (i - T.i0) * PASR, lg = T.n * PASR, h0 = hb.debut * LONG, h1 = hb.fin * LONG; q.v = lisse(90, 230, l) * (1 - lisse(lg - 270, lg - 130, l)) * (1 - .9 * lisse(h0 - 40, h0 + 30, q.s) * (1 - lisse(h1 - 30, h1 + 40, q.s))); }
    else { const z = q.t > 2 && ZONES[zoneDe(q.s)]; q.v = z && z.vide ? lisse(150, 320, q.s - z.debut * LONG) * (1 - lisse(-170, -40, q.s - z.fin * LONG)) : 0; } });
}
const dansRapide = emprise(TR), RAL = []; /* le terrain des routes rapides ; les passages piétons et ralentisseurs, posés plus bas */
const suiv = i => { const T = TRONCS[TR[i].t]; return i + 1 < T.i0 + T.n ? i + 1 : T.suite; };
/* k points plus loin, en suivant la direction choisie au carrefour (0 : tout droit) */
function plusLoin(i, k, choix) {
  let T = TRONCS[TR[i].t];
  for (let tour = 0; k > 0 && tour < 9; tour++) {
    if (T === TRONCS[0] && choix > 0 && i <= TRONCS[choix].de && i + k > TRONCS[choix].de) { k -= TRONCS[choix].de - i; T = TRONCS[choix]; i = T.i0; continue; }
    if (i + k < T.i0 + T.n) return i + k; k -= T.i0 + T.n - i; i = T.suite; T = TRONCS[0];
  }
  return i;
}
/* où rouler sur la chaussée : à droite sur une route à deux voies (goudron, ligne au milieu), au milieu sur un chemin à une seule voie et dans les carrefours.
   Rend l'écart à la ligne du milieu, en mètres : négatif à droite, dans le sens du tour. Ceux d'en face roulent du côté opposé. */
const VOIE = 1.3;
function voieDe(i) { const q = TR[i]; if (!q.t || q.g < .3) return 0; if (q.r > 0) return -lerp(VOIE, 1.55, q.r); const T = TRONCS[q.t], m = (i - T.i0) * PASR, l = T.n * PASR; return -VOIE * lisse(.35, .9, q.g) * lisse(8, 48, m) * (1 - lisse(l - 48, l - 8, m)); }
/* la voie de ceux d'en face : à gauche ; sur la route rapide, l'autre chaussée */
const faceDe = i => lerp(-voieDe(i), RAPIDE.face, TR[i].r || 0);
/* la distance en mètres jusqu'à un point, par le chemin choisi */
function parLa(i, but, choix) {
  let T = TRONCS[TR[i].t], m = 0;
  for (let tour = 0; tour < 5; tour++) {
    const coupe = T === TRONCS[0] && choix > 0 && i <= TRONCS[choix].de, bout = coupe ? TRONCS[choix].de : T.i0 + T.n;
    if (but >= i && but < bout) return m + (but - i) * PASR;
    m += (bout - i) * PASR; if (coupe) { T = TRONCS[choix]; i = T.i0; } else { i = T.suite; T = TRONCS[0]; }
  }
  return Infinity;
}
const CASE = 4, grille = new Map(), cle = (i, j) => i + ',' + j;
TR.forEach((q, i) => { const k = cle(Math.floor(q.x / CASE), Math.floor(q.z / CASE)); (grille.get(k) || grille.set(k, []).get(k)).push(i); });
/* le point du chemin le plus proche (à moins de 8 m), avec la distance signée : d > 0 à gauche */
function pres(x, z, seul, sauf) {
  const ci = Math.floor(x / CASE), cj = Math.floor(z / CASE); let m = 64, b = -1;
  for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const L = grille.get(cle(ci + a, cj + c)); if (L) for (const i of L) { if ((seul != null && TR[i].t !== seul) || TR[i].t === sauf) continue; const d = (TR[i].x - x) ** 2 + (TR[i].z - z) ** 2; if (d < m) { m = d; b = i; } } }
  if (b < 0) return null; const q = TR[b], dx = x - q.x, dz = z - q.z;
  /* la hauteur suit la pente entre deux points de la route : avec celle du point le plus proche, une côte devenait un escalier de 6 à 12 cm sous les roues */
  const ds = dx * q.tx + dz * q.tz, v = TR[ds > 0 ? b + 1 : b - 1], y = v && v.t === q.t && Math.abs(v.s - q.s) < PASR * 2 ? q.y + (v.y - q.y) * Math.min(1, Math.abs(ds) / (Math.abs(v.s - q.s) || 1)) : q.y;
  return { i: b, t: q.t, s: Math.max(TRONCS[q.t].i0 * PASR, q.s + ds), d: dx * q.tz - dz * q.tx, y };
}
const KAZ = [{ s: milieu('cote', 0.45), f: 'kaz-paillote', qui: 'Ti Jean, au bord du lagon' }, { s: milieu('village', 0.55), f: 'kaz-villa', qui: 'Madame Fontaine, au village' }, { s: milieu('canne', 0.5), f: 'kaz-pignon', qui: 'Mamie Rose, dans les cannes' }, { s: milieu('verger', 0.5), f: 'kaz-bois', qui: 'Tati Marie, aux vergers' }, { s: milieu('jardins', 0.55), f: 'kaz-etage', qui: 'Monsieur Hoarau, aux jardins' }, { s: milieu('hauts', 0.5), f: 'kaz-lambrequins', qui: 'Tonton Paul, dans les Hauts' }, { s: milieu('paturages', 0.5), f: 'kaz-pavillon', qui: 'La famille Payet, aux pâturages' }, { s: milieu('volcan', 0.45), f: 'kaz-tapenac', qui: 'Gardien Luc, au volcan' }, { s: milieu('etang', 0.5), f: 'kaz-tomi', qui: 'Gramoun Léon, près de l’étang' }, { s: milieu('hellbourg', .55), f: 'kaz-lambrequins', qui: 'Mamzel Aurore, à Hell-Bourg' }, { s: milieu('denis', .93), f: 'kaz-etage', qui: 'Tonton Guy, à Saint-Denis' }, { s: milieu('saintpierre', .88), f: 'kaz-etage', qui: 'Madame Técher, à Saint-Pierre' }, { s: milieu('saintleu', .86), f: 'kaz-tomi', qui: 'Tantine Marcelle, à Saint-Leu' }, { s: milieu('cilaos', .28), f: 'kaz-lambrequins', qui: 'Mamie Zélie, brodeuse à Cilaos' }, { s: milieu('sainteanne', .2), f: 'kaz-pignon', qui: 'Dada Émile, à Sainte-Anne' }, { s: milieu('plaine', .84), f: 'kaz-pavillon', qui: 'Mamie Lucette, à La Plaine-des-Palmistes' }, { s: milieu('saintbenoit', .5), f: 'kaz-ecran', qui: 'Tonton Régis, à Saint-Benoît' }, { s: milieu('saintpaul', .18), f: 'kaz-paillote', qui: 'Madame Boyer, à Saint-Paul' }, { s: milieu('saintemarie', .5), f: 'kaz-bois', qui: 'Tati Nadège, à Sainte-Marie' }, { s: milieu('saintandre', .62), f: 'kaz-lambrequins', qui: 'Papa Sinaman, à Saint-André' }];
KAZ.forEach(k => { const i = Math.round(k.s * N) % N, q = TR[i]; k.s0 = q.s; k.i0 = i; k.fiche = [ZONES[zoneDe(q.s)].nom, ZONES[zoneDe(q.s)].dit]; k.porte = [q.x + q.tz * 2.7, q.z - q.tx * 2.7]; const r = k.f === 'kaz-villa' ? 22 : 17; k.x = q.x + q.tz * r; k.z = q.z - q.tx * r; k.cap = Math.atan2(q.x - k.x, q.z - k.z); k.sy = q.y; });
/* le village : des kaz de part et d'autre du chemin, devant lesquelles on passe */
const DECOR = [[.14, 1, 'kaz-bois'], [.2, -1, 'kaz-pignon'], [.32, -1, 'kaz-etage'], [.36, 1, 'kaz-ecran'], [.46, -1, 'kaz-pavillon'], [.66, 1, 'kaz-tapenac'], [.7, -1, 'kaz-lambrequins'], [.86, 1, 'kaz-tomi']].map(([k, c, f]) => { const q = TR[Math.round(milieu('village', k) * N) % N], x = q.x + q.tz * 13 * c, z = q.z - q.tx * 13 * c; return { f, x, z, sy: q.y, cap: Math.atan2(q.x - x, q.z - z), decor: true }; });
for (const [zid, k, c, f, d] of [['hellbourg', .12, 1, 'kaz-tomi', 15], ['hellbourg', .42, -1, 'kaz-bois', 15], ['hellbourg', .82, -1, 'kaz-tapenac', 15], ['denis', .06, 1, 'kaz-etage', 14], ['denis', .1, -1, 'kaz-ecran', 14], ['faubourg', .55, 1, 'kaz-pignon', 13], ['retour', .5, 1, 'kaz-bois', 13], ['descentesud', .6, 1, 'kaz-pignon', 15], ['saintpierre', .08, 1, 'kaz-etage', 15], ['saintpierre', .1, -1, 'kaz-ecran', 15], ['saintpierre', .6, -1, 'kaz-tomi', 15], ['saintpierre', .68, 1, 'kaz-pavillon', 15], ['saintleu', .08, -1, 'kaz-paillote', 15], ['cilaos', .16, -1, 'kaz-tapenac', 15], ['cilaos', .42, -1, 'kaz-bois', 15], ['cilaos', .72, -1, 'kaz-pavillon', 15], ['cilaos', .8, 1, 'kaz-ecran', 15], ['cannesest', .5, 1, 'kaz-bois', 15], ['sainterose', .14, 1, 'kaz-paillote', 15], ['sainterose', .86, 1, 'kaz-pignon', 15], ['sainteanne', .85, 1, 'kaz-etage', 15], ['plaine', .12, 1, 'kaz-tapenac', 15], ['plaine', .14, -1, 'kaz-bois', 15], ['plaine', .5, -1, 'kaz-lambrequins', 15], ['plaine', .62, 1, 'kaz-tomi', 15], ['bourgrose', .2, -1, 'kaz-tomi', 15], ['bourgrose', .3, 1, 'kaz-bois', 15], ['bourgrose', .62, -1, 'kaz-ecran', 15], ['bourgrose', .66, 1, 'kaz-paillote', 15], ['saintbenoit', .22, 1, 'kaz-tapenac', 15], ['saintbenoit', .68, -1, 'kaz-pignon', 15], ['saintbenoit', .74, 1, 'kaz-tomi', 15], ['saintpaul', .92, 1, 'kaz-etage', 15], ['saintemarie', .24, -1, 'kaz-tomi', 14], ['saintemarie', .56, -1, 'kaz-paillote', 14], ['saintemarie', .86, 1, 'kaz-pavillon', 15], ['saintesuzanne', .1, 1, 'kaz-pignon', 15], ['saintesuzanne', .3, -1, 'kaz-tapenac', 14], ['saintesuzanne', .44, 1, 'kaz-ecran', 15], ['saintesuzanne', .84, 1, 'kaz-bois', 15], ['saintandre', .12, -1, 'kaz-tomi', 15], ['saintandre', .68, -1, 'kaz-pignon', 15], ['saintandre', .8, 1, 'kaz-etage', 15], ['cannesnord', .5, 1, 'kaz-tapenac', 15], ['letchinord', .5, 1, 'kaz-bois', 15]].filter(e => !VILLES[e[0]])) { const q = TR[Math.floor(milieu(zid, k) * N) % N]; if (q.r > 0) continue; const x = q.x + q.tz * d * c, z = q.z - q.tx * d * c; DECOR.push({ f, x, z, sy: q.y, cap: Math.atan2(q.x - x, q.z - z), decor: true }); }
/* Saint-Denis : [modèle, place en mètres depuis le début de la rue, côté, recul depuis le bord du trottoir]. Modèles de Papang, l'île d'aujourd'hui (relevés laser de l'IGN et photos), façade vers la rue. */
const NOUVELLES = { saintpierre: [['magasin-saint-pierre', 112, -1, 1, 17.8, -14.7, .5], ['hotel-de-ville-saint-pierre', 180, 1, 5, 51.6, -11.7, -.1], ['eglise-saint-pierre', 250, -1, 5, 23.2, -40.6, 1.5], ['eglise-bon-pere', 318, 1, 5, 24.4, -37.8, 2.6, .5]],
  saintleu: [['eglise-saint-leu', 74, 1, 6, 26.4, -45.6, 1.7], ['mairie-saint-leu', 122, -1, 2, 17.6, -12.7, .5], ['magasin-saint-leu', 160, 1, 1, 21.4, -21.6, .8], ['marche-saint-leu', 188, -1, 2, 20, -16.4, 3]], cilaos: [['chapelle-saint-christophe', 48, 1, 6, 12.2, -24, .5], ['maison-tourisme-cilaos', 128, -1, 5, 30.4, -16.5, .1], ['eglise-cilaos', 232, 1, 15, 32, -42.5, 1.1], ['eglise-bernadette', 292, 1, 6, 15.8, -28, 2.4]],
  sainterose: [['notre-dame-des-laves', 108, -1, 9, 18, -37.7, 3.8, 2.13], ['coulee-1977', 108, -1, 3.3, 42, -30, 9.5, 2.08]], sainteanne: [['eglise-sainte-anne', 98, -1, 12, 39, -38.6, 3.6]],
  bourgrose: [['clocher-sainte-rose', 112, -1, 4, 4.6, -4, .6], ['eglise-sainte-rose', 130, -1, 7, 15, -33.9, 1.8, .4]],
  saintbenoit: [['clocher-saint-benoit', 84, -1, 5, 6, -6.6, .4], ['eglise-saint-benoit', 112, -1, 8, 23.4, -50.7, 2.2, .6], ['tribunal-saint-benoit', 172, -1, 4, 20.2, -20.5, .8]],
  plaine: [['eglise-plaine-des-palmistes', 96, 1, 6, 27, -27.8, 1.1], ['mairie-plaine-des-palmistes', 128, -1, 6, 31.4, -9.4, 2.6], ['clocher-plaine-des-palmistes', 124, 1, 5, 10.4, -9.1, .8], ['chapelle-plaine-des-palmistes', 184, 1, 5, 19, -21, 2.8]],
  hellbourg: [['kaz-galerie-hell-bourg', 86, -1, 2, 9.8, -10.8, .4], ['boutique-hell-bourg', 104, -1, 2, 13.2, -10.7, .7], ['eglise-salazie', 172, 1, 6, 23, -31.5, 2.2], ['eglise-grand-ilet', 296, 1, 5, 14.4, -32.4, 2.9]],
  saintpaul: [['eglise-saint-paul', 178, 1, 5, 48.4, -45.4, 3.5], ['eglise-saint-joseph-saint-paul', 236, 1, 5, 14, -34.8, .3, .5], ['marche-couvert-saint-paul', 284, 1, 2, 36.4, -33, .7], ['eglise-saint-gilles', 346, 1, 6, 35.2, -51.7, 1.4, .3]],
  saintemarie: [['eglise-sainte-marie', 78, 1, 5, 21, -40.2, 3.1], ['chapelle-la-salette', 104, -1, 4, 9.8, -20, 1.3], ['mairie-sainte-marie', 122, 1, 3, 19.4, -13.7, 1.1], ['eglise-riviere-des-pluies', 206, 1, 6, 36.2, -42.8, .5]],
  saintesuzanne: [['eglise-sainte-suzanne', 80, 1, 5, 29, -41.4, 1.5, .3], ['mairie-sainte-suzanne', 122, 1, 3, 19, -10.9, 1.2], ['phare-bel-air', 176, -1, 6, 14, -20, .4], ['eglise-bagatelle', 232, 1, 8, 38.8, -22.1, .1, .3]],
  saintandre: [['mairie-saint-andre', 74, 1, 4, 54.2, -21.1, .8], ['eglise-saint-andre', 96, -1, 7, 26.8, -62.8, 1.6], ['temple-colosse', 142, 1, 5, 9.4, -44.1, .5], ['temple-petit-bazar', 180, -1, 5, 28, -27.1, .3]] };
const VILLE = [['villa-deramond-loin', 105, 1, 0, 27.1, -18.7, 29.4], ['maison-carrere', 118, -1, 0, 24.7, -20.1, 16.2], ['villa-departement', 160, 1, 0, 47.5, -19.9, 28.3], ['boisvilliers-loin', 162, -1, 0, 25, -18.9, 11.6], ['villa-repiquet-loin', 215, 1, 0, 41.1, -27.3, 10.2], ['villa-general-loin', 210, -1, 0, 25, -18.7, 12.7], ['musee-dierx-loin', 270, 1, 0, 43, -24.1, 13.8], ['cathedrale', 280, -1, 9, 40.3, -30.3, 35.7], ['fontaine-cathedrale', 316, -1, 3, 12, -6, 6], ['colonne-victoire', 352, -1, 3, 9.2, -4.6, 4.6], ['hotel-de-ville', 350, 1, 4, 41.3, -19.2, 22.1], ['prefecture', 455, 1, 4, 79.8, -25.6, 30.9], ['grand-marche-loin', 420, -1, 1, 72, -41.8, 2], ['minaret', 505, -1, 1, 38.7, -42, 2.3], ['delivrance', 540, 1, 3, 21.2, -26.6, 24.9]].map(([f, m, c, r, l, z0, z1]) => {
  const q = TR[Math.floor(zoneId('denis').debut * N + m / PASR)], d = 6.1 + r + z1, x = q.x + q.tz * d * c, z = q.z - q.tx * d * c; return { f, x, z, y: q.y, cap: Math.atan2(q.x - x, q.z - z), l: l / 2, z0, z1, lisse: r };
});
/* les monuments des autres villes : jeux/monuments-labo/, version de loin d'abord, version de près quand on arrive */
for (const zid in NOUVELLES) for (const [f, m, c, r, l, z0, z1, dy] of NOUVELLES[zid]) { const q = TR[Math.floor(zoneId(zid).debut * N + m / PASR)], d = 6.1 + r + z1, x = q.x + q.tz * d * c, z = q.z - q.tx * d * c; VILLE.push({ f, x, z, y: q.y + (dy || 0), cap: Math.atan2(q.x - x, q.z - z), l: l / 2, z0, z1, lisse: r, labo: 1, m: null }); }
/* le pont suspendu de la rivière de l'Est : à côté de la route, par-dessus une ravine */
const PONT = (() => { const a = Math.floor(zoneId('rivest').debut * N + 95 / PASR), A = TR[a], B = TR[a + Math.round(155 / PASR)], l = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / l, uz = (B.z - A.z) / l; let y = -9; for (let i = a - 40; i < a + 160 / PASR; i += 10) y = Math.max(y, TR[i].y); return { x: A.x - uz * 34, z: A.z + ux * 34, y: y + 4, ux, uz }; })();
VILLE.push({ f: 'pont-riviere-est', x: PONT.x, z: PONT.z, y: PONT.y, cap: Math.atan2(-PONT.ux, -PONT.uz), l: 4.8, z0: -201, z1: 47, lisse: 0, labo: 1, m: null, pont: 1 });
const COULEE = VILLE.find(b => b.f === 'coulee-1977');
/* la langue de lave de 1977 : elle descend de la montagne et entoure l'église (0 à 1) */
const surLave = (x, z) => { const dx = x - COULEE.x, dz = z - COULEE.z, a = Math.cos(COULEE.cap), e = Math.sin(COULEE.cap), u = dx * a - dz * e, v = dx * e + dz * a, w = 27 + Math.sin(v * .09) * 7 + Math.sin(v * .031) * 9; return (1 - lisse(w - 5, w + 4, Math.abs(u))) * (1 - lisse(9, 15, v)) * lisse(-260, -210, v); };
/* à l'intérieur d'un terrain bâti (avec une marge) ? rend le point du bord le plus proche */
const PROCHE = new Map(), CV = 40; /* les bâtiments rangés par carrés de 40 m : on ne regarde que les voisins */
function ranger(b) { b.l = Math.max(-b.u0, b.u1); const r = Math.hypot(b.l, Math.max(Math.abs(b.z0), Math.abs(b.z1))) + 7; for (let i = Math.floor((b.x - r) / CV); i <= (b.x + r) / CV; i++) for (let j = Math.floor((b.z - r) / CV); j <= (b.z + r) / CV; j++) { const k = i + ',' + j; (PROCHE.get(k) || PROCHE.set(k, []).get(k)).push(b); } }
function dansVille(x, z, marge) { for (const b of PROCHE.get(Math.floor(x / CV) + ',' + Math.floor(z / CV)) || []) { const dx = x - b.x, dz = z - b.z, a = Math.cos(b.cap), e = Math.sin(b.cap), u = dx * a - dz * e, v = dx * e + dz * a; if (Math.abs(u) < b.l + marge && v > b.z0 - marge && v < b.z1 + marge) { const pu = borne(u, -b.l, b.l), pv = borne(v, b.z0, b.z1); return { x: b.x + pu * a + pv * e, z: b.z - pu * e + pv * a }; } } return null; }
/* pas de grand arbre entre un monument et la route */
const devantMonument = (x, z) => VILLE.some(b => { if (!b.labo) return false; if (b.pont) return Math.abs((x - b.x) * Math.cos(b.cap) - (z - b.z) * Math.sin(b.cap)) < 42 && Math.abs((x - b.x) * PONT.ux + (z - b.z) * PONT.uz - 75) < 100; const dx = x - b.x, dz = z - b.z, a = Math.cos(b.cap), e = Math.sin(b.cap), u = dx * a - dz * e, v = dx * e + dz * a; return Math.abs(u) < b.l + 9 && v > -14 && v < b.z1 + b.lisse + 7; });
const MAISONS = KAZ.concat(DECOR);
/* les cascades : le chemin est imaginé, chaque chute s'inspire d'une vraie cascade de l'île, nommée dans sa fiche */
const routeLibre = (q, c) => [14, 22, 32, 44].every(d => [-18, 0, 18].every(e => !pres(q.x + q.tz * d * c + q.tx * e, q.z - q.tx * d * c + q.tz * e)));
const CASCADES = [['canne', .72, 22, 'Au milieu des cannes', 'À Sainte-Suzanne, la cascade Niagara tombe elle aussi près des champs de cannes.', 1], ['jardins', .82, 26, 'Les grands voiles', 'À Salazie, le Voile de la Mariée se voit depuis la route : plusieurs filets d’eau sortent du rempart.', 3], ['hauts', .3, 24, 'L’eau au bord de la route', 'Sur la route de Salazie, la cascade « Pisse en l’air » jaillit tout près de la chaussée.', 1], ['hauts', .88, 20, 'La chute des Hauts', 'Sur la route de Salazie, des cascades ruissellent le long des remparts couverts de verdure.', 2], ['ravine', .5, 25, 'La cascade du radier', 'Un radier est une dalle de béton en travers de la ravine. Quand l’eau monte et le recouvre, on ne traverse jamais.', 1], ['remparts', .3, 44, 'La cascade du brouillard', 'Aux abords de Salazie, des dizaines de cascades ruissellent le long des remparts pendant la saison des pluies.', 1], ['remparts', .66, 48, 'Le rideau du rempart', 'L’eau traverse les coulées anciennes et ressort au milieu de la paroi.', 3], ['descente', .34, 42, 'La chute du balcon', 'D’un côté la paroi, de l’autre le vide : on roule doucement.', 2], ['descente', .72, 36, 'La dernière cascade', 'Plus bas, l’eau rejoint la rivière puis la mer.', 1], ['cilaosroute', .42, 44, 'L’eau du rempart', 'Après la pluie, les remparts des cirques se couvrent de filets d’eau.', 2], ['cotesauvage', .5, 24, 'Les chutes de la côte au vent', 'À Sainte-Rose, l’Anse des Cascades réunit plusieurs chutes tout près de la mer.', 3, -1]].map(([zid, k, H, nom, dit, filets, cc]) => {
  const q = TR[Math.round(milieu(zid, k) * N) % N]; let c = q.tz >= 0 ? 1 : -1; if (!routeLibre(q, c) && routeLibre(q, -c)) c = -c; if (q.t === 1 || q.v > .3) c = 1; if (cc) c = cc;
  return { q, c, H, nom, dit, filets, nx: q.tz * c, nz: -q.tx * c, pied: [q.x + q.tz * 10.5 * c, q.z - q.tx * 10.5 * c] };
});
/* les monuments qu'on regarde en arrivant : la vue se tourne un peu vers eux, comme vers les cascades */
const VUES = CASCADES.concat(VILLE.filter(b => /eglise-|temple|phare|chapelle|marche|hotel-de-ville|notre-dame|cathedrale$|mairie|magasin/.test(b.f) && !/fontaine/.test(b.f)).map(b => { const nx = -Math.sin(b.cap), nz = -Math.cos(b.cap); let q = null, m = 1e12; for (let i = 0; i < N; i += 3) { const d = (TR[i].x - b.x) ** 2 + (TR[i].z - b.z) ** 2; if (d < m) { m = d; q = TR[i]; } } return { q, nx, nz, pied: [b.x - nx * b.z1, b.z - nz * b.z1], H: { 'eglise-cilaos': 19, 'eglise-sainte-anne': 18, cathedrale: 14 }[b.f] || 13, de: -78, a: -4, f: .58, mon: 1 }; }), [-6, 70].map(t => { const x = PONT.x + PONT.ux * t, z = PONT.z + PONT.uz * t; let q = null, m = 1e12; for (let i = 0; i < N; i += 3) { const d = (TR[i].x - x) ** 2 + (TR[i].z - z) ** 2; if (d < m) { m = d; q = TR[i]; } } return { q, nx: -PONT.uz, nz: PONT.ux, pied: [x, z], H: 14, de: -78, a: -4, f: .62, mon: 1 }; }));
const dansSite = (x, z) => CASCADES.some(k => { const dx = x - k.q.x, dz = z - k.q.z, p = dx * k.nx + dz * k.nz, l = dx * k.q.tx + dz * k.q.tz; return p > 3 && p < 32 && Math.abs(l) < 17; });
const sud = x => 1318 - 230 * lisse(590, 800, x) + Math.sin(x * .019) * 6; /* la côte Nord, puis le rivage du Barachois */
const rivN = x => -1838 + Math.sin(x * .019) * 6, rivE = z => 2066 + Math.sin(z * .019) * 6; /* la côte de Saint-Pierre et Saint-Leu ; la côte de l'Est (jusqu'à la hauteur des remparts) */
/* dans la mer, ou à moins de m mètres du bord ? */
const enMer = (x, z, m) => (x < -557 + m && z > -940) || (z > 1030 && z > sud(x) - m) || z < rivN(x) + m || (x > rivE(z) - m && z < -480);
/* les vendeurs de bord de route : hors des carrefours, des maisons et des monuments, sur un bout de route droit */
const STANDS = placerStands({ TR, N, PASR, milieu, gene: (x, z) => { const p = pres(x, z); return (p && Math.abs(p.d) < 3.9) || enMer(x, z, 9) || dansSite(x, z) || dansRapide(x, z, 3) || presCarrefour(x, z, 42) || MAISONS.some(k => Math.hypot(x - k.x, z - k.z) < 19) || GUES.some(g => Math.hypot(x - g.x, z - g.z) < 20) || VILLE.some(b => { const dx = x - b.x, dz = z - b.z, a = Math.cos(b.cap), e = Math.sin(b.cap), u = dx * a - dz * e, v = dx * e + dz * a; return Math.abs(u) < b.l + 5 && v > b.z0 - 4 && v < b.z1 + 6; }) || (x > 1650 && z < -1200 && surLave(x, z) > .05); } });
for (const b of STANDS) { const nx = -Math.sin(b.cap), nz = -Math.cos(b.cap); VUES.push({ q: TR[b.i], nx, nz, pied: [b.x - nx * b.z1, b.z - nz * b.z1], H: 6, de: -48, a: 1, f: .62, mon: 1 }); }
/* le relief du tour : une grille tous les 6 m ; elle suit la route près d'elle, monte en remparts vers le centre, descend dans la mer à l'ouest */
const G0 = -1098, GZ0 = -2100, PAS = 6, NG = Math.round((2202 + 1098) / PAS) + 1, NGZ = Math.round((1452 - GZ0) / PAS) + 1, REL = new Float32Array(NG * NGZ), ZG = new Uint8Array(NG * NGZ), DG = new Float32Array(NG * NGZ);
{ const E = [], NT = TRONCS.length; for (let i = 0; i < N; i += 18) E.push(TR[i]); const m3 = new Float64Array(NT), b3 = new Array(NT).fill(null);
  /* la hauteur moyenne des routes, lissée : calculée tous les 24 m */
  const GK = 4, NA = Math.ceil((NG - 1) / GK) + 1, NB2 = Math.ceil((NGZ - 1) / GK) + 1, MOY = new Float32Array(NA * NB2), EX = Float64Array.from(E, q => q.x), EZ = Float64Array.from(E, q => q.z), EY = Float64Array.from(E, q => q.y);
  for (let j = 0; j < NB2; j++) for (let i = 0; i < NA; i++) { const x = G0 + i * GK * PAS, z = GZ0 + j * GK * PAS; let sy = 0, sw = 0; for (let k = 0; k < E.length; k++) { const d = (EX[k] - x) ** 2 + (EZ[k] - z) ** 2, w = 1 / (d * d + 400); sw += w; sy += w * EY[k]; } MOY[j * NA + i] = sy / sw; }
  const moy = (i, j) => { const a = i / GK, b = j / GK, i0 = Math.min(NA - 2, Math.floor(a)), j0 = Math.min(NB2 - 2, Math.floor(b)), u = a - i0, v = b - j0, k = j0 * NA + i0; return (MOY[k] * (1 - u) + MOY[k + 1] * u) * (1 - v) + (MOY[k + NA] * (1 - u) + MOY[k + NA + 1] * u) * v; };
  /* par carrés de 48 m, on ne garde que les points de route qui peuvent être les plus proches, route par route */
  const CA = 8, lots = E.reduce((L, q) => { L[q.t].push(q); return L; }, TRONCS.map(() => []));
  for (let bj = 0; bj < NGZ; bj += CA) for (let bi = 0; bi < NG; bi += CA) {
  const cx = G0 + (bi + CA / 2) * PAS, cz = GZ0 + (bj + CA / 2) * PAS, F = lots.map(L => { let m = 1e12; for (const q of L) m = Math.min(m, (q.x - cx) ** 2 + (q.z - cz) ** 2); const lim = (Math.sqrt(m) + CA * PAS * 1.42 + 1) ** 2; return L.filter(q => (q.x - cx) ** 2 + (q.z - cz) ** 2 <= lim); });
  for (let j = bj; j < Math.min(NGZ, bj + CA); j++) for (let i = bi; i < Math.min(NG, bi + CA); i++) {
    const x = G0 + i * PAS, z = GZ0 + j * PAS; let m = 1e12, b = null; for (let t = 0; t < NT; t++) { m3[t] = 1e12; for (const q of F[t]) { const d = (q.x - x) ** 2 + (q.z - z) ** 2; if (d < m3[t]) { m3[t] = d; b3[t] = q; if (d < m) { m = d; b = q; } } } }
    const autres = t => { let v = 1e12; for (let k = 0; k < NT; k++) if (k !== t && m3[k] < v) v = m3[k]; return Math.sqrt(v); };
    const d = Math.sqrt(m), k = lisse(7, 60, d); let h = lerp(b.y, moy(i, j), k);
    h += (Math.sin(x * .021) * Math.cos(z * .017) * 5 + Math.sin(x * .061 + z * .047) * 2) * lisse(14, 90, d);
    const rm = Math.hypot(x, z + 30), mas = Math.max(0, 1 - rm / 360); if (mas > 0) { const a = Math.atan2(z + 30, x), pli = 1 - Math.abs(Math.sin(a * 17 + Math.sin(a * 5) * 2)); h += (Math.pow(mas, .7) * 190 - pli * 34 * Math.min(1, mas * 3)) * lisse(16, 120, d); }
    const rv = Math.hypot(x - 250, z + 610); if (rv < 190) h += Math.pow(1 - rv / 190, 1.25) * 110 * lisse(14, 70, d);
    /* les montagnes derrière les nouvelles villes : le rempart au nord de Cilaos, les pentes de l'Est */
    for (const [px, pz, R0, H0] of [[-150, -1440, 330, 150], [1560, -1190, 330, 120], [1180, -1560, 260, 70], [-150, 985, 195, 62], [210, 985, 195, 55]]) { const e = Math.hypot(x - px, z - pz); if (e < R0) { const a = Math.atan2(z - pz, x - px), pli = 1 - Math.abs(Math.sin(a * 13 + Math.sin(a * 4) * 2)), f = 1 - e / R0; h += (Math.pow(f, .85) * H0 - pli * H0 * .2 * Math.min(1, f * 3)) * lisse(22, 130, d); } }
    const bord = -557 + Math.sin(z * .019) * 7; if (x < bord + 14) h = lerp(h, -4, lisse(bord + 14, bord - 18, x) * lisse(-1010, -930, z));
    /* la route des remparts et celle de Cilaos : à gauche la paroi, à droite le vide, et tout au fond le rempart d'en face */
    for (const t of [1, 3]) {
      const dR = Math.sqrt(m3[t]), w = lisse(-20, 80, autres(t) - dR), q = b3[t];
      if (w > 0 && q.v > 0) {
        const cote = (x - q.x) * q.tz - (z - q.z) * q.tx, pli = 1 - Math.abs(Math.sin(x * .031 + Math.sin(z * .021) * 2.2)), pli2 = 1 - Math.abs(Math.sin(z * .043 + Math.sin(x * .03) * 1.8)); let hR;
        if (cote > 0) hR = q.y + (44 + pli * 10) * lisse(13, 27, dR) + (55 + pli2 * 26) * lisse(26, 150, dR);
        else { const creux = Math.min(q.y - 5, 92); hR = q.y - creux * (.72 * lisse(5, 26, dR) + .28 * lisse(26, 90, dR)) + (pli * 9 - 4) * lisse(20, 60, dR); hR = lerp(hR, q.y + 55 + pli * 42 + pli2 * 30, Math.pow(lisse(165, 262, dR), 1.35)); }
        h = lerp(h, hR, w * q.v);
      }
    }
    for (let t = 1; t < NT; t++) { const dV = Math.sqrt(m3[t]), v = b3[t], wv = lisse(-20, 50, autres(t) - dV); if (wv > 0 && v.p > 0) h = lerp(h, v.y - .06, wv * v.p * (1 - lisse(...(t === 2 ? [85, 150] : [62, 130]), dV))); if (wv > 0 && v.r > 0) h = lerp(h, v.y - .06, Math.min(1, v.r * 3) * (1 - lisse(25, 56, dV))); }
    if (z > 640 && x < bord + 14) h = lerp(h, -4, lisse(bord + 14, bord - 18, x) * lisse(640, 700, z)); else if (z > 780 && x < 600 && z < 1280) h = Math.max(h, 2);
    if (z > 1040 && z > sud(x) - 16) h = lerp(h, -5, lisse(sud(x) - 13, sud(x) + 16, z));
    if (z < rivN(x) + 16) h = lerp(h, -5, lisse(rivN(x) + 13, rivN(x) - 16, z));
    if (x > rivE(z) - 16) h = lerp(h, -5, lisse(rivE(z) - 13, rivE(z) + 16, x) * lisse(-400, -490, z));
    for (const k of CASCADES) { const dx = x - k.q.x, dz = z - k.q.z, p = dx * k.nx + dz * k.nz, l = Math.abs(dx * k.q.tx + dz * k.q.tz); if (p > 0 && p < 66 && l < 34 && d > 3) h = lerp(h, k.q.y + k.H * lisse(13, 24, p), (1 - lisse(14, 32, l)) * (1 - lisse(42, 66, p))); }
    for (const k of MAISONS) { const e = Math.hypot(x - k.x, z - k.z); if (e < 26 && d > 6) h = lerp(h, k.sy, 1 - lisse(14, 26, e)); } /* un terrain plat sous chaque maison */
    for (const b of VILLE) if (b.labo && !b.pont && !/coulee|laves/.test(b.f)) { const dx = x - b.x, dz = z - b.z, a = Math.cos(b.cap), e = Math.sin(b.cap), u = dx * a - dz * e, v = dx * e + dz * a, ec = Math.hypot(Math.max(0, Math.abs(u) - b.l), Math.max(0, v - b.z1, b.z0 - v)); if (ec < 16 && d > 5) h = lerp(h, b.y - .06, 1 - lisse(3, 16, ec)); } /* un terrain plat sous chaque monument */
    for (const b of STANDS) { const dx = x - b.x, dz = z - b.z; if (dx * dx + dz * dz > 400) continue; const a = Math.cos(b.cap), e = Math.sin(b.cap), u = dx * a - dz * e, v = dx * e + dz * a, ec = Math.hypot(Math.max(0, b.u0 - u, u - b.u1), Math.max(0, v - b.z1, b.z0 - v)); if (ec < 13 && d > 3) h = lerp(h, b.y - .05, 1 - lisse(5, 13, ec)); } /* une place plate sous chaque vendeur */
    { const dx = x - PONT.x, dz = z - PONT.z, t = dx * PONT.ux + dz * PONT.uz, e = dx * PONT.uz - dz * PONT.ux; /* e > 0 : du côté de la route */
      if (t > -80 && t < 235 && Math.abs(e) < 130 && d > 9) { const creux = lisse(4, 30, t) * (1 - lisse(124, 150, t)), but = PONT.y - 21 * creux - (creux > 0 ? (Math.sin(x * .3) + Math.sin(z * .37)) * .5 * creux : 0), k = creux > .02 ? (1 - lisse(70, 128, -e)) * (1 - lisse(16, 31, e)) : (1 - lisse(9, 60, -e)) * (1 - lisse(9, 28, e)); h = lerp(h, but, k * lisse(-80, -48, t) * (1 - lisse(203, 235, t)) * lisse(9, 16, d)); } }
    for (const g of GUES) { const l = Math.abs((x - g.x) * g.tx + (z - g.z) * g.tz), p = Math.abs((x - g.x) * g.tz - (z - g.z) * g.tx); if (l < g.demi * 1.4 && p < 30 && d > 3) h = Math.min(h, g.niveau - .55); } /* le lit du ruisseau */
    const n = j * NG + i; REL[n] = h; DG[n] = d; ZG[n] = zoneDe(b.s);
  } } }
function H(x, z) { const fx = borne((x - G0) / PAS, 0, NG - 1.001), fz = borne((z - GZ0) / PAS, 0, NGZ - 1.001), i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, k = j * NG + i; return (REL[k] * (1 - a) + REL[k + 1] * a) * (1 - b) + (REL[k + NG] * (1 - a) + REL[k + NG + 1] * a) * b; }
function sol0(x, z) { const p = pres(x, z); if (!p) return H(x, z); const k = lisse(3.2, 7.5, Math.abs(p.d)); return p.y * (1 - k) + H(x, z) * k + bosse(TR[p.i].ral, p.s, p.d); }
/* [paysage, place (0 à 1), côté, écart au chemin (m), véhicule] : garés au bord, on passe devant */
const GARES = [['saintpaul', .1, -1, 4.6, 'sorbe'], ['saintpaul', .5, -1, 4.6, 'citadine'], ['saintemarie', .7, -1, 4.6, 'compacte'], ['saintesuzanne', .4, -1, 4.6, 'berline'], ['cannesnord', .6, 1, 7, 'traktor-kann'], ['saintandre', .5, 1, 4.6, 'suv'], ['plaine', .4, 1, 4.6, 'pickup'], ['bourgrose', .48, 1, 4.6, 'bashe'], ['saintbenoit', .4, 1, 4.6, 'citadine'], ['cote', .2, -1, 6.5, 'kano'], ['cote', .7, 1, 6, 'sorbe'], ['village', .25, 1, 6.5, 'kamion-bar'], ['village', .4, -1, 6, 'charrette'], ['village', .75, 1, 5.5, 'moto-trail'], ['canne', .2, -1, 7, 'traktor-kann'], ['canne', .8, 1, 7, 'charrette'], ['jardins', .25, 1, 6, 'bashe'], ['paturages', .3, -1, 7, 'traktor'], ['paturages', .8, 1, 8, 'timiz'], ['volcan', .72, -1, 7, 'franchisseur'], ['hellbourg', .3, 1, 5.6, 'citadine'], ['hellbourg', .62, -1, 5.6, 'pickup'], ['denis', .13, -1, 4.6, 'berline'], ['denis', .44, 1, 4.6, 'citadine'], ['denis', .47, 1, 4.6, 'compacte'], ['denis', .72, -1, 4.6, 'suv'], ['denis', .8, -1, 4.6, 'moto-roadster'], ['barachois', .3, 1, 7, 'sorbe'], ['barachois', .42, 1, 7.6, 'kamion-bar'], ['barachois', .7, 1, 7, 'coupe'], ['descentesud', .75, -1, 7, 'traktor-kann'], ['saintpierre', .27, 1, 4.6, 'compacte'], ['saintpierre', .4, 1, 4.6, 'berline'], ['saintpierre', .54, -1, 4.6, 'citadine'], ['saintpierre', .78, -1, 7.4, 'kamion-bar'], ['saintleu', .42, 1, 4.4, 'suv'], ['saintleu', .7, -1, 4.4, 'moto-roadster'], ['cilaos', .52, -1, 4.5, 'pickup'], ['cilaos', .66, 1, 4.5, 'citadine'], ['cannesest', .3, 1, 7, 'charrette'], ['sainterose', .3, 1, 4.6, 'bashe'], ['sainteanne', .4, 1, 4.6, 'compacte'], ['retourest', .4, -1, 7, 'traktor']];
/* les passages piétons et les ralentisseurs : loin des voitures garées et des portes où l'on livre */
RAL.push(...placerPassages({ TR, PASR, LONG, N, zones: ZONES.filter(z => VILLES[z.id] || z.id === 'barachois'), evite: (q, i, type) => presCarrefour(q.x, q.z, 45) || KAZ.some(k => Math.abs(k.i0 - i) * PASR < 11) || GARES.some(([zid, k, c, d]) => Math.abs(Math.round(milieu(zid, k) * N) - i) * PASR < (type === 'dos' ? 3 : 7)) }));
/* les rues : les façades de chaque ville, des deux côtés de la route */
for (const b of VILLE) ranger(Object.assign(b, { u0: -b.l, u1: b.l }));
const RUE = placer({ TR, N, PASR, zoneId, pres, enMer,
  evite: VILLE.map(b => ({ x: b.x, z: b.z, cap: b.cap, u0: -b.l - .6, u1: b.l + .6, v0: b.z0, v1: b.z1, front: b.pont ? null : 6.1 + b.lisse })).concat(MAISONS.map(k => ({ x: k.x, z: k.z, cap: k.cap, u0: -10, u1: 10, v0: -10, v1: k.f === 'kaz-villa' ? 16 : 11 }))),
  gene: (x, z) => dansSite(x, z) || dansRapide(x, z, 4) || STANDS.some(b => Math.hypot(x - b.x, z - b.z) < 11) || presCarrefour(x, z, 22) || (x > 1650 && z < -1200 && surLave(x, z) > .15) || GUES.some(g => Math.hypot(x - g.x, z - g.z) < g.demi + 8),
  occupe: (x, z, nom) => surPassage(RAL, x, z, 3.4) || STANDS.some(b => Math.hypot(x - b.x, z - b.z) < 9) || GARES.some(([zid, k, c, d]) => { const q = TR[Math.round(milieu(zid, k) * N) % N]; return Math.hypot(q.x + q.tz * d * c - x, q.z - q.tx * d * c - z) < 4.2; }) || KAZ.some(k => Math.hypot(k.x - x, k.z - z) < 19) });
for (const b of STANDS) ranger({ x: b.x, z: b.z, cap: b.cap, u0: b.u0, u1: b.u1, z0: b.z0, z1: b.z1 + .6 }); for (const b of RUE.bat) ranger({ x: b.x, z: b.z, cap: b.cap, u0: b.u0, u1: b.u1, z0: b.v0, z1: .1 }); for (const b of RUE.places) ranger({ x: b.x, z: b.z, cap: b.cap, u0: b.u0, u1: b.u1, z0: b.v0, z1: b.v1 }); for (const b of RUE.clot) ranger({ x: b.x, z: b.z, cap: b.cap, u0: -3, u1: 3, z0: -.9, z1: .1 });

/* ---------------- les ornières : une image le long du chemin (R : profondeur), que les roues écrivent ---------------- */
const LU = 4096, LV = 128, LARGE = 6.4, FEN = 200, ORN = new Uint8Array(LU * LV), orn = new THREE.DataTexture(ORN, LU, LV, THREE.RedFormat, THREE.UnsignedByteType);
orn.magFilter = orn.minFilter = THREE.LinearFilter; orn.wrapS = THREE.RepeatWrapping; orn.needsUpdate = true;
let ornSale = false;
const colonne = s => ((Math.floor(s / FEN * LU) % LU) + LU) % LU;
function lireOrn(p) { if (TR[p.i].g > .5) return 0; const v = Math.floor((p.d / LARGE + .5) * LV); return v < 0 || v >= LV ? 0 : ORN[v * LU + colonne(p.s)] / 255; }
function graver(x, z, largeur, force, chemin) {
  const p = pres(x, z); if (!p || Math.abs(p.d) > LARGE / 2 - .2 || TR[p.i].g > .5) return;
  const du = FEN / LU, dv = LARGE / LV, ru = Math.ceil(.14 / du), rv = Math.ceil(largeur / 2 / dv), u0 = Math.round(p.s / du), v0 = Math.round((p.d / LARGE + .5) * LV);
  for (let a = -ru; a <= ru; a++) for (let b = -rv; b <= rv; b++) {
    const v = v0 + b; if (v < 0 || v >= LV) continue; const u = ((u0 + a) % LU + LU) % LU, bord = 1 - lisse(.55, 1.05, Math.hypot(a / (ru + .5), b / (rv + .5)));
    /* les crampons : des chevrons tous les 18 cm */
    const cr = .72 + .28 * Math.sign(Math.sin(((u0 + a) * du + Math.abs(b) * dv * .9 + chemin * 0) / .18 * Math.PI * 2)), val = Math.round(255 * force * bord * cr), k = v * LU + u;
    if (val > ORN[k]) { ORN[k] = val; ornSale = true; }
  }
}
/* les passages d'avant : deux ornières déjà là ; la fenêtre se remet à neuf loin devant */
function colonneNeuve(s) { const u = colonne(s); for (let v = 0; v < LV; v++) ORN[v * LU + u] = 0; for (const cote of [-1, 1]) { const c = cote * .74 + Math.sin(s * .23 + cote) * .09; for (let v = 0; v < LV; v++) { const d = (v / LV - .5) * LARGE, b = 1 - lisse(.08, .24, Math.abs(d - c)); if (b > 0) ORN[v * LU + u] = Math.max(ORN[v * LU + u], Math.round(125 * b * (.75 + .25 * Math.sin(s * 1.7) * Math.sin(s * .41 + cote)))); } } ornSale = true; }
let neuf = null;
function fenetre(s) { if (neuf == null || Math.abs(s + 140 - neuf) > 60) { for (let a = s - 55; a < s + 140; a += FEN / LU) colonneNeuve(a); neuf = s + 140; return; } while (neuf < s + 140) { colonneNeuve(neuf); neuf += FEN / LU; } }
/* les trous, les ornières et l'eau : chaussee.js ; ?trous=0 rend la route d'avant */
const TROUS = Q.get('trous') !== '0' && window.KwFX_ROUTIER && window.KwFX_ROUTIER.degats ? creerChaussee({ THREE, LARGE, FEN, qualite: QUALITE, etat: usures({ TR, PASR, N, LONG, ZONES, zoneDe, voieDe, faceDe, carrefours: [...CARREFOURS.map(c => TR[c.i]), ...TRONCS.slice(1).map(t => TR[t.suite])], passages: RAL, gues: GUES, tronc: i => TRONCS[TR[i].t] }) }) : null, lu = {};
const sol = (x, z) => { const p = pres(x, z); return p ? sol0(x, z) - lireOrn(p) * .06 + (TROUS ? TROUS.lire(p.s, p.d, lu).h : 0) : H(x, z); };
/* la hauteur où se pose un pneu du car : il enjambe un trou plus étroit que lui */
const solPneu = (x, z) => { const p = pres(x, z); return p ? sol0(x, z) - lireOrn(p) * .06 + (TROUS ? TROUS.pneu(p.s, p.d, .42, lu) : 0) : H(x, z); };

/* ---------------- la scène ---------------- */
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(46, 1, .25, 2400);
const R = new THREE.WebGLRenderer({ canvas: $('c3'), antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: PAUSE });
R.setPixelRatio(Math.min(devicePixelRatio || 1, [1, 1.25, 1.6][QUALITE])); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping;
let chaine = null;
const U = { uCiel: { value: new THREE.Color(0xa9bfc4) }, uOrn: { value: orn }, uPluie: { value: 0 }, uT: { value: 0 } };

function inutile(nom, echelle, teinte) {
  const T = window.KwFX_TEXTURES;
  try { const m = T.sol(THREE, { nom, echelle: 1, hex: true, renderer: R }); if (m && m.texture) { const t = m.texture; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(echelle, echelle); return { m: m.materiau, t }; } } catch (e) { console.warn('matière', nom, e.message); }
  return { m: new THREE.MeshStandardMaterial({ color: teinte, roughness: 1 }), t: null };
}

/* le ruban du chemin : fin, il se creuse sous les roues ; découpé en tronçons pour ne dessiner que ce qu'on voit */
const chemins = [];
function faireChemin() {
  const pas = QUALITE === 0 ? .3 : .18, nb = QUALITE === 0 ? 36 : 52, TRONC = 80, geos = [], TY = { dos: 1, plateau: 2, simple: 3 };
  const teinte = s => { const u = s / LONG, i = zoneDe(s), z = ZONES[i], av = ZONES[z.av != null ? z.av : i ? i - 1 : 9], debut = z.debut, k = lisse(0, 85, (u - debut) * LONG); return [new THREE.Color(av.chemin).lerp(new THREE.Color(z.chemin), k).toArray(), z.bord.map((v, c) => lerp(av.bord[c], v, k))]; };
  const noeud = [...CARREFOURS.map(c => c.i), ...ROUTES.map(r => r.suite)].map(i => TR[i]), col = nb + 1;
  /* un tronçon : tous les points (léger = false), ou une ligne sur six et une colonne sur quatre pour le lointain */
  const troncon = (T0, a, b, s1, leger) => {
    const na = Math.ceil((b - a) / pas), rangs = [], cols = [], P = [], UV = [], O = [], I = [], C = [], B = [], S = [], M2 = [];
    for (let i = 0; i < na; i += leger ? 6 : 1) rangs.push(i); rangs.push(na); for (let j = 0; j <= nb; j += leger ? 4 : 1) cols.push(j);
    for (const i of rangs) {
      const s = a + (b - a) * i / na, f0 = s / PASR, k = Math.min(T0.i0 + T0.n - 1, Math.floor(f0)), q = TR[k], q2 = TR[suiv(k)], f = f0 - k, px = lerp(q.x, q2.x, f), pz = lerp(q.z, q2.z, f), tx = lerp(q.tx, q2.tx, f), tz = lerp(q.tz, q2.tz, f), py = lerp(q.y, q2.y, f), [ct, cb] = teinte(Math.min(s, s1 - .01)), croise = noeud.some(n => Math.hypot(n.x - px, n.z - pz) < 26), gd = lerp(q.g, q2.g, f), rr = lerp(q.r || 0, q2.r || 0, f), rl = q.ral, ds = rl ? borne(s - rl.s, -12, 12) : 12;
      for (const j of cols) { const d = (j / nb - .5) * LARGE, vx = px + tz * d, vz = pz - tx * d, au = croise && pres(vx, vz, null, q.t), li = au ? 1 - lisse(2.6, 3.3, Math.abs(au.d)) : 0; P.push(vx, py + .012 + bosse(rl, s, d) - lisse(2.7, 3.2, Math.abs(d)) * .09 * (1 - li) * (1 - rr) - (q.t ? li * (.016 + (q.t > 3 ? .008 : 0)) : 0), vz); S.push(gd, li); M2.push(rr, ds, rl ? TY[rl.type] : 0); UV.push((px + tz * d) * .42, (pz - tx * d) * .42); O.push(s / FEN, j / nb); C.push(...ct); B.push(...cb); }
    }
    const nc = cols.length; for (let i = 0; i + 1 < rangs.length; i++) for (let j = 0; j + 1 < nc; j++) { const x = i * nc + j, y = x + nc; I.push(x, y, x + 1, x + 1, y, y + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('aOrn', new THREE.Float32BufferAttribute(O, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aBord', new THREE.Float32BufferAttribute(B, 3)); g.setAttribute('aSol', new THREE.Float32BufferAttribute(S, 2)); g.setAttribute('aVoie', new THREE.Float32BufferAttribute(M2, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  };
  for (const T0 of TRONCS) for (let t = 0, s0 = T0.i0 * PASR, s1 = (T0.i0 + T0.n) * PASR; s0 + t * TRONC < s1 - .01; t++) { const a = s0 + t * TRONC, b = Math.min(s1, a + TRONC); geos.push({ rapide: TR[Math.min(T0.i0 + T0.n - 1, Math.floor((a + b) / 2 / PASR))].r > .02, loin: troncon(T0, a, b, s1, true), fin: () => troncon(T0, a, b, s1, false) }); }
  const m = new THREE.MeshStandardMaterial({ color: 0x8a5436, roughness: .92 }), G = TROUS && GLSL(FEN, LARGE, window.KwFX_ROUTIER.degats.CREUX); if (TROUS) Object.assign(U, TROUS.U);
  const T = window.KwFX_TEXTURES; const gen = T.generer('terre-rouge', { taille: 512, graine: 4 }), carte = new THREE.DataTexture(gen.data, gen.w, gen.h); carte.wrapS = carte.wrapT = THREE.RepeatWrapping; carte.colorSpace = THREE.SRGBColorSpace; carte.generateMipmaps = true; carte.minFilter = THREE.LinearMipmapLinearFilter; carte.magFilter = THREE.LinearFilter; carte.anisotropy = 8; carte.needsUpdate = true; m.map = carte; m.color.set(0xffffff); m.vertexColors = true;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec3 aVoie; varying vec3 vVoie; attribute vec2 aOrn, aSol; varying vec2 vSol; attribute vec3 aBord; varying vec3 vBord; uniform sampler2D uOrn; varying vec2 vOrn; varying vec3 vM;\n' + (G ? G.commun : '') + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOrn = aOrn; vSol = aSol; vVoie = aVoie; vBord = aBord; float o = texture2D(uOrn, aOrn).r; float bour = max(texture2D(uOrn, aOrn + vec2(0., .02)).r, texture2D(uOrn, aOrn - vec2(0., .02)).r); transformed.y += (-o * .075 + max(0., bour - o) * .035) * (1. - aSol.x); ' + (G ? G.sommet : '') + ' vM = (modelMatrix * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = `uniform sampler2D uOrn; uniform float uPluie, uT; varying vec2 vOrn, vSol; varying vec3 vVoie; varying vec3 vM; varying vec3 vBord;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float bruit(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float creux(vec2 uv, vec2 w){ return -texture2D(uOrn, uv).r * .075 + (bruit(w*7.)*.6 + bruit(w*19.)*.4) * .022; }
` + (G ? G.commun + G.pixel : '') + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
  float o = texture2D(uOrn, vOrn).r, d = (vOrn.y - .5) * ${LARGE.toFixed(1)};
  float basse = bruit(vM.xz * .55) * .7 + bruit(vM.xz * 1.9) * .3 - o * .22 - .5 * exp(-pow((abs(d) - .82) * 2.6, 2.)) * .22;
  ${G ? `vec4 tr = trou(vOrn); float prof = max(0., -tr.r - niveau(tr.g)), eauT = smoothstep(.0005, .005, prof), pres0 = length(vViewPosition), nh = smoothstep(.01, .035, -tr.r); basse += tr.r * 2.5;
  float flaque = smoothstep(.05 + uEau * .33, uEau * .29, basse);` : 'float flaque = smoothstep(.27 + uPluie * .15, .2 + uPluie * .13, basse);'}
  float humide = clamp(.45 + uPluie * .5 + o * .5 + bruit(vM.xz * .8) * .3 - .15, 0., 1.);
  diffuseColor.rgb *= mix(1.18, .74, humide) * (1. - o * .3) * (.78 + bruit(vM.xz * 23.) * .3 + bruit(vM.xz * 5.) * .24);
  ${G ? `/* sur la terre : le fond des trous plus sombre, les pierres de basalte qui affleurent */
  diffuseColor.rgb *= (1. - .38 * smoothstep(.0, .09, -tr.r)) * (1. + clamp(tr.r, 0., .04) * 4.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.105, .1, .098) * (.7 + bruit(vM.xz * 47.) * .6), smoothstep(.3, .7, tr.a) * (1. - vSol.x));` : ''}
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.11, .065, .032), flaque);
  { float s = vOrn.x * 200.; vec3 goudron = vec3(.082, .084, .088) * (.72 + bruit(vM.xz * 41.) * .34 + bruit(vM.xz * 2.3) * .22) * (1. - uPluie * .4);
    float axe = (1. - smoothstep(.05, .08, abs(d))) * step(fract(s / 6.5), .46), rive = 1. - smoothstep(.05, .09, abs(abs(d) - 2.45)), ds = vVoie.y, ad = abs(ds), rap = vVoie.x;
    /* la route rapide : tirets longs au milieu, trait plein à gauche, tirets larges à droite */
    float lr = (1. - smoothstep(.055, .09, abs(d))) * step(fract(s / 13.), .235) + (1. - smoothstep(.07, .105, abs(d - 2.95))) + (1. - smoothstep(.11, .145, abs(d + 2.95))) * step(fract(s / 20.), .7);
    /* passages piétons : bandes de 50 cm ; ralentisseurs : dents blanches du côté où l'on arrive */
    float bandes = step(1.5, vVoie.z) * step(ad, 1.55) * step(fract(d + .25), .5) * step(abs(d), 2.76), pres = step(.5, vVoie.z) * step(ad, 6.5);
    float mont = vVoie.z < 1.5 ? (2. - ad) / 1.5 : (3.3 - ad) / 1.1, dents = step(.5, vVoie.z) * step(vVoie.z, 2.5) * step(0., mont) * step(mont, 1.) * step(abs(fract(d / .92) - .5), .42 * (1. - mont)) * step(ds * d, 0.) * step(abs(d), 2.76) * step(.09, abs(d));
    float peint = mix(max(axe * (1. - pres), rive) * (1. - vSol.y), clamp(lr, 0., 1.), rap); peint = max(peint, max(bandes, dents) * 1.25);
    goudron = mix(goudron, vec3(.62, .61, .58), peint * (.62 + .38 * bruit(vM.xz * 17.)));
    ${G ? `/* sur le goudron : gravillons, rustines plus sombres et leur joint, faïençage, et le gravier de la fondation au fond des trous */
    float pz = smoothstep(.15, .5, tr.a), joint = smoothstep(.72, .95, tr.a), fi = smoothstep(.12, .6, tr.b); goudron *= .9 + .28 * step(.8, bruit(vM.xz * 83.)) * (1. - smoothstep(14., 34., pres0));
    goudron = mix(goudron, vec3(.05, .051, .054) * (.75 + bruit(vM.xz * 61.) * .5) * (1. - uPluie * .3), pz * .85); goudron *= 1. - joint * .55;
    if (fi > .01) { float fd = faience(vM.xz * 7.5 + bruit(vM.xz * 3.) * .8); goudron = mix(mix(goudron, vec3(.135, .128, .118) * (.7 + bruit(vM.xz * 9.) * .6) * (1. - uPluie * .4), fi * .55), vec3(.018, .017, .016), (1. - smoothstep(.03, .11 + pres0 * .003, fd)) * fi * .9); }
    goudron = mix(goudron, vec3(.34, .29, .23) * (.45 + bruit(vM.xz * 31.) * .5 + bruit(vM.xz * 73.) * .35) * (1. - uPluie * .45), nh); goudron *= 1. - .35 * nh * smoothstep(.03, .08, -tr.r);` : ''}
    diffuseColor.rgb = mix(diffuseColor.rgb, goudron, vSol.x); flaque *= mix(1., ${G ? '0.' : 'uPluie * .55'}, vSol.x); humide = mix(humide, uPluie * .8, vSol.x); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.03, .034, .038), flaque * vSol.x); }
  float herbe = mix(smoothstep(2.0, 2.9, abs(d) + bruit(vM.xz * 3.) * .5), smoothstep(2.72, 2.9, abs(d) + bruit(vM.xz * 5.) * .16), vSol.x) * (1. - vSol.y) * (1. - vVoie.x);
  diffuseColor.rgb = mix(diffuseColor.rgb, vBord * (.6 + bruit(vM.xz * 11.) * .5 + bruit(vM.xz * 37.) * .5), herbe);
  flaque *= 1. - herbe; humide *= 1. - herbe * .7;
  ${G ? `/* l'eau des trous : trouble, on devine le fond sur les bords ; brune sur la terre, grise sur le goudron */
  { vec3 fond = diffuseColor.rgb * .55, eauC = mix(vec3(.125, .078, .042), vec3(.085, .078, .066), vSol.x); diffuseColor.rgb = mix(diffuseColor.rgb, mix(fond, eauC, max(flaque, smoothstep(.003, .022, prof))), eauT); flaque = max(flaque, eauT); humide = max(humide, smoothstep(.05, .0, abs(-tr.r - niveau(tr.g))) * step(tr.g, .5)); }` : ''}`)
      .replace('#include <opaque_fragment>', `${G ? `{ float fr = .03 + .97 * pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 4.); outgoingLight = mix(outgoingLight, uCiel, clamp(fr * 1.5, 0., .8) * flaque); }` : ''}
#include <opaque_fragment>`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix(mix(.95, mix(.38, .3, vSol.x), humide), .04, flaque);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { ${G ? 'vec2 ri = flaque > .05 ? rides(vM.xz, uT) * .13 * (1. - smoothstep(16., 40., pres0)) : vec2(0.);' : ''} const float e = .05; vec2 du = vec2(e / ${FEN.toFixed(1)}, 0.), dv = vec2(0., e / ${LARGE.toFixed(1)});
    float hs = creux(vOrn + du, vM.xz) - creux(vOrn - du, vM.xz), hd = creux(vOrn + dv, vM.xz) - creux(vOrn - dv, vM.xz);
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 ox = dFdx(vOrn * vec2(${FEN.toFixed(1)}, ${LARGE.toFixed(1)})), oy = dFdy(vOrn * vec2(${FEN.toFixed(1)}, ${LARGE.toFixed(1)}));
    ${G ? `float vu = 1. - smoothstep(30., 62., pres0), ht = (trou(vOrn + du * .7).r - trou(vOrn - du * .7).r) / .7 * vu, hu = (trou(vOrn + dv * .7).r - trou(vOrn - dv * .7).r) / .7 * vu;` : 'float ht = 0., hu = 0.;'}
    float det = ox.x * oy.y - ox.y * oy.x; if (abs(det) > 1e-9) { vec3 ts = (px * oy.y - py * ox.y) / det, td = (py * ox.x - px * oy.x) / det;
      vec3 n2 = normalize(normal - (normalize(ts) * (hs * (1. - vSol.x * .85) + ht) + normalize(td) * (hd * (1. - vSol.x * .85) + hu)) / (2. * e) * (1. - flaque)); normal = normalize(mix(n2, normalize((viewMatrix * vec4(${G ? '-ri.x, 1., -ri.y' : '0., 1., 0.'}, 0.)).xyz), flaque * .96)); } }`);
  };
  for (const { loin, fin, rapide } of geos) { const mesh = new THREE.Mesh(loin, m); mesh.receiveShadow = true; scene.add(mesh); chemins.push({ mesh, pres: null, loin, fin, rapide }); }
}
/* la version fine n'existe que près de la caméra : un tronçon fabriqué par image au plus, rendu à la mémoire quand on s'éloigne */
function majChemins(tout) {
  let faits = 0; const L = chemins.map(t => { const b = t.loin.boundingSphere; t.d = cam.position.distanceTo(b.center) - b.radius; t.mesh.visible = t.d < (t.rapide ? 480 : 230); return t; }).filter(t => t.d < 60 || t.pres).sort((a, b) => a.d - b.d);
  for (const t of L) { if (t.d > 110) { t.pres.dispose(); t.pres = null; } else if (!t.pres && t.d < 60 && (tout || faits < 1 || t.d < 12)) { t.pres = t.fin(); faits++; } t.mesh.geometry = t.pres && t.d < 60 ? t.pres : t.loin; }
}
function faireTerrain() {
  const T = window.KwFX_TEXTURES, gen = T.generer('mousse', { taille: 256, graine: 9 }), grain = new THREE.DataTexture(gen.data, gen.w, gen.h); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.generateMipmaps = true; grain.minFilter = THREE.LinearMipmapLinearFilter; grain.magFilter = THREE.LinearFilter; grain.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  m.onBeforeCompile = sh => { sh.uniforms.uGrain = { value: grain };
    sh.vertexShader = 'varying vec3 vM;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vM = position;');
    sh.fragmentShader = 'uniform sampler2D uGrain; varying vec3 vM;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float k = texture2D(uGrain, vM.xz * .23).g * 1.5 + texture2D(uGrain, vM.xz * .031).g * 1.1; diffuseColor.rgb *= .35 + k * .75;'); };
  const sols = ZONES.map(z => new THREE.Color(z.sol)), roche = new THREE.Color(0x6a6660), foret = new THREE.Color(0x27431d), lave = new THREE.Color(0x231b18), rouille = new THREE.Color(0x6e3a24), sable = new THREE.Color(0xd8c69a), c = new THREE.Color();
  const TU = 40;
  for (let tj = 0; tj < NGZ - 1; tj += TU) for (let ti = 0; ti < NG - 1; ti += TU) {
    const w = Math.min(TU, NG - 1 - ti), h = Math.min(TU, NGZ - 1 - tj), P = [], C = [], I = [];
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) {
      const gi = ti + i, gj = tj + j, n = gj * NG + gi, x = G0 + gi * PAS, z = GZ0 + gj * PAS, d = DG[n], zn = ZG[n]; let y = REL[n];
      if (d < 12) y = sol0(x, z) - (d < 7 ? .45 : .12); if (DG[n] < 24 && dansRapide(x, z, 3)) y = H(x, z) - .6;
      P.push(x, y, z);
      const pente = gi > 0 && gj > 0 && gi < NG - 1 && gj < NGZ - 1 ? Math.hypot(REL[n + 1] - REL[n - 1], REL[n + NG] - REL[n - NG]) / (2 * PAS) : 0, rm = Math.hypot(x, z + 30), rv = Math.hypot(x - 250, z + 610), bruit = Math.sin(x * .13) * Math.sin(z * .11);
      c.copy(sols[zn]);
      if (ZONES[zn].id === 'volcan' && bruit > .25) c.lerp(rouille, (bruit - .25) * .9);
      if (rm < 330 && d > 18) c.copy(foret).lerp(roche, lisse(.9, 1.7, pente + bruit * .3));
      if (rv < 190) c.copy(lave).lerp(roche, .25 + .2 * Math.sin(Math.atan2(z + 610, x - 250) * 23));
      else if (/remparts|hellbourg|descente$|cilaos/.test(ZONES[zn].id) && d > 9) c.lerp(foret, .55).lerp(roche, lisse(1.5, 3.2, pente + bruit * .9) * .7);
      else if (pente > .9 && d > 10) c.lerp(roche, lisse(.9, 1.6, pente));
      if ((x < -500 && z > -960 && y < 1.6) || (z > 1050 && y < 1.4) || (z < -1770 && y < 1.6)) c.copy(sable);
      if (x > 2020 && z < -460 && y < 3) c.copy(lave).lerp(roche, .3 + bruit * .2); /* la côte de l'Est : du basalte noir */
      if (x > 1650 && z < -1200) { const l = surLave(x, z); if (l > 0) c.lerp(lave, l * .95); }
      C.push(c.r, c.g, c.b);
    }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + w + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; scene.add(mesh); terrains.push(mesh);
  }
}
const terrains = [];
/* l'eau : la mer (turquoise près du bord, bleu profond au large) et la rivière du gué ; des rides qui avancent, l'écume au rivage */
function matEau(mer, autre) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: mer ? .08 : .2, metalness: 0, transparent: true, envMapIntensity: mer ? 1 : .22, depthWrite: mer });
  m.onBeforeCompile = sh => { sh.uniforms.uT = U.uT;
    sh.vertexShader = 'varying vec3 vM; varying float kwTravers;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vM = (modelMatrix * vec4(transformed, 1.)).xyz; kwTravers = position.z;');
    sh.fragmentShader = 'uniform float uT; varying vec3 vM; varying float kwTravers;\n' + sh.fragmentShader
      .replace('#include <color_fragment>', mer ? ({ nord: 'float l = -1838. + sin(vM.x * .019) * 6. - vM.z;', est: 'float l = vM.x - 2066. - sin(vM.z * .019) * 6.;', sud: 'float l = max(vM.z - 1318. + 230. * smoothstep(590., 800., vM.x) - sin(vM.x * .019) * 6., -557. + sin(vM.z * .019) * 7. - vM.x);' }[autre] || 'float l = max(-557. + sin(vM.z * .019) * 7. - vM.x, vM.z - 1318. - sin(vM.x * .019) * 6.);') + ' diffuseColor.rgb = mix(vec3(.08, .5, .46), vec3(.008, .09, .22), smoothstep(8., 90., l)); float ec = smoothstep(.55, 1., sin(l * .55 + uT * 1.6 + sin((vM.z + vM.x) * .2))) * smoothstep(16., 0., l) + smoothstep(.7, 1., sin(l * .11 + uT)) * smoothstep(10., 0., abs(l - 85.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9), clamp(ec, 0., 1.)); diffuseColor.a = mix(.55, .97, smoothstep(0., 30., l));' : 'float v = sin(vM.x * 3.1 + uT * 5. + sin(vM.z * 2.3)) * sin(vM.z * 2.7 - uT * 4.); diffuseColor.rgb = mix(vec3(.012, .045, .028), vec3(.3, .38, .34), smoothstep(.9, 1., v) * .6); diffuseColor.a = .62 * smoothstep(' + (GUE.demi * 1.15).toFixed(2) + ', ' + (GUE.demi * .65).toFixed(2) + ', abs(kwTravers));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec2 w = vM.xz; vec3 n = vec3(cos(w.x * .9 + uT * 1.7) * .05 + cos(w.x * 2.3 - w.y * 1.4 + uT * 2.6) * .04, 1., cos(w.y * 1.1 - uT * 1.3) * .05 + cos(w.y * 2.7 + w.x + uT * 3.1) * .04); normal = normalize((viewMatrix * vec4(normalize(n), 0.)).xyz); }'); };
  m.customProgramCacheKey = () => mer ? 'kw-mer' + (autre || '') : 'kw-riv';
  return m;
}
const cascades = [], boites = [];
function faireEaux() {
  const mer = new THREE.Mesh(new THREE.PlaneGeometry(900, 3130).rotateX(-Math.PI / 2), matEau(true)); mer.position.set(-1000, .35, 405); scene.add(mer);
  const mer2 = new THREE.Mesh(new THREE.PlaneGeometry(3350, 900).rotateX(-Math.PI / 2), matEau(true, 'sud')); mer2.position.set(1125, .35, 1520); scene.add(mer2);
  const mer3 = new THREE.Mesh(new THREE.PlaneGeometry(4200, 900).rotateX(-Math.PI / 2), matEau(true, 'nord')); mer3.position.set(600, .35, -2270); scene.add(mer3);
  const mer4 = new THREE.Mesh(new THREE.PlaneGeometry(900, 1400).rotateX(-Math.PI / 2), matEau(true, 'est')); mer4.position.set(2500, .34, -1160); scene.add(mer4);
  for (const g of GUES) { const riv = new THREE.Mesh(new THREE.PlaneGeometry(46, g.demi * 2.3).rotateX(-Math.PI / 2), matEau(false)); riv.position.set(g.x, g.niveau, g.z); riv.rotation.y = Math.atan2(g.tx, g.tz); riv.userData.sol = true; scene.add(riv); }
  { const q = TR[Math.round(milieu('etang', .38) * N) % N], x = q.x + q.tz * 15, z = q.z - q.tx * 15, eau = new THREE.Mesh(new THREE.CircleGeometry(9.5, 48).rotateX(-Math.PI / 2), matEau(false)); eau.position.set(x, sol0(x, z) + .25, z); eau.scale.set(1.3, 1, .85); scene.add(eau); }
}
/* les modèles de la route, faits dans Blender : radier, falaise de basalte, boîtes aux lettres */
let ROUTE = {};
async function faireRoute() {
  const G = (await charger('modeles/route.glb')).scene; G.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  for (const nom of ['radier', 'falaise', 'boite_a', 'boite_b', 'paroi_a', 'paroi_b', 'muret', 'panneau']) ROUTE[nom] = G.getObjectByName(nom);
  for (const g of GUES) { const r = ROUTE.radier.clone(); r.position.set(g.x, g.y - .006, g.z); r.rotation.y = Math.atan2(g.tx, g.tz); r.userData.sol = true; scene.add(r); }
  const PY = window.KwFX_PAYSAGES;
  for (const k of CASCADES) {
    const ou = d => [k.q.x + k.nx * d, k.q.z + k.nz * d], y0 = sol0(...ou(9)), f = ROUTE.falaise.clone(), [fx, fz] = ou(14);
    f.position.set(fx, y0 - .2, fz); f.rotation.y = Math.atan2(-k.nx, -k.nz); f.scale.set(1, k.H / 22, 1); scene.add(f); f.updateWorldMatrix(true, true); k.paroi = f.getObjectByName('falaise_paroi').matrixWorld.clone(); k.falaise = f;
    const bassin = new THREE.Mesh(new THREE.CircleGeometry(4, 40).rotateX(-Math.PI / 2), matEau(false)); const [bx, bz] = ou(8.6); bassin.position.set(bx, sol0(bx, bz) + .22, bz); bassin.scale.set(1, 1, .8); bassin.rotation.y = f.rotation.y; bassin.userData.sol = true; scene.add(bassin);
    if (!PY) continue;
    for (let e = 0; e < k.filets; e++) { const dec = (e - (k.filets - 1) / 2) * 6.5, H = k.H * (e % 2 === (k.filets > 1 ? 1 : 0) ? .96 : .74);
    const chemin = [[17.5, .96], [15.5, .9], [13.4, .8], [12.4, .62], [11.7, .42], [11, .2], [10.2, .02]].map(([d, h]) => { const [x, z] = ou(d - Math.abs(dec) * .08); return [x + k.q.tx * dec, y0 + .25 + h * H, z + k.q.tz * dec]; });
    try { const v = PY.voile(THREE, { chemin, large: k.filets > 1 ? 2.2 : 3.6, brins: k.filets > 1 ? 4 : 7, petit: QUALITE === 0, graine: k.H + e }); scene.add(v.eau); if (v.roche) scene.add(v.roche); cascades.push(v); } catch (err) { console.warn('cascade', err.message); } }
  }
}
/* le long du vide : la paroi à gauche, le muret à droite, les chutes du rempart d'en face, et les bancs de brouillard */
const parois = [], murets = [], bancs = [];
function faireRemparts() {
  const M4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  for (const T of [TRONCS[1], TRONCS[3]]) for (let i = T.i0 + 60, k = 0; i < T.i0 + T.n - 60; i += Math.round(25 / PASR), k++) {
    const q = TR[i]; if (q.v < .55) continue; const d = 12.6, x = q.x + q.tz * d, z = q.z - q.tx * d; if (CASCADES.some(c => Math.hypot(c.q.x - q.x, c.q.z - q.z) < 27)) continue;
    const f = ROUTE['paroi_' + 'ab'[k % 2]].clone(), h = 1.75 + (k * .618034 % 1) * .7; f.position.set(x, sol0(q.x + q.tz * 9, q.z - q.tx * 9) - .8, z); f.rotation.y = Math.atan2(-q.tz, q.tx); f.scale.set(k % 3 ? 1 : -1, h * q.v, 1); scene.add(f); f.updateWorldMatrix(true, true);
    const o = f.children[0] || f; parois.push({ q, f, paroi: o.matrixWorld.clone(), objet: o });
  }
  /* le muret : par lots de vingt éléments */
  const pieces = []; ROUTE.muret.traverse(o => { if (o.isMesh) pieces.push(o); }); const L = [];
  for (const T of [TRONCS[1], TRONCS[3]]) for (let i = T.i0; i < T.i0 + T.n; i += Math.round(4 / PASR)) { const q = TR[i]; if (q.v < .3) continue; const d = -3.75, x = q.x + q.tz * d, z = q.z - q.tx * d, q2 = TR[suiv(i)]; L.push(M4.compose(new THREE.Vector3(x, q.y - .02, z), q4.setFromAxisAngle(Y, Math.atan2(q.tz, -q.tx)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.atan2(TR[plusLoin(i, 8, 0)].y - q.y, 8 * PASR))), new THREE.Vector3(1.03, 1, 1)).clone()); }
  for (let a = 0; a < L.length; a += 20) { const lot = L.slice(a, a + 20), g = new THREE.Group(); for (const o of pieces) { const im = new THREE.InstancedMesh(o.geometry, o.material, lot.length); lot.forEach((m, k) => im.setMatrixAt(k, m)); im.castShadow = im.receiveShadow = true; im.userData.sol = true; im.computeBoundingSphere(); g.add(im); } g.userData.c = new THREE.Vector3().setFromMatrixPosition(lot[lot.length >> 1]); scene.add(g); murets.push(g); }
  /* en face, l'eau descend tout le rempart */
  const PY = window.KwFX_PAYSAGES; if (PY) for (const [zid, k] of [['remparts', .22], ['remparts', .4], ['remparts', .52], ['remparts', .8], ['descente', .2], ['descente', .45], ['descente', .6], ['cilaosroute', .35], ['cilaosroute', .55], ['cilaosroute', .75]]) {
    const q = TR[Math.floor(milieu(zid, k) * N)], chemin = []; let av = -1e9;
    /* de la crête d'en face jusqu'au fond : on part du point le plus haut et on descend toujours */
    const Lp = []; for (let d = 320; d > 90; d -= 5) { const x = q.x - q.tz * d, z = q.z + q.tx * d; Lp.push([x, H(x, z) + 1.6, z]); }
    let h = 0; Lp.forEach((p, n) => { if (p[1] > Lp[h][1]) h = n; }); for (let n = h; n < Lp.length; n++) { if (Lp[n][1] < av || av < -1e8) { chemin.push(Lp[n]); av = Lp[n][1]; } }
    if (chemin.length < 5 || chemin[0][1] - chemin[chemin.length - 1][1] < 35) continue;
    try { const v = PY.voile(THREE, { chemin, large: 9, brins: QUALITE === 0 ? 3 : 5, petit: true, graine: 7 + k * 100 }); scene.add(v.eau); v.loin = q; cascades.push(v); auLoin.push(v); } catch (e) { console.warn('chute au loin', e.message); }
  }
  /* les bancs de brouillard : de grandes nappes très douces qui montent du vide et passent sur la route */
  const n = 64, D = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - 31.5, (y - 31.5)) / 31.5, b = bruitJS(x * .11, y * .11) * .6 + bruitJS(x * .27 + 9, y * .27) * .4, k = (y * n + x) * 4; D[k] = D[k + 1] = D[k + 2] = 255; D[k + 3] = 255 * Math.pow(Math.max(0, 1 - r), 1.3) * (.35 + .9 * b); }
  const carte = new THREE.DataTexture(D, n, n); carte.magFilter = carte.minFilter = THREE.LinearFilter; carte.needsUpdate = true;
  for (let k = 0; k < [5, 9, 13][QUALITE]; k++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: carte, color: 0xdfe8ec, transparent: true, opacity: 0, depthWrite: false, fog: false })); m.material.color.multiplyScalar(2.6); m.scale.set(46 + k % 4 * 13, 17 + k % 3 * 6, 1); m.visible = false; m.userData.sol = true; scene.add(m); bancs.push({ m, u: k * .618034 % 1, v: k * .381966 % 1 }); }
  /* le panneau du carrefour */
  CARREFOURS.map((K, n) => [K, n ? ROUTE.panneau.clone() : ROUTE.panneau]).forEach(([K, p]) => { const i = K.i - Math.round(17 / PASR), q = TR[i], x = q.x - q.tz * 5.2, z = q.z + q.tx * 5.2; p.position.set(x, sol0(x, z) - .05, z); p.rotation.y = Math.atan2(-q.tx, -q.tz) + .18; scene.add(p);
    K.panneau.forEach((mot, n) => { const c = document.createElement('canvas'); c.width = 512; c.height = 110; const g = c.getContext('2d'); g.fillStyle = '#f4f2ea'; g.fillRect(0, 0, 512, 110); g.strokeStyle = '#14181a'; g.lineWidth = 5; g.strokeRect(8, 8, 496, 94); g.fillStyle = '#14181a'; g.font = '700 58px system-ui,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(mot, 256, 58, 470); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const o = new THREE.Mesh(new THREE.PlaneGeometry(2.14, .45), new THREE.MeshStandardMaterial({ map: t, roughness: .5 })); o.position.set(0, 2.86 - n * .56, .026); p.add(o); }); });
}
const auLoin = [];
function majRemparts(dt) {
  const c = cam.position, ici = TR[J.i || 0];
  for (const p of parois) { const v = Math.hypot(c.x - p.q.x, c.z - p.q.z) < 230; p.f.visible = v; if (p.groupe) for (const g of p.groupe) g.visible = Math.hypot(c.x - p.q.x, c.z - p.q.z) < 105; }
  for (const g of murets) g.visible = g.userData.c.distanceTo(c) < 190;
  for (const v of auLoin) v.eau.visible = Math.hypot(c.x - v.loin.x, c.z - v.loin.z) < 620;
  const force = ici.t ? (ZONES[J.zone || 0].bancs || 0) : 0;
  for (const b of bancs) {
    b.u += dt * .011; if (b.u > 1) { b.u -= 1; b.v = (b.v + .618034) % 1; } const o = b.m.material; o.opacity += (force * .5 * Math.sin(b.u * Math.PI) - o.opacity) * Math.min(1, dt * .7 + (dt > .05 ? .2 : 0)); b.m.visible = o.opacity > .01; if (!b.m.visible) continue;
    const q = TR[plusLoin(J.i, Math.round(20 + b.v * 260), J.choix)], d = -78 + b.u * 92; b.m.position.set(q.x + q.tz * d, q.y - 26 + b.u * 38, q.z - q.tx * d);
  }
}
/* les plantes du rempart : celles du paysage, plus des fougères, plantées sur la paroi là où elle fait un ressaut */
function verdir() {
  const f = ROUTE.falaise.getObjectByName('falaise_paroi'), ids = ['b:biserrata', 'b:fourches', 'b:abrupta', 'f:fougere-nid-d-oiseau'].filter(i => PLT[i]);
  const v = new THREE.Vector3(), n = new THREE.Vector3(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), nbC = [50, 110, 170][QUALITE];
  for (const k of CASCADES.concat(parois)) {
    const L = ids.map(() => []), long = !!k.objet, P = (k.objet || f).geometry.attributes.position, Nn = (k.objet || f).geometry.attributes.normal, nb = long ? [12, 26, 44][QUALITE] : nbC; let t = 0;
    for (let i = 0; i < nb * 12 && t < nb; i++) {
      const j = Math.floor(((i + 1) * .7548776662 % 1) * P.count); v.fromBufferAttribute(P, j); n.fromBufferAttribute(Nn, j);
      if (n.y < .22 || (!long && Math.abs(v.x) < (k.filets > 1 ? 9.5 : 3)) || v.y < .3) continue;
      const e = i % ids.length, ech = (.9 + (i * .381966 % 1) * .9); v.applyMatrix4(k.paroi); if (pres(v.x, v.z) && Math.abs(pres(v.x, v.z).d) < 5) continue;
      n.transformDirection(k.paroi).lerp(Y, .55).normalize(); m4.compose(v, q.setFromUnitVectors(Y, n).multiply(new THREE.Quaternion().setFromAxisAngle(Y, i * 2.39996)), new THREE.Vector3().setScalar(ech * PLT[ids[e]].ech)); L[e].push(m4.clone()); t++;
    }
    k.groupe = []; ids.forEach((id, e) => { if (!L[e].length) return; const im = new THREE.InstancedMesh(PLT[id].geo, PLT[id].mat, L[e].length); L[e].forEach((m, i) => im.setMatrixAt(i, m)); im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); k.groupe.push(im); });
  }
}
/* au pied des chutes, des embruns ; tout près, des gouttes sur la vitre */
function majCascades(dt) {
  const c = C.centre(); J.tGoutte = (J.tGoutte || 0) - dt;
  for (const k of CASCADES) {
    const [x, z] = k.pied, d = Math.hypot(x - c[0], z - c[2]); if (d > 90) continue;
    let w = dt * (QUALITE === 0 ? 14 : 45); w = Math.floor(w) + (hasard() < w % 1 ? 1 : 0); const y = sol0(x, z) + .3;
    for (let i = 0; i < w; i++) EMBRUNS.lancer(x + (hasard() - .5) * 4, y, z + (hasard() - .5) * 4, -k.nx * hasard() * 1.6, .6 + hasard() * 2.4, -k.nz * hasard() * 1.6, .1 + hasard() * .22, 1.6);
    if (d < 14 && J.tGoutte <= 0 && vitre) { J.tGoutte = 1.4; vitre.arroser(14, { pluie: .5 }); }
  }
}
/* les boîtes aux lettres : une par maison, au bord du chemin, la porte vers la route */
function faireBoites() {
  MAISONS.forEach((k, i) => {
    let m = 1e18, q = null; for (let t = 0; t < N; t += 4) { const d = (TR[t].x - k.x) ** 2 + (TR[t].z - k.z) ** 2; if (d < m) { m = d; q = TR[t]; } }
    const c = (k.x - q.x) * q.tz - (k.z - q.z) * q.tx > 0 ? 1 : -1, u = TR[(Math.round(q.s / LONG * N) + 8) % N], x = u.x + u.tz * 3.55 * c, z = u.z - u.tx * 3.55 * c, b = ROUTE['boite_' + 'ab'[i % 2]].clone();
    b.position.set(x, sol0(x, z) - .03, z); b.rotation.y = Math.atan2(-u.tz * c, u.tx * c); b.scale.setScalar(1.15); scene.add(b); boites.push(b);
  });
}
/* tout ce qui est bâti (varangue, guétali, clôture) recule jusqu'à laisser la route libre */
function reculer(g, k) {
  const v = new THREE.Vector3();
  for (let tour = 0; tour < 14; tour++) {
    g.updateWorldMatrix(true, true); let min = 99, qx = 0, qz = 0;
    g.traverse(o => { if (!o.isMesh || !o.visible || !o.geometry.attributes.position) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); const p = pres(v.x, v.z); if (p && v.y - p.y > -1.5 && Math.abs(p.d) < min) { min = Math.abs(p.d); const q = TR[p.i]; qx = q.x; qz = q.z; } } });
    if (min >= 3.7) break;
    const n = Math.hypot(k.x - qx, k.z - qz) || 1, a = 4.3 - min; k.x += (k.x - qx) / n * a; k.z += (k.z - qz) / n * a; g.position.x = k.x; g.position.z = k.z;
  }
  k.y = sol0(k.x, k.z); g.position.y = k.y + .06; if (k.porte) k.cap = g.rotation.y;
}

/* ---------------- la forêt, les kaz ---------------- */
const charger = u => new GLTFLoader().loadAsync(u);
const libre = (x, z) => { let d = 30; const p = pres(x, z); if (p) d = Math.abs(p.d) - 1.7; for (const k of KAZ) d = Math.min(d, Math.hypot(x - k.x, z - k.z) - 12, Math.hypot(x - k.porte[0], z - k.porte[1]) - 3); return d; };
const maisons = [];
let reserve = null, lointain = [], betes = [], fanjans = [], foret = null, semees = 0;
const BLOC = 60, NB = Math.ceil(LONG / BLOC), blocs = new Map(), PLT = {};
/* ce qui pousse où : [plante, nombre par tronçon selon la qualité, de, à (m du milieu), taille mini, maxi]. « r: » réserve (labo Plante 3D et Potager), « b: » labo La vie revient sur la lave, « f: » labo forêt. */
const FL = {
  cote: [['r:vacoa', [3, 5, 8], 4.5, 16, .7, 1.2], ['r:latanier-rouge', [1, 3, 4], 4, 14, .7, 1.1], ['b:biserrata', [8, 18, 30], 2.6, 8, .5, .9], ['r:geranium-rosat', [3, 6, 10], 2.4, 7, .5, .9]],
  canne: [['r:canne-a-sucre', [40, 90, 150], 3, 14, .8, 1.25], ['r:citronnelle', [8, 16, 26], 2.3, 5, .6, 1], ['r:mais', [4, 8, 14], 2.8, 8, .7, 1]],
  verger: [['r:bananier', [4, 8, 12], 3.6, 13, .7, 1.2], ['r:letchi', [1, 2, 3], 8, 18, .8, 1.1], ['r:goyavier', [3, 6, 10], 3, 10, .7, 1.1], ['r:hortensia', [4, 8, 14], 2.5, 7, .6, 1.1], ['b:biserrata', [12, 30, 55], 2.3, 8, .6, 1.1], ['r:rose-edouard', [2, 4, 6], 2.6, 6, .7, 1]],
  hauts: [['b:biserrata', [50, 110, 180], 2.3, 9, .7, 1.35], ['b:fourches', [20, 50, 85], 2.6, 10, .8, 1.5], ['b:abrupta', [40, 90, 150], 2, 7, .8, 1.6], ['f:fougere-nid-d-oiseau', [8, 16, 26], 2.6, 8, .7, 1.3], ['r:palmiste-rouge', [1, 2, 3], 5, 14, .7, 1.1], ['r:agapanthe', [3, 8, 14], 2.3, 6, .6, 1], ['b:mousse', [40, 100, 180], 2.15, 4, 2, 4]],
  volcan: [['b:lichen', [30, 80, 140], 2, 14, 1.2, 3], ['b:abrupta', [4, 9, 16], 3, 14, .5, 1], ['b:fourches', [1, 3, 5], 4, 14, .4, .8]],
  ravine: [['b:biserrata', [30, 70, 120], 2.3, 9, .8, 1.4], ['b:fourches', [12, 30, 55], 2.8, 10, .8, 1.5], ['f:fougere-nid-d-oiseau', [6, 12, 20], 2.5, 8, .7, 1.2], ['r:oiseau-de-paradis', [2, 5, 8], 3, 9, .7, 1.1], ['b:mousse', [30, 70, 130], 2.15, 5, 2, 4.5]],
  village: [['r:bougainvillier', [3, 6, 10], 3, 10, .7, 1.1], ['r:hortensia', [4, 9, 16], 2.4, 8, .6, 1.1], ['r:rose-edouard', [4, 8, 14], 2.4, 7, .7, 1], ['r:palmiste-rouge', [1, 2, 3], 5, 13, .7, 1.1], ['r:bananier', [2, 4, 7], 6, 15, .7, 1.1], ['r:geranium-rosat', [3, 8, 14], 2.3, 6, .5, .9]],
  jardins: [['r:theier', [30, 70, 120], 2.6, 14, .8, 1.1], ['r:vigne', [8, 16, 26], 3, 12, .9, 1.1], ['r:cacaoyer', [3, 6, 10], 4, 14, .8, 1.1], ['r:ylang', [2, 4, 7], 5, 16, .8, 1.1], ['r:bibasse', [2, 4, 6], 5, 15, .7, 1], ['r:agapanthe', [4, 10, 18], 2.3, 5, .6, 1]],
  paturages: [['r:agapanthe', [8, 20, 36], 2.3, 8, .7, 1.2], ['r:hortensia', [6, 14, 24], 2.6, 10, .7, 1.2], ['b:mousse', [50, 120, 200], 2.15, 9, 1.5, 3.5], ['b:abrupta', [6, 14, 24], 3, 12, .6, 1]],
  etang: [['r:oiseau-de-paradis', [4, 9, 15], 2.6, 9, .7, 1.2], ['r:vacoa', [2, 4, 6], 5, 14, .7, 1.1], ['r:latanier-rouge', [2, 3, 5], 5, 14, .7, 1], ['b:biserrata', [30, 70, 120], 2.3, 10, .8, 1.4], ['b:mousse', [20, 50, 90], 2.15, 5, 1.5, 3]]
};
FL.remparts = [['b:biserrata', [40, 90, 150], 2.7, 10, .7, 1.4], ['b:fourches', [18, 45, 80], 2.8, 11, .8, 1.5], ['b:abrupta', [24, 60, 100], 2.6, 8, .7, 1.4], ['f:fougere-nid-d-oiseau', [5, 10, 16], 5, 10, .7, 1.2], ['r:agapanthe', [2, 5, 9], 4.6, 9, .6, 1], ['b:mousse', [24, 60, 100], 2.6, 8, 2, 4]]; FL.descente = FL.remparts;
FL.hellbourg = [['r:hortensia', [16, 34, 56], 2.9, 8, .7, 1.2], ['r:agapanthe', [6, 14, 24], 2.8, 7, .7, 1.1], ['r:rose-edouard', [4, 8, 12], 3.4, 8, .8, 1.1], ['r:bougainvillier', [2, 4, 7], 6, 12, .7, 1.1], ['r:oiseau-de-paradis', [2, 5, 8], 4, 9, .7, 1], ['b:biserrata', [16, 36, 60], 2.8, 9, .7, 1.2]];
FL.faubourg = [['r:bougainvillier', [3, 6, 10], 5, 11, .8, 1.2], ['r:citronnelle', [8, 18, 30], 2.8, 7, .6, 1], ['r:bananier', [2, 5, 8], 6, 14, .7, 1.1], ['r:geranium-rosat', [4, 9, 15], 2.8, 7, .5, .9], ['b:biserrata', [12, 26, 44], 2.8, 9, .6, 1]]; FL.retour = FL.faubourg;
FL.denis = [['r:bougainvillier', [2, 4, 7], 8, 13, .8, 1.2], ['r:latanier-rouge', [1, 2, 4], 8, 15, .8, 1.1], ['r:agapanthe', [4, 9, 15], 6.4, 10, .7, 1]];
FL.barachois = [['r:latanier-rouge', [1, 3, 5], 9, 15, .8, 1.2], ['r:agapanthe', [4, 10, 16], 5.8, 10, .7, 1], ['r:citronnelle', [6, 14, 24], 5.8, 13, .6, .9]];
FL.descentesud = FL.faubourg; FL.cilaosretour = FL.hauts.map(([i, n, ...r]) => [i, n.map(v => Math.ceil(v * .5)), ...r]); FL.cilaosroute = FL.remparts;
FL.saintpierre = [['r:bougainvillier', [2, 4, 7], 8, 13, .8, 1.2], ['r:latanier-rouge', [1, 2, 4], 8, 15, .8, 1.1], ['r:oiseau-de-paradis', [2, 5, 8], 6.6, 10, .7, 1], ['r:geranium-rosat', [3, 6, 10], 6.4, 9, .5, .8]];
FL.souslevent = [['r:latanier-rouge', [1, 3, 4], 4.5, 14, .7, 1.1], ['r:vacoa', [2, 4, 7], 5, 15, .7, 1.1], ['r:citronnelle', [18, 40, 66], 2.8, 10, .6, 1], ['r:bougainvillier', [1, 2, 4], 6, 13, .7, 1.1]];
FL.saintleu = [['r:bougainvillier', [2, 5, 8], 7, 13, .8, 1.2], ['r:latanier-rouge', [1, 2, 4], 8, 15, .8, 1.1], ['r:citronnelle', [6, 14, 22], 6, 13, .6, .9]];
FL.cilaos = [['r:hortensia', [8, 18, 30], 6.4, 11, .7, 1.1], ['r:agapanthe', [6, 14, 24], 6.2, 10, .7, 1.1], ['r:vigne', [3, 7, 12], 8, 15, .9, 1.1], ['r:rose-edouard', [2, 5, 8], 6.6, 10, .8, 1.1]];
FL.descenteest = FL.ravine.concat([['r:bananier', [1, 3, 5], 5, 13, .7, 1.1], ['r:palmiste-rouge', [1, 2, 3], 5, 14, .7, 1.1]]);
FL.cannesest = [['r:canne-a-sucre', [36, 80, 130], 3.4, 14, .8, 1.25], ['r:bananier', [2, 5, 8], 5, 14, .7, 1.2], ['r:letchi', [1, 1, 2], 9, 18, .8, 1.1], ['b:biserrata', [10, 24, 40], 2.7, 8, .6, 1.1]];
FL.sainterose = [['r:oiseau-de-paradis', [2, 5, 8], 8.5, 12, .6, .9], ['r:vacoa', [2, 4, 6], 10, 16, .7, 1], ['b:biserrata', [14, 30, 50], 5.8, 12, .6, 1.1], ['r:agapanthe', [3, 8, 14], 5.8, 10, .7, 1]];
FL.cotesauvage = [['r:vacoa', [4, 8, 13], 4.5, 15, .7, 1.2], ['b:biserrata', [30, 64, 100], 2.7, 10, .7, 1.3], ['r:latanier-rouge', [1, 2, 3], 5, 14, .7, 1.1], ['b:mousse', [16, 40, 70], 2.7, 7, 1.5, 3]];
FL.sainteanne = [['r:bougainvillier', [2, 4, 7], 7, 13, .8, 1.2], ['r:oiseau-de-paradis', [2, 6, 10], 6, 10, .7, 1.1], ['r:palmiste-rouge', [1, 2, 3], 8, 15, .7, 1.1], ['r:agapanthe', [4, 9, 15], 5.8, 10, .7, 1]];
FL.retourest = FL.faubourg;
FL.saintpaul = FL.saintleu; FL.saintemarie = FL.saintpierre; FL.saintesuzanne = FL.sainteanne; FL.saintandre = FL.saintpierre; FL.saintbenoit = FL.sainteanne; FL.bourgrose = FL.sainterose; FL.plaine = [['r:hortensia', [8, 18, 30], 6.4, 11, .7, 1.1], ['r:agapanthe', [6, 14, 24], 6.2, 10, .7, 1.1], ['r:goyavier', [2, 4, 7], 9, 15, .8, 1.1], ['r:rose-edouard', [2, 5, 8], 6.6, 10, .8, 1.1]];
FL.cotenord = FL.souslevent; FL.cannesnord = FL.cannesest; FL.letchinord = FL.cannesest; FL.retournord = FL.faubourg; FL.rivest = FL.cotesauvage;
FL.tamarins = [['r:citronnelle', [20, 46, 76], 6, 24, .7, 1.2], ['r:latanier-rouge', [1, 3, 4], 7, 26, .7, 1.1], ['r:bougainvillier', [2, 4, 6], 7.5, 22, .8, 1.3], ['r:vacoa', [1, 3, 5], 8, 26, .7, 1.1]];
const FLORE = ZONES.map(z => FL[z.id]);
async function faireFlore() {
  reserve = window.KwFX_RESERVE.creer({ THREE, GLTFLoader, base: './voisins/commun/reserve/' }); reserve.clarte(.8);
  const SB = window.KwFX_SOUSBOIS, [L, F] = SB ? await Promise.all([SB.chargerPlantes({ THREE, base: './voisins/reverdir-labo/modeles/' }), SB.chargerPlantes({ THREE, base: './voisins/sousbois-labo/modeles/' })]) : [{}, {}];
  const matieres = new Map(), matiere = dessin => { if (matieres.has(dessin)) return matieres.get(dessin);
    const m = new THREE.MeshStandardMaterial({ map: dessin, alphaTest: .42, side: THREE.DoubleSide, roughness: .8 });
    m.onBeforeCompile = sh => { sh.uniforms.uT = U.uT;
      sh.vertexShader = 'attribute vec4 aC; varying vec4 vC; uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vC = aC; { vec3 kb = instanceMatrix[3].xyz; float hh = max(0., position.y * length(instanceMatrix[1].xyz)), k = uT * 1.3 + kb.x * .62 + kb.z * .48; transformed.xz += vec2(sin(k) + .4 * sin(k * 2.3), cos(k * .83)) * hh * hh * .04 / length(instanceMatrix[1].xyz); }');
      sh.fragmentShader = 'varying vec4 vC;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'vec4 te = texture2D(map, vMapUv); vec3 cc = vC.a < .5 ? vC.rgb * vC.rgb * .6 : te.rgb * te.rgb * 2.1 * vC.rgb * vC.rgb; diffuseColor = vec4(cc, vC.a < .5 ? 1. : te.a);'); };
    matieres.set(dessin, m); return m; };
  for (const liste of FLORE) for (const [id] of liste) {
    if (id in PLT) continue; const [o, nom] = id.split(':');
    try {
      if (o === 'r') { const P = await reserve.plante(nom); PLT[id] = { geo: P.geometrie('b'), mat: P.matiere, ech: P.echelle, r: .5 }; }
      else { const P = (o === 'b' ? L : F)[nom]; PLT[id] = { geo: P.b, mat: matiere(P.dessin), ech: P.e * 32767 / 32000, r: P.r }; }
      const G = PLT[id].geo; if (!G.boundingBox) G.computeBoundingBox(); const B = G.boundingBox, e = PLT[id].ech; PLT[id].large = Math.max(-B.min.x, B.max.x, -B.min.z, B.max.z) * e; PLT[id].haut = B.max.y * e;
    } catch (e) { console.warn('plante', id, e.message); PLT[id] = null; }
  }
}
function semerBloc(b) {
  const g = new THREE.Group(), zi = zoneDe(Math.min(LONG - 1, (b + .5) * BLOC)), m4 = new THREE.Matrix4(), qa = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  FLORE[zi].forEach(([id, nb, de, a, e0, e1], e) => {
    const P = PLT[id], n = nb[QUALITE]; if (!P || !n) return; const im = new THREE.InstancedMesh(P.geo, P.mat, n); let k = 0;
    for (let j = 0; j < n * 2 && k < n; j++) {
      const h = f => ((j + 1) * f + e * .317 + b * .1373) % 1, s = (b + h(.7548776662)) * BLOC; if (s >= LONG) continue;
      const q = TR[Math.floor(s / LONG * N) % N], c = j % 2 ? 1 : -1, ech = e0 + h(.414214) * (e1 - e0), d = de + Math.pow(h(.5698402909), 1.3) * (a - de), x = q.x + q.tz * d * c + h(.618034) - .5, z = q.z - q.tx * d * c + h(.381966) - .5, pr = pres(x, z);
      if ((pr && (P.haut * ech > .22 ? Math.abs(pr.d) - P.large * ech < 2.75 : Math.abs(pr.d) < 2.2)) || MAISONS.some(K => Math.hypot(x - K.x, z - K.z) < 14) || GUES.some(g => Math.hypot(x - g.x, z - g.z) < g.demi * 1.3) || dansSite(x, z) || enMer(x, z, 8) || dansRapide(x, z, P.large * ech > 1 ? 3 : 0) || dansVille(x, z, .6) || (x > 1650 && z < -1200 && surLave(x, z) > .3) || d - P.large * ech < 2.9 && P.haut * ech > .5 || (P.haut * ech > .6 && presCarrefour(x, z, 24)) || (q.v > .3 && c < 0 && (P.haut * ech > .9 || Math.abs(pr ? pr.d : 9) < 4.3))) continue;
      m4.compose(new THREE.Vector3(x, sol0(x, z) - .05, z), qa.setFromAxisAngle(Y, j * 2.39996), new THREE.Vector3(ech, ech, ech).multiplyScalar(P.ech)); im.setMatrixAt(k++, m4);
    }
    im.count = k; im.receiveShadow = true; im.castShadow = !/mousse|lichen/.test(id); im.computeBoundingSphere(); g.add(im); semees += k;
  });
  scene.add(g); return g;
}
function majFlore(s, tout) {
  const voulu = new Set(), bl = i => voulu.add(Math.min(NB - 1, Math.floor(TR[i].s / BLOC))), i = J.i || 0, pb = Math.round(BLOC / PASR), T = TRONCS[TR[i].t]; bl(i); for (let k = 1; k <= 4; k++) bl(plusLoin(i, k * pb, J.choix));
  for (let k = 1; k <= 2; k++) { const j = i - k * pb; bl(j >= T.i0 ? j : T.i0 ? Math.max(0, T.de + (j - T.i0)) : ((j % N0) + N0) % N0); }
  /* au carrefour, on voit déjà le début des trois routes */
  if (!TR[i].t && J.choix == null) for (let t = 1; t < TRONCS.length; t++) if (i < TRONCS[t].de && i > TRONCS[t].de - 2.4 * pb) { bl(TRONCS[t].i0); bl(TRONCS[t].i0 + pb); }
  for (const [b, g] of blocs) if (!voulu.has(b)) { scene.remove(g); g.children.forEach(m => { semees -= m.count; m.dispose(); }); blocs.delete(b); }
  for (const b of voulu) if (!blocs.has(b)) { blocs.set(b, semerBloc(b)); if (!tout) break; }
}
/* les grands arbres au loin : les photos prises au labo Plante 3D */
const ARBRES = { tamarins: [['choca-vert', 9, 1.1], ['flamboyant', 14, .8], ['cocotier', 16, .9], ['filao', 16, 1]], saintpaul: [['cocotier', 11, 1], ['badamier', 14, 1], ['flamboyant', 13, .9]], cotenord: [['cocotier', 11, 1], ['vacoa', 8, 1.2], ['filao', 12, 1]], saintemarie: [['cocotier', 11, 1], ['flamboyant', 13, .9], ['manguier', 18, 1]], cannesnord: [['canne-a-sucre', 7, 1.2], ['manguier', 16, 1]], saintesuzanne: [['cocotier', 11, 1], ['frangipanier-blanc', 10, 1.2], ['badamier', 14, 1]], letchinord: [['letchi', 11, 1], ['canne-a-sucre', 7, 1.2], ['bananier', 9, 1]], saintandre: [['letchi', 14, 1], ['cocotier', 11, 1], ['frangipanier-rose', 10, 1.2]], retournord: [['letchi', 11, 1], ['manguier', 14, 1], ['flamboyant', 12, 1]], plaine: [['tamarin-des-hauts', 16, 1.2], ['fanjan', 12, 1.3], ['palmiste-rouge', 11, 1.1]], rivest: [['badamier', 13, 1], ['tan-rouge', 14, 1.2], ['vacoa', 9, 1.1]], bourgrose: [['cocotier', 11, 1], ['badamier', 13, 1], ['letchi', 14, 1]], saintbenoit: [['cocotier', 11, 1], ['letchi', 14, 1], ['flamboyant', 13, .9]], descentesud: [['manguier', 14, 1], ['flamboyant', 11, 1], ['canne-a-sucre', 7, 1.2]], saintpierre: [['cocotier', 12, 1], ['flamboyant', 12, .9], ['frangipanier-rose', 10, 1.2]], souslevent: [['cocotier', 11, 1], ['filao', 12, 1], ['choca-vert', 12, 1]], saintleu: [['cocotier', 11, 1], ['frangipanier-blanc', 10, 1.2], ['flamboyant', 13, .9]], cilaosroute: [['fanjan', 24, 1.5], ['tamarin-des-hauts', 30, 1.4]], cilaos: [['fanjan', 12, 1.2], ['tamarin-des-hauts', 18, 1.2], ['frangipanier-blanc', 12, 1.1]], cilaosretour: [['fanjan', 9, 1.4], ['tan-rouge', 14, 1.2]], descenteest: [['fanjan', 8, 1.5], ['tan-rouge', 13, 1.3], ['palmiste-rouge', 10, 1.1], ['badamier', 14, 1.1]], cannesest: [['letchi', 11, 1], ['canne-a-sucre', 7, 1.2], ['bananier', 9, 1]], sainterose: [['cocotier', 11, 1], ['badamier', 13, 1], ['vacoa', 9, 1.1]], cotesauvage: [['vacoa', 8, 1.2], ['cocotier', 11, 1], ['badamier', 13, 1]], sainteanne: [['cocotier', 11, 1], ['letchi', 14, 1], ['frangipanier-rose', 10, 1.2]], retourest: [['letchi', 11, 1], ['manguier', 14, 1], ['badamier', 14, 1]], village: [['cocotier', 16, 1], ['frangipanier-rose', 8, 1.2], ['flamboyant', 15, 1], ['manguier', 20, 1]], jardins: [['frangipanier-blanc', 9, 1.2], ['bougainvillier', 8, 1.2], ['letchi', 18, 1]], paturages: [['tamarin-des-hauts', 16, 1.2], ['latanier-rouge', 22, 1]], etang: [['badamier', 12, 1], ['filao', 14, 1], ['palmiste-rouge', 11, 1]], cote: [['cocotier', 13, 1], ['filao', 9, 1], ['vacoa', 7, 1]], canne: [['canne-a-sucre', 6, 1.2], ['manguier', 18, .9]], verger: [['letchi', 9, 1], ['manguier', 10, 1], ['bananier', 7, 1], ['flamboyant', 14, 1]], hauts: [['fanjan', 7, 1.55], ['fanjan-male', 8, 1.4], ['tamarin-des-hauts', 12, 1.35], ['tan-rouge', 13, 1.2]], volcan: [['choca-vert', 12, 1]], ravine: [['fanjan', 7, 1.4], ['badamier', 14, 1], ['tan-rouge', 13, 1.1]], remparts: [['fanjan', 24, 1.5], ['tamarin-des-hauts', 30, 1.4], ['tan-rouge', 28, 1.3]], descente: [['fanjan', 24, 1.5], ['tamarin-des-hauts', 30, 1.4]], hellbourg: [['fanjan', 9, 1.3], ['tamarin-des-hauts', 18, 1.2], ['bougainvillier', 9, 1.2]], faubourg: [['flamboyant', 11, 1], ['manguier', 14, 1], ['cocotier', 12, 1]], retour: [['letchi', 11, 1], ['manguier', 14, 1], ['flamboyant', 11, 1]], denis: [['flamboyant', 11, .9], ['frangipanier-blanc', 9, 1.2], ['manguier', 34, 1]], barachois: [['cocotier', 13, 1], ['badamier', 14, 1]] };
async function faireGrands() {
  const LO = window.KwFX_PLANTES_LOIN; if (!LO) return; const par = {};
  ZONES.forEach((z, zi) => (ARBRES[z.id] || []).forEach(([id, de, t], e) => {
    const debut = zi ? ZONES[zi - 1].fin : 0, lg = (Math.min(1, z.fin) - debut) * LONG, n = Math.round(lg / [12, 7, 4.5][QUALITE] / (id === 'canne-a-sucre' ? .35 : id === 'choca-vert' ? 3 : 1)), L = par[id] || (par[id] = []);
    for (let k = 0, m = 0; m < n && k < n * 6; k++) {
      const s = debut * LONG + (((k + 1) * .7548776662 + e * .31) % 1) * lg, q = TR[Math.floor(s / LONG * N) % N], cote = k % 2 ? 1 : -1, d = de + (((k + 1) * .5698402909) % 1) ** 1.4 * 45, x = q.x + q.tz * d * cote, zz = q.z - q.tx * d * cote, y = sol0(x, zz), pr = pres(x, zz);
      if ((pr && Math.abs(pr.d) < de - 1) || y < .5 || enMer(x, zz, 12) || dansRapide(x, zz, 4) || dansVille(x, zz, 5) || devantMonument(x, zz) || (x > 1650 && zz < -1200 && surLave(x, zz) > .2) || (q.v > .3 && d < 26) || presCarrefour(x, zz, 26) || MAISONS.some(K => Math.hypot(x - K.x, zz - K.z) < 17) || GUES.some(g => Math.hypot(x - g.x, zz - g.z) < 14) || dansSite(x, zz)) continue;
      L.push([x, y - .1, zz, t * (.8 + (k * .381966 % 1) * .45), k * 2.39996]); m++;
    }
  }));
  for (const a of (faireVille.voies && faireVille.voies.arbres) || []) (par['latanier-rouge'] || (par['latanier-rouge'] = [])).push([a[0], a[1] - .05, a[2], a[3] * 1.5, a[4]]); /* le terre-plein de la route rapide */
  for (const id in par) try { const C = await LO.charger({ THREE, renderer: R, url: './voisins/commun/arbres-loin/' + id }); lointain.push({ C, F: LO.foret({ THREE, scene, cliche: C, places: par[id], ombreSol: true }) }); } catch (e) { console.warn('photos', id, e.message); }
}
async function faireFanjans() {
  const K = window.KwFX_PLANTES, V = window.KwFX_PLANTES_RENDU; if (!K || !V || QUALITE === 0) return;
  const organes = await V.charger({ THREE, GLTFLoader, url: './voisins/flore3d-labo/modeles/lot4.glb' }), places = [.52, .56, .6, .64, .68].map(v => v * N0 / N);
  for (let i = 0; i < places.length; i++) {
    const P = K.naitre(K.especes.fanjan, { graine: 3 + i, altitude: 900 }); P.avancer(24 * 365 * (4 + i % 3 * 2));
    const q = TR[Math.round(places[i] * N) % N], cote = i % 2 ? 1 : -1, g = new THREE.Group(); g.position.set(q.x + q.tz * 7 * cote, 0, q.z - q.tx * 7 * cote); g.scale.setScalar(1.35); g.position.y = sol0(g.position.x, g.position.z) - .05; scene.add(g);
    fanjans.push({ g, v: V.creer({ THREE, scene: g, plante: P, organes, budget: 22000 }) });
    await new Promise(r => setTimeout(r));
  }
}
/* les bêtes : celles du Bestiaire et de la Basse-cour (dans la réserve), chacune dans son paysage */
const faune = [];
const BETES = [['tamarins', 'paille-en-queue', 4, 1.6, 10], ['saintpaul', 'merle-maurice', 4, 2.2, .02], ['cotenord', 'paille-en-queue', 4, 1.6, 7], ['saintemarie', 'merle-maurice', 3, 2.2, .02], ['cannesnord', 'eurema', 5, 2.4, .8], ['saintesuzanne', 'paille-en-queue', 3, 1.6, 8], ['letchinord', 'chevre', 4, 1, .02], ['saintandre', 'poule-rousse', 4, 1.3, .02], ['plaine', 'vache', 3, 1, .02], ['plaine', 'tectec', 3, 3, .02], ['bourgrose', 'poule-rousse', 3, 1.3, .02], ['saintbenoit', 'merle-maurice', 3, 2.2, .02], ['saintpierre', 'merle-maurice', 4, 2.2, .02], ['souslevent', 'paille-en-queue', 4, 1.6, 7], ['saintleu', 'merle-maurice', 3, 2.2, .02], ['cilaosroute', 'paille-en-queue', 5, 1.6, 9], ['cilaos', 'poule-rousse', 4, 1.3, .02], ['cilaos', 'merle-maurice', 3, 2.2, .02], ['descentesud', 'vache', 4, 1, .02], ['descenteest', 'vierge', 3, 2.8, .02], ['descenteest', 'salamide', 4, 2.2, 1], ['cannesest', 'eurema', 6, 2.4, .8], ['sainterose', 'poule-rousse', 3, 1.3, .02], ['cotesauvage', 'paille-en-queue', 5, 1.6, 7], ['sainteanne', 'merle-maurice', 3, 2.2, .02], ['retourest', 'chevre', 4, 1, .02], ['village', 'poule-rousse', 6, 1.3, .02], ['village', 'merle-maurice', 4, 2.2, .02], ['village', 'monarque-africain', 6, 2.4, 1], ['jardins', 'vierge', 4, 2.8, .02], ['jardins', 'eurema', 10, 2.4, .9], ['jardins', 'monarque-africain', 5, 2.4, 1.1], ['paturages', 'vache', 8, 1, .02], ['paturages', 'chevre', 6, 1, .02], ['paturages', 'merle-maurice', 3, 2.2, .02], ['etang', 'canard-barbarie', 8, 1.3, .02], ['etang', 'paille-en-queue', 3, 1.6, 8], ['etang', 'papillon-pature', 6, 2.2, 1], ['cote', 'paille-en-queue', 6, 1.6, 7], ['cote', 'merle-maurice', 3, 2.2, .02], ['canne', 'chevre', 5, 1, .02], ['canne', 'eurema', 8, 2.4, .8], ['verger', 'poule-rousse', 8, 1.3, .02], ['verger', 'canard-barbarie', 4, 1.3, .02], ['verger', 'vache', 3, 1, .02], ['verger', 'papillon-pature', 8, 2.2, 1], ['hauts', 'tectec', 7, 3, .02], ['hauts', 'merle-pei', 5, 2.4, .02], ['hauts', 'vierge', 4, 2.8, .02], ['hauts', 'tangue', 4, 2.2, 0], ['volcan', 'tectec', 3, 3, .02], ['ravine', 'vierge', 3, 2.8, .02], ['ravine', 'salamide', 5, 2.2, 1], ['ravine', 'tangue', 3, 2.2, 0], ['remparts', 'paille-en-queue', 6, 1.6, 9], ['remparts', 'tectec', 5, 3, .02], ['descente', 'paille-en-queue', 6, 1.6, 9], ['hellbourg', 'merle-maurice', 4, 2.2, .02], ['hellbourg', 'poule-rousse', 4, 1.3, .02], ['hellbourg', 'eurema', 6, 2.4, .9], ['denis', 'merle-maurice', 5, 2.2, .18], ['barachois', 'paille-en-queue', 3, 1.6, 9], ['barachois', 'merle-maurice', 5, 2.2, .18]];
async function faireFaune() {
  let n = 0;
  for (const [zid, id, nb, ech, haut] of BETES) for (let k = 0; k < nb; k++) {
    let a; try { a = await reserve.animal(id, { decalage: k * .7 + .2 }); } catch (e) { console.warn('bête', id, e.message); break; }
    const debut = zoneId(zid).debut, fin = Math.min(1, zoneId(zid).fin), u = TR[Math.floor((debut + (fin - debut) * ((k + .5 + (n % 7) * .06) / nb)) * N) % N], c = ++n % 2 ? 1 : -1;
    const gros = /chevre|vache/.test(id), vole = /papillon|eurema|salamide|paille/.test(id), d = gros ? 6 + n % 3 : vole ? 2 + (n * .414 % 1) * 2 : 4 + (n * .414 % 1) * .8, x = u.x + u.tz * d * c, z = u.z - u.tx * d * c, g = new THREE.Group();
    g.add(a.objet); g.scale.setScalar(ech); g.position.set(x, sol0(x, z) + haut, z); g.rotation.y = n * 2.39996; scene.add(g);
    for (const geste of ['pose', 'fouiller', 'debout']) if (a.gestes.includes(geste)) { a.geste(geste, 0); break; }
    if (/paille/.test(id)) a.geste('plane', 0);
    faune.push({ id, a, g, x, z, y: sol0(x, z) + haut, haut, cap: g.rotation.y, c, u, peur: 0, t: n, gros, vole });
  }
}
function majFaune(dt) {
  const c = C.centre();
  for (const b of faune) {
    const d = Math.hypot(b.g.position.x - c[0], b.g.position.z - c[2]); b.g.visible = d < (b.gros ? 110 : 65); if (d > 80 && !b.gros) continue; if (d > 130) continue;
    b.t += dt; const vole = b.vole, tangue = b.id === 'tangue';
    if (b.gros) { } else if (vole) { const r = /paille/.test(b.id) ? 9 : .8, x = b.x + Math.sin(b.t * .8 * (r > 1 ? .4 : 1)) * r, z = b.z + Math.cos(b.t * .57 * (r > 1 ? .55 : 1)) * r; b.g.rotation.y = Math.atan2(x - b.g.position.x, z - b.g.position.z); b.g.position.set(x, Math.max(sol0(x, z) + .3, b.y + Math.sin(b.t * 2.3) * .25), z); }
    else {
      if (d < (tangue ? 6 : 7) && !b.peur) { b.peur = 6; const g = b.a.gestes.includes('battement') ? 'battement' : 'marche'; if (b.a.gestes.includes(g)) b.a.geste(g, .15); }
      if (b.peur) {
        b.peur = Math.max(0, b.peur - dt); const vol = b.a.gestes.includes('battement'), ax = b.u.tz * b.c, az = -b.u.tx * b.c, v = vol ? 3.2 : .9;
        if (b.peur > 3) { b.g.position.x += ax * v * dt; b.g.position.z += az * v * dt; if (vol) b.g.position.y += 1.6 * dt; b.g.rotation.y = Math.atan2(ax, az); }
        if (!b.peur && d > 14) { b.g.position.set(b.x, b.y, b.z); b.g.rotation.y = b.cap; for (const g of ['pose', 'fouiller', 'debout']) if (b.a.gestes.includes(g)) { b.a.geste(g, .2); break; } } else if (!b.peur) b.peur = .5;
      }
      if (!b.a.gestes.includes('battement')) b.g.position.y = sol0(b.g.position.x, b.g.position.z);
    }
    if (d < 45) b.a.maj(dt);
  }
}
/* Saint-Denis : monuments, trottoirs, réverbères, palmiers ; le Barachois et ses canons */
const batis = [], effacer = creerEcran(THREE), VX = window.KwFX_VITRAUX && new URLSearchParams(location.search).get('vitraux') !== '0' ? window.KwFX_VITRAUX : null;
async function faireVille() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 }), un = async nom => {
    const g = (await charger((nom[0] === '.' ? nom : 'modeles/ville/' + nom) + '.glb')).scene, A = []; g.updateMatrixWorld(true);
    g.traverse(o => { if (!o.isMesh) return; const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(o.matrixWorld); const cs = q.attributes.color; for (const a of Object.keys(q.attributes)) if (a !== 'position' && a !== 'normal') q.deleteAttribute(a); const c = o.material.color, n = q.attributes.position.count, k = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const f = cs ? cs.getX(i) * 1.5 : 1; k[i * 3] = c.r * f; k[i * 3 + 1] = c.g * f; k[i * 3 + 2] = c.b * f; } q.setAttribute('color', new THREE.BufferAttribute(k, 3)); if (VX) VX.marquer(q, o.material, { id: nom.split('/').pop().replace(/-loin$/, '') }, THREE.BufferAttribute); A.push(q); });
    const G = mergeGeometries(A); G.computeBoundingSphere(); return G; };
  const MO = './voisins/monuments-labo/modeles/'; faireVille.pres = b => un(MO + b.f);
  faireVille.poser = async b => { try { const m = new THREE.Mesh(await un(b.labo ? MO + b.f + '-loin' : b.f), mat); if (b.labo) { b.m = m; b.loin = m.geometry; m.kwR = 340; } if (b.pont) { m.kwC = new THREE.Vector3(b.x + PONT.ux * 78, b.y, b.z + PONT.uz * 78); m.kwR = 430; } m.position.set(b.x, b.y + .06, b.z); m.rotation.y = b.cap; m.castShadow = m.receiveShadow = true; m.name = b.f; scene.add(m); batis.push(m); } catch (e) { b.rate = true; console.warn('ville', b.f, e.message); } };
  for (const b of VILLE) if (!b.labo) await faireVille.poser(b);
  /* les vitres brillent un peu, les murs non */
  mat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n { float l = max(vColor.r, vColor.g); roughnessFactor = mix(.24, roughnessFactor, clamp(step(vColor.b, vColor.r * 2.2) + step(.05, l), 0., 1.)); }'); };
  /* vitres et vitraux (KwFX Vitraux, 26 déc. 2026) : après le réglage ci-dessus, qu'il garde ; ?vitraux=0 rend l'ancien verre */
  if (VX) window.KwFX_VITRAUX.fondre(mat);
  try { faireVille.rues = await dessiner({ THREE, scene, cam, charger, mat, P: RUE, qualite: QUALITE, batis }); } catch (e) { console.warn('rues', e.message); }
  try { faireVille.voies = await dessinerVoies({ THREE, scene, TR, TRONCS, PASR, ZONES, zoneDe, suiv, un, mat, batis, sol0, RAL, qualite: QUALITE }); } catch (e) { console.warn('voies', e.message); }
  try { faireVille.stands = await dessinerStands({ THREE, scene, STANDS, un, mat, batis, cam, qualite: QUALITE }); } catch (e) { console.warn('vendeurs', e.message); }
  const zd = zoneId('denis'), zb = zoneId('barachois'), i0 = Math.ceil(zd.debut * N) + 40, i1 = Math.floor(zd.fin * N) - 10, j1 = Math.floor(zb.fin * N) - 60;
  /* les trottoirs : bordure de basalte et dalles claires */
  const pave = new THREE.MeshStandardMaterial({ roughness: .9, vertexColors: true });
  pave.onBeforeCompile = sh => { sh.vertexShader = 'varying vec3 vM;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vM = position;'); sh.fragmentShader = 'varying vec3 vM;\nfloat hp(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { vec2 c = vM.xz / .5, i = floor(c), f = fract(c); float j = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)); diffuseColor.rgb *= (.82 + .3 * hp(i)) * mix(.62, 1., smoothstep(.02, .07, j)); }'); };
  const RUES = [['saintpierre', 5.9], ['saintleu', 5.2], ['cilaos', 5.6], ['sainterose', 5], ['sainteanne', 5.2], ['saintpaul', 5.6], ['saintemarie', 5.2], ['saintesuzanne', 5.2], ['saintandre', 5.6], ['bourgrose', 5], ['saintbenoit', 5.4], ['plaine', 5.2]].map(([id, l]) => { const z = zoneId(id); return [Math.ceil(z.debut * N) + 40, Math.floor(z.fin * N) - 40, l, id]; });
  for (const [a, b, larg] of [[i0, i1, 5.9], [i1, j1, 5.2], ...RUES]) for (const c of [1, -1]) for (let d0 = a; d0 < b; d0 += 160) {
    const P = [], C2 = [], I = []; let n = 0; const prof = [[2.98, -.05, .2], [2.98, .15, .26], [3.2, .16, .3], [3.22, .15, .62], [larg, .16, .62], [larg + .02, -.1, .5]];
    for (let i = d0; i <= Math.min(b, d0 + 160); i += 4, n++) { const q = TR[i]; for (const [d, h, g] of prof) { P.push(q.x + q.tz * d * c, q.y + h, q.z - q.tx * d * c); C2.push(g * .98, g * .95, g * .88); } if (n) for (let k = 0; k < 5; k++) { const x = (n - 1) * 6 + k, y = x + 6; c > 0 ? I.push(x, x + 1, y, x + 1, y + 1, y) : I.push(x, y, x + 1, x + 1, y, y + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C2, 3)); g.setIndex(I); g.computeVertexNormals(); pave.side = THREE.DoubleSide; const m = new THREE.Mesh(g, pave); m.receiveShadow = true; m.userData.sol = true; scene.add(m); batis.push(Object.assign(m, { kwC: new THREE.Vector3(P[0], P[1], P[2]) }));
  }
  const mat2 = mat.clone(); const serie = (G, places, mt) => { for (let a = 0; a < places.length; a += 8) { const lot = places.slice(a, a + 8), im = new THREE.InstancedMesh(G, mt || mat, lot.length), m = new THREE.Matrix4(), e = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0); lot.forEach(([x, y, z, r, t], k) => im.setMatrixAt(k, m.compose(new THREE.Vector3(x, y, z), e.setFromAxisAngle(Y, r), new THREE.Vector3(1, 1, 1).multiplyScalar(t || 1)))); im.castShadow = true; im.computeBoundingSphere(); im.kwC = im.boundingSphere.center.clone(); im.kwHaut = mt !== mat2; scene.add(im); batis.push(im); } };
  try { const L = []; for (const [a, b] of [[i0, j1], ...RUES]) for (let i = a + 20, k = 0; i < b; i += Math.round(26 / PASR), k++) { const q = TR[i], c = k % 2 ? 1 : -1, x = q.x + q.tz * 3.55 * c, z = q.z - q.tx * 3.55 * c; if (surPassage(RAL, x, z, 3) || (q.ral && Math.abs(q.s - q.ral.s) < 9)) continue; L.push([x, q.y + .14, z, Math.atan2(-q.tz * c, q.tx * c)]); } serie(await un('lampadaire'), L); } catch (e) { console.warn('réverbères', e.message); }
  try { const L = []; for (let i = i1 + 90, k = 0; i < j1; i += Math.round(15 / PASR), k++) { const q = TR[i]; for (const c of k % 2 ? [1] : [1, -1]) { const d = c > 0 ? 9 : 8.4, x = q.x + q.tz * d * c, z = q.z - q.tx * d * c; if (z < sud(x) - 9) L.push([x, sol0(x, z), z, k * 2.39996, .62 + (k * .381966 % 1) * .3]); } }
    for (const [a, b, , id] of RUES) if (/pierre|leu|paul|marie|benoit/.test(id)) for (let i = a + 60, k = 0; i < b; i += Math.round(24 / PASR), k++) { const q = TR[i]; for (const c of [1, -1]) { const x = q.x + q.tz * 8.2 * c, z = q.z - q.tx * 8.2 * c; if (!dansVille(x, z, 2.5) && !devantMonument(x, z) && !MAISONS.some(K => Math.hypot(x - K.x, z - K.z) < 12)) L.push([x, sol0(x, z), z, k * 2.39996, .6 + (k * .381966 % 1) * .3]); } } mat2.side = THREE.DoubleSide; serie(await un('palmier-colonne-loin'), L, mat2); } catch (e) { console.warn('palmiers', e.message); }
  try { const q = TR[Math.floor(milieu('barachois', .52) * N)], G = await un('batterie-loin'); G.computeBoundingBox(); const c = G.boundingBox.getCenter(new THREE.Vector3()); G.translate(-c.x, -G.boundingBox.min.y, -c.z); G.rotateY(Math.PI); const d = 17, x = q.x + q.tz * d, z = q.z - q.tx * d, m = new THREE.Mesh(G, mat); m.position.set(x, sol0(x, z), z); m.castShadow = m.receiveShadow = true; scene.add(m); batis.push(m); } catch (e) { console.warn('canons', e.message); }
}
/* le détail d'un monument se charge quand on approche, et se rend quand on s'éloigne */
let villeEnCours = false;
function majVille() {
  if (faireVille.rues) faireVille.rues.maj(); if (faireVille.stands) faireVille.stands.maj();
  /* la version de loin arrive à un kilomètre, une à la fois, la plus proche d'abord */
  if (!villeEnCours && faireVille.poser) { let c = null, m = 1000; for (const b of VILLE) if (b.labo && !b.m && !b.rate) { const d = Math.hypot(b.x - cam.position.x, b.z - cam.position.z); if (d < m) { m = d; c = b; } } if (c) { villeEnCours = true; faireVille.poser(c).then(() => { villeEnCours = false; }); } }
  if (QUALITE === 0) return; for (const b of VILLE) if (b.m) {
    const d = Math.hypot(b.x - cam.position.x, b.z - cam.position.z);
    if (d < 190 && !b.pres && !villeEnCours && !b.rate) { villeEnCours = true; faireVille.pres(b).then(g => { b.pres = g; }, e => { b.rate = true; console.warn('monument', b.f, e.message); }).then(() => { villeEnCours = false; }); }
    if (b.pres && d > 420) { b.pres.dispose(); b.pres = null; b.m.geometry = b.loin; } else if (b.pres) b.m.geometry = d < 130 ? b.pres : b.loin;
  }
}
/* les plantes et les objets qu'on ajoute au jardin restent de l'autre côté du bas-côté */
function degager(g, pieces) {
  const deja = new Set(pieces), v = new THREE.Vector3(), m = new THREE.Matrix4(); g.updateMatrixWorld(true);
  g.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || deja.has(o) || !o.geometry.attributes.position) return; const P = o.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 400));
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) { if (o.isInstancedMesh) { o.getMatrixAt(k, m); m.premultiply(o.matrixWorld); } else m.copy(o.matrixWorld); let trop = false;
      for (let i = 0; i < P.count && !trop; i += st) { v.fromBufferAttribute(P, i).applyMatrix4(m); const p = pres(v.x, v.z); if (p && Math.abs(p.d) < 2.9 && v.y - p.y < 5) trop = true; }
      if (trop) { if (o.isInstancedMesh) { o.setMatrixAt(k, new THREE.Matrix4().makeScale(0, 0, 0)); o.instanceMatrix.needsUpdate = true; } else o.visible = false; } } });
}
async function faireKaz() {
  for (const k of MAISONS) {
    const g = (await charger('./voisins/kwfx-kaz-labo/blender/' + k.f + '.glb')).scene;
    k.y = sol0(k.x, k.z); g.position.set(k.x, k.y + .06, k.z); g.rotation.y = k.cap; g.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material && o.material.name === 'kw_herbe') o.visible = false; } }); reculer(g, k); scene.add(g);
    maisons.push(g); const pieces = []; g.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh) pieces.push(o); });
    if (!(k.decor && QUALITE === 0)) try { betes.push({ h: await reserve.habiller(g, { promener: !k.decor }), k }); } catch (e) { console.warn('kaz', e.message); }
    degager(g, pieces); try { fondre(g, pieces); } catch (e) { console.warn('kaz réunie', e.message); }
  }
}

/* ---------------- le car courant d'air ---------------- */
const dansGue = (x, z) => GUES.some(g => Math.abs((x - g.x) * g.tx + (z - g.z) * g.tz) < g.demi * 1.1 && Math.abs((x - g.x) * g.tz - (z - g.z) * g.tx) < 6 && sol0(x, z) < g.niveau);
/* le pilote à grande vitesse : fermeté (1/s), regard devant (s), regard pour la courbe (s), et la poussée de côté admise en virage (m/s²), plus douce que pour une petite voiture. */
const PIL = [.9, .35, .7, 1.7], VID = 'courant-dair', NEZ = 3.7, MER_BORD = -549;
/* [paysage, place (0 à 1), côté, écart au chemin (m), véhicule] : garés au bord, on passe devant */
const gares = [];
/* une maison a des centaines de petites pièces : on réunit celles qui ont la même matière, pour bien moins de dessins à chaque image.
   Les pièces que « habiller » a cachées ou retirées restent comme elles sont ; l'aspect ne change pas. */
function fondre(g, pieces) {
  g.updateWorldMatrix(true, true); const inv = g.matrixWorld.clone().invert(), lots = new Map(), m = new THREE.Matrix4();
  for (const o of pieces) {
    let p = o; while (p && p !== g && p.visible) p = p.parent; const G = o.geometry;
    if (p !== g || !G.attributes.position || Array.isArray(o.material) || Object.keys(G.morphAttributes).length || m.multiplyMatrices(inv, o.matrixWorld).determinant() <= 0) continue;
    const C2 = new THREE.BufferGeometry();
    for (const nom of Object.keys(G.attributes).sort()) { const a = G.attributes[nom], t = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) t[i * a.itemSize + j] = a.getComponent(i, j); C2.setAttribute(nom, new THREE.BufferAttribute(t, a.itemSize)); }
    C2.setIndex(G.index ? Array.from(G.index.array) : Array.from({ length: G.attributes.position.count }, (_, i) => i)); C2.applyMatrix4(m);
    const cle = o.material.uuid + '|' + Object.keys(C2.attributes).map(n => n + C2.attributes[n].itemSize); if (!lots.has(cle)) lots.set(cle, []); lots.get(cle).push([o, C2]);
  }
  for (const L of lots.values()) {
    if (L.length < 2) continue; const G = mergeGeometries(L.map(x => x[1])); if (!G) continue;
    const f = new THREE.Mesh(G, L[0][0].material); f.castShadow = f.receiveShadow = true; g.add(f);
    for (const [o] of L) o.layers.set(31);
  }
}
function garer() {
  let n = 0;
  for (const [zid, k, c, d, id] of GARES) {
    const q = TR[Math.round(milieu(zid, k) * N) % N], x = q.x + q.tz * d * c, z = q.z - q.tx * d * c; if (dansRapide(x, z, 3) || STANDS.some(b => Math.hypot(b.x - x, b.z - z) < 8)) continue;
    try { Parc.ajouter(id, { x, z, y: sol0(x, z), cap: Math.atan2(q.tx, q.tz) + (q.g > .5 ? 0 : n++ % 2 ? .25 : -.2), bequille: 1 }); gares.push({ x, z, r: /moto|sorbe|kano/.test(id) ? .9 : /timiz|kamion|traktor|charrette/.test(id) ? 2.2 : 1.7 }); } catch (e) { console.warn('garé', id, e.message); }
  }
}
/* ---------------- ceux d'en face : quelques véhicules par kilomètre, sur les routes à deux voies seulement ----------------
   Un véhicule entre sur la route loin devant, là où elle n'est pas encore dessinée, nous croise dans sa voie et s'efface loin derrière. Cinq véhicules servent à tour de rôle.
   Les distances entre deux véhicules sont tirées de la suite du nombre d'or : jamais deux fois le même rythme. */
const FACE = ['citadine', 'suv', 'pickup', 'bashe', 'compacte'], TEINTES = ['lagon', 'zoizo', 'kurkuma', 'brume', 'large', 'flamboyant', 'vetiver', 'basalte', 'koko', 'kann'], CIRC = [], ENTREE = 250;
const PASSANTS = [4, 7, 10][QUALITE], VOYAGEURS = [5, 9, 13][QUALITE]; let Passants = null;
/* le numéro du trottoir : sa largeur en ville, 0 ailleurs */
const trottoirDe = i => { const z = ZONES[zoneDe(TR[i].s)], V = z && VILLES[z.id]; return V && !V.nu && TR[i].s > z.debut * LONG + 24 && TR[i].s < z.fin * LONG - 24 ? V.l : 0; };
function solPieds(x, z) { const p = pres(x, z), y = sol0(x, z); if (p && Math.abs(p.d) > 2.98 && Math.abs(p.d) < trottoirDe(p.i)) return Math.max(y, p.y + .155);
  for (const b of STANDS) if (b.M.sol && Math.hypot(b.x - x, b.z - z) < 4) { const dx = x - b.x, dz = z - b.z, a = Math.cos(b.cap), e = Math.sin(b.cap), u = dx * a - dz * e, v = dx * e + dz * a, S = b.M.sol; if (u > S[0] && u < S[1] && v > S[2] && v < S[3]) return b.y + S[4]; } return y; }
let Gens = null, compteC = 0, tirageC = 0;
async function faireCirculation() {
  for (const id of FACE) { const v = Parc.ajouter(id, { y: -400, visible: false }), c = KV.cotes(id); CIRC.push({ v, f: -1, vit: 0, L: c.longueur, l: c.largeur, E: c.empattement || c.longueur * .6, roue: c.roue || .64 }); }
  const KO = window.KwFX_OCCUPANTS; if (!KO) return;
  try { const gens = await KO.charger({ GLTFLoader, base: './voisins/vehicules-labo/modeles/' }); Gens = KO.creer({ THREE, scene, gens, vehicules: Parc, sol: solPieds, max: 14 + PASSANTS + VOYAGEURS }); figurer(); Gens.remplir(van, VOYAGEURS, 2); CIRC.forEach((u, n) => Gens.remplir(u.v, n % 3 ? 0 : 1, n * 3 + 1)); Passants = creerPassants({ gens: Gens, TR, N, PASR, zone: trottoirDe, avant: (i, k) => { while (k-- > 0) i = avant(i); return i; }, apres: (i, k) => { while (k-- > 0) i = suiv(i); return i; }, nb: PASSANTS }); } catch (e) { console.warn('conducteurs', e.message); }
}
/* un point avant, en remontant la route : au bout, on retrouve le chemin d'où elle part */
const avant = i => { const T = TRONCS[TR[i].t]; return i > T.i0 ? i - 1 : TR[i].t ? T.de : N0 - 1; };
function surVoie(f, d, o) { /* d mètres devant, dans leur sens (donc en remontant) */
  let i = Math.floor(f), k = f - i; const n = d / PASR; let g = k - n; while (g < 0) { i = avant(i); g += 1; } while (g >= 1) { i = suiv(i); g -= 1; }
  const a = TR[i], b = TR[suiv(i)], l = lerp(faceDe(i), faceDe(suiv(i)), g), tx = lerp(a.tx, b.tx, g), tz = lerp(a.tz, b.tz, g); o.x = lerp(a.x, b.x, g) + tz * l; o.z = lerp(a.z, b.z, g) - tx * l; o.y = lerp(a.y, b.y, g) + bosse(a.ral, a.s + g * PASR, l) + (TROUS ? (TROUS.pneu(a.s + g * PASR, l - .72, .33, lu) + TROUS.pneu(a.s + g * PASR, l + .72, .33, lu)) / 2 : 0); o.i = i; o.k = g; return o;
}
const pA = {}, pB = {}, pC = {};
function majCirculation(dt) {
  if (Passants) { const c = C.centre(); Passants.maj(J.i, dt, c[0], c[2]); }
  if (!CIRC.length) return; const q = TR[J.i], T = TRONCS[q.t], m = (J.i - T.i0) * PASR, l = T.n * PASR;
  if (J.p && q.t && m > 60) compteC += Math.max(C.etat.v, .8) * dt;
  /* le suivant : tous les 180 à 330 m parcourus */
  const entree = Math.round(lerp(ENTREE, 400, q.r || 0)); if (compteC > tirageC * (1 - .4 * (q.r || 0)) && m + entree < l - 60) {
    const u = CIRC.filter(x => x.f < 0).sort((a, b) => (a.t || 0) - (b.t || 0))[0];
    if (u) { compteC = 0; J.nC = (J.nC || 0) + 1; tirageC = 180 + 150 * (J.nC * .618034 % 1); u.f = J.i + Math.round(entree / PASR); u.vit = u.voulue = 7.6 + 2.2 * (J.nC * .381966 % 1); if (TR[u.f].r > .5) u.vit = 25; u.v.visible = true; u.v.peindre(TEINTES[J.nC * 3 % TEINTES.length]); }
  }
  const c = C.centre(), pluieC = J.pluie || ZONES[J.zone || 0].bancs ? 1 : null;
  for (const u of CIRC) {
    if (u.f < 0) continue; surVoie(u.f, 0, pA); surVoie(u.f, 9, pC);
    /* ralentir dans les virages, et s'arrêter si quelqu'un est dans sa voie */
    const t0 = TR[pA.i], t1 = TR[pC.i], courbe = Math.abs(angle(Math.atan2(t1.tx, t1.tz) - Math.atan2(t0.tx, t0.tz))) / 9; const rq = Math.min(t0.r || 0, TR[Math.max(TRONCS[t0.t].i0, pA.i - 150)].r || 0), rv = t0.ral && t0.ral.haut && Math.abs(t0.s - t0.ral.s) < 11 ? 4.6 : 99; let vise = Math.min(lerp(u.voulue, 25 + u.voulue * .4, rq), rv, courbe > .001 ? Math.sqrt(2.4 / courbe) : 99);
    const gene = (x, z, long) => { const dx = x - pA.x, dz = z - pA.z, s = Math.sin(u.v.cap), k = Math.cos(u.v.cap), av = dx * s + dz * k, co = Math.abs(dx * k - dz * s); if (av > 0 && av < 26 && co < 1.75) vise = Math.min(vise, Math.max(0, (av - u.L / 2 - long / 2 - 2) * .55)); };
    if (u.v.y > -300) { gene(c[0], c[2], 4.5); if (TRAV && TRAV.cede) gene(TRAV.r.x + TRAV.r.tz * 1.3, TRAV.r.z - TRAV.r.tx * 1.3, 3); for (const w of CIRC) if (w !== u && w.f >= 0) gene(w.v.x, w.v.z, w.L); }
    const acc = borne((vise - u.vit) * 2, -6, 1.6); u.vit = Math.max(0, u.vit + acc * dt); surVoie(u.f, u.vit * dt, pB); u.f = pB.i + pB.k;
    surVoie(u.f, u.E / 2, pA); surVoie(u.f, -u.E / 2, pB); const v = u.v, cap0 = v.cap;
    v.x = (pA.x + pB.x) / 2; v.y = (pA.y + pB.y) / 2 + .012; v.z = (pA.z + pB.z) / 2; v.cap = Math.atan2(pA.x - pB.x, pA.z - pB.z); v.pente = Math.atan2(pA.y - pB.y, Math.hypot(pA.x - pB.x, pA.z - pB.z));
    v.tours += u.vit * dt / (u.roue / 2); v.frein = acc < -1 ? 1 : 0; v.phares = pluieC; if (dt > 0 && u.vit > .5) v.braquage += (borne(angle(v.cap - cap0) / dt / u.vit * u.E, -.5, .5) - v.braquage) * Math.min(1, dt * 6);
    const loin = Math.hypot(v.x - c[0], v.z - c[2]), derriere = (v.x - c[0]) * Math.sin(C.cap()) + (v.z - c[2]) * Math.cos(C.cap()) < 0; u.nez = u.vit < .1 && loin < 9 ? (u.nez || 0) + dt : 0; /* sur le chemin à une voie, on ne se croise pas : elle s'efface ; et jamais nez à nez plus de quatre secondes */
    if ((derriere && loin > 130) || loin > 460 || (!TR[Math.floor(u.f)].t && loin > 25) || u.nez > 4) { u.nez = 0; u.f = -1; u.t = U.uT.value; v.visible = false; v.y = -400; }
  }
}
/* ---------------- quelqu'un traverse, un vendeur sert ----------------
   Sur certains passages, une personne attend puis traverse. Tout le monde s'arrête, à coup sûr, même en conduite manuelle : personne n'est jamais heurté. */
let TRAV = null, marcheur = null, vendeur = null, clients = [], standVu = null, nTrav = 0; const vus = new Map();
function figurer() { marcheur = Gens.personne({ x: 0, z: 0, modele: 'femme', graine: 31 }); vendeur = Gens.personne({ x: 0, z: 0, modele: 'tantine', graine: 12 }); clients = ['homme', 'femme'].map((m, k) => Gens.personne({ x: 0, z: 0, modele: m, graine: 40 + k * 7 })); for (const p of [marcheur, vendeur, ...clients]) if (p) p.visible = false; }
function majTraversee(dt) {
  if (!marcheur) return; const c = C.centre(), v = C.etat.v;
  if (!TRAV) { for (const r of RAL) { const m = (r.i - J.i) * PASR; if (!r.pieton || r.t !== J.t || m < 30 || m > 85 || U.uT.value - (vus.get(r) || -99) < 60) continue; vus.set(r, U.uT.value); if (nTrav++ % 3 === 2) continue; /* deux passages sur trois */
      const cote = nTrav % 2 ? 1 : -1, d = 3.75 * cote; TRAV = { r, cote, e: 'attend', t: 0, cede: true, d }; Object.assign(marcheur, { visible: true, x: r.x + r.tz * d, z: r.z - r.tx * d, y: 0, v: 0, cap: Math.atan2(-r.tz * cote, r.tx * cote), regarde: 1 }); break; } return; }
  const T = TRAV, r = T.r, dx = c[0] - r.x, dz = c[2] - r.z, m = -(dx * r.tx + dz * r.tz), loin = Math.hypot(dx, dz); T.t += dt; T.m = m;
  const px = marcheur.x - r.x, pz = marcheur.z - r.z; T.d = px * r.tz - pz * r.tx; const va = (x, vit) => { const bx = r.x + r.tz * x - marcheur.x, bz = r.z - r.tx * x - marcheur.z, n = Math.hypot(bx, bz) || 1; Gens.marcher(marcheur, bx / n, bz / n, vit, dt); return n; };
  if (T.e === 'attend') { Gens.marcher(marcheur, 0, 0, 0, dt); const enface = CIRC.some(u => { if (u.f < 0) return false; const a = (u.v.x - r.x) * r.tx + (u.v.z - r.z) * r.tz; return a > 1 && a < 24 && u.vit > 2 && Math.hypot(u.v.x - r.x, u.v.z - r.z) < 30; });
    if (m < NEZ + 2.4) { T.e = 'reste'; T.cede = false; } else if (m < 24 && !enface && m - NEZ - 3 > v * v / 6) T.e = 'passe'; else if (T.t > 40) { T.e = 'reste'; T.cede = false; } }
  else if (T.e === 'passe') { if (va(-4.05 * T.cote, 1.35) < .3 || T.d * T.cote < -3.6) T.e = 'reste'; T.cede = T.cote > 0 ? T.d > -3.1 : T.d < 1.0; if (T.cote < 0 && T.d < 3.1) T.face = true; }
  else { T.cede = false; Gens.marcher(marcheur, r.tx, r.tz, T.d * T.cote < 0 && T.t < 60 && m > -30 ? .9 : 0, dt); }
  if (m < -45 || loin > 130) { marcheur.visible = false; TRAV = null; }
}
/* la vitesse à ne pas dépasser pour s'arrêter avant le passage occupé */
const cedeV = () => TRAV && TRAV.cede && TRAV.m > NEZ && TRAV.m < 42 ? Math.sqrt(Math.max(0, 2 * 2.6 * (TRAV.m - NEZ - 3.2))) : 99;
function majStands(dt) {
  const c = C.centre(); let s = null, m = 95; for (const b of STANDS) { const d = Math.hypot(b.x - c[0], b.z - c[2]); if (d < m) { m = d; s = b; } }
  J.stand = m < 30 ? s : null; J.grill = s && s.id === 'poulet' ? Math.max(0, 1 - m / 45) : 0;
  if (vendeur && s !== standVu) { standVu = s; const L = [vendeur, ...clients]; for (const p of L) if (p) p.visible = !!s; if (s) { const pose = (p, [u, v], cap) => { if (!p) return; const [x, z] = s.monde(u, -v); Object.assign(p, { x, z, y: 0, v: 0, cap, regarde: 0 }); }; pose(vendeur, s.M.vend, s.cap); s.M.client.forEach((q, k) => pose(clients[k], q, s.cap + Math.PI + (k ? .35 : -.15))); } }
  if (standVu) for (const p of [vendeur, ...clients]) if (p) Gens.marcher(p, 0, 0, 0, dt);
  if (s && m < 26 && J.dit !== s) { J.dit = s; if (J.arret <= 0 && !J.panneau && !J.halte) { $('carteTexte').innerHTML = '<b>' + s.M.nom + '</b><br><span>' + s.M.dit + '</span>'; $('carte').classList.add('vu'); J.montre = 7; } } else if (!s) J.dit = null;
  /* la fumée des grils : on la voit de loin */
  if (s && s.M.fumee) for (const [u, v, h] of s.M.fumee) if (hasard() < dt * [5, 9, 14][QUALITE]) { const [x, z] = s.monde(u + (hasard() - .5) * .6, -v), vent = .5 + .4 * Math.sin(U.uT.value * .3); FUMEE.lancer(x, s.y + h, z, vent + (hasard() - .5) * .3, .75 + hasard() * .5, .25 + (hasard() - .5) * .3, .35 + hasard() * .3, 5); }
}
/* le car lève le pied si quelqu'un est juste devant, dans la même voie */
function enFace() { const c = C.centre(), s = Math.sin(C.cap()), k = Math.cos(C.cap()); return CIRC.some(u => { if (u.f < 0) return false; const dx = u.v.x - c[0], dz = u.v.z - c[2], av = dx * s + dz * k; return av > 0 && av < 19 && Math.abs(dx * k - dz * s) < 1.8; }); }
let KV, Parc, van, C, toit = null;
const monde = {
  sol(x, z, o) {
    const e = .25; o.y = solPneu(x, z); const eau = dansGue(x, z); const gx = (sol0(x + e, z) - sol0(x - e, z)) / (2 * e), gz = (sol0(x, z + e) - sol0(x, z - e)) / (2 * e), n = Math.hypot(gx, 1, gz);
    o.nx = -gx / n; o.ny = 1 / n; o.nz = -gz / n; const boue = U.uPluie.value; o.mu = .72 - boue * .24 - (eau ? .12 : 0); o.freine = .03 + boue * .015 + (eau ? .06 : 0); o.mou = 1;
  },
  heurts(x, z, r) {
    const L = [];
    for (const k of MAISONS) if (Math.hypot(x - k.x, z - k.z) < r + 8) L.push({ x: k.x, z: k.z, r: 4.6 });
    for (const g of gares) if (Math.hypot(x - g.x, z - g.z) < r + 6) L.push(g);
    for (const u of CIRC) if (u.f >= 0 && Math.hypot(x - u.v.x, z - u.v.z) < r + 4) L.push({ x: u.v.x, z: u.v.z, cap: u.v.cap, l: u.l / 2, L: u.L / 2 });
    const v = dansVille(x, z, r + 1.5); if (v) L.push({ x: v.x, z: v.z, r: .5 });
    for (const t of [1, 3]) if (J.t === t) { const p = pres(x, z, t); if (p && TR[p.i].v > .3) { const q = TR[p.i], d = p.d < 0 ? -(3.55 + 40) : 9.6 + 40; if (Math.abs(p.d) > 1) L.push({ x: q.x + q.tz * d, z: q.z - q.tx * d, r: 40 }); } } { const p = pres(x, z); if (p && TR[p.i].r > .55 && Math.abs(p.d) > 1) { const q = TR[p.i], d = p.d < 0 ? -(5.35 + 40) : 3.95 + 40; L.push({ x: q.x + q.tz * d, z: q.z - q.tx * d, r: 40 }); } } if (z > sud(x) - 60) L.push({ x, z: sud(x) + 28, r: 40 }); if (z < -1780) L.push({ x, z: rivN(x) - 28, r: 40 }); if (x > 2010 && z < -480) L.push({ x: rivE(z) + 28, z, r: 40 }); /* le muret, la paroi, la mer du Barachois */
    /* le bord du lagon : on ne roule pas dans la mer */
    if (z < 1290 && z > -940 && x < -535) L.push({ x: MER_BORD - 40, z, r: 40 });
    return L;
  }
};
/* le vrai car courant d'air plafonnait vers 50 à 65 km/h. Pour tenir la route des Tamarins, celui du jeu a un moteur plus fort et une vitesse de plus (réglage inventé) ;
   son poids, sa taille, ses pneus et ses premières restent ceux de Payanké. */
function ficheDuCar() {
  const F = Object.assign({}, window.KwFX_CONDUITE.fiche(VID)), rr = F.roues.find(r => !r.av).R, k1 = F.rapports[0], kn = F.reg[2] * 1.01 * Math.PI / 30 * rr / (116 / 3.6), n = 6;
  F.vm = 116 / 3.6; F.watts = 210000; F.couple = F.watts / (F.reg[2] * Math.PI / 30) / .84; F.scx = 3; F.chg = .45; F.rapports = Array.from({ length: n }, (_, i) => k1 * Math.pow(kn / k1, Math.pow(i / (n - 1), .82))); return F;
}
async function faireVan() {
  const KK = window.KwFX_VEHICULES, M = await KK.charger({ THREE, GLTFLoader, base: './voisins/vehicules-labo/modeles/', ids: [...new Set([VID, ...FACE, ...GARES.map(g => g[4])])] });
  KV = KK; Parc = KK.creer({ THREE, scene, modeles: M, qualite: QUALITE });
  const i = Math.round((+Q.get('depart') || .09) * N0) % N0, q = TR[i], cap = Math.atan2(q.tx, q.tz);
  van = Parc.ajouter(VID, { x: q.x, z: q.z, cap, couleur: 'letchi', niveau: 'pres' });
  C = window.KwFX_CONDUITE.voiture({ id: ficheDuCar(), monde, x: q.x, z: q.z, cap, aide: 1 }); C.poser(van, THREE.Quaternion); await faireCirculation();
}
/* les letchis : ceux du Potager, en tas sur le toit puis devant la porte */
async function faireLetchis() {
  const p = await reserve.piece('letchi'), geo = p.geometrie({ mur: 1, leger: true }), taille = p.info.taille.map(v => v * 2.4);
  const tas = (n, o) => { const m = new THREE.InstancedMesh(geo, p.matiere, n), P = window.KwFX_RESERVE.disposer(n, Object.assign({ taille, pose: 'couche' }, o)), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    P.forEach((a, i) => { q.setFromEuler(e.set(a.penche, a.cap, a.roule)); M4.compose(new THREE.Vector3(...a.p), q, new THREE.Vector3(1, 1, 1).multiplyScalar(2.4 * a.s)); m.setMatrixAt(i, M4); }); m.castShadow = true; return m; };
  /* sur la galerie, dans les deux places que laissent les malles et les sacs de goni */
  toit = new THREE.Group(); const L = [[90, 30, tas(90, { x: .2, y: 2.93, z: -1.66, rx: .22, rz: .56 })], [60, 10, tas(60, { x: -.36, y: 2.93, z: -3.2, rx: .36, rz: .2 })]]; for (const l of L) toit.add(l[2]);
  scene.add(toit); toit.userData.tas = { set count(n) { for (const l of L) l[2].count = n > 100 ? l[0] : l[1]; } };
  KAZ.forEach(k => { k.tas = tas(70, { x: 0, y: 0, z: 0, rx: .42, rz: .32 }); k.tas.position.set(k.porte[0], sol0(...k.porte), k.porte[1]); k.tas.visible = false; scene.add(k.tas); });
}

/* ---------------- les éclaboussures et la pluie ---------------- */
/* la même eau que dans le dessin du chemin : où sont les flaques, pour savoir quand une roue y entre */
const fr = x => x - Math.floor(x), h21 = (x, y) => fr(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
const bruitJS = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return (h21(i, j) * (1 - a) + h21(i + 1, j) * a) * (1 - b) + (h21(i, j + 1) * (1 - a) + h21(i + 1, j + 1) * a) * b; };
function dansFlaque(x, z) { const p = pres(x, z); if (!p || Math.abs(p.d) > 2) return false; const basse = bruitJS(x * .55, z * .55) * .7 + bruitJS(x * 1.9, z * 1.9) * .3 - lireOrn(p) * .22 - .11 * Math.exp(-(((Math.abs(p.d) - .82) * 2.6) ** 2)); return TROUS ? basse + TROUS.lire(p.s, p.d, lu).h * 2.5 < U.uEau.value * .31 + .02 : basse < (.25 + U.uPluie.value * .14); }
/* l'eau sous une roue, en mètres : celle d'un trou, ou la flaque plate d'un chemin de terre */
function eauSous(x, z) { const p = pres(x, z); if (!p || Math.abs(p.d) > 2.9) return 0; const e = TROUS ? TROUS.lire(p.s, p.d, lu).eau : 0; return e > .003 ? e : TR[p.i].g < .5 && dansFlaque(x, z) ? .008 : 0; }
const rond = (() => { const n = 32, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - 15.5, y - 15.5) / 15.5, k = (y * n + x) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = 255 * (1 - lisse(.55, 1, r)); } const t = new THREE.DataTexture(d, n, n); t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })();
/* un jet de grains : chacun a sa taille, grossit ou retombe */
/* file : l'eau part en filets, chaque goutte est étirée dans le sens où elle va */
function jet(NE, couleur, opacite, gravite, duree, plafond, carte, file) {
  const D = file ? new Float32Array(NE * 3) : null;
  const P = new Float32Array(NE * 3).fill(-99), T = new Float32Array(NE), A = new Float32Array(NE), V = []; for (let i = 0; i < NE; i++) V.push({ t: 9, x: 0, y: -99, z: 0 }); let n = 0;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('kT', new THREE.BufferAttribute(T, 1)); g.setAttribute('kA', new THREE.BufferAttribute(A, 1)); if (file) g.setAttribute('kV', new THREE.BufferAttribute(D, 3));
  const m = new THREE.ShaderMaterial({ defines: file ? { FILE: 1 } : {}, transparent: true, depthWrite: false, uniforms: { carte: { value: carte || rond }, c: { value: new THREE.Color(couleur) }, px: { value: 800 } },
    vertexShader: `attribute float kT,kA; uniform float px; varying float a;
#ifdef FILE
 attribute vec3 kV; varying vec2 vD; varying float vL;
#endif
 void main(){ a=kA; vec4 q=modelViewMatrix*vec4(position,1.); float t=kT;
#ifdef FILE
 vec2 w=(mat3(modelViewMatrix)*kV).xy*.045; float l=length(w); vD=l>1e-4?vec2(w.x,-w.y)/l:vec2(0.,1.); vL=1.+l/max(kT,.01); t=kT*vL;
#endif
 gl_PointSize=min(${plafond || 64}., t*px/max(.5,-q.z)); gl_Position=projectionMatrix*q; }`,
    fragmentShader: `uniform sampler2D carte; uniform vec3 c; varying float a;
#ifdef FILE
 varying vec2 vD; varying float vL;
#endif
 void main(){ 
#ifdef FILE
 vec2 o=gl_PointCoord-.5; float u=dot(o,vD), v=dot(o,vec2(-vD.y,vD.x))*vL; float k=smoothstep(.5,.05,abs(u))*smoothstep(.5,.0,abs(v))*a;
#else
 float k=texture2D(carte,gl_PointCoord).a*a;
#endif
 if(k<.004) discard; gl_FragColor=vec4(c,k);
#include <colorspace_fragment>
 }` });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  return {
    mat: m, vivants: () => { let k = 0, mx = 0; for (let i = 0; i < NE; i++) if (A[i] > .05) { k++; mx = Math.max(mx, P[i * 3 + 1] - sol0(P[i * 3], P[i * 3 + 2])); } return [k, +mx.toFixed(2), m.uniforms.px.value]; },
    lancer(x, y, z, vx, vy, vz, taille, grossit) { const o = V[n = (n + 1) % NE]; o.x = x; o.y = y; o.z = z; o.vx = vx; o.vy = vy; o.vz = vz; o.s = taille; o.g = grossit || 0; o.t = 0; },
    maj(dt) { for (let i = 0; i < NE; i++) { const o = V[i]; o.t += dt; const u = o.t / duree; if (u < 1) { o.vy -= gravite * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.y < sol0(o.x, o.z)) o.t = duree; } const on = o.t < duree, k = i * 3; P[k] = o.x; P[k + 1] = on ? o.y : -99; P[k + 2] = o.z; if (D && on) { D[k] = o.vx; D[k + 1] = o.vy; D[k + 2] = o.vz; } T[i] = on ? o.s * (1 + o.g * u) : 0; A[i] = on ? opacite * (1 - u * u) : 0; } g.attributes.position.needsUpdate = g.attributes.kT.needsUpdate = g.attributes.kA.needsUpdate = true; if (D) g.attributes.kV.needsUpdate = true; }
  };
}
const MOTTES = jet(QUALITE === 0 ? 500 : 1800, 0x6b3a1c, 1, 9.81, 1.2), GERBES = jet([500, 1400, 2600][QUALITE], 0xb89c80, .72, 9.81, .9, 150, null, true), BRUINE = jet(QUALITE === 0 ? 80 : 220, 0xa98d76, .13, .5, 1.1), EAUGRISE = jet([500, 1400, 2600][QUALITE], 0xdfe5e6, .7, 9.81, .95, 150, null, true), EMBRUNS = jet(QUALITE === 0 ? 90 : 320, 0xe6f2f4, .34, 1.6, 1.5);
const flou = (() => { const n = 48, d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - 23.5, y - 23.5) / 23.5, k = (y * n + x) * 4; d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = 255 * Math.max(0, 1 - r) ** 1.6; } const t = new THREE.DataTexture(d, n, n); t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; })(), VOILE = jet([60, 160, 320][QUALITE], 0xdfe3e0, .13, 2.2, .8, 220, flou), FUMEE = jet([60, 120, 200][QUALITE], 0xd9dcdf, .2, -.12, 4.2, 180, flou);
/* la gerbe : l'eau que le pneu chasse part en nappe des deux côtés, surtout vers l'extérieur, et un peu devant. Plus on va vite et plus le trou est plein, plus elle est grande. */
const entier = n => Math.floor(n) + (hasard() < n % 1 ? 1 : 0);
function gerbe(x, y, z, vx, vz, cote, n, prof, terre) {
  const v = Math.hypot(vx, vz), ax = vx / (v || 1), az = vz / (v || 1), J1 = terre ? GERBES : EAUGRISE, k0 = Math.min(1, .5 + prof * 14), large = Math.min(6.5, v * .7) * k0, haut = Math.min(6, 1 + v * .55) * k0;
  for (let k = 0; k < n; k++) { const ext = hasard() < .74 ? cote : -cote, lx = az * ext, lz = -ax * ext, f = hasard(), l = large * (.35 + .65 * Math.sqrt(hasard())), m = .2 + f * .45; J1.lancer(x + lx * .14 + ax * (hasard() - .3) * .4, y, z + lz * .14 + az * (hasard() - .3) * .4, vx * m + lx * l, haut * (.25 + .75 * hasard()), vz * m + lz * l, .018 + hasard() * hasard() * .05, 1.2); }
  /* et le voile de gouttelettes qui reste en l'air derrière */
  for (let k = entier(n * (terre ? .07 : .2) * k0); k > 0; k--) VOILE.lancer(x + az * cote * (.2 + hasard() * .7) + ax * (hasard() - .5), y + .12 + hasard() * .2, z - ax * cote * (.2 + hasard() * .7) + az * (hasard() - .5), vx * .3 + az * cote * large * .5, haut * .45, vz * .3 - ax * cote * large * .5, .4 + hasard() * .4, 2.2);
}
/* ce qu'une roue soulève : des mottes de boue sur la terre ; dans un trou plein d'eau, une gerbe */
function eclabousser(r, i, dt) {
  const v = C.etat.v, x = r.px, z = r.pz, e = eauSous(x, z), avant2 = r.eau || 0; r.eau = e;
  /* le cahot : la roue tombe dans un trou */
  if (TROUS) { const p = pres(x, z), h = p ? TROUS.pneu(p.s, p.d, .42, lu) : 0; if (v > 2.5 && (r.h0 || 0) - h > .022 && r.z > 0) { J.cahots = (J.cahots || 0) + 1; SON.coup('cahot', borne(((r.h0 || 0) - h) * v * .9, .1, .38), .62 + hasard() * .14, .5, 420); } r.h0 = h; }
  if (v < 1) return; const terre = TR[J.i].g < .5, y = sol(x, z) + .06, vx = C.v[0], vz = C.v[2], n = Math.hypot(vx, vz) || 1, ax = vx / n, az = vz / n, cote = r.x >= 0 ? 1 : -1, lx = az * cote, lz = -ax * cote, arriere = r.z < 0, fort = QUALITE === 0 ? .4 : 1;
  if (e > 0) {
    const entre = !avant2; gerbe(x, y + e, z, vx, vz, cote, entier(fort * (dt * v * (50 + Math.min(1, e / .03) * 170) + (entre ? 50 + v * 22 * Math.min(1, e / .03) : 0))), e, terre);
    if (entre) { J.gerbes = (J.gerbes || 0) + 1; if (TROUS) TROUS.onde(x, z, U.uT.value); if (e > .006) SON.coup('plouf', borne(v / 11, .12, .6) * Math.min(1, .4 + e * 18), .85 + hasard() * .35, .22); if (vitre && v > 5 && e > .02 && hasard() < .5) vitre.arroser(Math.round(6 + v * 2), { pluie: .8 }); }
  } else if (!terre && J.pluie && hasard() < dt * v * 6) gerbe(x, y, z, vx, vz, cote, 1, .002, false); /* la pellicule d'eau sur le goudron, quand il pleut */
  if (!terre) return;
  let q = entier(dt * v * (arriere ? 26 : 10) * (TROUS ? .25 + .75 * Math.max(U.uPluie.value, U.uEau.value * .6) : 1)); for (let k = 0; k < q; k++) { const f = hasard(), l = .6 + hasard() * 2.4; MOTTES.lancer(x - ax * .2 + lx * .08, y, z - az * .2 + lz * .08, vx * (.25 + f * .3) + lx * l, 1.6 + hasard() * 3, vz * (.25 + f * .3) + lz * l, .045 + hasard() * hasard() * .13); }
  if (arriere && hasard() < dt * v * 3) BRUINE.lancer(x - ax * .5, y + .1, z - az * .5, vx * .15 + lx * .4, .5, vz * .15 + lz * .4, .25, 2);
}
/* ceux d'en face roulent dans les mêmes trous, et nous arrosent quand on se croise */
function arroserEnFace(dt) {
  const c = C.centre(); for (const u of CIRC) { if (u.f < 0 || u.vit < 2 || Math.hypot(u.v.x - c[0], u.v.z - c[2]) > 75) { u.eaux = null; continue; } const s = Math.sin(u.v.cap), k = Math.cos(u.v.cap); u.eaux = u.eaux || [0, 0, 0, 0];
    for (let w = 0; w < 4; w++) { const a = (w & 1 ? 1 : -1) * .72, b = (w & 2 ? .5 : -.5) * u.E, x = u.v.x + s * b + k * a, z = u.v.z + k * b - s * a, e = eauSous(x, z); if (e > 0) { gerbe(x, sol(x, z) + .06 + e, z, s * u.vit, k * u.vit, w & 1 ? 1 : -1, entier((QUALITE === 0 ? .4 : 1) * (dt * u.vit * 130 + (u.eaux[w] ? 0 : 40 + u.vit * 16))), e, TR[Math.floor(u.f)].g < .5); if (!u.eaux[w]) { if (TROUS) TROUS.onde(x, z, U.uT.value); const d = Math.hypot(u.v.x - c[0], u.v.z - c[2]); if (e > .006) SON.coup('plouf', .4 / (1 + d * .12), 1.1, .2); if (vitre && d < 5 && e > .015) vitre.arroser(40, { pluie: 1 }); } } u.eaux[w] = e; } }
}
const NP = 1400, PL = new Float32Array(NP * 6), gP = new THREE.BufferGeometry(); gP.setAttribute('position', new THREE.BufferAttribute(PL, 3));
for (let i = 0; i < NP; i++) { const x = ((i * .7548776662) % 1 - .5) * 34, z = ((i * .5698402909) % 1 - .5) * 34, y = ((i * .6180339887) % 1) * 12; PL.set([x, y, z, x + .05, y + .8, z], i * 6); }
const pluie = new THREE.LineSegments(gP, new THREE.LineBasicMaterial({ color: 0xe4f0fb, transparent: true, opacity: .35, depthWrite: false })); pluie.visible = false; pluie.frustumCulled = false; scene.add(pluie);

/* ---------------- le paysage qu'on traverse, et ce qui touche l'écran ---------------- */
let vitre = null, essuie = null, poste = null;
function paysage(dt) {
  const zi = zoneDe(J.s); if (zi !== J.zone) { J.zone = zi; if (J.arret <= 0) { $('carteTexte').innerHTML = '<b>' + ZONES[zi].nom + '</b><br><span>' + ZONES[zi].dit + '</span>'; $('carte').classList.add('vu'); J.montre = 7; } }
  if (J.montre > 0) { J.montre -= dt; if (J.montre <= 0 && J.arret <= 0) $('carte').classList.remove('vu'); }
  const f = scene.fog, e = meteo.etat(), vagues = ZONES[zi].bancs ? 1 + ZONES[zi].bancs * (.75 * Math.sin(J.s * .017) + .55 * Math.sin(J.s * .041 + 2)) : 1, vise = ZONES[zi].brume * Math.max(.45, vagues) * (1 + e.brume * 1.5 + e.n.pluie * .5), k = 1 - Math.exp(-dt * .8); if (f.isFogExp2) f.density += (vise - f.density) * k; else f.far += (.9 / vise - f.far) * k;
}
/* la vitre (labo Vitre) : chaque effet a sa cause sur le chemin */
function ecran(dt) {
  const v = C.etat.v, gue = dansGue(C.p[0], C.p[2]); J.tBoue = (J.tBoue || 0) - dt;
  if (gue && !J.auGue) { SON.coup('gue', .9); if (vitre) { vitre.arroser(220, { pluie: 1, vent: 0 }); vitre.pluie(1); } }
  if (!gue && J.auGue) J.seche = 4; J.auGue = gue;
  if (J.seche > 0) J.seche -= dt;
  if (v > 3 && !gue && J.tBoue <= 0 && TR[J.i].g < .5 && !/cote|volcan|village/.test(ZONES[J.zone].id) && dansFlaque(C.p[0] + C.v[0] * .2, C.p[2] + C.v[2] * .2)) { J.tBoue = 3.2 + hasard() * 4; SON.coup('splat', .55, .9 + hasard() * .25); if (vitre) { if (ZONES[J.zone].id === 'ravine' || hasard() < .25) vitre.arroser(50, { pluie: .8 }); else vitre.boue(.35 + Math.min(.6, v / 16)); } }
  if (vitre) vitre.pluie(J.pluie ? Math.min(1, .2 + meteo.etat().n.pluie) : gue ? 1 : J.seche > 0 ? J.seche * .12 : 0, { vent: -C.commande.volant * .5 });
}
function ambiances() {
  const z = ZONES[J.zone || 0].id, d = Math.min(...CASCADES.map(k => Math.hypot(C.p[0] - k.pied[0], C.p[2] - k.pied[1])));
  return { cote: z === 'cote' ? .8 : z === 'barachois' || z === 'souslevent' || z === 'tamarins' ? .45 : z === 'cotesauvage' ? .9 : z === 'cotenord' ? .7 : /saintleu|saintpierre|sainterose|sainteanne|saintpaul|saintemarie|saintesuzanne|saintbenoit|bourgrose/.test(z) ? .35 : 0, canne: z === 'canne' || z === 'cannesest' || z === 'cannesnord' || z === 'letchinord' ? .7 : z === 'village' ? .2 : 0, foret: z === 'hauts' || z === 'descenteest' ? .65 : z === 'cilaosretour' || z === 'descentesud' || z === 'retourest' || z === 'cilaos' ? .4 : z === 'hellbourg' || z === 'faubourg' || z === 'retour' ? .4 : z === 'jardins' || z === 'etang' || z === 'rivest' ? .45 : z === 'verger' ? .45 : z === 'ravine' || z === 'paturages' ? .3 : 0, volcan: z === 'volcan' ? .75 : 0, ville: z === 'denis' || z === 'saintpierre' ? .6 : /saintleu|sainteanne|cilaos$|sainterose|saintpaul|saintemarie|saintesuzanne|saintandre|saintbenoit|bourgrose|plaine/.test(z) ? .3 : z === 'barachois' ? .2 : 0, grill: J.grill || 0, vent: /remparts|descente$|cilaosroute/.test(z) ? .6 : z === 'cotesauvage' ? .4 : z === 'barachois' || z === 'hellbourg' ? .25 : 0, cascade: Math.max(0, 1 - d / 90) * .9 };
}

/* ---------------- la tournée ---------------- */
let meteo = null, lumiereBeau = 0, tCiel = 9, cielVu = '';
const J = { pret: false, auto: true, bloque: 0, degage: 0, arriere: false, touche: 0, cible: 0, arret: 0, livres: 0, gaz: 0, volant: 0, frein: 0, doigt: null, lache: 0, pluie: false };
J.i = 0; J.t = 0; J.choix = null;
/* où est le car : on garde la route en cours, et au carrefour on prend celle qu'elle suit vraiment */
function situer() {
  const x = C.p[0], z = C.p[2]; let p = pres(x, z, J.t);
  const K = J.t === 0 && p ? CARREFOURS.find(c => p.i >= c.i - 6 && p.i < c.i + 200) : null, ic = K ? K.i : 0;
  if (K && p.i < ic + 60) {
    let m = Math.abs(p.d) + (J.auto && J.choix > 0 ? 9 : J.choix > 0 ? .8 : -1.2), t = 0; /* sans choix, il faut être nettement sur l'autre route : elles partent côte à côte */ for (let k = 1; k < TRONCS.length; k++) { if (TRONCS[k].de !== ic || (J.auto && J.choix > 0 && k !== J.choix)) continue; const q = pres(x, z, k); if (!q || q.i < TRONCS[k].i0 + 3) continue; const e = Math.abs(q.d) - (J.choix === k ? .8 : 0); if (e < m) { m = e; t = k; p = q; } }
    if (t) { J.t = t; J.choix = t; } else if (p.i > ic + 40) J.choix = null;
  } else if (K) J.choix = null;
  else if (J.t && p && p.i > TRONCS[J.t].i0 + TRONCS[J.t].n - 4) { const q = pres(x, z, 0); if (q) { J.t = 0; J.choix = null; p = q; } }
  if (!p) { p = pres(x, z); if (p) { J.t = p.t; if (p.t === 0) J.choix = null; } }
  if (p) J.i = p.i; J.p = p; return p;
}
const lePlusPres = () => TR[J.i].t === 0 ? CARREFOURS.find(c => J.i <= c.i) : null, versCarrefour = () => { const c = lePlusPres(); return c ? (c.i - J.i) * PASR : Infinity; };
/* la prochaine kaz sur la route suivie ; celle qu'on vient de livrer ne compte plus tant qu'on n'en est pas loin */
function prochaine() {
  let m = Infinity, b = 0; KAZ.forEach((k, n) => { let d = parLa(J.i, k.i0, J.choix); if (n === J.cible && n !== J.fait && J.i >= k.i0 && J.i - k.i0 < 16) d = 0; if (n === J.fait && (d < 25 || J.i - k.i0 < 50 && J.i >= k.i0)) return; if (d < m) { m = d; b = n; } });
  if (b !== J.cible) { if (KAZ[J.cible].tas) KAZ[J.cible].tas.visible = J.livrees.has(J.cible); J.cible = b; if (KAZ[b].tas) KAZ[b].tas.visible = false; }
  return m;
}
J.livrees = new Set(); J.fait = -1;
const reste = () => J.p ? prochaine() : null;
/* le ciel suit la météo : la pluie, le sol qui se mouille puis sèche, la lumière, les éclairs */
function majChoix(d) {
  const oui = J.choix == null && d < 75; if (oui !== J.panneau) { J.panneau = oui; $('choix').hidden = !oui; document.body.classList.toggle('choisit', oui); if (oui) { $('carte').classList.remove('vu'); J.montre = 0; const c = lePlusPres() || CARREFOURS[0]; $('choix').style.setProperty('--n', c.choix.length); document.querySelectorAll('#choix button[data-t]').forEach((b, n) => { b.hidden = !c.choix[n]; if (b.hidden) return; const [t, nom, dit] = c.choix[n]; b.dataset.t = t; b.innerHTML = '<b>' + nom + '</b><span>' + dit + '</span>'; }); } }
}
function choisir(t) { const c = lePlusPres() || CARREFOURS[0], tout = c.choix.find(o => o[0] === t), nom = tout ? tout[1].slice(2) : TRONCS[t].nom, dit = t ? TRONCS[t].dit : tout[2][0].toUpperCase() + tout[2].slice(1); J.choix = t; majChoix(999); SON.coup('klaxon', .25, 1.2); $('carteTexte').innerHTML = '<b>' + nom + '</b><br><span>' + dit + '.</span>'; $('carte').classList.add('vu'); J.montre = 5; }
function ciel(dt) {
  const e = meteo.maj(dt); lumiereBeau = Math.max(lumiereBeau, e.lumiere);
  J.pluie = e.pluie > .5; pluie.visible = e.pluie > .2; U.uPluie.value = e.sol;
  $('eclair').style.opacity = (e.eclair * .6).toFixed(2);
  tCiel += dt; if (chaine && tCiel > 1) { const nu = Math.round((.2 + .75 * e.nuages) * 10) / 10, lu = Math.round(e.lumiere / lumiereBeau * 10) / 10, so = Math.round(e.sol * 5) / 5, cle = nu + '|' + lu + '|' + so + '|' + (ZONES[J.zone || 0].expo || 1); if (cle !== cielVu) { cielVu = cle; tCiel = 0; chaine.regler({ nuages: nu, exposition: .34 * (.55 + .45 * lu) * (ZONES[J.zone || 0].expo || 1) }); chaine.mouiller(so * .6, { solY: C ? C.p[1] : 0, marge: 7 }); if (TROUS && chaine.cinema && chaine.cinema.regler) chaine.cinema.regler({ flaques: 0, reflets: 0 }); } }
}
/* sur la grande route, on braque de ce que demande la courbe, puis on corrige l'écart à la voie et l'angle, amorti juste ce qu'il faut : un car lourd ne se met pas à louvoyer */
function tenir(p, cap, v) {
  const E = C.fiche.E * (1 + .0022 * v * v), en = m => TR[plusLoin(p.i, Math.max(1, Math.round(m / PASR)), J.choix)], a = en(v * PIL[1]), b = en(Math.max(2, v * PIL[2] - 7)), c = en(v * PIL[2] + 7), l = Math.max(4, v * PIL[2] + 7 - Math.max(2, v * PIL[2] - 7));
  const courbe = angle(Math.atan2(c.tx, c.tz) - Math.atan2(b.tx, b.tz)) / l, w = PIL[0], d = courbe * E - w * w * E / (v * v) * borne(p.d - voieDe(p.i), -2.5, 2.5) - 2 * w * E / v * angle(cap - Math.atan2(a.tx, a.tz));
  const F = C.fiche, max = Math.min(F.braquage, Math.atan(F.E * F.mu * 9.81 * .48 / (v * v)) + .155 * .428 * (1 - .6 * lisse(14, 26, v)) * 1); return borne(d / max, -1, 1);
}
function piloter(dt) {
  ciel(dt);
  const q = C.commande, e = C.etat, p = situer(), cap = C.cap(), fourche = versCarrefour(); majChoix(fourche);
  poste.pas(dt); q.marche = !J.auto && J.arriere ? -1 : 1;
  if (J.halte) { q.gaz = 0; q.frein = 1; q.volant = 0; return; }
  if (J.arret > 0) { J.arret -= dt; q.gaz = 0; q.frein = 1; q.volant = 0; if (J.arret <= 0) { $('carte').classList.remove('vu'); J.livrees.add(J.cible); J.fait = J.cible; KAZ[J.cible].tas.visible = true; toit.userData.tas.count = 150; } return; }
  q.direct = J.auto && e.v > 12; /* sur la voie rapide, le pilote tient le volant plus ferme */
  if (J.auto) {
    let cx, cz; if (p) { const b = plusLoin(p.i, Math.round(Math.max(7, e.v * .8) / PASR), J.choix), a = TR[b], l = voieDe(b); cx = a.x + a.tz * l; cz = a.z - a.tx * l; } else { let m = 1e9; for (let ti = 0; ti < N; ti += 8) { const a = TR[ti], d = (a.x - C.p[0]) ** 2 + (a.z - C.p[2]) ** 2; if (d < m) { m = d; cx = a.x; cz = a.z; } } }
    const ecart = angle(Math.atan2(cx - C.p[0], cz - C.p[2]) - cap), r = reste(), va = p ? allure({ TR, i: p.i, plus: plusLoin, PASR, choix: J.choix, ral: RAL, virage: PIL[3] }) : 9.5, vise = Math.min(r != null && r < 45 ? Math.max(.9, r * .22) : va, Math.max(1.3, va - Math.abs(ecart) * 7 * Math.max(1, va / 9.5)), cedeV(), J.choix == null && fourche < 60 ? (fourche > 8.5 ? .5 + (fourche - 8.5) * .28 : 0) : 99, J.choix > 0 && fourche < 30 ? 5 : 99, enFace() ? 2 : 99);
    q.volant = p && e.v > 11 && TR[p.i].g > .9 ? tenir(p, cap, e.v) : borne(ecart * 2.2, -1, 1); const cote = p ? Math.max(0, (TR[plusLoin(p.i, 6, J.choix)].y - TR[p.i].y) / (6 * PASR)) : 0; /* en côte, il faut plus d'accélérateur, surtout au pas */
    q.gaz = e.v < vise ? borne((vise - e.v) * (va > 12 ? 1.4 : .5) + (vise > .3 ? cote * 4 : 0), 0, va > 12 ? 1 : .85) : 0; q.frein = e.v > vise + 1 || vise < .15 ? .55 : 0; if (cedeV() < e.v) q.frein = Math.max(q.frein, borne((e.v - cedeV()) * .6, .3, 1));
    /* coincé contre un obstacle : on recule en braquant de l'autre côté, puis on repart */
    J.bloque = e.v < .5 && J.degage <= 0 && vise > .3 && !(TRAV && TRAV.cede) ? J.bloque + dt : 0; if (J.bloque > 1.5) { J.degage = 1.8; J.bloque = 0; }
    if (J.degage > 0) { J.degage -= dt; q.marche = -1; q.volant = -borne(ecart * 2.2, -1, 1); q.gaz = 0; q.frein = .45; }
  } else if (J.arriere) { q.volant = J.volant; q.gaz = J.frein; q.frein = J.gaz * .5; } /* en marche arrière, la boîte lit les pédales à l'envers */
  else {
    const rap = TR[J.i].r || 0; q.volant = J.volant; q.gaz = J.gaz * lerp(.8, 1, rap); q.frein = J.frein;
    /* l'aide au volant : lâché, le car suit le chemin ; tourné à fond, on fait ce qu'on veut. Hors du chemin elle ralentit et revient. */
    let cx, cz; const loin = !p || Math.abs(p.d) > 3.5, devant = Math.round((5 + e.v * .6) / PASR);
    if (p) { const b = plusLoin(p.i, devant, J.choix), a = TR[b], l = voieDe(b); cx = a.x + a.tz * l; cz = a.z - a.tx * l; } else { let m = 1e18, b = 0; for (let ti = 0; ti < N; ti += 4) { const a = TR[ti], d = (a.x - C.p[0]) ** 2 + (a.z - C.p[2]) ** 2; if (d < m) { m = d; b = ti; } } const a = TR[plusLoin(b, devant, J.choix)]; cx = a.x; cz = a.z; }
    const ecart = angle(Math.atan2(cx - C.p[0], cz - C.p[2]) - cap), libre = Math.abs(J.volant);
    if (e.v > .4 && (loin || Math.abs(ecart) < 1.9)) { const dose = Math.min(1, 20 / Math.max(1, e.v)), aide = (loin ? 1 : .9) * Math.max(0, 1 - libre * (loin ? .6 : 1)); q.volant = borne(J.volant * (1 - aide) + (p && e.v > 11 && TR[p.i].g > .9 && !loin ? tenir(p, cap, e.v) : borne(ecart * 2.2 * dose, -1, 1)) * aide, -1, 1); }
    /* le pied levé dans les virages serrés et hors du chemin */
    const limite = loin ? 5 : Math.max(4.8, (p ? allure({ TR, i: p.i, plus: plusLoin, PASR, choix: J.choix, ral: RAL, normale: 10.5, virage: PIL[3] }) : 10.5) - Math.abs(ecart) * 8); if (libre < .5 && e.v > limite) { q.gaz = 0; q.frein = Math.max(q.frein, Math.min(.5, (e.v - limite) * .2)); }
    if (e.v > cedeV()) { q.gaz = 0; q.frein = Math.max(q.frein, borne((e.v - cedeV()) * .7, .35, 1)); }
  }
  const r = reste();
  if (r != null && r < 1.6 && e.v < 2.2 && J.cible !== J.fait) {
    SON.coup('klaxon', .4); setTimeout(() => { SON.coup('ferme', .55); SON.coup('letchi', .8); }, 700);
    const k = KAZ[J.cible]; J.arret = 5; J.livres++; k.tas.visible = true; toit.userData.tas.count = 40; J.montre = 0;
    $('carteTexte').innerHTML = '<b>Merci ! Les letchis sont chez ' + k.qui + '.</b><br><span>' + k.fiche[0] + '. ' + k.fiche[1] + '</span>'; $('carte').classList.add('vu');
  }
}
let vueA = 0, vueH = 0, modeVue = false, glisse = null;
/* « M'arrêter » : le car s'immobilise, les commandes s'effacent, le doigt fait le tour du paysage */
function halte(oui) {
  J.halte = oui; document.body.classList.toggle('arret', oui); tournerVue(oui); const b = $('halte'); b.textContent = oui ? 'Repartir' : 'M’arrêter'; b.setAttribute('aria-pressed', String(oui));
  for (const id of ['volant', 'levier', 'frein', 'accel']) $(id).style.visibility = oui ? 'hidden' : '';
  $('vue').style.visibility = oui ? 'hidden' : ''; const carte = $('carte'); if (!oui) { carte.classList.remove('vu'); return; }
  const c = C.centre(), k = CASCADES.find(k => Math.hypot(c[0] - k.pied[0], c[2] - k.pied[1]) < 55) || (J.stand && J.stand.M), z = ZONES[J.zone || 0];
  $('carteTexte').innerHTML = '<b>' + (k ? k.nom : z.nom) + '</b><br><span>' + (k ? k.dit : z.dit) + ' Glisse le doigt pour regarder autour de toi.</span>'; J.montre = 0; carte.classList.add('vu');
}
function tournerVue(oui) { modeVue = oui; if (!oui) { vueA = 0; vueH = 0; glisse = null; } const b = $('vue'); b.textContent = oui ? 'Revenir derrière' : 'Tourner la vue'; b.setAttribute('aria-pressed', String(oui)); }
const oeil = new THREE.Vector3(), vise = new THREE.Vector3(); let sens = -1, vueL = 0, vueC = null, cascV = 0, neuve = true, capC = 0, tour = 0, merV = 0; const visee = new THREE.Vector3(), vTmp = new THREE.Vector3(), montre = new THREE.Vector3(), vers = new THREE.Vector3(), regard = new THREE.Vector3();
function cadrer(dt) {
  const c = C.centre(), cap = C.cap(), haut = cam.aspect < 1, d = (haut ? 25 : 21) * (J.halte ? 1.15 : 1) + 3.5 * borne((C.etat.v - 12) / 18, 0, 1), h = haut ? 14.5 : 10.5;
  /* la caméra se place dans l'axe du chemin devant le car et vise ce chemin : on voit ses deux bords, même dans les virages */
  const a = TR[plusLoin(J.i, 32, J.choix)], surChemin = !J.arriere && Math.hypot(a.x - c[0], a.z - c[2]) < 30;
  let route = surChemin ? Math.atan2(a.x - c[0], a.z - c[2]) : cap; if (Math.abs(angle(route - cap)) > 1.6) route = cap;
  if (neuve) capC = route; else capC += angle(route - capC) * (1 - Math.exp(-dt * 2.2));
  const av = capC + vueA, libre = Math.min(1, Math.abs(vueA) * 1.5 + Math.abs(vueH) / 4), derriere = 1 - libre;
  const x = c[0] - Math.sin(av) * d, z = c[2] - Math.cos(av) * d, y = Math.max(c[1] + h + vueH, sol0(x, z) + .9);
  if (neuve) { oeil.set(x, y, z); } else { const k = 1 - Math.exp(-dt * 8); oeil.x += (x - oeil.x) * k; oeil.y += (y - oeil.y) * k; oeil.z += (z - oeil.z) * k; }
  oeil.y = Math.max(oeil.y, sol0(oeil.x, oeil.z) + .9);
  if (ZONES[J.zone || 0].regard) sens = ZONES[J.zone].regard;
  vueL += ((ZONES[J.zone || 0].regard ? (TR[J.i].t === 1 || ZONES[J.zone].vide ? TR[J.i].v : 1) : 0) - vueL) * Math.min(1, dt * .8);
  merV += ((J.zone === 0 ? (cam.aspect < 1 ? .25 : .65) : 0) - merV) * Math.min(1, dt * .8); /* sur le littoral, on regarde un peu vers le lagon */
  const devant = surChemin && Math.abs(angle(Math.atan2(a.x - c[0], a.z - c[2]) - cap)) <= 1.6 ? .6 : 0, ax = devant ? (a.x - c[0]) * devant : Math.sin(cap) * 2.2, az = devant ? (a.z - c[2]) * devant : Math.cos(cap) * 2.2;
  if (neuve) visee.set(ax, 0, az); else visee.lerp(vTmp.set(ax, 0, az), 1 - Math.exp(-dt * 3));
  neuve = false; vise.set(c[0] + visee.x * derriere - merV * 7 * derriere, c[1] + 1, c[2] + visee.z * derriere); /* à la livraison, le regard se tourne vers la kaz */
  { const w = vueL * derriere * (1 - Math.min(1, cascV)), q = TR[J.i], k = sens * (q.t === 1 || q.v > 0 ? 6 : 8); vise.x += q.tz * k * w; vise.z -= q.tx * k * w; vise.y += 1.6 * w; } /* sur le balcon, le regard s'ouvre vers le vide ou la mer */
  let kc = null, wc = 0; for (const k of VUES) { const l = (c[0] - k.q.x) * k.q.tx + (c[2] - k.q.z) * k.q.tz, p = Math.abs((c[0] - k.q.x) * k.nx + (c[2] - k.q.z) * k.nz), a = k.de || -60, b = k.a || 16; if (l > a && l < b && p < 9) { kc = k; wc = lisse(a, a + 30, l) * (1 - lisse(b - 14, b, l)); } }
  if (kc) vueC = kc; else if (vueC && Math.hypot(vueC.q.x - c[0], vueC.q.z - c[2]) > 90) { vueC = null; cascV = 0; } cascV += (wc - cascV) * Math.min(1, dt * 1.6);
  if (vueC && cascV > .001) { const w = cascV * derriere; const f = (vueC.f || .42) * (vueC.mon && cam.aspect > 1 ? .85 : 1); vise.x = lerp(vise.x, vueC.pied[0] + vueC.nx * 2, w * f); vise.z = lerp(vise.z, vueC.pied[1] + vueC.nz * 2, w * f); vise.y += w * Math.min(34, vueC.H) * (vueC.mon ? .34 : .2); }
  if (J.arret > 0) { const k = KAZ[J.cible], dx = k.porte[0] - k.x, dz = k.porte[1] - k.z, n = Math.hypot(dx, dz), a = cam.aspect < 1 ? 26 : 19; montre.set(k.porte[0] + dx / n * a + dz / n * 3, 0, k.porte[1] + dz / n * a - dx / n * 3); montre.y = sol0(montre.x, montre.z) + 9.5; vers.set(k.x * .7 + k.porte[0] * .3, k.y + 1, k.z * .7 + k.porte[1] * .3); tour += (1 - tour) * (1 - Math.exp(-dt * 2.2)); } else if (J.halte && J.stand && !vueA && !vueH) { /* arrêté près d'un vendeur : on se met devant son comptoir ; dès qu'on glisse le doigt, la vue redevient libre */
    const b = J.stand, fx = Math.sin(b.cap), fz = Math.cos(b.cap), l = (c[0] - b.x) * fz - (c[2] - b.z) * fx, k = l > 0 ? -1 : 1, pr = cam.aspect < 1, devant2 = Math.abs(l) < 6.9, f = (c[0] - b.x) * fx + (c[2] - b.z) * fz - 2, a = devant2 ? (pr ? 11.5 : Math.min(8.6, Math.max(6, f))) : pr ? 11.5 : 8.6;
    montre.set(b.x + fx * a + fz * k * 2.6, 0, b.z + fz * a - fx * k * 2.6); montre.y = Math.max(b.y, sol0(montre.x, montre.z)) + (devant2 && pr ? 5.6 : 2.7); vers.set(b.x, b.y + (cam.aspect < 1 ? .6 : .75), b.z); tour += (1 - tour) * (1 - Math.exp(-dt * 2.2)); }
  else tour *= Math.exp(-dt * 2.6);
  cam.position.lerpVectors(oeil, montre, tour); cam.position.x += merV * 7 * (1 - tour) * derriere; cam.position.y += merV * 2.5 * (1 - tour) * derriere; if (vueL > .001) { const w = vueL * derriere * (1 - tour) * (1 - Math.min(1, cascV)), q = TR[J.i]; cam.position.x -= q.tz * sens * 3.2 * w; cam.position.z += q.tx * sens * 3.2 * w; cam.position.y = Math.max(cam.position.y - 5.6 * w, sol0(cam.position.x, cam.position.z) + 3); } if (vueC && cascV > .001) { const w = cascV * derriere * (1 - tour); cam.position.x -= vueC.nx * 4 * w; cam.position.z -= vueC.nz * 4 * w; cam.position.y = Math.max(cam.position.y - 4.5 * w, sol0(cam.position.x, cam.position.z) + 2.5); } vers.lengthSq() || vers.copy(vise); regard.lerpVectors(vise, vers, tour); cam.lookAt(regard);
}
/* l'air en volume (KwFX Cinéma 1.6) : la nappe suit la route, les bancs dérivent avec le vent, les phares du car y dessinent leurs faisceaux.
   Le car allume ses phares quand il pleut, dans la brume et dans les bancs de nuages, comme les véhicules d'en face. */
let phareV = 0, phareL = null; const AIR = { lampes: [] }, feuP = new THREE.Vector3(), feuD = new THREE.Vector3(), feuQ = new THREE.Quaternion(), feuE = new THREE.Euler(0, 0, 0, 'YXZ'), cAir = new THREE.Color();
function air(dt) {
  const e = meteo.etat(), z = ZONES[J.zone || 0], foret = /^(hauts|ravine|descenteest|cilaosroute|remparts|descente)$/.test(z.id) ? 1 : 0, bancs = z.bancs || 0, veut = J.pluie || e.brume > .25 || bancs ? 1 : 0; phareV += (veut - phareV) * Math.min(1, dt * 1.5); if (Math.abs(veut - phareV) < .01) phareV = veut; van.phares = phareV > .02 ? phareV : 0;
  if (van.quat) feuQ.copy(van.quat); else feuQ.setFromEuler(feuE.set(0, van.cap, 0)); feuD.set(0, -.1, 1).applyQuaternion(feuQ).normalize();
  const jour = borne(e.lumiere / (lumiereBeau || 1), .3, 1), ph = phareV * (1.5 - .6 * jour) * (z.goudron && !foret ? .5 : 1);
  if (phareL) { feuP.set(0, 1.15, 3.9).applyQuaternion(feuQ); phareL.position.set(van.x + feuP.x, van.y + feuP.y, van.z + feuP.z); phareL.target.position.copy(phareL.position).addScaledVector(feuD, 12); phareL.target.updateMatrixWorld(); phareL.intensity = 1500 * ph; }
  if (!chaine || !chaine.cinema) return;
  const w = Math.min(1, dt * .8), d = .001 + .0035 * foret + .014 * e.brume + .005 * Math.min(1, e.n.pluie) + .004 * bancs; AIR.d = AIR.d == null ? d : AIR.d + (d - AIR.d) * w;
  AIR.lampes.length = 0; if (phareV > .02) for (const c of [-.72, .72]) { feuP.set(c, 1.0, 3.7).applyQuaternion(feuQ); AIR.lampes.push({ p: [van.x + feuP.x, van.y + feuP.y, van.z + feuP.z], d: [feuD.x, feuD.y, feuD.z], c: [620 * ph, 470 * ph, 250 * ph], portee: 26, ouvre: .8, plein: .985 }); }
  { const fr = Math.max(phareV * .5, C.commande.frein > .2 ? 1 : 0); AIR.rouge = (AIR.rouge || 0) + (fr - (AIR.rouge || 0)) * Math.min(1, dt * 8); if (AIR.rouge > .02) for (const c of [-.86, .86]) { feuP.set(c, .92, -3.72).applyQuaternion(feuQ); AIR.lampes.push({ p: [van.x + feuP.x, van.y + feuP.y, van.z + feuP.z], d: [-feuD.x, .05, -feuD.z], c: [34 * AIR.rouge, 1.6 * AIR.rouge, .7 * AIR.rouge], portee: 2.4, ouvre: -.2, plein: .9 }); } }
  /* l'étalonnage de l'air : doré plutôt que bleu, surtout sous les arbres, dans la pluie et la brume ; la brume du lointain prend la même teinte */
  const F = scene.fog.color, lum = F.r * .3 + F.g * .59 + F.b * .11, or = Math.min(.92, .3 + .4 * foret + .5 * e.brume + .35 * Math.min(1, e.n.pluie) + .3 * bancs); AIR.or = AIR.or == null ? or : AIR.or + (or - AIR.or) * w; F.r += (lum * 1.1 - F.r) * AIR.or; F.g += (lum * .97 - F.g) * AIR.or; F.b += (lum * .76 - F.b) * AIR.or; F.multiplyScalar(1 - .22 * AIR.or);
  cAir.copy(F); chaine.cinema.regler({ refletsY: [C.p[1] - 7, C.p[1] + 7] });
  chaine.volume({ densite: AIR.d, base: C.p[1] - 1, hauteur: 4 + 4 * Math.min(1, e.brume + bancs), loin: 110, bruit: .75, echelle: .07, derive: [.7 + (e.rafale || 0) / 40, .3], couleur: [cAir.r, cAir.g, cAir.b], soleil: 1.1 * jour, lampes: AIR.lampes });
}
/* les gouttes proches se dessinent par-dessus l'image finie : l'anti-crénelage temporel efface ce qui va trop vite */
const scPluie = new THREE.Scene(); function pluiePres() { if (!pluie.visible) return; const f = cam.far, o = pluie.material.opacity; scPluie.add(pluie); pluie.material.opacity = o * .6; cam.far = 13; cam.updateProjectionMatrix(); R.autoClear = false; R.render(scPluie, cam); R.autoClear = true; cam.far = f; cam.updateProjectionMatrix(); pluie.material.opacity = o; scene.add(pluie); }
let tOrn = 0, brumeB = 0; const vraieC = new THREE.Color(), PALE = new THREE.Color(0xb9c7cc).multiplyScalar(1.7);
function pas(dt) {
  if (!J.pret) return; U.uT.value += dt;
  majTraversee(dt); majCirculation(dt); piloter(dt); majStands(dt); if (faireVille.voies) faireVille.voies.pluie.value = U.uPluie.value; C.pas(dt); C.poser(van, THREE.Quaternion);
  if (J.p) J.s = Math.min(LONG - .01, J.p.s); if (TR[J.i].g < .5) fenetre(J.s); if (TROUS) { const w = meteo.etat(); TROUS.maj(J.s); TROUS.eau(dt, w.pluie > .2 ? borne(w.n.pluie, .15, 1) : 0); arroserEnFace(dt); } majFlore(J.s); paysage(dt); ecran(dt);
  for (const r of C.roues) {
    if (!r.sol) continue; graver(r.px, r.pz, (r.l || .2) * 1.25, borne(.6 + (r.glis || 0) * .3 + U.uPluie.value * .2, 0, 1), C.t);
    eclabousser(r, 0, dt);
  }
  tOrn += dt; if (ornSale && tOrn > .033) { orn.needsUpdate = true; ornSale = false; tOrn = 0; }
  if (toit) { toit.position.set(van.x, van.y, van.z); if (van.quat) toit.quaternion.copy(van.quat); else toit.rotation.set(0, van.cap, 0); }
  cadrer(dt); MOTTES.maj(dt); GERBES.maj(dt); EAUGRISE.maj(dt); VOILE.maj(dt); BRUINE.maj(dt); majCascades(dt); EMBRUNS.maj(dt); FUMEE.maj(dt); SON.maj(C.etat.v, C.commande.gaz, J.pluie, ambiances());
  if (pluie.visible) { const w = meteo.etat(); pluie.material.opacity = .4 + .45 * Math.min(1, w.n.pluie); gP.setDrawRange(0, 2 * Math.round(NP * borne(w.n.pluie, .15, 1))); pluie.rotation.z = borne(w.rafale / 260, 0, .3); for (let i = 0; i < NP; i++) { const k = i * 6; let y = PL[k + 1] - dt * 11; if (y < 0) y += 12; PL[k + 1] = y; PL[k + 4] = y + .8; } gP.attributes.position.needsUpdate = true; const px = (cam.position.x + regard.x) / 2, pz = (cam.position.z + regard.z) / 2; pluie.position.set(px, sol0(px, pz), pz); }
  for (const b of betes) if (Math.hypot(b.k.x - cam.position.x, b.k.z - cam.position.z) < 120) b.h.maj(dt); /* seulement la kour qu'on voit : sa fumée relit toute la scène */
  majFaune(dt);
  if (!!J.livreVu !== J.arret > 0) { J.livreVu = J.arret > 0; document.body.classList.toggle('livre', J.livreVu); }
  const r = reste(), fo = versCarrefour(); $('distance').textContent = J.arret > 0 ? 'Livré' : fo < r && J.choix == null ? (fo < 12 ? 'Choisis ta route' : 'Carrefour : ' + Math.round(fo / 5) * 5 + ' m') : r == null ? 'Rejoins le chemin' : KAZ[J.cible].qui.split(',')[0] + ' : ' + (r > 950 ? (r / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(r / 5) * 5 + ' m'); if (J.arret <= 0 && !J.halte) $('distance').textContent += ' · ' + Math.round(C.etat.v * 3.6) + ' km/h';
}
function image(dt) {
  if (!J.pret) return;
  majChemins(PAUSE); majVille();
  for (const k of CASCADES) { const v = Math.hypot(cam.position.x - k.q.x, cam.position.z - k.q.z) < 170; k.falaise.visible = v; if (k.groupe) for (const g of k.groupe) g.visible = v; }
  majRemparts(dt); for (const m of batis) m.visible = (m.kwC || m.position).distanceTo(cam.position) < (m.kwR || 260); effacer(batis, cam); for (const m of terrains) { const b = m.geometry.boundingSphere; m.visible = b.center.distanceTo(cam.position) - b.radius < 1100; }
  for (const g of maisons) g.visible = cam.position.distanceTo(g.position) < 130; /* au-delà, la brume les couvre */
  if (Gens) Gens.maj(dt, cam); Parc.maj(dt, cam); for (const v of cascades) if (v.eau.visible) v.maj(U.uT.value, 0);
  for (const l of lointain) l.F.maj(dt, cam, { soleil: soleilV(), vent: 1 + meteo.etat().rafale / 30 }); for (const f of fanjans) f.v.maj(dt, cam);
  if (chaine) { chaine.mise(tour > .3 ? cam.position.distanceTo(regard) : Math.min(cam.position.distanceTo(regard), Math.hypot(cam.position.x - van.x, cam.position.y - van.y, cam.position.z - van.z) + 1)); chaine.cadrer(regard, 42); chaine.maj(dt); const F = scene.fog, b = brumeB += (((ZONES[J.zone || 0].bancs || 0) * .8 - brumeB) * Math.min(1, dt)); vraieC.copy(F.color); U.uCiel.value.copy(F.color).multiplyScalar(1.15); if (b > .01) F.color.lerp(PALE, b); air(dt); chaine.rendre(); F.color.copy(vraieC); pluiePres(); } else { air(dt); R.render(scene, cam); }
  if (poste) poste.dessiner(C.commande.volant);
  if (essuie) essuie.maj(dt, meteo.etat().pluie, !!J.auGue || J.seche > 0);
  if (vitre) vitre.rendre(dt);
}
const sv = new THREE.Vector3(.45, .62, .5).normalize(); let soleil = null;
function soleilV() { if (soleil) sv.copy(soleil.position).sub(soleil.target.position).normalize(); return [sv.x, sv.y, sv.z]; }

function taille() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); MOTTES.mat.uniforms.px.value = GERBES.mat.uniforms.px.value = EAUGRISE.mat.uniforms.px.value = VOILE.mat.uniforms.px.value = BRUINE.mat.uniforms.px.value = FUMEE.mat.uniforms.px.value = EMBRUNS.mat.uniforms.px.value = h * R.getPixelRatio() * 1.6; cam.aspect = w / h; cam.fov = w < h ? borne(2 * Math.atan(Math.tan(18 * Math.PI / 180) / cam.aspect) * 180 / Math.PI, 40, 54) : 36; cam.updateProjectionMatrix(); }
function commandes() {
  const d = $('c3'); let x0 = 0;
  addEventListener('pointerdown', () => { SON.eveiller(); meteo.eveiller(); }, { capture: true }); addEventListener('keydown', () => { SON.eveiller(); meteo.eveiller(); });
  $('son').onclick = () => { const oui = SON.basculer(); meteo.son(oui); $('son').textContent = oui ? 'Son : oui' : 'Son : non'; $('son').dataset.dit = '1'; };
  $('vue').onclick = () => tournerVue(!modeVue); $('halte').onclick = () => halte(!J.halte); d.addEventListener('contextmenu', e => e.preventDefault());
  /* sur le paysage, le doigt ne fait que tourner la vue ; on conduit avec le volant et les pédales */
  d.addEventListener('pointerdown', e => { if (!modeVue && e.button !== 2) return; e.preventDefault(); if (!modeVue) tournerVue(true); glisse = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { d.setPointerCapture(e.pointerId); } catch (_) {} });
  d.addEventListener('pointermove', e => { if (!glisse || e.pointerId !== glisse.id) return; vueA -= (e.clientX - glisse.x) * .008; vueA = angle(vueA); vueH = borne(vueH + (e.clientY - glisse.y) * .03, -3.5, 9); glisse.x = e.clientX; glisse.y = e.clientY; });
  const fin = e => { if (glisse && e.pointerId === glisse.id) glisse = null; };
  d.addEventListener('pointerup', fin); d.addEventListener('pointercancel', fin);
  document.querySelectorAll('#choix button[data-t]').forEach(b => { b.onclick = () => choisir(+b.dataset.t); });
  /* la croix referme le message ; au carrefour, elle fait continuer tout droit */
  $('fermeCarte').onclick = () => { $('carte').classList.remove('vu'); J.montre = 0; }; $('fermeChoix').onclick = () => { choisir(0); $('carte').classList.remove('vu'); J.montre = 0; };
  poste = creerCommandes(J, { klaxon: () => SON.coup('klaxon', .7, 1, .5) });
  $('pluie').onclick = () => meteo.suivant();
}

async function demarrer() {
  const dire = t => { $('voile').textContent = t; };
  meteo = creerMeteo((n, auto) => { const b = $('pluie'); b.textContent = (auto ? '⟳ ' : '') + n; b.setAttribute('aria-label', 'Météo : ' + n + (auto ? ', automatique' : '')); });
  taille(); addEventListener('resize', taille); commandes();
  if (window.KwFX_VITRE) vitre = window.KwFX_VITRE.creer({ source: R.domElement, zIndex: 1, auto: false });
  try { essuie = await creerEssuie({ avant: $('pluie'), vitre: () => vitre, son: T => SON.essuie(T) }); } catch (e) { console.warn('essuie-glaces', e); }
  if (window.KwFX_CHAINE) chaine = window.KwFX_CHAINE.creer({ THREE, renderer: R, scene, camera: cam, Sky, heure: 16.7, sol: false, allege: false, nuages: .35, profil: ['bas', 'moyen', 'haut'][QUALITE], exposition: .34, image: { flou: .2, mouvement: .15, rayons: .8, bloom: .7, vignette: .3, reflets: 0 } });
  if (window.KwFX_ALLEGE) window.KwFX_ALLEGE.veiller(scene); /* passants, bêtes et maisons cachés ne coûtent plus rien au processeur */
  if (chaine) scene.traverse(o => { if (o.isDirectionalLight && !soleil) soleil = o; });
  else { scene.background = new THREE.Color(0x9fc0d8); scene.add(new THREE.HemisphereLight(0xdfeaf5, 0x304020, 1.6)); soleil = new THREE.DirectionalLight(0xfff0d8, 2.4); soleil.position.set(30, 45, 25); scene.add(soleil, soleil.target); }
  if (QUALITE) { phareL = new THREE.SpotLight(0xffe2b0, 0, 34, .62, .7, 1.5); scene.add(phareL, phareL.target); }
  scene.fog = scene.fog || new THREE.FogExp2(0xa9bfc4, .012);
  if (scene.fog.isFog) { scene.fog.near = 14; scene.fog.far = 130; } else scene.fog.density = .017;
  dire('Le tour de l’île…'); faireTerrain(); faireChemin(); faireEaux(); await faireRoute(); faireRemparts(); dire('La ville…'); await faireVille();
  dire('Le car courant d’air…'); await faireVan();
  dire('Les plantes des labos…'); await faireFlore(); verdir(); dire('Les bêtes du Bestiaire…'); await faireFaune();
  dire('Les letchis et les kaz…'); await faireLetchis(); await faireKaz(); faireBoites();
  dire('Les grands arbres…'); await faireGrands(); await faireFanjans();
  garer();
  J.pret = true; situer(); J.s = J.p.s; if (TROUS) TROUS.maj(J.s, true); J.zone = zoneDe(J.s); majFlore(J.s, true); pas(.001); image(.001); $('voile').hidden = true;
  if (!PAUSE) { let t0 = performance.now(); R.setAnimationLoop(t => { const dt = Math.min(.066, Math.max(.001, (t - t0) / 1000)); t0 = t; if (document.hidden) return; pas(dt); image(dt); }); }
}
/* contrôle : tout ce qui se trouve sur la chaussée, à hauteur du car, près de l'endroit courant */
function encombre() {
  const v = new THREE.Vector3(), m = new THREE.Matrix4(), trouve = new Map(), c = C.centre(), sph = new THREE.Sphere();
  const note = (nom, p) => { if (Math.abs(p.d) < 2.5) { const e = trouve.get(nom) || { nom, n: 0, s: Math.round(p.s), d: 9 }; e.n++; e.d = Math.min(e.d, Math.round(Math.abs(p.d) * 10) / 10); trouve.set(nom, e); } };
  const voir = (o, nom) => {
    if (o === van || o === toit || o.userData.sol || !o.visible) return; nom = o.name || nom;
    if (o.isSkinnedMesh) { o.getWorldPosition(v); const p = pres(v.x, v.z); if (p && v.y - p.y < 1.5) note('bête ' + nom, p); return; }
    if (o.isMesh && o.geometry.attributes.position && o.layers.mask & 1 && !(o.material && o.material.userData.sol)) {
      const G = o.geometry, P = G.attributes.position; if (!G.boundingSphere) G.computeBoundingSphere();
      for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
        if (o.isInstancedMesh) { o.getMatrixAt(k, m); m.premultiply(o.matrixWorld); } else m.copy(o.matrixWorld);
        sph.copy(G.boundingSphere).applyMatrix4(m); if (Math.hypot(sph.center.x - c[0], sph.center.z - c[2]) - sph.radius > 45) continue;
        const pas = Math.max(1, Math.floor(P.count / 1500));
        for (let i = 0; i < P.count; i += pas) { v.fromBufferAttribute(P, i).applyMatrix4(m); const p = pres(v.x, v.z); if (p && v.y - p.y > .3 && v.y - p.y < 2.6) note(nom + ' ' + (o.material && o.material.name || ''), p); }
      }
    }
    for (const e of o.children) voir(e, nom);
  };
  scene.updateMatrixWorld(true); for (const o of scene.children) voir(o, o.type);
  return [...trouve.values()];
}
window.KwTourneePei = { voiture: () => C, ecartSol: () => { majChemins(true); scene.updateMatrixWorld(); const r = new THREE.Raycaster(); return C.roues.map(w => { r.set(new THREE.Vector3(w.px, w.py + 4, w.pz), new THREE.Vector3(0, -1, 0)); const t = r.intersectObjects(chemins.map(c => c.mesh), false)[0]; return [t ? +(w.py - t.point.y).toFixed(3) : null, +(w.py - sol0(w.px, w.pz)).toFixed(3)]; }); }, chaussee: () => TROUS && Object.assign(TROUS.etat(), { gerbes: J.gerbes || 0, cahots: J.cahots || 0 }), eau: v => { U.uEau.value = v; }, trous: () => TROUS.D.objets(U.uFen.value.x, U.uFen.value.y),
  voirCote: (c = 1, d = 7, h = 1.5) => { const o = C.centre(), a = C.cap() + c * 2.2; cam.position.set(o[0] + Math.sin(a) * d, o[1] + h, o[2] + Math.cos(a) * d); cam.lookAt(o[0], o[1] + .5, o[2]); cam.updateMatrixWorld(); majChemins(true); if (chaine) { chaine.mise(d); for (let k = 0; k < 6; k++) { chaine.maj(.03); chaine.rendre(); } } else R.render(scene, cam); },
  /* de tout près : le plus beau trou devant le car */
  voirSol: (type = 'trou', recul = 3.2, h = 1.9) => { const L = TROUS.D.objets(J.s + 6, J.s + 90).filter(q => q.type === type).sort((a, b) => b.p - a.p), q = L[0]; if (!q) return null; const i = Math.floor(q.s / PASR), a = TR[i], x = a.x + a.tz * q.d, z = a.z - a.tx * q.d; cam.position.set(x - a.tx * recul, a.y + h, z - a.tz * recul); cam.lookAt(x + a.tx * .6, a.y, z + a.tz * .6); cam.updateMatrixWorld(); majChemins(true); if (chaine) { chaine.mise(recul); chaine.cadrer(new THREE.Vector3(x, a.y, z), 12); for (let k = 0; k < 6; k++) { chaine.maj(.03); chaine.rendre(); } } else R.render(scene, cam); if (vitre) vitre.nettoyer(); return q; }, air: () => ({ phares: phareV, volume: chaine && chaine.volume(), image: chaine && chaine.etat().image, reflets: chaine && chaine.cinema && chaine.cinema.etat().reglages.refletsY }), voirMonument: async (f, recul = 34, a = .75, h = 7) => { const b = VILLE.find(x => x.f === f); if (!b) return false; if (!b.m) await faireVille.poser(b); if (!b.pres) b.pres = await faireVille.pres(b); b.m.geometry = b.pres; b.m.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(b.m), c = bx.getCenter(new THREE.Vector3()), t = b.cap + a; cam.position.set(c.x + Math.sin(t) * recul, b.y + h, c.z + Math.cos(t) * recul); cam.lookAt(c.x, b.y + h * .8, c.z); cam.updateMatrixWorld(); if (chaine) { chaine.cadrer(c, 60); chaine.maj(.05); chaine.rendre(); } else R.render(scene, cam); return true; }, pilote: PIL, tourner: (a, h) => { tournerVue(true); vueA = a; vueH = h || 0; }, voies: () => ({ depart6: CARREFOUR4 * PASR, rapides: faireVille.voies && faireVille.voies.troncons, objets: faireVille.voies && faireVille.voies.n, passages: RAL.map(r => [r.zone, r.type, Math.round(r.s)]), stands: STANDS.map(b => [b.zid, b.id, Math.round(TR[b.i].s), b.c]) }), traversee: () => TRAV && { e: TRAV.e, m: +TRAV.m?.toFixed(1), d: +TRAV.d.toFixed(2), cede: TRAV.cede }, stand: () => faireVille.stands && faireVille.stands.etat(), rues: () => ({ n: RUE.bat.length, parVille: RUE.bat.reduce((a, b) => (a[b.zone] = (a[b.zone] || 0) + 1, a), {}), clotures: RUE.clot.length, objets: Object.fromEntries(Object.entries(RUE.objets).map(([k, v]) => [k, v.length])), rect: RUE.bat.map(b => [b.f.id, b.x, b.z, b.y, b.cap, b.u0, b.u1, b.v0, b.f.avant]), places: RUE.places.map(b => [b.nom, b.x, b.z, b.y, b.cap, b.u0, b.u1, b.v0, b.v1]), dessin: faireVille.rues && faireVille.rues.etat(), passants: Passants ? Passants.liste.map(u => { const p = pres(u.p.x, u.p.z); return [u.p.modele, u.p.visible, p && +p.d.toFixed(2), +u.p.v.toFixed(2)]; }) : [] }), circulation: () => ({ passes: J.nC || 0, voie: J.p ? voieDe(J.p.i) : 0, choc: C.etat.choc, L: CIRC.filter(u => u.f >= 0).map(u => { const p = pres(u.v.x, u.v.z, TR[Math.floor(u.f)].t), c = C.centre(); return { id: u.v.id, v: u.vit, d: p && p.d, t: TR[Math.floor(u.f)].t, loin: Math.hypot(u.v.x - c[0], u.v.z - c[2]) }; }) }), villes: () => VILLE.filter(b => b.m).map(b => [b.f, !!b.pres, b.m.visible]), charge: () => { R.info.autoReset = false; R.info.reset(); image(.03); const r = { appels: R.info.render.calls, triangles: R.info.render.triangles, geometries: R.info.memory.geometries }; R.info.autoReset = true; return r; }, suivi: () => ({ voie: voieDe(J.i), v: C.etat.v, d: J.p && J.p.d, s: J.s, t: J.t, choix: J.choix, fourche: versCarrefour(), arret: J.arret > 0, zone: ZONES[J.zone || 0].id, y: C.p[1] }),
  bas: () => { const v = new THREE.Vector3(), r = []; maisons.forEach((g, n) => g.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.visible || !o.geometry.attributes.position || !(o.layers.mask & 1)) return; const P = o.geometry.attributes.position; let m = 9, y = 0, s = 0; for (let i = 0; i < P.count; i += 3) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); const p = pres(v.x, v.z); if (p && Math.abs(p.d) < m) { m = Math.abs(p.d); y = v.y - p.y; s = p.s; } } if (m < 3 && y < 6) r.push([n, MAISONS[n].f, o.name, o.material.name, +m.toFixed(2), +y.toFixed(2), Math.round(s)]); })); return r; }, encombre, auLoin: () => auLoin.length, choisir, plan: () => ({ ville: VILLE.map(b => [b.f, b.x, b.z, b.y, b.cap, b.l, b.z0, b.z1]), kaz: MAISONS.map(k => [k.f, k.x, k.z, k.sy, !!k.qui]), tr: TR.filter((q, i) => i % 6 === 0).map(q => [q.x, q.z, q.y, q.t, zoneDe(q.s)]), g0: G0, gz0: GZ0, pas: PAS, ng: NG, ngz: NGZ, rel: Array.from(REL, v => Math.round(v * 10) / 10), cas: CASCADES.map(k => [k.nom, k.q.x + k.nx * 20, k.q.z + k.nz * 20]) }), routes: () => ({ carrefour3: CARREFOUR3 * PASR, carrefour: CARREFOUR * PASR, carrefour2: CARREFOUR2 * PASR, troncs: TRONCS.map(t => [t.nom, t.i0 * PASR, t.n * PASR]), zones: ZONES.map(z => [z.id, Math.round(z.debut * LONG), Math.round(Math.min(1, z.fin) * LONG)]) }), allerA: m => window.KwTourneePei.aller(m / LONG), halte, cascades: () => CASCADES.map(k => [k.nom, Math.round(k.q.s), k.c]), relief: () => { let m = 0, a = 1e9, b = -1e9; for (let i = 0; i < N; i++) { const q = TR[i], r = TR[plusLoin(i, 20, 0)]; m = Math.max(m, Math.abs(r.y - q.y) / 10); a = Math.min(a, q.y); b = Math.max(b, q.y); } return { pente: Math.round(m * 100), bas: a, haut: b }; }, zones: () => ZONES.map(z => [z.id, z.debut, Math.min(1, z.fin)]), gares: () => gares.length, aller: u => { const i = Math.round(u * N) % N, q = TR[i]; C.placer(q.x, q.z, Math.atan2(q.tx, q.tz), 6); C.poser(van, THREE.Quaternion); J.t = q.t; J.i = i; J.choix = q.t || null; J.p = pres(q.x, q.z, q.t); J.fait = -1; J.s = q.s; cascV = 0; J.zone = zoneDe(q.s); merV = J.zone === 0 ? (cam.aspect < 1 ? .25 : .65) : 0; neuve = true; neuf = null; J.arret = 0; vueL = ZONES[J.zone].regard ? (q.t === 1 ? q.v : 1) : 0; prochaine(); fenetre(J.s); if (TROUS) TROUS.maj(J.s, true); majFlore(J.s, true); },
  voirBete: id => { const b = faune.find(x => x.id === id); if (!b) return false; const p = b.g.position; cam.position.set(p.x - b.u.tz * b.c * 2.2 + .8, p.y + 1.2, p.z + b.u.tx * b.c * 2.2 + .8); cam.lookAt(p.x, p.y + .2, p.z); if (foret) foret.maj(cam, .1, { force: true }); b.a.maj(.1); R.render(scene, cam); return true; },
  jets: () => [MOTTES, GERBES, BRUINE, EAUGRISE, VOILE].map(j => j.vivants()), son: () => SON.etat(), etat: () => ({ pret: J.pret, v: C && C.etat.v, x: C && C.p[0], z: C && C.p[2], y: C && C.p[1], reste: C && reste(), livres: J.livres, appels: R.info.render.calls, triangles: R.info.render.triangles, fanjans: fanjans.length, plantes: semees, longueur: Math.round(LONG), zone: ZONES[J.zone || 0].id, gue: !!J.auGue, boue: vitre && vitre.boueRestante(), betes: faune.length, ornieres: ORN.reduce((a, b) => a + (b > 40 ? 1 : 0), 0), camSol: cam.position.y - sol0(cam.position.x, cam.position.z) }),
  diag: () => { let m = 1e18; for (let i = 0; i < N; i++) m = Math.min(m, (TR[i].x - C.p[0]) ** 2 + (TR[i].z - C.p[2]) ** 2); return { ecart: Math.sqrt(m), v: C.etat.v, x: C.p[0], z: C.p[2], zone: ZONES[J.zone || 0].id, arret: J.arret > 0 }; },
  commander: c => { J.auto = false; J.gaz = c.gaz || 0; J.frein = c.frein || 0; J.volant = c.volant || 0; J.touche = 0; },
  avancer: (n, dt) => { for (let i = 0; i < n; i++) pas(dt || 1 / 30); }, dessiner: (dt) => image(dt || .033), pluie: () => meteo.choisir('averse'), meteo: id => meteo.choisir(id), temps: () => meteo.etat(), essuie: () => essuie && essuie.etat(), image: dt => image(dt || .033) };
demarrer().catch(e => { console.error(e); $('voile').hidden = false; $('voile').textContent = 'La tournée n’a pas pu s’ouvrir : ' + e.message; });
