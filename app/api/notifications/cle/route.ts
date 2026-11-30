// La clé publique VAPID, que le navigateur réclame avant de s'abonner aux notifications.
// Elle n'est pas secrète : elle sert seulement à vérifier que les messages viennent bien de nous.
import { NextResponse } from "next/server";
import { clesVapid, notificationsPretes } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!notificationsPretes()) return NextResponse.json({ prete: false });
  return NextResponse.json({ prete: true, cle: clesVapid().publique });
}
