"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

// Panneau des Letchis précieux (page Jeux) : solde, série de jours, missions du jour et bertel du jour.
// Les letchis se gagnent en jouant ; ils ne s'achètent pas. Les chances du bertel sont affichées.
type Mission = { id: string; texte: string; cible: number; valeur: number; fait: boolean; gain: number };
type Etat = {
  actif: true; solde: number; serie: number; meilleureSerie: number; jokers: number; joueAujourdhui: boolean;
  bertelDispo: boolean; bertelChances: { gain: number; chance: number }[];
  missions: Mission[]; bonusMissions: { gain: number; fait: boolean };
  saison?: { titre: string; sousTitre: string; couleur: string; fin: string; points: number; paliers: { cible: number; gain: number; titre?: string; atteint: boolean }[]; prochain: { cible: number; manque: number } | null } | null;
};
type Ouverture = { gain: number; serie: number; jokerGagne?: boolean };

const IMG = "/visuels/letchi-precieux.webp";

export default function PanneauLetchis() {
  const [etat, setEtat] = useState<Etat | null>(null);
  const [secoue, setSecoue] = useState(false);
  const [ouvert, setOuvert] = useState<Ouverture | null>(null);
  const [chances, setChances] = useState(false);

  useEffect(() => {
    fetch("/api/letchis").then((r) => (r.ok ? r.json() : null)).then((j) => { if (j?.actif) setEtat(j); }).catch(() => {});
  }, []);
  if (!etat) return null;

  async function ouvrirBertel() {
    if (secoue) return;
    setSecoue(true);
    const [rep] = await Promise.all([
      fetch("/api/letchis", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "bertel" }) }).then((r) => r.json()).catch(() => null),
      new Promise((ok) => setTimeout(ok, 1100)),
    ]);
    setSecoue(false);
    if (!rep?.actif) return;
    setEtat(rep.etat);
    if (!rep.deja) setOuvert({ gain: rep.gain, serie: rep.serie, jokerGagne: rep.jokerGagne });
  }

  const faites = etat.missions.filter((m) => m.fait).length;
  return (
    <section className="section letchis-panneau" aria-label="Tes letchis précieux">
      <div className="lp-tete">
        <img src={IMG} alt="" width={64} height={64} className="lp-letchi" />
        <div className="lp-solde">
          <b>{etat.solde}</b>
          <span>letchis précieux</span>
        </div>
        <div className="lp-serie" title="Jours de suite où tu as joué">
          <span className="lp-volcan" aria-hidden>🌋</span>
          <b>{etat.serie}</b>
          <span>{etat.serie > 1 ? "jours de suite" : "jour de suite"}</span>
          {etat.jokers > 0 && <small>🌀 {etat.jokers} jour{etat.jokers > 1 ? "s" : ""} cyclone</small>}
        </div>
      </div>

      {etat.saison && (() => {
        const s = etat.saison, max = s.paliers[s.paliers.length - 1].cible;
        const fin = new Date(s.fin + "T12:00:00Z").toLocaleDateString("fr-FR", { day: "numeric", month: "long" });
        return (
          <div className="lp-saison" style={{ ["--teinte" as string]: s.couleur }}>
            <div className="lp-saison-l"><b>{s.titre}</b><small>jusqu&apos;au {fin}</small></div>
            <p>{s.sousTitre} Chaque letchi précieux brisé et chaque nouvelle étoile donnent un point.</p>
            <div className="lp-saison-barre" aria-label={`${s.points} points sur ${max}`}>
              <i style={{ width: `${Math.min(100, (s.points / max) * 100)}%` }} />
              {s.paliers.map((p) => <span key={p.cible} className={p.atteint ? "ok" : ""} style={{ left: `${(p.cible / max) * 100}%` }} title={`${p.cible} points : +${p.gain} letchis${p.titre ? `, titre « ${p.titre} »` : ""}`}>{p.titre ? "👑" : "●"}</span>)}
            </div>
            <small>{s.points} point{s.points > 1 ? "s" : ""}{s.prochain ? ` · encore ${s.prochain.manque} pour le prochain palier` : " · saison terminée en beauté !"}</small>
          </div>
        );
      })()}

      <div className="lp-corps">
        <div className="lp-missions">
          <h3>Missions du jour <small>{faites}/3</small></h3>
          {etat.missions.map((m) => (
            <div key={m.id} className={"lp-m" + (m.fait ? " fait" : "")}>
              <div className="lp-m-l"><span>{m.fait ? "✓ " : ""}{m.texte}</span><b>+{m.gain}</b></div>
              <i style={{ ["--p" as string]: (m.valeur / m.cible).toFixed(3) }} />
            </div>
          ))}
          <p className="lp-bonus">{etat.bonusMissions.fait ? "Les 3 missions sont faites, bravo !" : `Les 3 réussies : +${etat.bonusMissions.gain} en plus`}</p>
          <Link href="/jeux/ile" className="btn lp-jouer lp-album">Mon île : construis ton village péi</Link>
          <Link href="/jeux/album" className="btn lp-jouer lp-album">Mon album péi : débloque tes cartes</Link>
          <Link href="/jeux/tour-ile" className="btn lp-jouer lp-album">Mon tour de l&apos;île : 24 communes à découvrir</Link>
          <Link href="/jeux/ma-kaz" className="btn lp-jouer lp-album">Ma kaz : mes trophées péi</Link>
          <p className="lp-gagner">Chaque niveau a un objectif à étoiles dans <Link href="/jeux/3d/koup-koup">Koup Koup 2 foi</Link>, <Link href="/jeux/3d/koup-kann-v2">Koup Kann</Link> et <Link href="/jeux/marche-des-jus">Le marché des jus</Link>, Memory péi, Rékolt la, M. Edmond Albius, Bichik Rush et Zardin Péi. Tous les 7 jours de suite, le volcan entre en éruption : +25 letchis.</p>
        </div>

        <div className="lp-bertel">
          <button type="button" className={"lp-bertel-btn" + (secoue ? " secoue" : "") + (etat.bertelDispo ? "" : " vide")} onClick={ouvrirBertel} disabled={!etat.bertelDispo || secoue}>
            <img src="/visuels/bertel-letchis.webp" alt="" width={120} height={120} className="lp-panier" />
            <b>{etat.bertelDispo ? "Ouvre ton bertel du jour" : "Bertel ouvert"}</b>
            <small>{etat.bertelDispo ? "Une surprise offerte chaque jour" : "Un nouveau bertel t'attend demain"}</small>
          </button>
          <button type="button" className="lp-chances" onClick={() => setChances(!chances)}>{chances ? "Masquer" : "Que contient le bertel ?"}</button>
          {chances && (
            <ul className="lp-chances-liste">
              {etat.bertelChances.map((c) => <li key={c.gain}><span>{c.gain} letchis</span><span>{c.chance} %</span></li>)}
            </ul>
          )}
        </div>
      </div>

      {ouvert && (
        <div className="lp-revele" role="dialog" aria-label="Ton bertel du jour" onClick={() => setOuvert(null)}>
          <div className="lp-revele-carte" onClick={(e) => e.stopPropagation()}>
            <iframe src="/jeux-3d/commun/letchi.html" title="Letchi précieux" className="lp-revele-3d" />
            <div className="lp-revele-gain">+{ouvert.gain + ouvert.serie}</div>
            <p>{ouvert.gain} letchis dans le bertel{ouvert.serie ? `, et ${ouvert.serie} pour ta série de ${etat.serie} jour${etat.serie > 1 ? "s" : ""}` : ""}.</p>
            {ouvert.jokerGagne && <p>Cadeau : un jour cyclone. Si tu manques un jour, ta série est gardée.</p>}
            <button type="button" className="btn" onClick={() => setOuvert(null)}>Super !</button>
          </div>
        </div>
      )}
    </section>
  );
}
