"""Fetch verified open-license real laptop photographs from Wikimedia Commons.

Accepts ONLY verified open licenses: CC BY, CC BY-SA, CC0, Public domain.
Converts accepted photos to optimized WebP (<=1200px wide) inside:
  apps/web/public/images/hardware/laptops/<model-id>.webp
and writes metadata (author, license, source URL, photoType) to:
  scripts/open_laptop_photos_manifest.json

Never scrapes copyrighted OEM press sites. Skips any model without a clear matching photo.
"""

from __future__ import annotations

import io
import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

from PIL import Image

REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_IMG_DIR = REPO_ROOT / "apps" / "web" / "public" / "images" / "hardware" / "laptops"
OUT_META = REPO_ROOT / "scripts" / "open_laptop_photos_manifest.json"
USER_AGENT = "EmadCoderPortfolio/1.0 (https://github.com/emadcode/EmadCoderPortfolio; hardware education catalog)"

# Strictly curated search queries paired with required filename tokens to avoid wrong-model matches
SEARCH_TARGETS: list[dict[str, Any]] = [
    {"id": "lap-thinkpad-e14-g5", "query": "ThinkPad E14 Gen 5 laptop", "must": ["thinkpad", "e14"], "exact": ["e14", "gen 5"]},
    {"id": "lap-thinkpad-t14-g2-refurb", "query": "Lenovo ThinkPad T14", "must": ["thinkpad", "t14"], "exact": ["t14", "gen 2"]},
    {"id": "lap-macbook-pro-14-m3-pro", "query": "MacBook Pro 14 M3", "must": ["macbook", "pro"], "exact": ["m3"]},
    {"id": "lap-xps-13-9340", "query": "Dell XPS 13 9340", "must": ["xps", "13"], "exact": ["9340"]},
    {"id": "lap-surface-laptop-7-13", "query": "Surface Laptop 7", "must": ["surface", "laptop"], "exact": ["7"]},
    {"id": "lap-rog-strix-g16-g614", "query": "ASUS ROG Strix G16", "must": ["rog", "strix"], "exact": ["g16"]},
    {"id": "lap-zenbook-14-ux3405ma", "query": "ASUS Zenbook 14 OLED", "must": ["zenbook", "14"], "exact": ["ux3405"]},
    {"id": "lap-legion-slim-5-16aph8", "query": "Lenovo Legion laptop", "must": ["legion"], "exact": ["slim 5", "16aph8"]},
    {"id": "lap-yoga-7-14iml9", "query": "Lenovo Yoga 7 laptop", "must": ["yoga"], "exact": ["yoga 7", "14iml9"]},
    {"id": "lap-alienware-m16-r2", "query": "Alienware laptop", "must": ["alienware"], "exact": ["m16"]},
    {"id": "lap-omen-16-wd0", "query": "HP Omen laptop", "must": ["omen"], "exact": ["omen 16"]},
    {"id": "lap-elitebook-840-g10", "query": "HP EliteBook 840", "must": ["elitebook", "840"], "exact": ["g10"]},
    {"id": "lap-probook-450-g10", "query": "HP ProBook 450", "must": ["probook", "450"], "exact": ["g10"]},
    {"id": "lap-razer-blade-14-2024", "query": "Razer Blade 14", "must": ["razer", "blade"], "exact": ["14"]},
    {"id": "lap-samsung-book4-pro-14", "query": "Samsung Galaxy Book laptop", "must": ["galaxy book"], "exact": ["book4"]},
    {"id": "lap-predator-helios-neo-16-phn16", "query": "Acer Predator Helios", "must": ["predator", "helios"], "exact": ["neo 16"]},
    {"id": "lap-acer-nitro-v15-anv15", "query": "Acer Nitro laptop", "must": ["nitro"], "exact": ["v 15", "anv15"]},
    {"id": "lap-inspiron-15-3530", "query": "Dell Inspiron 15", "must": ["inspiron", "15"], "exact": ["3530"]},
    {"id": "lap-vivobook-15-x1504", "query": "ASUS VivoBook 15", "must": ["vivobook"], "exact": ["x1504"]},
    {"id": "lap-aspire-5-a515-58", "query": "Acer Aspire 5", "must": ["aspire", "5"], "exact": ["a515"]},
    {"id": "lap-dell-precision-3581", "query": "Dell Precision laptop", "must": ["precision"], "exact": ["3581"]},
    {"id": "lap-tuf-a15-fa507nu", "query": "ASUS TUF Gaming laptop", "must": ["tuf"], "exact": ["fa507"]},
    {"id": "lap-msi-cyborg-15-a13vf", "query": "MSI Cyborg laptop", "must": ["cyborg"], "exact": ["a13vf"]},
    {"id": "lap-katana-15-b13vfk", "query": "MSI Katana laptop", "must": ["katana"], "exact": ["b13"]},
]

ALLOWED_LICENSES = ("cc by", "cc-by", "cc0", "public domain")
REJECT_WORDS = ("logo", "icon", "svg", "diagram", "box", "packaging", "banner", "screenshot", "ad ", "poster", "wiki", "keyboard layout", "motherboard only", "sticker")


def fetch_json(url: str) -> dict[str, Any]:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))


def download_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read()


def clean_html(s: str) -> str:
    return re.sub(r"<[^>]+>", "", s or "").strip()


def find_best_photo(target: dict[str, Any]) -> dict[str, Any] | None:
    params = urllib.parse.urlencode({
        "action": "query",
        "format": "json",
        "generator": "search",
        "gsrnamespace": "6",  # File:
        "gsrlimit": "10",
        "gsrsearch": target["query"],
        "prop": "imageinfo",
        "iiprop": "url|size|mime|extmetadata",
        "iiurlwidth": "1080",
    })
    url = f"https://commons.wikimedia.org/w/api.php?{params}"
    try:
        data = fetch_json(url)
    except Exception as e:
        print(f"  WARN search failed for {target['id']}: {e}")
        return None

    pages = list((data.get("query") or {}).get("pages", {}).values())
    best = None
    best_score = -1

    for page in pages:
        title = page.get("title", "")
        tl = title.lower()
        if any(rw in tl for rw in REJECT_WORDS):
            continue
        if not any(tl.endswith(ext) for ext in (".jpg", ".jpeg", ".png", ".webp")):
            continue
        if not all(tok in tl for tok in target["must"]):
            continue

        ii_list = page.get("imageinfo") or []
        if not ii_list:
            continue
        ii = ii_list[0]
        mime = ii.get("mime", "")
        if mime not in ("image/jpeg", "image/png", "image/webp"):
            continue
        w = int(ii.get("width", 0))
        h = int(ii.get("height", 0))
        if w < 640 or h < 420 or w / max(1, h) < 0.9 or w / max(1, h) > 2.4:
            continue

        meta = ii.get("extmetadata") or {}
        lic = clean_html((meta.get("LicenseShortName") or {}).get("value", ""))
        lic_l = lic.lower()
        if not any(ok in lic_l for ok in ALLOWED_LICENSES):
            continue

        exact_hits = sum(1 for tok in target["exact"] if tok in tl)
        score = exact_hits * 10 + (2 if "jpg" in mime else 0) + (2 if w >= 1000 else 0)
        if score > best_score:
            best_score = score
            artist = clean_html((meta.get("Artist") or {}).get("value", "")) or "Wikimedia Commons contributor"
            desc_url = ii.get("descriptionurl", "")
            dl_url = ii.get("thumburl") or ii.get("url", "")
            photo_type = "exact_sku" if exact_hits >= len(target["exact"]) else "family_image"
            best = {
                "id": target["id"],
                "title": title,
                "artist": artist[:80],
                "license": lic,
                "sourceUrl": desc_url,
                "downloadUrl": dl_url,
                "origW": w,
                "origH": h,
                "photoType": photo_type,
            }
    return best


def main() -> None:
    OUT_IMG_DIR.mkdir(parents=True, exist_ok=True)
    results: list[dict[str, Any]] = []

    for target in SEARCH_TARGETS:
        print(f"Searching {target['id']} ({target['query']})...")
        hit = find_best_photo(target)
        if not hit:
            print("  -> No matching open-license photo found.")
            time.sleep(0.2)
            continue
        try:
            raw = download_bytes(hit["downloadUrl"])
            img = Image.open(io.BytesIO(raw)).convert("RGB")
            if img.width > 1200:
                new_h = int(img.height * 1200 / img.width)
                img = img.resize((1200, new_h), Image.Resampling.LANCZOS)
            out_path = OUT_IMG_DIR / f"{hit['id']}.webp"
            img.save(out_path, format="WEBP", quality=82, method=6)
            hit["localPath"] = f"images/hardware/laptops/{hit['id']}.webp"
            hit["fileSizeBytes"] = out_path.stat().st_size
            hit["width"] = img.width
            hit["height"] = img.height
            del hit["downloadUrl"]
            results.append(hit)
            print(f"  -> OK [{hit['photoType']}] {hit['title']} | {hit['license']} | {hit['fileSizeBytes']/1024:.1f} KB")
        except Exception as e:
            print(f"  -> Download/convert failed: {e}")
        time.sleep(0.35)

    OUT_META.write_text(json.dumps(results, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nDONE: {len(results)} verified open-license photos saved -> {OUT_META}")


if __name__ == "__main__":
    main()
