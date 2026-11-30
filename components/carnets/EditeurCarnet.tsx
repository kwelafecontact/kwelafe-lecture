"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Clavier from "./Clavier";
import { COMMUNES, LIENS, LIMITES, feuilletsEcrits, type Auteur, type Carnet } from "@/lib/carnets-types";
import { QUESTION_MOT, QUESTION_PROMESSE, type ModeleCarnet } from "@/lib/jeux/serie3/carnets";
import { fx, preparerFx } from "@/lib/kwfx";
import { texteCarnet } from "./outils";

// Le carnet ouvert : une page à la fois, comme un vrai cahier. La couverture, les feuillets (une question chacun),
// le mot de la fin, puis le sceau. L'enfant écrit avec le clavier du carnet (ou celui de l'appareil).
type Champ = HTMLInputElement | HTMLTextAreaElement;
const CLE_CLAVIER = "kw-carnets-clavier-appareil";

export default function EditeurCarnet({ modele, carnet, onChange, onFermer, onEffacer, onImprimer, etat }: {
  modele: ModeleCarnet; carnet: Carnet; onChange: (c: Carnet) => void; onFermer: () => void;
  onEffacer: () => void; onImprimer: () => void; etat: string;
}) {
  const nb = modele.feuillets.length;
  const total = nb + 3;                 // couverture, feuillets, mot de la fin, sceau
  const [page, setPage] = useState(() => (carnet.scelle ? total - 1 : carnet.raconte && carnet.recueille ? Math.min(1 + feuilletsEcrits(carnet, nb), nb) : 0));
  const [appareil, setAppareil] = useState(false);       // clavier de l'appareil au lieu de celui du carnet
  const [clavierVisible, setClavierVisible] = useState(true);
  const [majAuto, setMajAuto] = useState(true);
  const [efface, setEfface] = useState(false);
  const [info, setInfo] = useState("");
  const actif = useRef<Champ | null>(null);
  const racine = useRef<HTMLDivElement>(null);
  const carnetRef = useRef(carnet); carnetRef.current = carnet;

  useEffect(() => { try { setAppareil(localStorage.getItem(CLE_CLAVIER) === "1"); } catch { /* stockage indisponible */ } }, []);
  useEffect(() => { preparerFx({ theme: "lontan", mode: "trankil", messages: false }); }, []);
  useEffect(() => {
    // La page de l'application ne défile plus derrière le carnet ouvert
    const avant = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = avant; };
  }, []);

  // sur un feuillet, le curseur est déjà dans le champ : on peut écrire tout de suite
  useEffect(() => {
    if (page === 0) return;
    const t = window.setTimeout(() => racine.current?.querySelector<Champ>(".cn-page textarea")?.focus({ preventScroll: true }), 80);
    return () => window.clearTimeout(t);
  }, [page]);

  const modifier = useCallback((f: (c: Carnet) => Carnet) => onChange({ ...f(carnetRef.current), maj: Date.now() }), [onChange]);
  const regler = (k: "raconte" | "lien" | "recueille" | "commune" | "date", v: string) => modifier((c) => ({ ...c, [k]: v }));
  const ecrire = (cle: string, t: string, par?: Auteur) => modifier((c) => {
    const pages = { ...c.pages };
    const ancien = pages[cle];
    if (t.trim() === "") delete pages[cle]; else pages[cle] = { t, par: par ?? ancien?.par ?? "enfant" };
    return { ...c, pages, scelle: c.scelle && Object.keys(pages).length > 0 };
  });
  const changerAuteur = (cle: string, par: Auteur) => modifier((c) => {
    const pages = { ...c.pages };
    pages[cle] = { t: pages[cle]?.t ?? "", par };
    return { ...c, pages };
  });

  /* ---------- clavier du carnet : écrit dans le champ actif ---------- */
  const majCaret = useCallback(() => {
    const el = actif.current; if (!el) return;
    const avant = el.value.slice(0, el.selectionStart ?? el.value.length);
    setMajAuto(/(^|[.!?…]\s+|\n)$/.test(avant));
  }, []);
  const appliquer = (el: Champ, valeur: string, pos: number) => {
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(el, valeur);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    try { el.setSelectionRange(pos, pos); } catch { /* champ sans sélection */ }
    majCaret();
  };
  const taper = (t: string) => {
    const el = actif.current; if (!el) return;
    const d = el.selectionStart ?? el.value.length, f = el.selectionEnd ?? d;
    const v = el.value.slice(0, d) + t + el.value.slice(f);
    if (el.maxLength > 0 && v.length > el.maxLength) return;
    appliquer(el, v, d + t.length);
  };
  const effacerCar = () => {
    const el = actif.current; if (!el) return;
    const d = el.selectionStart ?? 0, f = el.selectionEnd ?? d;
    if (d !== f) appliquer(el, el.value.slice(0, d) + el.value.slice(f), d);
    else if (d > 0) appliquer(el, el.value.slice(0, d - 1) + el.value.slice(d), d - 1);
  };
  const entree = () => { if (actif.current instanceof HTMLTextAreaElement) taper("\n"); };
  const surFocus = (e: React.FocusEvent<Champ>) => {
    actif.current = e.currentTarget; majCaret();
    const el = e.currentTarget;
    window.setTimeout(() => el.scrollIntoView({ block: "nearest", behavior: "smooth" }), 120);
  };
  const mode = appareil ? "text" : "none";
  const champ = { onFocus: surFocus, onKeyUp: majCaret, onClick: majCaret, onSelect: majCaret, inputMode: mode as "none" | "text", autoComplete: "off", autoCorrect: "off", spellCheck: false };

  const basculerClavier = () => {
    const v = !appareil; setAppareil(v);
    try { localStorage.setItem(CLE_CLAVIER, v ? "1" : "0"); } catch { /* stockage indisponible */ }
  };

  /* ---------- navigation ---------- */
  const aller = (n: number) => {
    const p = Math.max(0, Math.min(total - 1, n));
    // un feuillet terminé fait une petite fête : seulement quand on avance
    if (n > page && page >= 1 && page <= nb && carnet.pages[String(page - 1)]?.t.trim()) fx("bonne", racine.current?.querySelector(".cn-bulle"));
    setPage(p); actif.current = null;
  };
  const ecrits = feuilletsEcrits(carnet, nb);
  const manque = [!carnet.raconte.trim() && "le prénom de celui ou celle qui raconte", !carnet.recueille.trim() && "le prénom de celui ou celle qui écrit", ecrits < 3 && `au moins 3 feuillets écrits (il y en a ${ecrits})`].filter(Boolean) as string[];
  const sceller = () => {
    modifier((c) => ({ ...c, scelle: true, date: c.date || new Date().toISOString().slice(0, 10) }));
    window.setTimeout(() => fx("victoire", racine.current?.querySelector(".cn-sceau")), 60);
  };
  const partager = async () => {
    const texte = texteCarnet(modele, carnet);
    try {
      if (navigator.share) { await navigator.share({ title: `Carnet « ${modele.titre} »`, text: texte }); return; }
      await navigator.clipboard.writeText(texte);
      setInfo("Le texte du carnet est copié. Tu peux le coller dans un message.");
    } catch { setInfo("Le partage n'a pas pu se faire. Essaie d'imprimer le carnet."); }
  };

  const libelleAuteur = (a: Auteur) => (a === "enfant" ? carnet.recueille.trim() || "L'enfant" : carnet.raconte.trim() || "Le gramoun");
  const qui = carnet.raconte.trim() || "ton gramoun";
  const pointsVides = useMemo(() => Array.from({ length: total }, (_, i) => i), [total]);

  function champTexte(cle: string, question: string, aide: string, max: number, lignes: number) {
    const p = carnet.pages[cle];
    const par = p?.par ?? "enfant";
    return (
      <>
        <div className="cn-bulle" key={"b" + cle}>
          <span className="cn-bulle-pre">Pose-lui cette question</span>
          <p>{question}</p>
        </div>
        <p className="cn-aide">{aide}</p>
        <div className="cn-auteur" role="radiogroup" aria-label="Qui écrit cette page ?">
          <span>Qui écrit ?</span>
          {(["enfant", "gramoun"] as Auteur[]).map((a) => (
            <button key={a} type="button" role="radio" aria-checked={par === a} className={par === a ? "actif" : ""} onClick={() => changerAuteur(cle, a)}>{libelleAuteur(a)}</button>
          ))}
        </div>
        <textarea key={"t" + cle} className="cn-champ cn-papier" rows={lignes} maxLength={max} value={p?.t ?? ""} placeholder={par === "enfant" ? "Écris ici ce que tu entends…" : "À toi de raconter, avec tes mots…"}
          onChange={(e) => ecrire(cle, e.target.value, par)} {...champ} aria-label={question} />
        <p className="cn-compte">{(p?.t ?? "").length} / {max}</p>
      </>
    );
  }

  let contenu: React.ReactNode;
  if (page === 0) {
    contenu = (
      <>
        <div className="cn-couv">
          {modele.image ? <img src={modele.image} alt="" width={96} height={96} /> : <span aria-hidden>{modele.emoji}</span>}
          <div><h2>{modele.titre}</h2><p>{modele.sous}</p></div>
        </div>
        {modele.note && <p className="cn-note">{modele.note}</p>}
        <p className="cn-intro">Ce carnet sert à transmettre : un gramoun ou un parent raconte, un enfant écoute et écrit. Ce n'est pas un journal intime, c'est la mémoire de la famille.</p>
        <label className="cn-lib">Qui raconte ?
          <input className="cn-champ" maxLength={LIMITES.nom} value={carnet.raconte} placeholder="Le prénom (Mamie Rose, Papi Jean…)" onChange={(e) => regler("raconte", e.target.value)} {...champ} />
        </label>
        <div className="cn-lib" role="radiogroup" aria-label="Qui est-ce pour toi ?">Qui est-ce pour toi ?
          <div className="cn-puces">{LIENS.map((l) => <button key={l} type="button" role="radio" aria-checked={carnet.lien === l} className={carnet.lien === l ? "actif" : ""} onClick={() => regler("lien", carnet.lien === l ? "" : l)}>{l}</button>)}</div>
        </div>
        <label className="cn-lib">Qui écrit le carnet ?
          <input className="cn-champ" maxLength={LIMITES.nom} value={carnet.recueille} placeholder="Ton prénom" onChange={(e) => regler("recueille", e.target.value)} {...champ} />
        </label>
        <div className="cn-deux">
          <label className="cn-lib">Où ?
            <select className="cn-champ" value={carnet.commune} onChange={(e) => regler("commune", e.target.value)}>
              <option value="">Choisis la commune</option>
              {COMMUNES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="cn-lib">Quand ?
            <input className="cn-champ" type="date" value={carnet.date} onChange={(e) => regler("date", e.target.value)} />
          </label>
        </div>
        <ul className="cn-conseils">
          <li>Installez-vous ensemble, sans se presser.</li>
          <li>Pose une question à la fois, puis écoute jusqu'au bout.</li>
          <li>Écris ses mots, même en créole. Merci de lui dire à la fin.</li>
        </ul>
      </>
    );
  } else if (page <= nb) {
    const i = page - 1, fe = modele.feuillets[i];
    contenu = champTexte(String(i), fe.q, fe.aide, LIMITES.page, 5);
  } else if (page === nb + 1) {
    contenu = (
      <>
        <h2 className="cn-titre-page">Le mot de la fin</h2>
        {champTexte("mot", QUESTION_MOT, `Les derniers mots de ${qui}, pour les enfants d'aujourd'hui et de demain.`, LIMITES.mot, 5)}
        <div className="cn-separe" />
        {champTexte("promesse", QUESTION_PROMESSE, "Celui ou celle qui reçoit s'engage à transmettre à son tour : c'est ainsi que la mémoire continue.", LIMITES.promesse, 3)}
      </>
    );
  } else {
    contenu = (
      <div className="cn-fin">
        <h2 className="cn-titre-page">Le sceau</h2>
        {carnet.scelle ? (
          <>
            <div className="cn-sceau" role="img" aria-label="Sceau Nout Léritaz">
              <b>Nout Léritaz</b>
              <span>transmis</span>
            </div>
            <p className="cn-signe">
              {carnet.raconte.trim() ? <>Raconté par <b>{carnet.raconte}</b>{carnet.lien ? ` (${carnet.lien.toLowerCase()})` : ""}</> : "Raconté par un gramoun"},<br />
              recueilli par <b>{carnet.recueille || "un enfant"}</b>{carnet.commune ? `, à ${carnet.commune}` : ""}{carnet.date ? `, le ${new Date(carnet.date + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}` : ""}.
            </p>
            <div className="cn-actions">
              <button className="btn" type="button" onClick={onImprimer}>Imprimer ou enregistrer en PDF</button>
              <button className="btn secondaire" type="button" onClick={partager}>Partager le texte</button>
              <button className="btn secondaire" type="button" onClick={() => modifier((c) => ({ ...c, scelle: false }))}>Rouvrir le carnet</button>
              <button className="btn secondaire" type="button" onClick={onFermer}>Choisir un autre carnet</button>
            </div>
            {info && <p className="cn-info" role="status">{info}</p>}
          </>
        ) : (
          <>
            <p className="cn-intro">Le carnet est prêt à être scellé. Une fois scellé, il rejoint ta collection, et tu pourras l'imprimer pour la famille.</p>
            <ul className="cn-resume">
              <li>{ecrits} feuillet{ecrits > 1 ? "s" : ""} écrit{ecrits > 1 ? "s" : ""} sur {nb}</li>
              <li>{carnet.pages.mot ? "Le mot de la fin est écrit" : "Le mot de la fin n'est pas encore écrit"}</li>
              <li>{carnet.pages.promesse ? "La promesse de transmettre est faite" : "La promesse de transmettre n'est pas encore faite"}</li>
            </ul>
            {manque.length > 0 && <p className="cn-note">Pour sceller, il manque : {manque.join(", ")}.</p>}
            <button className="btn large" type="button" disabled={manque.length > 0} onClick={sceller}>Sceller le carnet</button>
          </>
        )}
        <div className="cn-danger">
          {!efface ? <button type="button" className="cn-lien" onClick={() => setEfface(true)}>Effacer ce carnet</button> : (
            <span>Effacer pour toujours ? <button type="button" className="cn-lien" onClick={onEffacer}>Oui, effacer</button> · <button type="button" className="cn-lien" onClick={() => setEfface(false)}>Non</button></span>
          )}
        </div>
      </div>
    );
  }

  const titrePage = page === 0 ? "Couverture" : page <= nb ? `Feuillet ${page} sur ${nb}` : page === nb + 1 ? "Le mot de la fin" : "Le sceau";

  return (
    <div className="cn" ref={racine} role="dialog" aria-label={`Carnet ${modele.titre}`}>
      <header className="cn-haut">
        <button type="button" className="cn-retour" onClick={onFermer}>‹ Mes carnets</button>
        <div className="cn-titre"><b>{modele.titre}</b><span>{titrePage}</span></div>
        <span className="cn-etat" role="status">{etat}</span>
      </header>
      <div className="cn-points" role="tablist" aria-label="Pages du carnet">
        {pointsVides.map((i) => {
          const rempli = i === 0 ? !!(carnet.raconte && carnet.recueille) : i <= nb ? !!carnet.pages[String(i - 1)]?.t.trim() : i === nb + 1 ? !!carnet.pages.mot : carnet.scelle;
          return <button key={i} type="button" role="tab" aria-selected={i === page} aria-label={`Page ${i + 1}`} className={(i === page ? "ici " : "") + (rempli ? "plein" : "")} onClick={() => aller(i)} />;
        })}
      </div>
      <div className="cn-page" key={page}>{contenu}</div>
      <nav className="cn-bas">
        <button type="button" className="btn secondaire" disabled={page === 0} onClick={() => aller(page - 1)}>‹ Avant</button>
        <button type="button" className="cn-clav-bascule" onClick={basculerClavier} title="Changer de clavier">{appareil ? "Clavier du carnet" : "Clavier de l'appareil"}</button>
        {!appareil && <button type="button" className="cn-clav-bascule" onClick={() => setClavierVisible((v) => !v)}>{clavierVisible ? "Cacher" : "Clavier"}</button>}
        <button type="button" className="btn" disabled={page === total - 1} onClick={() => aller(page + 1)}>Après ›</button>
      </nav>
      {!appareil && clavierVisible && <Clavier majAuto={majAuto} onTouche={taper} onEffacer={effacerCar} onEntree={entree} />}
    </div>
  );
}
