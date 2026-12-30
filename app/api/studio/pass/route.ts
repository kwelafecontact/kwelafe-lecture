import { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { lireSession } from "@/lib/session";
import { client } from "@/lib/donnees";
import { peutAcheter } from "@/lib/extras";
import { aLePass } from "@/lib/pass-studio";

export const dynamic = "force-dynamic";
const rep = (pass: boolean) => NextResponse.json({ pass }, { headers: { "Cache-Control": "no-store" } });

/** Le Pass est-il ouvert pour ce compte ? */
export async function GET() {
  return rep(config.studioVente && (await aLePass(await lireSession())));
}

/** « J'ai payé » : si la boutique n'a pas encore prévenu l'app, on relit les commandes du compte chez Shopify. */
export async function POST(_req: NextRequest) {
  const s = await lireSession();
  if (!config.studioVente || !s) return rep(false);
  if (!(await aLePass(s)) && peutAcheter(s)) await client(s, true);
  return rep(await aLePass(s));
}
