# Hardware Asset Matrix — EmadCoderPortfolio

This document tracks the **exact visual asset classification**, source/license basis, internal cutaway availability, verified hotspots, and review match type for every laptop model and PC component currently shipped in the catalog.

> **Honesty policy:** Generic 3D chassis models are never labeled as exact OEM CAD models. Laptops without an appropriate chassis approximation (`photography_only`) disable 3D preview and internals cutaway explicitly in the UI. Shared `ProductGalleryViewer` reports missing front/side/rear/port close-up photography honestly rather than inventing angles, and every laptop lists its exact `gpuTgp`, `panelDetails`, `upgradeSlots`, `regionalConfigurations`, `specSourceName`, and `verifiedDate` (`2026-12-26`). Zero fabricated video IDs, live prices, or FPS benchmarks are included.

## 1. Visual Asset Classifications

| Classification | Meaning |
| --- | --- |
| `exact_3d` / `exact_licensed` | Licensed 3D asset representing the listed hardware design (CC-BY-4.0 / documented attribution). |
| `approximate_3d` / `dimension_approximation` | Dimension- or chassis-level 3D approximation used for spatial inspection; always labeled **Approximate 3D** in the viewer. |
| `photography_only` | Product/reference photography only; 3D preview and internals cutaway are disabled rather than showing a misleading generic chassis. |

## 2. Egyptian & European Market Laptop Catalog (`EGYPTIAN_MARKET_LAPTOPS` — 39 Models, 11 Brands)

Zero cross-brand image reuse is permitted. Five laptops carry verified open-license / matching-family photography (`lap-latitude-5440`, `lap-macbook-air-m3-13`, `lap-thinkpad-t14-g2-refurb`, `lap-surface-laptop-7-13`, `lap-macbook-air-m4-13`); the remaining 34 models render per-model `LaptopStudioCard` elevations (`productFamily`, `releaseYear`, `chassisColorHex`, `availableColors`) until official OEM photos are uploaded via `/admin` (`0007_laptop_catalog_cms.sql`). All **39 laptops** have dedicated glTF 2.0 `.glb` assets (`7.62 MB` total, 128-color quantized `1024×448` QWERTY keyboard textures), `hardwareEvidence.ts` entries, and `laptopVisualProfiles.json` entries.

| Extra Merged Model (from `f841314`) | SKU | Fans | Asset |
| --- | --- | --- | --- |
| `lap-msi-cyborg-15-a13ve` | `A13VE` | `1` | `models/laptops/lap-msi-cyborg-15-a13ve.glb` |
| `lap-thinkpad-t14-g5-21ml00ekiu` | `21ML00EKIU` | `1` | `models/laptops/lap-thinkpad-t14-g5-21ml00ekiu.glb` |
| `lap-macbook-air-m4-13` | `M4 13" (2025)` | `0` (fanless) | `models/laptops/lap-macbook-air-m4-13.glb` |

| ID | SKU | Model | Brand | Cooling / Internals | Visual Class | Photo Status | Internals Cutaway |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `lap-thinkpad-e14-g5` | `21JK` | Lenovo ThinkPad E14 Gen 5 | Lenovo | 1 fan · 2× M.2 2242 | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (schematic) |
| `lap-latitude-5440` | `Latitude 5440` | Dell Latitude 5440 | Dell | 1 fan · 2 pipes · 8 captive screws · no dGPU | `approximate_3d` | `business.jpg` (CC-BY family) | Yes (model-specific) |
| `lap-loq-15irx9` | `83DV` | Lenovo LOQ 15IRX9 | Lenovo | 2 opposing fans · 3 pipes · metal RAM shield · 60Wh · 10 screws | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (model-specific) |
| `lap-tuf-a15-fa507nu` | `FA507NU` | ASUS TUF Gaming A15 | ASUS | 2 fans · 4 exhaust vents · 5 pipes · black RAM foil · 90Wh · 12 screws | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (model-specific) |
| `lap-msi-cyborg-15-a13vf` | `A13VF` | MSI Cyborg 15 A13VF | MSI | **1 fan** · 2 vents · 3 pipes · metal RAM shield · empty M.2 footprint · 53.5Wh · 9 screws | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (model-specific) |
| `lap-macbook-air-m3-13` | `MRXN3` | Apple MacBook Air 13" M3 | Apple | Fanless passive heat spreader (0 fans) · soldered RAM & NAND | `reference_based_model` | `thin-light.jpg` (CC-BY family) | Yes (`lap-macbook-air-m3-13.glb`) |
| `lap-zenbook-14-ux3405ma` | `UX3405MA` | ASUS Zenbook 14 OLED | ASUS | 1 slim fan · 1 heatpipe · soldered LPDDR5X · 75Wh | `reference_based_model` | `LaptopStudioCard` (OEM pending) | Yes (`lap-zenbook-14-ux3405ma.glb`) |
| `lap-dell-precision-3581` | `Precision 3581` | Dell Precision 3581 | Dell | Dual-fan workstation layout | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (model-specific) |
| `lap-hp-250-g9` | `250 G9` | HP 250 G9 | HP | 1 fan · budget chassis | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (schematic) |
| `lap-thinkpad-t14-g2-refurb` | `T14 Gen 2 (Import)` | Lenovo ThinkPad T14 Gen 2 (Refurbished) | Lenovo | 1 fan · refurb business | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (schematic) |
| `lap-acer-nitro-v15-anv15` | `ANV15-51` | Acer Nitro V 15 | Acer | Gaming layout | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (schematic) |
| `lap-gigabyte-g5-kf` | `G5 KF` | GIGABYTE G5 KF | GIGABYTE | Dual-fan gaming | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (schematic) |
| `lap-razer-blade-14-2024` | `RZ09-0508` | Razer Blade 14 (2024) | Razer | Compact gaming/creator | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (schematic) |
| `lap-samsung-book4-pro-14` | `NP940XGK` | Samsung Galaxy Book4 Pro 14 | Samsung | 2 fans · 2 pipes · soldered LPDDR5X · 2× M.2 2280 · 63Wh | `reference_based_model` | `LaptopStudioCard` (OEM pending) | Yes (`lap-samsung-book4-pro-14.glb`) |
| `lap-surface-laptop-7-13` | `Surface Laptop 7 13.8"` | Microsoft Surface Laptop 7 (ARM) | Microsoft | 1 fan · 2 pipes · soldered LPDDR5X · 1× M.2 2230 · 54Wh | `reference_based_model` | `LaptopStudioCard` (OEM pending) | Yes (`lap-surface-laptop-7-13.glb`) |

### Desktop PC Component GLB Library (42 Independent Per-Model Assets)
- Generated deterministically by `scripts/generate_pc_component_glbs.py` (`apps/web/public/models/components/*.glb`, **`1.30 MB` total**, `9.3–83.2 KB` each) with manifest `apps/web/public/models/components/manifest.json` and `packages/shared/src/componentAssetManifest.ts`.
- Verified in `packages/shared/src/componentAssetManifest.test.ts`: **8 CPUs**, **5 motherboards**, **9 GPUs**, **4 RAM kits**, **3 SSDs**, **2 HDDs**, **4 PSUs**, **3 cases**, and **4 coolers** (all `reference_based_model`, lazy-loaded individually on `/hardware/:id`).

### 3D Laptop GLB Assets Used (39 Independent Per-Model Assets — Zero Shared Generic Fallback)
- Legacy shared generic files `apps/web/public/models/hardware/laptop-gaming.glb` and `laptop-pro.glb` have been **deleted** and removed from `hardwareLoader.tsx`.
- Every one of the **36 laptops** now has its own dedicated, verified GLB file at `apps/web/public/models/laptops/<model-id>.glb`, tracked in `apps/web/public/models/laptops/manifest.json` and `packages/shared/src/laptopAssetManifest.ts` (`8.17 MB` total across all 36 files; only 1 file is ever lazy-loaded on demand).
- Built deterministically by `scripts/generate_laptop_glbs.py` + `scripts/laptop_blueprints.py` using exact verified `dimensionsMm` (width, depth, wedge front/rear height), distinct industrial design chassis archetypes, embedded model-specific PNG PBR textures (lid, display, keyboard deck, PCB silkscreen, battery label, bottom vent grille), real `verifiedPorts` recesses, and accurate internal topology:
  - **Fanless (0 fans):** `lap-macbook-air-m3-13` (passive aluminum heat spreader, soldered RAM & NAND)
  - **Single-fan (1 fan):** `lap-msi-cyborg-15-a13vf` (translucent skirt + empty secondary M.2 footprint), `lap-latitude-5440`, `lap-thinkpad-e14-g5` (TrackPoint + 3 buttons), `lap-thinkpad-t14-g2-refurb`, `lap-zenbook-14-ux3405ma`, `lap-surface-laptop-7-13`, `lap-hp-250-g9`, `lap-elitebook-840-g10`, `lap-probook-450-g10`, `lap-ideapad-slim-5-16imh9`, `lap-yoga-7-14iml9`, `lap-inspiron-15-3530`, `lap-vivobook-15-x1504`, `lap-aspire-5-a515-58`
  - **Dual-fan (2 fans):** `lap-legion-slim-5-16aph8`, `lap-loq-15irx9`, `lap-alienware-m16-r2` (stadium RGB ring), `lap-macbook-pro-14-m3-pro` (notch + flanking speakers + soldered SoC), `lap-omen-16-wd0`, `lap-victus-15-fa1093dx`, `lap-predator-helios-neo-16-phn16` (rear exhaust cowls), `lap-tuf-a15-fa507nu`, `lap-katana-15-b13vfk`, `lap-stealth-16-studio-a13v`, `lap-acer-nitro-v15-anv15`, `lap-gigabyte-g5-kf`, `lap-aorus-15-bkf`, `lap-razer-blade-14-2024` (vapor chamber), `lap-xps-13-9340` (zero-lattice keyboard + invisible touchpad), `lap-samsung-book4-pro-14`, `lap-swift-go-14-sfg14-73`, `lap-dell-precision-3581`, `lap-zbook-power-15-g10`
  - **Tri-Fan (3 fans):** `lap-rog-strix-g16-g614` (diagonal-slash lid, wrap-around lightbar, 6 heatpipes), `lap-proart-p16-h7606` (ASUS DialPad ring, 4 heatpipes)
- Every model carries `accuracyStatus: 'reference_based_model'` with explicit EN/AR disclosure stating it is **not an official OEM CAD file**. Automated tests in `packages/shared/src/laptopAssetManifest.test.ts` enforce 36 unique SHA-256 hashes, 36 unique geometry fingerprints, required glTF structural nodes, exact `fan_rotor_*` counts, and `gpu_die` presence.
- If a laptop has no dedicated manifest entry or `accuracyStatus === 'unavailable'`, `Laptop3DShowroom` disables 3D rendering completely and shows real reference photography / `LaptopStudioCard` instead of falling back to a generic model.

## 3. Desktop PC Components (`VERIFIED_PC_COMPONENTS`)

| Category | Model(s) | Fidelity | 3D Asset | Official Specs Basis |
| --- | --- | --- | --- | --- |
| CPU | Ryzen 5 5600, i5-12400F, i5-13400F, Ryzen 5 7600, Ryzen 7 7800X3D, i7-14700K, Ryzen 9 9950X | `dimension_approximation` | `models/hardware/cpu-processor.glb` | AMD / Intel official specs |
| Motherboard | ASUS TUF B550M-Plus, MSI PRO B760-P WiFi DDR4, MSI MAG B650 Tomahawk WiFi, GIGABYTE Z790 AORUS Elite AX | `dimension_approximation` | `models/hardware/motherboard-strix.glb` | ASUS / MSI / GIGABYTE official specs |
| GPU (NVIDIA) | RTX 4060 8GB, RTX 4060 Ti 8GB, RTX 4090 24GB | `exact_licensed` | `models/hardware/gpu-rtx-fe.glb` | NVIDIA official specs |
| GPU (NVIDIA) | RTX 4070 SUPER 12GB | `exact_licensed` | `models/hardware/gpu-msi-trio.glb` | NVIDIA official specs |
| GPU (AMD) | RX 7700 XT 12GB, RX 7800 XT 16GB | `dimension_approximation` | `models/hardware/gpu-msi-trio.glb` | AMD official specs |
| GPU (Intel Arc) | **Arc B580 12GB** (Battlemage), **Arc A770 16GB** (Alchemist) | `dimension_approximation` | `models/hardware/gpu-rtx-fe.glb` | [Intel Ark B580](https://www.intel.com/content/www/us/en/products/sku/241598/intel-arc-b580-graphics/specifications.html), [Intel Ark A770](https://www.intel.com/content/www/us/en/products/sku/229151/intel-arc-a770-graphics-16gb/specifications.html) |
| RAM | 16GB/32GB DDR4, 32GB/64GB DDR5 | `exact_licensed` | `models/hardware/ram-vengeance.glb` | Corsair official specs |
| Storage (SSD) | 1TB/2TB PCIe 4.0 NVMe M.2 | `exact_licensed` | `models/hardware/ssd-990pro.glb` | Samsung official specs |
| Storage (SATA) | 1TB 2.5" SATA III SSD | `dimension_approximation` | `models/hardware/ssd-990pro.glb` | Samsung official specs |
| Storage (HDD) | 2TB / 4TB 3.5" SATA HDD | `dimension_approximation` | Procedural bay mesh | WD official specs |
| PSU | 650W Bronze, 750W / 850W / 1000W Gold | `dimension_approximation` | `models/hardware/psu-atx.glb` | Cooler Master / Corsair specs |
| Case | Mesh Airflow ATX Mid-Tower (`exact_licensed`), Compact Airflow mATX (`dimension_approximation`) | Mixed | `models/hardware/case-meshify.glb` | Fractal Design specs |
| Cooling | Dual-Tower Air (`cooler-air.glb`), 240mm/360mm AIO (`cooler-aio.glb`) | `dimension_approximation` | Respective GLBs | Noctua / Arctic / Corsair specs |
| Fans & Monitors | 3×/6× 120mm fan packs; 1080p/1440p/4K monitors | `dimension_approximation` | Scene fan/display geometry | Generic category specs |
