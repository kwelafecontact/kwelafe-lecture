/** Identité locale d'un appareil, partagée par la limite d'appareils et la mesure d'audience.
 *  Aucun traqueur, aucune donnée personnelle : un identifiant tiré au sort, gardé sur l'appareil. */
export function idAppareil(): string {
  try {
    let id = localStorage.getItem("kw-appareil") || "";
    if (!id) { id = crypto.randomUUID(); localStorage.setItem("kw-appareil", id); }
    return id;
  } catch { return ""; }
}

export function plateformeAppareil(): string {
  const ua = typeof navigator === "undefined" ? "" : navigator.userAgent;
  if (/iPad/.test(ua)) return "iPad";
  if (/iPhone/.test(ua)) return "iPhone";
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? "Téléphone Android" : "Tablette Android";
  if (/Mac/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "PC Windows";
  return "Ordinateur";
}

/** Vrai quand l'app tourne depuis l'écran d'accueil et non dans un onglet du navigateur. */
export function appInstallee(): boolean {
  try {
    return window.matchMedia("(display-mode: standalone)").matches
      || window.matchMedia("(display-mode: fullscreen)").matches
      || !!(navigator as unknown as { standalone?: boolean }).standalone;
  } catch { return false; }
}
