import Link from "next/link";
import { redirect } from "next/navigation";
import { contexte } from "@/lib/contexte";
import { accesEnfants } from "@/lib/acces-enfants";
import NavBas from "@/components/NavBas";
import FabriqueZistoir from "@/components/FabriqueZistoir";
import Ico from "@/components/Ico";
export const metadata = { title: "Fabrique à zistoir · Kwélafé" };
export default async function Page() {
  const { session, abonne } = await contexte({ suite: "/enfants/zistoir" });
  if (!accesEnfants(session, abonne)) redirect("/enfants");

  return (<><main className="page page-creole-enfant">
        <Link href="/nouveau/enfants" className="retour"><span aria-hidden="true">←</span> Le Coin des enfants</Link>
    <header className="ce-entete bd-zistoir">
      <Ico n="lire" t={56} />
      <div><div className="eyebrow">Coin des enfants</div><h1>Fabrique à zistoir</h1><p>Choisis ton héros, ton lieu, ton compagnon et ton objet : ton histoire péi est prête !</p></div>
    </header>
    <FabriqueZistoir />
  </main><NavBas /></>);
}
