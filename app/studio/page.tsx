import Link from "next/link";
import { redirect } from "next/navigation";
import { lireSession } from "@/lib/session";
import { client, abonnementActif } from "@/lib/donnees";
import { config } from "@/lib/config";
import { CATEGORIES_STUDIO, JEUX_STUDIO } from "@/lib/studio";
import { jeuStudio, jeuxHorsCategories, VEDETTES_STUDIO, type JeuStudio } from "@/lib/studio-jeu";
import { jeuGratuitDuJour } from "@/lib/studio-defis";
import Ico from "@/components/Ico";
import BoutonReprendre from "@/components/studio/BoutonReprendre";
import RangeeFleches from "@/components/studio/RangeeFleches";
import BienvenueInstallee from "@/components/studio/BienvenueInstallee";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kwélafé Studio · Les jeux péi" };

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
  const jourGratuit = !acces ? jeuStudio(jeuGratuitDuJour(), admin) : null;
  // Jeux pas encore terminés (hors liste des jeux ouverts), une seule fois chacun, réunis dans « Bientôt disponibles »
  const bientot = JEUX_STUDIO.map((id) => jeuStudio(id, admin)).filter((j): j is JeuStudio => !!j && j.verrouille);
  const vedettes = VEDETTES_STUDIO.map((id) => jeuStudio(id, admin)).filter((j): j is JeuStudio => !!j);

  return (
    <main className="page arcade">
      <div className="arcade-marque">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/studio/logo.png" alt="" width={40} height={40} />
        <b>Kwélafé Studio</b>
        <Link href="/studio/reglages" className="arcade-reglages" aria-label="Réglages"><Ico n="reglages" t={20} /> Réglages</Link>
      </div>

      {!session && <BienvenueInstallee />}
      <div className="sp-compte">
        {session ? (
          <>
            <span>{admin ? "Connecté en mode éditeur" : session.visiteur ? "Mode visiteur" : "Connecté"}</span>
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
      </div>

      {session && acces && (
        <nav className="sp-nav" aria-label="Mon espace">
          <Link href="/studio/profil"><Ico n="compte" t={22} /> Mon profil</Link>
          <Link href="/studio/carnet"><Ico n="carte" t={22} /> Mon carnet de l'île</Link>
          <Link href="/studio/badges"><Ico n="trophee" t={22} /> Mes badges</Link>
          <Link href="/studio/defis"><Ico n="etoile" t={22} /> Défis du jour</Link>
          <Link href="/studio/famille"><Ico n="famille" t={22} /> Jouer en famille</Link>
        </nav>
      )}
      {!acces && (
        <nav className="sp-nav" aria-label="Pour commencer">
          <Link href="/studio/profil"><Ico n="compte" t={22} /> Choisis ton avatar</Link>
        </nav>
      )}
      {session && acces && <BoutonReprendre />}

      {jourGratuit && !jourGratuit.verrouille && (
        <section className="jeu-du-jour" aria-label="Le jeu du jour gratuit">
          <div className="jeu-du-jour-img" style={jourGratuit.image ? undefined : { background: jourGratuit.fond }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {jourGratuit.image && <img src={jourGratuit.image} alt="" width={640} height={400} />}
          </div>
          <div className="jeu-du-jour-texte">
            <small>Offert aujourd&apos;hui, sans compte</small>
            <h2>{jourGratuit.titre}</h2>
            <p>Le jeu du jour se joue en entier, gratuitement. Un nouveau jeu chaque jour. Tous les autres jeux s&apos;essaient aussi : un premier niveau, ou trois minutes.</p>
            <a className="pastille-jouer grand" href={session ? jourGratuit.lien : `/auth/visiteur?suite=${encodeURIComponent(jourGratuit.lien)}`}>Jouer gratuitement</a>
          </div>
        </section>
      )}

      <RangeeFleches className="vedettes" label="À la une">
        {vedettes.map((j) => (
          <Link key={j.id} href={`/studio/jeu/${j.id}`} className="vedette">
            {j.image
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={j.image} alt="" width={1280} height={720} />
              : <div className="arcade-fond" style={{ background: j.fond }} />}
            <div className="vedette-texte">
              <small>À la une</small>
              <h2>{j.titre}</h2>
              <p>{j.accroche}</p>
              <span className="pastille-jouer">Découvrir</span>
            </div>
          </Link>
        ))}
      </RangeeFleches>

      {!acces && (
        <section className="arcade-abo">
          <div>
            <h2>Tous les jeux, 2,99 € par mois</h2>
            <p>Anti-stress, stratégie, quiz en famille et coin des enfants. Des jeux faits à La Réunion, pour La Réunion. Tu peux arrêter quand tu veux, en deux clics.</p>
          </div>
          <div className="arcade-abo-boutons">
            <a className="pastille-jouer" href={config.studioAbonnementUrl}>S'abonner</a>
            {!session && <a className="arcade-lien" href="/auth/login">J'ai déjà un abonnement</a>}
          </div>
        </section>
      )}

      {admin && (() => {
        // Jeux en test, réservés aux administrateurs : en haut de l'accueil, jamais montrés aux visiteurs
        const enTest = ["3d:peche-riviere"].map((id) => jeuStudio(id, true)).filter((j): j is JeuStudio => !!j);
        if (!enTest.length) return null;
        return (
          <section id="en-test">
            <div className="arcade-titre-rangee">
              <h2>En test</h2>
              <span className="texte-doux">Visible seulement en mode éditeur : jeux pas encore ouverts au public.</span>
            </div>
            <RangeeFleches className="arcade-rangee" label="En test">
              {enTest.map((j) => (
                <Link key={j.id} href={j.lien} className="carte-arcade" aria-label={`${j.titre} : ${j.accroche}`}>
                  <div className="carte-arcade-img" style={j.image ? undefined : { background: j.fond }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {j.image && <img src={j.image} alt="" width={640} height={400} loading="lazy" />}
                  </div>
                  <h3>{j.titre}</h3>
                  <p>{j.accroche}</p>
                </Link>
              ))}
            </RangeeFleches>
          </section>
        );
      })()}

      {CATEGORIES_STUDIO.map((cat) => {
        // Seuls les jeux terminés figurent dans les catégories : les autres sont dans « Bientôt disponibles »
        const jeux = cat.jeux.map((id) => jeuStudio(id, admin)).filter((j): j is JeuStudio => !!j && !j.verrouille);
        if (!jeux.length) return null;
        return (
          <section key={cat.id} id={cat.id}>
            <div className="arcade-titre-rangee">
              <h2>{cat.titre}</h2>
              <span className="texte-doux">{cat.accroche}</span>
            </div>
            <RangeeFleches className="arcade-rangee" label={cat.titre}>
              {jeux.map((j) => (
                <Link key={j.id} href={`/studio/jeu/${j.id}`} className="carte-arcade" aria-label={`${j.titre} : ${j.accroche}`}>
                  <div className="carte-arcade-img" style={j.image ? undefined : { background: j.fond }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {j.image && <img src={j.image} alt="" width={640} height={400} loading="lazy" />}
                  </div>
                  <h3>{j.titre}</h3>
                  <p>{j.accroche}</p>
                </Link>
              ))}
            </RangeeFleches>
          </section>
        );
      })}

      {bientot.length > 0 && (
        <section id="bientot">
          <div className="arcade-titre-rangee">
            <h2>Bientôt disponibles</h2>
            <span className="texte-doux">Les prochains jeux, en cours de finition.</span>
          </div>
          <RangeeFleches className="arcade-rangee" label="Bientôt disponibles">
            {bientot.map((j) => (
              <div key={j.id} className="carte-arcade verrouille" aria-label={`${j.titre} : bientôt disponible`}>
                <div className="carte-arcade-img" style={j.image ? undefined : { background: j.fond }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {j.image && <img src={j.image} alt="" width={640} height={400} loading="lazy" />}
                  <span className="carte-bientot"><Ico n="cadenas" t={16} /> Bientôt</span>
                </div>
                <h3>{j.titre}</h3>
                <p>Ce jeu est en préparation.</p>
              </div>
            ))}
          </RangeeFleches>
        </section>
      )}

      {admin && (() => {
        const autres = jeuxHorsCategories();
        if (!autres.length) return null;
        return (
          <section id="editeur-tous">
            <div className="arcade-titre-rangee">
              <h2>Tous les autres jeux</h2>
              <span className="texte-doux">Visible seulement en mode éditeur : jeux hors catégories, pour les tester.</span>
            </div>
            <RangeeFleches className="arcade-rangee" label="Tous les autres jeux">
              {autres.map((j) => (
                <Link key={`${j.troisD ? "3d" : "2d"}-${j.id}`} href={j.lien} className="carte-arcade" aria-label={`${j.titre} : ${j.accroche}`}>
                  <div className="carte-arcade-img" style={j.image ? undefined : { background: j.fond }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {j.image && <img src={j.image} alt="" width={640} height={400} loading="lazy" />}
                  </div>
                  <h3>{j.titre}{j.troisD ? " (3D)" : ""}</h3>
                  <p>{j.accroche}</p>
                </Link>
              ))}
            </RangeeFleches>
          </section>
        );
      })()}

      <section className="arcade-abo arcade-lire">
        <div>
          <h2>Tu aimes lire ?</h2>
          <p>Découvre la bibliothèque Kwélafé : des centaines de livres sur La Réunion, le créole et le patrimoine.</p>
        </div>
        <a className="arcade-lien" href={config.kwelafeUrl}>Découvrir Kwélafé</a>
      </section>
    </main>
  );
}
