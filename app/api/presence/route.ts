// Mesure d'audience maison : un passage par appareil et par jour, et la liste des appareils
// où l'app a été installée. Pas de cookie publicitaire, pas de service extérieur.
import { NextRequest, NextResponse } from "next/server";
import { executer } from "@/lib/cf";

const idOk = (s: unknown) => typeof s === "string" && /^[a-z0-9-]{8,64}$/i.test(s);
const PLATEFORMES = ["iPad", "iPhone", "Téléphone Android", "Tablette Android", "Mac", "PC Windows", "Ordinateur"];

export async function POST(req: NextRequest) {
  const { id, plateforme, mode } = await req.json().catch(() => ({}));
  if (!idOk(id)) return NextResponse.json({ ok: true });
  const p = PLATEFORMES.includes(plateforme) ? plateforme : "Ordinateur";
  const installee = mode === "app";
  const now = new Date().toISOString();
  const jour = now.slice(0, 10);
  try {
    if (installee) {
      await executer(
        `INSERT INTO installations (appareil, plateforme, premiere_fois, derniere_fois) VALUES (?, ?, ?, ?)
         ON CONFLICT(appareil) DO UPDATE SET plateforme = excluded.plateforme, derniere_fois = excluded.derniere_fois`,
        id, p, now, now
      );
    }
    await executer(
      `INSERT INTO passages_jour (jour, mode, appareils) VALUES (?, ?, 1)
       ON CONFLICT(jour, mode) DO UPDATE SET appareils = appareils + 1`,
      jour, installee ? "app" : "navigateur"
    );
  } catch {}
  return NextResponse.json({ ok: true });
}
