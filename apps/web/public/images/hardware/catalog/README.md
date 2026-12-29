# Model-specific laptop catalog renders

The WebP files in this directory are original studio renders of the repository's
individual reference-based GLB models. Each input GLB was checked against the
SHA-256 in the laptop asset manifest. These are not OEM photographs or official
CAD, and may differ from the real hardware. Original geometry is MIT-licensed;
manufacturer references are listed in the hardware catalog. Each model has its
own render; no family-model image is reused as a SKU image.

The images use the assembled enclosure, a model-specific procedural wallpaper,
physical keycaps based on the keyboard atlas, and a common neutral studio setup.
Exact verified OEM photos retain priority where available. All other known
models use their own reference render rather than a placeholder or another
model's photo. All 39 files are 768×480 WebP; images load lazily in catalog rows.

## Regenerate

Requires Blender 4.3, Python, Pillow and NumPy. From repository root:

```sh
python scripts/generate_catalog_wallpapers.py apps/web/public/models/laptops /tmp/catalog-wallpapers
blender -b -t 8 --python scripts/render_laptop_catalog.py -- apps/web/public/models/laptops /tmp/catalog-renders /tmp/catalog-wallpapers
python - <<'PY'
from pathlib import Path
from PIL import Image
out = Path('apps/web/public/images/hardware/catalog')
out.mkdir(parents=True, exist_ok=True)
for source in Path('/tmp/catalog-renders').glob('*.png'):
    Image.open(source).convert('RGB').save(out / (source.stem + '.webp'), 'WEBP', quality=79, method=5)
PY
```
