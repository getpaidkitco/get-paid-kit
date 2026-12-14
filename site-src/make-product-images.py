#!/usr/bin/env python3
# Builds the product card images (WebP, 400w and 800w) from the Etsy listing hero images in /workspace/digital-products.
# Run from the repo root: python3 site-src/make-product-images.py
# Round 2 (2026-12-14): keys listed in SITE_COVERS use the dark covers from site-src/make-site-covers.py instead of the listing hero.
from PIL import Image
import os
SRC = "/workspace/digital-products/"
MAP = {
  "invoice-kit": "v4-catalog/v3-etsy/invoice-follow-up-kit/etsy/01-hero.png",
  "scope-pack": "v4-catalog/v3-etsy/scope-creep-protection-pack/etsy/01-hero.png",
  "proposal-pack": "v4-catalog/v3-etsy/proposal-generator-pack/etsy/01-hero.png",
  "get-paid-system": "v4-catalog/v3-etsy/get-paid-system/etsy/01-hero.png",
  "rate-calculator": "v4-catalog/freelance-rate-calculator/etsy/01-hero.png",
  "client-crm": "v4-catalog/client-crm-pipeline-tracker/etsy/01-hero.png",
  "expense-tax": "v4-catalog/expense-tax-set-aside-tracker/etsy/01-hero.png",
  "time-tracker": "v4-catalog/time-tracker-to-invoice/etsy/01-hero.png",
  "project-planner": "v4-catalog/project-planner-deadline-tracker/etsy/01-hero.png",
  "income-goal": "v4-catalog/income-goal-planner/etsy/01-hero.png",
  "tax-planner-2027": "v5-expansion/2027-freelance-income-tax-planner/etsy/01-hero.png",
  "invoice-tracker": "v5-expansion/invoice-tracker-payment-log/etsy/01-hero.png",
  "bookkeeping": "v5-expansion/freelancer-bookkeeping-tracker/etsy/01-hero.png",
  "gantt": "v5-expansion/gantt-chart-project-tracker/etsy/01-hero.png",
  "invoice-template": "v5-expansion/freelance-invoice-template/etsy/01-hero.png",
  "timesheet": "v5-expansion/billable-hours-timesheet/etsy/01-hero.png",
  "hourly-rate": "v5-expansion/hourly-rate-calculator/etsy/01-hero.png",
  "pace-tracker-2027": "v5-expansion/2027-income-goal-planner/etsy/01-hero.png",
  "invoicing-time-bundle": "v5-expansion/invoicing-time-bundle/etsy/01-hero.png",
  "pricing-proposals-bundle": "v5-expansion/pricing-proposals-bundle/etsy/01-hero.png",
  "client-project-bundle": "v5-expansion/client-project-bundle/etsy/01-hero.png",
}
SITE_COVERS = ["hourly-rate", "invoice-template", "invoice-tracker", "timesheet", "gantt", "bookkeeping", "tax-planner-2027", "pace-tracker-2027",
  "invoicing-time-bundle", "pricing-proposals-bundle", "client-project-bundle", "invoice-kit", "scope-pack", "proposal-pack", "get-paid-system"]
for k in SITE_COVERS: MAP[k] = "site-covers-2026-12-14/" + k + ".png"
os.makedirs("assets/img/products", exist_ok=True)
tot = 0
for k, rel in MAP.items():
    p = SRC + rel
    if not os.path.exists(p):
        p = p.replace("/etsy/", "/")
    im = Image.open(p).convert("RGB")
    for w in (400, 800):
        out = f"assets/img/products/{k}-{w}.webp"
        im.resize((w, w), Image.LANCZOS).save(out, "WEBP", quality=78, method=6)
        tot += os.path.getsize(out)
print(len(MAP), "products,", tot // 1024, "KiB total")
