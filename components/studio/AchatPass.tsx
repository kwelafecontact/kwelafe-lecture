"use client";
// L'achat du Pass : un adulte répond, coche l'accord, puis paie sur la boutique. Pas de minuteur, rien qui presse.
import { useCallback, useEffect, useRef, useState } from "react";

export default function AchatPass({ prix, connecte, apercu }: { prix: string; connecte: boolean; apercu: boolean }) {
  const [q, setQ] = useState<[number, number] | null>(null); // tirée après l'affichage, pour que serveur et navigateur soient d'accord
  const [rep, setRep] = useState("");
  const [accord, setAccord] = useState(false);
  const [parti, setParti] = useState(false);
  const [message, setMessage] = useState("");
  const occupe = useRef(false);
  useEffect(() => setQ([6 + Math.floor(Math.random() * 4), 6 + Math.floor(Math.random() * 4)]), []);
  const adulte = !!q && Number(rep) === q[0] * q[1];

  const verifier = useCallback(async (clic: boolean) => {
    if (occupe.current) return;
    occupe.current = true;
    if (clic) setMessage("Je vérifie ton paiement…");
    try {
      const r = await fetch("/api/studio/pass", { method: clic ? "POST" : "GET", cache: "no-store" });
      if ((await r.json()).pass) { location.reload(); return; }
      if (clic) setMessage("Le paiement n'est pas encore arrivé. Attends une minute, puis réessaie.");
    } catch { if (clic) setMessage("Pas de connexion. Réessaie dans un instant."); }
    occupe.current = false;
  }, []);
  // De retour de la boutique : on regarde tout seul si le Pass est ouvert
  useEffect(() => {
    if (!parti) return;
    const vu = () => { if (document.visibilityState === "visible") verifier(false); };
    document.addEventListener("visibilitychange", vu);
    return () => document.removeEventListener("visibilitychange", vu);
  }, [parti, verifier]);

  if (!connecte && !apercu) return (
    <div className="sv3-achat">
      <h2>Demande à un adulte</h2>
      <p>Il se connecte avec son e-mail, comme sur la boutique Kwélafé. Le Pass reste sur ce compte, sur tous tes appareils.</p>
      <a className="sv3-go nuit" href="/auth/login?suite=/studio/pass">Me connecter</a>
    </div>
  );
  return (
    <form className="sv3-achat" action="/api/studio/acheter" method="post" target="_blank"
      onSubmit={(e) => { if (apercu) { e.preventDefault(); setMessage("Aperçu : la vente est fermée, rien n'est débité."); } else setParti(true); }}>
      <h2>Demande à un adulte</h2>
      <label className="calcul"><span>{q ? `${q[0]} × ${q[1]} =` : "\u00a0"}</span>
        <input inputMode="numeric" autoComplete="off" value={rep} onChange={(e) => setRep(e.target.value.replace(/\D/g, "").slice(0, 3))} aria-label="Réponse au calcul" />
      </label>
      <label className="accord"><input type="checkbox" name="accord" value="1" checked={accord} onChange={(e) => setAccord(e.target.checked)} />
        <span>Je veux jouer tout de suite et je renonce à mon délai de rétractation de 14 jours.</span></label>
      <button className="sv3-go nuit" disabled={!adulte || !accord}>Aller au paiement · {prix}</button>
      <p>Le paiement se fait sur la boutique Kwélafé.</p>
      {parti && <button type="button" className="lien" onClick={() => verifier(true)}>J&apos;ai payé, ouvrir mes jeux</button>}
      <p role="status" className="etat">{message}</p>
    </form>
  );
}
