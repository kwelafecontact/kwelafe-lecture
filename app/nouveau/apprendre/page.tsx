import Link from "next/link";
import { contexte } from "@/lib/contexte";
import { unites } from "@/lib/apprendre";
import { RAYONS_APPRENDRE, COULEURS } from "@/lib/v2/scenes";
import { JEUX_ECOLE } from "@/lib/ecole-jeux";
import Entete from "@/components/v2/Entete";
import BarreBasse from "@/components/v2/BarreBasse";
import { Bande } from "@/components/v2/Scene";
import JaugeApprendre from "@/components/v2/JaugeApprendre";
import IcoV2 from "@/components/v2/IcoV2";
import Trait from "@/components/v2/Trait";
import Medaillon from "@/components/Medaillon";

export const dynamic = "force-dynamic";
export const metadata = { title: "Apprendre · Kwélafé" };

const GESTES: [string, string][] = [
  ["Écouter", "casque"], ["Répéter", "micro"], ["Associer", "associer"], ["Comprendre", "livre"],
];

const ICO_ECOLE: Record<string, string> = {
  "mots-creoles": "son", paires: "associer", sirandanes: "etoile", "qui-mange-qui": "oiseau",
  chaine: "associer", "vrai-faux": "marque", plantes: "montagnes", volcan: "montagnes", tisanerie: "maison",
};

export default async function PortailApprendre() {
  await contexte();
  const liste = unites();
  const premiere = liste[0];
  const mot = premiere?.mots[0];

  return (
    <>
      <Entete titre="Apprendre" />

      <div className="v2-bandeau">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/kwelafe/bandeaux/bandeau-apprendre.webp" alt="" width={820} height={132} />
      </div>

      {/* Le parcours de créole, au centre de l'espace */}
      <div className="v2-reprise" style={{ display: "block", padding: "16px 15px 14px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
          <div style={{ display: "flex", gap: 9 }}>
            <span className="v2-barre-or" style={{ minHeight: 42 }} />
            <div>
              <h2 style={{ fontSize: 21 }}>Le créole réunionnais</h2>
              <small style={{ display: "block", fontSize: 12.5, color: "var(--v2-doux)", marginTop: 3 }}>
                {liste.length} unités · {premiere?.titre}
              </small>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/apprendre/mascotte-detouree.webp" alt="" width={52} height={47}
            style={{ width: 52, height: 47, objectFit: "contain", flex: "0 0 auto" }} />
        </div>

        <JaugeApprendre total={liste.length} cle="kw-apprendre-v1" />

        <div className="v2-etapes">
          {GESTES.map(([nom, ico], i) => (
            <span key={nom} className={`v2-etape${i === 0 ? " active" : ""}`}>
              <i><IcoV2 n={ico} t={22} c={i === 0 ? "#fff" : "#18432d"} /></i>
              <span>{nom}</span>
            </span>
          ))}
        </div>

        {mot && (
          <div style={{ marginTop: 14, borderRadius: 19, overflow: "hidden", position: "relative", height: 84 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/kwelafe/bandeaux/bandeau-creole.webp" alt="" width={660} height={84}
              style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "40% 55%", display: "block" }} />
            <span aria-hidden="true" style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg,rgba(14,61,34,.88) 0%,rgba(14,61,34,.5) 55%,rgba(14,61,34,.1) 100%)" }} />
            <span style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#fff" }}>
              <small style={{ display: "block", fontSize: 11.5, letterSpacing: ".6px", textTransform: "uppercase", opacity: .85 }}>Le mot de l&apos;étape</small>
              <b style={{ display: "block", fontFamily: "var(--v2-titre)", fontSize: 23, lineHeight: 1.1, marginTop: 1 }}>{mot.kr}</b>
              <small style={{ display: "block", fontSize: 13, opacity: .92 }}>{mot.fr}</small>
            </span>
            <Link href="/apprendre" className="v2-bouton clair" style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", padding: "10px 15px", minHeight: 0 }}>
              Continuer<IcoV2 n="fleche" t={12} c="#18432d" />
            </Link>
          </div>
        )}
      </div>

      {RAYONS_APPRENDRE.map((r) => (
        <Bande key={r.href + r.nom} href={r.href} nom={r.nom} sous={r.sous} image={r.image} couleur={r.couleur} picto={r.picto} />
      ))}

      {/* Les neuf jeux de l'École */}
      <section className="v2-section">
        <div className="v2-section-tete"><h2>Les jeux de l&apos;École</h2><i /></div>
        <p style={{ fontSize: 13, color: "var(--v2-doux)", marginTop: 6 }}>Tirés de nos livres, utilisés en classe, ouverts à tout le monde.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, marginTop: 12 }}>
          {JEUX_ECOLE.map((j) => (
            <Link key={j.id} href={`/ecole/jeux/${j.id}`}
              style={{ background: "var(--v2-carte)", border: "1px solid var(--v2-bord)", borderRadius: 18, padding: "13px 8px", textAlign: "center", display: "block" }}>
              <Medaillon illu={j.illu} ico={ICO_ECOLE[j.id] || "jeux"} t={44} />
              <b style={{ display: "block", fontFamily: "var(--v2-titre)", fontSize: 13, fontWeight: 600, color: "var(--v2-vert)", marginTop: 6, lineHeight: 1.2 }}>{j.titre}</b>
            </Link>
          ))}
        </div>
      </section>

      <Bande href="/nouveau/enfants" nom="Le Coin des enfants" sous="Les premiers mots, en douceur"
        image="/kwelafe/bandeaux/bandeau-enfants.webp" couleur={COULEURS.vegetal} />

      <div style={{ textAlign: "center", margin: "22px 0 10px" }}><Trait l={120} h={9} /></div>
      <BarreBasse ici="/nouveau/apprendre" />
    </>
  );
}
