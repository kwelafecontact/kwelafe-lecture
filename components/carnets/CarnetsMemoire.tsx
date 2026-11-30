"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import EditeurCarnet from "./EditeurCarnet";
import Imprimable from "./Imprimable";
import { aDuContenu, carnetVide, feuilletsEcrits, nettoyer, rang, type Carnet } from "@/lib/carnets-types";
import { GENRES, type Genre, type ModeleCarnet } from "@/lib/jeux/serie3/carnets";

// Nout Léritaz : l'étagère des carnets de mémoire. Chaque souvenir devient un carnet de recueil,
// écrit par un enfant avec la parole d'un gramoun ou d'un parent. Les carnets restent d'abord sur l'appareil,
// puis sont rangés sur le compte pour ne jamais se perdre.
type Filtre = "tous" | "commences" | "scelles" | Genre;

const aujourdhui = () => new Date().toISOString().slice(0, 10);

export default function CarnetsMemoire({ modeles, serveur, cle }: { modeles: ModeleCarnet[]; serveur: Record<string, Carnet>; cle: string }) {
  const [carnets, setCarnets] = useState<Record<string, Carnet>>(serveur);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [filtre, setFiltre] = useState<Filtre>("tous");
  const [etat, setEtat] = useState("Enregistré");
  const [imprimer, setImprimer] = useState<{ modele: ModeleCarnet; carnet: Carnet }[] | null>(null);
  const attente = useRef<Map<string, number>>(new Map());
  const cleLocale = `kw-carnets-v1:${cle}`;
  const parId = useMemo(() => new Map(modeles.map((m) => [m.id, m])), [modeles]);

  /* ---------- on retrouve ce qui est resté sur l'appareil, le plus récent l'emporte ---------- */
  useEffect(() => {
    try {
      const brut = localStorage.getItem(cleLocale);
      if (!brut) return;
      const local = JSON.parse(brut) as Record<string, unknown>;
      const fusion = { ...serveur };
      const neufs: Carnet[] = [];
      for (const v of Object.values(local)) {
        const c = nettoyer(v);
        if (!c || !parId.has(c.id)) continue;
        if (!fusion[c.id] || c.maj > fusion[c.id].maj) { fusion[c.id] = c; neufs.push(c); }
      }
      if (neufs.length) {
        setCarnets(fusion);
        neufs.forEach(envoyer);   // l'appareil avait du neuf : on le range aussi sur le compte
      }
    } catch { /* stockage illisible */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ecrireLocal = useCallback((tous: Record<string, Carnet>) => {
    try { localStorage.setItem(cleLocale, JSON.stringify(tous)); } catch { /* stockage plein ou bloqué */ }
  }, [cleLocale]);

  function envoyer(c: Carnet) {
    fetch("/api/carnets", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ carnet: c }), keepalive: true })
      .then((r) => setEtat(r.ok ? "Enregistré" : "Sur cet appareil"))
      .catch(() => setEtat("Sur cet appareil"));
  }

  const changer = useCallback((c: Carnet) => {
    setCarnets((actuel) => {
      const suite = { ...actuel, [c.id]: c };
      ecrireLocal(suite);
      return suite;
    });
    setEtat("…");
    const ancien = attente.current.get(c.id);
    if (ancien) window.clearTimeout(ancien);
    attente.current.set(c.id, window.setTimeout(() => { attente.current.delete(c.id); envoyer(c); }, 1200));
  }, [ecrireLocal]);

  // quand on quitte la page, ce qui attend encore est envoyé tout de suite
  const dernier = useRef(carnets); dernier.current = carnets;
  useEffect(() => {
    const vider = () => {
      attente.current.forEach((t, id) => { window.clearTimeout(t); if (dernier.current[id]) envoyer(dernier.current[id]); });
      attente.current.clear();
    };
    const vis = () => { if (document.visibilityState === "hidden") vider(); };
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("pagehide", vider);
    return () => { document.removeEventListener("visibilitychange", vis); window.removeEventListener("pagehide", vider); vider(); };
  }, []);

  function effacer(id: string) {
    setCarnets((actuel) => { const suite = { ...actuel }; delete suite[id]; ecrireLocal(suite); return suite; });
    fetch(`/api/carnets?id=${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
    setOuvert(null);
  }

  /* ---------- impression ---------- */
  useEffect(() => {
    if (!imprimer) return;
    document.body.classList.add("imp-carnet");
    const fin = () => { document.body.classList.remove("imp-carnet"); setImprimer(null); };
    window.addEventListener("afterprint", fin, { once: true });
    const t = window.setTimeout(() => window.print(), 200);
    return () => { window.clearTimeout(t); window.removeEventListener("afterprint", fin); document.body.classList.remove("imp-carnet"); };
  }, [imprimer]);
  const imprimerUn = (id: string) => { const m = parId.get(id), c = carnets[id]; if (m && c) setImprimer([{ modele: m, carnet: c }]); };
  const livreFamille = () => setImprimer(modeles.filter((m) => carnets[m.id] && aDuContenu(carnets[m.id])).map((m) => ({ modele: m, carnet: carnets[m.id] })));

  /* ---------- l'étagère ---------- */
  const liste = Object.values(carnets);
  const scelles = liste.filter((c) => c.scelle).length;
  const commences = liste.filter((c) => aDuContenu(c)).length;
  const visibles = modeles.filter((m) => {
    const c = carnets[m.id];
    if (filtre === "tous") return true;
    if (filtre === "commences") return !!c && aDuContenu(c) && !c.scelle;
    if (filtre === "scelles") return !!c?.scelle;
    return m.genre === filtre;
  });
  const ouvrir = (id: string) => { if (!carnets[id]) setCarnets((a) => ({ ...a, [id]: carnetVide(id, aujourdhui()) })); setOuvert(id); };
  const modeleOuvert = ouvert ? parId.get(ouvert) : null;
  const filtres: { id: Filtre; nom: string }[] = [{ id: "tous", nom: "Tous" }, ...GENRES.map((g) => ({ id: g.id as Filtre, nom: g.nom })), { id: "commences", nom: "Commencés" }, { id: "scelles", nom: "Scellés" }];

  return (
    <div className="carnets">
      <header className="cc-tete">
        <p className="sur-titre">Mémoire et transmission</p>
        <h1>Nout Léritaz</h1>
        <p>Chaque souvenir devient un carnet. Un gramoun ou un parent raconte, un enfant écoute et écrit. Ce n'est pas un journal intime : c'est un cahier de famille, pour transmettre ce que nous voulons garder.</p>
        <div className="cc-stats" aria-label="Ta collection">
          <span><b>{scelles}</b> carnet{scelles > 1 ? "s" : ""} scellé{scelles > 1 ? "s" : ""}</span>
          <span><b>{commences}</b> commencé{commences > 1 ? "s" : ""} sur {modeles.length}</span>
          <span className="cc-rang">{rang(scelles)}</span>
        </div>
      </header>

      <details className="cc-comment" open={commences === 0}>
        <summary>Comment ça marche ?</summary>
        <ol>
          <li><b>Choisis un carnet</b> : un objet d'autrefois, une recette, un souvenir ou un trésor de famille.</li>
          <li><b>Va voir un gramoun</b>, un parent ou un voisin. Pose-lui les questions, une par une, et écris sa parole avec le clavier du carnet.</li>
          <li><b>Scelle le carnet</b> avec lui. Vous gardez une trace, et tu promets de la transmettre à ton tour.</li>
        </ol>
        <p>Tes carnets restent sur cet appareil et sont rangés sur ton compte. Tu peux les imprimer ou les partager à la famille.</p>
      </details>

      <div className="cc-barre">
        <div className="cc-filtres" role="tablist" aria-label="Filtrer les carnets">
          {filtres.map((f) => <button key={f.id} type="button" role="tab" aria-selected={filtre === f.id} className={filtre === f.id ? "actif" : ""} onClick={() => setFiltre(f.id)}>{f.nom}</button>)}
        </div>
        <button type="button" className="btn secondaire cc-livre" disabled={commences === 0} onClick={livreFamille}>Le livre de la famille</button>
      </div>

      {visibles.length === 0 && <p className="cc-vide">Aucun carnet ici pour le moment.</p>}
      <ul className="cc-grille">
        {visibles.map((m) => {
          const c = carnets[m.id];
          const n = c ? feuilletsEcrits(c, m.feuillets.length) : 0;
          const texte = c?.scelle ? `Scellé${c.raconte ? ` avec ${c.raconte}` : ""}` : n > 0 ? `${n} sur ${m.feuillets.length} feuillets` : "À commencer";
          return (
            <li key={m.id}>
              <button type="button" className={"cc-carte" + (c?.scelle ? " scelle" : "")} data-genre={m.genre} onClick={() => ouvrir(m.id)}>
                <span className="cc-image" aria-hidden>{m.image ? <img src={m.image} alt="" loading="lazy" /> : <i>{m.emoji}</i>}</span>
                <b>{m.titre}</b>
                <small>{m.sous}</small>
                <span className="cc-etat">{c?.scelle ? "✓ " : ""}{texte}</span>
                {n > 0 && !c?.scelle && <span className="cc-fil" style={{ ["--p" as string]: (n / m.feuillets.length).toFixed(2) }} aria-hidden />}
              </button>
            </li>
          );
        })}
      </ul>

      {modeleOuvert && carnets[modeleOuvert.id] && (
        <EditeurCarnet modele={modeleOuvert} carnet={carnets[modeleOuvert.id]} etat={etat}
          onChange={changer} onFermer={() => setOuvert(null)} onEffacer={() => effacer(modeleOuvert.id)} onImprimer={() => imprimerUn(modeleOuvert.id)} />
      )}
      {imprimer && <Imprimable liste={imprimer} />}
    </div>
  );
}
