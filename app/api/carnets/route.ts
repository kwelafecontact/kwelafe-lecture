import { NextRequest, NextResponse } from "next/server";
import { lireSession } from "@/lib/session";
import { ecrireCarnet, effacerCarnet, lireCarnets } from "@/lib/carnets";

/** Les carnets de mémoire du compte (Nout Léritaz). */
export async function GET() {
  const session = await lireSession();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  return NextResponse.json({ ok: true, carnets: await lireCarnets(session.cid) });
}

/** Enregistre un carnet (le plus récent l'emporte). */
export async function PUT(req: NextRequest) {
  const session = await lireSession();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  const brut = await req.text();
  if (brut.length > 16_000) return NextResponse.json({ ok: false, raison: "volumineux" }, { status: 413 });
  let corps: unknown = null;
  try { corps = JSON.parse(brut); } catch { /* corps illisible */ }
  const r = await ecrireCarnet(session.cid, (corps as { carnet?: unknown } | null)?.carnet);
  return NextResponse.json({ ok: r === "ok", raison: r }, { status: r === "ok" ? 200 : 400 });
}

export async function DELETE(req: NextRequest) {
  const session = await lireSession();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id") || "";
  const ok = await effacerCarnet(session.cid, id);
  return NextResponse.json({ ok }, { status: ok ? 200 : 400 });
}
