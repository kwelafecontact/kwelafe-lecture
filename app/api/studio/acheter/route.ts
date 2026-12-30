import { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { lireSession, signer } from "@/lib/session";
import { peutAcheter } from "@/lib/extras";
import { aLePass } from "@/lib/pass-studio";
import { PASS } from "@/lib/studio-prix";

export const dynamic = "force-dynamic";

/** « Aller au paiement » : ouvre la page de paiement Shopify avec le Pass, et note dans la commande quel compte l'achète. */
export async function POST(req: NextRequest) {
  const vers = (chemin: string) => NextResponse.redirect(`${config.appUrl}${chemin}`, 303);
  if (!config.studioVente) return vers("/studio");
  const session = await lireSession();
  if (!session || !peutAcheter(session) || (await aLePass(session))) return vers("/studio/pass");
  // Contenu numérique ouvert tout de suite : l'accord exprès est obligatoire (article L221-28 du Code de la consommation).
  if ((await req.formData()).get("accord") !== "1") return vers("/studio/pass");
  const url = new URL(`${config.shopUrl}/cart/${PASS.variante}:1`);
  // Jeton signé : le Pass va au bon compte même si une autre adresse e-mail est utilisée au paiement.
  url.searchParams.set("attributes[kw_compte]", await signer({ achat: session.cid }, 60 * 60 * 24 * 30));
  url.searchParams.set("attributes[Accès immédiat]", `Demandé le ${new Date().toISOString().slice(0, 16).replace("T", " à ")} UTC, renonciation au délai de 14 jours acceptée`);
  return NextResponse.redirect(url.toString(), 303);
}
