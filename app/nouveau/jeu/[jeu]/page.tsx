import Link from "next/link";
import { notFound } from "next/navigation";
import { contexte } from "@/lib/contexte";
import { carteJeu, CATEGORIES_ESPACE, cartesDe } from "@/lib/jeux/espace";
import { ficheStudio, imageStudio, aCaptures } from "@/lib/studio-fiches";
import { SCENE_JEUX, SCENE_DEFAUT, COULEURS } from "@/lib/v2/scenes";
import Entete from "@/components/v2/Entete";
import BarreBasse from "@/components/v2/BarreBasse";
import IcoV2 from "@/components/v2/IcoV2";
import Trait from "@/components/v2/Trait";

export const dynamic = "force-dynamic";

/** « 3d-koup-koup » désigne le jeu 3D « koup-koup ». */
const lire = (p: string) => (p.startsWith("3d-") ? `3d:${p.slice(3)}` : p);

export async function generateMetadata({ params }: { params: Promise<{ jeu: string }> }) {
  const j = carteJeu(lire((await params).jeu), true);
  return { title: j ? `${j.titre} · Kwélafé` : "Jeux · Kwélafé" };
}

export default async function FicheJeuV2({ params }: { params: Promise<{ jeu: string }> }) {
  const { jeu } = await params;
  const { session } = await contexte();
  const j = carteJeu(lire(jeu), !!session.admin);
  if (!j) notFound();

  const f = ficheStudio(j.id);
  const captures = aCaptures(j.id);
  // La catégorie d'où vient ce jeu, pour proposer ses voisins
  const cat = CATEGORIES_ESPACE.find((c) => (c.jeux || []).includes(j.ref));
  const voisins = cat ? cartesDe(cat, !!session.admin).filter((v) => v.ref !== j.ref).slice(0, 3) : [];
  const couleur = cat ? (SCENE_JEUX[cat.id] || SCENE_DEFAUT).couleur : COULEURS.vert;

  return (
    <>
      <Entete titre="" retour={cat ? `/nouveau/jeux/${cat.id}` : "/nouveau/jeux"} />

      <div style={{ margin: "10px 16px 0", borderRadius: "var(--v2-r-carte)", overflow: "hidden", boxShadow: "var(--v2-ombre-haute)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={captures && f ? imageStudio(j.id, f.vedette) : j.image || SCENE_DEFAUT.image} alt=""
          width={820} height={196} style={{ width: "100%", height: 196, objectFit: "cover", display: "block" }} />
      </div>

      <div style={{ textAlign: "center", marginTop: 14, padding: "0 22px" }}>
        <h1 style={{ fontSize: 32 }}>{j.titre}</h1>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 9 }}><Trait l={96} h={9} /></div>
        <p style={{ marginTop: 10, fontSize: 14.5, lineHeight: 1.45, color: "#3f5247" }}>{f?.intro || j.accroche}</p>
      </div>

      <div className="v2-infos">
        <div>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 4 }}><IcoV2 n="personnes" t={20} c="#6b7a6f" /></div>
          <small>Se joue</small><b>En famille</b>
        </div>
        <div>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 4 }}><IcoV2 n="horloge" t={20} c="#6b7a6f" /></div>
          <small>Sur</small><b>Doigt ou souris</b>
        </div>
        <div>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 4 }}><IcoV2 n="barres" t={20} c="#6b7a6f" /></div>
          <small>Accès</small><b>Offert</b>
        </div>
      </div>

      <div style={{ margin: "15px 16px 0" }}>
        <Link href={j.href} className="v2-bouton grand">
          <IcoV2 n="jouer" t={22} c="#fff" />Jouer maintenant
        </Link>
      </div>

      {f && f.regles.length > 0 && (
        <div className="v2-encadre">
          <h2>Comment on joue</h2>
          <ol style={{ margin: "9px 0 0", padding: 0, listStyle: "none", display: "grid", gap: 9 }}>
            {f.regles.map((r, i) => (
              <li key={i} style={{ display: "flex", gap: 10, fontSize: 13.5, lineHeight: 1.5 }}>
                <span style={{ flex: "0 0 auto", width: 22, height: 22, borderRadius: "50%", background: couleur, color: "#fff", fontSize: 12, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{i + 1}</span>
                <span>{r}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {captures && f && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>En images</h2><i /></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, marginTop: 11 }}>
            {([1, 2, 3] as const).map((n) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={n} src={imageStudio(j.id, n)} alt={f.legendes[n - 1]} width={240} height={78} loading="lazy"
                style={{ width: "100%", height: 78, objectFit: "cover", borderRadius: 16, boxShadow: "var(--v2-ombre)" }} />
            ))}
          </div>
        </section>
      )}

      {voisins.length > 0 && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>Dans le même esprit</h2><i /></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, marginTop: 11 }}>
            {voisins.map((v) => (
              <Link key={v.ref} href={`/nouveau/jeu/${v.troisD ? "3d-" : ""}${v.id}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={v.image || SCENE_DEFAUT.image} alt="" width={240} height={78} loading="lazy"
                  style={{ width: "100%", height: 78, objectFit: "cover", borderRadius: 16, boxShadow: "var(--v2-ombre)" }} />
                <span style={{ display: "block", fontFamily: "var(--v2-titre)", fontSize: 13.5, fontWeight: 600, color: "var(--v2-vert)", marginTop: 6, textAlign: "center", lineHeight: 1.2 }}>{v.titre}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div style={{ height: 18 }} />
      <BarreBasse ici="/nouveau/jeux" />
    </>
  );
}
