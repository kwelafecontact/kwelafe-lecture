// Sert un fichier d'une contribution : seulement si elle est publiée (ou si l'éditeur la relit).
import { NextRequest, NextResponse } from "next/server";
import { premier, stockage } from "@/lib/cf";
import { sessionAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const l = await premier<{ cle: string; type: string; statut: string }>(
    "SELECT f.cle, f.type, c.statut FROM savoirs_fichiers f JOIN savoirs_contrib c ON c.id = f.contrib_id WHERE f.id = ?", id);
  if (!l) return new NextResponse("Introuvable", { status: 404 });
  if (l.statut !== "publie" && !(await sessionAdmin())) return new NextResponse("Introuvable", { status: 404 });
  const obj = await (await stockage()).get(l.cle);
  if (!obj) return new NextResponse("Introuvable", { status: 404 });
  return new NextResponse(obj.body, {
    headers: {
      "Content-Type": l.type,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "sandbox; default-src 'none'; img-src 'self'; media-src 'self'",
      "Cache-Control": l.statut === "publie" ? "public, max-age=3600" : "private, no-store",
    },
  });
}
