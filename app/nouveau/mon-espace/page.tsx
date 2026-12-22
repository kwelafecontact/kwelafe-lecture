import Link from "next/link";
import { contexte } from "@/lib/contexte";
import { urlCouverture } from "@/lib/cf";
import { etatLetchis } from "@/lib/letchis";
import { partiesParJeu } from "@/lib/activite";
import { AVATARS, imageAvatar } from "@/lib/avatars";
import { COULEURS } from "@/lib/v2/scenes";
import Entete from "@/components/v2/Entete";
import BarreBasse from "@/components/v2/BarreBasse";
import BadgesPei from "@/components/v2/BadgesPei";
import { Bande } from "@/components/v2/Scene";
import IcoV2 from "@/components/v2/IcoV2";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mon espace · Kwélafé" };

export default async function MonEspace() {
  const { session, client, livres, progs, favoris, abonne } = await contexte();
  const [letchis, parties] = await Promise.all([
    etatLetchis(session).catch(() => ({ actif: false as const })),
    partiesParJeu(session.cid).catch(() => ({} as Record<string, number>)),
  ]);
  const commences = progs.length;
  const finis = progs.filter((p) => p.termine).length;
  const partiesTotal = Object.values(parties).reduce((a, b) => a + b, 0);
  const favorisLivres = livres.filter((l) => favoris.has(l.id)).slice(0, 5);
  const solde = letchis.actif ? letchis.solde : 0;
  const serie = letchis.actif ? letchis.serie : 0;

  const Chiffre = ({ n, quoi }: { n: number | string; quoi: string }) => (
    <div style={{ textAlign: "center", flex: "1 1 0" }}>
      <b style={{ display: "block", fontFamily: "var(--v2-titre)", fontSize: 26, fontWeight: 700, color: "var(--v2-vert)", lineHeight: 1 }}>{n}</b>
      <small style={{ display: "block", fontSize: 11.5, color: "var(--v2-doux)", marginTop: 3 }}>{quoi}</small>
    </div>
  );

  return (
    <>
      <Entete titre="Mon espace" retour="/nouveau" />

      {/* Le compte */}
      <div className="v2-reprise" style={{ marginTop: 14 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageAvatar(AVATARS[0].id)} alt="" width={82} height={82}
          style={{ width: 82, height: 82, borderRadius: "50%", objectFit: "cover", border: "3px solid var(--v2-or)" }} />
        <div className="v2-reprise-corps">
          <h2 style={{ fontSize: 20 }}>{client.prenom || "Bonjour"}</h2>
          <small>{abonne ? "Abonnée à Kwélafé" : "Compte Kwélafé"}</small>
          <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
            <Link href="/compte" className="v2-bouton clair" style={{ border: "1px solid var(--v2-bord)", padding: "9px 14px", minHeight: 0, fontSize: 13.5 }}>Mon compte</Link>
            <Link href="/nouveau/reglages" className="v2-bouton clair" style={{ border: "1px solid var(--v2-bord)", padding: "9px 14px", minHeight: 0, fontSize: 13.5 }}>Réglages</Link>
          </div>
        </div>
      </div>

      {/* Les chiffres, les vrais */}
      <div className="v2-encadre" style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <Chiffre n={commences} quoi={commences > 1 ? "livres ouverts" : "livre ouvert"} />
        <span style={{ width: 1, alignSelf: "stretch", background: "var(--v2-bord)" }} />
        <Chiffre n={finis} quoi={finis > 1 ? "livres finis" : "livre fini"} />
        <span style={{ width: 1, alignSelf: "stretch", background: "var(--v2-bord)" }} />
        <Chiffre n={partiesTotal} quoi={partiesTotal > 1 ? "parties jouées" : "partie jouée"} />
      </div>

      {letchis.actif && (
        <div className="v2-encadre" style={{ display: "flex", alignItems: "center", gap: 13 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/visuels/letchi-precieux.webp" alt="" width={52} height={52}
            style={{ width: 52, height: 52, objectFit: "contain", flex: "0 0 auto" }} />
          <div style={{ flex: "1 1 auto" }}>
            <h2 style={{ fontSize: 17 }}>Mes letchis précieux</h2>
            <p style={{ marginTop: 4 }}>{solde} letchi{solde > 1 ? "s" : ""}{serie > 0 ? ` · ${serie} jour${serie > 1 ? "s" : ""} de suite` : ""}</p>
          </div>
          <Link href="/jeux/album" className="v2-rond" aria-label="Mon album péi"><IcoV2 n="fleche" t={14} c="#18432d" /></Link>
        </div>
      )}

      <BadgesPei livresFinis={finis} serieServeur={serie} />

      {/* Mes favoris */}
      {favorisLivres.length > 0 && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>Mes favoris</h2><i /></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 8, marginTop: 11 }}>
            {favorisLivres.map((l) => (
              <Link key={l.id} href={`/nouveau/livre/${l.slug}`} aria-label={l.titre}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={urlCouverture(l.couverture) || "/kwelafe/portes/porte-lire.webp"} alt="" width={70} height={100} loading="lazy"
                  style={{ width: "100%", height: 100, objectFit: "cover", borderRadius: 11, boxShadow: "var(--v2-ombre)", background: "var(--v2-bord)" }} />
              </Link>
            ))}
          </div>
        </section>
      )}

      <Bande href="/parents" nom="Espace parents" sous="Temps d'écran, progrès, livres lus"
        image="/kwelafe/portes/porte-famille.webp" couleur={COULEURS.vegetal} picto />
      <Bande href="/mes-livres-hors-ligne" nom="Mes lectures hors connexion" sous="Garder des livres sur l'appareil"
        image="/kwelafe/portes/porte-lire.webp" couleur={COULEURS.indigo} picto />
      {session.admin && (
        <Bande href="/nouveau/editeur" nom="Espace éditeur" sous="Ajouter et publier des livres EPUB, PDF et interactifs"
          image="/kwelafe/portes/porte-lire.webp" couleur={COULEURS.vert} picto />
      )}
      {session.admin && (
        <Bande href="/compte/voix" nom="Studio des voix" sous="Enregistrer les lectures à voix haute"
          image="/kwelafe/portes/porte-zistoir.webp" couleur={COULEURS.prune} picto />
      )}

      <div style={{ textAlign: "center", margin: "20px 0 10px" }}>
        <a href="/auth/logout" style={{ fontSize: 13, color: "var(--v2-doux)", textDecoration: "underline" }}>Se déconnecter</a>
      </div>
      <BarreBasse ici="/nouveau" />
    </>
  );
}
