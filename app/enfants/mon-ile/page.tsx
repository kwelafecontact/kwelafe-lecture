import { contexte } from "@/lib/contexte";
import { accesEnfants } from "@/lib/acces-enfants";
import NavBas from "@/components/NavBas";
import ParcoursIle from "@/components/ParcoursIle";

export const metadata = { title: "Mon île, pas à pas · Kwélafé" };

export default async function Page() {
  const { session, abonne } = await contexte();
  const ouvert = accesEnfants(session, abonne);
  return (
    <>
      <main className="page page-creole-enfant">
        <header className="ce-entete">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/apprendre/mascotte.webp" alt="" />
          <div><div className="eyebrow">Coin des enfants</div><h1>Mon île, pas à pas</h1><p>Suis le chemin : à chaque étape, tu lis des cartes avec de vraies photos, puis tu réponds au quiz. Tu gagnes des étoiles !</p></div>
        </header>
        <ParcoursIle ouvert={ouvert} />
      </main>
      <NavBas />
    </>
  );
}
