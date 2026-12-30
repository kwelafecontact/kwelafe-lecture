import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { lireSession } from "@/lib/session";
import { config } from "@/lib/config";
import { ficheStudio, ficheParDefaut, imageStudio, aCaptures } from "@/lib/studio-fiches";
import { urlVideo } from "@/lib/studio-videos";
import { peutJouer } from "@/lib/pass-studio";
import { PASS, jeuDuPass } from "@/lib/studio-prix";
import { afficheV3 } from "@/lib/studio-v3";
import LienJouer from "@/components/studio/LienJouer";
import AfficheV3 from "@/components/studio/AfficheV3";
import { jeuStudio, categoriesDe, type JeuStudio } from "@/lib/studio-jeu";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ jeu: string }> }) {
  const j = jeuStudio((await params).jeu, true);
  return { title: j ? `${j.titre} · Kwélafé Studio` : "Kwélafé Studio" };
}

/** La fiche d'un jeu, refonte de décembre 2026 : grande image, bouton Jouer, règles. Jaune, bleu nuit, blanc. */
export default async function FicheJeuStudio({ params, searchParams }: { params: Promise<{ jeu: string }>; searchParams: Promise<{ apercu?: string }> }) {
  if (!config.studio) redirect("/jeux");
  const { jeu } = await params;
  const session = await lireSession();
  const admin = !!session?.admin;
  const j = jeuStudio(jeu, admin);
  if (!j || (j.verrouille && !admin)) notFound();
  const apercu = admin && (await searchParams).apercu === "1";
  const ferme = apercu ? jeuDuPass(j.id) : !(await peutJouer(session, j.id));
  const f = ficheStudio(jeu) ?? ficheParDefaut(j.id, j.troisD, j.accroche);
  const captures = aCaptures(j.id);
  const cats = categoriesDe(j.id);
  const grande = afficheV3(j.id, "f") || j.image;
  const voisins = (cats[0] ? cats[0].jeux : [])
    .filter((x) => x.replace("3d:", "") !== j.id)
    .map((x) => jeuStudio(x, admin))
    .filter((x): x is JeuStudio => !!x && !x.verrouille);

  return (
    <main className="sv3 sv3-fiche">
      <section className="sv3-fiche-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {grande && <img src={grande} alt="" />}
        <div className="txt">
          <h1>{j.titre}</h1>
          <p>{j.accroche}</p>
          {ferme
            ? <Link className="sv3-go grand" href={`/studio/pass${apercu ? "?apercu=1" : ""}`}>Ouvrir avec le Pass</Link>
            : session
            ? <LienJouer className="sv3-go grand" href={j.lien} jeu={j.id} titre={j.titre}>Jouer</LienJouer>
            : <a className="sv3-go grand" href={`/auth/visiteur?suite=${encodeURIComponent(j.lien)}`}>Jouer</a>}
          <small>{ferme ? `${PASS.prix} une seule fois, pour tous les grands jeux.` : config.studioVente && jeuDuPass(j.id) ? "Dans ton Pass." : "Gratuit, sans compte."}</small>
        </div>
      </section>

      <div className="sv3-corps">
        {f.regles.length > 0 && (
          <section>
            <h2>Comment on joue</h2>
            <ol className="sv3-regles">{f.regles.map((r, i) => <li key={i}><span>{i + 1}</span><p>{r}</p></li>)}</ol>
          </section>
        )}
        {f.intro !== j.accroche && <section><h2>À propos</h2><p className="sv3-texte">{f.intro}</p></section>}
        <section className="sv3-infos">
          <p><b>Se joue</b>Au doigt ou à la souris, sur téléphone, tablette et ordinateur.</p>
          {captures && <p><b>Ambiances</b>{f.modes}</p>}
          {cats.length > 0 && <p><b>Rayon</b><span>{cats.map((c) => <Link key={c.id} href={`/studio/categorie/${c.id}`}>{c.titre}</Link>)}</span></p>}
        </section>
      </div>

      {(captures || urlVideo(j.id)) && (
        <section className="sv3-pan nuit">
          <h2>En images</h2>
          {urlVideo(j.id) && (
            <video controls muted playsInline preload="none" poster={imageStudio(j.id, f.vedette)} aria-label={`Extrait de ${j.titre}`}>
              <source src={urlVideo(j.id)!} type="video/mp4" />
            </video>
          )}
          {captures && (
            <div className="sv3-galerie">
              {([1, 2, 3] as const).map((n) => (
                <figure key={n}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imageStudio(j.id, n)} alt="" width={1280} height={720} loading="lazy" />
                  <figcaption>{f.legendes[n - 1]}</figcaption>
                </figure>
              ))}
            </div>
          )}
        </section>
      )}

      {voisins.length > 0 && (
        <section className="sv3-pan">
          <h2>Dans le même esprit</h2>
          <div className="sv3-grille">{voisins.slice(0, 4).map((v) => <AfficheV3 key={v.id} id={v.id} titre={v.titre} carte={afficheV3(v.id, "c") || v.image} />)}</div>
        </section>
      )}
    </main>
  );
}
