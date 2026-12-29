import { redirect } from "next/navigation";
import { config } from "@/lib/config";
import { lireSession } from "@/lib/session";
// 29/12/2026 : les jeux n'existent plus dans l'app Kwélafé, pour personne (éditeur compris). Kwélafé Studio est une app à part.
// Les anciennes adresses (favoris, liens partagés, QR codes) mènent à Studio.
// Les élèves (entrés avec un code de classe) n'ont accès qu'aux jeux pédagogiques de l'espace École.
export default async function LayoutJeux({ children }: { children: React.ReactNode }) {
  const s = await lireSession();
  if (s?.eleve) redirect("/ecole/jeux");
  if (!config.studio) redirect(`${config.studioUrl}/studio`);
  return <>{children}</>;
}
