# GPU catalog render provenance

Nine original educational board illustrations and glTF models created from general board-design characteristics and published manufacturer specifications. These are **not OEM photographs, exact partner SKU renderings, or manufacturer CAD**. Design, dimensions, connector placement and fan layout may vary by manufacturer or revision. Do not use these geometry files as a physical-fit authority; use verified specifications and the selected board's official source.

- AMD RX 7700 XT / RX 7800 XT: https://www.amd.com/en/products/graphics/desktops/radeon/7000-series.html
- Intel Arc A770: https://www.intel.com/content/www/us/en/support/articles/000092554/graphics.html
- Intel Arc B580: https://download.intel.com/newsroom/2024/client-computing/Intel-Arc-B580-B570-Media-Deck.pdf
- NVIDIA RTX 40 series: https://www.nvidia.com/en-us/geforce/graphics-cards/compare/

The original assets and generator were created for the Emad Coder project. No OEM photography, logos, or third-party CAD were copied. Source: `scripts/render_gpu_catalog.py`. Render with Blender, then convert PNG files to WebP at quality 82 with Pillow. The catalog ships only WebP and GLB. GLBs batch meshes by material to reduce draw calls.

The image and GLB filenames are keyed by full component ID to avoid a generic NVIDIA image appearing for AMD or Intel.
