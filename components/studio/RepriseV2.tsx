"use client";
// « Reprendre » dans le style de l'app : le dernier jeu ouvert sur cet appareil, sinon le jeu à la une.
import { useEffect, useState } from "react";
import Link from "next/link";
import IcoV2 from "@/components/v2/IcoV2";
import { lire, synchroniser, type Dernier } from "@/lib/studio-sauvegarde";

export default function RepriseV2({ image, titre, href, sous }: { image: string; titre: string; href: string; sous: string }) {
  const [d, setD] = useState<Dernier | null>(null);
  useEffect(() => { setD(lire().dernier || null); void synchroniser(); }, []);
  const t = d ? d.titre : titre;
  const h = d ? d.lien : href;
  return (
    <div className="v2-reprise">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image} alt="" width={104} height={82} />
      <div className="v2-reprise-corps">
        <div style={{ display: "flex", gap: 9 }}>
          <div><h2>{t}</h2><small>{d ? "Vous y avez joué en dernier" : sous}</small></div>
        </div>
        <Link href={h} className="v2-bouton" style={{ marginTop: 10 }}>
          {d ? "Reprendre" : "Jouer"}<IcoV2 n="fleche" t={13} c="#fff" />
        </Link>
      </div>
    </div>
  );
}
