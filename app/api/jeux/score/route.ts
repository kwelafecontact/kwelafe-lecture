import { NextRequest, NextResponse } from "next/server";
import { lireSession } from "@/lib/session";
import { noterPartie } from "@/lib/activite";
import { executer, premier } from "@/lib/cf";
import { IDS_JEUX } from "@/lib/jeux/catalogue";
import { JEUX_2D_ETOILES, sommeEtoiles, etoilesTotales, communesDebloquees, tourPour, COMMUNES, GAIN_ETOILE_2D, GAIN_COMMUNE_TOUR, nettoyerAlbum, fusionAlbum, accepterAlbum, gainAlbum, type GainAlbum } from "@/lib/objectifs";
import { letchisActifs, crediterLetchisCreer } from "@/lib/letchis";
import { ajouterPointsSaison } from "@/lib/saisons";

const JEUX = IDS_JEUX;
/** Jeux 2D où l'on attrape de vrais letchis précieux en jouant. */
const JEUX_2D_PRECIEUX = new Set(["bazar-krush", "ramasse-les-letchis", "fusion-pei", "2048-pei", "maido-run", "usine-de-canne", "paille-en-queue-glide", "fournaise-escape", "potager-pei", "atelier-cuisine-pei", "coulee-de-lave", "tap-tap-moustik"]);
const GAIN_PRECIEUX_2D = 3;

/** Renvoie le record, le nombre de parties et les données (fruits découverts…) du joueur. */
export async function GET(req: NextRequest) {
  const session = await lireSession();
  if (!session) return NextResponse.json({}, { status: 401 });
  const jeu = req.nextUrl.searchParams.get("jeu") || "";
  if (!JEUX.has(jeu)) return NextResponse.json({ erreur: "Jeu inconnu" }, { status: 400 });
  const r = await premier<{ record: number; parties: number; donnees: string }>(
    "SELECT record, parties, donnees FROM scores_jeux WHERE client_id = ? AND jeu = ?", session.cid, jeu
  );
  return NextResponse.json({ record: r?.record ?? 0, parties: r?.parties ?? 0, donnees: r ? JSON.parse(r.donnees || "{}") : {} });
}

/** Enregistre une partie terminée : garde le meilleur score et met à jour les données. */
export async function POST(req: NextRequest) {
  const session = await lireSession();
  if (!session) return NextResponse.json({}, { status: 401 });
  const corps = await req.json().catch(() => null);
  const jeu = String(corps?.jeu || "");
  if (!JEUX.has(jeu)) return NextResponse.json({ erreur: "Jeu inconnu" }, { status: 400 });
  const score = Math.max(0, Math.min(1_000_000, Math.round(Number(corps?.score) || 0)));
  let donneesObj: Record<string, unknown> = corps?.donnees && typeof corps.donnees === "object" ? corps.donnees : {};
  // étoiles des niveaux : les nouvelles rapportent des letchis et font avancer le tour de l'île
  const compteEtoiles = JEUX_2D_ETOILES.includes(jeu) && letchisActifs(session);
  const estGardiens = jeu === "gardiens-de-l-ile";
  const estPrecieux = JEUX_2D_PRECIEUX.has(jeu) && letchisActifs(session);
  const ancien = compteEtoiles || estGardiens || estPrecieux
    ? await premier<{ donnees: string }>("SELECT donnees FROM scores_jeux WHERE client_id = ? AND jeu = ?", session.cid, jeu).catch(() => null)
    : null;
  let anciennesDonnees: unknown = {};
  try { anciennesDonnees = JSON.parse(ancien?.donnees || "{}"); } catch { anciennesDonnees = {}; }
  // Les Gardiens de l'île : album et habitats fusionnés avec ce qui est déjà enregistré (un appareil en retard n'efface rien),
  // et letchis seulement pour ce qui est nouveau.
  let album: GainAlbum | null = null;
  if (estGardiens) {
    const avant = nettoyerAlbum(anciennesDonnees), fus = accepterAlbum(avant, fusionAlbum(avant, nettoyerAlbum(donneesObj)));
    if (compteEtoiles) album = gainAlbum(avant, fus);
    donneesObj = { ...donneesObj, album: fus.album, hab: fus.hab };
  }
  const donnees = JSON.stringify(donneesObj);
  if (donnees.length > 8000) return NextResponse.json({ erreur: "Données trop volumineuses" }, { status: 413 });
  let avantJeu = 0, avantTotal = 0;
  if (compteEtoiles) {
    avantJeu = sommeEtoiles(anciennesDonnees);
    avantTotal = await etoilesTotales(session.cid).catch(() => 0);
  }
  await executer(
    `INSERT INTO scores_jeux (client_id, jeu, record, parties, donnees, maj) VALUES (?, ?, ?, 1, ?, ?)
     ON CONFLICT(client_id, jeu) DO UPDATE SET record = MAX(record, excluded.record), parties = parties + 1, donnees = excluded.donnees, maj = excluded.maj`,
    session.cid, jeu, score, donnees, new Date().toISOString()
  );
  await noterPartie(session.cid, jeu);
  const r = await premier<{ record: number; parties: number }>("SELECT record, parties FROM scores_jeux WHERE client_id = ? AND jeu = ?", session.cid, jeu);
  let tour = null;
  if (compteEtoiles) {
    // on ne compte jamais en dessous de ce qui était déjà acquis (les données gardent le meilleur de chaque niveau)
    const nouvelles = Math.max(0, sommeEtoiles(corps?.donnees) - avantJeu);
    if (nouvelles > 0) {
      const apres = avantTotal + nouvelles;
      const communes = COMMUNES.slice(communesDebloquees(avantTotal), communesDebloquees(apres)).map((c) => c.nom);
      const saison = await ajouterPointsSaison(session.cid, Math.min(nouvelles, 9)).catch(() => null);
      const gain = Math.min(nouvelles, 9) * GAIN_ETOILE_2D + communes.length * GAIN_COMMUNE_TOUR + (saison?.gain || 0);
      await crediterLetchisCreer(session.cid, gain).catch(() => {});
      tour = { nouvelles, gain, communes, ...tourPour(apres), saison: saison ? { titre: saison.etat.titre, points: saison.etat.points, prochain: saison.etat.prochain, paliers: saison.paliers } : null };
    }
  }
  // letchis précieux attrapés en jeu : même portefeuille que tous les autres jeux, une seule fois par partie (identifiant de partie), 3 par letchi, 9 au plus
  let lt: { gain: number; precieux: number } | null = null;
  if (estPrecieux) {
    const idPartie = String(donneesObj.ltPartie || "").slice(0, 40);
    const n = Math.max(0, Math.min(3, Math.round(Number(donneesObj.ltPrecieux) || 0)));
    const vu = String((anciennesDonnees as { ltPartie?: unknown } | null)?.ltPartie || "");
    if (n > 0 && idPartie && idPartie !== vu) {
      const gain = n * GAIN_PRECIEUX_2D;
      await crediterLetchisCreer(session.cid, gain).catch(() => {});
      await ajouterPointsSaison(session.cid, n).catch(() => null);
      lt = { gain, precieux: n };
    }
  }
  if (album && album.gain > 0) await crediterLetchisCreer(session.cid, album.gain).catch(() => {});
  return NextResponse.json({ ok: true, record: r?.record ?? score, parties: r?.parties ?? 1, tour, lt, album: album && album.gain > 0 ? album : null });
}
