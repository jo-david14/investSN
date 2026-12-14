-- ============================================================
-- InvestSN — Schéma Supabase : Climat des affaires
-- (IHPC inflation, IPPI prix industriels, eau SENEAU)
-- ============================================================

-- 1. IHPC — Indice Harmonisé des Prix à la Consommation (mensuel)
CREATE TABLE IF NOT EXISTS inflation_ihpc (
  id        SERIAL PRIMARY KEY,
  produit   TEXT NOT NULL,        -- 'INDICE GLOBAL' ou poste COICOP
  zone      TEXT NOT NULL,        -- 'Sénégal', 'Dakar', 'Diourbel'...
  mois      TEXT NOT NULL,        -- '2017-09' (clé de tri chronologique)
  indice    NUMERIC,              -- indice base 100 (NULL si NA)
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ihpc_produit ON inflation_ihpc(produit);
CREATE INDEX IF NOT EXISTS idx_ihpc_zone ON inflation_ihpc(zone);
CREATE INDEX IF NOT EXISTS idx_ihpc_mois ON inflation_ihpc(mois);

-- 2. IPPI — Indice Prix Production Industrielle (mensuel, national)
CREATE TABLE IF NOT EXISTS ppi_industriel (
  id        SERIAL PRIMARY KEY,
  secteur   TEXT NOT NULL,        -- 'ENSEMBLE HORS EGRENAGE DE COTON', 'Hydrocarbures'...
  mois      TEXT NOT NULL,        -- '2015-01'
  indice    NUMERIC,              -- indice base 100 (NULL si NA)
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ppi_secteur ON ppi_industriel(secteur);
CREATE INDEX IF NOT EXISTS idx_ppi_mois ON ppi_industriel(mois);

-- 3. Eau — Production & ventes SENEAU (annuel, par région × catégorie)
CREATE TABLE IF NOT EXISTS eau_seneau (
  id          SERIAL PRIMARY KEY,
  indicateur  TEXT NOT NULL,      -- 'Production d'eau' | 'Ventes d'eau'
  zone        TEXT NOT NULL,      -- 'Sénégal', 'Dakar', 'Thies'...
  categorie   TEXT NOT NULL,      -- 'TOTAL' | 'Menages' | 'Grands consommateurs' | 'Administration publique'
  annee       INT NOT NULL,       -- 2015..2025
  valeur      NUMERIC,            -- m3 (NULL si NA)
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_eau_indicateur ON eau_seneau(indicateur);
CREATE INDEX IF NOT EXISTS idx_eau_zone ON eau_seneau(zone);
CREATE INDEX IF NOT EXISTS idx_eau_categorie ON eau_seneau(categorie);
CREATE INDEX IF NOT EXISTS idx_eau_annee ON eau_seneau(annee);

-- ============================================================
-- RLS : lecture publique (anon), insert temporaire pour l'import
-- ============================================================
ALTER TABLE inflation_ihpc ENABLE ROW LEVEL SECURITY;
ALTER TABLE ppi_industriel ENABLE ROW LEVEL SECURITY;
ALTER TABLE eau_seneau ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lecture publique ihpc" ON inflation_ihpc FOR SELECT TO anon USING (true);
CREATE POLICY "Lecture publique ppi" ON ppi_industriel FOR SELECT TO anon USING (true);
CREATE POLICY "Lecture publique eau" ON eau_seneau FOR SELECT TO anon USING (true);

CREATE POLICY "Import temp ihpc" ON inflation_ihpc FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Import temp ppi" ON ppi_industriel FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Import temp eau" ON eau_seneau FOR INSERT TO anon WITH CHECK (true);
