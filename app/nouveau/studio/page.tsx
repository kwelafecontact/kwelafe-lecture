import Link from "next/link";
import BarreBasse from "@/components/v2/BarreBasse";
import IcoV2 from "@/components/v2/IcoV2";

export const metadata = { title: "Kwélafé Studio · Kwélafé" };

/** Kwélafé Studio ouvert dans l'app Kwélafé : on reste dans l'app, la barre du bas et le retour restent là. */
export default function StudioDansLApp() {
  const url = (process.env.STUDIO_URL || "https://kwelafe-studio.kwelafe-contact.workers.dev") + "/studio";
  return (
    <>
      <div className="v2-studio-barre">
        <Link href="/nouveau/jeux" aria-label="Retour aux jeux"><IcoV2 n="fleche" t={16} c="currentColor" /> Jeux</Link>
        <strong>Kwélafé Studio</strong>
        <span />
      </div>
      <iframe className="v2-studio-cadre" src={url} title="Kwélafé Studio" allow="fullscreen; autoplay; accelerometer; gyroscope" />
      <BarreBasse ici="/nouveau/jeux" />
    </>
  );
}
