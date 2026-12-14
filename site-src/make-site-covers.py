#!/usr/bin/env python3
# Regenerates the site's product covers in the dark style (round 2 redesign, 2026-12-14).
# - The 11 light "paper" covers (v5 batch) are redrawn on the dark v4 canvas, reusing each product's own spreadsheet screenshots and copy from v5-expansion/src.
# - The 4 v3 covers (three kits + Get Paid System) are redrawn with v3-src/covers.py, patched at run time so the format pill says
#   "Excel (.xlsx) + Word (.docx) + PDF" and the "v3" badge is gone. The original scripts and listing images are not changed.
# Output: 2000x2000 PNGs in /workspace/digital-products/site-covers-2026-12-14/<key>.png. Then run make-product-images.py.
import os, sys
OUT = "/workspace/digital-products/site-covers-2026-12-14"; os.makedirs(OUT, exist_ok=True)
sys.path.insert(0, "/workspace/digital-products/v5-expansion/src")
sys.path.insert(0, "/workspace/digital-products/v4-catalog/src")
from PIL import Image, ImageDraw
import etsy_lib as L
import etsy5 as E5, etsy5b as E5B
W = H = 2000; M = 120
AMBER = (252, 211, 77)
SPEC = {s["slug"]: s for s in E5.SPECS + E5B.SPECS2 + E5B.BSPECS}
# site key -> (v5 slug, title, sub override or None, formats pill, second pill or None)
JOBS = {
  "hourly-rate": ("hourly-rate-calculator", None, None, "Excel (.xlsx)", "Example + blank tabs"),
  "invoice-template": ("freelance-invoice-template", None, None, "Excel (.xlsx)", "Prints to PDF"),
  "invoice-tracker": ("invoice-tracker-payment-log", None, None, "Excel (.xlsx)", "Partial payments"),
  "timesheet": ("billable-hours-timesheet", None, None, "Excel (.xlsx)", "Example + blank tabs"),
  "gantt": ("gantt-chart-project-tracker", None, None, "Excel (.xlsx)", "Dependencies"),
  "bookkeeping": ("freelancer-bookkeeping-tracker", "Freelancer Bookkeeping: Income & Expense Tracker", None, "Excel (.xlsx)", "1099 + mileage"),
  "tax-planner-2027": ("2027-freelance-income-tax-planner", None, None, "Excel (.xlsx)", "2027"),
  "pace-tracker-2027": ("2027-income-goal-planner", "2027 Weekly Income Pace Tracker", "Monthly targets and a week-by-week pace check for 2027", "Excel (.xlsx)", "2027"),
  "invoicing-time-bundle": ("invoicing-time-bundle", None, None, "Excel (.xlsx) + Word (.docx)", "Bundle: 2 products"),
  "pricing-proposals-bundle": ("pricing-proposals-bundle", None, None, "Excel (.xlsx) + Word (.docx)", "Bundle: 2 products"),
  "client-project-bundle": ("client-project-bundle", None, None, "Excel (.xlsx)", "Bundle: 2 products"),
}
def dark_cover(key):
    slug, title, sub, fmt, second = JOBS[key]; p = SPEC[slug]
    title = title or p["hero_title"]; sub = sub or p["hero_sub"]
    cv = L.canvas(W, H, glow=(1250, 1400)); d = ImageDraw.Draw(cv)
    y = L.eyebrow(d, M, M) + 30
    f, lines, lh = L.fit_text(d, title, W - 2 * M, 340, 150, 800, 90)
    y = L.draw_lines(d, (M, y), lines, f, lh, L.WHITE) + 14
    f2, l2, lh2 = L.fit_text(d, sub, W - 2 * M, 170, 62, 400, 44, 1.25)
    y = L.draw_lines(d, (M, y), l2, f2, lh2, L.LGRAY) + 34
    x1, y1 = L.pill(d, M, y, fmt, 54)
    if second: L.pill(d, x1 + 24, y, second, 54, solid=False)
    if p.get("tax"):
        d.text((M, y1 + 40), "Not tax advice. For organizing only.", font=L.F(40, 700), fill=AMBER, anchor="la"); y1 += 70
    top = y1 + 110; bottom = H - 90
    if "pair" in p:
        (a, ca, la), (b, cb, lb) = p["pair"]
        ia = L.fit_into(L.crop(E5.shot(a), ca), 1240, bottom - top - 60)
        L.place(cv, ia, (M, top + 30), radius=18, shadow=36, label=la.upper(), label_size=30)
        ib = L.fit_into(L.crop(E5.shot(b), cb), 900, (bottom - top) * 0.62)
        L.place(cv, ib, (W - M - ib.size[0] + 40, bottom - ib.size[1]), rot=-2, radius=14, shadow=34, label=lb.upper(), label_size=30, label_color=(37, 99, 235))
    else:
        sh = L.fit_into(L.crop(E5.shot(p["hero_img"]), p["hero_crop"]), W - 2 * M, bottom - top)
        L.place(cv, sh, ((W - sh.size[0]) / 2, top), radius=18, shadow=36, label="EXCEL (.XLSX)", label_size=30)
    out = os.path.join(OUT, key + ".png"); cv.convert("RGB").save(out, optimize=True); print(out)

V3 = {"invoice-kit": "invoice-follow-up-kit", "scope-pack": "scope-creep-protection-pack", "proposal-pack": "proposal-generator-pack", "get-paid-system": "get-paid-system"}
def v3_covers(keys):
    src = open("/workspace/digital-products/v3-src/covers.py").read()
    a = 'txt = "Spreadsheet + Word + PDF"'; assert a in src; src = src.replace(a, 'txt = "Excel (.xlsx) + Word (.docx) + PDF"')
    start = src.index('    vtxt = "v3"'); end = src.index("    if layout == \"wide\":\n        f2")
    src = src[:start] + src[end:]
    src = src.split('SIZES = [')[0]
    ns = {"__name__": "v3covers_patched", "__file__": "/workspace/digital-products/v3-src/covers.py"}
    sys.path.insert(0, "/workspace/digital-products/v3-src"); exec(compile(src, "covers_patched.py", "exec"), ns)
    for k in keys:
        out = os.path.join(OUT, k + ".png"); ns["make"](V3[k], "square", 2000, 2000, out); print(out)

if __name__ == "__main__":
    only = sys.argv[1:]
    for k in JOBS:
        if not only or k in only: dark_cover(k)
    v3_covers([k for k in V3 if not only or k in only])
