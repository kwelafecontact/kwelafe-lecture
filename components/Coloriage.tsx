"use client";
// Atelier de coloriage : deux calques.
//  - dessous, le calque de peinture (seau, pinceau, gomme) ;
//  - dessus, le dessin au trait, posé en « produit » (le blanc devient transparent), donc les traits restent toujours nets.
// Le seau remplit la zone fermée touchée, calculée sur les traits du dessin.
import { useCallback, useEffect, useRef, useState } from "react";
import { DESSINS, PALETTE, sourceDessin, type Dessin } from "@/lib/coloriages";
import { fx, preparerFx } from "@/lib/kwfx";
import Ico from "./Ico";
import { useModeActivite } from "@/lib/mode-activite";

type Outil = "seau" | "pinceau" | "gomme";
const LARGEUR_MAX = 1200;
const CLE = (id: string) => "kw-col2-" + id;

function charger(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
}

function hexRgb(h: string): [number, number, number] {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export default function Coloriage({ depart }: { depart?: string }) {
  const [d, setD] = useState<Dessin | null>(null);
  const [faits, setFaits] = useState<Record<string, boolean>>({});
  useEffect(() => { preparerFx({ theme: "flore", public: "enfant" }); }, []);
  // Arrivée depuis « le coloriage de la semaine » : on ouvre directement le bon dessin.
  useEffect(() => {
    if (!depart) return;
    const x = DESSINS.find((y) => y.id === depart);
    if (x) setD(x);
  }, [depart]);
  useEffect(() => {
    const f: Record<string, boolean> = {};
    try { for (const x of DESSINS) if (localStorage.getItem(CLE(x.id))) f[x.id] = true; } catch {}
    setFaits(f);
  }, [d]);

  // La galerie est rangée en deux familles : les dessins simples, puis les dessins fouillés.
  const rayon = (titre: string, sous: string, liste: Dessin[]) => liste.length === 0 ? null : (
    <>
      <div className="col-rayon"><b>{titre}</b><small>{sous}</small></div>
      <div className="col-galerie">
        {liste.map((x) => (
          <button key={x.id} className="col-vignette" onClick={() => setD(x)}>
            <span className="col-vignette-img">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={x.vignette || sourceDessin(x)} alt="" loading="lazy" />
              {faits[x.id] && <span className="col-badge">Commencé ✓</span>}
            </span>
            <b>{x.titre}</b>
            {x.legende && <small>{x.legende}</small>}
          </button>
        ))}
      </div>
    </>
  );

  if (!d) return (
    <div className="col-rayons">
      {rayon("Pour commencer", "De grandes zones, faciles à remplir", DESSINS.filter((x) => x.niveau !== "grands"))}
      {rayon("Pour les grands", "Beaucoup de détails, on prend son temps", DESSINS.filter((x) => x.niveau === "grands"))}
    </div>
  );

  return <Atelier dessin={d} retour={() => setD(null)} />;
}

function Atelier({ dessin, retour }: { dessin: Dessin; retour: () => void }) {
  const peinture = useRef<HTMLCanvasElement>(null);
  const traits = useRef<HTMLCanvasElement>(null);
  const murs = useRef<Uint8Array | null>(null);
  const historique = useRef<ImageData[]>([]);
  const trace = useRef<{ x: number; y: number } | null>(null);
  const [pret, setPret] = useState(false);
  const [outil, setOutil] = useState<Outil>("seau");
  const [couleur, setCouleur] = useState(PALETTE[0]);
  const [taille, setTaille] = useState(18);
  const [nbAnnuler, setNbAnnuler] = useState(0);
  const [bravo, setBravo] = useState(false);
  useModeActivite(true);

  // Chargement du dessin et de la peinture enregistrée
  useEffect(() => {
    let annule = false;
    (async () => {
      const img = await charger(sourceDessin(dessin));
      if (annule || !peinture.current || !traits.current) return;
      const k = Math.min(1, LARGEUR_MAX / img.naturalWidth);
      const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k);
      for (const c of [peinture.current, traits.current]) { c.width = w; c.height = h; }
      const t = traits.current.getContext("2d", { willReadFrequently: true })!;
      t.fillStyle = "#fff"; t.fillRect(0, 0, w, h);
      t.drawImage(img, 0, 0, w, h);
      // Les murs : tout pixel assez sombre est un trait que le seau ne traverse pas
      const px = t.getImageData(0, 0, w, h).data;
      const m = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) {
        const l = 0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2];
        m[i] = l < 170 ? 1 : 0;
      }
      murs.current = m;
      const p = peinture.current.getContext("2d")!;
      p.fillStyle = "#fff"; p.fillRect(0, 0, w, h);
      try {
        const sauve = localStorage.getItem(CLE(dessin.id));
        if (sauve) p.drawImage(await charger(sauve), 0, 0, w, h);
      } catch {}
      historique.current = [];
      setNbAnnuler(0);
      setPret(true);
    })().catch(() => setPret(true));
    return () => { annule = true; };
  }, [dessin]);

  const enregistrer = useCallback(() => {
    const c = peinture.current; if (!c) return;
    try { localStorage.setItem(CLE(dessin.id), c.toDataURL("image/webp", 0.85)); } catch {}
  }, [dessin.id]);

  function memoriser() {
    const c = peinture.current!; const ctx = c.getContext("2d")!;
    historique.current.push(ctx.getImageData(0, 0, c.width, c.height));
    if (historique.current.length > 20) historique.current.shift();
    setNbAnnuler(historique.current.length);
  }

  function annuler() {
    const c = peinture.current; const s = historique.current.pop();
    if (!c || !s) return;
    c.getContext("2d")!.putImageData(s, 0, 0);
    setNbAnnuler(historique.current.length);
    enregistrer();
  }

  function toutEffacer() {
    const c = peinture.current; if (!c) return;
    memoriser();
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
    try { localStorage.removeItem(CLE(dessin.id)); } catch {}
  }

  function position(e: React.PointerEvent) {
    const c = peinture.current!; const r = c.getBoundingClientRect();
    return { x: Math.floor((e.clientX - r.left) * c.width / r.width), y: Math.floor((e.clientY - r.top) * c.height / r.height) };
  }

  // Seau : remplissage de la zone fermée, puis on déborde de 2 px sous les traits pour ne laisser aucun liseré blanc
  function remplir(x0: number, y0: number) {
    const c = peinture.current!, m = murs.current; if (!m) return;
    const w = c.width, h = c.height;
    if (x0 < 0 || y0 < 0 || x0 >= w || y0 >= h || m[y0 * w + x0]) return;
    memoriser();
    const ctx = c.getContext("2d")!;
    const img = ctx.getImageData(0, 0, w, h); const px = img.data;
    const [r, g, b] = hexRgb(couleur);
    const vu = new Uint8Array(w * h);
    const pile = [y0 * w + x0]; vu[y0 * w + x0] = 1;
    const bord: number[] = [];
    while (pile.length) {
      const i = pile.pop()!;
      px[i * 4] = r; px[i * 4 + 1] = g; px[i * 4 + 2] = b; px[i * 4 + 3] = 255;
      const x = i % w;
      const voisins = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
      for (const v of voisins) {
        if (v < 0 || v >= w * h || vu[v]) continue;
        vu[v] = 1;
        if (m[v]) bord.push(v); else pile.push(v);
      }
    }
    for (let pas = 0; pas < 2; pas++) {
      const suivant: number[] = [];
      for (const i of bord) {
        px[i * 4] = r; px[i * 4 + 1] = g; px[i * 4 + 2] = b; px[i * 4 + 3] = 255;
        const x = i % w;
        for (const v of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
          if (v < 0 || v >= w * h || vu[v] || !m[v]) continue;
          vu[v] = 1; suivant.push(v);
        }
      }
      bord.length = 0; bord.push(...suivant);
    }
    ctx.putImageData(img, 0, 0);
    enregistrer();
  }

  function trait(a: { x: number; y: number }, b: { x: number; y: number }) {
    const ctx = peinture.current!.getContext("2d")!;
    ctx.strokeStyle = outil === "gomme" ? "#fff" : couleur;
    ctx.lineWidth = taille * (peinture.current!.width / 600);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }

  function appui(e: React.PointerEvent) {
    if (!pret) return;
    const p = position(e);
    if (outil === "seau") { remplir(p.x, p.y); fx("clic", e.currentTarget as Element); return; }
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    memoriser();
    trace.current = p; trait(p, p);
  }
  function deplacement(e: React.PointerEvent) {
    if (!trace.current) return;
    const p = position(e); trait(trace.current, p); trace.current = p;
  }
  function relache() {
    if (!trace.current) return;
    trace.current = null; enregistrer();
  }

  function telecharger() {
    const a = peinture.current, t = traits.current; if (!a || !t) return;
    const c = document.createElement("canvas"); c.width = a.width; c.height = a.height;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(a, 0, 0);
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(t, 0, 0);
    const lien = document.createElement("a");
    lien.download = `coloriage-${dessin.id}-kwelafe.png`;
    lien.href = c.toDataURL("image/png");
    lien.click();
  }

  function termine() {
    enregistrer();
    setBravo(true);
    fx("victoire");
  }

  return (
    <div className="col-atelier">
      <div className="col-haut">
        <button className="col-retour" onClick={retour}>← Les dessins</button>
        <h2>{dessin.titre}</h2>
      </div>

      <div className="col-corps">
        <div className={`col-toile outil-${outil}`}>
          <canvas ref={peinture} className="col-calque" />
          <canvas
            ref={traits}
            className="col-calque col-traits"
            onPointerDown={appui}
            onPointerMove={deplacement}
            onPointerUp={relache}
            onPointerCancel={relache}
            onPointerLeave={relache}
            role="img"
            aria-label={`Coloriage : ${dessin.titre}`}
          />
          {!pret && <div className="col-attente">Je prépare le dessin…</div>}
        </div>

        <aside className="col-outils">
          <div className="col-boutons-outils" role="radiogroup" aria-label="Outil">
            <button role="radio" aria-checked={outil === "seau"} className={outil === "seau" ? "sel" : ""} onClick={() => setOutil("seau")}><Ico n="seau" t={30} />Seau</button>
            <button role="radio" aria-checked={outil === "pinceau"} className={outil === "pinceau" ? "sel" : ""} onClick={() => setOutil("pinceau")}><Ico n="pinceau" t={30} />Pinceau</button>
            <button role="radio" aria-checked={outil === "gomme"} className={outil === "gomme" ? "sel" : ""} onClick={() => setOutil("gomme")}><Ico n="gomme" t={30} />Gomme</button>
          </div>

          {outil !== "seau" && (
            <div className="col-tailles" aria-label="Taille du pinceau">
              {[8, 18, 34].map((t) => (
                <button key={t} className={taille === t ? "sel" : ""} onClick={() => setTaille(t)} aria-label={`Taille ${t}`}>
                  <i style={{ width: t * 0.7 + 6, height: t * 0.7 + 6, background: outil === "gomme" ? "#bbb" : couleur }} />
                </button>
              ))}
            </div>
          )}

          <div className="col-palette">
            {PALETTE.map((c) => (
              <button key={c} aria-label={`Couleur ${c}`} className={c === couleur ? "sel" : ""} style={{ background: c }}
                onClick={() => { setCouleur(c); if (outil === "gomme") setOutil("seau"); }} />
            ))}
          </div>

          <div className="col-actions">
            <button onClick={annuler} disabled={!nbAnnuler}><Ico n="annuler" t={20} /> Annuler</button>
            <button onClick={toutEffacer}>Tout effacer</button>
            <button onClick={telecharger}><Ico n="telecharger" t={20} /> Enregistrer l'image</button>
            <button className="col-fini" onClick={termine}>J'ai fini !</button>
          </div>
        </aside>
      </div>

      {bravo && (
        <div className="col-bravo" onClick={() => setBravo(false)}>
          <div className="col-bravo-carte" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/apprendre/mascotte-detouree.webp" alt="" />
            <h3>Gayar ! Bravo !</h3>
            <p>Ton coloriage est gardé ici. Tu peux aussi l'enregistrer pour l'imprimer ou le montrer.</p>
            <div className="col-actions">
              <button onClick={telecharger}><Ico n="telecharger" t={20} /> Enregistrer l'image</button>
              <button className="col-fini" onClick={() => { setBravo(false); retour(); }}>Un autre dessin</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
