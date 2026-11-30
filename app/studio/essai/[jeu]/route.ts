import { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { jeuPublie } from "@/lib/jeux/publies";
import { fiche } from "@/lib/jeux/catalogue";
import { jeu3d } from "@/lib/jeux/jeux3d";
import { ESSAIS_MAX, lireEssais } from "@/lib/studio-essai";

export const dynamic = "force-dynamic";

/** Ouvre un jeu en essai gratuit (2 jeux par appareil), sinon renvoie vers l'abonnement. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ jeu: string }> }) {
  const id = decodeURIComponent((await params).jeu);
  const base = new URL(req.url).origin;
  if (!config.studio) return NextResponse.redirect(`${base}/jeux`);
  const troisD = id.startsWith("3d:");
  const nom = troisD ? id.slice(3) : id;
  const existe = troisD ? !!jeu3d(nom) : !!fiche(nom);
  if (!existe || !jeuPublie(nom, troisD)) return NextResponse.redirect(`${base}/studio`);
  const essais = lireEssais(req.cookies.get("kw_essais")?.value);
  if (!essais.includes(id) && essais.length >= ESSAIS_MAX) return NextResponse.redirect(config.studioAbonnementUrl);
  const liste = essais.includes(id) ? essais : [...essais, id];
  const rep = NextResponse.redirect(`${base}/studio/jouer/${troisD ? "3d/" : ""}${nom}`);
  const opts = { path: "/", httpOnly: true, sameSite: "lax" as const, secure: true };
  rep.cookies.set("kw_essais", liste.join(","), { ...opts, maxAge: 60 * 60 * 24 * 365 });
  rep.cookies.set("kw_essai", id, { ...opts, maxAge: 60 * 60 * 3 });
  return rep;
}
