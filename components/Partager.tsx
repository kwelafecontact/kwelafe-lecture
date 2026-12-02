"use client";
import { useState } from "react";
import Ico from "./Ico";

/** Partage un contenu gratuit (sirandane, mot péi, quiz) sur WhatsApp, Facebook ou ailleurs.
 *  Sur mobile, le partage du téléphone s'ouvre. Sinon le texte est copié. */
export default function Partager({ texte, libelle = "Partager" }: { texte: string; libelle?: string }) {
  const [copie, setCopie] = useState(false);

  async function partager() {
    const t = `${texte}\n\nkwelafeproduction.com`;
    try {
      if (navigator.share) { await navigator.share({ text: t }); return; }
      await navigator.clipboard.writeText(t);
      setCopie(true);
      setTimeout(() => setCopie(false), 2500);
    } catch { /* partage annulé : rien à signaler */ }
  }

  return (
    <button type="button" className="gr-partage" onClick={partager}>
      <Ico n="coeur" t={15} /> {copie ? "Copié !" : libelle}
    </button>
  );
}
