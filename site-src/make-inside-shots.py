#!/usr/bin/env python3
"""Render "see inside" screenshots for on-site product pages from the REAL product files.

xlsx: LibreOffice renders each sheet to one PDF page (SinglePageSheets), then we crop a region.
docx: LibreOffice converts to PDF, then we crop a region of one page.
Crops are fractions (x0, y0, x1, y1) of the rendered page. Output: assets/img/inside/<product>/<name>-{800,1600}.webp
Not published (site-src is stripped on deploy).
"""
import os, subprocess, glob, tempfile, json, sys
from PIL import Image
import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DP = "/workspace/digital-products"
GPS = f"{DP}/v3/get-paid-system/Get-Paid-System"
PACE = f"{DP}/v5-expansion/2027-weekly-income-pace-tracker"
DPI = 200
CACHE = "/workspace/site-tools-work/inside/cache"

SHOTS = {
  "get-paid-system": [
    ("dashboard", f"{GPS}/00-Freelance-Money-Dashboard-EXAMPLE.xlsx", "Dashboard", (0, 0, 1, 0.535)),
    ("invoices", f"{GPS}/00-Freelance-Money-Dashboard-EXAMPLE.xlsx", "Invoices", (0, 0, 0.718, 1)),
    ("playbook", f"{GPS}/00-Get-Paid-Playbook-EXAMPLE.docx", 1, (0, 0, 1, 0.56)),
    ("follow-up-emails", f"{GPS}/1-Invoice-Follow-Up-Kit/02-Email-Templates-EXAMPLE.docx", 1, (0, 0, 1, 0.6)),
    ("contract-sow", f"{GPS}/00-Client-Contract-and-SOW-EXAMPLE.docx", 3, (0, 0, 1, 0.62)),
  ],
  "pace-tracker-2027": [
    ("income-goal", f"{PACE}/01-2027-Weekly-Income-Pace-Tracker.xlsx", "Example – 2027 Income Goal", (0, 0, 0.95, 0.475)),
    ("charts", f"{PACE}/01-2027-Weekly-Income-Pace-Tracker.xlsx", "Example – 2027 Income Goal", (0, 0.70, 0.85, 0.945)),
    ("weekly-pace", f"{PACE}/01-2027-Weekly-Income-Pace-Tracker.xlsx", "Example – Weekly Pace", (0, 0, 1, 0.47)),
    ("income-bookings", f"{PACE}/01-2027-Weekly-Income-Pace-Tracker.xlsx", "Example – Income & Bookings", (0, 0, 1, 0.075)),
  ],
}

V3 = f"{DP}/v3"
IFK = f"{V3}/invoice-follow-up-kit/Invoice-Follow-Up-Kit"
SCP = f"{V3}/scope-creep-protection-pack/Scope-Creep-Protection-Pack"
PGP = f"{V3}/proposal-generator-pack/Proposal-Generator-Pack"
HRC = f"{DP}/v5-expansion/hourly-rate-calculator/01-Hourly-Rate-Calculator.xlsx"
FRC = f"{DP}/v4-catalog/freelance-rate-calculator/Freelance-Rate-Calculator/01-Freelance-Rate-Calculator.xlsx"
ITL = f"{DP}/v5-expansion/invoice-tracker-payment-log/01-Invoice-Tracker-and-Payment-Log.xlsx"
FIG = f"{DP}/v4-catalog/income-goal-planner/Freelance-Income-Goal-Planner/01-Freelance-Income-Goal-Planner.xlsx"
TAX = f"{DP}/v5-expansion/2027-freelance-income-tax-planner/01-2027-Freelance-Income-and-Tax-Set-Aside-Planner.xlsx"
SHOTS.update({
  "hourly-rate": [
    ("hourly-rate", HRC, "Example – Hourly Rate", (0, 0, 1, 0.95)),
    ("cost-of-business", HRC, "Example – Cost of Business", (0, 0, 1, 0.74)),
    ("scenarios", HRC, "Example – Scenarios", (0, 0, 1, 0.9)),
    ("day-package-prices", HRC, "Example – Day & Package Prices", (0, 0, 1, 0.95)),
  ],
  "rate-calculator": [
    ("rate-inputs", FRC, "Example", (0, 0, 1, 0.37)),
    ("rate-built", FRC, "Example", (0, 0.37, 1, 0.6)),
    ("package-prices", FRC, "Example", (0, 0.6, 1, 0.77)),
    ("what-if", FRC, "Example", (0, 0.795, 1, 0.98)),
  ],
  "invoice-tracker": [
    ("invoices", ITL, "Example – Invoices", (0, 0, 0.88, 1)),
    ("aging", ITL, "Example – Clients & Aging", (0, 0, 1, 0.252)),
    ("charts", ITL, "Example – Clients & Aging", (0, 0.575, 0.95, 0.97)),
    ("payments", ITL, "Example – Payments", (0, 0, 1, 1)),
  ],
  "income-goal": [
    ("plan", FIG, "Example – Plan", (0, 0, 1, 0.29)),
    ("pace-streams", FIG, "Example – Plan", (0, 0.305, 1, 0.435)),
    ("charts", FIG, "Example – Plan", (0, 0.78, 1, 0.965)),
    ("income-log", FIG, "Example – Income Log", (0, 0, 1, 0.55)),
  ],
  "tax-planner-2027": [
    ("plan", TAX, "Example – 2027 Plan", (0, 0, 1, 0.375)),
    ("quarterly", TAX, "Example – 2027 Plan", (0, 0.385, 1, 0.5)),
    ("charts", TAX, "Example – 2027 Plan", (0, 0.755, 1, 0.958)),
    ("payers-1099", TAX, "Example – 1099 Payers", (0, 0, 1, 0.3)),
    ("mileage", TAX, "Example – Mileage", (0, 0, 1, 1)),
  ],
  "invoice-kit": [
    ("tracker", f"{IFK}/01-Invoice-Payment-Tracker.xlsx", "Example – Invoices", (0, 0, 0.8, 1)),
    ("timeline", f"{IFK}/02-Email-Templates-EXAMPLE.docx", 1, (0, 0, 1, 0.6)),
    ("firm-notices", f"{IFK}/02-Email-Templates-EXAMPLE.docx", 3, (0, 0.195, 1, 0.81)),
    ("bonus", f"{IFK}/02-Email-Templates-EXAMPLE.docx", 4, (0, 0.455, 1, 0.95)),
  ],
  "scope-pack": [
    ("change-log", f"{SCP}/01-Scope-Change-Log.xlsx", "Example – Change Log", (0, 0, 0.84, 1)),
    ("projects", f"{SCP}/01-Scope-Change-Log.xlsx", "Example – Projects", (0, 0, 0.88, 1)),
    ("mini-agreement", f"{SCP}/02-Mini-Agreement-EXAMPLE.docx", 1, (0, 0, 1, 0.6)),
    ("change-order", f"{SCP}/03-Change-Order-EXAMPLE.docx", 1, (0, 0, 1, 0.6)),
    ("scripts", f"{SCP}/04-Scope-Scripts-and-Snippets-EXAMPLE.docx", 1, (0, 0, 1, 0.6)),
  ],
  "proposal-pack": [
    ("calculator", f"{PGP}/01-Proposal-Pricing-Calculator.xlsx", "Example Calculator", (0, 0, 1, 0.44)),
    ("packages", f"{PGP}/01-Proposal-Pricing-Calculator.xlsx", "Example Calculator", (0, 0.6, 1, 0.97)),
    ("proposal", f"{PGP}/02-Proposal-Template-EXAMPLE.docx", 1, (0, 0, 1, 0.6)),
    ("proposal-pricing", f"{PGP}/02-Proposal-Template-EXAMPLE.docx", 2, (0, 0, 1, 0.6)),
    ("playbook", f"{PGP}/03-Pricing-and-Follow-Up-Playbook-EXAMPLE.docx", 1, (0, 0, 1, 0.6)),
  ],
})

def render(src):
    """Return list of page PNG paths for src (cached by file mtime)."""
    key = os.path.basename(src).replace(" ", "_") + "-" + str(int(os.path.getmtime(src)))
    out = os.path.join(CACHE, key)
    pages = sorted(glob.glob(os.path.join(out, "p-*.png")))
    if pages:
        return pages
    os.makedirs(out, exist_ok=True)
    tmp = tempfile.mkdtemp()
    conv = 'pdf:calc_pdf_Export:{"SinglePageSheets":{"type":"boolean","value":"true"}}' if src.endswith(".xlsx") else "pdf"
    subprocess.run(["soffice", "--headless", f"-env:UserInstallation=file://{tmp}/prof", "--convert-to", conv, "--outdir", tmp, src], capture_output=True, timeout=300)
    pdf = glob.glob(os.path.join(tmp, "*.pdf"))[0]
    subprocess.run(["pdftoppm", "-png", "-r", str(DPI), pdf, os.path.join(out, "p")], check=True)
    return sorted(glob.glob(os.path.join(out, "p-*.png")))

def page_for(src, which, pages):
    if isinstance(which, int):
        return pages[which - 1]
    names = [ws.title for ws in openpyxl.load_workbook(src, read_only=True).worksheets]
    assert len(names) == len(pages), (src, len(names), len(pages))
    return pages[names.index(which)]

def trim(im):
    """Crop to the content box (dark pixels), like the Etsy sheetshot step, so crop fractions are stable."""
    import numpy as np
    a = np.array(im.convert("L")).astype(int)
    dark = a < 170
    rows = np.where(dark.sum(axis=1) > 3)[0]; cols = np.where(dark.sum(axis=0) > 3)[0]
    pad = int(DPI * 0.12)
    return im.crop((max(0, cols.min() - pad), max(0, rows.min() - pad), min(im.size[0], cols.max() + pad), min(im.size[1], rows.max() + pad)))

def main():
    mf = os.path.join(ROOT, "site-src", "inside-shots.json")
    manifest = json.load(open(mf)) if os.path.exists(mf) else {}
    only = sys.argv[1:]
    for prod, shots in SHOTS.items():
        if only and prod not in only: continue
        od = os.path.join(ROOT, "assets", "img", "inside", prod)
        os.makedirs(od, exist_ok=True)
        manifest[prod] = {}
        for name, src, which, (x0, y0, x1, y1) in shots:
            im = Image.open(page_for(src, which, render(src))).convert("RGB")
            im = trim(im)
            W, H = im.size
            c = im.crop((int(x0 * W), int(y0 * H), int(x1 * W), int(y1 * H)))
            sizes = {}
            for w in (800, 1600):
                ww = min(w, c.size[0])
                r = c.resize((ww, round(c.size[1] * ww / c.size[0])), Image.LANCZOS)
                p = os.path.join(od, f"{name}-{w}.webp")
                r.save(p, "WEBP", quality=82, method=6)
                sizes[w] = r.size
            manifest[prod][name] = {"w": sizes[800][0], "h": sizes[800][1], "src": os.path.relpath(src, DP)}
            print(prod, name, c.size, sizes)
    with open(os.path.join(ROOT, "site-src", "inside-shots.json"), "w") as f:
        json.dump(manifest, f, indent=1)

if __name__ == "__main__":
    main()
