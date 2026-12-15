// Le son d'une ligne : lecture par tout le monde, dépôt et retrait réservés à l'éditeur.
import { NextRequest, NextResponse } from "next/server";
import { executer, premier, stockage } from "@/lib/cf";
import { cleValide } from "@/lib/voix";
import { sessionAdmin } from "@/lib/admin";
import { cheminVoixPrete, voixPrete } from "@/lib/voix-pretes";

export const dynamic = "force-dynamic";
const MAX = 8 * 1024 * 1024; // 8 Mo : largement de quoi tenir une phrase, même longue

function cleDe(parts: string[]) {
  const c = parts.join("/");
  return cleValide(c) ? c : null;
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ cle: string[] }> }) {
  const cle = cleDe((await ctx.params).cle);
  if (!cle) return new NextResponse("Clé invalide", { status: 400 });
  const r2 = await stockage();
  const obj = await r2.get(`voix/${cle}.mp3`);
  if (!obj) {
    // Pas de prise au studio : on sert la voix prête, si elle existe.
    if (voixPrete(cle)) return NextResponse.redirect(new URL(cheminVoixPrete(cle), req.url), 302);
    return new NextResponse("Pas d'enregistrement", { status: 404 });
  }
  return new NextResponse(obj.body as unknown as BodyInit, {
    headers: {
      "Content-Type": obj.httpMetadata?.contentType || "audio/mpeg",
      // Un enregistrement change rarement : on le garde une journée côté navigateur.
      "Cache-Control": "public, max-age=86400",
    },
  });
}

export async function PUT(req: NextRequest, ctx: { params: Promise<{ cle: string[] }> }) {
  const admin = await sessionAdmin().catch(() => null);
  if (!admin) return NextResponse.json({ ok: false }, { status: 403 });
  const cle = cleDe((await ctx.params).cle);
  if (!cle) return NextResponse.json({ ok: false, erreur: "clé invalide" }, { status: 400 });

  const son = await req.arrayBuffer();
  if (!son.byteLength || son.byteLength > MAX) {
    return NextResponse.json({ ok: false, erreur: "fichier vide ou trop lourd" }, { status: 400 });
  }
  const [serie, item, langue] = cle.split("/");
  const texte = (req.headers.get("x-texte") ? decodeURIComponent(req.headers.get("x-texte")!) : "").slice(0, 300);
  const duree = Number(req.headers.get("x-duree") || 0) || null;

  const r2 = await stockage();
  await r2.put(`voix/${cle}.mp3`, son, { httpMetadata: { contentType: "audio/mpeg" } });
  await executer(
    `INSERT INTO voix (cle, serie, item, langue, texte, duree, taille, type, par) VALUES (?,?,?,?,?,?,?,?,?)
     ON CONFLICT(cle) DO UPDATE SET texte = excluded.texte, duree = excluded.duree,
       taille = excluded.taille, cree_le = datetime('now'), par = excluded.par`,
    cle, serie, item, langue, texte, duree, son.byteLength, "audio/mpeg", "editeur",
  );
  return NextResponse.json({ ok: true, cle, taille: son.byteLength });
}

export async function DELETE(_req: NextRequest, ctx: { params: Promise<{ cle: string[] }> }) {
  const admin = await sessionAdmin().catch(() => null);
  if (!admin) return NextResponse.json({ ok: false }, { status: 403 });
  const cle = cleDe((await ctx.params).cle);
  if (!cle) return NextResponse.json({ ok: false }, { status: 400 });
  const existe = await premier("SELECT cle FROM voix WHERE cle = ?", cle);
  if (!existe) return NextResponse.json({ ok: true, rien: true });
  const r2 = await stockage();
  await r2.delete?.(`voix/${cle}.mp3`);
  await executer("DELETE FROM voix WHERE cle = ?", cle);
  return NextResponse.json({ ok: true });
}
