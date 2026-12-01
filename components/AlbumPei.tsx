"use client";
import Link from "next/link";
import { useState } from "react";
import type { Theme, Carte } from "@/lib/album";

// L'album péi : des cartes à débloquer avec les letchis précieux gagnés en jouant.
// Chaque carte raconte un fait vérifié et renvoie vers un livre Kwélafé.
const IMG_LETCHI = "/visuels/letchi-precieux.webp";
const image = (id: string) => `/album/${id}.webp`;

type Ouverte = { carte: Carte; theme: Theme; neuve: boolean };

export default function AlbumPei({ themes, obtenuesDepart, soldeDepart, prix, bonusTheme }: {
  themes: Theme[]; obtenuesDepart: string[]; soldeDepart: number; prix: number; bonusTheme: number;
}) {
  const [obtenues, setObtenues] = useState<string[]>(obtenuesDepart);
  const [solde, setSolde] = useState(soldeDepart);
  const [enCours, setEnCours] = useState<string | null>(null);
  const [ouverte, setOuverte] = useState<Ouverte | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const total = themes.reduce((n, t) => n + t.cartes.length, 0);

  async function debloquer(theme: Theme, carte: Carte) {
    if (enCours || solde < prix) return;
    setEnCours(carte.id); setMessage(null);
    const [rep] = await Promise.all([
      fetch("/api/album", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ carte: carte.id }) }).then((r) => r.json()).catch(() => null),
      new Promise((ok) => setTimeout(ok, 700)),
    ]);
    setEnCours(null);
    if (!rep?.ok) {
      setMessage(rep?.raison === "solde" ? "Il te manque quelques letchis : une petite partie et c'est bon !" : "La carte n'a pas pu s'ouvrir. Réessaie dans un instant.");
      return;
    }
    setObtenues(rep.obtenues); setSolde(rep.solde);
    setOuverte({ carte, theme, neuve: true });
    if (rep.themeComplet) setMessage(`Thème « ${rep.themeComplet} » complet ! +${rep.bonus} letchis offerts.`);
  }

  return (
    <div className="album">
      <header className="album-tete">
        <div>
          <div className="sur-titre">Collection</div>
          <h1>Mon album péi</h1>
          <p>{obtenues.length} carte{obtenues.length > 1 ? "s" : ""} sur {total} · un thème complet rapporte {bonusTheme} letchis</p>
        </div>
        <div className="album-solde" aria-label={`${solde} letchis précieux`}>
          <img src={IMG_LETCHI} alt="" width={52} height={52} />
          <b>{solde}</b>
        </div>
        <div className="album-barre" aria-hidden><i style={{ width: `${(obtenues.length / total) * 100}%` }} /></div>
      </header>

      {message && <p className="album-message" role="status">{message}</p>}

      {themes.map((t) => {
        const nb = t.cartes.filter((c) => obtenues.includes(c.id)).length;
        return (
          <section key={t.id} className="album-theme" style={{ ["--teinte" as string]: t.couleur }}>
            <h2>{t.titre} <small>{nb === t.cartes.length ? "Complet ✓" : `${nb}/${t.cartes.length}`}</small></h2>
            <div className="album-grille">
              {t.cartes.map((c) => {
                const a = obtenues.includes(c.id);
                return a ? (
                  <button key={c.id} type="button" className={"album-carte ouverte" + (ouverte?.neuve && ouverte.carte.id === c.id ? " neuve" : "")} onClick={() => setOuverte({ carte: c, theme: t, neuve: false })}>
                    <img src={image(c.id)} alt="" loading="lazy" />
                    <span>{c.nom}</span>
                  </button>
                ) : (
                  <button key={c.id} type="button" className={"album-carte fermee" + (enCours === c.id ? " tourne" : "")} disabled={solde < prix || !!enCours} onClick={() => debloquer(t, c)}
                    aria-label={`Débloquer ${c.nom} pour ${prix} letchis`}>
                    <img src={image(c.id)} alt="" loading="lazy" />
                    <span className="album-prix"><img src={IMG_LETCHI} alt="" width={22} height={22} />{prix}</span>
                    <small>{solde < prix ? `Encore ${prix - solde}` : "Débloquer"}</small>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}

      <p className="album-pied">Les letchis se gagnent en jouant à <Link href="/jeux/3d/koup-koup">Koup Koup 2 foi</Link>, <Link href="/jeux/3d/koup-kann-v2">Koup Kann</Link>, <Link href="/jeux/3d/zardin-pei">Zardin Péi</Link> et <Link href="/jeux/3d/mariaz-la-vanille-v2">M. Edmond Albius</Link>, avec les missions du jour et le bertel.</p>

      {ouverte && (
        <div className="album-fiche-fond" role="dialog" aria-label={ouverte.carte.nom} onClick={() => setOuverte(null)}>
          <article className={"album-fiche" + (ouverte.neuve ? " neuve" : "")} style={{ ["--teinte" as string]: ouverte.theme.couleur }} onClick={(e) => e.stopPropagation()}>
            {ouverte.neuve && <div className="album-neuve">Nouvelle carte !</div>}
            <img src={image(ouverte.carte.id)} alt={ouverte.carte.nom} />
            <div className="album-fiche-texte">
              <div className="sur-titre">{ouverte.theme.titre}</div>
              <h3>{ouverte.carte.nom}</h3>
              <p className="album-ou-te-kone">Ou té koné sa ?</p>
              <p>{ouverte.carte.fait}</p>
              <p className="album-sources">Sources : {ouverte.carte.sources.join(" ; ")}</p>
              <a className="btn" href={`https://kwelafeproduction.com/search?q=${encodeURIComponent(ouverte.theme.livre.recherche)}`} target="_blank" rel="noopener">
                En savoir plus : « {ouverte.theme.livre.titre} »
              </a>
              <button type="button" className="btn secondaire" onClick={() => setOuverte(null)}>Fermer</button>
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
