import { redirect } from "next/navigation";
import { lireSession } from "@/lib/session";
import { config } from "@/lib/config";
// Les élèves (entrés avec un code de classe) n'ont accès qu'aux jeux pédagogiques de l'espace École.
export default async function LayoutJeux({ children }: { children: React.ReactNode }) {
  // Les jeux vivent dans Kwélafé Studio : l'app Kwélafé n'a plus de section jeux.
  if (!config.studio) redirect("/");
  const s = await lireSession();
  if (s?.eleve) redirect("/ecole/jeux");
  return <>{children}</>;
}
