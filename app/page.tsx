import { sessionAdmin } from "@/lib/admin";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import NavBas from "@/components/NavBas";
import CarteLivre, { Couverture } from "@/components/CarteLivre";
import Carrousel from "@/components/Carrousel";
import LienSite from "@/components/LienSite";
import BandeauVisiteur from "@/components/BandeauVisiteur";
import VersPortails from "@/components/VersPortails";
import { contexte } from "@/lib/contexte";
import { statistiques } from "@/lib/stats";
import { UNIVERS, config } from "@/lib/config";
import { PRIX, PHRASE_DECOUVERTE } from "@/lib/decouverte";
import { FORMATS, formatDe, sansDoublon } from "@/lib/formats";
import { leger } from "@/lib/leger";
import { tous, urlCouverture } from "@/lib/cf";
import { livresBientot } from "@/lib/donnees";
import { livresPopulaires } from "@/lib/populaires";
import PrevenirMoi from "@/components/PrevenirMoi";
import ArrivesVu from "@/components/ArrivesVu";
import Bienvenue from "@/components/Bienvenue";
import Zordi from "@/components/Zordi";
import EncartApprendre from "@/components/EncartApprendre";
import Agenda from "@/components/Agenda";
import CarteIle from "@/components/CarteIle";
import { unites } from "@/lib/apprendre";
import { zordiDuJour } from "@/lib/zordi";
import { bandeauNoelVisible, calendrierOuvert, jourDecembre } from "@/lib/noel";
import Ico from "@/components/Ico";
import RechercheRapide from "@/components/RechercheRapide";
import { jeuxOuverts as tousLesJeuxOuverts } from "@/lib/jeux/espace";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bibliothèque · Kwélafé" };

function salut() {
  const h = Number(new Date().toLocaleString("fr-FR", { hour: "numeric", hour12: false, timeZone: "Indian/Reunion" }));
  return h < 12 ? "Bonjour" : h < 18 ? "Bon après-midi" : "Bonsoir";
}

// Les six grandes portes de l'accueil. Couleurs assez foncées pour que le blanc reste lisible.
const ACCES = [
  { href: "/catalogue", ico: "livres", titre: "Les livres", sous: "Tous les livres Kwélafé", a: "#34ad58", b: "#1b7238", img: "carte-bibliotheque", mascotte: false },
  { href: "/livres", ico: "lire", titre: "Mes lectures", sous: "Reprendre où j'en suis", a: "#2a81c6", b: "#14537f", img: "carte-lectures", mascotte: false },
  { href: "/enfants", ico: "enfants", titre: "Coin des enfants", sous: "Jouer, colorier, apprendre", a: "#f08a24", b: "#c9511a", img: "carte-enfants", mascotte: false },
  { href: "/apprendre", ico: "creole", titre: "Apprendre le créole", sous: "Ti pa ti pa, chaque jour", a: "#5cc63a", b: "#2f8a12", img: "", mascotte: true },
  { href: "/jeux", ico: "jeux", titre: "Jeux péi", sous: "Quiz, mots fléchés, jardin", a: "#e04a35", b: "#a3221b", img: "carte-jeux", mascotte: false },
  { href: "/decouvrir", ico: "videos", titre: "Découvrir La Réunion", sous: "Vidéos et documentaires", a: "#1b94b3", b: "#0a5468", img: "carte-decouvrir", mascotte: false },
] as const;

export default async function Accueil() {
  if (config.studio) redirect("/studio"); // Kwélafé Studio n'a pas de bibliothèque : son accueil est /studio
  if (process.env.KWELAFE_NOUVEL_ACCUEIL === "1" || (await sessionAdmin())) redirect("/nouveau"); // nouvelle version : tout le monde si l'option est active, sinon les administrateurs seulement
  const { session, livres, progs, prog, acces, favoris, abonne } = await contexte({ ouvert: true });
  // Toutes ces lectures sont indépendantes : on les lance ensemble plutôt qu'à la file,
  // sinon chaque aller-retour vers la base s'ajoute au temps d'affichage de l'accueil.
  const [stats, bientot, lignesAlertes, reglageMot, populaires, jar, lignesCreole] = await Promise.all([
    statistiques(session.cid),
    livresBientot(),
    tous<{ livre_id: string; vu: number }>("SELECT livre_id, vu FROM alertes WHERE client_id = ?", session.cid).catch(() => []),
    tous<{ valeur: string }>("SELECT valeur FROM reglages WHERE cle = 'mot_du_mois'").catch(() => []),
    livresPopulaires(),
    cookies(),
    // Progrès d'Apprendre : le compte lui-même, ou le profil le plus avancé de la famille.
    session.visiteur
      ? Promise.resolve([])
      : tous<{ xp: number; serie: number; jour: string | null; finies: string }>(
          "SELECT xp, serie, jour, finies FROM apprendre_progres WHERE client_id = ? OR client_id LIKE ? ORDER BY xp DESC LIMIT 1",
          session.cid, `${session.cid}#%`,
        ).catch(() => []),
  ]);
  const mesAlertes = new Set(lignesAlertes.map((x) => x.livre_id));
  // Apprendre le créole : la série ne compte que si la dernière leçon date d'aujourd'hui ou d'hier.
  const unitesCreole = unites();
  const cr = lignesCreole[0];
  const jourRe = (d: Date) => new Date(d.getTime() + 4 * 3600000).toISOString().slice(0, 10);
  const aujRe = jourRe(new Date());
  const hierRe = jourRe(new Date(Date.now() - 86400000));
  const serieCreole = cr && (cr.jour === aujRe || cr.jour === hierRe) ? cr.serie : 0;
  let finiesCreole = 0;
  try { finiesCreole = Object.keys(JSON.parse(cr?.finies || "{}")).length; } catch {}
  const arrives = lignesAlertes
    .filter((x) => !x.vu)
    .map((x) => livres.find((l) => l.id === x.livre_id))
    .filter((l): l is NonNullable<typeof l> => !!l && l.publie);
  const motDuMois = reglageMot[0]?.valeur || "";
  const finMois = (() => { const n = new Date(); return Math.ceil((new Date(n.getFullYear(), n.getMonth() + 1, 1).getTime() - n.getTime()) / 864e5); })();
  const enCours = progs
    .filter((p) => !p.termine && p.pourcentage > 0)
    .map((p) => ({ p, l: livres.find((l) => l.id === p.livre_id) }))
    .filter((x) => x.l && acces.get(x.l.id))
    .slice(0, 6) as { p: (typeof progs)[number]; l: (typeof livres)[number] }[];
  const premier = enCours[0];
  const mystere = livres.find((l) => l.mystere_du_mois);
  const mesFavoris = livres.filter((l) => favoris.has(l.id));
  const lus = progs.filter((p) => p.termine).length;
  const objectif = Math.max(5, Math.min(60, Number(jar.get("kw_objectif")?.value) || 15));
  const visibles = sansDoublon(livres, acces);
  const une = mystere ?? [...visibles].sort((a, b) => b.cree_le.localeCompare(a.cree_le))[0];
  const nouveautes = [...visibles].sort((a, b) => b.cree_le.localeCompare(a.cree_le)).slice(0, 12);
  // Top 10 : les livres les plus ouverts par les lecteurs, complétés par les nouveautés
  const top: typeof livres = [];
  for (const id of [...populaires, ...nouveautes.map((l) => l.id), ...visibles.map((l) => l.id)]) {
    const l = visibles.find((x) => x.id === id);
    if (l && !top.includes(l)) top.push(l);
    if (top.length === 10) break;
  }

  // Recherche : la liste légère des livres et des jeux ouverts, pour chercher sans aller-retour.
  const pourRecherche = sansDoublon(livres, acces).map((l) => ({ slug: l.slug, titre: l.titre, resume: l.resume, univers: l.univers }));
  // Depuis la fusion du 5/12/2026, la recherche trouve tous les jeux ouverts, 2D et 3D.
  const jeuxOuverts = tousLesJeuxOuverts();

  return (
    <>
      <VersPortails />
      <main className="page">
        <div className="entete-accueil">
          <Link href="/portails" aria-label="Choisir un espace">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-kwelafe.webp" alt="Kwélafé Production" />
          </Link>
          <span className="entete-actions"><Link href="/reglages" className="changer-espace" aria-label="Réglages"><Ico n="reglages" t={20} /></Link><Link href="/portails" className="changer-espace"><Ico n="grille" t={16} /> Mes espaces</Link></span>
        </div>

        <header className="hero-accueil">
          <div className="hero-texte">
            <div className="hero-salut">{new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Indian/Reunion" })} · {salut()}{session.prenom ? ` ${session.prenom}` : ""} !</div>
            <div className="eyebrow hero-eyebrow">Votre bibliothèque</div>
            <h1>Tout un univers à découvrir.</h1>
            <p>Des lectures pour découvrir, comprendre et transmettre les richesses de La Réunion.</p>
          </div>
          <div className="hero-stats">
            <div className="stat-bulle feu"><b>{stats.serie}</b><span><Ico n="feu" t={15} /> jour{stats.serie > 1 ? "s" : ""} de suite</span></div>
            <div className="stat-bulle"><b>{stats.minutesAujourdhui}<small>/{objectif}</small></b><span><Ico n="horloge" t={15} /> min aujourd'hui</span>
              <i className="anneau" style={{ ["--p" as any]: `${Math.min(100, (stats.minutesAujourdhui / objectif) * 100)}%` }} /></div>
            <div className="stat-bulle"><b>{lus}</b><span><Ico n="livres" t={15} /> livre{lus > 1 ? "s" : ""} fini{lus > 1 ? "s" : ""}</span></div>
          </div>
        </header>

        {/* Les grandes portes tout en haut : on choisit son chemin dès l'arrivée. */}
        <section className="section">
<div className="bloc-editorial petit"><div className="eyebrow">Tout Kwélafé</div><h2>Où veux-tu aller ?</h2></div>
        <nav className="acces" aria-label="Accès rapides">
          {ACCES.map((a) => (
            <Link key={a.href} href={a.href} className={"acces-carte" + (a.img ? " illustree" : "") + (a.mascotte ? " mascotte" : "")}
                  style={{ ["--a" as any]: a.a, ["--b" as any]: a.b, ["--img" as any]: a.img ? `url(/kwelafe/cartes/${a.img}.webp)` : undefined }}>
              <span className="ac-ico"><Ico n={a.ico} t={32} /></span>
              <b>{a.titre}</b>
              <small>{a.sous}</small>
            </Link>
          ))}
        </nav>
        </section>

        {bandeauNoelVisible() && (
          <Link href="/noel" className="bandeau-noel">
            <span className="bn-num">{calendrierOuvert() ? Math.min(jourDecembre(), 24) : "1"}</span>
            <span className="bn-txt">
              <small className="bn-sur">Du 1er au 24 décembre</small>
              <b>Kalandriyé Kwélafé</b>
              <small>{calendrierOuvert()
                ? "Une case par jour : une sirandane, un mot péi, un lieu à deviner."
                : "Le calendrier de l'Avent s'ouvre le 1er décembre, à minuit."}</small>
            </span>
            <span className="bn-cta">{calendrierOuvert() ? "Ouvrir la case du jour" : "Voir le calendrier"}</span>
            <span className="bn-lampion" aria-hidden="true"><Ico n="lampion" t={120} /></span>
          </Link>
        )}

        <section className="section section-recherche">
          <RechercheRapide livres={pourRecherche} jeux={jeuxOuverts} />
        </section>

        {session.visiteur && <BandeauVisiteur />}
        <Bienvenue />

        {/* La porte « gratuit » : pour qui n'est pas abonné, une raison de revenir chaque jour. */}
        {!abonne && (
          <Link href="/gratuit" className="bandeau-gratuit">
            <span className="bg-ico"><Ico n="fete" t={34} /></span>
            <span>
              <b>Gratuit chaque jour</b>
              <small>Une sirandane, un mot créole, un quiz, un coloriage. Sans compte et sans carte bancaire.</small>
            </span>
            <span className="bg-cta">Voir ›</span>
          </Link>
        )}




















        {/* 1. Ce que je faisais : reprendre sa lecture passe avant tout le reste. */}

        {premier ? (
          <section aria-label="Continuer ma lecture">
            <div className="continuer">
              <Couverture livre={premier.l} />
              <div className="infos">
                <div className="texte-doux" style={{ fontSize: 14 }}>Continuer ma lecture</div>
                <h3>{premier.l.titre}</h3>
                <div className="barre"><i style={{ width: `${premier.p.pourcentage}%` }} /></div>
                <div className="texte-doux" style={{ fontSize: 14, marginTop: 6 }}>Lu à {Math.round(premier.p.pourcentage)} %</div>
                <Link className="btn" href={`/lire/${premier.l.slug}`}><Ico n="jouer" t={15} /> Reprendre</Link>
              </div>
            </div>
          </section>
        ) : (
          <section className="panneau panneau-couleur">
            <h2>Bienvenue dans ta bibliothèque</h2>
            <p style={{ margin: "6px 0 16px" }}>
              {abonne ? "Ton abonnement est actif : tous les livres marqués « Inclus » t'attendent." : "Retrouve ici les livres achetés sur la boutique Kwélafé."}
            </p>
            <Link className="btn" href="/livres">Voir mes livres</Link>
          </section>
        )}

        {/* 2. Le rendez-vous du jour, court. */}

        <Zordi z={zordiDuJour()} />

        {/* 3. Les livres, le cœur de l'app : les couvertures d'abord, puis les thèmes. */}

        <section className="section" aria-label="Les livres">
          <div className="bloc-editorial avec-lien">
            <div><div className="eyebrow">La bibliothèque</div><h2>Les livres</h2></div>
            <Link className="lien-tout" href="/catalogue">Voir tous les livres ›</Link>
          </div>
        </section>

        {arrives.length > 0 && (
          <section className="arrives">
            <ArrivesVu ids={arrives.map((l) => l.id)} />
            <div><div className="eyebrow"><Ico n="cloche" t={15} /> Ils sont arrivés !</div><h2>{arrives.length > 1 ? "Les livres que vous attendiez sont là" : "Le livre que vous attendiez est là"}</h2></div>
            <div className="arrives-liste">{arrives.map((l) => <Link key={l.id} href={`/livre/${l.slug}`}><Couverture livre={l} /></Link>)}</div>
          </section>
        )}

        {top.length >= 3 && (
          <section className="section">
            <div className="bloc-editorial petit"><div className="eyebrow">Coups de cœur</div><h2>Les livres les plus aimés</h2></div>
            <Carrousel libelle="Les livres les plus aimés"><div className="top10">
              {top.map((l, k) => (
                <Link key={l.id} href={`/livre/${l.slug}`} aria-label={`Numéro ${k + 1} : ${l.titre}`}>
                  <span className="rang" aria-hidden>{k + 1}</span>
                  <Couverture livre={l} verrouille={!acces.get(l.id)} />
                </Link>
              ))}
            </div></Carrousel>
          </section>
        )}

        <section className="section univers-accueil" aria-label="Les livres">
          <div className="bloc-editorial petit">
            <div className="eyebrow">Par thème</div><h2>Choisis ton univers</h2>
          </div>
          <div className="univers">
            {UNIVERS.map((u) => (
              <Link key={u.id} href={`/univers/${u.id}`} className="tuile" style={{ ["--c" as any]: u.couleur, ["--cc" as any]: u.clair }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="vignette" src={u.image} alt="" width={68} height={68} />
                <b>{u.nom}</b>
                <small>{livres.filter((l) => l.univers === u.id).length ? `${sansDoublon(livres.filter((l) => l.univers === u.id)).length} livres` : "Bientôt"}</small>
              </Link>
            ))}
          </div>
        </section>

        {bientot.length > 0 && (
          <section className="section">
            <div className="bloc-editorial petit"><div className="eyebrow">Ça arrive</div><h2>Bientôt dans l'app</h2><p className="texte-doux">Votre bibliothèque grandit chaque mois. Voici les prochains livres.</p></div>
            <Carrousel libelle="Bientôt dans l'app"><div className="rangee-bientot">
              {bientot.map((l) => (
                <div key={l.id} className="bientot-carte">
                  <div className="bientot" aria-label={`${l.titre}, bientôt disponible`}>
                    <Couverture livre={l} />
                    <span className="badge-bientot">{l.sortie_le ? new Date(l.sortie_le + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "Bientôt"}</span>
                  </div>
                  <PrevenirMoi livre={l.id} deja={mesAlertes.has(l.id)} />
                </div>
              ))}
            </div></Carrousel>
          </section>
        )}

        {mystere && (
          <Link href={`/livre/${mystere.slug}`} className="mystere-mois">
            <Couverture livre={mystere} />
            <div><div className="eyebrow"><Ico n="loupe" t={15} /> Le mystère du mois</div><h2>{mystere.titre}</h2><p>Un nouveau mystère arrive dans <b>{finMois} jour{finMois > 1 ? "s" : ""}</b>.</p></div>
          </Link>
        )}

        {/* 4. Les grands espaces, chacun une fois. */}

        <Link href="/enfants" className="encart-enfants">
          <div><div className="eyebrow">Coin des enfants</div><h2>Grandir avec son île.</h2><p>Des activités simples, joyeuses et éducatives pour apprendre et transmettre en famille.</p></div>
          <Ico n="enfants" t={54} className="ee-emoji" />
        </Link>

        {!session.eleve && (
          <EncartApprendre
            serie={serieCreole}
            xp={cr?.xp || 0}
            finies={finiesCreole}
            total={unitesCreole.length}
            mots={unitesCreole.reduce((n, u) => n + u.mots.length, 0)}
          />
        )}

        <Link href="/jeux" className="encart-jeux">
          <div><div className="eyebrow">Jeux péi</div><h2>Apprendre en s'amusant.</h2><p>Quiz sur l'île, mots fléchés en créole, sirandanes, jardin péi, mémoire des objets lontan. Les mots fléchés, le mot péi du jour et les neuf jeux de l'École sont ouverts à tous.</p></div>
          <Ico n="jeux" t={54} className="ee-emoji" />
        </Link>

        <Link href="/decouvrir" className="encart-decouvrir">
          <div><div className="eyebrow">Vidéos et documentaires</div><h2>Découvrir La Réunion</h2><p>Le volcan, les cirques, les coraux, la vanille, les objets lontan, les animaux de l'île : des vidéos éducatives choisies pour toute la famille.</p></div>
          <Ico n="videos" t={54} className="ee-emoji" />
        </Link>

        <CarteIle />

        {/* 5. Ce qui vient, et le mot de l'éditrice. */}

        <Agenda />


        {motDuMois && (
          <section className="mot-du-mois">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/apprendre/mascotte.webp" alt="" />
            <div><div className="eyebrow">Le mot du mois</div><p>{motDuMois}</p><small>Kwélafé</small></div>
          </section>
        )}

        {!abonne && (
          <section className="section panneau panneau-couleur" style={{ textAlign: "center" }}>
            <h2>Commencez, c’est offert</h2>
            <p style={{ margin: "8px 0 14px" }}>{PHRASE_DECOUVERTE} Pour toute la bibliothèque, vos 7 premiers jours sont offerts, puis {PRIX.mois} par mois ({PRIX.anParMois} par mois avec l'abonnement annuel).</p>
            <div className="enf-abo-boutons">
              <Link className="btn" href="/enfants/mon-ile">Essayer maintenant</Link>
              <a className="btn secondaire" href={config.abonnementUrl}>Commencer mes 7 jours</a>
            </div>
          </section>
        )}
        <LienSite />
      </main>
      <NavBas />
    </>
  );
}
