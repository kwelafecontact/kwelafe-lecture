import { NextRequest, NextResponse } from "next/server";
import { config } from "@/lib/config";
import { lireSession } from "@/lib/session";
import { listerQuiz, listerFiches, bibliothequeVisuels, exporterQuiz, exporterFiches, csv } from "@/lib/studio-editeur";

// Export des contenus de l'éditeur (JSON ou CSV), à relire puis à ajouter au code. Réservé à l'éditeur.
export async function GET(req: NextRequest) {
  if (!config.studio) return NextResponse.json({}, { status: 404 });
  const s = await lireSession();
  if (!s?.admin) return NextResponse.json({ erreur: "Réservé à l'éditeur." }, { status: 401 });
  const p = req.nextUrl.searchParams;
  const type = p.get("type"), brouillons = p.get("brouillons") === "1", format = p.get("format") === "csv" ? "csv" : "json";
  let corps: unknown, nom: string;
  if (type === "quiz") {
    const l = (await listerQuiz()).filter((x) => brouillons || x.statut === "valide");
    corps = exporterQuiz(l); nom = "studio-questions";
  } else if (type === "fiches") {
    const l = (await listerFiches()).filter((x) => brouillons || x.statut === "valide");
    corps = exporterFiches(l); nom = "studio-fiches";
  } else if (type === "visuels") {
    const l = (await bibliothequeVisuels()).filter((x) => x.statut === "temporaire");
    corps = l; nom = "studio-visuels-a-fournir";
  } else return NextResponse.json({ erreur: "Type inconnu." }, { status: 400 });
  const texte = format === "csv"
    ? csv((corps as Record<string, unknown>[]).map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v.join(" | ") : String(v)]))))
    : JSON.stringify(corps, null, 2);
  return new NextResponse(texte, { headers: { "Content-Type": format === "csv" ? "text/csv; charset=utf-8" : "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="${nom}.${format}"`, "Cache-Control": "no-store" } });
}
