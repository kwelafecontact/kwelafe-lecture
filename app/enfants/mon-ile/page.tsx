import { redirect } from "next/navigation";
import { contexte } from "@/lib/contexte";
import { accesEnfants } from "@/lib/acces-enfants";
import NavBas from "@/components/NavBas";
import ParcoursIle from "@/components/ParcoursIle";

export const metadata = { title: "Mon île, pas à pas · Kwélafé" };

export default async function Page() {
  const { session, abonne } = await contexte();
  if (!accesEnfants(session, abonne)) redirect("/enfants");
  return (
    <>
      <main className="page page-creole-enfant">
        <header className="ce-entete">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/apprendre/mascotte.webp" alt="" />
          <div><div className="eyebrow">Coin des enfants</div><h1>Mon île, pas à pas</h1><p>Suis le chemin : à chaque étape, tu découvres ton île avec des photos, un jeu et un petit quiz. Tu gagnes des étoiles !</p></div>
        </header>
        <ParcoursIle />
      </main>
      <NavBas />
    </>
  );
}
