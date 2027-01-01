import Link from "next/link";
import { contexte } from "@/lib/contexte";
import { unites } from "@/lib/apprendre";
import { RAYONS_APPRENDRE } from "@/lib/v2/scenes";
import { JEUX_ECOLE } from "@/lib/ecole-jeux";
import HeroSection from "@/components/v2/HeroSection";
import BarreBasse from "@/components/v2/BarreBasse";
import IcoV2 from "@/components/v2/IcoV2";
import CheminApprendre from "@/components/v2/CheminApprendre";
import "./apprendre.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Apprendre | Kwélafé" };

export default async function PortailApprendre() {
  await contexte();
  const liste = unites();
  const mot = liste[0]?.mots[0];

  return (
    <>
      <HeroSection photo="/kwelafe/lieux-photos/cilaos.webp" ton="brume" surtitre="APPRENDRE LE PÉI"
        titre="Un peu de péi, chaque jour" sous="Écoute, joue et découvre à ton rythme." retour="/nouveau" />
      <main className="v2-apprendre">
        <section className="v2-cours" aria-labelledby="titre-creole">
          <div className="v2-cours-tete">
            <div>
              <span className="v2-sur-titre">TON PARCOURS</span>
              <h2 id="titre-creole">Le créole réunionnais</h2>
              <p>{liste.length} unités · Pour commencer : {liste[0]?.titre ?? "les salutations"}</p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/apprendre/mascotte-detouree.webp" alt="" width={96} height={86} />
          </div>
          <CheminApprendre unites={liste.slice(0, 8).map((u) => ({ id: u.id, titre: u.titre, couleur: u.couleur }))} cle="kw-apprendre-v1" total={liste.length} />
          {mot && (
            <div className="v2-mot">
              <span className="v2-mot-icone"><IcoV2 n="casque" t={24} c="#18432d" /></span>
              <div><small>Un mot à découvrir</small><strong>{mot.kr}</strong><span>{mot.fr}</span></div>
            </div>
          )}
          <Link href="/apprendre" className="v2-bouton v2-cours-action">
            Accéder au parcours <IcoV2 n="fleche" t={16} c="#fff" />
          </Link>
          <p className="v2-cours-rythme">Écouter · Répéter · Associer · Comprendre</p>
        </section>

        <section className="v2-apprendre-section" aria-labelledby="titre-themes">
          <div className="v2-section-intro"><h2 id="titre-themes">À explorer</h2><p>Choisis ce qui te donne envie aujourd’hui.</p></div>
          <div className="v2-themes">
            {RAYONS_APPRENDRE.map((r, i) => (
              <Link href={r.href} key={r.href + r.nom} className="v2-theme">
                <span className="v2-theme-num">0{i + 1}</span>
                <span className="v2-theme-texte"><strong>{r.nom}</strong><small>{r.sous}</small></span>
                <span className="v2-theme-fleche"><IcoV2 n="fleche" t={15} c="#18432d" /></span>
              </Link>
            ))}
          </div>
        </section>

        <section className="v2-apprendre-section" aria-labelledby="titre-ecole">
          <div className="v2-section-intro"><h2 id="titre-ecole">Les jeux de l’École</h2><p>Des jeux tirés de nos livres, ouverts à tout le monde.</p></div>
          <div className="v2-ecole-grille">
            {JEUX_ECOLE.map((j) => (
              <Link key={j.id} href={`/ecole/jeux/${j.id}`} className="v2-ecole-jeu">
                <span>{j.titre}</span><IcoV2 n="fleche" t={14} c="#18432d" />
              </Link>
            ))}
          </div>
        </section>

        <Link href="/nouveau/creole" className="v2-enfants-passerelle">
          <div><small>LA LANGUE DE L’ÎLE</small><strong>Le portail du créole</strong><span>Des mots à écouter, des livres à lire.</span></div>
          <IcoV2 n="fleche" t={18} c="#18432d" />
        </Link>

        <Link href="/nouveau/ile" className="v2-enfants-passerelle">
          <div><small>COMPRENDRE ET AIMER L’ÎLE</small><strong>Découvrir La Réunion</strong><span>La carte, l’histoire, les 24 communes.</span></div>
          <IcoV2 n="fleche" t={18} c="#18432d" />
        </Link>

        <Link href="/nouveau/enfants" className="v2-enfants-passerelle">
          <div><small>À PARTAGER EN FAMILLE</small><strong>Le Coin des enfants</strong><span>Des histoires et des premiers mots en douceur.</span></div>
          <IcoV2 n="fleche" t={18} c="#18432d" />
        </Link>
      </main>
      <BarreBasse ici="/nouveau/apprendre" />
    </>
  );
}
