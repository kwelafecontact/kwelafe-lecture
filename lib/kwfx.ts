"use client";
// Pont entre l'app et le moteur d'effets KwFX (public/jeux-3d/commun/kwelafe-fx.js).
// Le jeu dit seulement ce qui se passe ; KwFX choisit les particules, couleurs et bruitages.
import { lireReglages } from "./reglages";

type Directeur = { evenement: (nom: string, d?: Record<string, unknown>) => unknown; regler: (o: Record<string, unknown>) => void };
type Opts = { theme?: string; public?: "enfant" | "ado" | "adulte"; mode?: "trankil" | "probleme"; messages?: boolean; maitre?: boolean; jeu?: string };

let directeur: Directeur | null = null;
let chargement: Promise<void> | null = null;

function charger(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if ((window as any).KwFX) return Promise.resolve();
  if (!chargement) {
    chargement = new Promise((ok) => {
      const s = document.createElement("script");
      s.src = "/jeux-3d/commun/kwelafe-fx.js?v=48";
      s.async = true;
      s.onload = () => ok();
      s.onerror = () => ok();
      document.head.appendChild(s);
    });
  }
  return chargement;
}

const BASE = "/jeux-3d/commun/";
let maitreCharge: Promise<void> | null = null;
let maitreBranche = false;

function chargerScript(nom: string): Promise<void> {
  return new Promise((ok) => {
    const s = document.createElement("script");
    s.src = BASE + nom + "?v=1";
    s.async = false;
    s.onload = () => ok();
    s.onerror = () => ok();
    document.head.appendChild(s);
  });
}

/** iakwfx v2 « Maître de jeu » : mesure le plaisir de jeu et ajoute de petits effets légers et réversibles.
 *  Réglage prudent pour les jeux React (qui ont déjà leur interface) : filtres de sécurité seulement
 *  (plafond de flashs, budget de particules, fin célébrée, soutien doux après les erreurs).
 *  Jamais de voix, d'achat ni de pression. Ne bloque jamais le jeu. */
async function brancherMaitre(d: Directeur, jeu?: string) {
  if (maitreBranche) return;
  maitreBranche = true;
  try {
    if (!maitreCharge) {
      maitreCharge = (async () => {
        await chargerScript("kwelafe-fx-iakwfx-catalogue.js");
        await chargerScript("kwelafe-fx-iakwfx.js");
        await chargerScript("kwelafe-fx-iakwfx-maitre.js");
      })();
    }
    await maitreCharge;
    const f = d as any;
    if (f.iakwfx && (window as any).KwFX?.iakwfx?.maitre) {
      f.iakwfx({ jeu: jeu || "jeu-react" }).maitre({ auto: true, journal: false, sans: ["echoTouche", "relanceCreux", "etincelleSurprise", "barreObjectif"] });
    }
  } catch { maitreBranche = false; }
}

/** À appeler à l'ouverture d'un jeu (theme : reunion, volcan, lagon, fruits, flore, oiseaux, lontan, noel, mystere). */
export async function preparerFx(o: Opts = {}) {
  const r = lireReglages();
  if (!r.animations) return;
  await charger();
  const K = (window as any).KwFX;
  if (!K) return;
  const opts = { theme: o.theme || "reunion", public: o.public || "enfant", mode: o.mode || "trankil", support: "web", sons: r.sons, messages: o.messages !== false };
  if (!directeur) {
    try { directeur = K.init(opts); } catch { directeur = null; }
  } else directeur.regler(opts);
  if (directeur && o.maitre !== false) void brancherMaitre(directeur, o.jeu);
}

/** Le directeur d'effets en cours (null si les animations sont coupées ou si KwFX n'est pas chargé). */
export const directeurFx = () => directeur;

/** bonne, erreur, presque, niveau, record, victoire, defaite, debut, clic */
export function fx(nom: string, cible?: Element | null, extra: Record<string, unknown> = {}) {
  if (!directeur) return;
  if (!lireReglages().animations) return;
  try { directeur.evenement(nom, cible ? { element: cible, ...extra } : extra); } catch {}
}

// Bibliothèque péi (150+ fiches) rangée avec KwFX
export * from "./jeux/commun/bibliotheque-pei";
