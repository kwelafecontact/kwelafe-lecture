import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { lireSession } from "@/lib/session";
import { client, abonnementActif } from "@/lib/donnees";
import { config } from "@/lib/config";
import { ficheStudio, ficheParDefaut, imageStudio, aCaptures } from "@/lib/studio-fiches";
import { urlVideo } from "@/lib/studio-videos";
import { jeuGratuitDuJour } from "@/lib/studio-defis";
import LienJouer from "@/components/studio/LienJouer";
import { jeuStudio, categoriesDe, type JeuStudio } from "@/lib/studio-jeu";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ jeu: string }> }) {
  const j = jeuStudio((await params).jeu, true);
  return { title: j ? `${j.titre} · Kwélafé Studio` : "Kwélafé Studio" };
}

export default async function FicheJeuStudio({ params }: { params: Promise<{ jeu: string }> }) {
  if (!config.studio) redirect("/jeux");
  const { jeu } = await params;
  const session = await lireSession();
  const admin = !!session?.admin;
  const j = jeuStudio(jeu, admin);
  if (!j || (j.verrouille && !admin)) notFound();
  const f = ficheStudio(jeu) ?? ficheParDefaut(j.id, j.troisD, j.accroche);
  const captures = aCaptures(j.id);
  let acces = false;
  if (session) {
    if (admin || config.demo) acces = true;
    else {
      const c = await client(session);
      acces = abonnementActif(c) || !!c.studio;
    }
  }
  const cats = categoriesDe(j.id);
  const voisins = (cats[0] ? cats[0].jeux : [])
    .filter((x) => x.replace("3d:", "") !== j.id)
    .map((x) => jeuStudio(x, admin))
    .filter((x): x is JeuStudio => !!x && !x.verrouille);

  return (
    <main className="page arcade fiche-jeu">
      <div className="fiche-hero" style={j.image ? undefined : { background: j.fond }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {j.image && <img src={j.image} alt="" width={1280} height={720} />}
        <Link href="/studio" className="fiche-retour">‹ Studio</Link>
      </div>

      <div className="fiche-tete">
        <div>
          <div className="fiche-chips">{cats.map((c) => <a key={c.id} href={`/studio#${c.id}`}>{c.titre}</a>)}</div>
          <h1>{j.titre}</h1>
          <p className="fiche-accroche">{j.accroche}</p>
        </div>
        <div className="fiche-action">
          {acces
            ? <LienJouer className="pastille-jouer grand" href={j.lien} jeu={j.id} titre={j.titre}>Jouer</LienJouer>
            : (
              <>
                <a className="pastille-jouer grand" href={session ? j.lien : `/auth/visiteur?suite=${encodeURIComponent(j.lien)}`}>
                  {jeu === jeuGratuitDuJour() ? "Jouer gratuitement aujourd'hui" : "Essayer gratuitement"}
                </a>
                <small className="fiche-essai">
                  {jeu === jeuGratuitDuJour()
                    ? "C'est le jeu du jour : il est offert, en entier, sans compte."
                    : j.troisD ? "Essai gratuit de trois minutes, sans compte." : "Premier niveau gratuit, sans compte."}
                </small>
                <a className="arcade-lien" href={config.studioAbonnementUrl}>S'abonner · 2,99 € par mois</a>
              </>
            )}
          {!acces && !session && <a className="arcade-lien" href="/auth/login">J'ai déjà un abonnement</a>}
        </div>
      </div>

      {urlVideo(j.id) && <h2 className="fiche-titre">En vidéo</h2>}
      {urlVideo(j.id) && (
        <video className="fiche-video" controls muted playsInline preload="none" poster={imageStudio(j.id, f.vedette)} aria-label={`Extrait de ${j.titre}`}>
          <source src={urlVideo(j.id)!} type="video/mp4" />
        </video>
      )}

      {captures && <h2 className="fiche-titre">En images</h2>}
      {captures && <div className="galerie">
        {([1, 2, 3] as const).map((n) => (
          <figure key={n}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageStudio(j.id, n)} alt={f.legendes[n - 1]} width={1280} height={720} loading="lazy" />
            <figcaption>{f.legendes[n - 1]}</figcaption>
          </figure>
        ))}
      </div>}

      <div className="fiche-colonnes">
        <section>
          <h2 className="fiche-titre">À propos</h2>
          <p className="fiche-texte">{f.intro}</p>
        </section>
        {f.regles.length > 0 && (
          <section>
            <h2 className="fiche-titre">Comment on joue</h2>
            <ol className="fiche-regles">
              {f.regles.map((r, i) => <li key={i}><span>{i + 1}</span><p>{r}</p></li>)}
            </ol>
          </section>
        )}
      </div>

      <section className="fiche-infos">
        {captures && <div><small>Ambiances</small><p>{f.modes}</p></div>}
        <div><small>Se joue</small><p>Au doigt ou à la souris, sur téléphone, tablette et ordinateur.</p></div>
        <div><small>Catégories</small><p>{cats.map((c) => c.titre).join(", ")}</p></div>
      </section>

      {voisins.length > 0 && (
        <section>
          <div className="arcade-titre-rangee"><h2>Dans le même esprit</h2></div>
          <div className="arcade-rangee">
            {voisins.map((v) => (
              <Link key={v.id} href={`/studio/jeu/${v.id}`} className="carte-arcade">
                <div className="carte-arcade-img" style={v.image ? undefined : { background: v.fond }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {v.image && <img src={v.image} alt="" width={640} height={400} loading="lazy" />}
                </div>
                <h3>{v.titre}</h3>
                <p>{v.accroche}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
