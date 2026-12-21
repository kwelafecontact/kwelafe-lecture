import Link from "next/link";
import { redirect } from "next/navigation";
import { lireSession } from "@/lib/session";
import { config } from "@/lib/config";
import { CATEGORIES_STUDIO, JEUX_STUDIO } from "@/lib/studio";
import { jeuStudio, jeuxHorsCategories, jeuxEnCours, VEDETTES_STUDIO, type JeuStudio } from "@/lib/studio-jeu";
import { SCENE_DEFAUT, COULEURS } from "@/lib/v2/scenes";
import Entete from "@/components/v2/Entete";
import { Scene, Bande } from "@/components/v2/Scene";
import CadreV2 from "@/components/studio/CadreV2";
import RepriseV2 from "@/components/studio/RepriseV2";
import BienvenueInstallee from "@/components/studio/BienvenueInstallee";

export const dynamic = "force-dynamic";
export const metadata = { title: "Jeux · Kwélafé Studio" };

const TEINTES = [COULEURS.vert, COULEURS.lagon, COULEURS.prune, COULEURS.ocre];

/** Accueil de Kwélafé Studio (8/12/2026) : même style que la section Jeux de l'app Kwélafé.
 *  La flèche en haut à gauche ramène à l'app Kwélafé. */
export default async function AccueilStudio() {
  // Hors du mode Studio cette page n'existe pas : les jeux de Kwélafé sont sur /jeux
  if (!config.studio) redirect("/jeux");
  const session = await lireSession();
  const admin = !!session?.admin;
  const ouverts = (ids: string[]) => ids.map((id) => jeuStudio(id, admin)).filter((j): j is JeuStudio => !!j && !j.verrouille);
  const vedettes = ouverts(VEDETTES_STUDIO);
  const bientot = JEUX_STUDIO.map((id) => jeuStudio(id, admin)).filter((j): j is JeuStudio => !!j && j.verrouille);
  const total = new Set(CATEGORIES_STUDIO.flatMap((c) => ouverts(c.jeux).map((j) => j.id))).size;
  const une = vedettes[0];
  const enCours = admin ? jeuxEnCours() : [];
  const autres = admin ? jeuxHorsCategories() : [];

  return (
    <CadreV2>
      <Entete titre="Jeux" retour={config.kwelafeUrl} accueil="/studio" monEspace="/studio/profil" portail="Jeux" />
      {!session && <BienvenueInstallee />}

      <div className="v2-bandeau v2-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/kwelafe/bandeaux/bandeau-jeux.webp" alt="" width={820} height={132} />
        <div className="v2-hero-texte"><span>LE PLAISIR DE JOUER</span><strong>Un monde de jeux péi.</strong></div>
      </div>

      {une && (
        <RepriseV2 image={une.image || SCENE_DEFAUT.image} titre={une.titre} href={`/studio/jeu/${une.id}`} sous="Le jeu à la une" />
      )}

      <p style={{ textAlign: "center", fontSize: 13, color: "var(--v2-doux)", margin: "14px 24px 0" }}>
        {total} jeux de La Réunion. Tout est offert.
      </p>

      <div className="v2-scenes v2-anime">
        {CATEGORIES_STUDIO.map((c, i) => {
          const jeux = ouverts(c.jeux);
          if (!jeux.length) return null;
          const image = jeux.find((j) => j.image)?.image || SCENE_DEFAUT.image;
          return <Scene key={c.id} href={`/studio/categorie/${c.id}`} nom={c.titre} image={image} couleur={TEINTES[i % TEINTES.length]} />;
        })}
      </div>

      {vedettes.length > 0 && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>À la une</h2><i /></div>
          <div className="v2-scenes" style={{ margin: "11px 0 0", padding: 0 }}>
            {vedettes.map((j) => (
              <Scene key={j.id} href={`/studio/jeu/${j.id}`} nom={j.titre} image={j.image || SCENE_DEFAUT.image} couleur={COULEURS.ocre} />
            ))}
          </div>
        </section>
      )}

      {session && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>Mon espace</h2><i /></div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 11 }}>
            <Link href="/studio/profil" className="v2-bouton clair" style={{ border: "1px solid var(--v2-bord)" }}>Mon profil</Link>
            <Link href="/studio/carnet" className="v2-bouton clair" style={{ border: "1px solid var(--v2-bord)" }}>Mon carnet de l&apos;île</Link>
            <Link href="/studio/badges" className="v2-bouton clair" style={{ border: "1px solid var(--v2-bord)" }}>Mes badges</Link>
            <Link href="/studio/defis" className="v2-bouton clair" style={{ border: "1px solid var(--v2-bord)" }}>Défis du jour</Link>
            <Link href="/studio/famille" className="v2-bouton clair" style={{ border: "1px solid var(--v2-bord)" }}>Jouer en famille</Link>
          </div>
        </section>
      )}

      {admin && enCours.length > 0 && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>En cours de réalisation</h2><i /></div>
          <p style={{ fontSize: 12.5, color: "var(--v2-doux)", marginTop: 6 }}>Visible seulement en mode éditeur : les jeux pas encore ouverts au public.</p>
          <div className="v2-scenes" style={{ margin: "11px 0 0", padding: 0 }}>
            {enCours.map((j) => (
              <Scene key={`${j.troisD ? "3d" : "2d"}-${j.id}`} href={j.lien} nom={j.titre + (j.troisD ? " (3D)" : "")} image={j.image || SCENE_DEFAUT.image} couleur={COULEURS.indigo} />
            ))}
          </div>
        </section>
      )}

      {admin && autres.length > 0 && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>Tous les autres jeux</h2><i /></div>
          <p style={{ fontSize: 12.5, color: "var(--v2-doux)", marginTop: 6 }}>Visible seulement en mode éditeur : jeux hors catégories, pour les tester.</p>
          <div className="v2-scenes" style={{ margin: "11px 0 0", padding: 0 }}>
            {autres.map((j) => (
              <Scene key={`${j.troisD ? "3d" : "2d"}-${j.id}`} href={j.lien} nom={j.titre + (j.troisD ? " (3D)" : "")} image={j.image || SCENE_DEFAUT.image} couleur={COULEURS.brun} />
            ))}
          </div>
        </section>
      )}

      {bientot.length > 0 && (
        <div className="v2-encadre">
          <h2>Bientôt disponibles</h2>
          <p>{bientot.map((j) => j.titre).join(" · ")}</p>
        </div>
      )}

      <Bande href="/studio/avis" nom="Une idée, un avis ?" sous="Dis-nous quel jeu tu aimerais voir arriver"
        image="/visuels/jeux-famille.webp" couleur={COULEURS.prune} />
      <div className="studio-retour-app"><Bande href={config.kwelafeUrl} externe nom="Retour à l'app Kwélafé" sous="Livres, Apprendre le créole, Coin des enfants"
        image="/kwelafe/bandeaux/bandeau-creole.webp" couleur={COULEURS.vert} /></div>

      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 18, margin: "22px 16px 10px", fontSize: 13.5 }}>
        {session ? (
          <>
            <span style={{ color: "var(--v2-doux)" }}>{admin ? "Connecté en mode éditeur" : session.visiteur ? "Mode visiteur" : "Connecté"}</span>
            {session.visiteur && <a href="/auth/login">Se connecter</a>}
            {admin && <a href="/studio/editeur">Outils de création</a>}
            <a href="/auth/logout">Se déconnecter</a>
          </>
        ) : (
          <>
            <a href="/auth/login">Se connecter</a>
            <a href="/admin-studio">Code éditeur</a>
          </>
        )}
        <Link href="/studio/reglages">Réglages</Link>
      </div>
    </CadreV2>
  );
}
