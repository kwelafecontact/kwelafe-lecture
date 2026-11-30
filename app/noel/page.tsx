import NavBas from "@/components/NavBas";
import LienSite from "@/components/LienSite";
import CheminEnchante from "@/components/CheminEnchante";
import { config } from "@/lib/config";
import { PRIX } from "@/lib/decouverte";
import { CASES, jourDecembre } from "@/lib/noel";
import { sessionAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kalandriyé Kwélafé · Noël à La Réunion" };

export default async function Noel({ searchParams }: { searchParams: Promise<{ jour?: string }> }) {
  // Aperçu avant le 1er décembre : réservé à l'éditeur, avec ?jour=12
  const apercu = Number((await searchParams).jour) || 0;
  const admin = apercu > 0 && (await sessionAdmin());
  const jour = admin ? Math.min(apercu, 24) : jourDecembre();
  return (
    <>
      <main className="page">
        <header className="hero-noel">
          <div className="eyebrow">Du 1er au 24 décembre</div>
          <h1>Kalandriyé Kwélafé</h1>
          <p>Une case par jour, offerte à tout le monde. Une sirandane, un mot péi, un coloriage, un jeu, une chose étonnante sur l&apos;île. Les cases déjà ouvertes le restent, personne n&apos;est puni d&apos;arriver en retard.</p>
        </header>
        <CheminEnchante
          cases={CASES}
          jour={Math.min(jour, 24)}
          memoriser={!admin}
          annee={new Date(Date.now() + 4 * 3600 * 1000).getUTCFullYear()}
          abo={{ url: config.abonnementUrl, mois: PRIX.mois, anParMois: PRIX.anParMois }}
        />
        <LienSite />
      </main>
      <NavBas />
    </>
  );
}
