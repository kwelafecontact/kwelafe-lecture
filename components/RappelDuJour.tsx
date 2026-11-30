"use client";
// Rappel du jour : l'interrupteur des notifications, dans les Réglages.
// Le navigateur demande lui-même la permission ; on ne force rien et on n'insiste pas.
import { useEffect, useState } from "react";

type Etat = "chargement" | "impossible" | "pas-prete" | "refuse" | "eteint" | "allume";

const base64UrlVersOctets = (s: string) => {
  const p = (s + "=".repeat((4 - (s.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const brut = atob(p);
  return Uint8Array.from([...brut].map((c) => c.charCodeAt(0)));
};

export default function RappelDuJour() {
  const [etat, setEtat] = useState<Etat>("chargement");
  const [occupe, setOccupe] = useState(false);

  useEffect(() => {
    (async () => {
      if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) {
        return setEtat("impossible");
      }
      const r = await fetch("/api/notifications/cle").then((x) => x.json()).catch(() => null);
      if (!r?.prete) return setEtat("pas-prete");
      if (Notification.permission === "denied") return setEtat("refuse");
      const sw = await navigator.serviceWorker.ready.catch(() => null);
      const abo = await sw?.pushManager.getSubscription().catch(() => null);
      setEtat(abo ? "allume" : "eteint");
    })();
  }, []);

  async function basculer() {
    setOccupe(true);
    try {
      const sw = await navigator.serviceWorker.ready;
      const dejala = await sw.pushManager.getSubscription();
      if (dejala) {
        await fetch("/api/notifications/desabonner", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: dejala.endpoint }),
        }).catch(() => {});
        await dejala.unsubscribe().catch(() => {});
        setEtat("eteint");
      } else {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") { setEtat(permission === "denied" ? "refuse" : "eteint"); return; }
        const { cle } = await fetch("/api/notifications/cle").then((x) => x.json());
        const abo = await sw.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64UrlVersOctets(cle) as BufferSource,
        });
        const r = await fetch("/api/notifications/abonner", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(abo.toJSON()),
        });
        setEtat(r.ok ? "allume" : "eteint");
      }
    } catch {
      setEtat("eteint");
    } finally {
      setOccupe(false);
    }
  }

  if (etat === "chargement" || etat === "pas-prete") return null;
  if (etat === "impossible") {
    return (
      <div className="rg-ligne"><div><b>Rappel du jour</b>
        <small>Cet appareil ne sait pas recevoir de notification. Sur iPhone et iPad, il faut d'abord ajouter Kwélafé à l'écran d'accueil.</small></div></div>
    );
  }
  if (etat === "refuse") {
    return (
      <div className="rg-ligne"><div><b>Rappel du jour</b>
        <small>Les notifications sont bloquées pour Kwélafé dans les réglages de votre navigateur. Autorisez-les là-bas, puis revenez ici.</small></div></div>
    );
  }
  return (
    <label className="rg-ligne">
      <div><b>Rappel du jour</b><small>Une notification par jour avec la sirandane, le mot péi ou le lieu à deviner. Jamais de publicité.</small></div>
      <input type="checkbox" className="rg-bascule" checked={etat === "allume"} disabled={occupe} onChange={basculer} />
    </label>
  );
}
