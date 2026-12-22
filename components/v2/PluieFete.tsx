"use client";
// Pluie de fleurs d'hibiscus, de frangipanes et de letchis : seulement quand une unité est finie.
const SPRITES = ["hibiscus1", "hibiscus2", "frangipane", "frangipane2", "letchi1", "letchi2"];
const GOUTTES = Array.from({ length: 22 }, (_, i) => ({
  s: SPRITES[i % SPRITES.length], x: (i * 37 + 11) % 96, d: 2.4 + ((i * 7) % 10) / 6, r: (i * 53) % 360, t: 26 + ((i * 13) % 26), del: ((i * 11) % 9) / 10,
}));
export default function PluieFete() {
  return (
    <div className="pf" aria-hidden="true">
      {GOUTTES.map((g, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i} src={`/apprendre/fete/${g.s}.webp`} alt="" style={{ left: g.x + "%", width: g.t, animationDuration: g.d + "s", animationDelay: g.del + "s", ["--r" as never]: g.r + "deg" }} />
      ))}
    </div>
  );
}
