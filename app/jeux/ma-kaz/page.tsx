import Link from "next/link";
import { redirect } from "next/navigation";
import NavBas from "@/components/NavBas";
import { lireSession } from "@/lib/session";
import { etatLetchis } from "@/lib/letchis";
import { bilanTour } from "@/lib/objectifs";
import { cartesObtenues, THEMES } from "@/lib/album";
import { titresSaisons } from "@/lib/saisons";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ma kaz · Kwélafé" };

type Trophee = { id: string; nom: string; ico: string; valeur: number; unite: string; paliers: [number, number, number]; noms: [string, string, string]; lien?: string };
const RANGS = ["bronze", "argent", "or"] as const;

// « Ma kaz » : la vitrine des trophées péi. Tout se gagne en jouant, rien ne se perd.
export default async function PageMaKaz() {
  const session = await lireSession();
  if (!session) redirect("/");
  if (session.eleve) redirect("/studio");
  const [etat, tour, cartes, titres] = await Promise.all([
    etatLetchis(session), bilanTour(session.cid), cartesObtenues(session), titresSaisons(session.cid).catch(() => []),
  ]);
  const portefeuille = etat.actif ? etat : { meilleureSerie: 0, total: 0 };
  const totalCartes = THEMES.reduce((s, t) => s + t.cartes.length, 0);

  const trophees: Trophee[] = [
    { id: "volcan", nom: "Le volcan des jours", ico: "🌋", valeur: portefeuille.meilleureSerie, unite: "jours de suite (record)", paliers: [3, 7, 30], noms: ["Ti fimé", "Éruption", "Gran volcan"] },
    { id: "etoiles", nom: "Les étoiles", ico: "⭐", valeur: tour.etoiles, unite: "étoiles gagnées", paliers: [10, 50, 120], noms: ["Ti zétoile", "Ciel péi", "Voie lactée"], lien: "/jeux/tour-ile" },
    { id: "tour", nom: "Le tour de l'île", ico: "🗺️", valeur: tour.debloquees, unite: `communes sur ${tour.total}`, paliers: [6, 12, 24], noms: ["L'Est", "Demi-tour", "Tour complet"], lien: "/jeux/tour-ile" },
    { id: "album", nom: "L'album péi", ico: "📒", valeur: cartes.length, unite: `cartes sur ${totalCartes}`, paliers: [3, 9, totalCartes], noms: ["Collectionneur", "Grand album", "Album complet"], lien: "/jeux/album" },
    { id: "letchis", nom: "Les letchis précieux", ico: "💎", valeur: portefeuille.total, unite: "letchis gagnés depuis le début", paliers: [100, 500, 2000], noms: ["Ti panier", "Gran bertel", "Pié d'letchi"] },
  ];

  return (
    <>
      <main className="page ma-kaz">
        <header className="kaz-tete">
          <div className="kaz-toit" aria-hidden />
          <p className="sur-titre">Jeux péi</p>
          <h1>Ma kaz</h1>
          <p>Tes trophées péi. Chacun a trois rangs : bronze, argent et or. Tout se gagne en jouant, et rien ne se perd.</p>
        </header>

        <section className="kaz-mur" aria-label="Mes trophées">
          {trophees.map((t) => {
            const rang = t.paliers.filter((p) => t.valeur >= p).length;
            const prochain = t.paliers[rang];
            const contenu = (
              <>
                <span className={"kaz-medaille" + (rang ? " " + RANGS[rang - 1] : " vide")} aria-hidden>{t.ico}</span>
                <b>{t.nom}</b>
                <span className="kaz-rang">{rang ? `${t.noms[rang - 1]} · ${RANGS[rang - 1]}` : "Pas encore gagné"}</span>
                <small>{t.valeur} {t.unite}</small>
                {prochain != null && <i className="kaz-barre" style={{ ["--p" as string]: Math.min(1, t.valeur / prochain).toFixed(3) }} title={`Prochain rang à ${prochain}`} />}
                {prochain != null ? <small className="kaz-suite">Prochain rang : {t.noms[rang]} à {prochain}</small> : <small className="kaz-suite">Rang maximum, bravo !</small>}
              </>
            );
            return t.lien ? <Link key={t.id} href={t.lien} className="kaz-trophee">{contenu}</Link> : <div key={t.id} className="kaz-trophee">{contenu}</div>;
          })}
        </section>

        <section className="kaz-titres" aria-label="Mes titres de saison">
          <h2>Mes titres de saison</h2>
          {titres.length ? (
            <ul>{titres.map((t) => <li key={t.titre}><b>« {t.titre} »</b> <small>{t.saison}</small></li>)}</ul>
          ) : (
            <p>Chaque mois a sa saison. Atteins le dernier palier pour gagner un titre qui restera ici pour toujours. En décembre : « Gramoun letchi ».</p>
          )}
        </section>
      </main>
      <NavBas />
    </>
  );
}
