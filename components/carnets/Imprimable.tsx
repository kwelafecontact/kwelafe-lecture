"use client";
import { createPortal } from "react-dom";
import type { Carnet } from "@/lib/carnets-types";
import { QUESTION_MOT, QUESTION_PROMESSE, type ModeleCarnet } from "@/lib/jeux/serie3/carnets";
import { signature } from "./outils";

// La version papier : un carnet par page, sobre, lisible, avec le lien Kwélafé en bas de chaque page.
// Cachée à l'écran, elle est la seule chose visible à l'impression (voir .lv-print dans globals.css).
export default function Imprimable({ liste }: { liste: { modele: ModeleCarnet; carnet: Carnet }[] }) {
  return createPortal(
    <div className="lv-print" aria-hidden>
      {liste.map(({ modele, carnet }) => (
        <section key={modele.id} className="lv-carnet">
          <header>
            {modele.image ? <img src={modele.image} alt="" width={90} height={90} /> : <span className="lv-emoji">{modele.emoji}</span>}
            <div><h1>{modele.titre}</h1><p>{modele.sous}</p></div>
          </header>
          <p className="lv-signe">{signature(carnet)}</p>
          {modele.feuillets.map((f, i) => {
            const p = carnet.pages[String(i)];
            if (!p?.t.trim()) return null;
            return <div className="lv-bloc" key={i}><h2>{f.q}</h2><p>{p.t}</p></div>;
          })}
          {carnet.pages.mot?.t.trim() && <div className="lv-bloc lv-mot"><h2>{QUESTION_MOT}</h2><p>{carnet.pages.mot.t}</p></div>}
          {carnet.pages.promesse?.t.trim() && <div className="lv-bloc"><h2>{QUESTION_PROMESSE}</h2><p>{carnet.pages.promesse.t}</p></div>}
          {carnet.scelle && <p className="lv-sceau">Nout Léritaz · transmis</p>}
        </section>
      ))}
      <footer className="lv-pied">Nout Léritaz · kwelafeproduction.com</footer>
    </div>,
    document.body
  );
}
