-- Les voix du site : un enregistrement par ligne de contenu et par langue.
-- Le son lui-même est rangé dans R2 sous voix/<serie>/<item>/<langue>.mp3 ;
-- cette table garde seulement de quoi le retrouver et l'afficher.
CREATE TABLE IF NOT EXISTS voix (
  cle TEXT PRIMARY KEY,
  serie TEXT NOT NULL,
  item TEXT NOT NULL,
  langue TEXT NOT NULL,
  texte TEXT NOT NULL,
  duree REAL,
  taille INTEGER,
  type TEXT,
  cree_le TEXT DEFAULT (datetime('now')),
  par TEXT
);
CREATE INDEX IF NOT EXISTS idx_voix_serie ON voix(serie);
