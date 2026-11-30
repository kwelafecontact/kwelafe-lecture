import { notFound } from "next/navigation";
import { config } from "@/lib/config";
import EntreeAdminStudio from "@/components/EntreeAdminStudio";

export const metadata = { title: "Entrée éditeur · Kwélafé Studio", robots: { index: false } };

export default function PageAdminStudio() {
  if (!config.studio) notFound();
  return (
    <main className="bienvenue">
      <h1>Kwélafé Studio</h1>
      <p className="devise">Entrée de l'éditeur : tous les jeux, y compris ceux en préparation.</p>
      <EntreeAdminStudio />
    </main>
  );
}
