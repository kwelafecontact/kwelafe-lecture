import Link from "next/link";
import { contexte } from "@/lib/contexte";
import { urlCouverture } from "@/lib/cf";
import { zordiDuJour } from "@/lib/zordi";
import { etatLetchis } from "@/lib/letchis";
import { titreLivreAffiche } from "@/lib/v2/titre-livre";
import { COULEURS, SCENE_DEFAUT } from "@/lib/v2/scenes";
import { nouveautes } from "@/lib/jeux/espace";
import { sansDoublon } from "@/lib/formats";
import BarreBasse from "@/components/v2/BarreBasse";
import Jetons from "@/components/v2/Jetons";
import DefiDuJour from "@/components/v2/DefiDuJour";
import { Scene } from "@/components/v2/Scene";
import IcoV2 from "@/components/v2/IcoV2";
import HeroIle from "@/components/v2/HeroIle";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kwélafé" };

const PORTES = [
  { href: "/nouveau/lecture", nom: "Lire", texte: "Histoires et livres", image: "/kwelafe/portes/porte-lire.webp", classe: "lire" },
  { href: "/nouveau/jeux", nom: "Jouer", texte: "Défis et jeux péi", image: "/kwelafe/portes/porte-jouer.webp", classe: "jouer" },
  { href: "/nouveau/apprendre", nom: "Apprendre", texte: "Le créole, jour après jour", image: "/kwelafe/portes/porte-apprendre.webp", classe: "apprendre" },
  { href: "/nouveau/enfants", nom: "Enfants", texte: "Un coin pour eux", image: "/kwelafe/portes/porte-famille.webp", classe: "enfants" },
];

export default async function AccueilV2() {
  const { livres, progs, favoris, session, acces } = await contexte();
  const portefeuille = await etatLetchis(session).catch(() => ({ actif: false as const }));
  const solde = portefeuille.actif ? portefeuille.solde : 0;
  const serieServeur = portefeuille.actif ? portefeuille.serie : 0;
  const neufs = nouveautes(!!session.admin, 3);
  const aLire = sansDoublon(livres, acces).sort((a, b) => b.cree_le.localeCompare(a.cree_le)).slice(0, 8);
  const commences = progs.length;
  const finis = progs.filter((p) => p.termine).length;
  const zordi = zordiDuJour();
  const dateJour = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Indian/Reunion" }).toUpperCase();
  // Le livre en cours : la dernière progression qui n'est pas finie
  const encours = progs.find((p) => !p.termine);
  const livre = encours ? livres.find((l) => l.id === encours.livre_id) : undefined;

  return (
    <>
      <section className="v2-imm-bloc">
        <div className="v2-imm-hero">
          <HeroIle />
          <div className="v2-imm-voile" aria-hidden="true" />
          <div className="v2-imm-haut">
            <Link href="/nouveau" className="v2-imm-marque" aria-label="Kwélafé, accueil">Kwélafé</Link>
            <div className="v2-imm-actions">
              <Jetons solde={solde} serieServeur={serieServeur} />
              <Link href="/nouveau/reglages" className="v2-rond" aria-label="Réglages"><IcoV2 n="reglages" t={17} c="#18432d" /></Link>
              <Link href="/nouveau/mon-espace" className="v2-imm-avatar" aria-label="Mon profil">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/pictos/avatars/avatar-paille-en-queue.webp" alt="" width={40} height={40} />
              </Link>
            </div>
          </div>
          <div className="v2-imm-texte">
            <span>{dateJour}</span>
            <h1>{session.prenom ? `Bonjour, ${session.prenom}` : "Bonjour !"}</h1>
          </div>
        </div>

        {livre ? (
          <div className="v2-imm-reprise">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={urlCouverture(livre.couverture) || "/kwelafe/portes/porte-lire.webp"} alt="" width={56} height={76} />
            <div className="v2-imm-reprise-corps">
              <small>REPRENDRE MA LECTURE</small>
              <b>{titreLivreAffiche(livre)}</b>
              <div className="v2-imm-jauge"><i style={{ width: `${Math.max(3, Math.min(100, encours!.pourcentage))}%` }} /></div>
            </div>
            <Link href={`/lire/${livre.slug}`} className="v2-imm-lecture" aria-label={`Continuer : ${titreLivreAffiche(livre)}`}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="#17331f" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
            </Link>
          </div>
        ) : (
          <div className="v2-imm-reprise">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/kwelafe/portes/porte-lire.webp" alt="" width={56} height={56} style={{ objectFit: "contain" }} />
            <div className="v2-imm-reprise-corps">
              <small>POUR COMMENCER</small>
              <b>Choisis une première histoire</b>
            </div>
            <Link href="/nouveau/lecture" className="v2-imm-lecture" aria-label="Voir les livres">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="#17331f" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
            </Link>
          </div>
        )}

        <DefiDuJour />

        <div className="v2-imm-portes">
          {PORTES.map((p) => (
            <Link key={p.href} href={p.href} className={`v2-imm-porte v2-imm-${p.classe}`}>
              <b>{p.nom}</b>
              <span>{p.texte}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image} alt="" width={96} height={96} loading="eager" />
            </Link>
          ))}
        </div>
      </section>

      <section className="v2-section">
        <div className="v2-section-tete">
          <h2>Aujourd&apos;hui sur Kwélafé</h2><i />
        </div>
      </section>

      <Link href={zordi.lien.href} className="kw-zordi">
        <span className="kw-zordi-pico" aria-hidden="true">💡</span>
        <span><b>ZORDI MI APRANN · {zordi.eyebrow.toUpperCase()}</b>
        <p><strong>{zordi.titre}</strong> {zordi.question}</p></span>
      </Link>

      {neufs.length > 0 && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>Nouveau dans les jeux</h2><i /><Link href="/nouveau/jeux" className="v2-voir-tout">Tous les jeux</Link></div>
          <div className="v2-scenes" style={{ margin: "11px 0 0", padding: 0 }}>
            {neufs.map((j) => (
              <Scene key={j.ref} href={`/nouveau/jeu/${j.troisD ? "3d-" : ""}${j.id}`} nom={j.titre}
                image={j.image || SCENE_DEFAUT.image} couleur={COULEURS.ocre} />
            ))}
          </div>
        </section>
      )}

      {aLire.length > 0 && (
        <section className="v2-section">
          <div className="v2-section-tete"><h2>À lire en ce moment</h2><i /><Link href="/nouveau/lecture" className="v2-voir-tout">Toute la lecture</Link></div>
          <div className="v2-rangee-couv">
            {aLire.map((l) => (
              <Link key={l.id} href={`/nouveau/livre/${l.slug}`} aria-label={titreLivreAffiche(l)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <i className="v2-couv"><img src={urlCouverture(l.couverture) || "/kwelafe/portes/porte-lire.webp"} alt="" width={120} height={194} loading="lazy" /></i>
                <span>{titreLivreAffiche(l)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Link href="/nouveau/mon-espace" className="v2-mon-espace" aria-label="Mon espace : ma progression et mes favoris">
        <div className="v2-mon-espace-tete"><b>Mon espace</b><span>Ma progression et mes favoris <IcoV2 n="fleche" t={13} c="#18432d" /></span></div>
        <div className="v2-stats">
          <div><strong>{commences}</strong><small>{commences > 1 ? "livres commencés" : "livre commencé"}</small></div>
          <div><strong>{finis}</strong><small>{finis > 1 ? "livres finis" : "livre fini"}</small></div>
          <div><strong>{favoris.size}</strong><small>{favoris.size > 1 ? "favoris" : "favori"}</small></div>
        </div>
      </Link>

      <footer className="v2-pied">
        <div className="v2-lisere-pied" aria-hidden="true"><i /><i /><i /><i /></div>
        <p className="v2-devise">Préserver aujourd&apos;hui ce que nous voulons transmettre demain.</p>
        <nav aria-label="Informations">
          <Link href="/cgu">Conditions</Link>
          <Link href="/confidentialite">Confidentialité</Link>
          <Link href="/mentions-legales">Mentions légales</Link>
          <a href="https://kwelafeproduction.com">kwelafeproduction.com</a>
        </nav>
      </footer>
      <BarreBasse ici="/nouveau" />
    </>
  );
}
