"use client";
// Carte de l'île cliquable : on touche un endroit, sa fiche s'ouvre à côté de la carte, avec sa
// photo et ce qu'il faut savoir. La carte est peinte pour Kwélafé ; les photos viennent de
// Wikimedia Commons (licences Creative Commons, auteur et licence affichés sous chaque photo).
// Quatre vues : les grandes régions, les musées, les monuments historiques, les lieux à voir.
// Sur grand écran, la carte est à gauche et le panneau de droite garde la liste puis la fiche,
// sans avoir à descendre. Sur téléphone, le panneau passe sous la carte et la fiche s'ouvre
// par-dessus l'écran.
import { useEffect, useMemo, useState } from "react";
import { ILE, REGIONS } from "@/lib/carte-ile";
import { LIEUX, CATS, GROUPES, type Lieu, type CatLieu } from "@/lib/carte-lieux";
import Ico from "./Ico";

type Vue = "regions" | CatLieu;
type Actif = { t: "region" | "lieu"; id: string } | null;

export default function CarteIle() {
  const [vue, setVue] = useState<Vue>("regions");
  const [actif, setActif] = useState<Actif>(null);
  const [groupe, setGroupe] = useState<string | null>(null);

  const region = actif?.t === "region" ? REGIONS.find((x) => x.id === actif.id) || null : null;
  const lieu = actif?.t === "lieu" ? LIEUX.find((x) => x.id === actif.id) || null : null;
  const ouvert = !!(region || lieu || groupe);

  const liste = useMemo(() => (vue === "regions" ? [] : LIEUX.filter((l) => l.cat === vue)), [vue]);
  // Les lieux d'une même ville trop proches se regroupent en une seule pastille avec un nombre.
  const pastilles = useMemo(() => {
    const seuls: { l: Lieu; n: number }[] = [];
    const groupes = new Map<string, { id: string; x: number; y: number; items: Lieu[] }>();
    liste.forEach((l, i) => {
      const compagnons = l.groupe ? liste.filter((m) => m.groupe === l.groupe) : [];
      if (l.groupe && compagnons.length > 1) {
        const g = groupes.get(l.groupe) || { id: l.groupe, x: GROUPES[l.groupe].x, y: GROUPES[l.groupe].y, items: [] };
        g.items.push(l); groupes.set(l.groupe, g);
      } else seuls.push({ l, n: i + 1 });
    });
    return { seuls, groupes: [...groupes.values()] };
  }, [liste]);

  // Sur téléphone la fiche couvre l'écran : on bloque le défilement derrière. Sur grand écran
  // elle est posée à côté de la carte, la page doit continuer à défiler normalement.
  useEffect(() => {
    if (!ouvert) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setActif(null); setGroupe(null); } };
    window.addEventListener("keydown", k);
    const petit = window.matchMedia("(max-width: 959px)").matches;
    const avant = document.body.style.overflow;
    if (petit) document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = avant; };
  }, [ouvert]);

  const fermer = () => { setActif(null); setGroupe(null); };
  const couleur = vue === "regions" ? "var(--lave)" : CATS[vue].couleur;
  const ouvrirLieu = (id: string) => { setGroupe(null); setActif({ t: "lieu", id }); };
  const changerVue = (v: Vue) => { setVue(v); fermer(); };

  const credit = (p: { auteur: string; licence: string; page: string }) => (
    <figcaption>
      Photo : {p.auteur}, <a href={p.page} target="_blank" rel="noopener noreferrer">{p.licence}</a>, Wikimedia Commons
    </figcaption>
  );

  return (
    <section className="section carte-ile" aria-label="Carte de La Réunion">
      <div className="bloc-editorial petit">
        <div className="eyebrow">Mon île</div>
        <h2>Où veux-tu aller ?</h2>
        <p className="texte-doux">Touche un endroit de la carte, ou un numéro de la liste : sa fiche s'ouvre à côté.</p>
      </div>

      <div className="ci-onglets" role="tablist" aria-label="Que veux-tu voir sur la carte ?">
        <button role="tab" aria-selected={vue === "regions"} className={vue === "regions" ? "on" : ""} style={{ ["--c" as any]: "#c8361d" }} onClick={() => changerVue("regions")}>
          <Ico n="carte" t={18} />Les régions
        </button>
        {(Object.keys(CATS) as CatLieu[]).map((c) => (
          <button key={c} role="tab" aria-selected={vue === c} className={vue === c ? "on" : ""} style={{ ["--c" as any]: CATS[c].couleur }} onClick={() => changerVue(c)}>
            <Ico n={CATS[c].ico} t={18} />{CATS[c].nom}<small>{LIEUX.filter((l) => l.cat === c).length}</small>
          </button>
        ))}
      </div>

      <div className="ci-deux">
        <div className="ci-cadre">
          <svg viewBox={`0 0 ${ILE.largeur} ${ILE.hauteur}`} className="ci-svg" role="group" aria-label="Carte de La Réunion">
            <image href={ILE.image} x="0" y="0" width={ILE.largeur} height={ILE.hauteur} />
            {vue === "regions" && REGIONS.map((x) => (
              <g key={x.id} className={`ci-point${region?.id === x.id ? " ici" : ""}`} onClick={() => setActif({ t: "region", id: x.id })}
                 role="button" tabIndex={0} aria-label={`Ouvrir la fiche : ${x.nom}`}
                 onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setActif({ t: "region", id: x.id }); } }}>
                <circle cx={x.x} cy={x.y} r="48" fill="transparent" />
                <circle className="ci-halo" cx={x.x} cy={x.y} r="28" />
                <circle className="ci-pastille" cx={x.x} cy={x.y} r="18" />
                <text className="ci-nom" x={x.x} y={x.y + 64} textAnchor="middle">{x.nom}</text>
              </g>
            ))}
            {vue !== "regions" && pastilles.seuls.map(({ l, n }) => (
              <g key={l.id} className={`ci-lieu${lieu?.id === l.id ? " ici" : ""}`} style={{ ["--c" as any]: couleur }}
                 onClick={() => ouvrirLieu(l.id)} role="button" tabIndex={0} aria-label={`${n}. ${l.nom}`}
                 onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ouvrirLieu(l.id); } }}>
                <circle cx={l.x} cy={l.y} r="46" fill="transparent" />
                <circle className="ci-lieu-halo" cx={l.x} cy={l.y} r="34" />
                <circle className="ci-lieu-rond" cx={l.x} cy={l.y} r="24" />
                <text className="ci-lieu-n" x={l.x} y={l.y + 10} textAnchor="middle">{n}</text>
              </g>
            ))}
            {vue !== "regions" && pastilles.groupes.map((g) => (
              <g key={g.id} className={`ci-lieu ci-groupe${lieu && lieu.groupe === g.id ? " ici" : ""}`} style={{ ["--c" as any]: couleur }}
                 onClick={() => { setActif(null); setGroupe(g.id); }} role="button" tabIndex={0} aria-label={`${GROUPES[g.id].nom} : ${g.items.length} lieux`}
                 onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setActif(null); setGroupe(g.id); } }}>
                <circle cx={g.x} cy={g.y} r="52" fill="transparent" />
                <circle className="ci-lieu-halo" cx={g.x} cy={g.y} r="38" />
                <circle className="ci-lieu-rond" cx={g.x} cy={g.y} r="28" />
                <text className="ci-lieu-n" x={g.x} y={g.y + 11} textAnchor="middle">{g.items.length}</text>
                <text className="ci-nom" x={g.x} y={g.y + 62} textAnchor="middle">{GROUPES[g.id].nom}</text>
              </g>
            ))}
          </svg>
        </div>

        <div className={`ci-panneau${ouvert ? " ouvert" : ""}`} onClick={ouvert ? fermer : undefined}>
          <div className="ci-panneau-in" onClick={(e) => e.stopPropagation()}>

            {!ouvert && vue === "regions" && (
              <div className="ci-vide">
                <Ico n="carte" t={40} />
                <p><b>Les régions de l'île.</b> Touche une région sur la carte pour lire sa fiche, ou choisis un autre onglet pour voir les musées, les monuments et les grands paysages.</p>
              </div>
            )}

            {!ouvert && vue !== "regions" && (
              <>
                <p className="ci-vue-intro" style={{ ["--c" as any]: couleur }}><b>{CATS[vue].nom}.</b> {CATS[vue].intro}</p>
                <ol className="ci-liste" style={{ ["--c" as any]: couleur }}>
                  {liste.map((l, i) => (
                    <li key={l.id}>
                      <button onClick={() => ouvrirLieu(l.id)}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={l.photo.src} alt="" loading="lazy" />
                        <span className="ci-liste-n">{i + 1}</span>
                        <span className="ci-liste-t"><b>{l.nom}</b><small>{l.sous}</small></span>
                      </button>
                    </li>
                  ))}
                </ol>
              </>
            )}

            {groupe && (
              <article className="ci-fiche" role="dialog" aria-modal="true" aria-labelledby="ci-gtitre">
                <button className="ci-fermer" onClick={fermer} aria-label="Fermer">✕</button>
                <div className="ci-corps">
                  <div className="eyebrow">{vue === "regions" ? "" : CATS[vue].nom}</div>
                  <h3 id="ci-gtitre">{GROUPES[groupe].nom}</h3>
                  <ul className="ci-choix">
                    {liste.filter((l) => l.groupe === groupe).map((l) => (
                      <li key={l.id}>
                        <button onClick={() => ouvrirLieu(l.id)}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={l.photo.src} alt="" />
                          <span><b>{l.nom}</b><small>{l.sous}</small></span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            )}

            {region && (
              <article className="ci-fiche" role="dialog" aria-modal="true" aria-labelledby="ci-titre">
                <button className="ci-fermer" onClick={fermer} aria-label="Fermer la fiche">✕</button>
                <figure className="ci-photo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={region.photo.src} alt={region.nom} />
                  {credit(region.photo)}
                </figure>
                <div className="ci-corps">
                  <div className="eyebrow">{region.sous}</div>
                  <h3 id="ci-titre">{region.nom}</h3>
                  <p className="ci-intro">{region.intro}</p>
                  {region.paras.map((t, i) => <p key={i}>{t}</p>)}
                  <div className="ci-voir">
                    <b><Ico n="carte" t={15} /> À voir</b>
                    <ul>{region.voir.map((v) => <li key={v}>{v}</li>)}</ul>
                  </div>
                  <div className="ci-saviez"><b>Le saviez-vous ?</b> {region.saviez}</div>
                </div>
              </article>
            )}

            {lieu && (
              <article className="ci-fiche" role="dialog" aria-modal="true" aria-labelledby="ci-ltitre">
                <button className="ci-fermer" onClick={fermer} aria-label="Fermer la fiche">✕</button>
                <figure className="ci-photo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={lieu.photo.src} alt={lieu.nom} />
                  {credit(lieu.photo)}
                </figure>
                <div className="ci-corps">
                  <div className="eyebrow">{CATS[lieu.cat].nom} · {lieu.sous}</div>
                  <h3 id="ci-ltitre">{lieu.nom}</h3>
                  <p className="ci-intro">{lieu.texte}</p>
                  <div className="ci-saviez"><b>Le saviez-vous ?</b> {lieu.saviez}</div>
                  <p className="ci-source">Source : Wikipédia (articles lus le 29/11/2026).</p>
                  <button className="ci-retour-liste" onClick={fermer}>← Revenir à la liste</button>
                </div>
              </article>
            )}

          </div>
        </div>
      </div>
    </section>
  );
}
