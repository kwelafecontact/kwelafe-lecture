-- Letchis précieux : le jeton des jeux Kwélafé (gagné en jouant, jamais acheté)
CREATE TABLE IF NOT EXISTS letchis (
  client_id TEXT PRIMARY KEY,
  solde INTEGER NOT NULL DEFAULT 0,            -- letchis disponibles
  total INTEGER NOT NULL DEFAULT 0,            -- letchis gagnés depuis le début
  serie INTEGER NOT NULL DEFAULT 0,            -- jours de suite
  meilleure_serie INTEGER NOT NULL DEFAULT 0,
  dernier_jour TEXT,                           -- dernier jour joué (heure de La Réunion)
  jokers INTEGER NOT NULL DEFAULT 0,           -- « jours cyclone » : un jour manqué pardonné
  jour TEXT,                                   -- jour des compteurs ci-dessous
  gagne_jour INTEGER NOT NULL DEFAULT 0,       -- letchis gagnés en partie ce jour (plafond)
  bertel_jour TEXT,                            -- jour du dernier bertel ouvert
  missions TEXT NOT NULL DEFAULT '{}',         -- JSON : avancement des missions du jour
  maj TEXT NOT NULL
);
