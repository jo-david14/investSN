-- ============================================================
-- InvestSN — Schéma : Agriculture & Métaux (national)
-- ============================================================

-- 1. Production agricole nationale (campagnes horticoles)
CREATE TABLE IF NOT EXISTS agriculture_nationale (
  id          SERIAL PRIMARY KEY,
  culture     TEXT NOT NULL,           -- 'Oignon', 'Mangue', 'Riz', 'TOTAL LÉGUMES'...
  unite       TEXT NOT NULL,           -- 'PRODUCTION' (tonnes)
  annee       INT NOT NULL,            -- 2005..2024
  valeur      NUMERIC,                 -- NULL si manquant
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_agri_nat_culture ON agriculture_nationale(culture);
CREATE INDEX IF NOT EXISTS idx_agri_nat_annee ON agriculture_nationale(annee);

-- 2. Élevage (effectifs + productions animales)
CREATE TABLE IF NOT EXISTS elevage (
  id          SERIAL PRIMARY KEY,
  indicateur  TEXT NOT NULL,           -- 'Effectifs', 'Viande', 'Lait', 'Œufs'
  espece      TEXT NOT NULL,           -- 'Bovins', 'Ovins', 'Total'...
  unite       TEXT NOT NULL,           -- 'Nombre', 'tonne', 'en millions FCFA', 'En millions (U)'
  annee       INT NOT NULL,
  valeur      NUMERIC,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_elevage_indicateur ON elevage(indicateur);
CREATE INDEX IF NOT EXISTS idx_elevage_espece ON elevage(espece);
CREATE INDEX IF NOT EXISTS idx_elevage_annee ON elevage(annee);

-- 3. Pêche nationale (captures par type × espèce × mesure)
CREATE TABLE IF NOT EXISTS peche_nationale (
  id          SERIAL PRIMARY KEY,
  type_peche  TEXT NOT NULL,           -- 'Pêche artisanale', 'Pêche industrielle', etc.
  espece      TEXT NOT NULL,           -- 'POISSONS', 'CRUSTACES', 'TOTAL'...
  mesure      TEXT NOT NULL,           -- 'Quantité', 'Valeur commerciale estimée'
  unite       TEXT NOT NULL,           -- 'tonne', 'B_CFA'
  annee       INT NOT NULL,
  valeur      NUMERIC,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_peche_nat_type ON peche_nationale(type_peche);
CREATE INDEX IF NOT EXISTS idx_peche_nat_espece ON peche_nationale(espece);
CREATE INDEX IF NOT EXISTS idx_peche_nat_annee ON peche_nationale(annee);

-- 4. Mines (production + exportation)
CREATE TABLE IF NOT EXISTS mines (
  id          SERIAL PRIMARY KEY,
  indicateur  TEXT NOT NULL,           -- 'Production', 'Exportation'
  matiere     TEXT NOT NULL,           -- 'OR', 'ACIDE PHOSPHORIQUE', 'Ciment'...
  mesure      TEXT NOT NULL,           -- 'Volume', 'Valeur'
  unite       TEXT NOT NULL,           -- 'tonne', 'once', 'En millions de francs CFA'
  annee       INT NOT NULL,
  valeur      NUMERIC,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_mines_matiere ON mines(matiere);
CREATE INDEX IF NOT EXISTS idx_mines_indicateur ON mines(indicateur);
CREATE INDEX IF NOT EXISTS idx_mines_annee ON mines(annee);

-- 5. Gaz naturel
CREATE TABLE IF NOT EXISTS gaz_naturel (
  id          SERIAL PRIMARY KEY,
  date        TEXT NOT NULL,           -- '2015-01', '2015-02'...
  valeur      NUMERIC,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_gaz_date ON gaz_naturel(date);

-- ============================================================
-- RLS + Politiques
-- ============================================================
ALTER TABLE agriculture_nationale ENABLE ROW LEVEL SECURITY;
ALTER TABLE elevage ENABLE ROW LEVEL SECURITY;
ALTER TABLE peche_nationale ENABLE ROW LEVEL SECURITY;
ALTER TABLE mines ENABLE ROW LEVEL SECURITY;
ALTER TABLE gaz_naturel ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lecture publique agri_nat" ON agriculture_nationale FOR SELECT TO anon USING (true);
CREATE POLICY "Lecture publique elevage" ON elevage FOR SELECT TO anon USING (true);
CREATE POLICY "Lecture publique peche_nat" ON peche_nationale FOR SELECT TO anon USING (true);
CREATE POLICY "Lecture publique mines" ON mines FOR SELECT TO anon USING (true);
CREATE POLICY "Lecture publique gaz" ON gaz_naturel FOR SELECT TO anon USING (true);

-- INSERT temporaires pour l'import
CREATE POLICY "Import temp agri_nat" ON agriculture_nationale FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Import temp elevage" ON elevage FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Import temp peche_nat" ON peche_nationale FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Import temp mines" ON mines FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Import temp gaz" ON gaz_naturel FOR INSERT TO anon WITH CHECK (true);
