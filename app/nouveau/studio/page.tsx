import { redirect } from "next/navigation";
import { config } from "@/lib/config";
// Les jeux sont dans Kwélafé Studio, une app à part (29/12/2026). Cette ancienne adresse y mène.
export const dynamic = "force-dynamic";
export default function AncienneAdresse() { redirect(`${config.studioUrl}/studio`); }
