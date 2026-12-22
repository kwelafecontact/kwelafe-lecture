import Link from "next/link";
import NavBas from "@/components/NavBas";
import LienSite from "@/components/LienSite";
import Ico from "@/components/Ico";
import EcouterEnfants, { type ThemeEcoute } from "@/components/EcouterEnfants";
import { contexte } from "@/lib/contexte";
import { tous } from "@/lib/cf";
import { MOTS_ENFANTS, THEMES_ENFANTS } from "@/lib/creole-enfants";
import { identVoix } from "@/lib/cle-voix";

export const dynamic = "force-dynamic";
export const metadata = { title: "Écouter · Coin des enfants · Kwélafé" };

/** Les enregistrements qui existent vraiment, pour n'afficher que des boutons qui marchent. */
async function clesExistantes(): Promise<Set<string>> {
  try {
    const l = await tous<{ cle: string }>("SELECT cle FROM voix WHERE serie = 'enfants' OR serie = 'phrases'");
    return new Set(l.map((x) => x.cle));
  } catch { return new Set(); }
}

export default async function PageEcouter() {
  await contexte({ suite: "/enfants/ecouter" });
  const cles = await clesExistantes();

  const themes: ThemeEcoute[] = THEMES_ENFANTS.map((t) => ({
    id: t.id, nom: t.nom, couleur: t.couleur,
    mots: MOTS_ENFANTS.filter((m) => m.theme === t.id).map((m) => {
      const id = identVoix(m.kr);
      const dispo = (langue: string) => {
        for (const serie of ["enfants", "phrases"]) {
          for (const suffixe of [langue, `${langue}-p`]) {
            const c = `${serie}/${id}/${suffixe}`;
            if (cles.has(c)) return c;
          }
        }
        return undefined;
      };
      return { id, kr: m.kr, fr: m.fr, emoji: m.emoji, cleKr: dispo("kr"), cleFr: dispo("fr") };
    }).filter((m) => m.cleKr || m.cleFr),
  })).filter((t) => t.mots.length > 0);

  const total = themes.reduce((n, t) => n + t.mots.length, 0);

  return (
    <>
      <main className="page page-creole-enfant">
        <Link href="/nouveau/enfants" className="retour"><span aria-hidden="true">←</span> Le Coin des enfants</Link>
        <header className="ce-entete bd-ecouter">
          <Ico n="tambour" t={56} />
          <div>
            <div className="eyebrow">Coin des enfants</div>
            <h1>Écouter</h1>
            <p>Touche un mot pour l'entendre en créole, puis en français. Ce sont nos vraies voix.</p>
          </div>
        </header>

        {total === 0 ? (
          <section className="panneau panneau-couleur">
            <h2>Les voix arrivent</h2>
            <p style={{ margin: "8px 0 16px" }}>Nous sommes en train d'enregistrer les mots du Coin des enfants, en créole et en français. En attendant, tu peux lire les mots avec les images.</p>
            <Link className="btn" href="/enfants/creole">Voir « Mon premier créole »</Link>
          </section>
        ) : (
          <>
            <p className="ecoute-compte">{total} mot{total > 1 ? "s" : ""} à écouter, et il en arrive d'autres chaque semaine.</p>
            <EcouterEnfants themes={themes} />
          </>
        )}
        <LienSite />
      </main>
      <NavBas />
    </>
  );
}
