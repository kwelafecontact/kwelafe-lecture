"use client";
// « Qui joue ? » en haut du Coin des enfants.
// L'enfant touche son avatar et le Coin le salue par son prénom : c'est le même profil que
// « Apprendre le créole » et « Mon île, pas à pas » (clé kw-app-profil), donc son parcours suit.
import { useEffect, useState } from "react";
import Link from "next/link";
import Ico from "@/components/Ico";
import AvatarProfil from "@/components/AvatarProfil";

type Profil = { id: string; nom: string; avatar: string | null };
type Progres = { xp: number; serie: number } | null;

export default function QuiJoue() {
  const [profils, setProfils] = useState<Profil[] | null>(null);
  const [connecte, setConnecte] = useState(false);
  const [prenom, setPrenom] = useState("");
  const [choisi, setChoisi] = useState<string | null>(null);
  const [progres, setProgres] = useState<Progres>(null);

  useEffect(() => {
    let deja: string | null = null;
    try { deja = sessionStorage.getItem("kw-app-profil"); } catch { /* rien */ }
    fetch("/api/apprendre").then((r) => r.json()).then((d) => {
      setConnecte(!!d.connecte);
      setPrenom(d.prenom || "");
      const ps: Profil[] = d.profils || [];
      setProfils(ps);
      if (deja !== null && (deja === "" || ps.some((p) => p.id === deja))) setChoisi(deja);
    }).catch(() => setProfils([]));
  }, []);

  useEffect(() => {
    if (choisi === null || !connecte) return;
    fetch(`/api/apprendre${choisi ? `?profil=${choisi}` : ""}`)
      .then((r) => r.json()).then((d) => setProgres(d.progres || null)).catch(() => setProgres(null));
  }, [choisi, connecte]);

  function prendre(id: string) {
    setChoisi(id);
    try { sessionStorage.setItem("kw-app-profil", id); } catch { /* rien */ }
  }

  if (profils === null) return null;

  // Personne n'est connecté : on invite doucement, sans bloquer le Coin.
  if (!connecte) {
    return (
      <div className="qui-joue qj-invite">
        <Ico n="famille" t={22} />
        <p>Crée un profil par enfant pour garder ses étoiles et sa série de jours.</p>
        <Link className="qj-lien" href="/auth">Se connecter</Link>
      </div>
    );
  }

  const moi = profils.find((p) => p.id === choisi);
  const nom = choisi === "" ? prenom || "toi" : moi?.nom || "";

  return (
    <div className="qui-joue">
      {choisi === null ? <b className="qj-titre">Qui joue ?</b> : <b className="qj-titre">Bonjour {nom} !</b>}
      <div className="qj-liste">
        {profils.map((p) => (
          <button key={p.id} type="button" onClick={() => prendre(p.id)} className={`qj-profil${choisi === p.id ? " qj-actif" : ""}`}>
            <span className="qj-avatar" aria-hidden><AvatarProfil v={p.avatar} t={56} /></span>
            <small>{p.nom}</small>
          </button>
        ))}
        <button type="button" onClick={() => prendre("")} className={`qj-profil${choisi === "" ? " qj-actif" : ""}`}>
          <span className="qj-avatar" aria-hidden><Ico n="compte" t={26} /></span>
          <small>{prenom || "Moi"}</small>
        </button>
        {profils.length < 6 && (
          <Link href="/parents" className="qj-profil qj-ajout">
            <span className="qj-avatar" aria-hidden>+</span>
            <small>Ajouter</small>
          </Link>
        )}
      </div>
      {choisi !== null && progres && (progres.serie > 0 || progres.xp > 0) && (
        <div className="qj-progres">
          {progres.serie > 0 && <span><Ico n="feu" t={16} /><b>{progres.serie}</b> jour{progres.serie > 1 ? "s" : ""} de suite</span>}
          {progres.xp > 0 && <span><Ico n="etoile" t={16} /><b>{progres.xp}</b> étoiles</span>}
        </div>
      )}
    </div>
  );
}
