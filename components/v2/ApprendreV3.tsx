"use client";
// Les deux parcours de l'onglet Apprendre : le kréol et l'île.
import { useState } from "react";
import CheminKreol, { type UniteKreol } from "./CheminKreol";
import ParcoursIle from "./ParcoursIle";
import type { Etape } from "@/lib/v2/parcours-ile";

export default function ApprendreV3({ unites, etapes }: { unites: UniteKreol[]; etapes: Etape[] }) {
  const [onglet, setOnglet] = useState<"kreol" | "ile">("kreol");
  return (
    <>
      <div className="kk-ong" role="tablist">
        <button role="tab" aria-selected={onglet === "kreol"} className={onglet === "kreol" ? "actif" : ""} onClick={() => setOnglet("kreol")}>🗣️ Parcours kréol</button>
        <button role="tab" aria-selected={onglet === "ile"} className={onglet === "ile" ? "actif" : ""} onClick={() => setOnglet("ile")}>🏝️ Découvrir l&apos;île</button>
      </div>
      <div style={{ position: "relative" }}>
        {onglet === "kreol" ? <CheminKreol unites={unites} /> : <ParcoursIle etapes={etapes} />}
      </div>
    </>
  );
}
