#!/usr/bin/env node
// Audit « règle gratuit + extras payants » (5/12/2026). Lit le code et écrit docs/AUDIT_EXTRAS.md.
// Usage : node outils/audit-extras.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const lire = (f) => { try { return readFileSync(f, "utf8"); } catch { return ""; } };
const fiches = (f) => [...lire(f).matchAll(/\{ id: "([^"]+)", titre: "([^"]+)"/g)].map((m) => ({ id: m[1], titre: m[2] }));
const bloc = (txt, nom) => { const i = txt.indexOf(`export const ${nom}`); if (i < 0) return new Set(); const j = txt.indexOf("]);", i); return new Set([...txt.slice(i, j).matchAll(/^\s*"([^"]+)",/gm)].map((m) => m[1])); };

const publies = bloc(lire("lib/jeux/publies.ts"), "JEUX_PUBLIES");
const studio = bloc(lire("lib/jeux/publies.ts"), "JEUX_STUDIO_OUVERTS");
const letchis3D = new Set([...(lire("lib/letchis.ts").match(/JEUX_LETCHIS = new Set\(\[([^\]]+)\]/) || ["", ""])[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]));
// lib/objectifs.ts : JEUX_2D_ETOILES = jeux 2D de JEUX_PUBLIES (liste calculée, pas littérale)
const etoiles2D = new Set([...publies].filter((id) => !id.startsWith("3d:")));
const precieux2D = new Set([...(lire("app/api/jeux/score/route.ts").match(/JEUX_2D_PRECIEUX = new Set\(\[([^\]]+)\]/) || ["", ""])[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]));
const FICHIER_2D = { "2048-pei": "deux-mille" };

function niveaux2D(id) {
  const f = `lib/jeux/jeux/${FICHIER_2D[id] || id}.ts`;
  if (!existsSync(f)) return "?";
  const m = lire(f).match(/niveaux:\s*([^,\n}]+)/);
  if (!m) return "?";
  const v = m[1].trim();
  return /^\d+$/.test(v) ? (v === "0" ? "sans niveaux" : v) : "calculé";
}

// Idée d'extra recommandée, par jeu (jugement éditorial, à valider). « — » = volontairement rien.
const FAMILLES = {
  quotidien: { type: "aucun", idee: "Rien à vendre : c'est un rendez-vous du jour, il doit rester ouvert à tous pour faire revenir." },
  mots: { type: "contenu", idee: "Pack de contenu : nouveaux thèmes de mots / sirandanes / expressions tirés des livres Kwélafé (quelques dizaines d'entrées vérifiées, graphie de l'Académie)." },
  niveaux: { type: "niveaux", idee: "Saison 2 : un bloc de niveaux supplémentaires (nouvelle règle tous les N niveaux), sans toucher aux niveaux du jeu de base." },
  decor: { type: "decor", idee: "Pack de décors : une saison ou un lieu de plus (ex. nuit, cyclone passé, plage, Hauts), même gameplay, rien d'obligatoire." },
  atelier: { type: "atelier", idee: "Pack d'ateliers : recettes ou procédés réels supplémentaires, avec fiche « pour aller plus loin » issue des livres." },
  patrimoine: { type: "contenu", idee: "Épisode en plus : nouvelle enquête, nouvelle fiche patrimoine ou nouveau carnet, avec sources." },
  cosmetique: { type: "cosmetique", idee: "Apparence : tenues, couteaux ou cartes d'une autre époque. Purement visuel, aucun effet sur le score." },
};
const PAR_JEU = {
  "3d:mot-pei": "quotidien", "mo-du-jour": "quotidien", "3d:plas-pei": "decor", "3d:kosa-in-shoz": "mots", "kosa-in-shoz": "mots", "zarlor": "mots",
  "let-melanze": "mots", "expressions-a-recoller": "mots", "sirandane-duel": "mots", "zistoir-dominos": "mots", "kabar-marmay": "mots",
  "case-bleue": "patrimoine", "traces-des-libres": "patrimoine", "nout-leritaz": "patrimoine", "3d:kaz-gramoun": "patrimoine", "memory-lontan": "patrimoine",
  "gardiens-de-l-ile": "patrimoine", "oussa-i-le": "patrimoine", "safari-endemique": "patrimoine", "baleines-de-saint-gilles": "patrimoine", "traversee-gr-r2": "patrimoine", "cyclone-alerte": "patrimoine",
  "miel-pei": "atelier", "apiculteur-pei": "atelier", "ecailler-poisson": "atelier", "jus-de-canne": "atelier", "bonbons-coco": "atelier", "atelier-cuisine-pei": "atelier", "rougail-master": "atelier", "tisaneur": "atelier", "cari-parfait": "atelier", "vanille-de-bourbon": "atelier", "usine-de-canne": "atelier", "3d:mariaz-la-vanille-v2": "atelier",
  "3d:koup-koup": "cosmetique", "3d:pete-petard-v3": "decor", "3d:bouclier-volcan-v2": "decor", "3d:kass-koko-v2": "decor", "3d:koup-kann-v2": "decor", "3d:zardin-pei": "decor", "3d:ferme-pei": "decor",
  "3d:koup-rougail-v2": "atelier", "3d:cascade-pei-v2": "decor", "3d:match3-pei": "decor", "3d:bichik-rush-v2": "decor", "3d:marche-des-jus-v2": "decor", "3d:tap-tap-moustik-v2": "decor",
  "3d:letchi-express": "decor", "3d:peche-riviere": "decor", "3d:canons-barachois": "decor", "3d:tresor-de-la-buse": "decor", "3d:blocs-de-kaz": "decor", "3d:kar-pei": "decor", "3d:route-littoral": "decor",
  "3d:pixel-pei": "decor", "3d:zoizodoku": "decor", "3d:tang-i-kour": "decor", "3d:apres-cyclone": "decor",
};

const jeux = [
  ...fiches("lib/jeux/jeux3d.ts").map((f) => ({ ...f, cle: `3d:${f.id}`, d3: true })),
  ...fiches("lib/jeux/catalogue.ts").map((f) => ({ ...f, cle: f.id, d3: false })),
];
const fam = (j) => FAMILLES[PAR_JEU[j.cle] || (j.d3 ? "decor" : (niveaux2D(j.id) === "sans niveaux" ? "decor" : "niveaux"))];

const ligne = (j) => {
  const pubLecture = publies.has(j.cle), pubStudio = studio.has(j.cle);
  const statut = pubLecture || pubStudio ? [pubLecture ? "Lecture" : "", pubStudio ? "Studio" : ""].filter(Boolean).join(" + ") : "caché (admin)";
  const lt = j.d3 ? (letchis3D.has(j.id) ? "oui" : "non") : (precieux2D.has(j.id) ? "précieux + étoiles" : etoiles2D.has(j.id) ? "étoiles" : "non");
  const f = fam(j);
  return `| ${j.titre.replace(/\|/g, "/")} | \`${j.cle}\` | ${j.d3 ? "3D" : "2D"} | ${j.d3 ? "—" : niveaux2D(j.id)} | ${statut} | ${lt} | ${f.type} |`;
};

const total = jeux.length, pub = jeux.filter((j) => publies.has(j.cle) || studio.has(j.cle)).length;
const parType = {};
for (const j of jeux) { const t = fam(j).type; parType[t] = (parType[t] || 0) + 1; }
const sansLetchis = jeux.filter((j) => (publies.has(j.cle) || studio.has(j.cle)) && (j.d3 ? !letchis3D.has(j.id) : !(precieux2D.has(j.id) || etoiles2D.has(j.id))));

const md = `# AUDIT_EXTRAS : la règle « tous les jeux gratuits + extras payants » (5 décembre 2026)

Généré par \`node outils/audit-extras.mjs\`. Les colonnes viennent du code ; la colonne « extra recommandé » est un jugement éditorial à valider.

## 1. La règle

1. **Tout jeu publié est gratuit, en entier, pour tout le monde** (abonné ou non, avec ou sans compte). Plus de cadenas, plus d'essai de 3 minutes, plus de premier niveau seulement.
2. **Seuls des extras optionnels se paient**, une fois, via la boutique Shopify : niveaux en plus, décors, contenus éducatifs en plus, apparences, ateliers.
3. **Jamais d'avantage de jeu** (pas de vies, de score ou de temps en plus). **Les letchis ne s'achètent pas** et aucun extra n'en donne.
4. Un adulte valide l'achat (question de contrôle parental) ; pas de minuteur ni de message qui presse.
5. Un extra n'est visible dans un jeu que s'il existe vraiment (état « pret » dans \`lib/extras-catalogue.ts\`).

## 2. Ce qui a changé dans le code

| Fichier | Changement |
|---|---|
| \`lib/jeux/gratuits.ts\` | \`jeuGratuit()\` renvoie toujours vrai, \`modeAcces()\` toujours « complet », liste d'essai vidée. Avant : Lecture réservait les jeux aux abonnés (seul « Le mot péi du jour » était ouvert) ; Studio avait déjà ouvert tous les jeux le 4/12. |
| \`app/jeux/page.tsx\` | Cartes toujours ouvertes, bandeau « Les jeux s'ouvrent avec l'abonnement » supprimé, plus de pastille « Offert ». |
| \`components/BandeauVisiteur.tsx\` | Texte corrigé : « Tous les jeux sont gratuits ». |
| \`lib/extras-catalogue.ts\` | NOUVEAU. Catalogue des extras, règles, contrôle automatique \`verifierCatalogue()\`. Vide pour l'instant (rien à vendre qui n'existe pas). |
| \`lib/extras.ts\`, \`migrations/0020_extras.sql\` | NOUVEAU. Droits d'achat par compte (ou par courriel si la commande est sans compte). Table créée à la première utilisation, comme pour les letchis. |
| \`app/api/extras/route.ts\` | NOUVEAU. Extras d'un jeu et ceux que le joueur possède déjà. |
| \`app/api/webhooks/shopify/route.ts\` | \`orders/paid\` accorde les droits (par SKU « KWX-… »), \`orders/cancelled\` et \`refunds/create\` les retirent. |
| \`components/jeux/BoutiqueExtras.tsx\` | NOUVEAU. Pastille « Extras » + fenêtre avec contrôle parental. Invisible tant que le jeu n'a aucun extra. Expose \`window.KwExtras.possede(id)\` au jeu (2D et 3D, y compris dans l'iframe). |
| \`components/jeux/CadreJeu.tsx\`, \`CadreJeu3D.tsx\` | Branchent la boutique : **les ${total} jeux sont couverts sans modifier un seul fichier de jeu**. |

## 3. Chiffres

- ${total} jeux au catalogue (${jeux.filter((j) => j.d3).length} en 3D, ${jeux.filter((j) => !j.d3).length} en 2D), dont **${pub} publiés** (Lecture ou Studio) ; les autres restent cachés (administrateurs) et seront gratuits à leur ouverture.
- Extra recommandé par famille : ${Object.entries(parType).map(([t, n]) => `${t} ${n}`).join(", ")}.
- Jeux publiés **sans lien letchis** (rappel de la règle « relie toujours tous les jeux aux letchis ») : ${sansLetchis.length ? sansLetchis.map((j) => j.titre).join(", ") : "aucun"}.

## 4. Inventaire jeu par jeu

| Jeu | Clé | Type | Niveaux | Publié | Letchis | Extra recommandé |
|---|---|---|---|---|---|---|
${jeux.map(ligne).join("\n")}

## 5. Idées d'extras par famille (rien n'est en vente tant que le contenu n'existe pas)

${Object.entries(FAMILLES).map(([k, v]) => `- **${v.type}** (${jeux.filter((j) => fam(j) === v).length} jeux) : ${v.idee}`).filter((x, i, a) => a.indexOf(x) === i).join("\n")}

## 6. Pour ouvrir un premier extra

1. Créer le contenu dans le jeu et le garder derrière \`window.KwExtras.possede("<id>")\` (le jeu de base ne change pas).
2. Créer le produit sur Shopify (produit numérique, un seul exemplaire par client) avec un SKU « KWX-… » et le prix choisi.
3. Ajouter l'extra dans \`lib/extras-catalogue.ts\` avec \`etat: "pret"\` ; \`node --experimental-strip-types outils/tester-extras.mjs\` vérifie les règles.
4. Vérifier que le webhook Shopify « orders/paid » est bien déclaré vers \`/api/webhooks/shopify\` (c'est déjà le cas pour les codes cadeaux).

## 7. Limites connues

- Le test automatique couvre le catalogue et ses règles. L'achat de bout en bout (commande Shopify réelle, webhook, droit visible dans le jeu) n'a **pas** été testé : il n'y a encore aucun produit.
- Un achat sans compte est rattaché au courriel de la commande ; il apparaît quand le joueur se connecte avec ce même courriel.
- Les visiteurs et les élèves de classe voient les extras mais ne peuvent pas acheter (un adulte doit se connecter).
`;
writeFileSync("docs/AUDIT_EXTRAS.md", md);
console.log(`docs/AUDIT_EXTRAS.md écrit : ${total} jeux, ${pub} publiés.`);
