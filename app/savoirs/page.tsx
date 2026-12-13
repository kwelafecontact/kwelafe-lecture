import Link from "next/link";
import SavoirsPartage from "@/components/SavoirsPartage";

export const metadata = { title: "Savoirs péi : partage ton savoir · Kwélafé" };

export default function Savoirs() {
  return (
    <main className="page">
      <Link href="/" className="lien">← Retour à l'application</Link>
      <SavoirsPartage />
    </main>
  );
}
