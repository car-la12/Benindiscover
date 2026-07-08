-- ════════════════════════════════════════════════════════════════
-- BeninDiscover — Schéma PostgreSQL
-- ════════════════════════════════════════════════════════════════

-- Extension pour générer des UUID
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Types énumérés ──────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE etablissement_categorie AS ENUM ('hotel', 'restaurant', 'loisir');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE etablissement_statut AS ENUM ('brouillon', 'en_attente', 'publie', 'suspendu');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE formule_abonnement AS ENUM ('gratuit', 'essentiel', 'professionnel', 'enterprise');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE reservation_statut AS ENUM ('en_attente', 'confirmee', 'annulee', 'terminee');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE methode_paiement AS ENUM ('mtn_momo', 'moov_money', 'Celtis'', carte', 'sur_place');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── Table : users ───────────────────────────────────────────────
-- Couvre à la fois les voyageurs et les gérants d'établissements (rôle)

CREATE TABLE IF NOT EXISTS users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nom_complet     VARCHAR(150) NOT NULL,
  email           VARCHAR(150) UNIQUE NOT NULL,
  mot_de_passe    VARCHAR(255) NOT NULL,
  telephone       VARCHAR(20),
  role            VARCHAR(20) NOT NULL DEFAULT 'visiteur' CHECK (role IN ('visiteur', 'gerant', 'admin')),
  ville           VARCHAR(100),
  avatar_url      TEXT,
  email_verifie   BOOLEAN DEFAULT FALSE,
  cree_le         TIMESTAMPTZ NOT NULL DEFAULT now(),
  modifie_le      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Table : etablissements ──────────────────────────────────────

CREATE TABLE IF NOT EXISTS etablissements (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  proprietaire_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  nom                 VARCHAR(180) NOT NULL,
  categorie           etablissement_categorie NOT NULL,
  sous_categorie      VARCHAR(80),
  description         TEXT,
  ville               VARCHAR(100) NOT NULL,
  quartier            VARCHAR(100),
  adresse             TEXT,
  latitude            DECIMAL(10, 7),
  longitude           DECIMAL(10, 7),
  telephone           VARCHAR(20),
  email_contact       VARCHAR(150),
  site_web            TEXT,
  prix_min            INTEGER,
  prix_max            INTEGER,
  devise              VARCHAR(10) DEFAULT 'XOF',
  horaires            JSONB,
  statut              etablissement_statut NOT NULL DEFAULT 'brouillon',
  formule             formule_abonnement NOT NULL DEFAULT 'gratuit',
  mise_en_avant       BOOLEAN DEFAULT FALSE,
  note_moyenne        DECIMAL(2,1) DEFAULT 0,
  nombre_avis         INTEGER DEFAULT 0,
  nombre_vues         INTEGER DEFAULT 0,
  cree_le             TIMESTAMPTZ NOT NULL DEFAULT now(),
  modifie_le          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_etablissements_categorie ON etablissements(categorie);
CREATE INDEX IF NOT EXISTS idx_etablissements_ville ON etablissements(ville);
CREATE INDEX IF NOT EXISTS idx_etablissements_statut ON etablissements(statut);
CREATE INDEX IF NOT EXISTS idx_etablissements_proprietaire ON etablissements(proprietaire_id);

-- ── Table : etablissement_photos ────────────────────────────────

CREATE TABLE IF NOT EXISTS etablissement_photos (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  etablissement_id  UUID NOT NULL REFERENCES etablissements(id) ON DELETE CASCADE,
  url               TEXT NOT NULL,
  ordre             INTEGER DEFAULT 0,
  cree_le           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_photos_etablissement ON etablissement_photos(etablissement_id);

-- ── Table : reservations ────────────────────────────────────────

CREATE TABLE IF NOT EXISTS reservations (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  utilisateur_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  etablissement_id    UUID NOT NULL REFERENCES etablissements(id) ON DELETE CASCADE,
  date_debut          DATE NOT NULL,
  date_fin            DATE,
  nombre_personnes    INTEGER DEFAULT 1,
  montant_total        INTEGER NOT NULL,
  devise              VARCHAR(10) DEFAULT 'XOF',
  methode_paiement    methode_paiement,
  statut              reservation_statut NOT NULL DEFAULT 'en_attente',
  commission_montant  INTEGER DEFAULT 0,
  notes               TEXT,
  cree_le             TIMESTAMPTZ NOT NULL DEFAULT now(),
  modifie_le          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reservations_utilisateur ON reservations(utilisateur_id);
CREATE INDEX IF NOT EXISTS idx_reservations_etablissement ON reservations(etablissement_id);
CREATE INDEX IF NOT EXISTS idx_reservations_statut ON reservations(statut);

-- ── Table : avis ─────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS avis (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  utilisateur_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  etablissement_id    UUID NOT NULL REFERENCES etablissements(id) ON DELETE CASCADE,
  reservation_id      UUID REFERENCES reservations(id) ON DELETE SET NULL,
  note                INTEGER NOT NULL CHECK (note BETWEEN 1 AND 5),
  commentaire         TEXT,
  reponse_gerant      TEXT,
  verifie             BOOLEAN DEFAULT FALSE,
  cree_le             TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(utilisateur_id, etablissement_id, reservation_id)
);

CREATE INDEX IF NOT EXISTS idx_avis_etablissement ON avis(etablissement_id);

-- ── Table : favoris ──────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS favoris (
  utilisateur_id      UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  etablissement_id    UUID NOT NULL REFERENCES etablissements(id) ON DELETE CASCADE,
  cree_le             TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (utilisateur_id, etablissement_id)
);

-- ── Trigger : mise à jour automatique de modifie_le ─────────────

CREATE OR REPLACE FUNCTION trigger_set_modifie_le()
RETURNS TRIGGER AS $$
BEGIN
  NEW.modifie_le = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_modifie_le_users ON users;
CREATE TRIGGER set_modifie_le_users BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION trigger_set_modifie_le();

DROP TRIGGER IF EXISTS set_modifie_le_etablissements ON etablissements;
CREATE TRIGGER set_modifie_le_etablissements BEFORE UPDATE ON etablissements
  FOR EACH ROW EXECUTE FUNCTION trigger_set_modifie_le();

DROP TRIGGER IF EXISTS set_modifie_le_reservations ON reservations;
CREATE TRIGGER set_modifie_le_reservations BEFORE UPDATE ON reservations
  FOR EACH ROW EXECUTE FUNCTION trigger_set_modifie_le();

-- ── Trigger : recalcul de la note moyenne après un avis ─────────

CREATE OR REPLACE FUNCTION trigger_update_note_moyenne()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE etablissements
  SET note_moyenne = (
        SELECT COALESCE(ROUND(AVG(note)::numeric, 1), 0)
        FROM avis WHERE etablissement_id = COALESCE(NEW.etablissement_id, OLD.etablissement_id)
      ),
      nombre_avis = (
        SELECT COUNT(*) FROM avis WHERE etablissement_id = COALESCE(NEW.etablissement_id, OLD.etablissement_id)
      )
  WHERE id = COALESCE(NEW.etablissement_id, OLD.etablissement_id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_note_apres_avis ON avis;
CREATE TRIGGER update_note_apres_avis
  AFTER INSERT OR UPDATE OR DELETE ON avis
  FOR EACH ROW EXECUTE FUNCTION trigger_update_note_moyenne();
