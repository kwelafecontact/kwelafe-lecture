"use client";
import { useState } from "react";

const TYPES = [
  { id: "idee", titre: "Une idée pour améliorer" },
  { id: "jeu", titre: "Un jeu que j'aimerais" },
  { id: "probleme", titre: "Un problème" },
  { id: "bravo", titre: "Un compliment" },
];

export default function FormAvis() {
  const [type, setType] = useState("");
  const [note, setNote] = useState(0);
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [piege, setPiege] = useState("");
  const [etat, setEtat] = useState<"saisie" | "envoi" | "fait">("saisie");
  const [erreur, setErreur] = useState("");

  async function envoyer(e: React.FormEvent) {
    e.preventDefault();
    setErreur("");
    if (!type) { setErreur("Choisis d'abord un thème."); return; }
    if (message.trim().length < 5) { setErreur("Écris quelques mots pour nous expliquer."); return; }
    setEtat("envoi");
    try {
      const r = await fetch("/api/studio/avis", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type, note, message, contact, site: piege }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erreur || "Envoi impossible pour le moment.");
      setEtat("fait");
    } catch (x) {
      setErreur(x instanceof Error ? x.message : "Envoi impossible pour le moment.");
      setEtat("saisie");
    }
  }

  if (etat === "fait") {
    return (
      <div className="avis-merci" role="status">
        <h2>Merci beaucoup !</h2>
        <p>Ton message nous est bien parvenu. Il nous aide à améliorer les jeux et à choisir ceux que nous créons ensuite.</p>
      </div>
    );
  }
  return (
    <form className="avis-form" onSubmit={envoyer} noValidate>
      <fieldset>
        <legend>De quoi veux-tu parler ?</legend>
        {TYPES.map((t) => (
          <button key={t.id} type="button" className="avis-type" aria-pressed={type === t.id} onClick={() => setType(t.id)}>{t.titre}</button>
        ))}
      </fieldset>
      <div>
        <b>Ta note (facultatif)</b>
        <div className="avis-etoiles" role="group" aria-label="Note de 1 à 5 étoiles">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-pressed={note >= n} aria-label={`${n} étoile${n > 1 ? "s" : ""}`} onClick={() => setNote(note === n ? 0 : n)}>★</button>
          ))}
        </div>
      </div>
      <label>
        Ton message
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000} placeholder="Dis-nous ce qui te plaît, ce qu'on pourrait changer, le jeu que tu aimerais voir arriver…" />
      </label>
      <label>
        Ton prénom ou ton e-mail (facultatif, seulement si tu veux une réponse)
        <input type="text" value={contact} onChange={(e) => setContact(e.target.value)} maxLength={120} autoComplete="off" />
      </label>
      <div className="avis-piege" aria-hidden="true"><label>Site<input type="text" tabIndex={-1} autoComplete="off" value={piege} onChange={(e) => setPiege(e.target.value)} /></label></div>
      {erreur && <p className="avis-erreur" role="alert">{erreur}</p>}
      <button type="submit" className="pastille-jouer grand" disabled={etat === "envoi"}>{etat === "envoi" ? "Envoi…" : "Envoyer mon avis"}</button>
    </form>
  );
}
