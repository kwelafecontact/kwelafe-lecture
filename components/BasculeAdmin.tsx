"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function BasculeAdmin({ id, champ, valeur, libelle }: { id: string; champ: string; valeur: boolean; libelle: string }) {
  const [v, setV] = useState(valeur);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState("");
  const router = useRouter();
  async function changer() {
    if (enCours) return;
    const nv = !v;
    setEnCours(true);
    setErreur("");
    try {
      const rep = await fetch("/api/admin/livres", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, champ, valeur: nv }) });
      if (!rep.ok) throw new Error("Modification impossible. Réessayez.");
      setV(nv);
      router.refresh();
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Modification impossible.");
    } finally {
      setEnCours(false);
    }
  }
  return (
    <span>
      <label className="case" style={{ fontSize: 14 }}>
        <input type="checkbox" checked={v} disabled={enCours} onChange={changer} /> {libelle}
      </label>
      {erreur && <small role="alert" className="texte-erreur">{erreur}</small>}
    </span>
  );
}
