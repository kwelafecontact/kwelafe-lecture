import { redirect } from "next/navigation";
import Link from "next/link";
import { sessionAdmin } from "@/lib/admin";
import SavoirsAdmin from "@/components/SavoirsAdmin";

export const dynamic = "force-dynamic";

export default async function AdminSavoirs() {
  if (!(await sessionAdmin())) redirect("/");
  return (
    <main className="page">
      <Link href="/admin" className="lien">← Espace éditeur</Link>
      <SavoirsAdmin />
    </main>
  );
}
