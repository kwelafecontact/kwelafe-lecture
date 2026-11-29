import NavBas from "@/components/NavBas";
import LienSite from "@/components/LienSite";
import Calendrier from "@/components/Calendrier";
import { CASES, jourDecembre } from "@/lib/noel";
import { sessionAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kalandriyé Kwélafé · Noël à La Réunion" };

export default async function Noel({ searchParams }: { searchParams: Promise<{ jour?: string }> }) {
  // Aperçu avant le 1er décembre : réservé à l'éditeur, avec ?jour=12
  const apercu = Number((await searchParams).jour) || 0;
  const jour = apercu > 0 && (await sessionAdmin()) ? Math.min(apercu, 24) : jourDecembre();
  return (
    <>
      <main className="page">
        <header className="hero-noel">
          <div className="eyebrow">Du 1er au 24 décembre</div>
          <h1>Kalandriyé Kwélafé</h1>
          <p>Une case par jour, offerte à tout le monde. Une sirandane, un mot péi, un coloriage, un jeu, une chose étonnante sur l&apos;île. Les cases déjà ouvertes le restent, personne n&apos;est puni d&apos;arriver en retard.</p>
        </header>
        {jour === 0
          ? <p className="texte-doux" style={{ textAlign: "center" }}>Le calendrier ouvre sa première case le 1er décembre.</p>
          : <Calendrier cases={CASES} jour={Math.min(jour, 24)} />}
        <LienSite />
      </main>
      <NavBas />
    </>
  );
}
