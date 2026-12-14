// Apiculteur péi : une simulation sans fin. On installe la reine et ses abeilles dans la ruche, on suit les floraisons de La Réunion,
// on récolte, on extrait, on met en pot, on étiquette et on vend. Pas de niveaux : l'objectif, c'est de vendre du miel, toujours un peu plus.
import type { Contexte, DefJeu, Jeu } from "../commun/moteur2d";
import { THEMES } from "../commun/moteur2d";
import { bouton, creerProgression, disposition, emoji, etoiles3, MARGE, type Zone } from "../commun/action-pei";
import type { Atelier, Etape, Geste } from "../commun/atelier";
import { Glisser } from "../commun/atelier";
import { ETAPES, etiqueterTypes } from "./miel-pei";
import {
  ARTICLES, CAP_HAUSSE, COULEUR_MIEL, ETIQ_MIEL, FAITS_API, IDS_LIEUX, LIEUX, NOM_MIEL, POTS_PAR_KG, PRIX, PRIX_COOP, PRIX_REVENTE,
  type Colonie, type Etat, type IdLieu, type Lot, type TypeMiel,
  ajouterRuche, capExtracteur, capMaturateur, caseLibre, dateDe, debloquer, etiqueter, exporter, flore, importer, installerEssaim, jourSuivant, libelleDate, livrerCommande,
  mettreEnPots, multRep, nouvelEtat, objectifDuMoment, operculation, photographier, potsNus, potsVendables, pretHausse, qReine, recolterHausses, ruchesDe, titreDe,
  traiterRecolte, vendreCoop, vendreEtal, humHausse, kgTotal, compterVarroas, traiterVarroa, declarerColeoptere, SEUIL_VARROA,
} from "../commun/apiculture-sim";
import { PLANCHES } from "../commun/apiculture-schemas";
import { QUESTIONS, marquerVue, melanger, nbVues, tirerQuestion, type Question } from "../commun/apiculture-questions";
import { ENCRE, barre, bloc, dessinerRuche, fondRucher, hauteurBloc, panneau, pastille } from "../commun/apiculture-dessins";

const CLE = "kwpei_apiculteur-pei_sim";
type Ecran = "rucher" | "ruche" | "miellerie" | "marche" | "boutique" | "carnet" | "atlas" | "quiz" | "bilan" | "geste";
type Act = { id: string; label: string; ok: boolean; raison?: string; vert?: boolean };
type Toast = { titre: string; texte: string; gravite: "bon" | "info" | "alerte"; t: number };
type Course = { titre: string; etapes: Etape[]; i: number; g: Geste; trans: number; quals: number[]; fin: (q: number) => void; inactif: number };
type Zn = { z: Zone; id: string; ok: boolean; raison?: string };
type Rang = { entete?: string; titre?: string; texte?: string; btn?: { label: string; id: string; ok: boolean; raison?: string; fond?: string } };

const NAV: { id: Ecran | "j1" | "j7"; label: string }[] = [
  { id: "rucher", label: "🏠 Rucher" }, { id: "miellerie", label: "🏭 Miellerie" }, { id: "marche", label: "🛒 Marché" }, { id: "boutique", label: "🧰 Boutique" },
  { id: "carnet", label: "📖 Carnet" }, { id: "atlas", label: "🔬 Atlas" }, { id: "quiz", label: "❓ Quiz" }, { id: "bilan", label: "📊 Bilan" }, { id: "j1", label: "▶ 1 jour" }, { id: "j7", label: "⏩ 7 jours" },
];
const faitsListe = Object.entries(FAITS_API).map(([id, f]) => ({ id, ...f }));

/** Le geste de la pose de la reine : on glisse la cagette (avec son bouchon de candi) entre deux cadres. */
function etapePoseReine(): Etape {
  return {
    nom: "Poser la reine", icone: "👑", consigne: "Glisse la cagette de la reine entre deux cadres de la ruche.", savoir: FAITS_API.cagette.texte,
    creer: (z, a) => {
      const portrait = z.h > z.w * 0.8, cx = z.x + z.w / 2, nf = 7, fw = Math.min(46, (z.w - 40) / nf), gx = cx - (nf * fw) / 2, fh = Math.min(z.h * 0.55, 150), fy = z.y + z.h * 0.42 - fh * 0.2;
      const slot: Zone = { x: gx + fw * 3 - 4, y: fy, w: fw + 8, h: fh };
      const depart = { x: z.x + z.w * (portrait ? 0.5 : 0.14), y: z.y + z.h - 44 };
      return new Glisser(z, {
        c: a.c, objets: [{ x: depart.x, y: depart.y, cible: 0, r: 46 }], slots: [{ z: slot, cap: 1 }],
        fond: (ctx) => {
          ctx.fillStyle = "#e9c27a"; ctx.strokeStyle = "#7a4e22"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(gx - 12, fy - 10, nf * fw + 24, fh + 26, 10); ctx.fill(); ctx.stroke();
          for (let i = 0; i < nf; i++) { ctx.fillStyle = i === 3 ? "#d8aa5c" : "#f6dfa2"; ctx.strokeStyle = "#8a5a2a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(gx + i * fw + 2, fy, fw - 4, fh, 5); ctx.fill(); ctx.stroke(); if (i !== 3) { ctx.fillStyle = "rgba(230,170,50,0.55)"; ctx.fillRect(gx + i * fw + 6, fy + fh * 0.18, fw - 12, fh * 0.55); } }
          ctx.fillStyle = "#fff"; ctx.font = "800 13px Nunito, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.fillText("Cadres de la ruche", cx, fy - 16);
        },
        objet: (ctx, ob, drag) => {
          ctx.save(); ctx.translate(ob.x, ob.y); if (drag) ctx.scale(1.12, 1.12);
          ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 8; ctx.fillStyle = "#f4efe2"; ctx.strokeStyle = "#7a6a4a"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(-30, -13, 60, 26, 6); ctx.fill(); ctx.shadowColor = "transparent"; ctx.stroke();
          ctx.strokeStyle = "rgba(122,106,74,0.6)"; ctx.lineWidth = 1; for (let i = -22; i <= 14; i += 7) { ctx.beginPath(); ctx.moveTo(i, -11); ctx.lineTo(i, 11); ctx.stroke(); }
          ctx.fillStyle = "#fff6d8"; ctx.beginPath(); ctx.roundRect(16, -9, 11, 18, 3); ctx.fill(); ctx.stroke();
          ctx.restore(); emoji(ctx, "👑", ob.x - 8, ob.y - 1, 17);
        },
        slot: (ctx, sz, _i, nb, t) => { if (nb > 0) return; ctx.save(); ctx.setLineDash([8, 6]); ctx.strokeStyle = `rgba(255,255,255,${0.7 + 0.3 * Math.sin(t * 5)})`; ctx.lineWidth = 3; ctx.strokeRect(sz.x, sz.y, sz.w, sz.h); ctx.restore(); },
        pose: (_ob, _s, ok) => { if (ok) { a.c.sons.doux(3); a.c.sons.bourdon(0.7); } else a.c.sons.tic(); },
      });
    },
  };
}
const STEP_ENFUMER = ETAPES[0], STEP_CADRES = ETAPES[1], STEP_DESOP = ETAPES[2], STEP_EXTRAIRE = ETAPES[3], STEP_ECUMER = ETAPES[4], STEP_DECOUPER = ETAPES[5], STEP_POTS = ETAPES[6];
const aleaAtelier = (c: Contexte) => ({ c }) as unknown as Atelier;

class Apiculteur implements Jeu {
  L: number; H: number; t = 0; E: Etat; ecran: Ecran = "rucher"; lieu: IdLieu = "baies"; sel = -1;
  zones: Zn[] = []; toasts: Toast[] = []; course: Course | null = null; page = 0; confirm = ""; appui: Zn | null = null; appuiT = 0;
  qz: { q: Question; opts: string[]; choix: number } | null = null;
  sess: Record<string, number>; flash = 0; scroll = 0; maxScroll = 0; dragY = 0; dragS = 0; bouge = false;
  constructor(public c: Contexte, private P: ReturnType<typeof creerProgression>) {
    this.L = c.L; this.H = c.H;
    let E: Etat | null = null;
    try { E = importer(localStorage.getItem(CLE)); } catch { /* rien */ }
    this.E = E ?? nouvelEtat();
    if (this.E.jour === 0 && this.E.stats.gratuit === undefined) this.E.stats.gratuit = 1;
    this.sess = { vendu: this.E.vendu, pots: this.E.stats.pots, commandes: this.E.stats.commandes, visites: this.E.stats.visites, gagne: this.E.gagne };
    this.lieu = this.E.lieux[0] ?? "baies";
    const premiere = this.E.colonies.find((k) => k.etat === "vide" && this.E.jour === 0);
    if (premiere) { this.sel = premiere.id; this.ecran = "ruche"; this.lieu = premiere.lieu; }
    this.hud(); this.ciel();
    this.dire("Bienvenue, apiculteur !", this.E.jour === 0 ? "Ta première ruche est vide. Installe l'essaim : la reine et ses abeilles." : `Te revoilà au ${libelleDate(this.E.jour)}.`, "info");
  }
  // ----------------------------------------------------------------------------------------------------------------
  hud() { const E = this.E; this.c.hud({ score: Math.round(E.gagne), objectif: libelleDate(E.jour) }); }
  ciel() { const E = this.E; try { this.c.ciel({ meteo: E.cyclone.phase >= 2 ? "cyclone" : E.meteo === "pluie" ? "pluie" : null, couvert: E.meteo === "soleil" ? 0 : E.meteo === "nuageux" ? 0.4 : 0.8, duree: 2 }); } catch { /* rien */ } }
  sauver() { try { localStorage.setItem(CLE, exporter(this.E)); } catch { /* rien */ } }
  dire(titre: string, texte: string, gravite: Toast["gravite"] = "info") { this.toasts.push({ titre, texte, gravite, t: 0 }); if (this.toasts.length > 5) this.toasts.shift(); }
  fait(id?: string) { if (debloquer(this.E, id) && id) { const f = FAITS_API[id]; this.dire("📖 Nouveau dans ton carnet", f.titre, "bon"); this.c.sons.doux(4); } }
  colSel(): Colonie | undefined { return this.E.colonies.find((k) => k.id === this.sel); }
  get lay() { return disposition(this.L, this.H - 34, NAV.length, 4, 2); }   // 34 px de réserve en bas : le bandeau du site ne couvre rien
  redim(L: number, H: number) { this.L = L; this.H = H; if (this.course) this.course.g = this.course.etapes[this.course.i].creer(this.zoneGeste(), aleaAtelier(this.c), 0); }
  instantane() { return { E: this.E, ecran: this.ecran === "geste" ? "rucher" : this.ecran, sel: this.sel, lieu: this.lieu }; }
  restaurer(e: unknown) {
    const o = e as { E?: Etat; ecran?: Ecran; sel?: number; lieu?: IdLieu };
    const E = importer(JSON.stringify(o?.E ?? null)); if (!E) return;
    this.E = E; this.ecran = o.ecran ?? "rucher"; this.sel = o.sel ?? -1; this.lieu = o.lieu ?? this.E.lieux[0]; this.course = null; this.hud(); this.ciel();
  }
  detruire() { this.sauver(); }

  // ----------------------------------------------------------------------------------------------------------------
  // Le temps qui passe
  // ----------------------------------------------------------------------------------------------------------------
  avancer(n: number) {
    const E = this.E, kgAvant = this.stocksKg();
    for (let i = 0; i < n; i++) {
      const evs = jourSuivant(E, this.c.rnd); let stop = false;
      for (const ev of evs) { this.dire(ev.titre, ev.texte, ev.gravite); this.fait(ev.fait); if (ev.gravite === "alerte") stop = true; }
      if (stop) { if (n > 1) this.dire("Pause", "Un événement demande ton attention : la semaine s'arrête là.", "info"); break; }
    }
    void kgAvant;
    this.hud(); this.ciel(); this.sauver(); this.c.sons.doux(1);
  }
  stocksKg() { return this.E.lots.reduce((a, l) => a + l.kg, 0); }

  // ----------------------------------------------------------------------------------------------------------------
  // Les gestes : on réutilise les mécaniques de Miel péi (enfumer, cadres, désoperculer, extraire, écumer, couper, mettre en pot, étiqueter)
  // ----------------------------------------------------------------------------------------------------------------
  zoneGeste(): Zone {
    const S = this.lay.scene, h = Math.min(64, S.h * 0.26);
    return { x: S.x, y: S.y + h + 4, w: S.w, h: S.h - h - 4 };
  }
  lancer(titre: string, etapes: Etape[], fin: (q: number) => void) {
    const e0 = etapes[0];
    this.course = { titre, etapes, i: 0, g: e0.creer(this.zoneGeste(), aleaAtelier(this.c), 0), trans: 0, quals: [], fin, inactif: 0 };
    this.ecran = "geste"; this.c.sons.reveiller();
  }
  finGeste(annule: boolean) {
    const k = this.course; this.course = null;
    this.ecran = this.sel >= 0 && this.colSel() ? "ruche" : "rucher";
    if (k && !annule) { const q = k.quals.reduce((a, b) => a + b, 0) / Math.max(1, k.quals.length); k.fin(q); }
    this.hud(); this.sauver();
  }
  retourEcran: Ecran = "rucher";

  // ----------------------------------------------------------------------------------------------------------------
  // Actions sur une ruche
  // ----------------------------------------------------------------------------------------------------------------
  prixEssaim(): number { const E = this.E; return E.colonies.every((k) => k.etat === "vide") && (E.stats.gratuit > 0 || E.argent < PRIX.paquet) ? 0 : PRIX.paquet; }
  actionsRuche(c: Colonie): Act[] {
    const E = this.E, a: Act[] = [];
    if (c.etat === "vide") {
      const p = this.prixEssaim();
      a.push({ id: "installer", label: p ? `🐝 Installer l'essaim ${p} €` : "🐝 Installer l'essaim (offert)", ok: E.argent >= p, raison: "Il te faut plus de sous : vends du miel d'abord.", vert: true });
      a.push({ id: "retirer", label: "🗑️ Retirer la ruche", ok: E.colonies.length > 1, raison: "Garde au moins une ruche." });
      return a;
    }
    const prets = c.hausses.filter((h) => pretHausse(h)).length, remplies = c.hausses.filter((h) => h.kg >= 1.5).length;
    const loqueVue = !!c.connu && c.connu.loque > 0 && c.connu.jour >= E.jour - 40;
    a.push({ id: "visiter", label: "👀 Visiter", ok: true, vert: !E.stats.visites });
    a.push({ id: "hausse", label: `📦 Hausse ${PRIX.hausse} €`, ok: c.hausses.length < 3 && E.argent >= PRIX.hausse && c.corps >= 1.5, raison: c.hausses.length >= 3 ? "Trois hausses au maximum." : c.corps < 1.5 ? "Attends que la colonie ait ses propres réserves." : "Il te faut plus de sous." });
    a.push({ id: "recolter", label: prets ? `🍯 Récolter (${prets})` : remplies ? "🍯 Récolter trop tôt" : "🍯 Récolter", ok: remplies > 0, raison: "Aucune hausse n'a encore assez de miel : attends." });
    a.push({ id: "nourrir", label: `🥣 Nourrir ${PRIX.sirop} €`, ok: c.hausses.length === 0 && E.argent >= PRIX.sirop, raison: c.hausses.length ? "Retire d'abord les hausses : le sucre se retrouverait dans ton miel." : "Il te faut plus de sous." });
    a.push({ id: "coupelles", label: `🐜 Coupelles ${PRIX.kit} €`, ok: c.kitJours <= 0 && E.argent >= PRIX.kit, raison: c.kitJours > 0 ? "Les coupelles sont déjà en place." : "Il te faut plus de sous." });
    a.push({ id: "sangler", label: `⛓️ Sangler ${PRIX.sangle} €`, ok: !c.sangle && E.argent >= PRIX.sangle, raison: c.sangle ? "Cette ruche est déjà sanglée." : "Il te faut plus de sous." });
    a.push({ id: "diviser", label: `✂️ Diviser ${PRIX.ruche} €`, ok: c.pop >= 30 && c.couv >= 14 && !!c.reine && caseLibre(E, c.lieu) >= 0 && E.argent >= PRIX.ruche, raison: !c.reine || c.pop < 30 || c.couv < 14 ? "La colonie doit être forte, avec beaucoup de couvain." : caseLibre(E, c.lieu) < 0 ? "Plus de place dans ce rucher." : "Il te faut plus de sous." });
    a.push({ id: "reine", label: `👑 Nouvelle reine ${PRIX.reine} €`, ok: E.argent >= PRIX.reine && !c.cagette, raison: c.cagette ? "Une reine est déjà en cagette." : "Il te faut plus de sous." });
    const autres = E.lieux.filter((l) => l !== c.lieu && caseLibre(E, l) >= 0);
    a.push({ id: "deplacer", label: autres.length ? `🚚 Vers ${LIEUX[autres[0]].court}` : "🚚 Déplacer", ok: autres.length > 0 && c.loque === 0, raison: c.loque > 0 ? "Une ruche malade ne doit jamais être déplacée." : "Pour la transhumance, achète un autre rucher à la boutique." });
    a.push({ id: "compter", label: "🔬 Compter le varroa", ok: true });
    a.push({ id: "traiter", label: "💊 Traiter 8 €", ok: c.hausses.length === 0 && c.traite <= 0 && E.argent >= 8, raison: c.hausses.length ? "Retire d'abord les hausses : on ne traite jamais avec des hausses en place." : c.traite > 0 ? "Un traitement est déjà en cours." : "Il te faut 8 pièces." });
    if (c.coleo > 0 && c.visite >= E.jour - 3) a.push({ id: "coleo", label: "🪲 Déclarer le coléoptère", ok: true });
    if (loqueVue) a.push({ id: "bruler", label: "🔥 Déclarer et brûler", ok: true });
    return a;
  }
  agir(c: Colonie, id: string) {
    const E = this.E, snd = this.c.sons;
    switch (id) {
      case "installer": this.poserReine(c, true); break;
      case "reine": this.poserReine(c, false); break;
      case "compter": { const v = compterVarroas(c, E, this.c.rnd); this.fait("varroa"); this.fait("compte"); this.dire("Comptage terminé", `${v.toFixed(1)} varroas pour 100 abeilles. ${v >= SEUIL_VARROA ? "C'est au-dessus de 3 : retire les hausses et traite." : "C'est correct, continue de surveiller."}`, v >= SEUIL_VARROA ? "alerte" : "bon"); break; }
      case "traiter": { const r = traiterVarroa(c, E); if (r.ok) { this.fait("traitement"); this.dire("Traitement en cours", "Le traitement dure environ 14 jours. Garde les hausses retirées pendant ce temps.", "info"); } else this.dire("Pas possible", r.raison || "", "info"); break; }
      case "coleo": { if (declarerColeoptere(c, E)) { this.fait("coleoptere"); this.dire("Déclaré et traité", "Tu as retiré les cadres atteints et prévenu les autorités. Les clients te font confiance.", "bon"); } break; }
      case "retirer": E.colonies = E.colonies.filter((k) => k !== c); this.sel = -1; this.ecran = "rucher"; this.dire("Ruche retirée", "La place est libre dans le rucher.", "info"); break;
      case "visiter": {
        const k = this.colSel(); if (!k) break;
        const troubleCagette = !!k.cagette;
        this.lancer(`Visite de la ruche`, [STEP_ENFUMER, STEP_CADRES], (q) => {
          if (troubleCagette && k.cagette) { k.cagette.p = Math.max(0.2, k.cagette.p - 0.2); this.dire("Tu les as dérangées", "On laisse les abeilles tranquilles les deux premiers jours : la reine risque d'être refusée.", "alerte"); }
          const kn = photographier(k, E, q > 0.4); E.stats.visites++; k.visite = E.jour; this.fait("visite"); this.fait("couvain"); this.fait("fumee"); if (k.coleo > 0) { this.fait("coleoptere"); this.dire("Un petit coléoptère !", "Tu as repéré un Aethina tumida dans la ruche. Déclare-le : une colonie forte se défend mieux.", "alerte"); }
          if (kn.reine === "vieille") this.fait("fusionreine"); if (kn.royales > 0) this.fait("essaimage"); if (kn.loque) this.fait("loque");
          const texte = [kn.reine === "absente" ? "Pas de reine !" : kn.reine === "vieille" ? "La reine est âgée." : "La reine est là.", kn.royales ? "Cellules royales repérées : la colonie veut essaimer." : "", kn.loque ? "Le couvain est en mosaïque, avec des opercules affaissés : c'est la loque américaine !" : "", kn.fourmis > 0.5 ? "Des fourmis rôdent." : ""].filter(Boolean).join(" ");
          this.dire("Visite terminée", texte, kn.loque || kn.reine === "absente" ? "alerte" : "bon");
          this.sauver();
        }); return;
      }
      case "hausse": E.argent -= PRIX.hausse; c.hausses.push({ kg: 0, mat: 0, src: { foret: 0, baies: 0, letchi: 0, tan: 0 } }); this.fait("hausse"); snd.bois(0); this.dire("Hausse posée", "Les abeilles vont la remplir de miel quand les fleurs donneront du nectar.", "bon"); break;
      case "recolter": {
        const prets = c.hausses.some(pretHausse);
        if (!prets && this.confirm !== "recolte" + c.id) { this.confirm = "recolte" + c.id; this.dire("Pas encore mûr ?", "Le miel n'est pas assez operculé : il sera trop humide. Touche encore « Récolter » pour le prendre quand même.", "alerte"); return; }
        this.confirm = "";
        this.lancer("Récolte des hausses", [STEP_ENFUMER, STEP_CADRES], (q) => {
          const r = recolterHausses(E, c, q, this.c.rnd, !prets); if (!r) return;
          this.fait("hausse"); this.fait("mur"); this.fait(r.type === "baies" ? "baies" : r.type === "letchi" ? "letchi" : r.type === "tan" ? "tan" : "forêt");
          if (r.tan) this.dire("Du tan rouge !", "Ces abeilles ont butiné du tan rouge : ce miel aux reflets verts est très rare.", "bon");
          this.dire("Récolte !", `${r.kg.toFixed(1)} kg de miel de ${NOM_MIEL[r.type]}.${E.equip.refracto ? ` Eau : ${r.hum.toFixed(1)} %.` : r.hum > 18 ? " Il semble un peu humide." : ""} Va à la miellerie pour l'extraire.`, "bon"); this.c.sons.piece();
        }); return;
      }
      case "nourrir": E.argent -= PRIX.sirop; c.corps = Math.min(9, c.corps + 1.5); c.faimJours = 0; this.fait("nourrir"); snd.miel(0.5); this.dire("Sirop donné", "La colonie a de quoi tenir quelques jours.", "bon"); break;
      case "coupelles": E.argent -= PRIX.kit; c.kitJours = 40; this.fait("fourmis"); snd.eau(0.3); this.dire("Coupelles posées", "Les fourmis ne passeront plus pendant des semaines.", "bon"); break;
      case "sangler": E.argent -= PRIX.sangle; c.sangle = true; this.fait("cyclone"); snd.clic(); this.dire("Ruche sanglée", "Le toit et la ruche tiendront mieux en cas de cyclone.", "bon"); break;
      case "diviser": {
        E.argent -= PRIX.ruche; const cs = caseLibre(E, c.lieu), n = ajouterRuche(E, c.lieu, cs);
        n.etat = "vive"; n.pop = c.pop * 0.4; n.couv = c.couv * 0.4; n.corps = 2; n.reine = null; n.royales = 3; n.orphJours = 1; n.age = 0; c.pop *= 0.6; c.couv *= 0.6; E.stats.divisions++;
        this.fait("division"); this.fait("orpheline"); this.dire("Colonie divisée", "La nouvelle ruche va élever sa propre reine : dans trois semaines environ, elle pondra.", "bon"); snd.pop(2); break;
      }
      case "deplacer": {
        const l = E.lieux.find((x) => x !== c.lieu && caseLibre(E, x) >= 0); if (!l) break;
        c.lieu = l; c.case_ = caseLibre(E, l); c.stress += 2; this.lieu = l; this.fait("transhumance"); this.dire("Transhumance", `La ruche a rejoint : ${LIEUX[l].nom}. ${flore(l, dateDe(E.jour).mois, dateDe(E.jour).annee).fleur ?? "Peu de fleurs en ce moment."}`, "info"); this.ecran = "rucher"; this.sel = -1; break;
      }
      case "bruler": {
        c.etat = "vide"; c.hausses = []; c.reine = null; c.pop = 0; c.couv = 0; c.loque = 0; c.connu = null; E.reputation = Math.min(100, E.reputation + 3); this.fait("loque"); this.fait("declaration");
        this.dire("Ruche déclarée et brûlée", "Tu as déclaré la maladie et protégé tes autres ruches. Les clients te font confiance.", "bon"); this.ecran = "rucher"; this.sel = -1; break;
      }
    }
    this.hud(); this.sauver();
  }
  /** Pose de la reine (nouvelle colonie ou remplacement). */
  poserReine(c: Colonie, essaim: boolean) {
    const E = this.E, prix = essaim ? this.prixEssaim() : PRIX.reine;
    this.lancer(essaim ? "Pose de la reine" : "Nouvelle reine", [STEP_ENFUMER, etapePoseReine()], (q) => {
      if (E.argent < prix) return;
      E.argent -= prix; if (E.stats.gratuit && essaim) E.stats.gratuit = 0;
      const p = 0.62 + 0.36 * q;
      if (essaim) installerEssaim(c, p);
      else { c.reine = { age: 0, q: 0.7 + this.c.rnd() * 0.25, libre: false, fecondee: true }; c.cagette = { jours: 2, p: Math.min(0.95, p) }; c.orphJours = 0; c.pondeuses = false; }
      this.fait("cagette"); this.fait("reine"); if (!essaim) this.fait("fusionreine");
      this.dire(essaim ? "L'essaim est installé !" : "Nouvelle reine en cagette", "Laisse les abeilles tranquilles deux jours : elles libèrent la reine en mangeant le candi. Touche « 1 jour » ou « 7 jours » pour faire passer le temps.", "bon");
      this.c.kw.joue("etoiles", this.L / 2, this.H / 2, { intensite: 0.5 }); this.c.sons.victoire();
    });
  }

  // ----------------------------------------------------------------------------------------------------------------
  // Miellerie
  // ----------------------------------------------------------------------------------------------------------------
  actionsMiellerie(): Act[] {
    const E = this.E, a: Act[] = [], cap = capExtracteur(E);
    const libre = capMaturateur(E) - E.lots.reduce((s, l) => s + l.kg, 0);
    a.push({ id: "extraire", label: `🌀 Extraire (${Math.min(cap, E.recolte.length)})`, ok: E.recolte.length > 0 && libre >= 1, raison: !E.recolte.length ? "Aucune hausse à extraire : récolte d'abord." : "Le maturateur est plein : mets du miel en pot ou vends-le." });
    const l0 = this.lotPret();
    a.push({ id: "ecumer", label: "🥄 Écumer le lot", ok: E.lots.some((l) => !l.ecume), raison: "Aucun lot à écumer." });
    a.push({ id: "pots", label: "🫙 Mettre en pot", ok: !!l0 && E.argent >= 2, raison: !E.lots.length ? "Rien dans le maturateur." : "Laisse le miel reposer trois jours." });
    a.push({ id: "potsvite", label: "🫙 Tout en pot (vite)", ok: !!l0 && E.argent >= 2, raison: !E.lots.length ? "Rien dans le maturateur." : "Laisse le miel reposer trois jours." });
    a.push({ id: "etiqueter", label: `🏷️ Étiqueter (${potsNus(E)})`, ok: potsNus(E) > 0, raison: "Aucun pot à étiqueter." });
    a.push({ id: "etiqvite", label: "🏷️ Tout étiqueter (vite)", ok: potsNus(E) > 0, raison: "Aucun pot à étiqueter." });
    a.push({ id: "rayon", label: "🔪 Miel en rayon", ok: E.recolte.length > 0, raison: "Il te faut une hausse récoltée." });
    a.push({ id: "vrac", label: "🏪 Vendre en vrac", ok: E.lots.length > 0, raison: "Rien à vendre en vrac." });
    return a;
  }
  lotPret(): Lot | undefined { return this.E.lots.find((l) => l.jours >= 3 && l.kg >= 0.3 && !l.fermente) ?? this.E.lots.find((l) => l.kg >= 0.3); }
  agirMiellerie(id: string) {
    const E = this.E, snd = this.c.sons;
    switch (id) {
      case "extraire": this.retourEcran = "miellerie"; this.lancer("Extraction du miel", [STEP_DESOP, STEP_EXTRAIRE], (q) => {
        const lot = traiterRecolte(E, capExtracteur(E), q); if (!lot) return; this.fait("desoperculer"); this.fait("extracteur"); this.fait("decanter");
        this.dire("Miel extrait", `${lot.kg.toFixed(1)} kg de miel de ${NOM_MIEL[lot.type]} reposent dans le maturateur${E.equip.refracto ? ` (eau : ${lot.hum.toFixed(1)} %)` : ""}. Écume-le puis attends trois jours.`, "bon"); snd.miel(0.8);
      }); return;
      case "ecumer": {
        const lot = E.lots.find((l) => !l.ecume); if (!lot) break;
        this.retourEcran = "miellerie"; this.lancer("Écumer le miel", [STEP_ECUMER], (q) => { lot.ecume = true; lot.qual = Math.min(1.05, lot.qual + 0.12 * q); this.fait("decanter"); this.dire("Lot écumé", "Les bulles et la cire sont retirées : ton miel est plus net.", "bon"); }); return;
      }
      case "pots": {
        const lot = this.lotPret(); if (!lot) break;
        this.retourEcran = "miellerie"; this.lancer("Mise en pot", [STEP_POTS], (q) => { const n = mettreEnPots(E, lot, 6, q); this.fait("pots"); this.fait("fluide"); this.dire(`${n} pots remplis`, "Propres, secs et bien fermés. Pense à les étiqueter !", "bon"); snd.cling(2); }); return;
      }
      case "potsvite": { const lot = this.lotPret(); if (!lot) break; const n = mettreEnPots(E, lot, 999, 0.55); this.fait("pots"); this.dire(`${n} pots remplis`, "Mise en pot rapide : un peu moins soignée qu'avec le geste.", "bon"); snd.cling(1); break; }
      case "etiqueter": {
        const s = E.pots.filter((p) => p.nus > 0).sort((a, b) => b.nus - a.nus)[0]; if (!s) break;
        const autre = (E.pots.find((p) => p.type !== s.type && p.nus > 0)?.type ?? (["baies", "letchi", "foret"] as TypeMiel[]).find((t) => t !== s.type)) as TypeMiel;
        const defs = (t: TypeMiel) => ({ nom: `Miel de ${NOM_MIEL[t]}`, coul: COULEUR_MIEL[t], etiq: ETIQ_MIEL[t] });
        const n = Math.min(6, s.nus);
        this.retourEcran = "miellerie";
        this.lancer("Étiquetage", [{ nom: "Étiqueter", icone: "🏷️", consigne: `Glisse chaque pot dans la caisse de son miel : ${NOM_MIEL[s.type]} ou ${NOM_MIEL[autre]}.`, savoir: FAITS_API.reputation.texte, creer: (z, a, tour) => etiqueterTypes(z, a, tour, [defs(s.type), defs(autre)]) }], (q) => {
          const k = etiqueter(E, s.type, n, q); this.fait("reputation"); this.dire(`${k} pots étiquetés`, `Le bon nom de fleur sur le pot : c'est ce qui rassure les clients.`, "bon"); snd.cling(3);
        }); return;
      }
      case "etiqvite": { let k = 0; for (const p of E.pots) k += etiqueter(E, p.type, 999, 0.55); this.dire(`${k} pots étiquetés`, "Étiquetage rapide : tu ne les as pas triés avec soin.", "info"); snd.cling(1); break; }
      case "rayon": {
        const r = E.recolte[0]; if (!r) break;
        this.retourEcran = "miellerie"; this.lancer("Miel en rayon", [STEP_DECOUPER], (q) => {
          const kg = Math.min(1, r.kg); r.kg -= kg; if (r.kg < 0.2) E.recolte = E.recolte.filter((x) => x !== r);
          const gain = Math.round(kg * 4 * 5.5 * (0.7 + 0.3 * q) * multRep(E) * 10) / 10; E.argent += gain; E.gagne += gain; E.vendu += kg; this.fait("filiere"); this.dire("Rayons vendus", `${(kg * 4).toFixed(0)} morceaux de rayon : +${gain.toFixed(1)} €.`, "bon"); snd.piece();
        }); return;
      }
      case "vrac": {
        const lot = this.lotPret() ?? E.lots[0]; if (!lot) break; const kg = lot.kg, g = vendreCoop(E, lot); this.fait("coop");
        this.dire("Vendu à la coopérative", `${kg.toFixed(1)} kg en vrac : +${g.toFixed(1)} €. C'est sûr, mais moins payé que le miel en pots.`, "info"); snd.piece(); break;
      }
    }
    this.hud(); this.sauver();
  }

  // ----------------------------------------------------------------------------------------------------------------
  // Dessin
  // ----------------------------------------------------------------------------------------------------------------
  maj(dt: number) {
    this.t += dt; this.flash = Math.max(0, this.flash - dt);
    for (const k of this.toasts.slice(0, 1)) k.t += dt;
    if (this.toasts.length && this.toasts[0].t > 5.5) this.toasts.shift();
    const k = this.course; if (!k) return;
    if (k.trans > 0) { k.trans -= dt; if (k.trans <= 0) { if (k.i < k.etapes.length - 1) { k.i++; k.g = k.etapes[k.i].creer(this.zoneGeste(), aleaAtelier(this.c), 0); k.inactif = 0; } else { const retour = this.retourEcran; this.finGeste(false); if (this.ecran !== "ruche") this.ecran = retour; this.retourEcran = "rucher"; } } return; }
    k.inactif += dt; k.g.maj(dt);
    if (k.g.fini) { k.quals.push(k.g.qual); k.trans = 0.9; this.c.sons.doux(k.i + 2); this.dire(k.etapes[k.i].nom + " : bien joué", k.etapes[k.i].savoir, "bon"); this.toasts = this.toasts.slice(-1); }
  }
  zn(z: Zone, id: string, ok = true, raison?: string) { this.zones.push({ z, id, ok, raison }); }
  dessiner(ctx: CanvasRenderingContext2D) {
    const E = this.E, lay = this.lay, S = lay.scene; this.zones = [];
    // l'ardoise de fond : le décor du moteur reste visible autour
    // boutons de navigation
    const cible = objectifDuMoment(E).cible, pulse = 0.5 + 0.5 * Math.sin(this.t * 4);
    const navCible = cible === "ruche" || cible === "recolter" || cible === "visiter" || cible === "transhumance" ? "rucher" : cible === "miellerie" ? "miellerie" : cible === "marche" ? "marche" : cible === "boutique" ? "boutique" : "";
    NAV.forEach((n, i) => {
      const z = lay.boutons[i], actif = this.ecran === n.id || (this.ecran === "ruche" && n.id === "rucher") || (this.ecran === "geste" && n.id === (this.retourEcran === "miellerie" ? "miellerie" : "rucher"));
      bouton(ctx, z, n.label, { fond: actif ? "#ffd65a" : n.id === "j1" || n.id === "j7" ? "#bfe6a0" : "#fff1c9", taille: 14, appui: this.appui?.id === n.id ? 1 : 0, actif: this.ecran !== "geste" });
      if (navCible === n.id && this.ecran !== "geste" && !actif) { ctx.save(); ctx.strokeStyle = `rgba(255,120,40,${0.5 + 0.5 * pulse})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(z.x - 3, z.y - 3, z.w + 6, z.h + 6, 18); ctx.stroke(); ctx.restore(); }
      this.zn(z, "nav:" + n.id, this.ecran !== "geste");
    });
    if (this.ecran === "geste" && this.course) this.dessinerGeste(ctx);
    else {
      const corps = this.bandeau(ctx, S);
      switch (this.ecran) {
        case "rucher": this.dessinerRucher(ctx, corps); break;
        case "ruche": this.dessinerRuche(ctx, corps); break;
        case "miellerie": this.dessinerMiellerie(ctx, corps); break;
        case "marche": this.dessinerMarche(ctx, corps); break;
        case "boutique": this.dessinerBoutique(ctx, corps); break;
        case "carnet": this.dessinerCarnet(ctx, corps); break;
        case "atlas": this.dessinerAtlas(ctx, corps); break;
        case "quiz": this.dessinerQuiz(ctx, corps); break;
        case "bilan": this.dessinerBilan(ctx, corps); break;
      }
    }
    this.dessinerToast(ctx, S);
  }
  /** Bandeau du haut : date, météo, argent et objectif du moment. */
  bandeau(ctx: CanvasRenderingContext2D, S: Zone): Zone {
    const E = this.E, d = dateDe(E.jour), meteo = E.cyclone.phase >= 2 ? "🌀" : E.meteo === "soleil" ? "☀️" : E.meteo === "nuageux" ? "⛅" : "🌧️";
    const obj = objectifDuMoment(E).texte, h = this.H < 520 ? 52 : 62;
    panneau(ctx, S.x, S.y, S.w, h);
    const items = [`📅 ${d.jour} ${libelleDate(E.jour).split(" ")[1]}`, meteo, `💰 ${Math.round(E.argent)} €`, `⭐ ${Math.round(E.reputation)}`];
    let taille = 14; ctx.font = `800 ${taille}px Nunito, system-ui, sans-serif`;
    const largeur = () => items.reduce((a, s) => a + ctx.measureText(s).width, 0) + (items.length - 1) * 14;
    while (largeur() > S.w - 20 && taille > 10) { taille--; ctx.font = `800 ${taille}px Nunito, system-ui, sans-serif`; }
    let x = S.x + 10; ctx.fillStyle = ENCRE; ctx.textAlign = "left"; ctx.textBaseline = "top";
    for (const s of items) { ctx.fillText(s, x, S.y + 6); x += ctx.measureText(s).width + 14; }
    if (E.cyclone.phase > 0) { ctx.fillStyle = "#c8402b"; ctx.textAlign = "right"; ctx.fillText(["", "Alerte jaune", "Alerte orange", "ALERTE ROUGE"][E.cyclone.phase], S.x + S.w - 10, S.y + 6); }
    bloc(ctx, "🎯 " + obj, S.x + 10, S.y + 6 + taille * 1.45, S.w - 20, Math.max(11, taille - 1), "#2f6a3a", 1.2, 800, 2);
    return { x: S.x, y: S.y + h + 6, w: S.w, h: S.h - h - 6 };
  }
  dessinerRucher(ctx: CanvasRenderingContext2D, B: Zone) {
    const E = this.E, d = dateDe(E.jour);
    let y = B.y;
    if (E.lieux.length > 1) {
      const tw = (B.w - 6 * (E.lieux.length - 1)) / E.lieux.length;
      E.lieux.forEach((l, i) => { const z = { x: B.x + i * (tw + 6), y, w: tw, h: 30 }; bouton(ctx, z, `${LIEUX[l].emoji} ${LIEUX[l].court}`, { fond: l === this.lieu ? "#ffd65a" : "#fff1c9", taille: 13 }); this.zn(z, "lieu:" + l); });
      y += 36;
    }
    const f = flore(this.lieu, d.mois, d.annee), F = { x: B.x, y, w: B.w, h: B.h - (y - B.y) };
    fondRucher(ctx, F.x, F.y, F.w, F.h, this.lieu, this.t, f.flux >= 0.6);
    // une case par colonie, plus une case « + » pour une nouvelle ruche
    const mes = ruchesDe(E, this.lieu).sort((a, b) => a.case_ - b.case_), libre = caseLibre(E, this.lieu);
    const cellules: (Colonie | null)[] = [...mes, ...(libre >= 0 ? [null] : [])];
    const cols = 4, rows = Math.ceil(cellules.length / cols), pad = 6, top = Math.min(30, F.h * 0.2), cw = (F.w - pad * 2) / cols, ch = Math.min((F.h - top - pad) / rows, cw * 1.5);
    cellules.forEach((col, i) => {
      const cx = F.x + pad + (i % cols) * cw + cw / 2, by = F.y + F.h - pad - (rows - 1 - Math.floor(i / cols)) * ch - 2;
      const z = { x: cx - cw / 2 + 2, y: by - ch + 2, w: cw - 4, h: ch - 2 };
      if (!col) { ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(z.x + 4, z.y + 4, z.w - 8, z.h - 8, 10); ctx.stroke(); ctx.restore(); ctx.fillStyle = "rgba(255,255,255,0.95)"; ctx.font = `800 ${Math.max(11, Math.min(14, cw / 6))}px Nunito, system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(`+ ruche`, cx, by - ch / 2 - 8); ctx.fillText(`${PRIX.ruche} €`, cx, by - ch / 2 + 9); this.zn(z, "case:" + libre, E.argent >= PRIX.ruche, "Il te faut plus de sous pour une ruche."); return; }
      dessinerRuche(ctx, cx, by - 2, cw * 0.95, ch * 0.96, col, this.t + i, { selection: col.id === this.sel, coupelles: col.kitJours > 0, sangle: col.sangle });
      const fresh = col.connu && col.connu.jour >= E.jour - 14;
      let px = z.x + 10; const py = z.y + 8, r = Math.max(8, Math.min(11, cw / 8));
      const chips: string[] = [];
      if (col.etat === "vide") chips.push("🕳️");
      else {
        if (col.hausses.some(pretHausse) && (fresh || E.equip.balance)) chips.push("🍯");
        if (col.fourmis > 0.6) chips.push("🐜");
        if (!col.reine && fresh) chips.push("❗");
        if (col.cagette) chips.push("👑");
        if (col.faimJours > 0 && fresh) chips.push("🥣");
        if (fresh && col.connu!.loque) chips.push("⚠️");
      }
      for (const e of chips.slice(0, 3)) { pastille(ctx, e, px, py, r); px += r * 2 + 3; }
      this.zn(z, "col:" + col.id);
    });
    // la miellée du moment, en haut du rucher
    const t = f.fleur ? `${LIEUX[this.lieu].emoji} ${f.fleur} : ${f.flux >= 0.9 ? "grosse miellée" : f.flux >= 0.5 ? "miellée correcte" : "peu de nectar"}` : `${LIEUX[this.lieu].emoji} Peu de fleurs en ce moment : surveille les réserves.`;
    ctx.font = `800 ${this.H < 520 ? 12 : 13}px Nunito, system-ui, sans-serif`; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "rgba(0,0,0,0.4)"; ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.strokeText(t, F.x + 10, F.y + 14, F.w - 20); ctx.fillText(t, F.x + 10, F.y + 14, F.w - 20);
  }
  dessinerRuche(ctx: CanvasRenderingContext2D, B: Zone) {
    const c = this.colSel(), E = this.E; if (!c) { this.ecran = "rucher"; return; }
    const port = this.L <= this.H * 1.25;
    panneau(ctx, B.x, B.y, B.w, B.h, "rgba(255,248,230,0.82)");
    const acts = this.actionsRuche(c), info = this.infosRuche(c);
    // zones : en portrait, dessin et infos en haut, actions dessous ; en paysage, colonne gauche et actions à droite
    const nc = acts.length <= 3 ? 1 : 2, rows = Math.ceil(acts.length / nc);
    let zIn: Zone, zAct: Zone;
    if (port) { const ha = Math.min(rows * 46 + 6, B.h * 0.5); zAct = { x: B.x + 8, y: B.y + B.h - ha - 4, w: B.w - 16, h: ha }; zIn = { x: B.x + 8, y: B.y + 6, w: B.w - 16, h: B.h - ha - 14 }; }
    else { const wl = Math.round(B.w * (nc === 1 ? 0.4 : 0.46)); zIn = { x: B.x + 8, y: B.y + 6, w: wl - 12, h: B.h - 12 }; zAct = { x: B.x + wl, y: B.y + 6, w: B.w - wl - 8, h: B.h - 12 }; }
    // dessin
    const vide = c.etat === "vide", dw = port ? Math.min(zIn.w * (vide ? 0.5 : 0.34), vide ? 170 : 120) : Math.min(zIn.w * 0.4, 90), dh = port ? Math.min(zIn.h * (vide ? 0.75 : 1), vide ? 250 : 170) : Math.min(zIn.h, 120);
    dessinerRuche(ctx, zIn.x + dw / 2, zIn.y + dh, dw, dh, c, this.t, { coupelles: c.kitJours > 0, sangle: c.sangle });
    const tx = zIn.x + dw + 8, tw = zIn.x + zIn.w - tx;
    let y = zIn.y; const tl = port ? 14 : 12;
    ctx.fillStyle = ENCRE; ctx.font = `900 ${tl + 2}px Nunito, system-ui, sans-serif`; ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText(`${LIEUX[c.lieu].emoji} Ruche ${c.case_ + 1} · ${LIEUX[c.lieu].court}`, tx, y, tw); y += (tl + 2) * 1.5;
    for (const l of info) {
      ctx.font = `800 ${tl}px Nunito, system-ui, sans-serif`; ctx.fillStyle = ENCRE; ctx.fillText(l.k, tx, y, tw * 0.42);
      if (l.v !== undefined) barre(ctx, tx + tw * 0.42, y + 2, tw * 0.58, tl * 0.75, l.v, l.col ?? "#e3a13a");
      else { ctx.font = `700 ${tl}px Nunito, system-ui, sans-serif`; ctx.fillStyle = l.alerte ? "#b4301c" : "#2f6a3a"; ctx.textAlign = "left"; ctx.fillText(l.txt ?? "", tx + tw * 0.42, y, tw * 0.58); ctx.fillStyle = ENCRE; }
      y += tl * 1.55;
    }
    if (!port && y < zIn.y + zIn.h - tl) { const ptxt = c.etat === "vide" ? "Pose la reine avec ses abeilles pour commencer." : ""; if (ptxt) bloc(ctx, ptxt, zIn.x, Math.max(y, zIn.y + dh + 4), zIn.w, tl, ENCRE, 1.2, 700); }
    if (port && c.etat === "vide") bloc(ctx, "Pose la reine dans la ruche avec ses abeilles : c'est le début de tout !", zIn.x, zIn.y + dh + 8, zIn.w, 14, ENCRE, 1.25, 700);
    // actions en grille de deux colonnes
    const gw = (zAct.w - 6 * (nc - 1)) / nc, gh = Math.min(nc === 1 ? 46 : 40, (zAct.h - (rows - 1) * 6) / rows);
    acts.forEach((a, i) => { const z = { x: zAct.x + (i % nc) * (gw + 6), y: zAct.y + Math.floor(i / nc) * (gh + 6), w: gw, h: gh }; bouton(ctx, z, a.label, { fond: !a.ok ? "#fff1c9" : a.vert ? "#9fd27a" : "#ffe08a", taille: nc === 1 ? 15 : port ? 13 : 12, actif: a.ok, appui: this.appui?.id === "act:" + a.id ? 1 : 0 }); this.zn(z, "act:" + a.id, a.ok, a.raison); });
    void E;
  }
  infosRuche(c: Colonie): { k: string; v?: number; txt?: string; col?: string; alerte?: boolean }[] {
    const E = this.E, kn = c.connu, a: { k: string; v?: number; txt?: string; col?: string; alerte?: boolean }[] = [];
    if (c.etat === "vide") return [{ k: "État", txt: "ruche vide" }];
    const vu = kn ? E.jour - kn.jour : 99, frais = vu <= 14;
    a.push({ k: "Abeilles", v: c.pop / 45, col: "#f2b705" });
    a.push(frais && kn ? { k: "Couvain", v: kn.couv / 30, col: "#c98a4a" } : { k: "Couvain", txt: "à visiter" });
    a.push(frais && kn || E.equip.balance ? { k: "Réserves", v: (E.equip.balance ? c.corps : kn!.corps) / 9, col: "#e3a13a" } : { k: "Réserves", txt: "à visiter" });
    const rt = c.cagette ? `en cagette (${c.cagette.jours} j)` : !c.reine ? (frais ? "absente !" : "à visiter") : frais && kn ? (kn.reine === "vieille" ? "âgée" : "présente") : "à visiter";
    a.push({ k: "Reine", txt: rt, alerte: !c.reine && frais });
    if (c.traite > 0) a.push({ k: "Varroa", txt: `traité (${c.traite} j)` });
    else if (c.compte && E.jour - c.compte.jour <= 30) a.push({ k: "Varroa", txt: `${c.compte.v.toFixed(1)} /100`, alerte: c.compte.v >= SEUIL_VARROA });
    else a.push({ k: "Varroa", txt: "à compter" });
    c.hausses.forEach((h, i) => {
      const op = frais || E.equip.balance ? operculation(h) : -1;
      a.push({ k: `Hausse ${i + 1}`, txt: `${(E.equip.balance ? h.kg : frais && kn ? kn.hausses[i]?.kg ?? h.kg : h.kg).toFixed(1)} kg${op >= 0 ? ` · ${Math.round(op * 100)} % fermé` : ""}${E.equip.refracto && frais ? ` · ${humHausse(h, E, -1).toFixed(1)} % eau` : ""}`, alerte: false });
    });
    if (c.fourmis > 0.6) a.push({ k: "Fourmis", txt: "elles rôdent", alerte: true });
    if (c.faimJours > 0) a.push({ k: "Faim", txt: "peu de réserves", alerte: true });
    if (kn && frais && kn.royales > 0) a.push({ k: "Essaim", txt: "cellules royales", alerte: true });
    if (kn && frais && kn.loque) a.push({ k: "Santé", txt: "loque américaine !", alerte: true });
    return a;
  }
  dessinerMiellerie(ctx: CanvasRenderingContext2D, B: Zone) {
    const E = this.E, port = this.L <= this.H * 1.25;
    panneau(ctx, B.x, B.y, B.w, B.h, "rgba(255,248,230,0.86)");
    const acts = this.actionsMiellerie(), rows = Math.ceil(acts.length / 2);
    let zIn: Zone, zAct: Zone;
    if (port) { const ha = Math.min(rows * 38 + 6, B.h * 0.5); zAct = { x: B.x + 8, y: B.y + B.h - ha - 4, w: B.w - 16, h: ha }; zIn = { x: B.x + 8, y: B.y + 6, w: B.w - 16, h: B.h - ha - 14 }; }
    else { const wl = Math.round(B.w * 0.44); zIn = { x: B.x + 8, y: B.y + 6, w: wl - 12, h: B.h - 12 }; zAct = { x: B.x + wl, y: B.y + 6, w: B.w - wl - 8, h: B.h - 12 }; }
    const tl = port ? 13 : 11.5; let y = zIn.y;
    ctx.fillStyle = ENCRE; ctx.font = `900 ${tl + 2}px Nunito, system-ui, sans-serif`; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText("🏭 Miellerie", zIn.x, y); y += (tl + 2) * 1.5;
    const ligne = (t: string, col = ENCRE) => { y = bloc(ctx, t, zIn.x, y, zIn.w, tl, col, 1.22, 700, 2) + 2; };
    ligne(E.recolte.length ? `À extraire : ${E.recolte.map((r) => `${r.kg.toFixed(1)} kg ${NOM_MIEL[r.type]}`).join(", ")}` : "Rien à extraire.");
    const place = capMaturateur(E);
    ligne(`Maturateur : ${E.lots.reduce((s, l) => s + l.kg, 0).toFixed(1)} / ${place} kg`);
    for (const l of E.lots.slice(0, port ? 4 : 2)) ligne(`• ${l.kg.toFixed(1)} kg ${NOM_MIEL[l.type]}${l.ecume ? "" : " (à écumer)"} · repos ${l.jours} j${E.equip.refracto ? ` · eau ${l.hum.toFixed(1)} %` : l.hum > 18.5 ? " · humide ?" : ""}${l.fermente ? " · FERMENTÉ" : ""}`, l.fermente ? "#b4301c" : ENCRE);
    ligne(`Pots : ${potsNus(E)} à étiqueter, ${potsVendables(E)} prêts à vendre.`, "#2f6a3a");
    const gw = (zAct.w - 6) / 2, gh = Math.min(40, (zAct.h - (rows - 1) * 6) / rows);
    acts.forEach((a, i) => { const z = { x: zAct.x + (i % 2) * (gw + 6), y: zAct.y + Math.floor(i / 2) * (gh + 6), w: gw, h: gh }; bouton(ctx, z, a.label, { fond: !a.ok ? "#fff1c9" : "#ffe08a", taille: port ? 13 : 12, actif: a.ok, appui: this.appui?.id === "mie:" + a.id ? 1 : 0 }); this.zn(z, "mie:" + a.id, a.ok, a.raison); });
  }
  /** Liste défilante (on la fait glisser du doigt) : une rangée = un texte à gauche et, si besoin, un bouton à droite. */
  liste(ctx: CanvasRenderingContext2D, B: Zone, rows: Rang[]) {
    panneau(ctx, B.x, B.y, B.w, B.h, "rgba(255,248,230,0.9)");
    const V = { x: B.x + 8, y: B.y + 8, w: B.w - 16, h: B.h - 16 }, port = this.L <= this.H * 1.25, tl = port ? 13 : 12, g = 6, rh = port ? 52 : 46, eh = 24;
    const hs = rows.map((r) => (r.entete ? eh : rh)), total = hs.reduce((a, h) => a + h + g, 0) - g, maxS = Math.max(0, total - V.h);
    this.scroll = Math.max(0, Math.min(maxS, this.scroll)); this.maxScroll = maxS;
    ctx.save(); ctx.beginPath(); ctx.rect(V.x, V.y, V.w, V.h); ctx.clip();
    let y = V.y - this.scroll;
    rows.forEach((r, i) => {
      const h = hs[i];
      if (y + h >= V.y && y <= V.y + V.h) {
        if (r.entete) { ctx.fillStyle = ENCRE; ctx.font = `900 ${tl + 1}px Nunito, system-ui, sans-serif`; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(r.entete, V.x + 2, y + h / 2, V.w - 4); }
        else {
          const wb = r.btn ? Math.min(118, V.w * 0.34) : 0;
          ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.roundRect(V.x, y, V.w - wb - (wb ? 6 : 0), h, 10); ctx.fill();
          let ty = y + 5; if (r.titre) { ctx.fillStyle = ENCRE; ctx.font = `900 ${tl}px Nunito, system-ui, sans-serif`; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText(r.titre, V.x + 8, ty, V.w - wb - 24); ty += tl * 1.25; }
          if (r.texte) bloc(ctx, r.texte, V.x + 8, ty, V.w - wb - 24, tl - 1, "#5a3a14", 1.15, 700, Math.max(1, Math.floor((y + h - ty - 3) / ((tl - 1) * 1.15))));
          if (r.btn) {
            const z = { x: V.x + V.w - wb, y, w: wb, h };
            bouton(ctx, z, r.btn.label, { fond: r.btn.ok ? r.btn.fond ?? "#9fd27a" : "#fff1c9", taille: 12.5, actif: r.btn.ok, appui: this.appui?.id === r.btn.id ? 1 : 0 });
            const zi = { x: z.x, y: Math.max(z.y, V.y), w: z.w, h: Math.min(z.y + z.h, V.y + V.h) - Math.max(z.y, V.y) };
            if (zi.h > 18) this.zn(zi, r.btn.id, r.btn.ok, r.btn.raison);
          }
        }
      }
      y += h + g;
    });
    ctx.restore();
    if (maxS > 0) { const bh = Math.max(24, V.h * V.h / total), by = V.y + (V.h - bh) * (this.scroll / maxS); ctx.fillStyle = "rgba(90,60,20,0.35)"; ctx.beginPath(); ctx.roundRect(B.x + B.w - 7, by, 4, bh, 2); ctx.fill(); }
  }
  dessinerMarche(ctx: CanvasRenderingContext2D, B: Zone) {
    const E = this.E, rows: Rang[] = [{ entete: `🛒 À l'étal · ${potsVendables(E)} pots prêts · ${E.etalSemaine}/14 cette semaine` }];
    const stock = E.pots.filter((p) => p.etiq > 0);
    if (!stock.length) rows.push({ texte: "Aucun pot étiqueté à vendre. Passe par la miellerie : récolte, extraction, mise en pot, étiquette." });
    for (const s of stock) {
      const prix = Math.round(PRIX_REVENTE[s.type] * 0.92 * multRep(E) * Math.min(1.05, s.qual + 0.1) * 10) / 10;
      rows.push({ titre: `🍯 ${s.etiq} pots de ${NOM_MIEL[s.type]}`, texte: `Soin ${Math.round(s.qual * 100)} sur 100`, btn: { label: `Étal ×4 ≈ ${(prix * 4).toFixed(0)} €`, id: "etal:" + s.type, ok: E.etalSemaine < 14, fond: "#ffe08a", raison: "L'étal est plein cette semaine : reviens plus tard ou livre des commandes." } });
    }
    rows.push({ entete: E.commandes.length ? "📦 Commandes des clients (touche et fais glisser)" : "📦 Aucune commande pour l'instant : fais passer les jours." });
    for (const o of E.commandes) {
      const s = E.pots.find((p) => p.type === o.type), ok = !!s && s.etiq >= o.pots && s.qual >= o.qualMin;
      rows.push({ titre: o.client, texte: `${o.pots} pots de ${NOM_MIEL[o.type]} à ${o.prix.toFixed(1)} € · soin ${Math.round(o.qualMin * 100)}+ · ${Math.max(0, o.limite - E.jour)} j`, btn: { label: `Livrer +${(o.pots * o.prix).toFixed(0)} €`, id: "cmd:" + o.id, ok, raison: !s || s.etiq < o.pots ? `Il te faut ${o.pots} pots étiquetés de miel de ${NOM_MIEL[o.type]}.` : "Ton miel n'est pas assez soigné pour ce client (bien écumé, bien étiqueté)." } });
    }
    this.liste(ctx, B, rows);
  }
  dessinerBoutique(ctx: CanvasRenderingContext2D, B: Zone) {
    const E = this.E, rows: Rang[] = [];
    for (const id of Object.keys(ARTICLES)) { const a = ARTICLES[id], nv = E.equip[id] || 0, p = nv + 1 < a.prix.length ? a.prix[nv + 1] : null; rows.push({ titre: `${a.ic} ${a.nom}`, texte: `${a.effet[nv]}${p !== null ? ` → ${a.effet[nv + 1]}` : ""}`, btn: { label: p === null ? "Au maximum" : `${p} €`, id: "achat:" + id, ok: p !== null && E.argent >= p, raison: "Il te faut plus de sous." } }); }
    for (const l of IDS_LIEUX.filter((x) => !E.lieux.includes(x))) rows.push({ titre: `${LIEUX[l].emoji} ${LIEUX[l].nom}`, texte: LIEUX[l].desc, btn: { label: `${LIEUX[l].prix} €`, id: "lieu+" + l, ok: E.argent >= LIEUX[l].prix, raison: "Il te faut plus de sous." } });
    this.liste(ctx, B, rows);
  }
  // ----------------------------------------------------------------------------------------------------------------
  // L'Atlas : des planches annotées, et le quiz doux qui va avec (sans minuteur, sans punition)
  vus(): number[] { const E = this.E; return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => E.stats["qv" + i] || 0); }
  questionSuivante() {
    const E = this.E, q = tirerQuestion(this.vus(), this.c.rnd, this.qz?.q.id ?? -1), opts = melanger([q.bonne, ...q.fausses], this.c.rnd);
    this.qz = { q, opts, choix: -1 }; E.stats.quizPose = (E.stats.quizPose || 0) + 1;
  }
  repondre(i: number) {
    const E = this.E, z = this.qz; if (!z || z.choix >= 0) return;
    z.choix = i; const ok = z.opts[i] === z.q.bonne, snd = this.c.sons;
    if (ok) {
      E.stats.quizOk = (E.stats.quizOk || 0) + 1; this.fait("quiz");
      const deja = nbVues(this.vus()); const vu = marquerVue(this.vus(), z.q.id); vu.forEach((v, k) => { E.stats["qv" + k] = v; });
      if (nbVues(vu) > deja) { E.argent += 2; this.c.fx.etoiles(this.L / 2, this.H * 0.4); snd.cling(2); this.dire("Bravo ! +2 €", z.q.expl, "bon"); } else { snd.doux(3); this.dire("Bonne réponse", z.q.expl, "bon"); }
    } else { snd.tic(); this.dire("Pas tout à fait", "Voici la bonne réponse : " + z.q.bonne + ". " + z.q.expl, "info"); }
    this.hud(); this.sauver();
  }
  dessinerAtlas(ctx: CanvasRenderingContext2D, B: Zone) {
    const E = this.E, n = PLANCHES.length, p = PLANCHES[this.page % n], bh = 40, zb = B.y + B.h - bh - 2;
    // la colonie qui sert de modèle au cadre en coupe : celle qu'on a sélectionnée, sinon la plus récemment visitée
    const col = this.colSel() ?? [...E.colonies].filter((k) => k.etat === "vive" && k.connu).sort((a, b) => (b.connu!.jour - a.connu!.jour))[0] ?? null;
    p.dessiner(ctx, { x: B.x, y: B.y, w: B.w, h: B.h - bh - 8 }, this.t, { colonie: col, etat: E });
    const wb = Math.min(110, B.w * 0.26), zp = { x: B.x, y: zb, w: wb, h: bh }, zs = { x: B.x + B.w - wb, y: zb, w: wb, h: bh };
    bouton(ctx, zp, "◀ Avant", { taille: 14 }); this.zn(zp, "pl:-1", true); bouton(ctx, zs, "Après ▶", { taille: 14 }); this.zn(zs, "pl:1", true);
    ctx.fillStyle = "#fff"; ctx.font = "900 13px Nunito, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.shadowColor = "rgba(0,0,0,0.6)"; ctx.shadowBlur = 4;
    ctx.fillText(`${p.emoji} ${p.court} · ${this.page % n + 1} / ${n}`, B.x + B.w / 2, zb + bh / 2, B.w - 2 * wb - 16); ctx.shadowBlur = 0;
  }
  dessinerQuiz(ctx: CanvasRenderingContext2D, B: Zone) {
    const E = this.E; panneau(ctx, B.x, B.y, B.w, B.h, "rgba(255,248,230,0.94)");
    const z = this.qz; if (!z) { this.questionSuivante(); return; }
    const port = this.L <= this.H * 1.25, tl = port ? 15 : 13.5, vu = nbVues(this.vus());
    ctx.fillStyle = "#2f6a3a"; ctx.font = `900 ${tl - 1}px Nunito, system-ui, sans-serif`; ctx.textAlign = "left"; ctx.textBaseline = "top";
    ctx.fillText(`❓ ${z.q.theme} · ${vu}/${QUESTIONS.length} réussies`, B.x + 12, B.y + 8, B.w - 24);
    let y = B.y + 8 + tl * 1.7; y = bloc(ctx, z.q.q, B.x + 12, y, B.w - 24, tl + 1, ENCRE, 1.28, 900) + 8;
    const rest = B.y + B.h - y - 10, aff = z.choix >= 0, nb = z.opts.length, reserve = aff ? Math.min(rest * 0.42, 104) : 0, bh = Math.max(34, Math.min(54, (rest - reserve - (nb - 1) * 8) / nb));
    z.opts.forEach((o, i) => {
      const zo = { x: B.x + 12, y: y + i * (bh + 8), w: B.w - 24, h: bh }, bonne = o === z.q.bonne, choisi = z.choix === i;
      bouton(ctx, zo, o, { fond: !aff ? "#fff1c9" : bonne ? "#aee6a0" : choisi ? "#f4b4a8" : "#f3ead2", taille: port ? 14 : 13, actif: true, appui: this.appui?.id === "qz:" + i ? 1 : 0 });
      this.zn(zo, "qz:" + i, !aff);
    });
    if (aff) {
      const ye = y + nb * (bh + 8), zs = { x: B.x + B.w - 130, y: B.y + B.h - 44, w: 118, h: 36 };
      bloc(ctx, z.q.expl, B.x + 12, ye, B.w - 24 - 0, tl - 1.5, "#2f6a3a", 1.25, 800, Math.max(1, Math.floor((zs.y - ye - 4) / ((tl - 1.5) * 1.25))));
      bouton(ctx, zs, "Suivante ▶", { fond: "#bfe6a0", taille: 14 }); this.zn(zs, "qz:suite", true);
    }
    void E;
  }
  dessinerCarnet(ctx: CanvasRenderingContext2D, B: Zone) {
    const E = this.E; panneau(ctx, B.x, B.y, B.w, B.h, "rgba(255,248,230,0.92)");
    const ouverts = faitsListe.filter((f) => E.faits.includes(f.id)), n = ouverts.length; this.page = Math.max(0, Math.min(this.page, Math.max(0, n - 1)));
    const port = this.L <= this.H * 1.25, tl = port ? 15 : 13, f = ouverts[this.page];
    ctx.fillStyle = ENCRE; ctx.font = `900 ${tl}px Nunito, system-ui, sans-serif`; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText(`📖 Carnet de l'apiculteur · ${n}/${faitsListe.length} pages`, B.x + 12, B.y + 8, B.w - 24);
    const bh = 36, zb = B.y + B.h - bh - 8;
    if (!f) bloc(ctx, "Ton carnet est vide. Chaque geste, chaque saison, chaque problème t'apprend quelque chose et ouvre une nouvelle page.", B.x + 12, B.y + 8 + tl * 1.8, B.w - 24, tl);
    else {
      let y = B.y + 8 + tl * 1.8; ctx.font = `900 ${tl + 1}px Nunito, system-ui, sans-serif`; ctx.fillStyle = "#2f6a3a"; ctx.fillText(f.titre, B.x + 12, y, B.w - 24); y += (tl + 1) * 1.5;
      const sz = tl - 1; bloc(ctx, f.texte, B.x + 12, y, B.w - 24, sz, ENCRE, 1.3, 700, Math.max(3, Math.floor((zb - y - 6) / (sz * 1.3))));
    }
    const wb = Math.min(110, B.w * 0.3), zp = { x: B.x + 12, y: zb, w: wb, h: bh }, zs = { x: B.x + B.w - wb - 12, y: zb, w: wb, h: bh };
    bouton(ctx, zp, "◀ Avant", { taille: 14, actif: this.page > 0 }); this.zn(zp, "page:-1", this.page > 0); bouton(ctx, zs, "Après ▶", { taille: 14, actif: this.page < n - 1 }); this.zn(zs, "page:1", this.page < n - 1);
    ctx.fillStyle = ENCRE; ctx.font = `800 13px Nunito, system-ui, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(n ? `${this.page + 1} / ${n}` : "", B.x + B.w / 2, zb + bh / 2);
  }
  dessinerBilan(ctx: CanvasRenderingContext2D, B: Zone) {
    const E = this.E; panneau(ctx, B.x, B.y, B.w, B.h, "rgba(255,248,230,0.92)");
    const port = this.L <= this.H * 1.25, tl = port ? 14 : 12.5;
    const lignes = [
      `🏅 ${titreDe(E.vendu)}`, `💰 ${Math.round(E.argent)} € en caisse · ${Math.round(E.gagne)} € gagnés en tout`, `🍯 ${E.vendu.toFixed(1)} kg de miel vendus · ${E.stats.pots} pots remplis`,
      `📦 ${E.stats.commandes} commandes livrées · ${E.stats.ventes} pots vendus à l'étal`, `🐝 ${E.colonies.filter((k) => k.etat === "vive").length} colonies · ${E.stats.essaims} essaims perdus · ${E.stats.divisions} divisions`, `⭐ Confiance des clients : ${Math.round(E.reputation)} / 100`,
      `📅 ${libelleDate(E.jour)} · ${E.jour} jours depuis le début`,
    ];
    const hb = Math.min(38, B.h * 0.2), wb = (B.w - 36) / 2, zy = B.y + B.h - hb - 8;
    const nc = port ? 1 : 2, cwid = (B.w - 24 - (nc - 1) * 12) / nc, par = Math.ceil(lignes.length / nc);
    let tf = tl; const dispo = zy - B.y - 16, hl = (t: number, ls: string[]) => ls.reduce((a, l) => a + hauteurBloc(ctx, l, cwid, t, 1.25, 800) + 3, 0);
    while (Math.max(hl(tf, lignes.slice(0, par)), hl(tf, lignes.slice(par))) > dispo && tf > 9) tf -= 0.5;
    for (let k = 0; k < nc; k++) { let y = B.y + 10; for (const l of lignes.slice(k * par, (k + 1) * par)) y = bloc(ctx, l, B.x + 12 + k * (cwid + 12), y, cwid, tf, ENCRE, 1.25, 800, 3) + 3; }
    const z1 = { x: B.x + 12, y: zy, w: wb, h: hb }, z2 = { x: B.x + 24 + wb, y: zy, w: wb, h: hb };
    bouton(ctx, z1, "🏁 Terminer la partie", { fond: "#9fd27a", taille: 13 }); this.zn(z1, "bilan:fin");
    bouton(ctx, z2, this.confirm === "reset" ? "Sûr ? Retouche" : "🔄 Tout recommencer", { fond: this.confirm === "reset" ? "#f08a72" : "#fff1c9", taille: 13 }); this.zn(z2, "bilan:reset");
  }
  dessinerGeste(ctx: CanvasRenderingContext2D) {
    const k = this.course!, S = this.lay.scene, e = k.etapes[k.i], zg = this.zoneGeste(), h = zg.y - S.y - 4;
    panneau(ctx, S.x, S.y, S.w, h);
    ctx.fillStyle = ENCRE; ctx.font = `900 14px Nunito, system-ui, sans-serif`; ctx.textAlign = "left"; ctx.textBaseline = "top";
    const wa = 86; ctx.fillText(`${e.icone} ${k.titre} · étape ${k.i + 1}/${k.etapes.length} : ${e.nom}`, S.x + 10, S.y + 6, S.w - wa - 24);
    bloc(ctx, e.consigne, S.x + 10, S.y + 6 + 14 * 1.4, S.w - wa - 24, 13, "#2f6a3a", 1.2, 800, Math.max(1, Math.floor((h - 6 - 14 * 1.4) / 15.6)));
    const za = { x: S.x + S.w - wa - 8, y: S.y + 8, w: wa, h: Math.min(34, h - 14) }; bouton(ctx, za, "✖ Annuler", { fond: "#fff1c9", taille: 12 }); this.zn(za, "geste:annuler");
    ctx.save(); ctx.fillStyle = "rgba(255,255,255,0.28)"; ctx.beginPath(); ctx.roundRect(zg.x, zg.y, zg.w, zg.h, 14); ctx.fill(); ctx.beginPath(); ctx.roundRect(zg.x, zg.y, zg.w, zg.h, 14); ctx.clip();
    k.g.dessiner(ctx);
    if (k.inactif > 5 && k.trans <= 0) { const p = k.g.aide(); if (p) { ctx.globalAlpha = 0.9; emoji(ctx, "👆", p.x + 8, p.y + 18 + Math.sin(this.t * 6) * 4, 34); ctx.globalAlpha = 1; } }
    ctx.restore();
    // la barre de progression de l'étape
    barre(ctx, zg.x + 6, zg.y - 3, zg.w - 12, 5, k.g.prog, "#7ac143");
  }
  dessinerToast(ctx: CanvasRenderingContext2D, S: Zone) {
    const k = this.toasts[0]; if (!k) return;
    const w = Math.min(S.w - 12, 460), tl = 13; ctx.font = `700 ${tl}px Nunito, system-ui, sans-serif`;
    const h = Math.min(this.H * 0.34, 26 + hauteurBloc(ctx, k.texte, w - 24, tl, 1.25) + 12), x = S.x + (S.w - w) / 2, y = S.y + (this.H < 520 ? 58 : 68) - Math.max(0, 1 - Math.min(1, k.t * 5)) * 20;
    const col = k.gravite === "alerte" ? "rgba(255,226,214,0.97)" : k.gravite === "bon" ? "rgba(226,250,214,0.97)" : "rgba(255,248,230,0.97)";
    panneau(ctx, x, y, w, h, col, k.gravite === "alerte" ? "#c8402b" : k.gravite === "bon" ? "#5aa83a" : "rgba(120,80,30,0.45)");
    ctx.fillStyle = ENCRE; ctx.font = `900 ${tl + 1}px Nunito, system-ui, sans-serif`; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.fillText(k.titre, x + 12, y + 8, w - 24);
    bloc(ctx, k.texte, x + 12, y + 8 + (tl + 1) * 1.4, w - 24, tl, ENCRE, 1.25, 700);
    this.zones.push({ z: { x, y, w, h }, id: "toast", ok: true });
  }

  // ----------------------------------------------------------------------------------------------------------------
  // Toucher
  // ----------------------------------------------------------------------------------------------------------------
  trouve(x: number, y: number): Zn | null { for (let i = this.zones.length - 1; i >= 0; i--) { const z = this.zones[i]; if (x >= z.z.x && x <= z.z.x + z.z.w && y >= z.z.y && y <= z.z.y + z.z.h) return z; } return null; }
  down(x: number, y: number) {
    this.c.sons.reveiller();
    const z = this.trouve(x, y);
    if (this.ecran === "geste" && this.course) {
      if (z && (z.id === "geste:annuler" || z.id === "toast")) { this.appui = z; return; }
      if (this.course.trans > 0) return; this.course.inactif = 0; this.course.g.down(x, y); this.appui = null; return;
    }
    this.appui = z; this.appuiT = this.t; this.dragY = y; this.dragS = this.scroll; this.bouge = false;
  }
  move(x: number, y: number) {
    if (this.ecran === "geste") { if (this.course && this.course.trans <= 0 && !this.appui) this.course.g.move(x, y); return; }
    if (this.maxScroll > 0 && (this.ecran === "marche" || this.ecran === "boutique") && (this.bouge || Math.abs(y - this.dragY) > 8)) { this.bouge = true; this.appui = null; this.scroll = this.dragS - (y - this.dragY); }
  }
  up(x: number, y: number) {
    if (this.ecran === "geste" && this.course && !this.appui) { this.course.g.up(); return; }
    if (this.bouge) { this.bouge = false; this.appui = null; return; }
    const a = this.appui; this.appui = null; if (!a) return;
    const z = this.trouve(x, y); if (!z || z.id !== a.id) return;
    this.toucher(z);
  }
  toucher(z: Zn) {
    const E = this.E, id = z.id, snd = this.c.sons;
    if (id === "toast") { this.toasts.shift(); return; }
    if (id === "geste:annuler") { const retour = this.retourEcran; this.finGeste(true); if (this.ecran !== "ruche") this.ecran = retour; this.retourEcran = "rucher"; this.toasts = []; return; }
    if (!z.ok) { if (z.raison) this.dire("Pas possible", z.raison, "info"); snd.tic(); return; }
    snd.clic();
    if (id.startsWith("nav:")) {
      const n = id.slice(4); this.confirm = "";
      if (n === "j1") { this.avancer(1); return; } if (n === "j7") { this.avancer(7); return; }
      this.ecran = n as Ecran; if (n === "rucher") this.sel = -1; this.page = 0; if (n === "quiz" && !this.qz) this.questionSuivante(); if (n === "atlas") { const p = PLANCHES[0]; this.fait(p.faits[0]); } this.scroll = 0; this.maxScroll = 0; return;
    }
    if (id.startsWith("lieu:")) { this.lieu = id.slice(5) as IdLieu; return; }
    if (id.startsWith("case:")) { const k = ajouterRuche(E, this.lieu, +id.slice(5)); E.argent -= PRIX.ruche; this.sel = k.id; this.ecran = "ruche"; this.dire("Nouvelle ruche", "Elle est vide : installe un essaim (reine et abeilles) pour la peupler.", "info"); this.hud(); this.sauver(); return; }
    if (id.startsWith("col:")) { this.sel = +id.slice(4); this.ecran = "ruche"; this.confirm = ""; return; }
    if (id.startsWith("act:")) { const c = this.colSel(); if (c) this.agir(c, id.slice(4)); return; }
    if (id.startsWith("mie:")) { this.agirMiellerie(id.slice(4)); return; }
    if (id.startsWith("etal:")) { const t = id.slice(5) as TypeMiel, r = vendreEtal(E, t, 4); this.fait("filiere"); if (r.n) { snd.piece(); this.dire("Vendu à l'étal", `${r.n} pots : +${r.gain.toFixed(1)} €.`, "bon"); } this.hud(); this.sauver(); return; }
    if (id.startsWith("cmd:")) { const o = E.commandes.find((c) => c.id === +id.slice(4)); if (o) { const r = livrerCommande(E, o); if (r.ok) { snd.victoire(); this.c.fx.etoiles(this.L / 2, this.H / 2); this.fait("reputation"); this.dire("Commande livrée !", `${o.client} te paie ${r.gain.toFixed(1)} €. Tes clients te font confiance.`, "bon"); } else this.dire("Pas possible", r.raison ?? "", "info"); } this.hud(); this.sauver(); return; }
    if (id.startsWith("achat:")) { const k = id.slice(6), a = ARTICLES[k], nv = (E.equip[k] || 0) + 1; E.argent -= a.prix[nv]; E.equip[k] = nv; snd.cling(2); this.fait(k === "refracto" ? "refracto" : k === "extracteur" ? "extracteur" : "decanter"); this.dire(`${a.ic} ${a.nom}`, a.effet[nv], "bon"); this.hud(); this.sauver(); return; }
    if (id.startsWith("lieu+")) { const l = id.slice(5) as IdLieu; E.argent -= LIEUX[l].prix; E.lieux.push(l); this.lieu = l; this.fait("transhumance"); snd.cling(3); this.dire(LIEUX[l].nom, LIEUX[l].desc, "bon"); this.hud(); this.sauver(); return; }
    if (id.startsWith("pl:")) { const n = PLANCHES.length; this.page = (this.page + +id.slice(3) + n * 4) % n; const p = PLANCHES[this.page]; this.fait(p.faits[0]); this.fait(p.faits[1]); return; }
    if (id.startsWith("qz:")) { this.repondre(+id.slice(3)); return; }
    if (id === "qz:suite") { this.questionSuivante(); return; }
    if (id.startsWith("page:")) { this.page += +id.slice(5); return; }
    if (id === "bilan:fin") { this.terminer(); return; }
    if (id === "bilan:reset") { if (this.confirm !== "reset") { this.confirm = "reset"; return; } this.E = nouvelEtat(); this.E.stats.gratuit = 1; this.confirm = ""; this.sel = this.E.colonies[0].id; this.lieu = this.E.lieux[0]; this.ecran = "ruche"; this.toasts = []; this.hud(); this.sauver(); this.dire("Nouvelle saison", "Tu repars de zéro avec une ruche vide : pose la reine !", "info"); }
  }
  terminer() {
    const E = this.E, mes = { vendu: E.vendu - this.sess.vendu, pots: E.stats.pots - this.sess.pots, commandes: E.stats.commandes - this.sess.commandes, visites: E.stats.visites - this.sess.visites };
    const score = Math.round(E.gagne - this.sess.gagne), b = this.P.bilan(Math.round(E.gagne), mes, this.c.rnd); this.sauver();
    this.c.fin({ gagne: true, score, etoiles: Math.max(1, etoiles3(E.vendu - this.sess.vendu, [2, 8, 20])), lignes: [`${titreDe(E.vendu)} · ${E.vendu.toFixed(1)} kg de miel vendus en tout`, `${score} € gagnés cette fois, ${Math.round(E.argent)} € en caisse`, ...b.lignes], savoir: b.savoir });
  }
}

const def: DefJeu = (() => {
  const P = creerProgression("apiculteur-pei", "Carnet de l'apiculteur", [
    { txt: "Vends 2 kg de miel", cle: "vendu", cible: 2 }, { txt: "Remplis 12 pots", cle: "pots", cible: 12 }, { txt: "Livre 2 commandes", cle: "commandes", cible: 2 }, { txt: "Visite 3 fois tes ruches", cle: "visites", cible: 3 },
  ], faitsListe.map(({ titre, texte }) => ({ titre, texte })), "🍯");
  return {
    id: "apiculteur-pei", titre: "Apiculteur péi", accroche: "Pose la reine, suis les fleurs de l'île et vends ton miel : une vraie vie d'apiculteur, sans fin.",
    regles: ["Installe la reine et ses abeilles, visite la ruche, ajoute des hausses.", "Récolte quand le miel est bien fermé, puis extrais, mets en pot et étiquette.", "Vends à l'étal, aux clients ou à la coopérative, et fais grandir ton rucher."],
    modes: {
      trankil: ["Installe la reine, puis fais passer les jours.", "Récolte, mets en pot, étiquette et vends ton miel.", "Aucune fin : joue à ton rythme et apprends en jouant."],
      probleme: ["Suis les floraisons de La Réunion : baies roses, letchi, forêt.", "Protège tes ruches des cyclones, des fourmis et des maladies.", "Vends toujours plus de miel pour devenir maître miellier."],
    },
    niveaux: 0, etoilesFin: true, iakwfx: true, themeFx: "jardin", theme: THEMES.jardin,
    creer: (c) => new Apiculteur(c, P), progression: P.progression,
  };
})();
export default def;
void PRIX_COOP; void kgTotal; void qReine; void ajouterRuche; void CAP_HAUSSE;
