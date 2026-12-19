import { sessionAdmin } from "@/lib/admin";
import { redirect } from "next/navigation";
import { config } from "@/lib/config";
import Portails from "@/components/Portails";
import { contexte } from "@/lib/contexte";
import { JEUX_PUBLIES } from "@/lib/jeux/publies";
import { sansDoublon } from "@/lib/formats";
import { urlCouverture } from "@/lib/cf";

export const dynamic = "force-dynamic";
export const metadata = { title: "Choisis ton espace · Kwélafé" };

// Écran d'entrée façon Netflix : le logo, puis le choix de l'espace.
export default async function PagePortails() {
  if (config.studio) redirect("/studio"); // Studio n'a qu'un espace : les jeux
  if (process.env.KWELAFE_NOUVEL_ACCUEIL === "1" || (await sessionAdmin())) redirect("/nouveau"); // nouvelle version : tout le monde si l'option est active, sinon les administrateurs seulement
  const { session, livres, progs, acces } = await contexte({ ouvert: true }); // ouvert : le visiteur sans compte voit aussi les portails
  const enCours = progs.find((p) => !p.termine && p.pourcentage > 0);
  const livreEnCours = enCours ? livres.find((l) => l.id === enCours.livre_id) : undefined;
  const couvertures = sansDoublon(livres, acces).map((l) => urlCouverture(l.couverture)).filter(Boolean).slice(0, 3) as string[];
  return (
    <Portails
      prenom={session.prenom || ""}
      visiteur={!!session.visiteur}
      eleve={!!session.eleve}
      nbLivres={sansDoublon(livres, acces).length}
      nbJeux={JEUX_PUBLIES.size}
      enCours={livreEnCours ? { titre: livreEnCours.titre, slug: livreEnCours.slug, pct: Math.round(enCours!.pourcentage) } : null}
      couvertures={couvertures}
    />
  );
}
