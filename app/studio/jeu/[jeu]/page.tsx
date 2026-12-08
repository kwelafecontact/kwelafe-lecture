import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { lireSession } from "@/lib/session";
import { config } from "@/lib/config";
import { ficheStudio, ficheParDefaut, imageStudio, aCaptures } from "@/lib/studio-fiches";
import { urlVideo } from "@/lib/studio-videos";
import LienJouer from "@/components/studio/LienJouer";
import CadreV2 from "@/components/studio/CadreV2";
import Entete from "@/components/v2/Entete";
import IcoV2 from "@/components/v2/IcoV2";
import { Scene } from "@/components/v2/Scene";
import { SCENE_DEFAUT, COULEURS } from "@/lib/v2/scenes";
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
  const acces = !!session;
  const cats = categoriesDe(j.id);
  const voisins = (cats[0] ? cats[0].jeux : [])
    .filter((x) => x.replace("3d:", "") !== j.id)
    .map((x) => jeuStudio(x, admin))
    .filter((x): x is JeuStudio => !!x && !x.verrouille);

  return (
    <CadreV2>
      <Entete titre="" retour="/studio" accueil="/studio" monEspace="/studio/profil" portail="Jeux" />

      <div className="v2-fiche-hero" style={j.image ? undefined : { background: j.fond }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {j.image && <img src={j.image} alt="" width={1280} height={720} />}
      </div>

      <div className="v2-fiche-tete">
        <div className="v2-fiche-chips">{cats.map((c) => <Link key={c.id} href={`/studio/categorie/${c.id}`}>{c.titre}</Link>)}</div>
        <h1>{j.titre}</h1>
        <p>{j.accroche}</p>
        <div className="v2-fiche-action">
          {acces
            ? <LienJouer className="v2-bouton grand" href={j.lien} jeu={j.id} titre={j.titre}>Jouer<IcoV2 n="fleche" t={15} c="#fff" /></LienJouer>
            : (
              <>
                <a className="v2-bouton grand" href={session ? j.lien : `/auth/visiteur?suite=${encodeURIComponent(j.lien)}`}>Jouer gratuitement<IcoV2 n="fleche" t={15} c="#fff" /></a>
                <small>Gratuit, sans compte. <a href="/auth/login">J&apos;ai un compte Kwélafé</a></small>
              </>
            )}
        </div>
      </div>

      {urlVideo(j.id) && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>En vidéo</h2><i /></div>
          <video className="v2-fiche-video" controls muted playsInline preload="none" poster={imageStudio(j.id, f.vedette)} aria-label={`Extrait de ${j.titre}`}>
            <source src={urlVideo(j.id)!} type="video/mp4" />
          </video>
        </section>
      )}

      {captures && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>En images</h2><i /></div>
          <div className="v2-fiche-galerie">
            {([1, 2, 3] as const).map((n) => (
              <figure key={n}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageStudio(j.id, n)} alt={f.legendes[n - 1]} width={1280} height={720} loading="lazy" />
                <figcaption>{f.legendes[n - 1]}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <section className="v2-section">
        <div className="v2-section-tete"><h2>À propos</h2><i /></div>
        <p className="v2-fiche-texte">{f.intro}</p>
      </section>

      {f.regles.length > 0 && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>Comment on joue</h2><i /></div>
          <ol className="v2-fiche-regles">
            {f.regles.map((r, i) => <li key={i}><span>{i + 1}</span><p>{r}</p></li>)}
          </ol>
        </section>
      )}

      <div className="v2-encadre v2-fiche-infos">
        {captures && <p><b>Ambiances</b> {f.modes}</p>}
        <p><b>Se joue</b> Au doigt ou à la souris, sur téléphone, tablette et ordinateur.</p>
        <p><b>Catégories</b> {cats.map((c) => c.titre).join(", ")}</p>
      </div>

      {voisins.length > 0 && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>Dans le même esprit</h2><i /></div>
          <div className="v2-scenes" style={{ margin: "11px 0 0", padding: 0 }}>
            {voisins.slice(0, 4).map((v) => (
              <Scene key={v.id} href={`/studio/jeu/${v.id}`} nom={v.titre} image={v.image || SCENE_DEFAUT.image} couleur={COULEURS.ocre} />
            ))}
          </div>
        </section>
      )}

      <div style={{ textAlign: "center", margin: "22px 16px 30px" }}>
        <Link href="/studio" className="v2-bouton clair" style={{ border: "1px solid var(--v2-bord)" }}>
          <IcoV2 n="retour" t={14} c="#18432d" />Tous les jeux
        </Link>
      </div>
    </CadreV2>
  );
}
