"""
============================================================
InvestSN — Import Agriculture & Métaux (données nationales)
------------------------------------------------------------
Alimente les tables du schéma supabase/schema_agri.sql :
  • agriculture_nationale (campagnes horticoles, tonnes)
  • elevage (effectifs / viande / lait / œufs par espèce)
  • peche_nationale (captures par type et espèce)
  • mines (production/exportation par matière, volume+valeur)
  • gaz_naturel (relevés mensuels)

Source : fichiers .xlsx ANSD dans ../../donnees_selectionnees,
lus sans pandas (xlsx = zip XML : sharedStrings + sheetData).
Vides / "NA" → None (NULL en base).

Pré-requis : exécuter schema_agri.sql dans l'éditeur SQL
Supabase avant de lancer ce script.
============================================================
"""

import zipfile
import xml.etree.ElementTree as ET
import os
from supabase import create_client

SUPABASE_URL = "https://cqzsjbytgduylehwjohn.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNxenNqYnl0Z2R1eWxlaHdqb2huIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYzNTM4NzUsImV4cCI6MjEwMTkyOTg3NX0.BQxzWggAfycxwB24YmdU5ecpvTadnB2Yydia_urr5Zk"
DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "donnees_selectionnees")

ns = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


# ============================================================
# LECTURE XLSX SANS PANDAS
# Un .xlsx est une archive ZIP : sharedStrings.xml (chaînes
# partagées) + xl/worksheets/sheet*.xml (cellules). Les
# helpers ci-dessous les parsent avec ElementTree.
# ============================================================

# Charge la table des chaînes partagées (cellules de type texte)
def get_ss(zf):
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


# Parse une feuille en liste de lignes (tableau 2D)
def parse_sheet(zf, sheet_file, shared_strings):
    rows = []
    with zf.open(sheet_file) as f:
        for row_elem in ET.parse(f).getroot().findall(".//s:sheetData/s:row", ns):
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


# Point d'entrée : lit la 1re feuille du classeur
def read_xlsx(fname):
    with zipfile.ZipFile(fname) as zf:
        ss = get_ss(zf)
        sheet_files = sorted(
            [n for n in zf.namelist() if "sheet" in n.lower() and n.endswith(".xml") and "worksheets" in n]
        )
        if not sheet_files:
            return []
        return parse_sheet(zf, sheet_files[0], ss)


# Coerce en float ; vides/"NA" → None (NULL SQL)
def to_num(val):
    if val is None or val == "" or val == "NA" or val == "None":
        return None
    try:
        return float(str(val).replace(",", "."))
    except (ValueError, TypeError):
        return None


# ============================================================
# 1. AGRICULTURE NATIONALE (campagnes horticoles)
# ============================================================
def import_agriculture(sb):
    print("\n🌾 Import agriculture nationale...")
    fname = os.path.join(DATA_DIR, "18_Agriculture_elevage/Resultats_campagnes_agricoles.xlsx")
    rows = read_xlsx(fname)
    if not rows:
        return

    header = rows[0]
    years = [h for h in header[3:] if h]
    all_rows = []

    for row in rows[1:]:
        if len(row) < 4:
            continue
        culture = row[1].strip() if row[1] else ""
        unite = row[2].strip() if row[2] else "PRODUCTION"
        if not culture:
            continue

        for i, year_str in enumerate(years):
            col_idx = 3 + i
            if col_idx >= len(row):
                continue
            try:
                annee = int(year_str)
            except (ValueError, TypeError):
                continue
            valeur = to_num(row[col_idx])
            all_rows.append({
                "culture": culture,
                "unite": unite,
                "annee": annee,
                "valeur": valeur,
            })

    BATCH = 500
    total = 0
    for i in range(0, len(all_rows), BATCH):
        sb.table("agriculture_nationale").insert(all_rows[i:i + BATCH]).execute()
        total += len(all_rows[i:i + BATCH])
    print(f"   ✅ {total} lignes agriculture importées")


# ============================================================
# 2. ÉLEVAGE
# ============================================================
def import_elevage(sb):
    print("\n🐄 Import élevage...")
    fname = os.path.join(DATA_DIR, "18_Agriculture_elevage/Effectifs_elevage_cheptel.xlsx")
    rows = read_xlsx(fname)
    if not rows:
        return

    header = rows[0]
    years = [h for h in header[3:] if h]
    all_rows = []

    # Mapping des indicateurs (nettoyer les noms)
    for row in rows[1:]:
        if len(row) < 4:
            continue
        indicateur_brut = row[0].strip() if row[0] else ""
        espece = row[1].strip() if row[1] else ""
        unite = row[2].strip() if row[2] else ""

        # Nettoyer l'indicateur
        if "Effectifs" in indicateur_brut:
            indicateur = "Effectifs"
        elif "viande" in indicateur_brut.lower():
            indicateur = "Viande"
        elif "lait" in indicateur_brut.lower():
            indicateur = "Lait"
        elif "œuf" in indicateur_brut.lower() or "oeuf" in indicateur_brut.lower():
            indicateur = "Œufs"
        else:
            indicateur = indicateur_brut

        for i, year_str in enumerate(years):
            col_idx = 3 + i
            if col_idx >= len(row):
                continue
            try:
                annee = int(year_str)
            except (ValueError, TypeError):
                continue
            valeur = to_num(row[col_idx])
            all_rows.append({
                "indicateur": indicateur,
                "espece": espece,
                "unite": unite,
                "annee": annee,
                "valeur": valeur,
            })

    BATCH = 500
    total = 0
    for i in range(0, len(all_rows), BATCH):
        sb.table("elevage").insert(all_rows[i:i + BATCH]).execute()
        total += len(all_rows[i:i + BATCH])
    print(f"   ✅ {total} lignes élevage importées")


# ============================================================
# 3. PÊCHE NATIONALE
# ============================================================
def import_peche(sb):
    print("\n🐟 Import pêche nationale...")
    fname = os.path.join(DATA_DIR, "19_Peches_mines_eau/Captures_halieutiques_peche.xlsx")
    rows = read_xlsx(fname)
    if not rows:
        return

    header = rows[0]
    years = [h for h in header[5:] if h]
    all_rows = []

    for row in rows[1:]:
        if len(row) < 5:
            continue
        type_peche = row[0].strip() if row[0] else ""
        espece = row[1].strip() if row[1] else ""
        mesure = row[2].strip() if row[2] else ""
        region = row[3].strip() if row[3] else ""
        unite = row[4].strip() if row[4] else ""

        # Garder uniquement SENEGAL
        if region != "SENEGAL":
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
        sb.table("peche_nationale").insert(all_rows[i:i + BATCH]).execute()
        total += len(all_rows[i:i + BATCH])
    print(f"   ✅ {total} lignes pêche importées")


# ============================================================
# 4. MINES
# ============================================================
def import_mines(sb):
    print("\n⛏️ Import mines...")
    fname = os.path.join(DATA_DIR, "19_Peches_mines_eau/Production_miniere.xlsx")
    rows = read_xlsx(fname)
    if not rows:
        return

    header = rows[0]
    years = [h for h in header[4:] if h]
    all_rows = []

    for row in rows[1:]:
        if len(row) < 5:
            continue
        indicateur = row[0].strip() if row[0] else ""  # Production / Exportation
        matiere = row[1].strip() if row[1] else ""
        mesure = row[2].strip() if row[2] else ""  # Volume / Valeur
        unite = row[3].strip() if row[3] else ""

        if not matiere:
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
                "indicateur": indicateur,
                "matiere": matiere,
                "mesure": mesure,
                "unite": unite,
                "annee": annee,
                "valeur": valeur,
            })

    BATCH = 500
    total = 0
    for i in range(0, len(all_rows), BATCH):
        sb.table("mines").insert(all_rows[i:i + BATCH]).execute()
        total += len(all_rows[i:i + BATCH])
    print(f"   ✅ {total} lignes mines importées")


# ============================================================
# 5. GAZ NATUREL
# ============================================================
def import_gaz(sb):
    print("\n🔥 Import gaz naturel...")
    fname = os.path.join(DATA_DIR, "19_Peches_mines_eau/Production_gaz_naturel.xlsx")
    rows = read_xlsx(fname)
    if not rows:
        return

    header = rows[0]
    all_rows = []

    for row in rows[1:]:
        if len(row) < 2:
            continue
        date = row[0].strip() if row[0] else ""
        valeur = to_num(row[1])
        if not date:
            continue
        all_rows.append({"date": date, "valeur": valeur})

    BATCH = 500
    total = 0
    for i in range(0, len(all_rows), BATCH):
        sb.table("gaz_naturel").insert(all_rows[i:i + BATCH]).execute()
        total += len(all_rows[i:i + BATCH])
    print(f"   ✅ {total} lignes gaz importées")


# ============================================================
# MAIN
# ============================================================
if __name__ == "__main__":
    print("🚀 Import Agriculture & Métaux")
    sb = create_client(SUPABASE_URL, SUPABASE_KEY)

    import_agriculture(sb)
    import_elevage(sb)
    import_peche(sb)
    import_mines(sb)
    import_gaz(sb)

    print("\n✨ Import terminé !")
