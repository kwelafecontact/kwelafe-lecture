import { redirect } from "next/navigation";

// L'ancienne liste « Jeux péi » n'existe plus (29/12/2026). Les jeux renvoient encore ici quand on les quitte :
// on arrive à l'accueil de Studio.
export const dynamic = "force-dynamic";
export default function AncienneListe() { redirect("/studio"); }
