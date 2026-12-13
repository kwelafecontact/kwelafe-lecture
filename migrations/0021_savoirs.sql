-- Savoirs péi : contributions du public (témoignages, photos, documents, vidéos).
-- Rien n'est visible avant validation par l'éditeur (statut 'attente' → 'publie').
-- Les fichiers sont rangés dans R2 sous savoirs/<contribution>/<fichier> ; jamais publics directement.
CREATE TABLE IF NOT EXISTS savoirs_contrib (
  id TEXT PRIMARY KEY,
  categorie TEXT NOT NULL,
  titre TEXT NOT NULL,
  texte TEXT NOT NULL,
  lieu TEXT,
  nom TEXT,            -- nom ou pseudo affiché (facultatif)
  contact TEXT,        -- courriel ou téléphone, privé, jamais affiché
  statut TEXT NOT NULL DEFAULT 'attente',
  note TEXT,           -- note de l'éditeur (motif de refus, remarque)
  ip_hash TEXT,        -- empreinte, pour limiter les envois répétés
  cree_le TEXT DEFAULT (datetime('now')),
  decide_le TEXT
);
CREATE INDEX IF NOT EXISTS idx_savoirs_statut ON savoirs_contrib(statut, cree_le);
CREATE INDEX IF NOT EXISTS idx_savoirs_ip ON savoirs_contrib(ip_hash, cree_le);
CREATE TABLE IF NOT EXISTS savoirs_fichiers (
  id TEXT PRIMARY KEY,
  contrib_id TEXT NOT NULL,
  cle TEXT NOT NULL,
  nom TEXT,
  type TEXT NOT NULL,  -- type MIME vérifié à la lecture des premiers octets
  genre TEXT NOT NULL, -- image, video, audio, document
  taille INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_savoirs_fichiers ON savoirs_fichiers(contrib_id);
