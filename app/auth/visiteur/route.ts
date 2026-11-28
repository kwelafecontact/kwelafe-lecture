import { NextResponse } from "next/server";
import { config } from "@/lib/config";
import { ouvrirSession } from "@/lib/session";

// Mode visiteur : entrer dans l'app sans compte. Aucun livre ne s'ouvre, on ne voit que les
// couvertures et les résumés ; seuls deux jeux sont jouables. Aucun droit d'éditeur.
export async function GET() {
  await ouvrirSession({ cid: `visiteur-${crypto.randomUUID()}`, email: "visiteur@kwelafe.invalid", prenom: "", visiteur: true });
  return NextResponse.redirect(`${config.appUrl}/portails`);
}
