"use client";
import { useEffect, useState } from "react";
import { NOMS_CATEGORIES } from "@/lib/savoirs-contrib";
import { Media } from "./SavoirsPartage";

type C = { id: string; categorie: string; titre: string; texte: string; lieu: string | null; nom: string | null; contact: string | null; statut: string; note: string | null; cree_le: string; fichiers: any[] };

export default function SavoirsAdmin() {
  const [liste, setListe] = useState<C[] | null>(null);
  const [msg, setMsg] = useState("");
  const charger = () => fetch("/api/admin/savoirs").then((r) => r.json()).then((d) => setListe(d.contributions || [])).catch(() => setMsg("Chargement impossible."));
  useEffect(() => { charger(); }, []);
  async function agir(id: string, action: string) {
    let note = "";
    if (action === "refuser") note = prompt("Motif du refus (facultatif, gardé en interne) :") || "";
    const r = await fetch("/api/admin/savoirs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action, note }) });
    setMsg(r.ok ? "Fait." : "Échec."); charger();
  }
  async function supprimer(id: string) {
    if (!confirm("Supprimer définitivement cette contribution et ses fichiers ?")) return;
    const r = await fetch("/api/admin/savoirs", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    setMsg(r.ok ? "Supprimée." : "Échec."); charger();
  }
  const nb = (liste || []).filter((c) => c.statut === "attente").length;
  return (
    <div style={{ maxWidth: 860, margin: "0 auto", padding: "16px 16px 90px" }}>
      <h1>Savoirs péi : contributions</h1>
      <p>{liste === null ? "Chargement…" : `${nb} en attente de relecture.`} Vérifie surtout : droit à l'image, enfants, remèdes dangereux, informations privées, exactitude.</p>
      {msg && <p role="status">{msg}</p>}
      {(liste || []).map((c) => (
        <article key={c.id} style={{ border: "1px solid #ddd3bb", borderLeft: `6px solid ${c.statut === "publie" ? "#1d6a5a" : c.statut === "refuse" ? "#b3402f" : "#c9780a"}`, borderRadius: 12, padding: 12, margin: "12px 0", background: "#fffaf0" }}>
          <small>{c.statut.toUpperCase()} · {NOMS_CATEGORIES[c.categorie] || c.categorie}{c.lieu ? ` · ${c.lieu}` : ""} · {c.cree_le}</small>
          <h3 style={{ margin: "2px 0" }}>{c.titre}</h3>
          <p style={{ whiteSpace: "pre-wrap" }}>{c.texte}</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{c.fichiers.map((f) => <Media key={f.id} f={f} />)}</div>
          <p><small>Par {c.nom || "Anonyme"}{c.contact ? ` · contact privé : ${c.contact}` : ""}{c.note ? ` · note : ${c.note}` : ""}</small></p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {c.statut !== "publie" && <button onClick={() => agir(c.id, "publier")} style={{ minHeight: 44 }}>Publier</button>}
            {c.statut !== "refuse" && <button onClick={() => agir(c.id, "refuser")} style={{ minHeight: 44 }}>Refuser</button>}
            {c.statut !== "attente" && <button onClick={() => agir(c.id, "attente")} style={{ minHeight: 44 }}>Remettre en attente</button>}
            <button onClick={() => supprimer(c.id)} style={{ minHeight: 44 }}>Supprimer</button>
          </div>
        </article>
      ))}
    </div>
  );
}
