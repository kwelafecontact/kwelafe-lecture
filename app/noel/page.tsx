import NavBas from "@/components/NavBas";
import LienSite from "@/components/LienSite";
import Calendrier from "@/components/Calendrier";
import { CASES, jourDecembre } from "@/lib/noel";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kalandriyé Kwélafé · Noël à La Réunion" };

export default function Noel() {
  const jour = jourDecembre();
  return (
    <>
      <main className="page">
        <header className="hero-noel">
          <div className="eyebrow">Du 1er au 24 décembre</div>
          <h1>Kalandriyé Kwélafé</h1>
          <p>Une case par jour, offerte à tout le monde. Une sirandane, un mot péi, un coloriage, un jeu, une chose étonnante sur l'île. Les cases déjà ouvertes le restent, personne n'est puni d'arriver en retard.</p>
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
