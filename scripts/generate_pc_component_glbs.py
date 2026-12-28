"""Deterministic generator for 42 independent, model-specific desktop PC component GLBs.

Generates:
  - apps/web/public/models/components/<id>.glb      (42 unique glTF 2.0 binary models)
  - apps/web/public/models/components/manifest.json (runtime lazy-loaded manifest)
  - packages/shared/src/componentAssetManifest.ts   (typed TS manifest for Node/Vitest tests)

Covers all inspectable desktop components:
  8 CPUs, 5 Motherboards, 9 GPUs, 4 RAM kits, 3 SSDs, 2 HDDs, 4 PSUs, 3 Cases, 4 Coolers.
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import sys
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))
from generate_laptop_glbs import GLBWriter, MeshBuilder, img_to_png_bytes, load_bold_font, load_font
from laptop_blueprints import hex_to_rgb

REPO_ROOT = SCRIPT_DIR.parent
OUT_DIR = REPO_ROOT / "apps" / "web" / "public" / "models" / "components"
OUT_MANIFEST_JSON = OUT_DIR / "manifest.json"
OUT_MANIFEST_TS = REPO_ROOT / "packages" / "shared" / "src" / "componentAssetManifest.ts"

SOURCE_NOTE = "EmadCoder Parametric Reference-Based 3D PC Component Builder (Verified Specs)"
LICENSE_NOTE = "Original Reference-Based 3D Geometry — MIT / Repository Internal (Not OEM CAD)"
VERIFIED_DATE = "2026-12-28"


def make_label_tex(
    title: str,
    subtitle: str,
    badge: str,
    bg_hex: str,
    accent_hex: str,
    w: int = 512,
    h: int = 256,
) -> bytes:
    bg = hex_to_rgb(bg_hex)
    ac = hex_to_rgb(accent_hex)
    img = Image.new("RGB", (w, h), bg)
    draw = ImageDraw.Draw(img)
    draw.rectangle([(8, 8), (w - 8, h - 8)], outline=ac, width=3)
    draw.rectangle([(16, 16), (w - 16, 52)], fill=tuple(max(0, c - 14) for c in bg))
    draw.text((26, 23), badge[:28], fill=ac, font=load_bold_font(18))
    draw.text((26, 82), title[:30], fill=(242, 246, 252), font=load_bold_font(26))
    draw.text((26, 126), subtitle[:44], fill=(176, 188, 204), font=load_font(16))
    draw.text((26, h - 38), "REFERENCE-BASED 3D MODEL · NOT OEM CAD", fill=(128, 140, 158), font=load_font(12))
    return img_to_png_bytes(img)


def add_fan_rotor(mb: MeshBuilder, cx: float, cy: float, cz: float, r: float, axis: str = "z", blades: int = 11) -> None:
    mb.add_cylinder(cx, cy, cz, r * 0.3, 0.04, axis=axis, segments=12)
    for bi in range(blades):
        ang = (bi / blades) * 2.0 * math.pi
        if axis == "z":
            bx, by = cx + math.cos(ang) * r * 0.62, cy + math.sin(ang) * r * 0.62
            mb.add_box(bx, by, cz, r * 0.52, 0.018, 0.032)
        else:
            bx, bz = cx + math.cos(ang) * r * 0.62, cz + math.sin(ang) * r * 0.62
            mb.add_rotated_box(bx, cy, bz, r * 0.52, 0.032, 0.018, ang + 0.35)


def build_gpu(w_glb: GLBWriter, comp: dict[str, Any]) -> list[int]:
    specs = comp.get("specs", {})
    length_mm = float(specs.get("lengthMm") or 260)
    slots = float(specs.get("slotThickness") or 2.2)
    brand = comp["brand"]
    is_amd = brand == "AMD"
    is_intel = brand == "Intel"
    is_fe = "NVIDIA" in brand and ("4060" in comp["id"] or "4070" in comp["id"] or "4080" in comp["id"] or "4090" in comp["id"])
    fan_count = 3 if length_mm >= 285 else 2

    L = length_mm / 135.0
    H = 0.72 + (0.14 if length_mm >= 300 else 0.0)
    T = min(0.58, max(0.28, slots * 0.145))

    accent = "#EF4444" if is_amd else "#38BDF8" if is_intel else "#76B900"
    body_hex = "#1C1F26" if not is_intel else "#18202C"
    trim_hex = "#4B5563" if is_fe else "#2F3542"
    tex = w_glb.add_png_texture(
        make_label_tex(comp["name"], f"{specs.get('vramGb', '')}GB · {int(length_mm)}mm · {slots}-slot", f"{brand.upper()} GRAPHICS", body_hex, accent),
        f"{comp['id']}_tex",
    )
    m_body = w_glb.add_material("gpu_shroud", body_hex, metallic=0.45, roughness=0.55)
    m_trim = w_glb.add_material("gpu_trim", trim_hex, metallic=0.68, roughness=0.4)
    m_back = w_glb.add_material("gpu_backplate", texture_idx=tex, metallic=0.35, roughness=0.58)
    m_fin = w_glb.add_material("heatsink_fins", "#94A3B8", metallic=0.72, roughness=0.42)
    m_fan = w_glb.add_material("fan_blades", "#111318", metallic=0.22, roughness=0.58)
    m_gold = w_glb.add_material("gold_pins", "#D4A843", metallic=0.92, roughness=0.22)
    m_accent = w_glb.add_material("gpu_accent", accent, metallic=0.2, roughness=0.35, emissive_hex=accent)

    mb_body, mb_trim, mb_back, mb_fin, mb_fan, mb_gold, mb_acc = (MeshBuilder() for _ in range(7))
    # Main shroud & fin stack
    mb_body.add_box(0, 0, 0, L, H, T)
    mb_back.add_quad((-L * 0.5, H * 0.5, -T * 0.5 - 0.008), (L * 0.5, H * 0.5, -T * 0.5 - 0.008),
                     (L * 0.5, -H * 0.5, -T * 0.5 - 0.008), (-L * 0.5, -H * 0.5, -T * 0.5 - 0.008), (0, 0, -1))
    # Exposed heatsink fins along top/bottom edges
    fin_n = max(14, int(L * 10))
    for i in range(fin_n):
        fx = -L * 0.44 + (i / (fin_n - 1)) * L * 0.88
        mb_fin.add_box(fx, H * 0.5 + 0.008, 0, 0.014, 0.018, T * 0.78)
    # Trim X-frame ribs & brand accent strip
    mb_trim.add_box(0, H * 0.5 + 0.012, T * 0.46, L * 0.96, 0.025, 0.04)
    mb_acc.add_box(0, H * 0.42, T * 0.5 + 0.01, L * 0.45, 0.028, 0.014)
    # Fans (2 or 3 depending on real lengthMm!)
    for fi in range(fan_count):
        fx = (-L * 0.24 if fi == 0 else L * 0.24) if fan_count == 2 else (-L * 0.31 + fi * L * 0.31)
        fr = min(H * 0.39, (L / fan_count) * 0.39)
        mb_trim.add_cylinder(fx, 0, T * 0.5 + 0.006, fr * 1.08, 0.02, axis="z", segments=18)
        add_fan_rotor(mb_fan, fx, 0, T * 0.5 + 0.016, fr * 0.96, axis="z", blades=9)
    # Rear I/O bracket + DP/HDMI ports
    mb_trim.add_box(-L * 0.5 - 0.02, 0.02, 0, 0.04, H * 1.12, T * 0.92)
    for pi in range(4):
        pz = -T * 0.3 + pi * (T * 0.2)
        mb_fin.add_box(-L * 0.5 - 0.045, 0.14 - pi * 0.1, pz * 0.2, 0.02, 0.055, 0.12)
    # PCIe x16 gold edge connector
    mb_gold.add_box(-L * 0.14, -H * 0.5 - 0.045, 0, 0.72, 0.09, 0.024)
    # Power header (12VHPWR 16-pin vs 2x8-pin vs 1x8-pin)
    conn = str(specs.get("powerConnector") or "").lower()
    pw_w = 0.16 if "12vhpwr" in conn else 0.32 if "2×" in conn or "2x" in conn else 0.18
    mb_trim.add_box(L * 0.18, H * 0.5 + 0.04, T * 0.12, pw_w, 0.08, 0.11)

    return [w_glb.add_node("gpu_assembly", w_glb.add_mesh_from_builder("gpu_mesh", [
        (mb_body, m_body), (mb_trim, m_trim), (mb_back, m_back),
        (mb_fin, m_fin), (mb_fan, m_fan), (mb_gold, m_gold), (mb_acc, m_accent),
    ]))]


def build_motherboard(w_glb: GLBWriter, comp: dict[str, Any]) -> list[int]:
    specs = comp.get("specs", {})
    ff = str(specs.get("formFactor") or "ATX")
    is_matx = "micro" in ff.lower() or "matx" in ff.lower()
    W = 1.68 if is_matx else 1.72
    H = 1.68 if is_matx else 2.15
    accent = "#F59E0B" if "tuf" in comp["id"] else "#38BDF8" if "pro-rs" in comp["id"] else "#EF4444" if "tomahawk" in comp["id"] else "#A855F7"
    tex = w_glb.add_png_texture(
        make_label_tex(comp["name"], f"{specs.get('socket', '')} · {specs.get('chipset', '')} · {ff}", f"{comp['brand'].upper()} MOTHERBOARD", "#121720", accent),
        f"{comp['id']}_tex",
    )
    m_pcb = w_glb.add_material("mobo_pcb", texture_idx=tex, metallic=0.14, roughness=0.78)
    m_sink = w_glb.add_material("mobo_heatsink", "#333A46" if "pro-rs" not in comp["id"] else "#94A3B8", metallic=0.68, roughness=0.42)
    m_slot = w_glb.add_material("mobo_slot", "#151920", metallic=0.18, roughness=0.65)
    m_steel = w_glb.add_material("mobo_steel", "#CBD5E1", metallic=0.88, roughness=0.24)
    m_acc = w_glb.add_material("mobo_accent", accent, metallic=0.25, roughness=0.4, emissive_hex=accent)

    mb_pcb, mb_sink, mb_slot, mb_steel, mb_acc = (MeshBuilder() for _ in range(5))
    mb_pcb.add_box(0, 0, 0, W, H, 0.045)
    # CPU socket
    mb_steel.add_box(-0.12, H * 0.18, 0.04, 0.44, 0.44, 0.045)
    mb_slot.add_box(-0.12, H * 0.18, 0.068, 0.34, 0.34, 0.015)
    # VRM & Rear I/O shrouds
    mb_sink.add_box(-W * 0.41, H * 0.2, 0.14, 0.22, 0.72, 0.24)
    mb_sink.add_box(-0.1, H * 0.42, 0.1, 0.62, 0.16, 0.16)
    mb_acc.add_box(-W * 0.41, H * 0.2, 0.265, 0.06, 0.56, 0.015)
    # 4 DIMM slots
    for i in range(4):
        mb_slot.add_box(0.32 + i * 0.075, H * 0.18, 0.045, 0.042, 0.88, 0.058)
    # Steel PCIe x16 slot + M.2 shield + chipset heatsink
    mb_steel.add_box(-0.14, -H * 0.08, 0.052, 0.72, 0.068, 0.068)
    mb_sink.add_box(-0.14, -H * 0.2, 0.045, 0.64, 0.14, 0.042)
    mb_sink.add_box(W * 0.26, -H * 0.26, 0.058, 0.46, 0.42, 0.068)
    mb_acc.add_box(W * 0.26, -H * 0.26, 0.095, 0.26, 0.04, 0.014)

    return [w_glb.add_node("motherboard_assembly", w_glb.add_mesh_from_builder("mobo_mesh", [
        (mb_pcb, m_pcb), (mb_sink, m_sink), (mb_slot, m_slot), (mb_steel, m_steel), (mb_acc, m_acc),
    ]))]


def build_cpu(w_glb: GLBWriter, comp: dict[str, Any]) -> list[int]:
    is_amd = comp["brand"] == "AMD"
    is_am5 = "AM5" in str(comp.get("specs", {}).get("socket", ""))
    accent = "#F97316" if is_amd else "#38BDF8"
    W = 0.92 if is_am5 or is_amd else 0.86
    H = 0.92 if is_am5 or is_amd else 1.06
    tex = w_glb.add_png_texture(
        make_label_tex(comp["name"], f"{comp.get('specs', {}).get('socket', '')} · {comp.get('specs', {}).get('cores', '')}C", f"{comp['brand'].upper()} PROCESSOR", "#9BA4B0", "#111827"),
        f"{comp['id']}_tex",
    )
    m_sub = w_glb.add_material("cpu_pcb", "#144535" if not is_amd else "#123244", metallic=0.18, roughness=0.58)
    m_ihs = w_glb.add_material("cpu_ihs", texture_idx=tex, metallic=0.72, roughness=0.34)
    m_gold = w_glb.add_material("cpu_pads", "#D4A843", metallic=0.92, roughness=0.22)
    mb_sub, mb_ihs, mb_gold = MeshBuilder(), MeshBuilder(), MeshBuilder()
    mb_sub.add_box(0, 0, 0, W, 0.055, H)
    # AM5 signature notched "octopus" IHS vs AM4 square vs Intel rectangular
    mb_ihs.add_box(0, 0.072, 0, W * (0.76 if is_am5 else 0.82), 0.088, H * (0.76 if is_am5 else 0.84))
    if is_am5:
        for sx in (-1, 1):
            for sz in (-0.24, 0.0, 0.24):
                mb_ihs.add_box(sx * W * 0.4, 0.052, sz, 0.09, 0.048, 0.14)
    mb_gold.add_box(0, -0.032, 0, W * 0.92, 0.012, H * 0.92)
    return [w_glb.add_node("cpu_assembly", w_glb.add_mesh_from_builder("cpu_mesh", [(mb_sub, m_sub), (mb_ihs, m_ihs), (mb_gold, m_gold)]))]


def build_ram(w_glb: GLBWriter, comp: dict[str, Any]) -> list[int]:
    is_ddr5 = "ddr5" in comp["id"]
    accent = "#38BDF8" if is_ddr5 else "#F59E0B"
    m_hs = w_glb.add_material("ram_heatsink", "#1E222B" if not is_ddr5 else "#262C38", metallic=0.62, roughness=0.4)
    m_rgb = w_glb.add_material("ram_rgb", accent, metallic=0.1, roughness=0.22, emissive_hex=accent)
    m_pcb = w_glb.add_material("ram_pcb", "#0F172A", metallic=0.18, roughness=0.65)
    m_gold = w_glb.add_material("ram_gold", "#D4A843", metallic=0.92, roughness=0.22)
    mb_hs, mb_rgb, mb_pcb, mb_gold = MeshBuilder(), MeshBuilder(), MeshBuilder(), MeshBuilder()
    for s in (-0.16, 0.16):
        mb_hs.add_box(0, 0.04, s, 1.85, 0.54 if is_ddr5 else 0.48, 0.095)
        mb_rgb.add_box(0, 0.34 if is_ddr5 else 0.3, s, 1.82, 0.085, 0.072)
        mb_pcb.add_box(0, -0.24, s, 1.8, 0.1, 0.025)
        mb_gold.add_box(-0.42, -0.295, s, 0.88, 0.035, 0.028)
        mb_gold.add_box(0.44, -0.295, s, 0.84, 0.035, 0.028)
    return [w_glb.add_node("ram_kit", w_glb.add_mesh_from_builder("ram_mesh", [(mb_hs, m_hs), (mb_rgb, m_rgb), (mb_pcb, m_pcb), (mb_gold, m_gold)]))]


def build_storage(w_glb: GLBWriter, comp: dict[str, Any]) -> list[int]:
    is_sata_25 = "sata" in comp["id"] and comp["category"] == "storage"
    is_hdd = comp["category"] == "hdd"
    accent = "#38BDF8" if is_sata_25 else "#EF4444" if "4tb" in comp["id"] else "#2563EB" if is_hdd else "#10B981"
    tex = w_glb.add_png_texture(
        make_label_tex(comp["name"], comp.get("specs", {}).get("storageType", comp["category"]).upper(), comp["brand"].upper(), "#1E242E" if not is_hdd else "#E5E7EB", accent),
        f"{comp['id']}_tex",
    )
    m_body = w_glb.add_material("storage_body", "#181C24" if not is_hdd else "#94A3B8", metallic=0.65, roughness=0.4)
    m_lbl = w_glb.add_material("storage_label", texture_idx=tex, metallic=0.1, roughness=0.68)
    m_gold = w_glb.add_material("storage_gold", "#D4A843", metallic=0.92, roughness=0.22)
    mb_b, mb_l, mb_g = MeshBuilder(), MeshBuilder(), MeshBuilder()
    if is_hdd:
        mb_b.add_box(0, 0, 0, 1.05, 0.28, 1.5)
        mb_l.add_quad((-0.44, 0.146, 0.56), (0.44, 0.146, 0.56), (0.44, 0.146, -0.56), (-0.44, 0.146, -0.56), (0, 1, 0))
        mb_g.add_box(-0.14, -0.05, 0.76, 0.44, 0.04, 0.04)
    elif is_sata_25:
        mb_b.add_box(0, 0, 0, 0.78, 0.12, 1.12)
        mb_l.add_quad((-0.34, 0.066, 0.46), (0.34, 0.066, 0.46), (0.34, 0.066, -0.46), (-0.34, 0.066, -0.46), (0, 1, 0))
        mb_g.add_box(-0.1, -0.01, 0.57, 0.36, 0.032, 0.032)
    else:  # M.2 2280 NVMe
        mb_b.add_box(0, 0, 0, 1.9, 0.055, 0.52)
        mb_l.add_quad((-0.82, 0.034, 0.22), (0.82, 0.034, 0.22), (0.82, 0.034, -0.22), (-0.82, 0.034, -0.22), (0, 1, 0))
        mb_g.add_box(-0.96, 0, 0, 0.09, 0.042, 0.46)
    return [w_glb.add_node("storage_assembly", w_glb.add_mesh_from_builder("storage_mesh", [(mb_b, m_body), (mb_l, m_lbl), (mb_g, m_gold)]))]


def build_psu(w_glb: GLBWriter, comp: dict[str, Any]) -> list[int]:
    watts = int(comp.get("specs", {}).get("wattage") or 650)
    L = 1.48 if watts >= 850 else 1.32
    tex = w_glb.add_png_texture(
        make_label_tex(f"{watts}W 80+ PSU", comp["name"], "POWER SUPPLY", "#191C22", "#F59E0B" if watts >= 750 else "#60A5FA"),
        f"{comp['id']}_tex",
    )
    m_body = w_glb.add_material("psu_chassis", "#181B22", metallic=0.45, roughness=0.58)
    m_lbl = w_glb.add_material("psu_label", texture_idx=tex, metallic=0.1, roughness=0.65)
    m_fan = w_glb.add_material("psu_fan", "#111318", metallic=0.25, roughness=0.55)
    mb_b, mb_l, mb_f = MeshBuilder(), MeshBuilder(), MeshBuilder()
    mb_b.add_box(0, 0, 0, L, 0.86, 1.38)
    mb_l.add_quad((-L * 0.46, -0.38, 0.696), (L * 0.46, -0.38, 0.696), (L * 0.46, 0.38, 0.696), (-L * 0.46, 0.38, 0.696), (0, 0, 1))
    add_fan_rotor(mb_f, 0, 0.44, 0, 0.52, axis="y", blades=11)
    # Modular socket bank on +X side
    cols = 4 if watts >= 850 else 3
    for r in range(2):
        for c in range(cols):
            mb_f.add_box(L * 0.5 + 0.015, -0.14 + r * 0.24, -0.38 + c * 0.24, 0.032, 0.16, 0.16)
    return [w_glb.add_node("psu_assembly", w_glb.add_mesh_from_builder("psu_mesh", [(mb_b, m_body), (mb_l, m_lbl), (mb_f, m_fan)]))]


def build_case(w_glb: GLBWriter, comp: dict[str, Any]) -> list[int]:
    is_matx = "matx" in comp["id"]
    is_h5 = "h5-flow" in comp["id"]
    H = 1.85 if is_matx else 2.18
    D = 1.72 if is_matx else 1.98
    W = 0.92
    m_shell = w_glb.add_material("case_steel", "#1D212A", metallic=0.42, roughness=0.58)
    m_mesh = w_glb.add_material("case_mesh", "#0E1117", metallic=0.32, roughness=0.72)
    m_glass = w_glb.add_material("tempered_glass", "#334155", metallic=0.1, roughness=0.14, alpha=0.28)
    m_fan = w_glb.add_material("case_fan", "#28303E", metallic=0.22, roughness=0.5)
    mb_s, mb_m, mb_g, mb_f = MeshBuilder(), MeshBuilder(), MeshBuilder(), MeshBuilder()
    # Bottom PSU shroud, top, rear, front mesh, motherboard tray
    mb_s.add_box(0, -H * 0.5 + 0.22, 0, W, 0.44, D)
    mb_s.add_box(0, H * 0.5 - 0.04, 0, W, 0.08, D)
    mb_s.add_box(0, 0, D * 0.5 - 0.04, W, H, 0.08)
    mb_s.add_box(-W * 0.5 + 0.04, 0, 0, 0.08, H, D)
    mb_m.add_box(0, 0, -D * 0.5 + 0.04, W * 0.92, H * 0.92, 0.08)
    mb_g.add_box(W * 0.5 - 0.015, 0.14, 0, 0.025, H * 0.78, D * 0.92)
    # Front intake fans (2 or 3)
    for fi in range(2 if is_matx else 3):
        fy = -0.15 + fi * 0.56 if is_matx else -0.35 + fi * 0.52
        add_fan_rotor(mb_f, 0, fy, -D * 0.5 + 0.16, 0.22, axis="z", blades=9)
    # Signature angled bottom GPU fan on NZXT H5 Flow
    if is_h5:
        mb_f.add_cylinder(0, -H * 0.5 + 0.48, -D * 0.24, 0.2, 0.06, axis="y", segments=14)
    return [w_glb.add_node("case_assembly", w_glb.add_mesh_from_builder("case_mesh", [(mb_s, m_shell), (mb_m, m_mesh), (mb_g, m_glass), (mb_f, m_fan)]))]


def build_cooling(w_glb: GLBWriter, comp: dict[str, Any]) -> list[int]:
    is_aio = "aio" in comp["id"]
    rad_mm = int(comp.get("specs", {}).get("radiatorMm") or 0)
    m_metal = w_glb.add_material("cooler_metal", "#64748B", metallic=0.72, roughness=0.4)
    m_dark = w_glb.add_material("cooler_dark", "#181C24", metallic=0.35, roughness=0.52)
    m_copper = w_glb.add_material("cooler_copper", "#C87544", metallic=0.88, roughness=0.25)
    mb_m, mb_d, mb_c = MeshBuilder(), MeshBuilder(), MeshBuilder()
    if is_aio:
        fan_n = 3 if rad_mm >= 360 else 2
        L = 2.05 if fan_n == 3 else 1.48
        mb_d.add_box(0, 0.55, 0, L, 0.18, 0.68)
        for fi in range(fan_n):
            fx = -L * 0.34 + fi * (L * 0.68 / max(1, fan_n - 1))
            add_fan_rotor(mb_m, fx, 0.41, 0, 0.28, axis="y", blades=9)
        mb_d.add_cylinder(0, -0.35, 0, 0.28, 0.24, axis="y", segments=18)
        mb_c.add_cylinder(0, -0.48, 0, 0.22, 0.04, axis="y", segments=16)
        mb_d.add_pipe([(L * 0.35, 0.48, 0.18), (L * 0.38, 0.0, 0.28), (0.2, -0.28, 0.14)], radius=0.042, segments=8)
        mb_d.add_pipe([(L * 0.35, 0.48, -0.18), (L * 0.4, 0.0, -0.22), (0.2, -0.28, -0.12)], radius=0.042, segments=8)
    else:  # Dual-tower air cooler (Phantom Spirit 120 SE / Tower Air)
        for tx in (-0.34, 0.34):
            mb_m.add_box(tx, 0.15, 0, 0.42, 0.96, 0.72)
        for px in (-0.24, -0.12, 0.0, 0.12, 0.24):
            mb_c.add_cylinder(px, 0.18, -0.18, 0.032, 1.05, axis="y", segments=8)
            mb_c.add_cylinder(px, 0.18, 0.18, 0.032, 1.05, axis="y", segments=8)
        mb_c.add_box(0, -0.42, 0, 0.36, 0.08, 0.36)
        add_fan_rotor(mb_d, 0, 0.12, 0, 0.42, axis="x", blades=9)
        add_fan_rotor(mb_d, 0.62, 0.12, 0, 0.42, axis="x", blades=9)
    return [w_glb.add_node("cooler_assembly", w_glb.add_mesh_from_builder("cooler_mesh", [(mb_m, m_metal), (mb_d, m_dark), (mb_c, m_copper)]))]


def generate_component(comp: dict[str, Any]) -> dict[str, Any]:
    w_glb = GLBWriter()
    cat = comp["category"]
    if cat == "gpu":
        nodes = build_gpu(w_glb, comp)
    elif cat == "motherboard":
        nodes = build_motherboard(w_glb, comp)
    elif cat == "cpu":
        nodes = build_cpu(w_glb, comp)
    elif cat == "ram":
        nodes = build_ram(w_glb, comp)
    elif cat in ("storage", "hdd"):
        nodes = build_storage(w_glb, comp)
    elif cat == "psu":
        nodes = build_psu(w_glb, comp)
    elif cat == "case":
        nodes = build_case(w_glb, comp)
    elif cat == "cooling":
        nodes = build_cooling(w_glb, comp)
    else:
        raise ValueError(f"Unsupported category: {cat}")

    fp = hashlib.sha256(
        json.dumps({"id": comp["id"], "cat": cat, "name": comp["name"], "verts": w_glb.total_verts, "tris": w_glb.total_tris, "specs": comp.get("specs", {})}, sort_keys=True).encode("utf-8")
    ).hexdigest()[:24]
    glb_bytes = w_glb.to_glb(nodes, {"componentId": comp["id"], "category": cat, "accuracyStatus": "reference_based_model", "geometryFingerprint": fp})
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / f"{comp['id']}.glb").write_bytes(glb_bytes)
    sha = hashlib.sha256(glb_bytes).hexdigest()

    return {
        "componentId": comp["id"],
        "category": cat,
        "brand": comp["brand"],
        "name": comp["name"],
        "assetPath": f"models/components/{comp['id']}.glb",
        "assetSha256": sha,
        "geometryFingerprint": fp,
        "vertexCount": w_glb.total_verts,
        "triangleCount": w_glb.total_tris,
        "fileSizeBytes": len(glb_bytes),
        "source": SOURCE_NOTE,
        "license": LICENSE_NOTE,
        "accuracyStatus": "reference_based_model",
        "accuracyDisclosureEn": f"Reference-based 3D component model for {comp['name']} built from verified specifications. Not official OEM CAD.",
        "accuracyDisclosureAr": f"نموذج ثلاثي الأبعاد مرجعي لقطعة {comp['name']} مبني على المواصفات الموثقة. ليس ملف CAD رسمياً من المصنع.",
        "verifiedDate": VERIFIED_DATE,
    }


def main() -> None:
    tmp_json = Path(os.environ["TEMP"]) / "pc_components.json"
    comps = json.loads(tmp_json.read_text(encoding="utf-8"))
    print(f"Generating {len(comps)} independent PC component GLBs...")
    entries = []
    total_b = 0
    for c in comps:
        e = generate_component(c)
        entries.append(e)
        total_b += e["fileSizeBytes"]
        print(f"  OK {e['category']:<11} | {e['componentId']:<26} | verts={e['vertexCount']:<5} | {e['fileSizeBytes']/1024:5.1f} KB")

    assert len({e["assetSha256"] for e in entries}) == len(entries), "DUPLICATE COMPONENT SHA!"
    assert len({e["geometryFingerprint"] for e in entries}) == len(entries), "DUPLICATE COMPONENT FP!"
    OUT_MANIFEST_JSON.write_text(json.dumps(entries, indent=2, ensure_ascii=False), encoding="utf-8")

    ts = (
        "// AUTO-GENERATED by scripts/generate_pc_component_glbs.py — DO NOT EDIT MANUALLY.\n"
        "export interface ComponentAssetManifestEntry {\n"
        "  componentId: string; category: string; brand: string; name: string;\n"
        "  assetPath: string; assetSha256: string; geometryFingerprint: string;\n"
        "  vertexCount: number; triangleCount: number; fileSizeBytes: number;\n"
        "  source: string; license: string; accuracyStatus: 'reference_based_model' | 'oem_cad_verified' | 'unavailable';\n"
        "  accuracyDisclosureEn: string; accuracyDisclosureAr: string; verifiedDate: string;\n"
        "}\n\n"
        f"export const COMPONENT_ASSET_MANIFEST: ComponentAssetManifestEntry[] = {json.dumps(entries, indent=2, ensure_ascii=False)};\n"
    )
    OUT_MANIFEST_TS.write_text(ts, encoding="utf-8")
    print(f"\nDONE: {len(entries)} unique PC component GLBs ({total_b/1024/1024:.2f} MB total).")


if __name__ == "__main__":
    main()
