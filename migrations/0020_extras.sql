-- Extras payants des jeux (5 décembre 2026).
-- Tous les jeux sont gratuits en entier. Seuls des extras optionnels (niveaux en plus, décors,
-- contenus éducatifs en plus, cosmétiques, ateliers) peuvent s'acheter, une seule fois, via la
-- boutique Shopify. Le droit est accordé par le webhook « orders/paid » (voir lib/extras.ts).
CREATE TABLE IF NOT EXISTS extras_achetes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  extra_id TEXT NOT NULL,                 -- identifiant dans lib/extras-catalogue.ts
  commande TEXT NOT NULL,                 -- gid://shopify/Order/...
  client_id TEXT,                         -- gid://shopify/Customer/... (peut manquer si achat sans compte)
  email TEXT,                             -- courriel de la commande, en minuscules (repli si pas de compte)
  date TEXT NOT NULL,
  UNIQUE (commande, extra_id)
);
CREATE INDEX IF NOT EXISTS idx_extras_client ON extras_achetes (client_id);
CREATE INDEX IF NOT EXISTS idx_extras_email ON extras_achetes (email);
