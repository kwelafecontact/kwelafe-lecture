import Link from "next/link";
import { contexte } from "@/lib/contexte";
import NavBas from "@/components/NavBas";
import ParcoursIle from "@/components/ParcoursIle";

export const metadata = { title: "Mon île, pas à pas · Kwélafé" };

export default async function Page() {
  await contexte({ suite: "/enfants/mon-ile" });
  return (
    <>
      <main className="page page-creole-enfant">
        <Link href="/nouveau/enfants" className="retour"><span aria-hidden="true">←</span> Le Coin des enfants</Link>
        <header className="ce-entete">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/apprendre/mascotte.webp" alt="" />
          <div><div className="eyebrow">Coin des enfants</div><h1>Mon île, pas à pas</h1><p>Suis le chemin : à chaque étape, tu lis des cartes avec de vraies photos, puis tu réponds au quiz. Tu gagnes des étoiles !</p></div>
        </header>
        <ParcoursIle />
      </main>
      <NavBas />
    </>
  );
}
