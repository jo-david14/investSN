"""
============================================================
InvestSN — Import initial : régions + données régionales ANSD
------------------------------------------------------------
Script fondateur du pipeline. Transforme les fichiers .xlsx
bruts en données propres et les insère dans Supabase
(schéma supabase/schema.sql) :
  • regions            (métadonnées des 14 régions)
  • emploi_regions     (taux d'emploi/chômage, sexe × âge)
  • agriculture_regions (production/superficie par culture)
  • peche_regions      (captures par type × espèce)

Lecture des xlsx sans pandas (zip + ElementTree), gestion des
NAs : les valeurs vides → None (NULL en SQL).
============================================================
"""

import zipfile
import xml.etree.ElementTree as ET
import os
import glob
from supabase import create_client

# ============================================================
# CONFIG
# ============================================================
SUPABASE_URL = "https://cqzsjbytgduylehwjohn.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNxenNqYnl0Z2R1eWxlaHdqb2huIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYzNTM4NzUsImV4cCI6MjEwMTkyOTg3NX0.BQxzWggAfycxwB24YmdU5ecpvTadnB2Yydia_urr5Zk"
DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "donnees_selectionnees")

ns = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


# ============================================================
# PARSER XLSX (via zip + XML, gère les fichiers corrompus)
# ============================================================
def get_shared_strings(zf):
    ss = []
    for path in ["xl/sharedStrings.xml", "xl/SharedStrings.xml"]:
        try:
            with zf.open(path) as f:
                for si in ET.parse(f).getroot().findall(".//s:si", ns):
                    t = si.find("s:t", ns)
                    if t is not None and t.text:
                        ss.append(t.text)
                    else:
                        parts = [r.text for r in si.findall(".//s:r/s:t", ns) if r.text]
                        ss.append("".join(parts))
        except Exception:
            pass
    return ss


def parse_sheet(zf, sheet_file, shared_strings):
    rows = []
    with zf.open(sheet_file) as f:
        tree = ET.parse(f)
        for row_elem in tree.getroot().findall(".//s:sheetData/s:row", ns):
            row = []
            for cell in row_elem.findall("s:c", ns):
                t_attr = cell.get("t", "")
                v = cell.find("s:v", ns)
                if v is not None and v.text is not None:
                    if t_attr == "s":
                        row.append(shared_strings[int(v.text)])
                    else:
                        row.append(v.text)
                else:
                    row.append("")
            if row:
                rows.append(row)
    return rows


def read_xlsx(fname):
    """Retourne toutes les lignes du premier sheet d'un xlsx"""
    with zipfile.ZipFile(fname) as zf:
        ss = get_shared_strings(zf)
        sheet_files = sorted(
            [n for n in zf.namelist() if "sheet" in n.lower() and n.endswith(".xml") and "worksheets" in n]
        )
        if not sheet_files:
            return []
        return parse_sheet(zf, sheet_files[0], ss)


def to_num(val):
    """Convertit en float ou None (NA)"""
    if val is None or val == "" or val == "NA":
        return None
    try:
        return float(str(val).replace(",", "."))
    except (ValueError, TypeError):
        return None


# ============================================================
# 1. RÉGIONS
# ============================================================
REGIONS_INFO = [
    {"code": "DAKAR", "nom": "Dakar", "chef_lieu": "Dakar", "emoji": "🏙️",
     "monument": "Monument de la Renaissance",
     "presentation": "Capitale économique et politique du Sénégal. Centre des affaires, port et administrations."},
    {"code": "DIOURBEL", "nom": "Diourbel", "chef_lieu": "Diourbel", "emoji": "🥜",
     "monument": "Grande Mosquée de Touba",
     "presentation": "Cœur du Bassin arachidier. Ville sainte de Touba et centre de la culture mouride."},
    {"code": "FATICK", "nom": "Fatick", "chef_lieu": "Fatick", "emoji": "🧂",
     "monument": "Réserves naturelles du Sine",
     "presentation": "Région du Sine, connue pour l'agriculture et l'élevage. Berceau historique du Sérère."},
    {"code": "KAFFRINE", "nom": "Kaffrine", "chef_lieu": "Kaffrine", "emoji": "🌾",
     "monument": "Bassin agricole",
     "presentation": "Région agricole du centre, spécialisée dans l'arachide et le mil."},
    {"code": "KAOLACK", "nom": "Kaolack", "chef_lieu": "Kaolack", "emoji": "🧂",
     "monument": "Marbre de Kaolack",
     "presentation": "Grand centre de production de sel et carrefour commercial du centre."},
    {"code": "KEDOUGOU", "nom": "Kédougou", "chef_lieu": "Kédougou", "emoji": "⛰️",
     "monument": "Parc national du Niokolo-Koba",
     "presentation": "Région des reliefs et de l'orpaillage. Parc du Niokolo-Koba classé UNESCO."},
    {"code": "KOLDA", "nom": "Kolda", "chef_lieu": "Kolda", "emoji": "🐄",
     "monument": "Vallées de Casamance",
     "presentation": "Région d'élevage et d'agriculture en Haute-Casamance."},
    {"code": "LOUGA", "nom": "Louga", "chef_lieu": "Louga", "emoji": "🐪",
     "monument": "Lac de Guiers",
     "presentation": "Région du nord, entre pastoralisme et agriculture irriguée autour du Lac de Guiers."},
    {"code": "MATAM", "nom": "Matam", "chef_lieu": "Matam", "emoji": "🌊",
     "monument": "Vallée du Fleuve Sénégal",
     "presentation": "Région de la vallée du Fleuve Sénégal, agriculture irriguée et élevage."},
    {"code": "SAINT-LOUIS", "nom": "Saint-Louis", "chef_lieu": "Saint-Louis", "emoji": "🌉",
     "monument": "Pont Faidherbe",
     "presentation": "Ancienne capitale de l'Afrique Occidentale Française. Île classée UNESCO."},
    {"code": "SEDHIOU", "nom": "Sédhiou", "chef_lieu": "Sédhiou", "emoji": "🌴",
     "monument": "Forêts de Casamance",
     "presentation": "Région de Moyenne-Casamance, riche en forêts et agriculture."},
    {"code": "TAMBACOUNDA", "nom": "Tambacounda", "chef_lieu": "Tambacounda", "emoji": "🦒",
     "monument": "Parc national du Niokolo-Koba",
     "presentation": "Plus grande région du Sénégal. Élevage, agriculture et tourisme safari."},
    {"code": "THIES", "nom": "Thiès", "chef_lieu": "Thiès", "emoji": "🚂",
     "monument": "Lac Rose",
     "presentation": "Deuxième pôle industriel du pays. Lac Rose et exploitation minière."},
    {"code": "ZIGUINCHOR", "nom": "Ziguinchor", "chef_lieu": "Ziguinchor", "emoji": "🏝️",
     "monument": "Case à impluvium",
     "presentation": "Capitale de la Basse-Casamance. Riche agriculture et tourisme balnéaire."},
]


def import_regions(sb):
    print("\n📋 Import des régions...")
    res = sb.table("regions").upsert(REGIONS_INFO, on_conflict="code").execute()
    print(f"   ✅ {len(res.data)} régions importées")


# ============================================================
# 2. AGRICULTURE
# ============================================================
def import_agriculture(sb):
    print("\n🌾 Import agriculture...")

    # Mapping des fichiers
    files = {
        "superficie": "18_Agriculture_elevage/Production_agricole_par_region.xlsx",
        "production": "18_Agriculture_elevage/Production_agricole_par_region_v2.xlsx",
    }

    # Les 14 régions (on exclut SÉNÉGAL, départements)
    REGIONS = [
        "DAKAR", "DIOURBEL", "FATICK", "KAFFRINE", "KAOLACK", "KEDOUGOU",
        "KOLDA", "LOUGA", "MATAM", "SAINT-LOUIS", "SEDHIOU", "TAMBACOUNDA",
        "THIES", "ZIGUINCHOR",
    ]

    all_rows = []
    for indicateur, rel_path in files.items():
        fname = os.path.join(DATA_DIR, rel_path)
        if not os.path.exists(fname):
            print(f"   ⚠️  Fichier manquant: {rel_path}")
            continue

        rows = read_xlsx(fname)
        if not rows:
            continue

        header = rows[0]
        years = [h for h in header[4:] if h]

        for row in rows[1:]:
            if len(row) < 4:
                continue
            ind = row[0]
            region = row[1].strip().upper() if row[1] else ""
            culture = row[2].strip() if row[2] else ""
            unite = row[3].strip() if row[3] else ""

            # Garder uniquement les 14 régions (pas SÉNÉGAL, pas départements)
            if region not in REGIONS:
                continue
            # Garder uniquement "par région" (pas "par département")
            if "département" in ind.lower():
                continue

            for i, year_str in enumerate(years):
                col_idx = 4 + i
                if col_idx >= len(row):
                    continue
                try:
                    annee = int(year_str)
                except (ValueError, TypeError):
                    continue
                valeur = to_num(row[col_idx])
                all_rows.append({
                    "region": region,
                    "indicateur": indicateur,
                    "culture": culture.lower(),
                    "unite": unite,
                    "annee": annee,
                    "valeur": valeur,
                })

    # Importer par batch (Supabase limite à ~1000-5000 rows/batch)
    BATCH = 500
    total = 0
    for i in range(0, len(all_rows), BATCH):
        batch = all_rows[i:i + BATCH]
        sb.table("agriculture_regions").insert(batch).execute()
        total += len(batch)
        print(f"   📦 Batch {i // BATCH + 1}: {len(batch)} lignes ({total}/{len(all_rows)})")

    print(f"   ✅ {total} lignes agriculture importées")


# ============================================================
# 3. EMPLOI
# ============================================================
def import_emploi(sb):
    print("\n💼 Import emploi/chômage...")

    files = {
        "emploi": "12_Emploi_chomage/Taux_emploi.xlsx",
        "chomage": "12_Emploi_chomage/Taux_chomage.xlsx",
    }

    all_rows = []
    for indicateur, rel_path in files.items():
        fname = os.path.join(DATA_DIR, rel_path)
        if not os.path.exists(fname):
            print(f"   ⚠️  Fichier manquant: {rel_path}")
            continue

        rows = read_xlsx(fname)
        if not rows:
            continue

        header = rows[0]
        years = [h for h in header[4:] if h]

        for row in rows[1:]:
            if len(row) < 4:
                continue
            region = row[0].strip().upper() if row[0] else ""
            # Colonne ordre varie entre fichiers
            if indicateur == "emploi":
                age = row[1].strip() if row[1] else ""
                sexe = row[2].strip() if row[2] else ""
            else:
                sexe = row[1].strip() if row[1] else ""
                age = row[2].strip() if row[2] else ""
            unite = row[3].strip() if row[3] else "%"

            for i, year_str in enumerate(years):
                col_idx = 4 + i
                if col_idx >= len(row):
                    continue
                try:
                    annee = int(year_str)
                except (ValueError, TypeError):
                    continue
                valeur = to_num(row[col_idx])
                all_rows.append({
                    "region": region,
                    "indicateur": indicateur,
                    "sexe": sexe,
                    "tranche_age": age,
                    "unite": unite,
                    "annee": annee,
                    "valeur": valeur,
                })

    BATCH = 500
    total = 0
    for i in range(0, len(all_rows), BATCH):
        batch = all_rows[i:i + BATCH]
        sb.table("emploi_regions").insert(batch).execute()
        total += len(batch)
    print(f"   ✅ {total} lignes emploi importées")


# ============================================================
# 4. PÊCHE
# ============================================================
def import_peche(sb):
    print("\n🐟 Import pêche...")

    fname = os.path.join(DATA_DIR, "19_Peches_mines_eau/Captures_halieutiques_peche.xlsx")
    if not os.path.exists(fname):
        print("   ⚠️  Fichier manquant")
        return

    rows = read_xlsx(fname)
    if not rows:
        return

    # Header: Type de pêche | Groupes d'espèces | MESURE | Régions | Units | 2001...
    header = rows[0]
    years = [h for h in header[5:] if h]

    all_rows = []
    for row in rows[1:]:
        if len(row) < 5:
            continue
        type_peche = row[0].strip().lower() if row[0] else ""
        espece = row[1].strip() if row[1] else ""
        mesure = row[2].strip() if row[2] else ""
        region = row[3].strip().upper() if row[3] else ""
        unite = row[4].strip() if row[4] else ""

        # Garder seulement les régions (pas SÉNÉGAL)
        REGIONS = [
            "DAKAR", "FATICK", "KAFFRINE", "KAOLACK", "KEDOUGOU", "KOLDA",
            "LOUGA", "MATAM", "SAINT-LOUIS", "SEDHIOU", "TAMBACOUNDA",
            "THIES", "ZIGUINCHOR",
        ]
        if region not in REGIONS:
            continue

        for i, year_str in enumerate(years):
            col_idx = 5 + i
            if col_idx >= len(row):
                continue
            try:
                annee = int(year_str)
            except (ValueError, TypeError):
                continue
            valeur = to_num(row[col_idx])
            all_rows.append({
                "region": region,
                "type_peche": type_peche,
                "espece": espece,
                "mesure": mesure,
                "unite": unite,
                "annee": annee,
                "valeur": valeur,
            })

    BATCH = 500
    total = 0
    for i in range(0, len(all_rows), BATCH):
        batch = all_rows[i:i + BATCH]
        sb.table("peche_regions").insert(batch).execute()
        total += len(batch)
    print(f"   ✅ {total} lignes pêche importées")


# ============================================================
# MAIN
# ============================================================
if __name__ == "__main__":
    print("🚀 Import des données InvestSN vers Supabase")
    print(f"   URL: {SUPABASE_URL}")

    sb = create_client(SUPABASE_URL, SUPABASE_KEY)

    import_regions(sb)
    import_agriculture(sb)
    import_emploi(sb)
    import_peche(sb)

    print("\n✨ Import terminé !")
