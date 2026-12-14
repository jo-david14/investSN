-- ============================================================
-- InvestSN — Schéma Supabase
-- ============================================================

-- ============================================================
-- 1. TABLE : regions (métadonnées des 14 régions)
-- ============================================================
CREATE TABLE IF NOT EXISTS regions (
  id          SERIAL PRIMARY KEY,
  code        TEXT UNIQUE NOT NULL,        -- 'DAKAR', 'THIES'...
  nom         TEXT NOT NULL,               -- 'Dakar', 'Thiès'...
  chef_lieu   TEXT,
  emoji       TEXT,                        -- emoji en attendant photo
  presentation TEXT,                       -- petite présentation
  monument    TEXT,                        -- nom du monument
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 2. TABLE : agriculture_regions
--    Rendement/superficie/production par culture et par région
-- ============================================================
CREATE TABLE IF NOT EXISTS agriculture_regions (
  id          SERIAL PRIMARY KEY,
  region      TEXT NOT NULL,               -- 'DAKAR', 'THIES'...
  indicateur  TEXT NOT NULL,               -- 'superficie' | 'production'
  culture     TEXT NOT NULL,               -- 'arachide', 'riz', 'mil'...
  unite       TEXT NOT NULL,               -- 'hectare', 'tonne'
  annee       INT NOT NULL,                -- 2010..2025
  valeur      NUMERIC,                     -- NULL si NA (région ne pratique pas)
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agri_region ON agriculture_regions(region);
CREATE INDEX IF NOT EXISTS idx_agri_culture ON agriculture_regions(culture);
CREATE INDEX IF NOT EXISTS idx_agri_indicateur ON agriculture_regions(indicateur);
CREATE INDEX IF NOT EXISTS idx_agri_annee ON agriculture_regions(annee);

-- ============================================================
-- 3. TABLE : emploi_regions
--    Taux emploi/chômage par région, sexe, âge
-- ============================================================
CREATE TABLE IF NOT EXISTS emploi_regions (
  id          SERIAL PRIMARY KEY,
  region      TEXT NOT NULL,
  indicateur  TEXT NOT NULL,               -- 'emploi' | 'chomage'
  sexe        TEXT NOT NULL,               -- 'Homme' | 'Femme' | 'TOTAL'
  tranche_age TEXT NOT NULL,               -- '15-24 ans', '25-34 ans'...
  unite       TEXT NOT NULL,               -- '%'
  annee       INT NOT NULL,
  valeur      NUMERIC,                     -- NULL si NA
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_emploi_region ON emploi_regions(region);
CREATE INDEX IF NOT EXISTS idx_emploi_indicateur ON emploi_regions(indicateur);
CREATE INDEX IF NOT EXISTS idx_emploi_annee ON emploi_regions(annee);

-- ============================================================
-- 4. TABLE : peche_regions
--    Captures halieutiques par type de pêche et espèces
-- ============================================================
CREATE TABLE IF NOT EXISTS peche_regions (
  id          SERIAL PRIMARY KEY,
  region      TEXT NOT NULL,
  type_peche  TEXT NOT NULL,               -- 'artisanale', 'industrielle', 'continentale', 'aquaculture'
  espece      TEXT NOT NULL,               -- 'POISSONS', 'CRUSTACES', 'MOLLUSQUES'...
  mesure      TEXT NOT NULL,               -- 'Quantite' | 'Valeur commerciale estimée'
  unite       TEXT NOT NULL,               -- 'tonne', 'FCFA'
  annee       INT NOT NULL,
  valeur      NUMERIC,                     -- NULL si NA
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_peche_region ON peche_regions(region);
CREATE INDEX IF NOT EXISTS idx_peche_type ON peche_regions(type_peche);
CREATE INDEX IF NOT EXISTS idx_peche_annee ON peche_regions(annee);

-- ============================================================
-- 5. ROW LEVEL SECURITY (lecture publique)
-- ============================================================
ALTER TABLE regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE agriculture_regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE emploi_regions ENABLE ROW LEVEL SECURITY;
ALTER TABLE peche_regions ENABLE ROW LEVEL SECURITY;

-- Politiques : lecture publique (anon), pas d'écriture depuis le client
CREATE POLICY "Lecture publique regions" ON regions
  FOR SELECT TO anon USING (true);

CREATE POLICY "Lecture publique agriculture" ON agriculture_regions
  FOR SELECT TO anon USING (true);

CREATE POLICY "Lecture publique emploi" ON emploi_regions
  FOR SELECT TO anon USING (true);

CREATE POLICY "Lecture publique peche" ON peche_regions
  FOR SELECT TO anon USING (true);
