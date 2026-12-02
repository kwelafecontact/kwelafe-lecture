#!/usr/bin/env node
/* iakwfx : met à jour le CATALOGUE des jeux Kwélafé que l'IA connaît.
 *
 * Il lit tous les jeux du dépôt (jeux 3D statiques dans public/jeux-3d/<jeu>/ et jeux du site dans lib/jeux/),
 * repère ce que chaque jeu possède (KwFX, letchis, deux modes, défi du jour, record, pause, météo, sons...)
 * et écrit public/jeux-3d/commun/kwelafe-fx-iakwfx-catalogue.js, que l'IA iakwfx charge.
 *
 *   node scripts/iakwfx-catalogue.mjs            met à jour le catalogue et affiche le tableau
 *   node scripts/iakwfx-catalogue.mjs --verifie  ne modifie rien ; code de sortie 1 si un jeu PUBLIÉ n'a pas de letchis
 *
 * À relancer après chaque nouveau jeu ou chaque refonte. Rien ici ne touche aux jeux eux-mêmes.
 */
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = join(fileURLToPath(import.meta.url), '..', '..');
const D3 = join(RACINE, 'public', 'jeux-3d');
const VERIFIE = process.argv.includes('--verifie');
const EXT = new Set(['.html', '.js', '.mjs', '.ts', '.tsx']);

function lireDossier(dossier, profondeur = 0) {
  let texte = '';
  if (!existsSync(dossier) || profondeur > 3) return texte;
  for (const nom of readdirSync(dossier)) {
    if (nom === 'node_modules' || nom.startsWith('.')) continue;
    const chemin = join(dossier, nom);
    const st = statSync(chemin);
    if (st.isDirectory()) texte += lireDossier(chemin, profondeur + 1);
    else if (EXT.has(extname(nom)) && st.size < 900_000 && !/three|pixi/i.test(nom)) texte += '\n' + readFileSync(chemin, 'utf8');
  }
  return texte;
}

// Les jeux ouverts au public : lib/jeux/publies.ts
const publies = new Set();
try {
  const t = readFileSync(join(RACINE, 'lib', 'jeux', 'publies.ts'), 'utf8');
  for (const m of t.matchAll(/^\s*"([^"]+)"\s*,/gm)) publies.add(m[1]);
} catch { /* pas de fichier : tout est considéré comme non publié */ }

// Les titres des jeux 3D : lib/jeux/jeux3d.ts
const titres3d = {};
try {
  const t = readFileSync(join(RACINE, 'lib', 'jeux', 'jeux3d.ts'), 'utf8');
  for (const m of t.matchAll(/id:\s*"([^"]+)",\s*titre:\s*"([^"]+)"/g)) titres3d[m[1]] = m[2];
} catch { /* titres déduits du nom du dossier */ }

const humaniser = (id) => id.replace(/-v\d+$/, '').split('-').map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');

// le fichier commun kwelafe.js (chargé par la plupart des jeux 3D) installe déjà la pastille des letchis
let communLetchis = false;
try { communLetchis = /letchi/i.test(readFileSync(join(D3, 'commun', 'kwelafe.js'), 'utf8')); } catch { /* absent */ }

function empreinte(texte, id) {
  const c = (re) => re.test(texte);
  const letchisOfficiel = c(/letchis-jeu|brancherLetchis|letchi-precieux|api\/letchis|PanneauLetchis/) || (communLetchis && c(/commun\/kwelafe\.js/));
  return {
    kwfx: c(/kwelafe-fx\.js|KwFX|KwPontFx|kw-pont-fx|FXIA/),
    letchis: letchisOfficiel || /letchi/.test(id), // « Letchi Express » et « Ramasse les letchis » sont faits de letchis
    modes: c(/trankil/i) && c(/probl[eè]m/i),
    defiDuJour: c(/d[ée]fi du jour|defiDuJour|defi_du_jour/i),
    record: c(/record|meilleur score|meilleur|best/i),
    pause: c(/pause/i),
    niveaux: c(/niveau|level/i),
    meteo: c(/m[ée]t[ée]o|\.meteo\(|pluie|orage|cyclone/i),
    sons: c(/\.joue\(|new Audio|AudioContext|sonotheque|kwfx-sons|\/sons\//i),
    zones: c(/zones-interactives|KwZones|zone-interactive|touchend/),
    perf: c(/performances\.js|dprMax|kwelafe-perf|visibilitychange/),
    album: c(/album/i),
    // mécaniques de rétention (v3.0, pour que le Maître sache ce que font les autres jeux)
    etoiles: c(/ob-etoiles|objectifs-ui|installerObjectifs|[★⭐]|étoiles? gagn/i),
    serie: c(/id="[^"]*(serie|combo)|class="[^"]*(serie|combo)|s[ée]rie\s*[:×x]|combo\s*[:×x]|innerText[^;]*(s[ée]rie|combo)|textContent[^;]*(s[ée]rie|combo)/i),
    objectifs: c(/objectif|mission|qu[eê]te|palier/i),
    collection: c(/collection|m[ée]daille/i),
    maitrise: c(/ma[iî]trise|niveau de ma|\bxp\b/i),
    partage: c(/navigator\.share|partager/i),
    // v3.1 : le joueur touche, un personnage fait le geste (file de tâches, marche, travail, effet à l'arrivée)
    ouvriers: c(/creerOuvriers|villageois font les gestes|OUV\.envoyer/i),
    simulation: c(/creerVie|vie du village|VIE\.maj/i),
    ame: c(/creerAme|majAme|âme des villageois/i),
    placement: c(/creerPlacement|EMPRISES/i),
    besoins: c(/creerFoyer|jourSuivant|ouvrirCommandes/i),
  };
}

const jeux = [];
// 1. jeux 3D statiques
for (const nom of readdirSync(D3)) {
  const dossier = join(D3, nom);
  if (!statSync(dossier).isDirectory() || nom === 'commun') continue;
  if (!existsSync(join(dossier, 'index.html'))) continue;
  const cle = `3d:${nom}`;
  jeux.push({ id: nom, cle, titre: titres3d[nom] || humaniser(nom), type: '3d', publie: publies.has(cle), ...empreinte(lireDossier(dossier), nom) });
}
// 2. jeux du site (lib/jeux/jeux/*.ts)
const D2 = join(RACINE, 'lib', 'jeux', 'jeux');
if (existsSync(D2)) {
  for (const f of readdirSync(D2)) {
    if (!f.endsWith('.ts')) continue;
    const id = basename(f, '.ts');
    const texte = readFileSync(join(D2, f), 'utf8');
    const titre = (texte.match(/titre:\s*"([^"]+)"/) || [])[1] || humaniser(id);
    jeux.push({ id, cle: id, titre, type: '2d', publie: publies.has(id), ...empreinte(texte, id) });
  }
}
// les jeux Koup Koup du site ont leur propre dossier
if (existsSync(join(RACINE, 'lib', 'jeux', 'koupkoup'))) {
  const t = lireDossier(join(RACINE, 'lib', 'jeux', 'koupkoup'));
  if (!jeux.some((j) => j.id === 'koupkoup-site')) jeux.push({ id: 'koupkoup-site', cle: 'koupkoup-site', titre: 'Koup Koup (site)', type: '2d', publie: false, ...empreinte(t, 'koupkoup-site') });
}
jeux.sort((a, b) => a.cle.localeCompare(b.cle));

// Tableau lisible
const coche = (v) => (v ? 'oui' : ' - ');
const lignes = jeux.map((j) => `${j.publie ? 'PUBLIÉ ' : 'caché  '} ${j.cle.padEnd(28)} KwFX:${coche(j.kwfx)} letchis:${coche(j.letchis)} modes:${coche(j.modes)} défi:${coche(j.defiDuJour)} record:${coche(j.record)} pause:${coche(j.pause)} météo:${coche(j.meteo)} sons:${coche(j.sons)}`);
console.log(lignes.join('\n'));
const sansLetchis = jeux.filter((j) => !j.letchis);
const publiesSansLetchis = sansLetchis.filter((j) => j.publie);
console.log(`\n${jeux.length} jeux connus, ${jeux.filter((j) => j.publie).length} publiés.`);
console.log(`Sans letchis : ${sansLetchis.length} (dont ${publiesSansLetchis.length} publiés)`);
if (publiesSansLetchis.length) console.log('  publiés sans letchis : ' + publiesSansLetchis.map((j) => j.cle).join(', '));

if (VERIFIE) process.exit(publiesSansLetchis.length ? 1 : 0);

const sortie = join(D3, 'commun', 'kwelafe-fx-iakwfx-catalogue.js');
const corps = `/* iakwfx : catalogue des jeux Kwélafé. FICHIER GÉNÉRÉ par scripts/iakwfx-catalogue.mjs, ne pas modifier à la main. */
(function (g) { g.KwFX_IAKWFX_CATALOGUE = ${JSON.stringify({ genere: new Date().toISOString().slice(0, 10), jeux }, null, 1)}; })(typeof window !== 'undefined' ? window : this);
`;
writeFileSync(sortie, corps);
console.log(`\nCatalogue écrit : ${sortie.replace(RACINE + '/', '')}`);
