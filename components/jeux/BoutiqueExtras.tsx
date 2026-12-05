"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";

// Extras payants d'un jeu (règles : lib/extras-catalogue.ts). Le jeu de base est toujours gratuit.
// Ce composant n'affiche rien tant que le jeu n'a aucun extra en vente : il est donc sans effet visible
// aujourd'hui. Dès qu'un extra « pret » existe pour le jeu, une petite pastille « Extras » apparaît
// en bas à gauche, loin des bords tactiles utilisés par les jeux, sans minuteur et sans pastille rouge.

type ExtraClient = { id: string; titre: string; description: string; type: string; prix: string; url: string; possede: boolean; projet: boolean };
type Reponse = { extras: ExtraClient[]; peutAcheter: boolean };
type KwExtrasApi = { possede: (id: string) => boolean; liste: () => string[]; ouvrir: () => void; surChangement: (fn: () => void) => () => void };
declare global { interface Window { KwExtras?: KwExtrasApi } }

export default function BoutiqueExtras({ jeu, cadre }: { jeu: string; cadre?: RefObject<HTMLIFrameElement | null> }) {
  const [rep, setRep] = useState<Reponse | null>(null);
  const [ouvert, setOuvert] = useState(false);
  const [question] = useState(() => { const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4); return { a, b }; });
  const [reponse, setReponse] = useState("");
  const [adulte, setAdulte] = useState(false);
  const ecouteurs = useRef(new Set<() => void>());

  const charger = useCallback(async () => {
    try {
      const r = await fetch(`/api/extras?jeu=${encodeURIComponent(jeu)}`, { cache: "no-store" });
      if (!r.ok) return;
      setRep(await r.json());
    } catch { /* hors ligne : le jeu reste jouable, sans extras */ }
  }, [jeu]);

  useEffect(() => { charger(); }, [charger]);
  useEffect(() => {
    const retour = () => { if (document.visibilityState === "visible") charger(); };
    document.addEventListener("visibilitychange", retour);
    return () => document.removeEventListener("visibilitychange", retour);
  }, [charger]);

  const possedes = useMemo(() => new Set((rep?.extras || []).filter((e) => e.possede).map((e) => e.id)), [rep]);

  // Le jeu (dans l'iframe) ou le jeu 2D interroge : KwExtras.possede("<id extra>")
  useEffect(() => {
    const api: KwExtrasApi = {
      possede: (id) => possedes.has(id),
      liste: () => [...possedes],
      ouvrir: () => setOuvert(true),
      surChangement: (fn) => { ecouteurs.current.add(fn); return () => { ecouteurs.current.delete(fn); }; },
    };
    window.KwExtras = api;
    const poser = () => { try { (cadre?.current?.contentWindow as (Window & { KwExtras?: KwExtrasApi }) | null | undefined) && ((cadre!.current!.contentWindow as Window & { KwExtras?: KwExtrasApi }).KwExtras = api); } catch { /* cadre pas prêt */ } };
    poser();
    const el = cadre?.current;
    el?.addEventListener("load", poser);
    ecouteurs.current.forEach((fn) => { try { fn(); } catch { /* écouteur du jeu */ } });
    return () => { el?.removeEventListener("load", poser); };
  }, [possedes, cadre]);

  if (!rep || rep.extras.length === 0) return null;
  const bon = Number(reponse) === question.a * question.b;

  return (
    <>
      <button type="button" onClick={() => setOuvert(true)} aria-haspopup="dialog"
        style={{ position: "fixed", left: "max(14px, env(safe-area-inset-left))", bottom: "max(46px, calc(env(safe-area-inset-bottom) + 34px))", zIndex: 54, background: "rgba(255,253,248,.92)", color: "#16264a", border: 0, borderRadius: 999, padding: "8px 14px", fontWeight: 800, fontSize: 14, boxShadow: "0 4px 14px rgba(0,0,0,.28)" }}>
        Extras
      </button>
      {ouvert && (
        <div role="dialog" aria-modal="true" aria-label={`Extras de ${jeu}`} onClick={() => setOuvert(false)}
          style={{ position: "fixed", inset: 0, zIndex: 70, display: "grid", placeItems: "center", padding: 16, background: "rgba(8,16,36,.8)" }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "min(460px,100%)", maxHeight: "86dvh", overflowY: "auto", background: "#fffdf8", color: "#16264a", borderRadius: 24, padding: "22px 20px", boxShadow: "0 24px 60px rgba(0,0,0,.5)" }}>
            <h2 style={{ fontFamily: "Fraunces, Georgia, serif", fontSize: 24, margin: "0 0 6px" }}>Extras</h2>
            <p style={{ margin: "0 0 14px", fontSize: 15, lineHeight: 1.45 }}>Le jeu reste gratuit en entier. Les extras sont des plus, à acheter une seule fois si tu en as envie.</p>
            {!adulte ? (
              <div style={{ background: "#f3ecdc", borderRadius: 16, padding: 14 }}>
                <b>Demande à un adulte</b>
                <p style={{ margin: "6px 0 10px", fontSize: 15 }}>Pour voir les achats, un adulte répond : {question.a} × {question.b} = ?</p>
                <input inputMode="numeric" value={reponse} onChange={(e) => setReponse(e.target.value.replace(/\D/g, "").slice(0, 3))} aria-label="Réponse"
                  style={{ width: 90, fontSize: 20, padding: "8px 10px", borderRadius: 12, border: "2px solid #c9bfa6", marginRight: 10 }} />
                <button type="button" disabled={!bon} onClick={() => setAdulte(true)}
                  style={{ background: bon ? "#ffc400" : "#e6dfcc", color: "#16264a", border: 0, borderRadius: 999, padding: "10px 18px", fontWeight: 800, fontSize: 16 }}>Continuer</button>
              </div>
            ) : (
              <>
                {!rep.peutAcheter && <p style={{ background: "#f3ecdc", borderRadius: 14, padding: 12, fontSize: 15, margin: "0 0 12px" }}>Pour acheter un extra, un adulte doit se connecter avec son compte Kwélafé. Le jeu, lui, reste ouvert pour tout le monde.</p>}
                <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 10 }}>
                  {rep.extras.map((e) => (
                    <li key={e.id} style={{ border: "2px solid #eadfc4", borderRadius: 16, padding: 12 }}>
                      <b style={{ fontSize: 17 }}>{e.titre}</b>{e.projet && <small style={{ marginLeft: 8, color: "#8a4b1f" }}>(en préparation, visible des administrateurs)</small>}
                      <p style={{ margin: "4px 0 8px", fontSize: 15, lineHeight: 1.4 }}>{e.description}</p>
                      {e.possede
                        ? <span style={{ fontWeight: 800, color: "#2f7a3a" }}>Tu l&apos;as déjà</span>
                        : rep.peutAcheter && !e.projet
                          ? <a href={e.url} target="_blank" rel="noopener noreferrer" style={{ display: "inline-block", background: "#ffc400", color: "#16264a", fontWeight: 800, borderRadius: 999, padding: "10px 18px", textDecoration: "none" }}>Voir sur la boutique · {e.prix}</a>
                          : null}
                    </li>
                  ))}
                </ul>
                <p style={{ margin: "12px 0 0", fontSize: 13, color: "#5b6580" }}>Après l&apos;achat, reviens ici : l&apos;extra apparaît tout seul. <button type="button" onClick={charger} style={{ background: "none", border: 0, color: "#16264a", fontWeight: 800, textDecoration: "underline", padding: 0 }}>J&apos;ai acheté : actualiser</button></p>
              </>
            )}
            <div style={{ marginTop: 14, textAlign: "center" }}>
              <button type="button" onClick={() => setOuvert(false)} style={{ background: "none", border: 0, color: "#16264a", fontWeight: 800, fontSize: 16, textDecoration: "underline" }}>Retour au jeu</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
