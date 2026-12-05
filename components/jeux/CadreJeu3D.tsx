"use client";
import { useEffect, useRef, useState } from "react";
import BoutiqueExtras from "./BoutiqueExtras";

const ESSAI_SECONDES = 180;

/**
 * Cadre plein écran des jeux 3D statiques (public/jeux-3d).
 * Quand on quitte la page par la navigation du site (geste retour, barre du bas…),
 * le jeu est d'abord libéré : sinon son contexte WebGL restait actif jusqu'au passage
 * du ramasse-miettes, et après quelques jeux iOS coupait les plus anciens (écran noir).
 *
 * Essai gratuit (Kwélafé Studio) : 3 minutes de jeu par jeu et par appareil, comptées
 * seulement quand la page est visible. Quitter puis revenir ne remet pas le temps à zéro.
 */
export default function CadreJeu3D({ src, titre, jeu = "jeu", essai = false, urlAbonnement = "" }: { src: string; titre: string; jeu?: string; essai?: boolean; urlAbonnement?: string }) {
  const cadre = useRef<HTMLIFrameElement>(null);
  const cle = `kw-essai-${jeu}`;
  const lire = () => { try { return Math.min(ESSAI_SECONDES, Number(localStorage.getItem(cle)) || 0); } catch { return 0; } };
  const [utilise, setUtilise] = useState(0);
  const fini = essai && utilise >= ESSAI_SECONDES;

  useEffect(() => { if (essai) setUtilise(lire()); }, [essai]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!essai) return;
    const t = setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const v = lire() + 1;
      try { localStorage.setItem(cle, String(v)); } catch { /* rien */ }
      setUtilise(v);
    }, 1000);
    return () => clearInterval(t);
  }, [essai]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = cadre.current;
    return () => {
      if (!el) return;
      try {
        const w = el.contentWindow as (Window & { kwelafeLiberer?: () => void }) | null;
        w?.kwelafeLiberer?.();
      } catch { /* cadre déjà fermé */ }
      try { el.src = "about:blank"; } catch { /* rien */ }
    };
  }, []);

  const reste = Math.max(0, ESSAI_SECONDES - utilise);
  const mm = `${Math.floor(reste / 60)}:${String(reste % 60).padStart(2, "0")}`;
  return (
    <>
      <iframe
        ref={cadre}
        src={fini ? "about:blank" : src}
        title={titre}
        allow="fullscreen; autoplay"
        style={{ position: "fixed", inset: 0, width: "100vw", height: "100dvh", border: 0, background: "#0b1530", zIndex: 50 }}
      />
      <BoutiqueExtras jeu={`3d:${jeu}`} cadre={cadre} />
      {essai && !fini && utilise > 0 && (
        <div style={{ position: "fixed", right: 12, bottom: "max(12px, env(safe-area-inset-bottom))", zIndex: 55, background: "rgba(10,20,45,.85)", color: "#ffd84d", fontWeight: 800, fontSize: 13, padding: "6px 12px", borderRadius: 999, pointerEvents: "none" }}>
          Essai gratuit · {mm}
        </div>
      )}
      {fini && (
        <div role="dialog" aria-modal="true" aria-label="Essai gratuit terminé" style={{ position: "fixed", inset: 0, zIndex: 60, display: "grid", placeItems: "center", padding: 16, background: "rgba(8,16,36,.92)" }}>
          <div style={{ width: "min(440px,100%)", background: "#fffdf8", color: "#16264a", borderRadius: 24, padding: "24px 22px", textAlign: "center", boxShadow: "0 24px 60px rgba(0,0,0,.5)" }}>
            <h2 style={{ fontFamily: "Fraunces, Georgia, serif", fontSize: 24, margin: "0 0 10px" }}>Ton essai gratuit est terminé</h2>
            <p style={{ fontSize: 16, lineHeight: 1.5, margin: "0 0 16px" }}>
              Tu as joué trois minutes à {titre}. Abonne-toi pour jouer sans limite à tous les jeux péi, ou reviens demain : le jeu du jour est offert.
            </p>
            <a href={urlAbonnement} style={{ display: "inline-block", background: "#ffc400", color: "#16264a", fontWeight: 800, fontSize: 18, padding: "14px 30px", borderRadius: 999, textDecoration: "none" }}>S&apos;abonner · 2,99 € par mois</a>
            <div style={{ marginTop: 14 }}><a href="/studio" style={{ color: "#16264a", fontWeight: 700 }}>Retour aux jeux</a></div>
          </div>
        </div>
      )}
    </>
  );
}
