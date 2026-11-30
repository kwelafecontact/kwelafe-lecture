"use client";
// Administration du rappel du jour : voir combien d'appareils le reçoivent et faire un essai.
import { useState } from "react";

export default function NotifsAdmin({ abonnes, prete }: { abonnes: number; prete: boolean }) {
  const [bilan, setBilan] = useState("");
  const [occupe, setOccupe] = useState(false);
  async function envoyer() {
    setOccupe(true);
    const r = await fetch("/api/notifications/envoyer", { method: "POST" }).then((x) => x.json()).catch(() => null);
    setBilan(r?.ok ? `Envoyé à ${r.envoyes} appareil(s) sur ${r.total}. ${r.retires} retiré(s), ${r.erreurs} erreur(s). Message : « ${r.titre} »` : `Échec : ${r?.erreur || "erreur inconnue"}`);
    setOccupe(false);
  }
  return (
    <div>
      <p className="texte-doux">{abonnes} appareil{abonnes > 1 ? "s" : ""} reçoi{abonnes > 1 ? "vent" : "t"} le rappel du jour.
        {!prete && " Les clés VAPID ne sont pas encore posées : l'interrupteur reste caché dans les réglages."}</p>
      <button className="btn secondaire" onClick={envoyer} disabled={occupe || !prete}>
        {occupe ? "Envoi…" : "Envoyer le rappel maintenant"}
      </button>
      {bilan && <p className="texte-doux">{bilan}</p>}
    </div>
  );
}
