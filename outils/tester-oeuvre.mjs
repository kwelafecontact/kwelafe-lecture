#!/usr/bin/env node
// Banc de test du Maître d'œuvre d'iakwfx (v5.0). Il tourne dans Node, sans navigateur : le plan, les expériences, la simulation, le cahier et la porte de livraison sont du calcul pur.
// Usage : node outils/tester-oeuvre.mjs                       → tests (code de sortie 1 si un test échoue)
//         node outils/tester-oeuvre.mjs --jeu match3-pei      → et écrit le rapport complet d'un jeu (plan, simulation, cahier) dans le terminal
//         node outils/tester-oeuvre.mjs --jeu zardin-pei --json sortie.json   → et le garde dans un fichier
// Ce banc ne joue pas au jeu : les mesures « en direct » (images par seconde, plaisir, ergonomie) viennent du Gardien et du Maître dans le jeu ouvert avec ?oeuvre=1.
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const RACINE = new URL("..", import.meta.url).pathname;
globalThis.window = globalThis;
globalThis.KwFX = {};
require(RACINE + "public/jeux-3d/commun/kwelafe-fx-iakwfx-catalogue.js");
const A = require(RACINE + "public/jeux-3d/commun/kwelafe-fx-iakwfx-oeuvre.js");

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf("--" + n); return i >= 0 ? args[i + 1] : d; };
let echecs = 0;
const verifie = (nom, ok, detail = "") => { if (!ok) echecs++; console.log(`${ok ? "OK    " : "ÉCHEC "} ${nom}${detail ? "  " + detail : ""}`); };

/* ---------- le plan ---------- */
const plan = A.planNiveaux({});
const v = A.validerPlan(plan);
verifie("plan : 100 niveaux au minimum", plan.niveaux.length >= 100, String(plan.niveaux.length));
verifie("plan : une demande de 60 niveaux est portée à 100", A.planNiveaux({ total: 60 }).niveaux.length === 100);
verifie("plan : règles de variété respectées (nouveauté tous les 3, boss tous les 10, respirations)", v.ok, v.problemes.join(" | "));
verifie("plan : même graine, même plan", JSON.stringify(A.planNiveaux({}).niveaux) === JSON.stringify(plan.niveaux));
verifie("plan : une autre graine donne un autre plan", JSON.stringify(A.planNiveaux({ graine: 5 }).niveaux) !== JSON.stringify(plan.niveaux));
verifie("plan : un boss tous les 10 niveaux", plan.niveaux.filter((l) => l.n % 10 === 0).every((l) => l.type === "boss"));
verifie("plan : chaque niveau a un objectif, un décor, une émotion", plan.niveaux.every((l) => l.objectif && l.decor && l.emotion));
verifie("plan : extension prévue", plan.extension.chapitres > 0);
const mauvais = A.planNiveaux({}); mauvais.niveaux.forEach((l, i) => { if (i > 0 && i < 8) { l.twist = mauvais.niveaux[0].twist; l.objectif = mauvais.niveaux[0].objectif; } });
verifie("plan : un plan monotone est repéré", !A.validerPlan(mauvais).ok);

/* ---------- les expériences ---------- */
const ex = A.experiences(plan);
verifie("expériences : plus de 100 expériences distinctes", ex.total > 100 && !ex.doublons.length, String(ex.total));
verifie("expériences : aucune répétée plus de 3 fois à l'identique", !ex.repeteesPlusDe3.length);
verifie("expériences : au moins 5 effets wahou et un moment qui touche", (ex.parCategorie.wahou || 0) >= 5 && (ex.parCategorie["moment touchant"] || 0) >= 1);
verifie("expériences : au moins 6 émotions différentes", Object.keys(ex.emotions).filter((e) => ex.emotions[e] >= 3).length >= 6);

/* ---------- l'équilibrage ---------- */
const brut = A.planNiveaux({}); brut.niveaux.forEach((l) => { l.difficulte = 0.97; });
const sBrut = A.simuler(brut, {});
verifie("équilibrage : un plan injouable est refusé", !sBrut.ok && sBrut.niveauxARevoir.length > 20, sBrut.niveauxARevoir.length + " niveaux à revoir");
const eq = A.planNiveaux({}); const corr = A.equilibrer(eq); const sim = A.simuler(eq, {});
verifie("équilibrage : la courbe devient valide (succès fréquent au début, plus rare à la fin)", sim.courbe.ok, JSON.stringify(sim.courbe));
verifie("équilibrage : aucun niveau impossible ou trivial", sim.niveauxARevoir.length === 0, JSON.stringify(sim.niveauxARevoir.slice(0, 3)));
verifie("équilibrage : le joueur normal peut finir le jeu et l'expert aussi", sim.profils.normal.terminentLeJeu >= 80 && sim.profils.expert.terminentLeJeu >= 95, sim.profils.normal.terminentLeJeu + " % / " + sim.profils.expert.terminentLeJeu + " %");
verifie("équilibrage : le débutant avance loin avant d'abandonner", sim.profils.debutant.niveauMedian >= 30, "niveau " + sim.profils.debutant.niveauMedian);
verifie("équilibrage : les boss sont plus durs que les niveaux voisins", eq.niveaux.filter((l) => l.type === "boss" && l.n > 10).every((l) => l.difficulte > eq.niveaux[l.n - 2].difficulte));
verifie("équilibrage : durée de vie d'au moins 20 heures (modèle)", sim.heures.total >= 20, sim.heures.total + " h");
verifie("équilibrage : l'histoire seule ne fait pas toute la durée de vie", sim.heures.parCouche.histoire < sim.heures.total * 0.5, "histoire " + sim.heures.parCouche.histoire + " h sur " + sim.heures.total + " h");
verifie("équilibrage : simulation déterministe", JSON.stringify(A.simuler(eq, {}).profils) === JSON.stringify(sim.profils));

/* ---------- la veille et l'originalité ---------- */
const fiche = { signature: "Un village réunionnais qu'on fait vivre en distillant, récoltant et livrant au marché au rythme de la météo de l'île.", theme: "village", public: "tous" };
const ve = A.veille.faire(fiche, { combien: 10 });
verifie("veille : au moins 10 mécaniques retenues, de plusieurs familles", ve.retenues.length >= 10 && new Set(ve.retenues.map((m) => m.famille)).size >= 4, ve.retenues.length + " retenues");
verifie("veille : chaque mécanique a sa source, son pourquoi et son adaptation réunionnaise", ve.retenues.every((m) => m.vuChez && m.pourquoi && m.adaptation));
verifie("veille : les pratiques interdites sont listées", ve.eviter.length >= 8 && ve.eviter.some((t) => /voix/.test(t)));
verifie("veille : une mécanique déjà dans le jeu n'est pas reproposée", !A.veille.faire({ ...fiche, mecaniques: ["reaction-en-chaine"] }, { combien: 40 }).retenues.some((m) => m.id === "reaction-en-chaine"));
verifie("veille : on peut lui apprendre une mécanique (et pas une fiche incomplète)", A.veille.apprendre({ id: "test-meca", nom: "Test", pourquoi: "p", adaptation: "a", vuChez: "x" }) && !A.veille.apprendre({ id: "mauvaise" }) && A.veille.oublier("test-meca"));
const clone = A.veille.originalite({ signature: fiche.signature, mecaniques: ["reaction-en-chaine", "piece-speciale", "objectifs-varies"] });
verifie("originalité : un clone de Candy Crush est refusé", clone.reussi === false && /Candy/.test(clone.plusProche || ""), clone.raison);
const mix = A.veille.originalite({ signature: fiche.signature, mecaniques: ["production-qui-attend", "meteo-qui-change-les-regles", "commandes-a-livrer", "album-collection", "personnages-histoires", "choix-parmi-trois", "mode-assistance", "finale-spectaculaire"] });
verifie("originalité : un mélange de plusieurs familles est accepté", mix.reussi === true, mix.raison);

/* ---------- le plan sonore ---------- */
const son = A.planSon(plan, {});
verifie("son : aucune voix, bouton silence, cinq couches", son.voix === "aucune" && son.boutonSilence && Object.keys(son.couches).length === 5);
verifie("son : les sons manquants sont listés pour ElevenLabs", son.aProduire.length >= 1, son.aProduire.join(", "));

/* ---------- l'agent, le cahier et la porte ---------- */
const o = A.creer({ jeu: "banc-de-test", def: { ...fiche } });
const fait = o.chaine.tout();
const statuts = Object.fromEntries(fait.etapes.map((e) => [e.id, e.statut]));
verifie("chaîne : brief, veille, design, son, équilibrage et playtest se font tout seuls", ["brief", "veille", "cahier", "design", "da", "effets", "son", "equilibrage", "playtest"].every((k) => statuts[k] === "fait"), JSON.stringify(statuts));
verifie("chaîne : production, stabilité, ergonomie et gendarme restent à confirmer (jamais inventés)", ["production", "stabilite", "tactile", "gendarme"].every((k) => statuts[k] === "à confirmer"), JSON.stringify(statuts));
verifie("chaîne : sans brief, l'agent s'arrête", A.creer({ jeu: "vide" }).chaine.tout().etapes[0].statut === "bloqué");
const c0 = o.cahier();
verifie("cahier : plus de 30 lignes réparties en neuf sections", c0.lignes.length === A.lignes.length && c0.lignes.length > 30 && c0.parSection.length === 9, c0.lignes.length + " lignes");
verifie("cahier : ce qui est seulement prévu dans le plan plafonne à 7 tant que le jeu n'est pas construit", ["variete", "recompenses", "heures", "clins", "courbe-diff"].every((id) => { const l = c0.lignes.find((x) => x.id === id); return l.note <= 7 && l.prevuSeulement; }), c0.lignes.filter((x) => x.prevuSeulement).length + " lignes plafonnées");
verifie("cahier : sans mesure en direct, le jeu n'est pas livrable", !c0.livrable && c0.aMesurer.length > 5, c0.verdict);
const l0 = o.livraison();
verifie("livraison : refusée sans Gardien ni Maître, avec les raisons", !l0.ok && l0.raisons.length >= 2, l0.message);
verifie("cahier : une confirmation sans preuve est refusée", o.confirmer("mixage", 9, "").ok === false && o.confirmer("mixage", 9, "écouté à l'iPad").ok === true);

const gardienOk = { total: 94, verdict: "AAA", bloquants: [], mesureTropCourte: false, notes: [
  { categorie: "ergonomie", nom: "Ergonomie", note: 19, sur: 20 }, { categorie: "performance", nom: "Performance", note: 19, sur: 20 }, { categorie: "stabilite", nom: "Stabilité", note: 20, sur: 20 },
  { categorie: "effets", nom: "Effets et sons", note: 14, sur: 15 }, { categorie: "conception", nom: "Conception", note: 14, sur: 15 }, { categorie: "letchis", nom: "Letchis", note: 10, sur: 10 }] };
const maitreOk = { plaisir: 91, mesureInsuffisante: false, mesures: {}, composantes: [{ id: "reponse", nom: "Chaque action répond", note: 19, sur: 20 }, { id: "recompenses", nom: "Rythme des récompenses", note: 14, sur: 15 }, { id: "demarrage", nom: "Démarrage rapide", note: 5, sur: 5 }] };
const pret = A.creer({ jeu: "banc-pret", def: { ...fiche, niveauxCrees: 100, experiencesCreees: 120, integreKwFX: true, serieVisible: true, pression: false, voix: false, boutonSilence: true, ambianceCoherente: true, creoleVerifie: true, mixageVerifie: true, mecaniques: ["production-qui-attend", "meteo-qui-change-les-regles", "commandes-a-livrer", "album-collection", "personnages-histoires", "choix-parmi-trois", "mode-assistance", "finale-spectaculaire"] } });
pret.chaine.tout(); pret._gardien = gardienOk; pret._maitreRapport = maitreOk;
const cp = pret.cahier(), lp = pret.livraison();
verifie("livraison : s'ouvre quand tout est mesuré, noté et au seuil", lp.ok === true, lp.message + " | moyenne " + cp.moyenne + " | à mesurer " + cp.aMesurer.map((x) => x.id).join(","));
verifie("cahier : moyenne d'au moins 9 et aucune ligne sous 8 quand livrable", cp.moyenne >= 9 && cp.faibles.length === 0, "moyenne " + cp.moyenne);
const voix = A.creer({ jeu: "banc-voix", def: { ...pret.def, voix: true } }); voix.chaine.tout(); voix._gardien = gardienOk; voix._maitreRapport = maitreOk;
verifie("livraison : refusée dès qu'il y a une voix (ligne bloquante)", voix.livraison().ok === false && voix.cahier().bloquants.some((b) => b.id === "sons-sans-voix"));
const faibleGardien = { ...gardienOk, total: 82, verdict: "PRESQUE" }; const f = A.creer({ jeu: "banc-faible", def: { ...pret.def } }); f.chaine.tout(); f._gardien = faibleGardien; f._maitreRapport = maitreOk;
verifie("livraison : refusée si la porte AAA est fermée", f.livraison().ok === false && /Gardien/.test(f.livraison().message));
const peu = A.creer({ jeu: "banc-peu", def: { ...pret.def, niveauxCrees: 40, experiencesCreees: 30 } }); peu.chaine.tout(); peu._gardien = gardienOk; peu._maitreRapport = maitreOk;
verifie("livraison : refusée si les 100 niveaux ne sont pas réellement créés dans le jeu", peu.livraison().ok === false && peu.cahier().aMesurer.some((x) => x.id === "niveaux100"));
const court = A.creer({ jeu: "banc-court", def: { ...pret.def } }); court.chaine.tout(); court._gardien = { ...gardienOk, mesureTropCourte: true, verdict: "À CONFIRMER" }; court._maitreRapport = maitreOk;
verifie("mesure : une mesure trop courte du Gardien n'est jamais une preuve", court.etapes().filter((e) => ["stabilite", "tactile", "gendarme"].includes(e.id)).every((e) => e.statut === "à confirmer") && court.livraison().ok === false);
const texte = pret.texte();
verifie("rapport : le texte contient les étapes, le cahier et la durée de vie", /ÉTAPES/.test(texte) && /CAHIER DES CHARGES/.test(texte) && /DURÉE DE VIE/.test(texte));
verifie("rapport : le journal garde la trace des décisions", pret.rapport().journal.length > 3);

/* ---------- le branchement sur iakwfx ---------- */
verifie("branchement : fx.iakwfx().oeuvre() est disponible quand iakwfx est chargé", (() => {
  const code = require("node:fs").readFileSync(RACINE + "public/jeux-3d/commun/kwelafe-fx-iakwfx-oeuvre.js", "utf8");
  const fenetre = { KwFX: { iakwfx: { PROTO: {}, maitre: { etendre: { PROTO: { html() { return "<i>m</i>"; } } } } } }, localStorage: undefined };
  new Function("window", "globalThis", code)(fenetre, fenetre);
  const ia = Object.create(fenetre.KwFX.iakwfx.PROTO); ia.id = "x";
  const m = ia.oeuvre({ def: fiche });
  return m && m === ia.oeuvre() && /Maître d'œuvre/.test(fenetre.KwFX.iakwfx.maitre.etendre.PROTO.html.call({ ia }));
})());

/* ---------- le cas réel d'un jeu publié ---------- */
const jeu = opt("jeu", "");
if (jeu) {
  const cat = KwFX_IAKWFX_CATALOGUE.jeux.find((j) => j.id === jeu || j.id.startsWith(jeu));
  const reel = A.creer({ jeu: cat ? cat.id : jeu, def: { ...fiche, theme: cat ? cat.titre : jeu } });
  reel.chaine.tout();
  console.log("\n" + "=".repeat(70) + "\n" + reel.texte());
  if (cat) console.log("\nCatalogue : " + JSON.stringify(cat));
  console.log("\nPasserelles : " + JSON.stringify(reel.passerelles()));
  const sortie = opt("json", "");
  if (sortie) { writeFileSync(sortie, JSON.stringify(reel.rapport(), null, 1)); console.log("Rapport écrit : " + sortie); }
}

console.log(echecs ? `\n${echecs} test(s) en échec` : "\nTous les tests passent");
process.exit(echecs ? 1 : 0);
