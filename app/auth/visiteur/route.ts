import { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { ouvrirSession } from "@/lib/session";

// Mode visiteur : entrer dans l'app sans compte. Aucun livre ne s'ouvre, on ne voit que les
// couvertures et les résumés ; seuls deux jeux sont jouables. Aucun droit d'éditeur.
// Dans Kwélafé Studio : le jeu du jour en entier et un essai de chaque jeu.
// ?suite=/chemin : page où aller ensuite (chemin du site uniquement).
export async function GET(req: NextRequest) {
  await ouvrirSession({ cid: `visiteur-${crypto.randomUUID()}`, email: "visiteur@kwelafe.invalid", prenom: "", visiteur: true });
  const s = req.nextUrl.searchParams.get("suite") || "";
  const sure = /^\/[A-Za-z0-9/_:\-.]*$/.test(s) && !s.startsWith("//") && !s.includes("..");
  return NextResponse.redirect(`${config.appUrl}${sure ? s : config.studio ? "/studio" : "/portails"}`);
}
