-- Rappel du jour : les appareils qui ont accepté de recevoir une notification.
-- Aucun nom, aucune adresse : seulement l'adresse technique donnée par le navigateur.
CREATE TABLE IF NOT EXISTS notif_abos (
  endpoint TEXT PRIMARY KEY,
  client_id TEXT,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  cree_le TEXT DEFAULT (datetime('now')),
  dernier_envoi TEXT,
  echecs INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_notif_client ON notif_abos(client_id);
