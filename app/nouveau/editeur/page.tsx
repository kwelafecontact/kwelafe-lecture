import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { sessionAdmin } from "@/lib/admin";
import { lireSession } from "@/lib/session";
import { tousLesLivres } from "@/lib/donnees";
import { urlCouverture } from "@/lib/cf";
import { formatDe } from "@/lib/formats";
import ImportLivre from "@/components/ImportLivre";
import EditionLivre from "@/components/EditionLivre";
import BasculeAdmin from "@/components/BasculeAdmin";
import Entete from "@/components/v2/Entete";
import BarreBasse from "@/components/v2/BarreBasse";

export const dynamic = "force-dynamic";
export const metadata = { title: "Espace éditeur — Kwélafé" };

export default async function EspaceEditeur() {
  const session = await sessionAdmin();
  if (!session) {
    if (!(await lireSession())) redirect("/bienvenue");
    notFound();
  }

  const livres = await tousLesLivres();
  const brouillons = livres.filter((livre) => !livre.publie);
  const publies = livres.filter((livre) => livre.publie);

  const Liste = ({ titres }: { titres: typeof livres }) => (
    <div className="v2-editeur-liste">
      {titres.map((livre) => (
        <article className="v2-editeur-livre" key={livre.id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={urlCouverture(livre.couverture) || "/kwelafe/portes/porte-lire.webp"}
            alt={`Couverture de ${livre.titre}`} width={78} height={105} loading="lazy" />
          <div className="v2-editeur-livre-info">
            <div className="v2-editeur-etiquettes">
              <span>{formatDe(livre) === "interactif" ? "Interactif" : formatDe(livre).toUpperCase()}</span>
              <span className={livre.publie ? "en-ligne" : "brouillon"}>{livre.publie ? "En ligne" : "Brouillon"}</span>
            </div>
            <EditionLivre livre={livre} sousTitre={livre.resume || "Ajouter un résumé"} />
            <div className="v2-editeur-actions">
              <Link href={`/lire/${livre.slug}`}>Prévisualiser</Link>
              <BasculeAdmin id={livre.id} champ="publie" valeur={livre.publie} libelle="Publier" />
            </div>
          </div>
        </article>
      ))}
    </div>
  );

  return (
    <>
      <Entete titre="Espace éditeur" retour="/nouveau/mon-espace" />
      <main className="v2-editeur">
        <p className="v2-editeur-intro">Ajoutez vos livres, vérifiez leur lecture et décidez quand les rendre visibles.</p>
        <nav className="v2-editeur-raccourcis" aria-label="Accès rapides à l’espace éditeur">
          <a href="#ajouter">Ajouter un livre</a>
          <a href="#brouillons">Brouillons ({brouillons.length})</a>
          <a href="#publies">En ligne ({publies.length})</a>
        </nav>

        <section id="ajouter" className="v2-editeur-panneau" aria-labelledby="editeur-ajouter-titre">
          <div className="v2-editeur-section-tete">
            <div><span>Bibliothèque Kwélafé</span><h2 id="editeur-ajouter-titre">Ajouter un livre</h2></div>
            <p>EPUB, PDF ou livre interactif</p>
          </div>
          <ol className="v2-editeur-etapes">
            <li>Choisissez le fichier et sa couverture.</li>
            <li>Reliez les produits de la boutique pour conserver les droits d’accès.</li>
            <li>Prévisualisez le brouillon avant de le publier.</li>
          </ol>
          <ImportLivre />
        </section>

        <section id="brouillons" className="v2-editeur-panneau" aria-labelledby="editeur-brouillons-titre">
          <div className="v2-editeur-section-tete"><div><span>À vérifier</span><h2 id="editeur-brouillons-titre">Brouillons</h2></div><b>{brouillons.length}</b></div>
          {brouillons.length ? <Liste titres={brouillons} /> : <p className="v2-editeur-vide">Aucun brouillon pour le moment.</p>}
        </section>

        <section id="publies" className="v2-editeur-panneau" aria-labelledby="editeur-publies-titre">
          <div className="v2-editeur-section-tete"><div><span>Disponibles dans l’app</span><h2 id="editeur-publies-titre">Livres en ligne</h2></div><b>{publies.length}</b></div>
          {publies.length ? <Liste titres={publies} /> : <p className="v2-editeur-vide">Aucun livre publié pour le moment.</p>}
        </section>
        <Link className="v2-editeur-admin" href="/admin">Administration complète</Link>
      </main>
      <BarreBasse ici="/nouveau/lecture" />
    </>
  );
}
