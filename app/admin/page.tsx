import Link from "next/link";
import MotDuMoisAdmin from "@/components/MotDuMoisAdmin";
import VideosAdmin from "@/components/VideosAdmin";
import { listeVideos } from "@/lib/videos";
import { tous as tousSql } from "@/lib/cf";
import { redirect } from "next/navigation";
import NavBas from "@/components/NavBas";
import ImportLivre from "@/components/ImportLivre";
import ImportLot from "@/components/ImportLot";
import CodesTest from "@/components/CodesTest";
import EtablissementsAdmin from "@/components/EtablissementsAdmin";
import RessourcesAdmin from "@/components/RessourcesAdmin";
import { formatDe } from "@/lib/formats";
import BasculeAdmin from "@/components/BasculeAdmin";
import ListeLivresAdmin from "@/components/ListeLivresAdmin";
import { sessionAdmin } from "@/lib/admin";
import { tous } from "@/lib/cf";
import { UNIVERS } from "@/lib/config";
import { tousLesLivres } from "@/lib/donnees";
import Ico from "@/components/Ico";
import { mesureJeux } from "@/lib/activite";
import { JEUX_3D } from "@/lib/jeux/jeux3d";
import { CATALOGUE } from "@/lib/jeux/catalogue";
import { SQL_PAS_INTERNE } from "@/lib/interne";
import NotifsAdmin from "@/components/NotifsAdmin";
import { notificationsPretes } from "@/lib/notifications";

export const dynamic = "force-dynamic";

export default async function Admin() {
  if (!(await sessionAdmin())) redirect("/");
  const livres = await tousLesLivres();
  const codes = await tous("SELECT * FROM codes_cadeaux ORDER BY cree_le DESC LIMIT 50");
  const ressources = await tous("SELECT id, titre, theme, niveau, type, format FROM ressources ORDER BY cree_le DESC").catch(() => []);
  const etabs = await tous("SELECT e.*, (SELECT COUNT(*) FROM groupes g WHERE g.etab_id = e.id) AS nb FROM etablissements e ORDER BY e.cree_le DESC").catch(() => []);
  const codesTest = await tous("SELECT empreinte, nom, fin, revoque, dernier_usage, apercu FROM codes_test ORDER BY cree_le DESC LIMIT 100").catch(() => []);

  // Rappel du jour : combien d'appareils l'ont accepté
  const abonnesNotif = (await tous<{ n: number }>("SELECT COUNT(*) AS n FROM notif_abos").catch(() => []))[0]?.n ?? 0;
  const notifsPretes = notificationsPretes();

  // Tableau de bord : fréquentation réelle, sans traqueur extérieur
  const un = async <T,>(sql: string): Promise<T | null> => ((await tousSql<T>(sql).catch(() => [])) || [])[0] ?? null;
  const il_y_a = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
  const jeux = await mesureJeux().catch(() => null);
  const nomJeu = (id: string) => JEUX_3D.find((j) => j.id === id)?.titre || CATALOGUE.find((j) => j.id === id)?.titre || id;
  const mesure = {
    installations: (await un<{ n: number }>("SELECT COUNT(*) AS n FROM installations"))?.n ?? 0,
    installations7: (await un<{ n: number }>(`SELECT COUNT(*) AS n FROM installations WHERE premiere_fois >= '${il_y_a(7)}'`))?.n ?? 0,
    plateformes: await tousSql<{ plateforme: string; n: number }>("SELECT plateforme, COUNT(*) AS n FROM installations GROUP BY plateforme ORDER BY n DESC").catch(() => []),
    passages7: (await un<{ n: number }>(`SELECT COALESCE(SUM(appareils), 0) AS n FROM passages_jour WHERE jour >= '${il_y_a(7)}'`))?.n ?? 0,
    passagesJour: await tousSql<{ jour: string; mode: string; appareils: number }>(`SELECT jour, mode, appareils FROM passages_jour WHERE jour >= '${il_y_a(14)}' ORDER BY jour DESC`).catch(() => []),
    comptes: (await un<{ n: number }>("SELECT COUNT(*) AS n FROM clients"))?.n ?? 0,
    abonnes: (await un<{ n: number }>("SELECT COUNT(*) AS n FROM clients WHERE abonne = 1"))?.n ?? 0,
    lecteurs: (await un<{ n: number }>("SELECT COUNT(DISTINCT client_id) AS n FROM progression"))?.n ?? 0,
  };

  // L'entonnoir de lecture, sans nos propres essais. Les comptes de l'équipe, les codes de test
  // et les démonstrations d'école sont écartés : sinon on confond nos essais avec de vrais lecteurs.
  const entonnoir = {
    ouvert: (await un<{ n: number }>(`SELECT COUNT(DISTINCT client_id) AS n FROM lectures_extrait WHERE interne = 0`))?.n ?? 0,
    finExtrait: (await un<{ n: number }>(`SELECT COUNT(DISTINCT client_id) AS n FROM lectures_extrait WHERE interne = 0 AND fin = 1`))?.n ?? 0,
    sansCompte: (await un<{ n: number }>(`SELECT COUNT(DISTINCT client_id) AS n FROM lectures_extrait WHERE interne = 0 AND visiteur = 1`))?.n ?? 0,
    lecteursVrais: (await un<{ n: number }>(`SELECT COUNT(DISTINCT p.client_id) AS n FROM progression p JOIN clients c ON c.id = p.client_id WHERE ${SQL_PAS_INTERNE}`))?.n ?? 0,
    finis: (await un<{ n: number }>(`SELECT COUNT(*) AS n FROM progression p JOIN clients c ON c.id = p.client_id WHERE p.termine = 1 AND ${SQL_PAS_INTERNE}`))?.n ?? 0,
    parLivre: await tousSql<{ livre_id: string; titre: string; ouvertures: number; aufond: number; pages: number; offertes: number }>(
      `SELECT e.livre_id, COALESCE(l.titre, e.livre_id) AS titre, COUNT(*) AS ouvertures,
              SUM(e.fin) AS aufond, MAX(e.pages) AS pages, MAX(e.pages_offertes) AS offertes
         FROM lectures_extrait e LEFT JOIN livres l ON l.id = e.livre_id
        WHERE e.interne = 0 GROUP BY e.livre_id ORDER BY ouvertures DESC LIMIT 10`).catch(() => []),
  };

  const videos = await listeVideos();
  const motDuMois = (await tousSql<{ valeur: string }>("SELECT valeur FROM reglages WHERE cle = 'mot_du_mois'").catch(() => []))[0]?.valeur || "";
  return (
    <>
      <main className="page">
        <header className="entete"><h1>Espace éditeur</h1></header>

        <nav className="sommaire-admin" aria-label="Sommaire">
          <a href="#mes-livres">📚 Mes livres</a><a href="#importer">📥 Importer</a><a href="#etabs">🏫 Établissements</a><a href="#ressources">🗂️ Ressources</a><a href="/admin/savoirs">🌿 Savoirs péi</a><a href="#codes">🔑 Codes</a>
        </nav>

        <section className="panneau" id="tableau-de-bord">
          <h2><Ico n="loupe" t={22} /> Où en est l'app</h2>
          <div className="tb-stats">
            <div><b>{mesure.passages7}</b><span>passages sur 7 jours</span></div>
            <div><b>{mesure.installations}</b><span>appareils où l'app est installée</span></div>
            <div><b>{mesure.comptes}</b><span>personnes connectées</span></div>
            <div><b>{mesure.abonnes}</b><span>abonnés</span></div>
            <div><b>{entonnoir.lecteursVrais}</b><span>ont ouvert un livre (hors nous)</span></div>
            <div><b>{mesure.installations7}</b><span>installations cette semaine</span></div>
          </div>
          {mesure.plateformes.length > 0 && (
            <p className="texte-doux" style={{ marginTop: 10 }}>
              Installée sur {mesure.plateformes.map((p) => `${p.n} ${p.plateforme}`).join(", ")}.
            </p>
          )}
          {mesure.passagesJour.length > 0 && (
            <table className="tb-jours">
              <thead><tr><th>Jour</th><th>Depuis l'app</th><th>Dans le navigateur</th></tr></thead>
              <tbody>
                {[...new Set(mesure.passagesJour.map((p) => p.jour))].map((j) => (
                  <tr key={j}>
                    <td>{j.slice(8, 10)}/{j.slice(5, 7)}</td>
                    <td>{mesure.passagesJour.find((p) => p.jour === j && p.mode === "app")?.appareils ?? 0}</td>
                    <td>{mesure.passagesJour.find((p) => p.jour === j && p.mode === "navigateur")?.appareils ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="texte-doux" style={{ marginTop: 10, fontSize: 13 }}>
            Un appareil compte une fois par jour. Sur iPhone et iPad, Safari ne prévient pas d'une installation : elle apparaît au premier lancement depuis l'écran d'accueil.
          </p>
        </section>

        <section className="panneau">
          <h2><Ico n="lire" t={22} /> Qui lit vraiment</h2>
          <p className="texte-doux" style={{ marginTop: 0 }}>
            Nos propres comptes, les codes de test et les démonstrations d'école sont retirés de ces chiffres.
          </p>
          <div className="tb-stats">
            <div><b>{entonnoir.ouvert}</b><span>ont ouvert un extrait</span></div>
            <div><b>{entonnoir.finExtrait}</b><span>sont allés au bout de l'extrait</span></div>
            <div><b>{entonnoir.sansCompte}</b><span>dont sans compte</span></div>
            <div><b>{entonnoir.lecteursVrais}</b><span>ont ouvert un livre entier</span></div>
            <div><b>{entonnoir.finis}</b><span>livres terminés</span></div>
            <div><b>{mesure.abonnes}</b><span>abonnés</span></div>
          </div>
          {entonnoir.parLivre.length > 0 ? (
            <table className="tb-jours" style={{ marginTop: 14 }}>
              <thead><tr><th>Livre</th><th>Extraits ouverts</th><th>Lus jusqu'au bout</th><th>Page la plus loin</th></tr></thead>
              <tbody>
                {entonnoir.parLivre.map((l) => (
                  <tr key={l.livre_id}>
                    <td>{l.titre.length > 42 ? l.titre.slice(0, 42) + "…" : l.titre}</td>
                    <td>{l.ouvertures}</td>
                    <td>{l.aufond}</td>
                    <td>{l.pages} sur {l.offertes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="texte-doux" style={{ marginTop: 12, fontSize: 13 }}>
              Aucun extrait ouvert depuis que la mesure existe (2 décembre 2026). Avant cette date, le lecteur n'enregistrait rien pour les extraits : c'est pour cela qu'on ne savait pas où les visiteurs s'arrêtaient.
            </p>
          )}
        </section>

        {jeux && (
          <section className="panneau" id="mesure-jeux">
            <h2>🎮 Les jeux : est-ce que les joueurs reviennent ?</h2>
            <div className="tb-stats">
              <div><b>{jeux.joueursJour}</b><span>joueurs aujourd'hui</span></div>
              <div><b>{jeux.joueurs7}</b><span>joueurs sur 7 jours</span></div>
              <div><b>{jeux.parties7}</b><span>parties sur 7 jours</span></div>
              <div><b>{jeux.partiesParVisite}</b><span>parties par joueur et par jour</span></div>
              <div><b>{jeux.j1.pct === null ? "…" : `${jeux.j1.pct} %`}</b><span>reviennent le lendemain{jeux.j1.total ? ` (sur ${jeux.j1.total})` : ""}</span></div>
              <div><b>{jeux.j7.pct === null ? "…" : `${jeux.j7.pct} %`}</b><span>reviennent 7 jours après{jeux.j7.total ? ` (sur ${jeux.j7.total})` : ""}</span></div>
            </div>
            {jeux.parJeu.length > 0 && (
              <table className="tb-jours">
                <thead><tr><th>Jeu (7 jours)</th><th>Parties</th><th>Joueurs</th></tr></thead>
                <tbody>{jeux.parJeu.map((j) => <tr key={j.jeu}><td>{nomJeu(j.jeu)}</td><td>{j.parties}</td><td>{j.joueurs}</td></tr>)}</tbody>
              </table>
            )}
            {jeux.parJour.length > 0 && (
              <table className="tb-jours">
                <thead><tr><th>Jour</th><th>Joueurs</th><th>Parties</th></tr></thead>
                <tbody>{jeux.parJour.map((j) => <tr key={j.jour}><td>{j.jour.slice(8, 10)}/{j.jour.slice(5, 7)}</td><td>{j.joueurs}</td><td>{j.parties}</td></tr>)}</tbody>
              </table>
            )}
            <p className="texte-doux" style={{ marginTop: 10, fontSize: 13 }}>
              Comptage depuis le 29/11/2026. Le retour au lendemain se lit après 2 jours, le retour à 7 jours après une semaine. Repère courant pour un jeu mobile : 30 à 40 % le lendemain, 10 à 15 % à 7 jours.
            </p>
          </section>
        )}

        <section className="panneau" id="voix">
          <h2><Ico n="bulles" t={22} /> Le studio des voix</h2>
          <p className="texte-doux">Enregistrer les mots et les phrases de l'app avec de vraies voix :
          le créole d'un côté, le français de l'autre.</p>
          <Link className="btn" href="/compte/voix">Ouvrir le studio</Link>
        </section>

        <section className="panneau" id="notifications">
          <h2><Ico n="cloche" t={22} /> Le rappel du jour</h2>
          <NotifsAdmin abonnes={abonnesNotif} prete={notifsPretes} />
        </section>

        <section className="panneau" id="mot-du-mois">
          <h2>💬 Le mot du mois (affiché en haut de l'accueil)</h2>
          <MotDuMoisAdmin valeur={motDuMois} />
        </section>

        <section className="panneau" id="videos">
          <h2>🎬 Découvrir La Réunion : les vidéos</h2>
          <VideosAdmin videos={videos} />
        </section>

        <section className="panneau" id="mes-livres">
          <h2>Mes livres ({livres.filter((l) => l.publie).length} en ligne)</h2>
          <p className="texte-doux" style={{ marginTop: 0 }}>Choisis un format. Clique sur un titre pour modifier le titre, le résumé, l&apos;univers ou la fiche boutique.</p>
          <ListeLivresAdmin livres={livres.map((l) => ({ id: l.id, slug: l.slug, titre: l.titre, resume: l.resume, univers: l.univers, shopify_product_id: l.shopify_product_id, url_boutique: l.url_boutique, publie: !!l.publie, inclus_abonnement: !!l.inclus_abonnement, mystere_du_mois: !!l.mystere_du_mois, gratuit: !!l.gratuit, format: formatDe(l) === "pdf" ? "pdf" : formatDe(l) === "interactif" ? "interactif" : l.type === "epub_interactif" ? "anime" : "epub", cree_le: l.cree_le }))} />
        </section>

        <details className="panneau replie" id="importer">
          <summary><h2>📥 Importer toute la bibliothèque</h2></summary>
          <ImportLot dejaImportes={livres.map((l) => `${formatDe(l)}|${l.titre}`)} produitsImportes={livres.map((l) => `${formatDe(l)}|${l.shopify_product_id || ""}`)} />
        </details>

        <details className="panneau replie">
          <summary><h2>➕ Ajouter un seul livre</h2></summary>
          <ImportLivre />
        </details>


        <section className="panneau" id="etabs">
          <h2>Écoles, médiathèques et collectivités</h2>
          <EtablissementsAdmin etabs={etabs as any} />
        </section>

        <section className="panneau" id="ressources">
          <h2>📚 Ressources pédagogiques (fiches et cours pour les enseignants)</h2>
          <RessourcesAdmin liste={ressources as any} />
        </section>

        <section className="panneau" id="codes">
          <h2>Accès test pour l'équipe</h2>
          <CodesTest codes={codesTest as any} />
        </section>

        <section className="panneau">
          <h2>Codes cadeaux</h2>
          <table className="tableau">
            <tbody>
              {(codes || []).map((c: any) => (
                <tr key={c.code}>
                  <td><b>{c.code}</b></td>
                  <td>{c.duree_mois} mois</td>
                  <td className="texte-doux">{c.acheteur_email || "—"}</td>
                  <td>{c.utilise_le ? "Activé" : "Libre"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!codes?.length && <p className="texte-doux">Les codes apparaîtront ici après chaque achat d'un cadeau.</p>}
        </section>
      </main>
      <NavBas />
    </>
  );
}
