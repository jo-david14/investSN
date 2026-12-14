"""
============================================================
InvestSN — Import Macroéconomie (PIB + Commerce extérieur)
------------------------------------------------------------
Alimente les tables du schéma supabase/schema_macro.sql :
  • pib               (PIB, VA totale, 27 branches, impôts,
                       subventions — Base 2014, prix constants)
  • commerce_pays     (exports/imports par pays, mensuel agrégé
                       en annuel)
  • commerce_produit  (flux par produit, en tonnes)

Lecture des xlsx ANSD sans pandas ; les valeurs vides → None.
Pré-requis : exécuter schema_macro.sql dans l'éditeur SQL
Supabase avant de lancer ce script.
============================================================
"""

import zipfile
import xml.etree.ElementTree as ET
import os
import re
from supabase import create_client

SUPABASE_URL = "https://cqzsjbytgduylehwjohn.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNxenNqYnl0Z2R1eWxlaHdqb2huIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYzNTM4NzUsImV4cCI6MjEwMTkyOTg3NX0.BQxzWggAfycxwB24YmdU5ecpvTadnB2Yydia_urr5Zk"
DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "donnees_selectionnees")

ns = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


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
    with zipfile.ZipFile(fname) as zf:
        ss = get_shared_strings(zf)
        sheet_files = sorted(
            [n for n in zf.namelist() if "sheet" in n.lower() and n.endswith(".xml") and "worksheets" in n]
        )
        if not sheet_files:
            return []
        return parse_sheet(zf, sheet_files[0], ss)


def to_num(val):
    if val is None or val == "" or val == "NA":
        return None
    try:
        return float(str(val).replace(",", "."))
    except (ValueError, TypeError):
        return None


# ============================================================
# 1. PIB
# ============================================================
def import_pib(sb):
    print("\n📊 Import PIB...")

    files = {
        "production": "11_PIB_comptes_nationaux/PIB_approche_production.xlsx",
        "depenses": "11_PIB_comptes_nationaux/PIB_approche_depenses.xlsx",
        "revenu": "11_PIB_comptes_nationaux/PIB_approche_revenu.xlsx",
    }

    all_rows = []
    for approche, rel_path in files.items():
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
            if len(row) < 5:
                continue
            base = row[0].strip() if row[0] else ""
            prix = row[1].strip() if row[1] else ""
            composante = row[2].strip() if row[2] else ""
            unite = row[3].strip() if row[3] else ""

            # Garder uniquement Base 2014 (celle avec des valeurs)
            if "Base 2014" not in base:
                continue

            # Ne garder que les lignes avec des valeurs réelles
            has_value = False
            for i, year_str in enumerate(years):
                col_idx = 4 + i
                if col_idx >= len(row):
                    continue
                try:
                    annee = int(year_str)
                except (ValueError, TypeError):
                    continue
                valeur = to_num(row[col_idx])
                if valeur is not None:
                    has_value = True

                # Extraire le code branche (A00, B00...) si présent
                code_match = re.match(r"^([A-Z]{1,3}\d{0,2})\s+", composante)
                code_branche = code_match.group(1) if code_match else None

                all_rows.append({
                    "base": "Base 2014",
                    "prix": "Prix constant (référence de 2014)",
                    "composante": composante,
                    "code_branche": code_branche,
                    "unite": unite or "En millions de francs CFA",
                    "annee": annee,
                    "valeur": valeur,
                })

            if not has_value:
                continue

    BATCH = 500
    total = 0
    for i in range(0, len(all_rows), BATCH):
        batch = all_rows[i:i + BATCH]
        sb.table("pib").insert(batch).execute()
        total += len(batch)
    print(f"   ✅ {total} lignes PIB importées")


# ============================================================
# 2. COMMERCE PAR PAYS (agrégation mensuel → annuel)
# ============================================================
def import_commerce_pays(sb):
    print("\n🌍 Import commerce par pays...")

    fname = os.path.join(DATA_DIR, "16_Commerce_exterieur/Commerce_exterieur_par_pays.xlsx")
    if not os.path.exists(fname):
        print("   ⚠️  Fichier manquant")
        return

    rows = read_xlsx(fname)
    if not rows:
        return

    header = rows[0]
    months = header[3:]  # Jan 2015, Feb 2015...

    # Parser les mois en (année, valeur_col_index)
    month_years = []
    for i, m in enumerate(months):
        if not m:
            continue
        col_idx = 3 + i
        # Format: "Jan 2015", "Feb 2015"...
        match = re.match(r"^[A-Za-z]{3}\s+(\d{4})$", str(m).strip())
        if match:
            annee = int(match.group(1))
            month_years.append((annee, col_idx))

    # Agréger par (flux, pays, annee)
    agg = {}  # (flux, pays, annee) -> somme
    for row in rows[1:]:
        if len(row) < 4:
            continue
        flux = row[0].strip() if row[0] else ""
        pays = row[1].strip() if row[1] else ""
        if not flux or not pays:
            continue

        for annee, col_idx in month_years:
            if col_idx >= len(row):
                continue
            val = to_num(row[col_idx])
            if val is not None:
                key = (flux, pays, annee)
                agg[key] = agg.get(key, 0) + val

    # Convertir en lignes
    all_rows = []
    for (flux, pays, annee), valeur in sorted(agg.items()):
        all_rows.append({
            "flux": flux,
            "pays": pays,
            "annee": annee,
            "valeur": round(valeur, 2),
        })

    BATCH = 500
    total = 0
    for i in range(0, len(all_rows), BATCH):
        batch = all_rows[i:i + BATCH]
        sb.table("commerce_pays").insert(batch).execute()
        total += len(batch)
    print(f"   ✅ {total} lignes commerce/pays importées")


# ============================================================
# 3. COMMERCE PAR PRODUIT (agrégation mensuel → annuel)
# ============================================================
def import_commerce_produit(sb):
    print("\n📦 Import commerce par produit...")

    fname = os.path.join(DATA_DIR, "16_Commerce_exterieur/Commerce_exterieur_par_produit.xlsx")
    if not os.path.exists(fname):
        print("   ⚠️  Fichier manquant")
        return

    rows = read_xlsx(fname)
    if not rows:
        return

    header = rows[0]
    months = header[3:]

    month_years = []
    for i, m in enumerate(months):
        if not m:
            continue
        col_idx = 3 + i
        match = re.match(r"^[A-Za-z]{3}\s+(\d{4})$", str(m).strip())
        if match:
            annee = int(match.group(1))
            month_years.append((annee, col_idx))

    agg = {}
    for row in rows[1:]:
        if len(row) < 4:
            continue
        flux = row[0].strip() if row[0] else ""
        produit = row[1].strip() if row[1] else ""
        if not flux or not produit:
            continue

        for annee, col_idx in month_years:
            if col_idx >= len(row):
                continue
            val = to_num(row[col_idx])
            if val is not None:
                key = (flux, produit, annee)
                agg[key] = agg.get(key, 0) + val

    all_rows = []
    for (flux, produit, annee), valeur in sorted(agg.items()):
        all_rows.append({
            "flux": flux,
            "produit": produit,
            "annee": annee,
            "valeur": round(valeur, 2),
        })

    BATCH = 500
    total = 0
    for i in range(0, len(all_rows), BATCH):
        batch = all_rows[i:i + BATCH]
        sb.table("commerce_produit").insert(batch).execute()
        total += len(batch)
    print(f"   ✅ {total} lignes commerce/produit importées")


# ============================================================
# MAIN
# ============================================================
if __name__ == "__main__":
    print("🚀 Import Macroéconomie (PIB + Commerce)")
    sb = create_client(SUPABASE_URL, SUPABASE_KEY)

    import_pib(sb)
    import_commerce_pays(sb)
    import_commerce_produit(sb)

    print("\n✨ Import terminé !")
