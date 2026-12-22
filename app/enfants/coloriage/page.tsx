import Link from "next/link";
import { contexte } from "@/lib/contexte";
import NavBas from "@/components/NavBas";
import Coloriage from "@/components/Coloriage";

export const metadata = { title: "Coloriages péi · Kwélafé" };

export default async function Page({ searchParams }: { searchParams: Promise<{ d?: string }> }) {
  await contexte({ suite: "/enfants/coloriage" });
  const { d } = await searchParams;

  return (
    <>
      <main className="page page-creole-enfant">
        <Link href="/nouveau/enfants" className="retour"><span aria-hidden="true">←</span> Le Coin des enfants</Link>
        <header className="ce-entete">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/apprendre/mascotte.webp" alt="" />
          <div><div className="eyebrow">Coin des enfants</div><h1>Coloriages péi</h1><p>Choisis une couleur, puis touche une zone du dessin.</p></div>
        </header>
        <Coloriage depart={d} />
      </main>
      <NavBas />
    </>
  );
}
