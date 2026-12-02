-- Mesure de l'entonnoir de lecture (2 décembre 2026).
-- Jusqu'ici le lecteur n'enregistrait rien pour un extrait gratuit (« un extrait ne compte pas
-- comme une lecture »), donc on ne savait pas combien de personnes ouvraient un livre offert,
-- ni où elles s'arrêtaient. Cette table ne sert qu'à la mesure : elle ne touche ni à la reprise
-- de lecture, ni à la série de jours, ni aux livres terminés, qui restent dans `progression`.
-- `interne` marque les comptes de l'équipe, les codes de test et les démonstrations d'école,
-- pour pouvoir les retirer des chiffres au lieu de les confondre avec de vrais lecteurs.
CREATE TABLE IF NOT EXISTS lectures_extrait (
  client_id TEXT NOT NULL,
  livre_id TEXT NOT NULL,
  pages INTEGER NOT NULL DEFAULT 0,
  pages_offertes INTEGER NOT NULL DEFAULT 0,
  fin INTEGER NOT NULL DEFAULT 0,
  secondes INTEGER NOT NULL DEFAULT 0,
  visiteur INTEGER NOT NULL DEFAULT 0,
  interne INTEGER NOT NULL DEFAULT 0,
  debut TEXT NOT NULL,
  maj TEXT NOT NULL,
  PRIMARY KEY (client_id, livre_id)
);
CREATE INDEX IF NOT EXISTS idx_lectures_extrait_maj ON lectures_extrait (maj);
