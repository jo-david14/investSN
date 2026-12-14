# ============================================================
# InvestSN — Import données Climat des affaires
#   • IHPC (inflation mensuelle, par produit × zone)
#   • IPPI (prix production industrielle mensuelle, national)
#   • Eau SENEAU (production/ventes annuelles, par zone × catégorie)
# ------------------------------------------------------------
# Pré-requis : avoir exécuté supabase/schema_climat.sql dans
# l'éditeur SQL Supabase (crée les 3 tables + politiques RLS).
# ============================================================
import os
import re
import zipfile
import xml.etree.ElementTree as ET

from supabase import create_client

SUPABASE_URL = "https://cqzsjbytgduylehwjohn.supabase.co"
SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNxenNqYnl0Z2R1eWxlaHdqb2huIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYzNTM4NzUsImV4cCI6MjEwMTkyOTg3NX0.BQxzWggAfycxwB24YmdU5ecpvTadnB2Yydia_urr5Zk"
DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "donnees_selectionnees")

ns = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


# ---------- lecteur xlsx (OOXML strict, openpyxl échoue) ----------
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
        for row_elem in ET.parse(f).getroot().findall(".//s:sheetData/s:row", ns):
            row = []
            for cell in row_elem.findall("s:c", ns):
                t_attr = cell.get("t", "")
                v = cell.find("s:v", ns)
                if v is not None and v.text is not None:
                    row.append(shared_strings[int(v.text)] if t_attr == "s" else v.text)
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
        return float(str(val).replace(",", ".").replace(" ", ""))
    except (ValueError, TypeError):
        return None


# ---------- parseurs de mois ----------
FR_MONTHS = {
    "janv": 1, "jan": 1, "févr": 2, "fevr": 2, "fév": 2, "fev": 2, "mars": 3, "mar": 3,
    "avr": 4, "apr": 4, "mai": 5, "juin": 6, "jun": 6,
    "juil": 7, "jul": 7, "août": 8, "aout": 8, "aug": 8, "aoû": 8,
    "sept": 9, "sep": 9, "oct": 10, "nov": 11, "déc": 12, "dec": 12, "décem": 12,
}
EN_MONTHS = {
    "jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6,
    "jul": 7, "aug": 8, "sep": 9, "sept": 9, "oct": 10, "nov": 11, "dec": 12,
}


def parse_month(header):
    """Retourne 'YYYY-MM' à partir d'un en-tête comme 'sept. 2017' ou 'Apr 2015'."""
    s = str(header).strip()
    m = re.search(r"(\d{4})", s)
    if not m:
        return None
    year = m.group(1)
    token = re.sub(r"[^A-Za-zÀ-ÿ]", "", s.lower())[:5]  # ex: 'sept','avr','mai','apr'
    token3 = token[:3]
    month = FR_MONTHS.get(token) or FR_MONTHS.get(token3) or EN_MONTHS.get(token3)
    if not month:
        return None
    return f"{year}-{month:02d}"


def batch_insert(sb, table, rows, size=1000):
    total = 0
    for i in range(0, len(rows), size):
        chunk = rows[i : i + size]
        sb.table(table).insert(chunk).execute()
        total += len(chunk)
        print(f"   … {total}/{len(rows)}", end="\r")
    print(f"   ✅ {total} lignes insérées dans {table}              ")
    return total


# ============================================================
# 1. IHPC
# ============================================================
def import_ihpc(sb):
    print("\n📊 Import IHPC (inflation)…")
    rows = read_xlsx(os.path.join(DATA_DIR, "13_Prix_inflation", "Indice_Harmonise_Prix_Consommation_IHPC.xlsx"))
    if not rows:
        print("   ⚠️ fichier vide"); return
    header = rows[0]
    month_cols = []  # (col_index, 'YYYY-MM')
    for ci, h in enumerate(header[3:], start=3):
        mm = parse_month(h)
        if mm:
            month_cols.append((ci, mm))
    out = []
    for r in rows[1:]:
        if len(r) < 4:
            continue
        produit = (r[0] or "").strip()
        zone = (r[1] or "").strip()
        if not produit or not zone:
            continue
        for ci, mm in month_cols:
            val = to_num(r[ci]) if ci < len(r) else None
            if val is None:
                continue
            out.append({"produit": produit, "zone": zone, "mois": mm, "indice": val})
    batch_insert(sb, "inflation_ihpc", out)


# ============================================================
# 2. IPPI
# ============================================================
def import_ppi(sb):
    print("\n📊 Import IPPI (prix industriels)…")
    rows = read_xlsx(os.path.join(DATA_DIR, "13_Prix_inflation", "Indice_Prix_Production_Industrielle_IPPI.xlsx"))
    if not rows:
        print("   ⚠️ fichier vide"); return
    header = rows[0]
    month_cols = []
    for ci, h in enumerate(header[2:], start=2):
        mm = parse_month(h)
        if mm:
            month_cols.append((ci, mm))
    out = []
    for r in rows[1:]:
        if len(r) < 3:
            continue
        secteur = (r[0] or "").strip()
        if not secteur:
            continue
        for ci, mm in month_cols:
            val = to_num(r[ci]) if ci < len(r) else None
            if val is None:
                continue
            out.append({"secteur": secteur, "mois": mm, "indice": val})
    batch_insert(sb, "ppi_industriel", out)


# ============================================================
# 3. Eau SENEAU
# ============================================================
def import_eau(sb):
    print("\n📊 Import eau SENEAU…")
    rows = read_xlsx(os.path.join(DATA_DIR, "19_Peches_mines_eau", "Production_vente_eau_SENEAU.xlsx"))
    if not rows:
        print("   ⚠️ fichier vide"); return
    header = rows[0]
    year_cols = []
    for ci, h in enumerate(header[5:], start=5):
        s = str(h).strip()
        if re.fullmatch(r"\d{4}", s):
            year_cols.append((ci, int(s)))
    out = []
    seen = set()
    for r in rows[1:]:
        if len(r) < 6:
            continue
        indicateur = (r[0] or "").strip()
        zone = (r[1] or "").strip()
        categorie = (r[3] or "").strip()  # Catégories abonnés
        if not indicateur or not zone or not categorie:
            continue
        for ci, yr in year_cols:
            val = to_num(r[ci]) if ci < len(r) else None
            if val is None:
                continue
            key = (indicateur, zone, categorie, yr)
            if key in seen:
                continue
            seen.add(key)
            out.append({
                "indicateur": indicateur, "zone": zone,
                "categorie": categorie, "annee": yr, "valeur": val,
            })
    batch_insert(sb, "eau_seneau", out)


if __name__ == "__main__":
    sb = create_client(SUPABASE_URL, SUPABASE_KEY)
    import_ihpc(sb)
    import_ppi(sb)
    import_eau(sb)
    print("\n🎉 Import Climat des affaires terminé.")
