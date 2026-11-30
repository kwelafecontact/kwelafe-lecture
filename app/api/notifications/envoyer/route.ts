// Envoi du rappel du jour. Appelé une fois par jour de l'extérieur (tâche programmée GitHub),
// avec un mot de passe d'appel gardé en secret du Worker. L'éditeur peut aussi le déclencher
// depuis l'administration pour un essai.
import { NextRequest, NextResponse } from "next/server";
import { envoyerATous, messageDuJour, notificationsPretes } from "@/lib/notifications";
import { sessionAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const attendu = process.env.CRON_SECRET || "";
  const donne = req.headers.get("x-kwelafe-cron") || "";
  const parAdmin = !!(await sessionAdmin().catch(() => null));
  if (!parAdmin && (!attendu || donne !== attendu)) {
    return NextResponse.json({ ok: false, erreur: "non autorisé" }, { status: 401 });
  }
  if (!notificationsPretes()) {
    return NextResponse.json({ ok: false, erreur: "clés VAPID absentes" }, { status: 503 });
  }
  const bilan = await envoyerATous(messageDuJour());
  return NextResponse.json({ ok: true, ...bilan });
}
