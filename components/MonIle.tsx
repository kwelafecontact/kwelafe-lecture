"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { etatIle } from "@/lib/ile";
import { fx, preparerFx } from "@/lib/kwfx";

// Mon île à construire (lot 1) : une commune, trois bâtiments.
// Les letchis gagnés dans les jeux lancent les chantiers ; jouer les termine ; l'île rapporte des letchis chaque jour.
// Effets : KwFX (clic, bonne, niveau, pépite) + envol de letchis entre le compteur et l'île.
type Etat = Extract<Awaited<ReturnType<typeof etatIle>>, { actif: true }>;
type Bat = Etat["batiments"][number];

const IMG_LETCHI = "/visuels/letchi-precieux.webp";
const VUS = "kw-ile-finis-vus";
const SCENE_3D = "/jeux-3d/mon-ile/index.html";

/** Fait voler quelques letchis d'un élément à un autre (Web Animations, sans dépendance). */
function envol(de: Element | null, vers: Element | null, n = 8) {
  if (!de || !vers || typeof document === "undefined") return;
  const a = de.getBoundingClientRect(), b = vers.getBoundingClientRect();
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
  for (let i = 0; i < n; i++) {
    const img = document.createElement("img");
    img.src = IMG_LETCHI; img.alt = ""; img.width = 26; img.height = 26;
    img.style.cssText = "position:fixed;left:0;top:0;z-index:9999;pointer-events:none;filter:drop-shadow(0 0 8px rgba(255,90,140,.9))";
    document.body.appendChild(img);
    const dx = (Math.random() - 0.5) * 90, dy = -30 - Math.random() * 50;
    const anim = img.animate([
      { transform: `translate(${x0 - 13}px, ${y0 - 13}px) scale(.6)`, opacity: 0 },
      { transform: `translate(${x0 + dx - 13}px, ${y0 + dy - 13}px) scale(1.1)`, opacity: 1, offset: 0.35 },
      { transform: `translate(${x1 - 13}px, ${y1 - 13}px) scale(.7)`, opacity: 0.2 },
    ], { duration: 950 + Math.random() * 350, delay: i * 70, easing: "cubic-bezier(.45,.05,.3,1)", fill: "forwards" });
    anim.onfinish = () => img.remove();
    anim.oncancel = () => img.remove();
  }
}

function lireVus(): string[] {
  try { const v = JSON.parse(localStorage.getItem(VUS) || "[]"); return Array.isArray(v) ? v.map(String) : []; } catch { return []; }
}
function ecrireVus(ids: string[]) { try { localStorage.setItem(VUS, JSON.stringify(ids)); } catch { /* stockage indisponible : sans conséquence */ } }

/** Le village en 3D : la vraie carte de La Réunion (même île que Plas Péi), où le jeu dessine les trois terrains.
 *  La page 3D ne connaît pas les règles : on lui envoie l'état, elle prévient quand on touche un terrain. */
function Village3D({ batiments, recolte, onClic, envoyerRecolte }: { batiments: Bat[]; recolte: number; onClic: (id: string) => void; envoyerRecolte: React.MutableRefObject<(() => void) | null> }) {
  const cadre = useRef<HTMLIFrameElement>(null);
  const pret = useRef(false);
  const dernier = useRef<{ batiments: Bat[]; recolte: number }>({ batiments, recolte });
  dernier.current = { batiments, recolte };

  const envoyer = () => {
    const f = cadre.current?.contentWindow;
    if (!f || !pret.current) return;
    const { batiments: bs, recolte: r } = dernier.current;
    f.postMessage({ kw: "ile", type: "etat", recolte: r, batiments: bs.map((b) => ({ id: b.id, nom: b.nom, etat: b.etat, points: b.points, cible: b.cible })) }, window.location.origin);
  };

  useEffect(() => {
    const ecouter = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== cadre.current?.contentWindow || !e.data || e.data.kw !== "ile") return;
      if (e.data.type === "pret") { pret.current = true; envoyer(); }
      else if (e.data.type === "clic" && typeof e.data.id === "string") onClic(e.data.id);
    };
    window.addEventListener("message", ecouter);
    envoyerRecolte.current = () => cadre.current?.contentWindow?.postMessage({ kw: "ile", type: "recolte" }, window.location.origin);
    return () => { window.removeEventListener("message", ecouter); envoyerRecolte.current = null; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(envoyer, [batiments, recolte]);

  return (
    <iframe ref={cadre} className="ile-scene ile-scene-3d" src={SCENE_3D} title="Ton village sur la carte de La Réunion : la kaz, le champ de canne et le verger de letchis" allow="autoplay" loading="eager" />
  );
}

export default function MonIle({ depart }: { depart: Etat }) {
  const [etat, setEtat] = useState<Etat>(depart);
  const [message, setMessage] = useState<{ texte: string; bon?: boolean } | null>(null);
  const [occupe, setOccupe] = useState<string | null>(null);
  const compteur = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const envoyerRecolte = useRef<(() => void) | null>(null);
  const [focus, setFocus] = useState<string | null>(null);

  useEffect(() => {
    void preparerFx({ theme: "reunion", public: "enfant", mode: "trankil", jeu: "mon-ile", maitre: false });
    // un chantier terminé depuis ta dernière visite : on le fête à l'ouverture
    const vus = lireVus();
    const nouveaux = depart.batiments.filter((b) => b.etat === "fini" && !vus.includes(b.id));
    ecrireVus(depart.batiments.filter((b) => b.etat === "fini").map((b) => b.id));
    if (nouveaux.length) {
      setMessage({ texte: nouveaux.length === 1 ? `Ton chantier est terminé : ${nouveaux[0].nom.toLowerCase()} est prêt !` : "Tes chantiers sont terminés, ton île a grandi !", bon: true });
      window.setTimeout(() => fx("niveau", scene.current, { transition: false }), 700);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Un terrain touché sur la carte : on amène sa carte sous les yeux, avec un petit clignotement. */
  function montrerCarte(id: string) {
    setFocus(id);
    document.getElementById("ile-carte-" + id)?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => setFocus((f) => (f === id ? null : f)), 1600);
  }

  async function appeler(corps: Record<string, unknown>) {
    return fetch("/api/ile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) }).then((r) => r.json()).catch(() => null);
  }

  async function lancer(b: Bat) {
    if (occupe) return;
    setMessage(null);
    if (etat.solde < b.cout) {
      setMessage({ texte: `Il te manque ${b.cout - etat.solde} letchis : une petite partie à ${b.jeuTitre} et c'est bon !` });
      return;
    }
    setOccupe(b.id);
    const rep = await appeler({ action: "lancer", id: b.id });
    setOccupe(null);
    if (!rep?.ok) {
      if (rep?.actif) setEtat(rep);
      setMessage({ texte: rep?.raison === "solde" ? "Il te manque quelques letchis : une petite partie et c'est bon !" : "Le chantier n'a pas pu démarrer. Réessaie dans un instant." });
      return;
    }
    envol(compteur.current, scene.current, 7);
    fx("clic", scene.current);
    window.setTimeout(() => fx("bonne", scene.current), 500);
    setEtat(rep);
    setMessage({ texte: `Le chantier de ${b.nom.toLowerCase()} est lancé. Joue à ${b.jeuTitre} pour le terminer !`, bon: true });
  }

  async function ramasser() {
    if (occupe || etat.recolte.dispo <= 0) return;
    setOccupe("recolte"); setMessage(null);
    const rep = await appeler({ action: "recolter" });
    setOccupe(null);
    if (!rep?.ok) {
      if (rep?.actif) setEtat(rep);
      setMessage({ texte: "Rien à ramasser pour l'instant : tes bâtiments travaillent pour toi." });
      return;
    }
    envoyerRecolte.current?.();
    window.setTimeout(() => envol(scene.current, compteur.current, 8), 900);
    window.setTimeout(() => fx("pepite", compteur.current), 1900);
    setEtat(rep);
    setMessage({ texte: `+${rep.gain} letchis ramassés sur ton île !`, bon: true });
  }

  const enCours = etat.batiments.filter((b) => b.etat === "chantier").length;
  const r = etat.recolte;

  return (
    <div className="ile">
      <header className="ile-tete">
        <div>
          <div className="sur-titre">Jeux péi</div>
          <h1>Mon île</h1>
          <p>{etat.finis} bâtiment{etat.finis > 1 ? "s" : ""} sur {etat.total}{enCours ? ` · ${enCours} chantier${enCours > 1 ? "s" : ""} en cours` : ""}</p>
        </div>
        <div className="album-solde" ref={compteur} aria-label={`${etat.solde} letchis précieux`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={IMG_LETCHI} alt="" width={52} height={52} />
          <b>{etat.solde}</b>
        </div>
      </header>

      <div className="ile-cadre" ref={scene}>
        <Village3D batiments={etat.batiments} recolte={etat.recolte.dispo} onClic={montrerCarte} envoyerRecolte={envoyerRecolte} />
        <div className="ile-etiquette"><b>{etat.commune.nom}</b><span>{etat.commune.region}</span></div>
      </div>
      <p className="ile-fait">{etat.commune.fait}</p>

      {message && <p className={"album-message ile-message" + (message.bon ? " bon" : "")} role="status">{message.texte}</p>}

      <section className="ile-recolte" aria-label="Récolte de l'île">
        <div>
          <h2>La récolte de l&apos;île</h2>
          <p>{etat.finis === 0
            ? "Chaque bâtiment terminé rapporte des letchis chaque jour. Termine ton premier chantier !"
            : r.dispo > 0
              ? `${r.dispo} letchis t'attendent. Les bâtiments en gardent jusqu'à ${etat.joursMax} jours.`
              : "Tout est ramassé. Reviens demain : tes bâtiments travaillent pour toi."}</p>
        </div>
        <button type="button" className="btn ile-ramasser" onClick={ramasser} disabled={r.dispo <= 0 || !!occupe}>
          {r.dispo > 0 ? `Ramasser ${r.dispo}` : "Rien pour l'instant"}
        </button>
      </section>

      <section className="ile-liste" aria-label="Les bâtiments">
        {etat.batiments.map((b) => (
          <article key={b.id} id={"ile-carte-" + b.id} className={"ile-carte " + b.etat + (focus === b.id ? " focus" : "")}>
            <div className="ile-carte-tete">
              <h3>{b.nom}</h3>
              <span className="ile-puce">{b.etat === "fini" ? "Terminé" : b.etat === "chantier" ? "Chantier" : "À construire"}</span>
            </div>
            <p>{b.texte}</p>
            {b.etat === "libre" && (
              <div className="ile-actions">
                <button type="button" className="btn ile-lancer" onClick={() => lancer(b)} disabled={!!occupe}>
                  Lancer le chantier
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span className="ile-prix"><img src={IMG_LETCHI} alt="" width={22} height={22} />{b.cout}</span>
                </button>
                <small>Une fois terminé : +{b.rendement} letchis par jour</small>
              </div>
            )}
            {b.etat === "chantier" && (
              <div className="ile-actions">
                <div className="ile-progres" aria-label={`${b.points} sur ${b.cible}`}><i style={{ width: `${(b.points / b.cible) * 100}%` }} /></div>
                <Link href={b.jeuHref} className="btn ile-jouer">Jouer à {b.jeuTitre}</Link>
                <small>Une partie de {b.jeuTitre} le termine, ou deux parties d&apos;un autre jeu péi.</small>
              </div>
            )}
            {b.etat === "fini" && <small className="ile-gain">Rapporte +{b.rendement} letchis par jour, à ramasser quand tu reviens.</small>}
          </article>
        ))}
      </section>

      <p className="album-pied">Les letchis se gagnent en jouant. Va voir <Link href="/jeux/album">Mon album péi</Link> et <Link href="/jeux/tour-ile">Mon tour de l&apos;île</Link> : tes letchis servent aussi là-bas.</p>
    </div>
  );
}
