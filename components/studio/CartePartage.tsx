"use client";
// Carte de résultat à partager : score, badge ou découverte, nom du jeu, identité Kwélafé.
// Rien ne part tout seul : le partage se fait seulement quand on touche le bouton. Le pseudo n'est inclus que si on le coche.
import { useState } from "react";

export type Reussite = { id: string; sorte: "Meilleur score" | "Badge" | "Découverte"; titre: string; detail: string };

export default function CartePartage({ reussites, pseudo }: { reussites: Reussite[]; pseudo: string }) {
  const [i, setI] = useState(0);
  const [avecPseudo, setAvecPseudo] = useState(false);
  const [msg, setMsg] = useState("");
  if (!reussites.length) return <p className="texte-doux">Joue une partie pour avoir une première carte à partager.</p>;
  const r = reussites[Math.min(i, reussites.length - 1)];
  const lien = typeof window !== "undefined" ? `${window.location.origin}/studio` : "";
  const texte = `${avecPseudo && pseudo ? pseudo + " : " : ""}${r.sorte} sur Kwélafé Studio. ${r.titre}. ${r.detail}`.replace(/\s+/g, " ").trim();
  async function partager() {
    try {
      if (navigator.share) { await navigator.share({ title: "Kwélafé Studio", text: texte, url: lien }); setMsg("Partagé."); return; }
      await navigator.clipboard.writeText(`${texte} ${lien}`); setMsg("Texte et lien copiés.");
    } catch { setMsg("Partage annulé."); }
  }
  async function copier() {
    try { await navigator.clipboard.writeText(lien); setMsg("Lien copié."); } catch { setMsg("Copie impossible sur cet appareil."); }
  }
  return (
    <div>
      <label className="sp-champ" htmlFor="sp-choix-carte">Ce que je veux montrer</label>
      <select id="sp-choix-carte" className="sp-saisie" value={i} onChange={(e) => { setI(Number(e.target.value)); setMsg(""); }}>
        {reussites.map((x, k) => <option key={x.id} value={k}>{x.sorte} : {x.titre}</option>)}
      </select>
      <div className="sp-partage" aria-label="Aperçu de la carte">
        <small>{r.sorte}</small><b>{r.titre}</b><span>{r.detail}</span>
        <em>Kwélafé Studio · Les jeux péi</em>
      </div>
      {pseudo && <label className="sp-coche"><input type="checkbox" checked={avecPseudo} onChange={(e) => setAvecPseudo(e.target.checked)} /> Ajouter mon pseudo ({pseudo})</label>}
      <div className="sp-liens">
        <button type="button" className="pastille-jouer" onClick={partager}>Partager</button>
        <button type="button" className="arcade-lien" onClick={copier}>Copier le lien</button>
      </div>
      <p className="sp-etat" role="status">{msg}</p>
    </div>
  );
}
