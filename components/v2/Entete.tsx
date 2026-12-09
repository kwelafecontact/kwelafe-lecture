import Link from "next/link";
import IcoV2 from "./IcoV2";
import { imageAvatar } from "@/lib/avatars";

/** Entête commun des portails : identité de marque, retour et profil. */
export default function Entete({ titre, retour = "/nouveau", avatar, droite, accueil = "/nouveau", portail: portailForce, monEspace = "/nouveau/mon-espace" }: {
  titre: string; retour?: string; avatar?: string; droite?: React.ReactNode;
  /** Adresse du logo (par défaut l'accueil de la nouvelle interface). */
  accueil?: string;
  /** Pour forcer la couleur d'accent d'un portail (Studio : « Jeux »). */
  portail?: string;
  /** Adresse de l'avatar, en haut à droite. */
  monEspace?: string;
}) {
  const portail = portailForce ? portailForce : retour.startsWith("/nouveau/jeux") ? "Jeux"
    : retour.startsWith("/nouveau/lecture") ? "Lecture"
    : titre;
  return (
    <>
      <div className="v2-entete" data-portail={portail}>
        <Link href={retour} className="v2-rond" aria-label="Revenir">
          <IcoV2 n="retour" t={16} c="#18432d" />
        </Link>
        <Link href={accueil} className="v2-marque" aria-label="Kwélafé, accueil">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-kw-rond.png" alt="Kwélafé" width={56} height={56} />
        </Link>
        {droite ?? (
          <Link href={monEspace} aria-label="Mon espace">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="v2-avatar" src={avatar ? imageAvatar(avatar) : "/pictos/avatars/avatar-paille-en-queue.webp"}
              alt="" width={40} height={40} />
          </Link>
        )}
      </div>
      {titre && <div className="v2-titre-page"><h1>{titre}</h1></div>}
    </>
  );
}
