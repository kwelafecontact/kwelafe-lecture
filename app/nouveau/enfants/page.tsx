import Link from "next/link";
import { contexte } from "@/lib/contexte";
import { urlCouverture } from "@/lib/cf";
import { sansDoublon } from "@/lib/formats";
import { titreLivreAffiche } from "@/lib/v2/titre-livre";
import { AVATARS, imageAvatar } from "@/lib/avatars";
import { PORTES_ENFANTS, COULEURS } from "@/lib/v2/scenes";
import HeroSection from "@/components/v2/HeroSection";
import BarreBasse from "@/components/v2/BarreBasse";
import { Scene, Bande } from "@/components/v2/Scene";
import IcoV2 from "@/components/v2/IcoV2";

export const dynamic = "force-dynamic";
export const metadata = { title: "Coin des enfants · Kwélafé" };

export default async function PortailEnfants() {
  const { livres, acces } = await contexte();
  const visibles = sansDoublon(livres, acces);
  const ETAGERES = [
    { nom: "Les histoires", univers: ["jeunesse"], couleur: COULEURS.vegetal, href: "/age" },
    { nom: "Les mots et le créole", univers: ["creole"], couleur: COULEURS.prune, href: "/univers/creole" },
    { nom: "La nature de l'île", univers: ["biodiversite"], couleur: COULEURS.vert, href: "/univers/biodiversite" },
  ].map((e) => ({ ...e, liste: visibles.filter((l) => l.univers && e.univers.includes(l.univers)).slice(0, 10) })).filter((e) => e.liste.length);
  // Les cinq premiers médaillons de la planche, dans leur ordre d'origine
  const avatars = AVATARS.slice(0, 5);

  return (
    <>
      <HeroSection photo="/kwelafe/lieux-photos/ouest.webp" ton="brume" surtitre="LE COIN DES ENFANTS"
        titre="Lire, jouer, grandir ensemble" sous="Un lagon, des amis, des histoires." retour="/nouveau" droite={
          <Link href="/parents" className="v2-rond" aria-label="Espace parents, protégé">
            <IcoV2 n="cadenas" t={17} c="#18432d" />
          </Link>
        } />

      {/* Les mascottes existantes ; ce ne sont pas des profils sélectionnables. */}
      <div className="v2-qui" aria-label="Les mascottes de Kwélafé">
        {avatars.map((a) => (
          <div key={a.id} className="v2-avatar-choix">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageAvatar(a.id)} alt="" width={58} height={58} />
            <span>{a.nom}</span>
          </div>
        ))}
      </div>

      {/* Les quatre grandes portes */}
      <div className="v2-scenes v2-anime" style={{ marginTop: 18, gap: 13 }}>
        {PORTES_ENFANTS.map((p) => (
          <Scene key={p.href} href={p.href} nom={p.nom} image={p.image} couleur={p.couleur} picto haute />
        ))}
      </div>

      <main className="v2-lecture">
        <div className="lire-etageres">
          {ETAGERES.map((e) => (
            <section key={e.nom} className="lire-etagere" style={{ ["--c" as never]: e.couleur }} aria-label={e.nom}>
              <div className="lire-etagere-tete"><h2>{e.nom}</h2><Link href={e.href}>Tout voir <span aria-hidden="true">→</span></Link></div>
              <div className="lire-rang">
                {e.liste.map((l) => (
                  <Link key={l.id} href={`/nouveau/livre/${l.slug}`} className="lire-couv" aria-label={titreLivreAffiche(l)}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={urlCouverture(l.couverture) || "/kwelafe/portes/porte-lire.webp"} alt="" width={140} height={210} loading="lazy" />
                    <span>{titreLivreAffiche(l)}</span>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>

      <Bande href="/enfants" nom="Le rendez-vous du mercredi" sous="Un livre, un jeu, une activité, qui changent chaque semaine"
        image="/visuels/coin-enfants.webp" couleur={COULEURS.prune} haute />
      <Bande href="/enfants/ecouter" nom="Les mots à écouter" sous="Touche un mot, entends-le en créole"
        image="/kwelafe/portes/porte-creole.webp" couleur={COULEURS.vegetal} picto haute />

      <BarreBasse ici="/nouveau/enfants" />
    </>
  );
}
