// Retire un appareil du rappel du jour.
import { NextRequest, NextResponse } from "next/server";
import { executer } from "@/lib/cf";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const { endpoint } = await req.json().catch(() => ({ endpoint: null }));
  if (typeof endpoint === "string" && endpoint.length <= 1000) {
    await executer("DELETE FROM notif_abos WHERE endpoint = ?", endpoint);
  }
  return NextResponse.json({ ok: true });
}
