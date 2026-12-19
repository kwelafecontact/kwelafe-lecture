import { redirect } from "next/navigation";
import { contexte } from "@/lib/contexte";
import { accesEnfants } from "@/lib/acces-enfants";
import NavBas from "@/components/NavBas";
import CreoleEnfant from "@/components/CreoleEnfant";

export const metadata = { title: "Mon premier créole · Kwélafé" };

export default async function PageCreoleEnfant() {
  const { session, abonne } = await contexte({ suite: "/enfants/creole" });
  if (!accesEnfants(session, abonne)) redirect("/enfants");

  return (
    <>
      <main className="page page-creole-enfant">
        <header className="ce-entete bd-creole">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/apprendre/mascotte.webp" alt="" />
          <div><div className="eyebrow">Coin des enfants</div><h1>Mon premier créole</h1><p>Regarde le dessin, lis le mot, et trouve la bonne réponse !</p></div>
        </header>
        <CreoleEnfant />
      </main>
      <NavBas />
    </>
  );
}
