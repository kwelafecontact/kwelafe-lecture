import { redirect } from "next/navigation";
import NavBas from "@/components/NavBas";
import MonIle from "@/components/MonIle";
import { lireSession } from "@/lib/session";
import { etatIle } from "@/lib/ile";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mon île · Kwélafé" };

export default async function PageIle() {
  const session = await lireSession();
  if (!session) redirect("/");
  if (session.eleve) redirect("/jeux");
  const etat = await etatIle(session);
  if (!etat.actif) redirect("/jeux");
  return (
    <>
      <main className="page">
        <MonIle depart={etat} />
      </main>
      <NavBas />
    </>
  );
}
