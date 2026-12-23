// Parcours V3 (kréol, tour de l'île, Défi du jour) gardés sur le compte.
// L'appareil garde toujours sa copie : sans réseau, on continue, et tout se rejoint à la prochaine connexion.
// Fusion douce : on garde toujours le meilleur des deux (jamais d'étoile perdue).
import { premier, executer } from "@/lib/cf";
import type { Session } from "@/lib/session";
import { jourReunion } from "@/lib/jour";
import { crediterLetchisCreer, letchisActifs, etatLetchis } from "@/lib/letchis";

export type EtatParcours = { kreol: Record<string, number>; ile: number; defiJour: string; defi: string[] };
type Ligne = { kreol: string; ile: number; defi_jour: string | null; defi: string; lecons_jour: string | null; lecons: number };

const MISSIONS = new Set(["lire", "kreol", "ile"]);
const GAIN_MISSION = 5, GAIN_ETAPE = 2, GAIN_LECON = 3, LECONS_PAYEES_PAR_JOUR = 10, ETAPES_ILE = 24, UNITES_MAX = 200;

let pret = false;
async function preparer() {
  if (pret) return;
  await executer(`CREATE TABLE IF NOT EXISTS parcours_v3 (
    client_id TEXT PRIMARY KEY, kreol TEXT NOT NULL DEFAULT '{}', ile INTEGER NOT NULL DEFAULT 0,
    defi_jour TEXT, defi TEXT NOT NULL DEFAULT '[]', lecons_jour TEXT, lecons INTEGER NOT NULL DEFAULT 0, maj TEXT NOT NULL)`);
  pret = true;
}

function lireJson<T>(t: string | null | undefined, defaut: T): T { try { return t ? (JSON.parse(t) as T) : defaut; } catch { return defaut; } }

/** Nettoie ce que l'appareil envoie : rien d'impossible n'entre dans la base. */
function propre(corps: unknown): EtatParcours {
  const c = (corps && typeof corps === "object" ? corps : {}) as Record<string, unknown>;
  const kreol: Record<string, number> = {};
  const k = (c.kreol && typeof c.kreol === "object" ? c.kreol : {}) as Record<string, unknown>;
  for (const [id, v] of Object.entries(k).slice(0, UNITES_MAX)) {
    if (/^\d{1,4}$/.test(id)) kreol[id] = Math.max(0, Math.min(3, Math.round(Number(v) || 0)));
  }
  const ile = Math.max(0, Math.min(ETAPES_ILE, Math.round(Number(c.ile) || 0)));
  const defiJour = typeof c.defiJour === "string" && /^\d{4}-\d{2}-\d{2}$/.test(c.defiJour) ? c.defiJour : "";
  const defi = Array.isArray(c.defi) ? [...new Set(c.defi.filter((x): x is string => typeof x === "string" && MISSIONS.has(x)))] : [];
  return { kreol, ile, defiJour, defi };
}

/**
 * Fusionne l'appareil et le compte, crédite les letchis gagnés depuis la dernière fois (bornés par jour),
 * et renvoie l'état commun + le solde à jour.
 */
export async function synchroniserParcours(session: Session, corps: unknown) {
  if (!letchisActifs(session) || session.visiteur) return { actif: false as const };
  await preparer();
  const app = propre(corps);
  const zordi = jourReunion();
  const l = await premier<Ligne>("SELECT kreol, ile, defi_jour, defi, lecons_jour, lecons FROM parcours_v3 WHERE client_id = ?", session.cid);
  const avant: EtatParcours = { kreol: lireJson(l?.kreol, {}), ile: l?.ile || 0, defiJour: l?.defi_jour || "", defi: lireJson(l?.defi, [] as string[]) };

  // Le meilleur des deux
  const kreol: Record<string, number> = { ...avant.kreol };
  for (const [id, e] of Object.entries(app.kreol)) kreol[id] = Math.max(kreol[id] || 0, e);
  const ile = Math.max(avant.ile, app.ile);
  const defiAvant = avant.defiJour === zordi ? avant.defi : [];
  const defi = [...new Set([...defiAvant, ...(app.defiJour === zordi ? app.defi : [])])];

  // Ce qui est nouveau depuis la dernière fois rapporte des letchis
  const etoilesAvant = Object.values(avant.kreol).reduce((a, b) => a + b, 0);
  const etoilesApres = Object.values(kreol).reduce((a, b) => a + b, 0);
  const leconsDejaPayees = l?.lecons_jour === zordi ? l.lecons : 0;
  const leconsPayees = Math.min(Math.max(0, etoilesApres - etoilesAvant), LECONS_PAYEES_PAR_JOUR - leconsDejaPayees);
  const gain = leconsPayees * GAIN_LECON + Math.max(0, ile - avant.ile) * GAIN_ETAPE + Math.max(0, defi.length - defiAvant.length) * GAIN_MISSION;

  await executer(`INSERT INTO parcours_v3 (client_id, kreol, ile, defi_jour, defi, lecons_jour, lecons, maj) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(client_id) DO UPDATE SET kreol = excluded.kreol, ile = excluded.ile, defi_jour = excluded.defi_jour, defi = excluded.defi,
      lecons_jour = excluded.lecons_jour, lecons = excluded.lecons, maj = excluded.maj`,
    session.cid, JSON.stringify(kreol), ile, zordi, JSON.stringify(defi), zordi, leconsDejaPayees + Math.max(0, leconsPayees), new Date().toISOString());
  if (gain > 0) await crediterLetchisCreer(session.cid, gain);
  const portefeuille = await etatLetchis(session).catch(() => ({ actif: false as const }));
  return {
    actif: true as const,
    etat: { kreol, ile, defiJour: zordi, defi } satisfies EtatParcours,
    gain,
    solde: portefeuille.actif ? portefeuille.solde : null,
  };
}
