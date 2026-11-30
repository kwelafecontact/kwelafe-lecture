import { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { empreinte } from "@/lib/codes-test";
import { ouvrirSession } from "@/lib/session";

// Entrée de l'éditeur dans Kwélafé Studio avec son code personnel, sans code reçu par e-mail.
// Elle ouvre une session administrateur (jeux en préparation visibles, accès à tous les jeux).
export async function POST(req: NextRequest) {
  const { code } = await req.json().catch(() => ({ code: "" }));
  const attendu = config.studioAdminEmpreinte;
  const ok = config.studio && !!attendu && (await empreinte(String(code || ""))) === attendu && config.adminEmails.length > 0;
  if (!ok) {
    await new Promise((r) => setTimeout(r, 800)); // freine les essais au hasard
    return NextResponse.json({ erreur: "Ce code n'est pas valable." }, { status: 403 });
  }
  await ouvrirSession({ cid: "admin-studio", email: config.adminEmails[0], prenom: "KWélafé" });
  return NextResponse.json({ ok: true });
}
