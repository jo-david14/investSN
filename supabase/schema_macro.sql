-- ============================================================
-- InvestSN — Schéma Supabase : Macroéconomie (PIB + Commerce)
-- ============================================================

-- ============================================================
-- 1. TABLE : pib (PIB, VA, branches, impôts, subventions)
-- ============================================================
CREATE TABLE IF NOT EXISTS pib (
  id           SERIAL PRIMARY KEY,
  base         TEXT NOT NULL,              -- 'Base 2014'
  prix         TEXT NOT NULL,              -- 'Prix constant (référence de 2014)'
  composante   TEXT NOT NULL,              -- 'PIB', 'VALEUR AJOUTEE TOTALE', 'A00 Agriculture...', etc.
  code_branche TEXT,                       -- 'A00', 'B00'... (NULL si agrégat)
  unite        TEXT NOT NULL,              -- 'En millions de francs CFA'
  annee        INT NOT NULL,               -- 2014..2024
  valeur       NUMERIC,                    -- NULL si NA
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pib_composante ON pib(composante);
CREATE INDEX IF NOT EXISTS idx_pib_annee ON pib(annee);
CREATE INDEX IF NOT EXISTS idx_pib_base ON pib(base);

-- ============================================================
-- 2. TABLE : commerce_pays (Import/Export par pays)
-- ============================================================
CREATE TABLE IF NOT EXISTS commerce_pays (
  id           SERIAL PRIMARY KEY,
  flux         TEXT NOT NULL,              -- 'Importations' | 'Exportations'
  pays         TEXT NOT NULL,              -- 'France', 'Mali', 'China'...
  annee        INT NOT NULL,               -- 2015..2025 (agrégation annuelle)
  valeur       NUMERIC NOT NULL,           -- millions FCFA
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_commerce_pays_flux ON commerce_pays(flux);
CREATE INDEX IF NOT EXISTS idx_commerce_pays_annee ON commerce_pays(annee);
CREATE INDEX IF NOT EXISTS idx_commerce_pays_pays ON commerce_pays(pays);

-- ============================================================
-- 3. TABLE : commerce_produit (Import/Export par produit)
-- ============================================================
CREATE TABLE IF NOT EXISTS commerce_produit (
  id           SERIAL PRIMARY KEY,
  flux         TEXT NOT NULL,              -- 'Importations' | 'Exportations'
  produit      TEXT NOT NULL,              -- 'OR BRUT', 'HYDROCARBURES'...
  annee        INT NOT NULL,               -- 2015..2025
  valeur       NUMERIC NOT NULL,           -- tonnes (volume)
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_commerce_prod_flux ON commerce_produit(flux);
CREATE INDEX IF NOT EXISTS idx_commerce_prod_annee ON commerce_produit(annee);
CREATE INDEX IF NOT EXISTS idx_commerce_prod_produit ON commerce_produit(produit);

-- ============================================================
-- 4. ROW LEVEL SECURITY (lecture publique)
-- ============================================================
ALTER TABLE pib ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce_pays ENABLE ROW LEVEL SECURITY;
ALTER TABLE commerce_produit ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lecture publique pib" ON pib
  FOR SELECT TO anon USING (true);
CREATE POLICY "Lecture publique commerce_pays" ON commerce_pays
  FOR SELECT TO anon USING (true);
CREATE POLICY "Lecture publique commerce_produit" ON commerce_produit
  FOR SELECT TO anon USING (true);

-- ============================================================
-- 5. Politiques INSERT temporaires (pour l'import)
-- ============================================================
CREATE POLICY "Import temporaire pib" ON pib FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Import temporaire commerce_pays" ON commerce_pays FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Import temporaire commerce_produit" ON commerce_produit FOR INSERT TO anon WITH CHECK (true);
