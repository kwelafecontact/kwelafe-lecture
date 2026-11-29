-- Mesure d'audience (29/11/2026) : savoir combien de personnes installent vraiment l'app.
-- Une ligne par appareil sur lequel l'app a été installée (lancée en plein écran, hors navigateur),
-- et un compteur de passages par jour, pour suivre la fréquentation sans traqueur extérieur.
CREATE TABLE IF NOT EXISTS installations (
  appareil TEXT PRIMARY KEY,
  plateforme TEXT NOT NULL,
  premiere_fois TEXT NOT NULL,
  derniere_fois TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_installations_premiere ON installations (premiere_fois);

CREATE TABLE IF NOT EXISTS passages_jour (
  jour TEXT NOT NULL,
  mode TEXT NOT NULL,
  appareils INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (jour, mode)
);
