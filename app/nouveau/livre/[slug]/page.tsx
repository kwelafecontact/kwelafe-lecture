import Link from "next/link";
import { notFound } from "next/navigation";
import { contexte } from "@/lib/contexte";
import { livreParSlug } from "@/lib/donnees";
import { urlCouverture } from "@/lib/cf";
import { UNIVERS, config } from "@/lib/config";
import { formatDe, infoFormat, sansDoublon, versions } from "@/lib/formats";
import { publicsDe } from "@/lib/organisation";
import { extraitLivre } from "@/lib/decouverte";
import { titreLivreAffiche } from "@/lib/v2/titre-livre";
import { COULEURS } from "@/lib/v2/scenes";
import { retourSur } from "@/lib/v2/retour";
import Entete from "@/components/v2/Entete";
import BarreBasse from "@/components/v2/BarreBasse";
import IcoV2 from "@/components/v2/IcoV2";

export const dynamic = "force-dynamic";

const NOM_PUBLIC: Record<string, string> = {
  "tout-petits": "Dès 3 ans", enfants: "Dès 6 ans", ados: "Dès 12 ans", adultes: "Adultes",
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const livre = await livreParSlug(slug);
  return { title: `${livre ? titreLivreAffiche(livre) : "Lecture"} · Kwélafé` };
}

export default async function FicheLivreV2({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ retour?: string }> }) {
  const { slug } = await params;
  const retour = retourSur((await searchParams).retour, "/nouveau/lecture");
  const { livres, acces, prog, favoris } = await contexte();
  const livre = livres.find((l) => l.slug === slug);
  if (!livre) notFound();

  const ouvert = !!acces.get(livre.id);
  const p = prog.get(livre.id);
  const favori = favoris.has(livre.id);
  const univers = UNIVERS.find((u) => u.id === livre.univers);
  const m = livre.manifeste;
  const pages = m.type === "pdf" ? m.pages : m.type === "web" ? m.pages || null : m.fixe ? m.pages.length : null;
  const minutes = pages ? Math.max(5, Math.round(pages * 1.2)) : null;
  const duree = minutes ? (minutes >= 60 ? `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}` : `${minutes} min`) : null;
  const age = NOM_PUBLIC[publicsDe(livre)[0]] || "Pour tous";
  const f = infoFormat(formatDe(livre));
  const formatsDisponibles = [...versions(livre, livres).entries()];
  const offertes = extraitLivre(livre.slug);
  const voisins = sansDoublon(livres.filter((l) => l.univers === livre.univers && l.id !== livre.id), acces).slice(0, 3);

  return (
    <>
      <Entete titre="" retour={retour} droite={
        <Link href={`/livre/${livre.slug}`} className="v2-rond" aria-label="Voir la fiche complète et gérer les favoris">
          <IcoV2 n="marque" t={17} c={favori ? "#187c9b" : "#18432d"} />
        </Link>
      } />

      {/* La couverture, en grand, sur son fond d'univers */}
      <div style={{ margin: "6px 16px 0", borderRadius: "var(--v2-r-carte)", background: univers?.clair || "#f2e8d8", display: "flex", justifyContent: "center", padding: "22px 0", boxShadow: "var(--v2-ombre)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={urlCouverture(livre.couverture) || "/kwelafe/portes/porte-lire.webp"} alt=""
          width={190} height={268} style={{ width: 190, height: 268, objectFit: "contain", borderRadius: 10, boxShadow: "0 10px 26px rgba(60,40,18,.28)" }} />
      </div>

      <div style={{ textAlign: "center", marginTop: 14, padding: "0 22px" }}>
        {univers && <div style={{ fontSize: 11.5, letterSpacing: 1.3, textTransform: "uppercase", color: "var(--v2-doux-or)" }}>{univers.nom}</div>}
        <h1 style={{ fontSize: 28, marginTop: 4 }}>{titreLivreAffiche(livre)}</h1>
        {livre.resume && <p style={{ marginTop: 10, fontSize: 14.5, lineHeight: 1.5, color: "#3f5247" }}>{livre.resume}</p>}
      </div>

      <div className="v2-infos">
        <div>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 4 }}><IcoV2 n="personnes" t={20} c="#6b7a6f" /></div>
          <small>Âge conseillé</small><b>{age}</b>
        </div>
        <div>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 4 }}><IcoV2 n="horloge" t={20} c="#6b7a6f" /></div>
          <small>{pages ? `${pages} pages` : "Lecture"}</small><b>{duree || "À votre rythme"}</b>
        </div>
        <div>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 4 }}><IcoV2 n="livre" t={20} c="#6b7a6f" /></div>
          <small>Format</small><b>{f.nom.replace("Livres ", "")}</b>
        </div>
      </div>

      <div style={{ margin: "15px 16px 0" }}>
        {ouvert ? (
          <Link href={`/lire/${livre.slug}`} className="v2-bouton grand">
            <IcoV2 n="livre" t={22} c="#fff" />{p ? "Reprendre la lecture" : "Lire"}
          </Link>
        ) : offertes > 0 ? (
          <Link href={`/lire/${livre.slug}`} className="v2-bouton grand">
            <IcoV2 n="livre" t={22} c="#fff" />Lire les {offertes} premières pages
          </Link>
        ) : (
          <a href={livre.url_boutique || config.abonnementUrl} className="v2-bouton grand">
            <IcoV2 n="livre" t={22} c="#fff" />Obtenir ce livre
          </a>
        )}
      </div>

      {formatsDisponibles.length > 1 && (
        <nav className="v2-livre-formats" aria-label="Choisir le format du livre">
          <strong>Choisir une version</strong>
          <div>
            {formatsDisponibles.map(([format, version]) => (
              <Link key={format} href={`/nouveau/livre/${version.slug}`}
                aria-current={version.id === livre.id ? "page" : undefined}
                className={version.id === livre.id ? "actif" : ""}>
                {format === "interactif" ? "Interactif" : format.toUpperCase()}
              </Link>
            ))}
          </div>
        </nav>
      )}

      {p && (
        <div className="v2-encadre" style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ flex: "0 0 auto" }}>
            <h2 style={{ fontSize: 16 }}>Où j&apos;en suis</h2>
          </div>
          <span style={{ flex: "1 1 auto", height: 9, borderRadius: 6, background: "var(--v2-bord)", position: "relative", overflow: "hidden" }}>
            <span style={{ position: "absolute", inset: 0, right: `${100 - Math.max(2, Math.min(100, p.pourcentage))}%`, background: "var(--v2-vert)", borderRadius: 6 }} />
          </span>
          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--v2-vert)" }}>{Math.round(p.pourcentage)} %</span>
        </div>
      )}

      {!ouvert && offertes > 0 && (
        <div className="v2-encadre">
          <h2>Les premières pages sont offertes</h2>
          <p>{offertes} pages à lire sans compte et sans carte bancaire, pour voir si le livre vous plaît.</p>
        </div>
      )}

      {voisins.length > 0 && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>Dans le même univers</h2><i /></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, marginTop: 11 }}>
            {voisins.map((v) => (
              <Link key={v.id} href={`/nouveau/livre/${v.slug}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={urlCouverture(v.couverture) || "/kwelafe/portes/porte-lire.webp"} alt="" width={110} height={150} loading="lazy"
                  style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 13, boxShadow: "var(--v2-ombre)", background: "var(--v2-bord)" }} />
                <span style={{ display: "block", fontFamily: "var(--v2-corps)", fontSize: 12.5, fontWeight: 600, color: "var(--v2-vert)", marginTop: 6, textAlign: "center", lineHeight: 1.2 }}>{titreLivreAffiche(v)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div style={{ height: 20 }} />
      <BarreBasse ici="/nouveau/lecture" />
    </>
  );
}
