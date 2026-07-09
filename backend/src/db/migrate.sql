-- ════════════════════════════════════════════════════════════════
-- BeninDiscover — Migration : médias & localisation obligatoire
-- Exécuter avec : npm run db:migrate
-- ════════════════════════════════════════════════════════════════

-- ── Mise à jour table établissements ────────────────────────────
-- Ajouter les champs manquants si pas encore présents

ALTER TABLE etablissements
  ADD COLUMN IF NOT EXISTS adresse_complete  TEXT,
  ADD COLUMN IF NOT EXISTS pays              VARCHAR(80)  DEFAULT 'Bénin',
  ADD COLUMN IF NOT EXISTS code_postal       VARCHAR(20),
  ADD COLUMN IF NOT EXISTS google_maps_url   TEXT,
  ADD COLUMN IF NOT EXISTS localisation_validee BOOLEAN DEFAULT FALSE;

-- ── Table : etablissement_photos (mise à jour) ───────────────────
-- Ajouter légende et statut couverture
ALTER TABLE etablissement_photos
  ADD COLUMN IF NOT EXISTS legende   TEXT,
  ADD COLUMN IF NOT EXISTS couverture BOOLEAN DEFAULT FALSE;

-- ── Table : etablissement_videos ────────────────────────────────
CREATE TABLE IF NOT EXISTS etablissement_videos (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  etablissement_id  UUID NOT NULL REFERENCES etablissements(id) ON DELETE CASCADE,
  url               TEXT NOT NULL,
  type              VARCHAR(20) NOT NULL DEFAULT 'youtube'
                    CHECK (type IN ('youtube', 'vimeo', 'externe')),
  titre             VARCHAR(200),
  description       TEXT,
  thumbnail_url     TEXT,
  ordre             INTEGER DEFAULT 0,
  cree_le           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_videos_etablissement ON etablissement_videos(etablissement_id);

-- ── Vérification : au moins 1 photo requise avant publication ────
-- Ce sera géré côté applicatif (controller), pas par contrainte SQL
-- car les photos sont dans une table séparée.

-- ── Vue utilitaire : établissements complets ─────────────────────
CREATE OR REPLACE VIEW v_etablissements_complets AS
SELECT
  e.*,
  u.nom_complet   AS proprietaire_nom,
  u.email         AS proprietaire_email,
  u.telephone     AS proprietaire_telephone,
  -- Photo de couverture
  (SELECT ep.url FROM etablissement_photos ep
   WHERE ep.etablissement_id = e.id
   ORDER BY ep.couverture DESC, ep.ordre ASC LIMIT 1) AS photo_couverture,
  -- Nombre de photos
  (SELECT COUNT(*)::int FROM etablissement_photos ep
   WHERE ep.etablissement_id = e.id) AS nb_photos,
  -- Nombre de vidéos
  (SELECT COUNT(*)::int FROM etablissement_videos ev
   WHERE ev.etablissement_id = e.id) AS nb_videos
FROM etablissements e
LEFT JOIN users u ON u.id = e.proprietaire_id;
