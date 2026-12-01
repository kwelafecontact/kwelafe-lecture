import Link from "next/link";
import { notFound } from "next/navigation";
import { config } from "@/lib/config";
import { lireSession } from "@/lib/session";
import PageReglages from "@/components/PageReglages";

export const metadata = { title: "Réglages · Kwélafé Studio" };

export default async function ReglagesStudio() {
  if (!config.studio) notFound();
  return (
    <main className="page">
      <Link href="/studio" className="lien">← Retour aux jeux</Link>
      <PageReglages studio />
    </main>
  );
}
