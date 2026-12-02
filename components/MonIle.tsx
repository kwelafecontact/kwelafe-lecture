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
// position de chaque terrain sur la scène (viewBox 360 x 230)
const PLACE: Record<string, { x: number; y: number }> = { kaz: { x: 78, y: 158 }, canne: { x: 178, y: 164 }, verger: { x: 276, y: 158 } };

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

/** Le dessin d'un terrain selon son état : terrain libre, chantier ou bâtiment fini. */
function Terrain({ id, etat }: { id: string; etat: Bat["etat"] }) {
  const p = PLACE[id];
  return (
    <g transform={`translate(${p.x} ${p.y})`} className={"ile-terrain " + etat}>
      {etat === "libre" && (
        <g>
          <ellipse cx="0" cy="6" rx="34" ry="9" fill="rgba(255,255,255,.18)" stroke="#fff" strokeWidth="1.6" strokeDasharray="5 4" />
          <text x="0" y="3" textAnchor="middle" fontSize="16" fontWeight="800" fill="#fff">+</text>
        </g>
      )}
      {etat === "chantier" && (
        <g>
          <ellipse cx="0" cy="8" rx="34" ry="8" fill="#b88a4a" opacity=".55" />
          <path d="M-26 8 V-22 M26 8 V-22 M-26 -22 H26 M-26 -4 H26 M-26 -22 L26 -4 M26 -22 L-26 -4" stroke="#8a5a28" strokeWidth="3" fill="none" strokeLinecap="round" />
          <rect x="-12" y="-4" width="24" height="12" fill="#e0a64a" stroke="#8a5a28" strokeWidth="2" />
          <circle className="ile-poussiere p1" cx="-18" cy="4" r="5" fill="#f2d8a0" />
          <circle className="ile-poussiere p2" cx="14" cy="2" r="4" fill="#f2d8a0" />
          <circle className="ile-poussiere p3" cx="0" cy="-2" r="3" fill="#fff3d0" />
        </g>
      )}
      {etat === "fini" && id === "kaz" && (
        <g className="ile-fini">
          <ellipse cx="0" cy="8" rx="38" ry="8" fill="rgba(0,0,0,.18)" />
          <rect x="-26" y="-20" width="52" height="28" fill="#f6e6bf" stroke="#b88a4a" strokeWidth="2" />
          <polygon points="-32,-20 0,-44 32,-20" fill="#d6332a" stroke="#8f1e18" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="-32,-20 -24,-26 24,-26 32,-20" fill="#b32620" opacity=".5" />
          <rect x="-26" y="-6" width="52" height="14" fill="#fff1d2" opacity=".65" />
          <path d="M-22 8 V-6 M-8 8 V-6 M8 8 V-6 M22 8 V-6" stroke="#8a5a28" strokeWidth="2.4" />
          <rect x="-5" y="-14" width="10" height="22" fill="#7a4a1e" rx="1.5" />
          <rect x="-22" y="-16" width="11" height="9" fill="#7fc8e8" stroke="#8a5a28" strokeWidth="1.6" />
          <rect x="11" y="-16" width="11" height="9" fill="#7fc8e8" stroke="#8a5a28" strokeWidth="1.6" />
          <circle className="ile-fumee" cx="20" cy="-48" r="3" fill="#fff" opacity=".6" />
        </g>
      )}
      {etat === "fini" && id === "canne" && (
        <g className="ile-fini">
          <ellipse cx="0" cy="8" rx="38" ry="8" fill="#6a4a2a" opacity=".55" />
          {[-28, -20, -12, -4, 4, 12, 20, 28].map((x, i) => (
            <g key={x} className="ile-canne" style={{ animationDelay: `${i * 0.18}s` }}>
              <path d={`M${x} 8 V${-30 + (i % 3) * 5}`} stroke="#5aa83a" strokeWidth="3.4" strokeLinecap="round" />
              <path d={`M${x} ${-26 + (i % 3) * 5} q10 -6 16 -2 M${x} ${-20 + (i % 3) * 5} q-10 -6 -16 -2`} stroke="#3f8a2a" strokeWidth="2" fill="none" strokeLinecap="round" />
            </g>
          ))}
          <path d="M-34 8 H34" stroke="#8a5a28" strokeWidth="2" opacity=".5" />
        </g>
      )}
      {etat === "fini" && id === "verger" && (
        <g className="ile-fini">
          <ellipse cx="0" cy="8" rx="38" ry="8" fill="rgba(0,0,0,.18)" />
          <rect x="-4" y="-12" width="8" height="20" fill="#7a4a1e" rx="2" />
          <circle cx="0" cy="-28" r="25" fill="#2e7d32" />
          <circle cx="-14" cy="-20" r="14" fill="#388e3c" />
          <circle cx="14" cy="-22" r="14" fill="#2f8636" />
          {[[-14, -32], [4, -40], [16, -26], [-4, -20], [-20, -18], [10, -14]].map(([x, y]) => (
            <circle key={`${x}${y}`} className="ile-letchi" cx={x} cy={y} r="4.4" fill="#e8283f" stroke="#a01428" strokeWidth="1" />
          ))}
        </g>
      )}
    </g>
  );
}

function Scene({ batiments, refs }: { batiments: Bat[]; refs: React.MutableRefObject<Record<string, SVGGElement | null>> }) {
  return (
    <svg className="ile-scene" viewBox="0 0 360 230" role="img" aria-label="Ton île avec la kaz, le champ de canne et le verger de letchis" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="ileCiel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fd6f0" /><stop offset="1" stopColor="#fff0c8" /></linearGradient>
        <linearGradient id="ileMer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#25b3d4" /><stop offset="1" stopColor="#0c6a93" /></linearGradient>
        <linearGradient id="ileTerre" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5cbc4c" /><stop offset="1" stopColor="#3a8f3c" /></linearGradient>
        <radialGradient id="ileSoleil"><stop offset="0" stopColor="#fff6b0" /><stop offset="1" stopColor="#ffd24a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="360" height="230" fill="url(#ileCiel)" />
      <circle cx="58" cy="44" r="46" fill="url(#ileSoleil)" />
      <circle cx="58" cy="44" r="15" fill="#ffe27a" />
      {/* nuages */}
      <g fill="#fff" opacity=".85"><ellipse className="ile-nuage n1" cx="150" cy="34" rx="26" ry="7" /><ellipse className="ile-nuage n2" cx="215" cy="54" rx="20" ry="5.5" /></g>
      {/* montagnes et volcan */}
      <path d="M0 150 L38 108 L70 128 L108 92 L150 132 L190 150 Z" fill="#6f9f8a" />
      <path d="M205 152 L248 78 L262 72 L276 78 L322 152 Z" fill="#6f4a3c" />
      <path d="M248 78 L262 72 L276 78 L268 88 L262 82 L254 90 Z" fill="#e8452c" />
      <ellipse className="ile-lueur" cx="262" cy="74" rx="14" ry="5" fill="#ffb21e" opacity=".55" />
      <circle className="ile-fumee v1" cx="262" cy="64" r="5" fill="#d8d0c8" opacity=".7" />
      <circle className="ile-fumee v2" cx="268" cy="52" r="6.5" fill="#d8d0c8" opacity=".5" />
      {/* mer */}
      <rect y="150" width="360" height="80" fill="url(#ileMer)" />
      <path className="ile-vague v1" d="M0 190 q22 -7 45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 V230 H0 Z" fill="#fff" opacity=".12" />
      <path className="ile-vague v2" d="M0 208 q22 -7 45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 t45 0 V230 H0 Z" fill="#fff" opacity=".1" />
      {/* l'île : plage puis terre */}
      <path d="M12 176 Q40 150 100 154 Q180 142 260 152 Q330 150 350 178 Q330 192 180 192 Q40 194 12 176 Z" fill="#f2d8a0" />
      <path d="M30 172 Q60 148 110 152 Q180 140 255 150 Q318 148 334 172 Q300 182 180 182 Q60 184 30 172 Z" fill="url(#ileTerre)" />
      {batiments.map((b) => (
        <g key={b.id} ref={(el) => { refs.current[b.id] = el; }}><Terrain id={b.id} etat={b.etat} /></g>
      ))}
      {/* le paille-en-queue, mascotte de l'île */}
      <g className="ile-oiseau">
        <path d="M0 0 q8 -7 16 0 q-8 -2 -16 0 Z" fill="#fff" stroke="#e8e0d0" strokeWidth=".8" />
        <path d="M14 1 L40 -4 M14 2 L38 3" stroke="#e8283f" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export default function MonIle({ depart }: { depart: Etat }) {
  const [etat, setEtat] = useState<Etat>(depart);
  const [message, setMessage] = useState<{ texte: string; bon?: boolean } | null>(null);
  const [occupe, setOccupe] = useState<string | null>(null);
  const compteur = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const terrains = useRef<Record<string, SVGGElement | null>>({});

  useEffect(() => {
    void preparerFx({ theme: "reunion", public: "enfant", mode: "trankil", jeu: "mon-ile", maitre: false });
    // un chantier terminé depuis ta dernière visite : on le fête à l'ouverture
    const vus = lireVus();
    const nouveaux = depart.batiments.filter((b) => b.etat === "fini" && !vus.includes(b.id));
    ecrireVus(depart.batiments.filter((b) => b.etat === "fini").map((b) => b.id));
    if (nouveaux.length) {
      setMessage({ texte: nouveaux.length === 1 ? `Ton chantier est terminé : ${nouveaux[0].nom.toLowerCase()} est prêt !` : "Tes chantiers sont terminés, ton île a grandi !", bon: true });
      window.setTimeout(() => fx("niveau", terrains.current[nouveaux[0].id] as unknown as Element, { transition: false }), 700);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    envol(compteur.current, terrains.current[b.id] as unknown as Element, 7);
    fx("clic", terrains.current[b.id] as unknown as Element);
    window.setTimeout(() => fx("bonne", terrains.current[b.id] as unknown as Element), 500);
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
    const sources = etat.batiments.filter((b) => b.etat === "fini").map((b) => terrains.current[b.id]);
    sources.forEach((s, i) => window.setTimeout(() => envol(s as unknown as Element, compteur.current, 5), i * 220));
    window.setTimeout(() => fx("pepite", compteur.current), 900);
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
        <Scene batiments={etat.batiments} refs={terrains} />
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
          <article key={b.id} className={"ile-carte " + b.etat}>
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
