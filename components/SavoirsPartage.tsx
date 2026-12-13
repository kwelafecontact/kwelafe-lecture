"use client";
import { useEffect, useRef, useState } from "react";
import { NOMS_CATEGORIES, genreAffiche } from "@/lib/savoirs-contrib";

type Fichier = { id: string; nom: string | null; type: string; genre: string; taille: number };
type Contribution = { id: string; categorie: string; titre: string; texte: string; lieu: string | null; nom: string | null; fichiers: Fichier[] };

/** Affiche un fichier publié : photo, vidéo, son ou lien vers le document. */
export function Media({ f }: { f: Fichier }) {
  const url = `/api/savoirs/fichier/${f.id}`;
  if (f.genre === "image") return <a href={url} target="_blank" rel="noopener"><img src={url} alt={f.nom || "Photo partagée"} loading="lazy" style={{ maxWidth: "100%", maxHeight: 320, borderRadius: 10 }} /></a>;
  if (f.genre === "video") return <video src={url} controls preload="metadata" playsInline style={{ maxWidth: "100%", maxHeight: 320, borderRadius: 10 }} />;
  if (f.genre === "audio") return <audio src={url} controls preload="none" style={{ width: "100%" }} />;
  return <a href={url} target="_blank" rel="noopener">📄 {f.nom || "Document"} ({Math.max(1, Math.round(f.taille / 1024))} Ko)</a>;
}

export default function SavoirsPartage() {
  const [liste, setListe] = useState<Contribution[] | null>(null);
  const [etat, setEtat] = useState<"repos" | "envoi" | "ok">("repos");
  const [erreur, setErreur] = useState("");
  const [cat, setCat] = useState("");
  const formulaire = useRef<HTMLFormElement>(null);

  useEffect(() => {
    fetch("/api/savoirs").then((r) => r.json()).then((d) => setListe(d.contributions || [])).catch(() => setListe([]));
  }, []);

  async function envoyer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErreur("");
    setEtat("envoi");
    try {
      const rep = await fetch("/api/savoirs", { method: "POST", body: new FormData(e.currentTarget) });
      const d = await rep.json().catch(() => ({}));
      if (!rep.ok) { setErreur(d.erreur || "L'envoi a échoué, réessaie."); setEtat("repos"); return; }
      formulaire.current?.reset();
      setEtat("ok");
    } catch {
      setErreur("Connexion impossible. Vérifie ta connexion et réessaie.");
      setEtat("repos");
    }
  }

  const affichees = (liste || []).filter((c) => !cat || c.categorie === cat);
  return (
    <div className="savoirs-partage">
      <style>{`
        .savoirs-partage{max-width:820px;margin:0 auto;padding:16px 16px 90px;color:#2b3a33}
        .savoirs-partage h1{margin:.2em 0}
        .savoirs-partage label{display:block;margin:12px 0 4px;font-weight:600}
        .savoirs-partage input[type=text],.savoirs-partage select,.savoirs-partage textarea{width:100%;font:inherit;padding:10px 12px;border:1px solid #ddd3bb;border-radius:10px;background:#fff;min-height:44px}
        .savoirs-partage textarea{min-height:140px}
        .savoirs-partage .case{display:flex;gap:10px;align-items:flex-start;font-weight:400;margin:10px 0}
        .savoirs-partage .case input{width:24px;height:24px;flex:none;margin-top:2px}
        .savoirs-partage .env{margin-top:16px;min-height:48px;padding:0 22px;border:0;border-radius:12px;background:#1d6a5a;color:#fff;font:inherit;font-weight:700}
        .savoirs-partage .env:disabled{opacity:.6}
        .savoirs-partage .err{background:#fdeaea;color:#7a1f1f;border-radius:10px;padding:10px 12px;margin-top:12px}
        .savoirs-partage .merci{background:#dff0e3;color:#1d5a2f;border-radius:10px;padding:14px;margin:12px 0}
        .savoirs-partage .carte{background:#fffaf0;border:1px solid #ddd3bb;border-radius:12px;padding:12px 14px;margin:10px 0}
        .savoirs-partage .carte small{color:#6b6a5c}
        .savoirs-partage .carte p{white-space:pre-wrap;margin:6px 0}
        .savoirs-partage .medias{display:flex;flex-direction:column;gap:8px;margin-top:8px}
        .savoirs-partage .puces{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
        .savoirs-partage .puces button{min-height:38px;border:1px solid #ddd3bb;border-radius:20px;background:#fff;padding:4px 12px;font:inherit}
        .savoirs-partage .puces button[aria-pressed=true]{background:#1d6a5a;color:#fff}
        .savoirs-partage .piege{position:absolute;left:-9999px;height:0;overflow:hidden}
        .savoirs-partage .aide{color:#6b6a5c;font-size:14px;font-weight:400}
      `}</style>
      <h1>Partage ton savoir</h1>
      <p>Une recette de ta grand-mère, une tisane, un souvenir, une photo ancienne, un document, une vidéo d'une fête ou d'un savoir-faire : ce que tu sais fait partie de la mémoire de l'île. Chaque contribution est relue avant d'être publiée.</p>

      {etat === "ok" ? (
        <div className="merci" role="status">
          <b>Mersi !</b> Ta contribution est bien reçue. Elle sera relue, puis publiée si elle respecte les règles ci-dessous.
          <div><button className="env" type="button" onClick={() => setEtat("repos")}>Partager autre chose</button></div>
        </div>
      ) : (
        <form ref={formulaire} onSubmit={envoyer}>
          <label htmlFor="sv-cat">Catégorie</label>
          <select id="sv-cat" name="categorie" required defaultValue="">
            <option value="" disabled>Choisis…</option>
            {Object.entries(NOMS_CATEGORIES).map(([id, n]) => <option key={id} value={id}>{n}</option>)}
          </select>
          <label htmlFor="sv-titre">Titre</label>
          <input id="sv-titre" type="text" name="titre" maxLength={120} required placeholder="Ex. : La tisane d'ayapana de mamie" />
          <label htmlFor="sv-texte">Ton savoir, ton témoignage</label>
          <textarea id="sv-texte" name="texte" maxLength={5000} required placeholder="Raconte avec tes mots (créole ou français)." />
          <label htmlFor="sv-fichiers">Photos, documents, son, vidéo <span className="aide">(facultatif, 6 fichiers au maximum)</span></label>
          <input id="sv-fichiers" type="file" name="fichiers" multiple accept="image/jpeg,image/png,image/webp,application/pdf,audio/mpeg,audio/mp4,video/mp4,video/quicktime,video/webm" />
          <span className="aide">Photos JPEG, PNG ou WebP (12 Mo), PDF (20 Mo), son MP3 ou M4A (20 Mo), vidéo MP4, MOV ou WebM (40 Mo).</span>
          <label htmlFor="sv-lieu">Commune ou lieu <span className="aide">(facultatif)</span></label>
          <input id="sv-lieu" type="text" name="lieu" maxLength={80} />
          <label htmlFor="sv-nom">Nom ou pseudo à afficher <span className="aide">(facultatif, sinon « Anonyme »)</span></label>
          <input id="sv-nom" type="text" name="nom" maxLength={60} />
          <label htmlFor="sv-contact">Courriel ou téléphone <span className="aide">(facultatif : pour te recontacter, jamais publié)</span></label>
          <input id="sv-contact" type="text" name="contact" maxLength={120} autoComplete="off" />
          <div className="piege" aria-hidden="true"><label>Ne pas remplir<input type="text" name="site" tabIndex={-1} autoComplete="off" /></label></div>
          <label className="case"><input type="checkbox" name="droits" value="1" required /> Je suis l'auteur de ces contenus, ou j'ai le droit de les partager, et j'accepte qu'ils soient publiés sur Kwélafé si l'éditeur les valide.</label>
          <label className="case"><input type="checkbox" name="personnes" value="1" required /> Les personnes reconnaissables sur les photos, sons ou vidéos sont d'accord. Je n'envoie pas de photo d'enfant sans l'accord de ses parents.</label>
          {erreur && <div className="err" role="alert">{erreur}</div>}
          <button className="env" type="submit" disabled={etat === "envoi"}>{etat === "envoi" ? "Envoi en cours… (les vidéos peuvent être longues)" : "Envoyer ma contribution"}</button>
          <p className="aide">Savoir traditionnel ne veut pas dire conseil médical : les remèdes et tisanes partagés sont des témoignages. Ne publie pas d'information privée sur d'autres personnes (adresse, téléphone…).</p>
        </form>
      )}

      <h2 style={{ marginTop: 32 }}>Ce que la communauté a partagé</h2>
      <div className="puces" role="group" aria-label="Catégories">
        <button type="button" aria-pressed={!cat} onClick={() => setCat("")}>Tout</button>
        {Object.entries(NOMS_CATEGORIES).map(([id, n]) => <button type="button" key={id} aria-pressed={cat === id} onClick={() => setCat(id)}>{n}</button>)}
      </div>
      {liste === null && <p>Chargement…</p>}
      {liste !== null && !affichees.length && <p>Pas encore de contribution publiée ici. Sois le premier ou la première à partager.</p>}
      {affichees.map((c) => (
        <article className="carte" key={c.id}>
          <small>{NOMS_CATEGORIES[c.categorie] || c.categorie}{c.lieu ? ` · ${c.lieu}` : ""}</small>
          <h3 style={{ margin: "2px 0" }}>{c.titre}</h3>
          <p>{c.texte}</p>
          {!!c.fichiers.length && <div className="medias">{c.fichiers.map((f) => <Media key={f.id} f={f} />)}</div>}
          <small>Partagé par {c.nom || "Anonyme"}. Témoignage non vérifié.</small>
        </article>
      ))}
    </div>
  );
}
