import Link from "next/link";
import { notFound } from "next/navigation";
import { contexte } from "@/lib/contexte";
import { CATEGORIES_ESPACE, cartesDe } from "@/lib/jeux/espace";
import { SCENE_JEUX, SCENE_DEFAUT } from "@/lib/v2/scenes";
import Entete from "@/components/v2/Entete";
import BarreBasse from "@/components/v2/BarreBasse";
import { Scene } from "@/components/v2/Scene";
import IcoV2 from "@/components/v2/IcoV2";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ cat: string }> }) {
  const { cat } = await params;
  const c = CATEGORIES_ESPACE.find((x) => x.id === cat);
  return { title: c ? `${c.titre} · Kwélafé` : "Jeux · Kwélafé" };
}

export default async function CategorieJeux({ params }: { params: Promise<{ cat: string }> }) {
  const { cat } = await params;
  const c = CATEGORIES_ESPACE.find((x) => x.id === cat);
  if (!c) notFound();
  const { session } = await contexte();
  const cartes = cartesDe(c, !!session.admin);
  const s = SCENE_JEUX[c.id] || SCENE_DEFAUT;

  return (
    <>
      <Entete titre={c.titre} retour="/nouveau/jeux" />

      <div className="v2-bandeau">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={s.image} alt="" width={820} height={132} />
      </div>

      <p style={{ textAlign: "center", fontSize: 13.5, color: "var(--v2-doux)", margin: "6px 26px 0" }}>{c.sous}</p>

      {c.liens && c.liens.length > 0 && (
        <div className="v2-scenes" style={{ marginTop: 16 }}>
          {c.liens.map((l) => (
            <Link key={l.href} href={l.href} className="v2-scene picto" style={{ ["--c" as never]: s.couleur }} aria-label={l.titre}>
              <span className="v2-vague" aria-hidden="true" />
              <span className="v2-nom"><b>{l.titre}</b><small style={{ display: "block", fontSize: 11.5, opacity: .9, marginTop: 3 }}>{l.txt}</small></span>
            </Link>
          ))}
        </div>
      )}

      <div className="v2-scenes v2-anime">
        {cartes.map((j) => (
          <Scene key={j.ref} href={`/nouveau/jeu/${j.troisD ? "3d-" : ""}${j.id}`} nom={j.titre}
            image={j.image || SCENE_DEFAUT.image} couleur={s.couleur} trait={38} />
        ))}
      </div>

      {cartes.length === 0 && !c.liens?.length && (
        <div className="v2-encadre"><p>Les jeux de cette catégorie arrivent bientôt.</p></div>
      )}

      <div style={{ textAlign: "center", margin: "22px 16px 10px" }}>
        <Link href="/nouveau/jeux" className="v2-bouton clair" style={{ border: "1px solid var(--v2-bord)" }}>
          <IcoV2 n="retour" t={14} c="#18432d" />Tous les jeux
        </Link>
      </div>
      <BarreBasse ici="/nouveau/jeux" />
    </>
  );
}
