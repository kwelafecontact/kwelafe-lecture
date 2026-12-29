import { redirect } from "next/navigation";
import NavBas from "@/components/NavBas";
import CarnetsMemoire from "@/components/carnets/CarnetsMemoire";
import { lireSession } from "@/lib/session";
import { jeuPublie } from "@/lib/jeux/publies";
import { lireCarnets } from "@/lib/carnets";
import { catalogueCarnets } from "@/lib/jeux/serie3/carnets";

export const dynamic = "force-dynamic";
export const metadata = { title: "Nout Léritaz · Kwélafé" };

// Nout Léritaz n'est plus un jeu à niveaux : c'est la collection des carnets de mémoire de la famille.
export default async function PageNoutLeritaz() {
  const session = await lireSession();
  if (!session) redirect("/bienvenue");
  if (!(session.admin || jeuPublie("nout-leritaz"))) redirect("/studio");
  const serveur = await lireCarnets(session.cid).catch(() => ({}));
  // Clé locale propre au compte : deux comptes sur le même appareil ne mélangent pas leurs carnets
  let h = 5381;
  for (const c of session.cid) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0;
  return (
    <>
      <main className="page">
        <CarnetsMemoire modeles={catalogueCarnets()} serveur={serveur} cle={h.toString(36)} />
      </main>
      <NavBas />
    </>
  );
}
