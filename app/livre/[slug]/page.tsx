import Ico from "@/components/Ico";
import { cookies } from "next/headers";
import Link from "next/link";
import { tailleExtrait } from "@/lib/jeton-contenu";
import { notFound } from "next/navigation";
import NavBas from "@/components/NavBas";
import CarteLivre, { Couverture } from "@/components/CarteLivre";
import BoutonFavori from "@/components/BoutonFavori";
import BoutonHorsLigne from "@/components/BoutonHorsLigne";
import { contexte } from "@/lib/contexte";
import { UNIVERS, config } from "@/lib/config";
import { PRIX, AVANTAGES, ESSAI } from "@/lib/decouverte";
import { autresFormats, formatDe, infoFormat, sansDoublon, versions } from "@/lib/formats";
import { leger } from "@/lib/leger";
import { collectionDe, cleCollection } from "@/lib/organisation";

export const dynamic = "force-dynamic";

export default async function FicheLivre({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { livres, acces, prog, favoris } = await contexte({ ouvert: true });
  const livre = livres.find((l) => l.slug === slug);
  if (!livre) notFound();
  const ok = acces.get(livre.id);
  const p = prog.get(livre.id);
  const univers = UNIVERS.find((u) => u.id === livre.univers);
  const m = livre.manifeste;
  const nbPages = m.type === "pdf" ? m.pages : m.type === "web" ? m.pages || null : m.fixe ? m.pages.length : null;
  const f = infoFormat(formatDe(livre));
  const autres = autresFormats(livre, livres);
  const vers = versions(livre, livres);
  const vEpub = vers.get("epub") || vers.get("interactif");
  const vPdf = vers.get("pdf");
  const deuxFormats = !!(vEpub && vPdf);
  const pdfDabord = (await cookies()).get("kw_format")?.value === "pdf";
  const minutes = nbPages ? Math.max(5, Math.round(nbPages * 1.2)) : null;
  const coll = collectionDe(livre.titre);
  const tomes = coll
    ? sansDoublon(livres.filter((l) => l.id !== livre.id && formatDe(l) === formatDe(livre) && collectionDe(l.titre) && cleCollection(collectionDe(l.titre)!.nom) === cleCollection(coll.nom)), acces)
        .sort((a, b) => collectionDe(a.titre)!.tome - collectionDe(b.titre)!.tome)
    : [];
  const memeUnivers = sansDoublon(livres.filter((l) => l.univers === livre.univers && l.id !== livre.id && formatDe(l) === formatDe(livre)), acces).slice(0, 8);

  return (
    <>
      <main className="page">
        <Link href="/" className="retour">← Accueil</Link>
        <div className="fiche" style={{ ["--c" as any]: univers?.couleur || "#c8361d", ["--cc" as any]: univers?.clair || "#fde6e3" }}>
          <div className="fiche-couv">
            <Couverture livre={livre} verrouille={!ok} />
          </div>
          <div>
            {univers && <Link href={`/univers/${univers.id}`} className="univers-lien">{univers.emoji} {univers.nom}</Link>}
            <h1>{livre.titre}</h1>
            <div className="meta">
              <span className="badge format" style={{ background: f.clair, color: f.couleur }}>{f.emoji} {f.nom.replace("Livres ", "Livre ")}</span>
              {nbPages && <span className="badge neutre"><Ico n="livres" t={15} /> {nbPages} pages</span>}
              {minutes && <span className="badge neutre">⏱ environ {minutes >= 60 ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}` : `${minutes} min`}</span>}
              {livre.inclus_abonnement && <span className="badge inclus">Inclus dans l'abonnement</span>}
            </div>
            {livre.resume && <p style={{ whiteSpace: "pre-line" }}>{livre.resume}</p>}

            {p && p.pourcentage > 0 && (
              <div className="progression-fiche">
                <div className="barre"><i style={{ width: `${Math.min(100, p.pourcentage)}%` }} /></div>
                <span>{p.termine ? "Terminé" : `Lu à ${Math.round(p.pourcentage)} %`}</span>
              </div>
            )}

            {!ok && tailleExtrait(livre.manifeste as any, livre.slug) > 0 && (
              <div className="encart-extrait">
                <span className="badge-extrait gros">Extrait offert</span>
                <b>{tailleExtrait(livre.manifeste as any, livre.slug)} pages offertes</b>
                <small>Sans compte, sans carte bancaire. La suite s'ouvre avec l'abonnement.</small>
              </div>
            )}

            <div className="actions-fiche">
              {deuxFormats ? (
                <div className="choix-lecture" style={pdfDabord ? { flexDirection: "row-reverse" } : undefined}>
                  <Link className="btn large" href={acces.get(vEpub!.id) || tailleExtrait(vEpub!.manifeste as any, vEpub!.slug) > 0 ? `/lire/${vEpub!.slug}` : (livre.url_boutique || config.abonnementUrl)}><Ico n="lire" t={18} /> Lire en EPUB{acces.get(vEpub!.id) ? "" : <Ico n="cadenas" t={15} />}<small>Texte adapté à l'écran</small></Link>
                  <Link className="btn large secondaire" href={acces.get(vPdf!.id) || tailleExtrait(vPdf!.manifeste as any, vPdf!.slug) > 0 ? `/lire/${vPdf!.slug}` : (livre.url_boutique || config.abonnementUrl)}><Ico n="livres" t={18} /> Lire en classique (PDF){acces.get(vPdf!.id) ? "" : <Ico n="cadenas" t={15} />}<small>Mise en page du livre</small></Link>
                </div>
              ) : ok ? (
                <Link className="btn large" href={`/lire/${livre.slug}`}>
                  {p && p.pourcentage > 0 && !p.termine ? `Reprendre la lecture` : p?.termine ? "Relire" : formatDe(livre) === "pdf" ? "Lire en classique (PDF)" : "Lire en EPUB"}
                </Link>
              ) : (
                <>
                  {tailleExtrait(livre.manifeste as any, livre.slug) > 0 && <Link className="btn large" href={`/lire/${livre.slug}`}><Ico n="livres" t={20} /> Lire l'extrait</Link>}
                  {livre.inclus_abonnement && <a className={`btn large ${tailleExtrait(livre.manifeste as any, livre.slug) > 0 ? "secondaire" : ""}`} href={config.abonnementUrl}>{ESSAI.bouton}</a>}
                  {livre.url_boutique && <a className={`btn large ${livre.inclus_abonnement || tailleExtrait(livre.manifeste as any, livre.slug) > 0 ? "secondaire" : ""}`} href={livre.url_boutique}>Découvrir sur la boutique</a>}
                  {!livre.inclus_abonnement && !livre.url_boutique && <a className="btn large" href={config.abonnementUrl}>Découvrir l'abonnement</a>}
                </>
              )}
              <BoutonFavori livreId={livre.id} initial={favoris.has(livre.id)} />
              {ok && m.type === "pdf" && <BoutonHorsLigne livreId={livre.id} />}
            </div>
            {!ok && (
              <p className="texte-doux" style={{ marginTop: 12 }}>
                {livre.inclus_abonnement ? "Ce livre est inclus dans l'abonnement Kwélafé." : "Ce livre est disponible à l'achat sur la boutique."}
              </p>
            )}
            {!ok && livre.inclus_abonnement && (
              <div className="encart-abo">
                <div className="ea-essai"><b>{ESSAI.titre}.</b> {ESSAI.phrase}</div>
                <div className="ea-prix"><b>{PRIX.anParMois}</b> par mois<small>avec l'abonnement annuel à {PRIX.an}, ou {PRIX.mois} par mois sans engagement</small></div>
                <ul>{AVANTAGES.map((a) => <li key={a}><Ico n="coche" t={16} />{a}</li>)}</ul>
                <a className="btn" href={config.abonnementUrl}>{ESSAI.bouton}</a>
                <small className="ea-note">{ESSAI.note}</small>
              </div>
            )}

            {autres.length > 0 && !deuxFormats && (
              <div className="autres-formats">
                <h3>Aussi disponible en</h3>
                <div className="liens-formats">
                  {autres.map(({ format, livre: l }) => {
                    const a = infoFormat(format);
                    return (
                      <Link key={l.id} href={`/livre/${l.slug}`} className="lien-format" style={{ ["--c" as any]: a.couleur, ["--cc" as any]: a.clair }}>
                        <Ico n={a.ico} t={18} />
                        <div><b>{a.court}</b><small>{a.texte}</small></div>
                        {acces.get(l.id) ? <em>Inclus</em> : <em><Ico n="cadenas" t={14} /></em>}
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {tomes.length > 0 && coll && (
          <section className="section">
            <h2>Les autres tomes : {coll.nom}</h2>
            <div className="rangee">
              {tomes.map((l) => (
                <CarteLivre key={l.id} livre={leger(l)} acces={!!acces.get(l.id)} pourcentage={prog.get(l.id)?.pourcentage} favori={favoris.has(l.id)} />
              ))}
            </div>
          </section>
        )}

        {memeUnivers.length > 0 && (
          <section className="section">
            <h2>Dans le même univers</h2>
            <div className="rangee">
              {memeUnivers.map((l) => (
                <CarteLivre key={l.id} livre={leger(l)} acces={!!acces.get(l.id)} pourcentage={prog.get(l.id)?.pourcentage} favori={favoris.has(l.id)} />
              ))}
            </div>
          </section>
        )}
      </main>
      <NavBas />
    </>
  );
}
