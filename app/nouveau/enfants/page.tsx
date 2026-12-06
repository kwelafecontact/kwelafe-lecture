import Link from "next/link";
import { contexte } from "@/lib/contexte";
import { AVATARS, imageAvatar } from "@/lib/avatars";
import { PORTES_ENFANTS, COULEURS } from "@/lib/v2/scenes";
import Entete from "@/components/v2/Entete";
import BarreBasse from "@/components/v2/BarreBasse";
import { Scene, Bande } from "@/components/v2/Scene";
import IcoV2 from "@/components/v2/IcoV2";

export const dynamic = "force-dynamic";
export const metadata = { title: "Coin des enfants · Kwélafé" };

export default async function PortailEnfants() {
  await contexte();
  // Les cinq premiers médaillons de la planche, dans leur ordre d'origine
  const avatars = AVATARS.slice(0, 5);

  return (
    <>
      <Entete titre="Coin des enfants" droite={
        <Link href="/parents" className="v2-rond" aria-label="Espace parents, protégé">
          <IcoV2 n="cadenas" t={17} c="#18432d" />
        </Link>
      } />

      <div className="v2-bandeau v2-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/kwelafe/bandeaux/bandeau-enfants.webp" alt="" width={820} height={150}
          style={{ height: 150 }} />
        <div className="v2-hero-texte"><span>LE COIN DES ENFANTS</span><strong>Lire, jouer, grandir ensemble.</strong></div>
      </div>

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

      <Bande href="/enfants" nom="Le rendez-vous du mercredi" sous="Un livre, un jeu, une activité, qui changent chaque semaine"
        image="/visuels/coin-enfants.webp" couleur={COULEURS.prune} haute />
      <Bande href="/enfants/ecouter" nom="Les mots à écouter" sous="Touche un mot, entends-le en créole"
        image="/kwelafe/portes/porte-creole.webp" couleur={COULEURS.vegetal} picto haute />

      <BarreBasse ici="/nouveau/enfants" />
    </>
  );
}
