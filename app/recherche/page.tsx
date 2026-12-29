import Link from "next/link";
import NavBas from "@/components/NavBas";
import LienSite from "@/components/LienSite";
import RayonLivres from "@/components/RayonLivres";
import RechercheRapide from "@/components/RechercheRapide";
import { ESPACES } from "@/lib/espaces";
import Ico from "@/components/Ico";
import { contexte } from "@/lib/contexte";
import { leger } from "@/lib/leger";
import { sansDoublon } from "@/lib/formats";
import { UNIVERS } from "@/lib/config";

export const dynamic = "force-dynamic";
export const metadata = { title: "Recherche · Kwélafé" };

const normal = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export default async function Recherche({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const mot = (q || "").trim();
  const t = normal(mot);
  const { livres, acces, prog, favoris } = await contexte({ suite: "/recherche" });

  const pourBarre = sansDoublon(livres, acces).map((l) => ({ slug: l.slug, titre: l.titre, resume: l.resume, univers: l.univers }));

  const trouves = t.length >= 2
    ? sansDoublon(livres.filter((l) => normal(`${l.titre} ${l.resume || ""}`).includes(t)), acces)
        .sort((a, b) => Number(normal(b.titre).startsWith(t)) - Number(normal(a.titre).startsWith(t)))
        .map(leger)
    : [];
  const espacesTrouves = t.length >= 2 ? ESPACES.filter((e) => normal(`${e.nom} ${e.mots}`).includes(t)) : [];
  const total = trouves.length + espacesTrouves.length;

  return (
    <>
      <main className="page">
        <header className="entete bandeau bandeau-catalogue">
          <div>
            <div className="sur-titre">Toute la bibliothèque Kwélafé</div>
            <h1>Rechercher</h1>
          </div>
        </header>

        <section className="section">
          <RechercheRapide livres={pourBarre} autoFocus={!mot} />
        </section>

        {mot ? (
          <>
            <p className="texte-doux resultat-compte">
              {total === 0 ? `Rien trouvé pour « ${mot} ».` : `${total} résultat${total > 1 ? "s" : ""} pour « ${mot} »`}
            </p>

            {trouves.length > 0 && (
              <section className="section">
                <h2 className="titre-rayon"><span><Ico n="livres" t={19} /> Livres <small>({trouves.length})</small></span></h2>
                <RayonLivres livres={trouves} acces={acces} prog={prog} favoris={favoris} />
              </section>
            )}

            {espacesTrouves.length > 0 && (
              <section className="section">
                <h2 className="titre-rayon"><span><Ico n="grille" t={18} /> Dans l'application <small>({espacesTrouves.length})</small></span></h2>
                <div className="res-liens">
                  {espacesTrouves.map((e) => (
                    <Link key={e.href} className="res-lien" href={e.href}>
                      <span className="rr-ico" aria-hidden="true"><Ico n="grille" t={17} /></span>
                      <span><b>{e.nom}</b><small>{e.sous}</small></span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {total === 0 && (
              <section className="section">
                <p className="texte-doux">Essayez un mot plus court, ou choisissez un thème.</p>
                <div className="res-liens">
                  {UNIVERS.map((u) => (
                    <Link key={u.id} className="res-lien" href={`/univers/${u.id}`} style={{ ["--c" as any]: u.couleur }}>
                      <span><b>{u.nom}</b><small>{sansDoublon(livres.filter((l) => l.univers === u.id)).length} livres</small></span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <section className="section">
            <h2 className="titre-rayon"><span>Par thème</span></h2>
            <div className="res-liens">
              {UNIVERS.map((u) => (
                <Link key={u.id} className="res-lien" href={`/univers/${u.id}`} style={{ ["--c" as any]: u.couleur }}>
                  <span><b>{u.nom}</b><small>{sansDoublon(livres.filter((l) => l.univers === u.id)).length} livres</small></span>
                </Link>
              ))}
            </div>
            <p className="texte-doux">Vous pouvez aussi chercher le Coin des enfants, ou un mot dans le résumé d'un livre.</p>
          </section>
        )}
        <LienSite />
      </main>
      <NavBas />
    </>
  );
}
