import Link from "next/link";
import IcoV2 from "./IcoV2";
import Trait from "./Trait";
import { imageAvatar } from "@/lib/avatars";

/** L'entête de tous les écrans : rond de retour, la marque et son trait, l'avatar.
 *  Puis le nom de la page en grand, entre deux tirets dorés. */
export default function Entete({ titre, retour = "/nouveau", avatar, droite }: {
  titre: string; retour?: string; avatar?: string; droite?: React.ReactNode;
}) {
  return (
    <>
      <div className="v2-entete">
        <Link href={retour} className="v2-rond" aria-label="Revenir">
          <IcoV2 n="retour" t={16} c="#18432d" />
        </Link>
        <div className="v2-marque">
          <b>Kwélafé</b>
          <Trait l={78} />
        </div>
        {droite ?? (
          <Link href="/nouveau/mon-espace" aria-label="Mon espace">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="v2-avatar" src={avatar ? imageAvatar(avatar) : "/pictos/avatars/avatar-paille-en-queue.webp"}
              alt="" width={40} height={40} />
          </Link>
        )}
      </div>
      <div className="v2-titre-page">
        <span /><h1>{titre}</h1><span />
      </div>
    </>
  );
}
