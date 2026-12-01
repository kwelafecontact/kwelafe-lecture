"use client";
// Outils de création de Studio (éditeur seulement) : questions, fiches du carnet, visuels à fournir.
// Les contenus sont enregistrés en brouillon ou validés, puis EXPORTÉS : rien n'est publié tout seul.
import { useCallback, useEffect, useState } from "react";
import { THEMES_QUIZ, COLLECTIONS_IDS, validerQuiz, validerFiche, validerSlot, type QuizEdit, type FicheEdit, type SlotVisuel } from "@/lib/studio-editeur-regles";

type Visuel = { nom: string; usage: string; chemin: string; statut: "pret" | "temporaire" };
const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);

async function appeler(type: string, init?: RequestInit, suite = "") {
  const r = await fetch(`/api/studio/editeur?type=${type}${suite}`, init);
  return { ok: r.ok, data: await r.json().catch(() => ({})) };
}

function Erreurs({ l }: { l: string[] }) { return l.length ? <ul className="sp-ed-erreurs" role="alert">{l.map((e) => <li key={e}>{e}</li>)}</ul> : null; }
function Export({ type, brouillons = true }: { type: string; brouillons?: boolean }) {
  return (
    <p className="sp-ed-export">Exporter :{" "}
      <a href={`/api/studio/export?type=${type}`}>{type === "visuels" ? "liste JSON" : "validés (JSON)"}</a>{" · "}
      <a href={`/api/studio/export?type=${type}&format=csv${type === "visuels" ? "" : "&brouillons=1"}`}>{type === "visuels" ? "liste CSV" : "tout en CSV"}</a>
      {brouillons && type !== "visuels" && <>{" · "}<a href={`/api/studio/export?type=${type}&brouillons=1`}>avec brouillons (JSON)</a></>}
    </p>
  );
}

const VIDE_Q: QuizEdit = { id: "", theme: "creole", public: "tous", q: "", r: ["", "", "", ""], info: "", source: "", statut: "brouillon" };

export function EditeurQuiz() {
  const [liste, setListe] = useState<QuizEdit[]>([]);
  const [x, setX] = useState<QuizEdit>(VIDE_Q);
  const [err, setErr] = useState<string[]>([]);
  const [ok, setOk] = useState("");
  const charger = useCallback(async () => { const r = await appeler("quiz"); if (r.ok) setListe(r.data.liste); }, []);
  useEffect(() => { charger(); }, [charger]);
  const maj = (p: Partial<QuizEdit>) => { setX({ ...x, ...p }); setOk(""); };
  const problemes = validerQuiz(x);
  async function enregistrer() {
    setErr(problemes); if (problemes.length) return;
    const r = await appeler("quiz", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "quiz", item: x }) });
    if (!r.ok) return setErr(r.data.erreurs || [r.data.erreur || "Enregistrement impossible."]);
    setOk("Enregistrée."); setX(VIDE_Q); charger();
  }
  return (
    <>
      <section className="sp-bloc">
        <h2>{x.id && liste.some((l) => l.id === x.id) ? "Modifier la question" : "Nouvelle question"}</h2>
        <label className="sp-ed-champ">Question<textarea className="sp-saisie" rows={2} maxLength={200} value={x.q} onChange={(e) => maj({ q: e.target.value, id: x.id || slug(e.target.value).slice(0, 40) })} /></label>
        <label className="sp-ed-champ">Bonne réponse<input className="sp-saisie" maxLength={80} value={x.r[0]} onChange={(e) => maj({ r: [e.target.value, ...x.r.slice(1)] })} /></label>
        {[1, 2, 3].map((k) => <label key={k} className="sp-ed-champ">Mauvaise réponse {k}<input className="sp-saisie" maxLength={80} value={x.r[k]} onChange={(e) => maj({ r: x.r.map((v, i) => (i === k ? e.target.value : v)) })} /></label>)}
        <p className="texte-doux">Le jeu mélange l'ordre des réponses : la bonne réponse est toujours saisie en premier ici.</p>
        <label className="sp-ed-champ">Explication affichée après la réponse<textarea className="sp-saisie" rows={2} maxLength={300} value={x.info} onChange={(e) => maj({ info: e.target.value })} /></label>
        <label className="sp-ed-champ">Source (livre ou site)<input className="sp-saisie" value={x.source} onChange={(e) => maj({ source: e.target.value })} /></label>
        <div className="sp-ed-ligne">
          <label>Thème <select className="sp-saisie" value={x.theme} onChange={(e) => maj({ theme: e.target.value })}>{THEMES_QUIZ.map(([id, nom]) => <option key={id} value={id}>{nom}</option>)}</select></label>
          <label>Public <select className="sp-saisie" value={x.public} onChange={(e) => maj({ public: e.target.value as QuizEdit["public"] })}><option value="tous">Tous</option><option value="enfant">Enfants</option></select></label>
          <label>État <select className="sp-saisie" value={x.statut} onChange={(e) => maj({ statut: e.target.value as QuizEdit["statut"] })}><option value="brouillon">Brouillon</option><option value="valide">Validée</option></select></label>
          <label>Identifiant <input className="sp-saisie" value={x.id} onChange={(e) => maj({ id: slug(e.target.value) })} /></label>
        </div>
        <Erreurs l={err} />
        {ok && <p className="sp-etat" role="status">{ok}</p>}
        <button type="button" className="pastille-jouer" onClick={enregistrer}>Enregistrer</button>
        {x.id && <button type="button" className="arcade-lien" onClick={() => { setX(VIDE_Q); setErr([]); }}>Nouvelle question vide</button>}
      </section>
      <section className="sp-bloc"><h2>Questions ({liste.length})</h2><Export type="quiz" />
        <ul className="sp-liste">{liste.map((l) => (
          <li key={l.id}><span><b>{l.q}</b><small> {l.statut === "valide" ? "Validée" : "Brouillon"} · {l.theme}</small></span>
            <span className="sp-ed-actions"><button type="button" onClick={() => { setX(l); setErr([]); window.scrollTo({ top: 0 }); }}>Modifier</button>
              <button type="button" onClick={async () => { if (confirm("Supprimer cette question ?")) { await appeler("quiz", { method: "DELETE" }, `&id=${encodeURIComponent(l.id)}`); charger(); } }}>Supprimer</button></span></li>
        ))}</ul>
        {!liste.length && <p className="texte-doux">Aucune question pour l'instant.</p>}
      </section>
    </>
  );
}

const VIDE_F: FicheEdit = { id: "", collection: "fruits", titre: "", texte: "", sources: [""], jeu: "*", parties: 5, statut: "brouillon" };

export function EditeurFiches() {
  const [liste, setListe] = useState<FicheEdit[]>([]);
  const [jeux, setJeux] = useState<string[]>([]);
  const [x, setX] = useState<FicheEdit>(VIDE_F);
  const [err, setErr] = useState<string[]>([]);
  const [ok, setOk] = useState("");
  const charger = useCallback(async () => { const r = await appeler("fiches"); if (r.ok) { setListe(r.data.liste); setJeux(r.data.jeux); } }, []);
  useEffect(() => { charger(); }, [charger]);
  const maj = (p: Partial<FicheEdit>) => { setX({ ...x, ...p }); setOk(""); };
  const problemes = validerFiche(x, jeux);
  async function enregistrer() {
    setErr(problemes); if (problemes.length) return;
    const r = await appeler("fiches", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "fiches", item: x }) });
    if (!r.ok) return setErr(r.data.erreurs || [r.data.erreur || "Enregistrement impossible."]);
    setOk("Enregistrée."); setX(VIDE_F); charger();
  }
  return (
    <>
      <section className="sp-bloc">
        <h2>{x.id && liste.some((l) => l.id === x.id) ? "Modifier la fiche" : "Nouvelle fiche du carnet"}</h2>
        <label className="sp-ed-champ">Titre<input className="sp-saisie" maxLength={60} value={x.titre} onChange={(e) => maj({ titre: e.target.value, id: x.id || slug(e.target.value) })} /></label>
        <label className="sp-ed-champ">Texte (40 à 600 signes)<textarea className="sp-saisie" rows={5} maxLength={600} value={x.texte} onChange={(e) => maj({ texte: e.target.value })} /></label>
        <label className="sp-ed-champ">Sources (une par ligne)<textarea className="sp-saisie" rows={2} value={x.sources.join("\n")} onChange={(e) => maj({ sources: e.target.value.split("\n") })} /></label>
        <div className="sp-ed-ligne">
          <label>Collection <select className="sp-saisie" value={x.collection} onChange={(e) => maj({ collection: e.target.value })}>{COLLECTIONS_IDS.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
          <label>Se débloque avec <select className="sp-saisie" value={x.jeu} onChange={(e) => maj({ jeu: e.target.value })}><option value="*">Parties au total</option>{jeux.map((j) => <option key={j} value={j}>{j}</option>)}</select></label>
          <label>Parties <input className="sp-saisie" type="number" min={1} max={100} value={x.parties} onChange={(e) => maj({ parties: Number(e.target.value) })} /></label>
          <label>État <select className="sp-saisie" value={x.statut} onChange={(e) => maj({ statut: e.target.value as FicheEdit["statut"] })}><option value="brouillon">Brouillon</option><option value="valide">Validée</option></select></label>
          <label>Identifiant <input className="sp-saisie" value={x.id} onChange={(e) => maj({ id: slug(e.target.value) })} /></label>
        </div>
        <Erreurs l={err} />
        {ok && <p className="sp-etat" role="status">{ok}</p>}
        <button type="button" className="pastille-jouer" onClick={enregistrer}>Enregistrer</button>
      </section>
      <section className="sp-bloc"><h2>Fiches ({liste.length})</h2><Export type="fiches" />
        <ul className="sp-liste">{liste.map((l) => (
          <li key={l.id}><span><b>{l.titre}</b><small> {l.statut === "valide" ? "Validée" : "Brouillon"} · {l.collection}</small></span>
            <span className="sp-ed-actions"><button type="button" onClick={() => { setX(l); setErr([]); window.scrollTo({ top: 0 }); }}>Modifier</button>
              <button type="button" onClick={async () => { if (confirm("Supprimer cette fiche ?")) { await appeler("fiches", { method: "DELETE" }, `&id=${encodeURIComponent(l.id)}`); charger(); } }}>Supprimer</button></span></li>
        ))}</ul>
        {!liste.length && <p className="texte-doux">Aucune fiche pour l'instant. Les 24 fiches existantes restent dans le code.</p>}
      </section>
    </>
  );
}

export function BibliothequeVisuels() {
  const [liste, setListe] = useState<Visuel[]>([]);
  const [s, setS] = useState<SlotVisuel>({ nom: "", usage: "" });
  const [err, setErr] = useState<string[]>([]);
  const charger = useCallback(async () => { const r = await appeler("visuels"); if (r.ok) setListe(r.data.liste); }, []);
  useEffect(() => { charger(); }, [charger]);
  async function ajouter() {
    const e = validerSlot(s); setErr(e); if (e.length) return;
    const r = await appeler("visuels", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "visuels", item: s }) });
    if (!r.ok) return setErr(r.data.erreurs || ["Enregistrement impossible."]);
    setS({ nom: "", usage: "" }); charger();
  }
  const manquants = liste.filter((v) => v.statut === "temporaire").length;
  return (
    <>
      <section className="sp-bloc"><h2>Ajouter un emplacement</h2>
        <p className="texte-doux">Réserve un nom de fichier pour un futur visuel. Aucun visuel n'est créé ici : tu déposes le PNG dans le dossier indiqué, puis son nom est ajouté à la liste des visuels prêts dans le code.</p>
        <label className="sp-ed-champ">Nom du fichier (ex. fruit-letchi.png)<input className="sp-saisie" value={s.nom} onChange={(e) => setS({ ...s, nom: e.target.value.toLowerCase() })} /></label>
        <label className="sp-ed-champ">Usage<input className="sp-saisie" maxLength={120} value={s.usage} onChange={(e) => setS({ ...s, usage: e.target.value })} /></label>
        <Erreurs l={err} />
        <button type="button" className="pastille-jouer" onClick={ajouter}>Ajouter</button>
      </section>
      <section className="sp-bloc"><h2>Visuels ({liste.length}, dont {manquants} à fournir)</h2><Export type="visuels" brouillons={false} />
        <ul className="sp-liste">{liste.map((v) => (
          <li key={v.nom}><span><b>{v.nom}</b><small> {v.statut === "pret" ? "Prêt" : "Emplacement temporaire"} · {v.usage}</small><small className="sp-ed-chemin">{v.chemin}</small></span>
            {v.statut === "temporaire" && <button type="button" onClick={async () => { if (confirm("Retirer cet emplacement ajouté à la main ?")) { await appeler("visuels", { method: "DELETE" }, `&id=${encodeURIComponent(v.nom)}`); charger(); } }}>Retirer</button>}</li>
        ))}</ul>
      </section>
    </>
  );
}
