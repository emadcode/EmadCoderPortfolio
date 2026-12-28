# Hardware Asset Matrix — EmadCoderPortfolio

This document tracks the **exact visual asset classification**, source/license basis, internal cutaway availability, verified hotspots, and review match type for every laptop model and PC component currently shipped in the catalog.

> **Honesty policy:** Generic 3D chassis models are never labeled as exact OEM CAD models. Laptops without an appropriate chassis approximation (`photography_only`) disable 3D preview and internals cutaway explicitly in the UI. Shared `ProductGalleryViewer` reports missing front/side/rear/port close-up photography honestly rather than inventing angles, and every laptop lists its exact `gpuTgp`, `panelDetails`, `upgradeSlots`, `regionalConfigurations`, `specSourceName`, and `verifiedDate` (`2026-12-26`). Zero fabricated video IDs, live prices, or FPS benchmarks are included.

## 1. Visual Asset Classifications

| Classification | Meaning |
| --- | --- |
| `exact_3d` / `exact_licensed` | Licensed 3D asset representing the listed hardware design (CC-BY-4.0 / documented attribution). |
| `approximate_3d` / `dimension_approximation` | Dimension- or chassis-level 3D approximation used for spatial inspection; always labeled **Approximate 3D** in the viewer. |
| `photography_only` | Product/reference photography only; 3D preview and internals cutaway are disabled rather than showing a misleading generic chassis. |

## 2. Egyptian Market Laptop Catalog (`EGYPTIAN_MARKET_LAPTOPS` — 15 Models, 11 Brands)

Zero cross-brand image reuse is permitted. Only `lap-latitude-5440` (`business.jpg`) and `lap-macbook-air-m3-13` (`thin-light.jpg`) retain matching-family CC-BY-4.0 renders; the remaining 13 models render per-model `LaptopStudioCard` elevation placeholders until official OEM photos are uploaded via `/admin` (`0007_laptop_catalog_cms.sql`).

| ID | SKU | Model | Brand | Cooling / Internals | Visual Class | Photo Status | Internals Cutaway |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `lap-thinkpad-e14-g5` | `21JK` | Lenovo ThinkPad E14 Gen 5 | Lenovo | 1 fan · 2× M.2 2242 | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (schematic) |
| `lap-latitude-5440` | `Latitude 5440` | Dell Latitude 5440 | Dell | 1 fan · 2 pipes · 8 captive screws · no dGPU | `approximate_3d` | `business.jpg` (CC-BY family) | Yes (model-specific) |
| `lap-loq-15irx9` | `83DV` | Lenovo LOQ 15IRX9 | Lenovo | 2 opposing fans · 3 pipes · metal RAM shield · 60Wh · 10 screws | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (model-specific) |
| `lap-tuf-a15-fa507nu` | `FA507NU` | ASUS TUF Gaming A15 | ASUS | 2 fans · 4 exhaust vents · 5 pipes · black RAM foil · 90Wh · 12 screws | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (model-specific) |
| `lap-msi-cyborg-15-a13vf` | `A13VF` | MSI Cyborg 15 A13VF | MSI | **1 fan** · 2 vents · 3 pipes · metal RAM shield · empty M.2 footprint · 53.5Wh · 9 screws | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (model-specific) |
| `lap-macbook-air-m3-13` | `MRXN3` | Apple MacBook Air 13" M3 | Apple | Fanless sealed chassis | `photography_only` | `thin-light.jpg` (CC-BY family) | **Disabled** |
| `lap-zenbook-14-ux3405ma` | `UX3405MA` | ASUS Zenbook 14 OLED | ASUS | Thin OLED chassis | `photography_only` | `LaptopStudioCard` (OEM pending) | **Disabled** |
| `lap-dell-precision-3581` | `Precision 3581` | Dell Precision 3581 | Dell | Dual-fan workstation layout | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (model-specific) |
| `lap-hp-250-g9` | `250 G9` | HP 250 G9 | HP | 1 fan · budget chassis | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (schematic) |
| `lap-thinkpad-t14-g2-refurb` | `T14 Gen 2 (Import)` | Lenovo ThinkPad T14 Gen 2 (Refurbished) | Lenovo | 1 fan · refurb business | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (schematic) |
| `lap-acer-nitro-v15-anv15` | `ANV15-51` | Acer Nitro V 15 | Acer | Gaming layout | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (schematic) |
| `lap-gigabyte-g5-kf` | `G5 KF` | GIGABYTE G5 KF | GIGABYTE | Dual-fan gaming | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (schematic) |
| `lap-razer-blade-14-2024` | `RZ09-0508` | Razer Blade 14 (2024) | Razer | Compact gaming/creator | `approximate_3d` | `LaptopStudioCard` (OEM pending) | Yes (schematic) |
| `lap-samsung-book4-pro-14` | `NP940XGK` | Samsung Galaxy Book4 Pro 14 | Samsung | Thin OLED creator | `photography_only` | `LaptopStudioCard` (OEM pending) | **Disabled** |
| `lap-surface-laptop-7-13` | `Surface Laptop 7 13.8"` | Microsoft Surface Laptop 7 (ARM) | Microsoft | Snapdragon ARM thin & light | `photography_only` | `LaptopStudioCard` (OEM pending) | **Disabled** |

### 3D Laptop GLB Assets Used
- `gaming` chassis variant: approximate gaming laptop GLB (CC-BY-4.0 attribution in viewer footer).
- `pro` chassis variant: approximate business/workstation laptop GLB (CC-BY-4.0 attribution in viewer footer).
- Self-hosted Draco decoder files (`apps/web/public/draco/`) decode `laptop-gaming.glb` (`KHR_draco_mesh_compression`) locally with zero external gstatic CDN requests.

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
