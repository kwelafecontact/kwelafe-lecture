import Link from "next/link";
import { contexte } from "@/lib/contexte";
import NavBas from "@/components/NavBas";
import Puzzle from "@/components/Puzzle";

export const metadata = { title: "Puzzles de l'île · Kwélafé" };

export default async function Page() {
  await contexte({ suite: "/enfants/puzzle" });

  return (
    <>
      <main className="page page-creole-enfant">
        <Link href="/nouveau/enfants" className="retour"><span aria-hidden="true">←</span> Le Coin des enfants</Link>
        <header className="ce-entete">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/apprendre/mascotte.webp" alt="" />
          <div><div className="eyebrow">Coin des enfants</div><h1>Puzzles de l'île</h1><p>Remets les pièces à leur place pour retrouver l'image.</p></div>
        </header>
        <Puzzle />
      </main>
      <NavBas />
    </>
  );
}
