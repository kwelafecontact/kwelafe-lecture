// Enregistre un appareil pour le rappel du jour. On ne garde que l'adresse technique
// donnée par le navigateur et les deux clés de chiffrement : aucun nom, aucune adresse e-mail.
import { NextRequest, NextResponse } from "next/server";
import { executer } from "@/lib/cf";
import { lireSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const abo = await req.json().catch(() => null);
  const endpoint = abo?.endpoint;
  const p256dh = abo?.keys?.p256dh;
  const auth = abo?.keys?.auth;
  if (typeof endpoint !== "string" || !/^https:\/\//.test(endpoint) || endpoint.length > 1000) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (typeof p256dh !== "string" || typeof auth !== "string" || p256dh.length > 300 || auth.length > 100) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const session = await lireSession();
  await executer(
    `INSERT INTO notif_abos (endpoint, client_id, p256dh, auth) VALUES (?, ?, ?, ?)
     ON CONFLICT(endpoint) DO UPDATE SET client_id = excluded.client_id, p256dh = excluded.p256dh,
       auth = excluded.auth, echecs = 0`,
    endpoint, session?.cid || null, p256dh, auth,
  );
  return NextResponse.json({ ok: true });
}
