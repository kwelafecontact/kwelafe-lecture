// Savoirs péi : tout le monde peut proposer une contribution (texte, photos, documents, son, vidéo).
// Elle reste en attente : rien n'est visible avant la validation de l'éditeur.
import { NextRequest, NextResponse } from "next/server";
import { executer, premier, stockage, tous } from "@/lib/cf";
import { controlerChamps, reconnaitre, MAX_FICHIERS, MAX_PAR_GENRE, MAX_TOTAL, ENVOIS_PAR_HEURE, type Reconnu } from "@/lib/savoirs-contrib";

export const dynamic = "force-dynamic";

async function empreinte(req: NextRequest) {
  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "inconnu";
  const octets = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("savoirs|" + ip));
  return Array.from(new Uint8Array(octets).slice(0, 12), (o) => o.toString(16).padStart(2, "0")).join("");
}

/** Les contributions déjà validées, avec leurs fichiers (jamais le contact). */
export async function GET() {
  const lignes = await tous<any>("SELECT id, categorie, titre, texte, lieu, nom, cree_le FROM savoirs_contrib WHERE statut = 'publie' ORDER BY decide_le DESC, cree_le DESC LIMIT 100").catch(() => []);
  const fichiers = lignes.length
    ? await tous<any>(`SELECT id, contrib_id, nom, type, genre, taille FROM savoirs_fichiers WHERE contrib_id IN (${lignes.map(() => "?").join(",")})`, ...lignes.map((l) => l.id)).catch(() => [])
    : [];
  return NextResponse.json({ contributions: lignes.map((l) => ({ ...l, fichiers: fichiers.filter((f) => f.contrib_id === l.id) })) });
}

export async function POST(req: NextRequest) {
  let f: FormData;
  try { f = await req.formData(); } catch { return NextResponse.json({ erreur: "Envoi illisible, réessaie." }, { status: 400 }); }
  if (String(f.get("site") || "")) return NextResponse.json({ ok: true }); // champ piège pour les robots
  if (f.get("droits") !== "1" || f.get("personnes") !== "1") {
    return NextResponse.json({ erreur: "Coche les deux cases : tu as le droit de partager ces contenus, et les personnes reconnaissables sont d'accord." }, { status: 400 });
  }
  const c = controlerChamps(Object.fromEntries(f.entries()));
  if ("erreur" in c) return NextResponse.json({ erreur: c.erreur }, { status: 400 });

  const fichiers = f.getAll("fichiers").filter((x): x is File => typeof x !== "string" && x.size > 0);
  if (fichiers.length > MAX_FICHIERS) return NextResponse.json({ erreur: `${MAX_FICHIERS} fichiers au maximum.` }, { status: 400 });
  if (fichiers.reduce((t, x) => t + x.size, 0) > MAX_TOTAL) return NextResponse.json({ erreur: "Envoi trop lourd (60 Mo au maximum en tout)." }, { status: 400 });
  const reconnus: { fichier: File; r: Reconnu }[] = [];
  for (const fichier of fichiers) {
    const r = reconnaitre(new Uint8Array(await fichier.slice(0, 16).arrayBuffer()));
    if ("refus" in r) return NextResponse.json({ erreur: `« ${fichier.name.slice(0, 60)} » : ${r.refus}.` }, { status: 400 });
    if (fichier.size > MAX_PAR_GENRE[r.genre]) return NextResponse.json({ erreur: `« ${fichier.name.slice(0, 60)} » est trop lourd (${Math.round(MAX_PAR_GENRE[r.genre] / 1048576)} Mo au maximum pour ce type).` }, { status: 400 });
    reconnus.push({ fichier, r });
  }

  const ip_hash = await empreinte(req);
  const recents = await premier<{ n: number }>("SELECT COUNT(*) AS n FROM savoirs_contrib WHERE ip_hash = ? AND cree_le > datetime('now', '-1 hour')", ip_hash).catch(() => null);
  if ((recents?.n ?? 0) >= ENVOIS_PAR_HEURE) return NextResponse.json({ erreur: "Tu as déjà beaucoup envoyé : réessaie dans une heure." }, { status: 429 });

  const id = crypto.randomUUID();
  const r2 = await stockage();
  const gardes: string[] = [];
  try {
    const lignes: [string, string, string, string, string, number][] = [];
    for (const { fichier, r } of reconnus) {
      const fid = crypto.randomUUID();
      const cle = `savoirs/${id}/${fid}.${r.ext}`;
      await r2.put(cle, fichier, { httpMetadata: { contentType: r.type } });
      gardes.push(cle);
      lignes.push([fid, cle, fichier.name.replace(/[^\p{L}\p{N} ._-]/gu, "").slice(0, 80), r.type, r.genre, fichier.size]);
    }
    await executer("INSERT INTO savoirs_contrib (id, categorie, titre, texte, lieu, nom, contact, ip_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      id, c.champs.categorie, c.champs.titre, c.champs.texte, c.champs.lieu || null, c.champs.nom || null, c.champs.contact || null, ip_hash);
    for (const [fid, cle, nom, type, genre, taille] of lignes) {
      await executer("INSERT INTO savoirs_fichiers (id, contrib_id, cle, nom, type, genre, taille) VALUES (?, ?, ?, ?, ?, ?, ?)", fid, id, cle, nom, type, genre, taille);
    }
  } catch {
    for (const cle of gardes) { try { await r2.delete?.(cle); } catch {} }
    await executer("DELETE FROM savoirs_contrib WHERE id = ?", id).catch(() => 0);
    return NextResponse.json({ erreur: "L'envoi a échoué, réessaie dans un instant." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
