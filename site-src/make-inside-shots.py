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
PACE = f"{DP}/v5-expansion/2027-income-goal-planner"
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
    ("income-goal", f"{PACE}/01-2027-Income-Goal-Planner.xlsx", "Example – 2027 Income Goal", (0, 0, 0.95, 0.475)),
    ("charts", f"{PACE}/01-2027-Income-Goal-Planner.xlsx", "Example – 2027 Income Goal", (0, 0.70, 0.85, 0.945)),
    ("weekly-pace", f"{PACE}/01-2027-Income-Goal-Planner.xlsx", "Example – Weekly Pace", (0, 0, 1, 0.47)),
    ("income-bookings", f"{PACE}/01-2027-Income-Goal-Planner.xlsx", "Example – Income & Bookings", (0, 0, 1, 0.075)),
  ],
}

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
    manifest = {}
    for prod, shots in SHOTS.items():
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
