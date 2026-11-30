import Link from "next/link";
import { redirect } from "next/navigation";
import { lireSession } from "@/lib/session";
import { client, abonnementActif } from "@/lib/donnees";
import { config } from "@/lib/config";
import { CATALOGUE } from "@/lib/jeux/catalogue";
import { JEUX_3D } from "@/lib/jeux/jeux3d";
import { jeuPublie } from "@/lib/jeux/publies";
import { CATEGORIES_STUDIO } from "@/lib/studio";
import Ico from "@/components/Ico";
import Carrousel from "@/components/Carrousel";
import { ICO_JEU } from "@/lib/jeux/icones";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kwélafé Studio · Les jeux péi" };

type Carte = { id: string; titre: string; accroche: string; fond?: string; image?: string; vignette?: string; lien: string };

/** Retrouve un jeu par son identifiant (« 3d:xxx » pour les jeux 3D). */
function carte(id: string, admin: boolean): Carte | null {
  if (id.startsWith("3d:")) {
    const j = JEUX_3D.find((x) => x.id === id.slice(3));
    if (!j || !(admin || jeuPublie(j.id, true))) return null;
    return { id, titre: j.titre, accroche: j.accroche, fond: j.fond, image: j.image, lien: `/jeux/3d/${j.id}` };
  }
  const j = CATALOGUE.find((x) => x.id === id);
  if (!j || !(admin || jeuPublie(j.id))) return null;
  return { id, titre: j.titre, accroche: j.accroche, fond: j.fond, image: j.image, vignette: j.vignette, lien: `/jeux/${j.id}` };
}

export default async function AccueilStudio() {
  // Hors du mode Studio cette page n'existe pas : les jeux de Kwélafé sont sur /jeux
  if (!config.studio) redirect("/jeux");
  const session = await lireSession();
  let acces = false;
  if (session) {
    if (session.admin || config.demo) acces = true;
    else {
      const c = await client(session);
      acces = abonnementActif(c) || !!c.studio;
    }
  }
  const admin = !!session?.admin;

  return (
    <main className="page">
      <header className="entete entete-jeux">
        <div>
          <div className="sur-titre">Les jeux péi de La Réunion</div>
          <h1>Kwélafé Studio</h1>
        </div>
      </header>

      {!acces && (
        <section className="panneau panneau-couleur" style={{ marginBottom: 24, textAlign: "center" }}>
          <h2>Tous les jeux, 2,99 € par mois</h2>
          <p style={{ margin: "8px 0 16px" }}>Anti-stress, stratégie, quiz en famille et coin des enfants. Des jeux faits à La Réunion, pour La Réunion. Tu peux arrêter quand tu veux, en deux clics. Et pour te faire une idée, essaie gratuitement 2 jeux de ton choix, sans compte.</p>
          <div className="enf-abo-boutons">
            <a className="btn" href={config.studioAbonnementUrl}>Débloquer tous les jeux</a>
            {!session && <a className="btn secondaire" href="/auth/login">J'ai déjà un abonnement</a>}
          </div>
        </section>
      )}

      {CATEGORIES_STUDIO.map((cat) => {
        const cartes = cat.jeux.map((id) => carte(id, admin)).filter((c): c is Carte => !!c);
        if (!cartes.length) return null;
        return (
          <section key={cat.id} id={cat.id} style={{ marginBottom: 28 }}>
            <div className="porte-jeu" style={{ background: cat.couleur, marginBottom: 12 }}>
              <b>{cat.titre}</b><small>{cat.accroche}</small>
            </div>
            <Carrousel libelle={cat.titre}><div className="jeux-rangee">
              {cartes.map((j) => {
                const contenu = (
                  <>
                    <div className="jeu-visuel" style={{ background: j.fond }} aria-hidden>
                      {j.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img className="jeu-photo" src={j.image} alt="" width={720} height={480} loading="lazy" />
                      ) : j.vignette ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`/jeux/fruits/${j.vignette}.webp`} alt="" width={120} height={120} />
                      ) : (
                        <Ico n={ICO_JEU[j.id.replace("3d:", "")] || "jeux"} t={76} className="jeu-ico" />
                      )}
                    </div>
                    {!acces && <span className="jeu-cadenas" aria-hidden><Ico n="cadenas" t={17} /></span>}
                    <div className="jeu-infos">
                      <h3>{j.titre}</h3>
                      <p className="texte-doux">{j.accroche}</p>
                      <span className={"jeu-etiquette" + (acces ? "" : " verrou")}>{acces ? "Jouer" : "Essayer gratuitement"}</span>
                    </div>
                  </>
                );
                return acces
                  ? <Link key={j.id} href={j.lien} className="jeu-carte" aria-label={`${j.titre} : ${j.accroche}`}>{contenu}</Link>
                  : <a key={j.id} href={`/studio/essai/${encodeURIComponent(j.id)}`} className="jeu-carte inactive" aria-label={`${j.titre} : essayer gratuitement`}>{contenu}</a>;
              })}
            </div></Carrousel>
          </section>
        );
      })}

      <section className="panneau" style={{ textAlign: "center", marginBottom: 32 }}>
        <h2>Tu aimes lire ?</h2>
        <p style={{ margin: "8px 0 16px" }}>Découvre la bibliothèque Kwélafé : des centaines de livres sur La Réunion, le créole et le patrimoine.</p>
        <a className="btn secondaire" href={config.kwelafeUrl}>Découvrir Kwélafé</a>
      </section>
    </main>
  );
}
