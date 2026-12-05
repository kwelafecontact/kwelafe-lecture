// Interface : accueil, choix du mode, guide, réglages, HUD, pause, résultats.
// Montage isolé : tout vit dans l'élément fourni, classes préfixées kfp-, aucun style global.
import { Banque } from "./assets.js";
import { Sons } from "./audio.js";
import { charger, sauver, effacerSession } from "./storage.js";
import { creerScene } from "./game.js";
import { creerMatch3 } from "./match3.js";
import { chargerKwFXNext, etatMoteur } from "./fx-adapter.js";
import { FRUIT_ORDER, NB_VAGUES } from "./core.js";

function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(c));
  return el;
}

export async function monter(container, options = {}) {
  const base = options.base ?? "";
  await chargerKwFXNext(options.base ?? "");   // KwFX Next ; en cas d'échec le jeu reste en effets locaux
  const inline = globalThis.__KFP_INLINE;   // aperçu autonome : données intégrées à la page
  const manifest = inline ? inline.manifest : await (await fetch(base + "data/manifest.json")).json();
  const fiches = inline ? inline.fiches : await (await fetch(base + "data/fiches.json")).json();
  const banque = new Banque(manifest, base);
  const sons = new Sons();
  const save = charger();
  sons.on = save.reglages.sons;

  const root = h("div", { class: "kfp-root", "data-ecran": "accueil" });
  container.append(root);
  let scene = null, ecran = "accueil", modeCourant = null;
  const cleanups = [];

  const spriteSrc = (id, role = "entier") => base + manifest.fruits[id].roles[role][0].fichier;
  const img = (id, cls, role) => h("img", { class: cls, src: spriteSrc(id, role), alt: "", draggable: "false", onerror: e => { e.target.style.visibility = "hidden"; } });
  const btn = (txt, fn, cls = "") => h("button", { class: "kfp-btn " + cls, type: "button", onclick: e => { sons.debloquer(); fn(e); } }, txt);

  function aller(nom) { ecran = nom; root.dataset.ecran = nom; }
  function vider() { for (const el of [...root.children]) el.remove(); }

  // ---- accueil ----------------------------------------------------------------------------
  function accueil() {
    detruireScene(); aller("accueil"); vider();
    const decor = h("div", { class: "kfp-decor", "aria-hidden": "true" }, ["letchi", "mangue", "ananas", "passion", "pitaya"].map((id, i) => img(id, "kfp-deco kfp-deco-" + i)));
    root.append(h("div", { class: "kfp-fond" }), decor,
      h("main", { class: "kfp-accueil" },
        h("p", { class: "kfp-marque" }, "Kwélafé"),
        h("h1", { class: "kfp-titre" }, "Koup Koup", h("br"), "Fruits péi"),
        h("p", { class: "kfp-soustitre" }, "Glisse un fruit vers son voisin : aligne trois fruits de La Réunion ou plus."),
        h("div", { class: "kfp-menu" },
          btn("Jouer", choixMode, "kfp-primaire"),
          btn("Guide des fruits", guide),
          btn("Réglages", reglages))));
    const premier = root.querySelector(".kfp-primaire"); premier && premier.focus({ preventScroll: true });
  }

  function libelleSession(s) {
    if (s.mode === "m3-defi") return `Défi, niveau ${s.vague}`;
    if (s.mode === "m3-decouverte") return `Découverte, ${s.reconnus.length} fruit(s) reconnu(s)`;
    return s.mode === "defi" ? `Trancher : Défi, vague ${s.vague}` : `Trancher : Découverte, ${s.reconnus.length} fruit(s) reconnu(s)`;
  }
  function choixMode() {
    aller("mode");
    const s = save.session;
    const feuille = h("div", { class: "kfp-feuille", role: "dialog", "aria-label": "Choisir un mode" },
      h("h2", {}, "Comment veux-tu jouer ?"),
      btn(h("span", {}, h("b", {}, "Découverte"), h("small", {}, "Sans chrono, sans pénalité. Aligne les fruits et apprends à les reconnaître.")), () => lancer("m3-decouverte"), "kfp-gros kfp-primaire"),
      btn(h("span", {}, h("b", {}, "Défi"), h("small", {}, `${NB_VAGUES} niveaux : réunis assez de fruits en un nombre de coups limité.`)), () => lancer("m3-defi"), "kfp-gros"),
      s ? btn(h("span", {}, h("b", {}, "Reprendre"), h("small", {}, libelleSession(s))), () => lancer(s.mode, s), "kfp-gros kfp-reprise") : null,
      h("p", { class: "kfp-doux kfp-autre" }, "Autre jeu : Koup Koup, trancher les fruits"),
      h("div", { class: "kfp-ligne-btn" }, btn("Trancher : Découverte", () => lancer("decouverte"), "kfp-petit"), btn("Trancher : Défi", () => lancer("defi"), "kfp-petit")),
      btn("Retour", accueil, "kfp-lien"));
    const fond = h("div", { class: "kfp-voile" }, feuille);
    root.append(fond);
    feuille.querySelector("button").focus({ preventScroll: true });
    fond.addEventListener("keydown", e => { if (e.key === "Escape") { fond.remove(); aller("accueil"); } });
  }

  // ---- partie -----------------------------------------------------------------------------
  const hudRef = {};
  async function lancer(mode, reprise = null) {
    detruireScene(); vider(); aller("jeu"); modeCourant = mode;
    if (!reprise) effacerSession();
    const stage = h("div", { class: "kfp-stage" });
    const score = h("span", { class: "kfp-score", "aria-live": "off" }, "0");
    const pauseBtn = h("button", { class: "kfp-btn kfp-pause", type: "button", "aria-label": "Pause", onclick: () => demanderPause("manuel") }, "II");
    const chipImg = h("img", { class: "kfp-chip-img", alt: "", draggable: "false" });
    const chipTxt = h("span", { class: "kfp-chip-txt" });
    const chipProg = h("span", { class: "kfp-chip-prog" });
    const chip = h("div", { class: "kfp-chip", role: "status", "aria-live": "polite" }, chipImg, chipTxt, chipProg);
    const hudEl = h("header", { class: "kfp-hud" }, h("div", { class: "kfp-hud-ligne" }, h("span", { class: "kfp-pastille" }, "Score ", score), pauseBtn), chip);
    const banniere = h("div", { class: "kfp-banniere", "aria-live": "polite" });
    const chargement = h("div", { class: "kfp-chargement" }, h("div", { class: "kfp-barre" }, h("i", {})), h("p", {}, "Préparation des fruits…"));
    stage.append(hudEl, banniere, chargement);
    root.append(h("div", { class: "kfp-fond kfp-fond-jeu" }), stage);
    Object.assign(hudRef, { score, chipImg, chipTxt, chipProg, banniere, chargement, stage });

    let dernierToast = null, toastT = 0, lastHud = null;
    const cb = {
      hud(s) {
        lastHud = s;
        score.textContent = s.score;
        chipProg.textContent = s.progres;
        if (s.cible && !dernierToast) {
          chipImg.src = spriteSrc(s.cible); chipImg.style.visibility = "visible";
          chipTxt.textContent = s.libelle || ((s.mode === "defi" ? `Vague ${s.vague}/${s.nbVagues} · ` : "") + "Coupe : " + manifest.fruits[s.cible].nom);
          chipProg.textContent = s.progres;
        }
      },
      reconnu(id) {
        if (!save.decouverts.includes(id)) { save.decouverts.push(id); sauver(); }
        dernierToast = id; chipImg.src = spriteSrc(id); chipTxt.textContent = `Bravo ! ${manifest.fruits[id].nom} : ${fiches[id].indice}`;
        clearTimeout(toastT); toastT = setTimeout(() => { dernierToast = null; lastHud && cb.hud(lastHud); }, 2600);
      },
      vague({ vague, cible, nouveau, verbe }) {
        banniere.replaceChildren(h("div", { class: "kfp-ban-carte" }, h("b", {}, `${verbe ? "Niveau" : "Vague"} ${vague}`), img(cible, "kfp-ban-img"), h("span", {}, (verbe || "Coupe") + " : " + manifest.fruits[cible].nom),
          nouveau && vague > 1 ? h("small", {}, "Nouveau : " + manifest.fruits[nouveau].nom) : null));
        banniere.classList.add("kfp-visible"); setTimeout(() => banniere.classList.remove("kfp-visible"), 1800);
      },
      vagueFinie({ vague, etoiles, coupes, requis, detail }) {
        banniere.replaceChildren(h("div", { class: "kfp-ban-carte" }, h("b", {}, `${detail ? "Niveau" : "Vague"} ${vague} réussi`.replace("réussi réussi","réussi")), h("span", { class: "kfp-etoiles", "aria-label": etoiles + " étoiles sur 3" }, "★".repeat(etoiles) + "☆".repeat(3 - etoiles)), h("small", {}, detail || `${coupes} fruit(s) reconnu(s) sur ${requis} visés`)));
        banniere.classList.add("kfp-visible"); setTimeout(() => banniere.classList.remove("kfp-visible"), 2000);
        save.vagueMax = Math.max(save.vagueMax, vague); sauver();
      },
      chargement(p) { chargement.querySelector("i").style.width = Math.round(p * 100) + "%"; chargement.classList.toggle("kfp-cache", p >= 1); },
      pause(raison) { ouvrirPause(raison); },
      sauver(s) { save.session = s; sauver(); },
      fin(res) { resultats(res); },
    };
    const fabrique = mode.startsWith("m3-") ? creerMatch3 : creerScene;
    scene = fabrique({ root: stage, hudEl, banque, sons, mode, cb, reglages: save.reglages, decouverts: save.decouverts,
      vague: reprise && /defi$/.test(reprise.mode) ? reprise.vague : 1, score: reprise ? reprise.score : 0,
      etoilesTotal: reprise ? reprise.etoilesTotal : 0, reconnus: reprise ? reprise.reconnus : [], seed: options.seed });
    options.onScene && options.onScene(scene);
    await scene.demarrer();
  }

  function demanderPause(raison) { if (!scene || scene.paused) return; scene.pause(); ouvrirPause(raison); }
  function ouvrirPause(raison) {
    if (root.querySelector(".kfp-pausee")) return;
    const feuille = h("div", { class: "kfp-feuille", role: "dialog", "aria-label": "Pause" },
      h("h2", {}, "Pause"),
      raison === "arriere-plan" ? h("p", { class: "kfp-doux" }, "Le jeu t'attendait. Reprends quand tu veux.") : null,
      btn("Reprendre", () => { voile.remove(); scene && scene.reprendre(); }, "kfp-gros kfp-primaire"),
      btn("Recommencer", () => lancer(modeCourant), "kfp-gros"),
      btn("Réglages", () => reglages(true)),
      btn("Accueil", accueil, "kfp-lien"));
    const voile = h("div", { class: "kfp-voile kfp-pausee" }, feuille);
    voile.addEventListener("keydown", e => { if (e.key === "Escape") { voile.remove(); scene && scene.reprendre(); } });
    hudRef.stage.append(voile);
    feuille.querySelector("button").focus({ preventScroll: true });
  }

  function resultats(res) {
    const meilleur = res.mode;
    const defiMode = /defi$/.test(res.mode);
    save.meilleur[meilleur] = save.meilleur[meilleur] || 0;
    const record = res.score > save.meilleur[meilleur];
    if (record) save.meilleur[meilleur] = res.score;
    save.session = null; sauver();
    const m3 = res.mode.startsWith("m3-");
    const titre = !defiMode ? "Belle découverte !" : res.echec ? "Bravo, tu y étais presque !" : "Défi terminé";
    const feuille = h("div", { class: "kfp-feuille kfp-resultats", role: "dialog", "aria-label": "Résultats" },
      h("h2", {}, titre),
      h("p", { class: "kfp-grand" }, res.score + " points"),
      res.echec ? h("p", { class: "kfp-doux" }, `Plus de coups au niveau ${res.niveau}. On réessaie ?`) : null,
      defiMode ? h("p", { class: "kfp-etoiles" }, `★ ${res.etoiles} / ${res.etoilesMax}`) : null,
      record ? h("p", { class: "kfp-doux" }, "Nouveau meilleur score !") : h("p", { class: "kfp-doux" }, "Meilleur score : " + save.meilleur[meilleur]),
      h("p", { class: "kfp-doux" }, m3 ? `Plus longue cascade : ${res.comboMax || 0}` : `Combo le plus long : ${res.comboMax || 0}`),
      res.reconnus.length ? h("div", { class: "kfp-reconnus" }, res.reconnus.map(id => h("figure", {}, img(id, "kfp-mini"), h("figcaption", {}, manifest.fruits[id].nom)))) : null,
      btn("Rejouer", () => lancer(res.mode), "kfp-gros kfp-primaire"),
      btn("Accueil", accueil, "kfp-lien"));
    const voile = h("div", { class: "kfp-voile" }, feuille);
    (hudRef.stage || root).append(voile);
    feuille.querySelector("button").focus({ preventScroll: true });
  }

  // ---- guide ------------------------------------------------------------------------------
  async function guide() {
    detruireScene(); vider(); aller("guide");
    await banque.lot(FRUIT_ORDER.slice(), null);
    const fiche = h("section", { class: "kfp-fiche", "aria-live": "polite" });
    const grille = h("div", { class: "kfp-grille" }, FRUIT_ORDER.map(id => {
      const b = h("button", { class: "kfp-carte", type: "button", "aria-label": manifest.fruits[id].nom, onclick: () => montrer(id) },
        img(id, "kfp-carte-img"), h("span", {}, manifest.fruits[id].nom), save.decouverts.includes(id) ? h("i", { class: "kfp-vu", "aria-label": "reconnu" }, "✓") : null);
      return b;
    }));
    function montrer(id) {
      const f = fiches[id], m = manifest.fruits[id];
      fiche.replaceChildren(img(id, "kfp-fiche-img"), h("div", {}, h("h3", {}, m.nom), f.creole ? h("p", { class: "kfp-creole" }, f.creole) : null,
        h("p", {}, f.texte), h("p", { class: "kfp-doux" }, "Pour le reconnaître : " + f.indice.charAt(0).toLowerCase() + f.indice.slice(1))));
    }
    montrer(FRUIT_ORDER[0]);
    root.append(h("div", { class: "kfp-fond" }), h("main", { class: "kfp-page" }, h("div", { class: "kfp-page-tete" }, h("h2", {}, "Guide des fruits"), btn("Retour", accueil, "kfp-lien")), fiche, grille));
    root.querySelector(".kfp-carte").focus({ preventScroll: true });
  }

  // ---- réglages ---------------------------------------------------------------------------
  function reglages(depuisPause = false) {
    const r = save.reglages;
    const choix = (cle, valeurs) => h("div", { class: "kfp-seg", role: "group" }, valeurs.map(([v, t]) =>
      h("button", { type: "button", class: "kfp-btn kfp-seg-b", "aria-pressed": String(r[cle] === v), onclick: e => { r[cle] = v; sauver(); e.currentTarget.parentNode.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", "false")); e.currentTarget.setAttribute("aria-pressed", "true"); scene && scene.setEffets(); } }, t)));
    const sw = h("input", { type: "checkbox", id: "kfp-sons", checked: r.sons, onchange: e => { r.sons = e.target.checked; sons.on = r.sons; sauver(); if (r.sons) { sons.debloquer(); sons.bien(); } } });
    const sw30 = h("input", { type: "checkbox", id: "kfp-30", checked: r.fps30, onchange: e => { r.fps30 = e.target.checked; sauver(); scene && scene.setEffets(); } });
    const fermer = () => voile.remove();
    const feuille = h("div", { class: "kfp-feuille kfp-reglages", role: "dialog", "aria-label": "Réglages" },
      h("h2", {}, "Réglages"),
      h("label", { class: "kfp-ligne", for: "kfp-sons" }, "Bruitages", sw),
      h("div", { class: "kfp-ligne kfp-col" }, h("span", {}, "Effets"), choix("effets", [["auto", "Auto"], ["complet", "Complets"], ["leger", "Légers"], ["reduit", "Réduits"]])),
      h("div", { class: "kfp-ligne kfp-col" }, h("span", {}, "Réduire les mouvements"), choix("mouvement", [["auto", "Auto"], ["oui", "Oui"], ["non", "Non"]])),
      h("label", { class: "kfp-ligne", for: "kfp-30" }, "Mode léger à 30 images/s", sw30),
      h("p", { class: "kfp-petit-texte" }, "Moteur d'effets : " + (etatMoteur.texte || "pas encore lancé")),
      btn("Effacer ma progression", () => { if (confirm("Effacer les scores et les fruits reconnus ?")) { save.meilleur = { decouverte: 0, defi: 0 }; save.decouverts = []; save.vagueMax = 0; save.session = null; sauver(); } }, "kfp-lien"),
      btn("Fermer", fermer, "kfp-gros kfp-primaire"));
    const voile = h("div", { class: "kfp-voile kfp-haut" }, feuille);
    voile.addEventListener("keydown", e => { if (e.key === "Escape") fermer(); });
    root.append(voile);
    feuille.querySelector("input").focus({ preventScroll: true });
  }

  function detruireScene() { if (scene) { scene.destroy(); scene = null; } }
  function detruire() { detruireScene(); sons.dispose(); for (const c of cleanups) c(); root.remove(); }

  accueil();
  return { destroy: detruire, get scene() { return scene; }, banque, manifest, save };
}
