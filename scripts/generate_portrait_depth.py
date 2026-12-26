"""Offline Real Depth Estimation & Subject Segmentation for Emad Coder's 3D Portrait.

Uses official Depth Anything V2 Small (quantized ONNX, Apache 2.0) via onnxruntime
combined with OpenCV GrabCut + studio background removal to generate:
  - apps/web/public/images/portrait/emad-source.jpg  (512x512 RGB source copy)
  - apps/web/public/images/portrait/emad-depth.png   (512x512 real monocular depth map)
  - apps/web/public/images/portrait/emad-mask.png    (512x512 feathered foreground mask)
"""

from __future__ import annotations

import os
import urllib.request
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC_PATH = ROOT / "apps/web/public/images/emad-github-avatar.jpg"
OUT_DIR = ROOT / "apps/web/public/images/portrait"
CACHE_DIR = Path(__file__).resolve().parent / ".cache"
MODEL_PATH = CACHE_DIR / "depth-anything-v2-small-q.onnx"
MODEL_URL = (
    "https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model_quantized.onnx"
)
OUT_SIZE = 512


def download_model() -> Path:
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    if MODEL_PATH.exists() and MODEL_PATH.stat().st_size > 10_000_000:
        print(f"Using cached model: {MODEL_PATH} ({MODEL_PATH.stat().st_size / 1e6:.1f} MB)")
        return MODEL_PATH
    print(f"Downloading Depth Anything V2 Small ONNX from Hugging Face...")
    req = urllib.request.Request(MODEL_URL, headers={"User-Agent": "EmadCoder-Portfolio-Builder/1.0"})
    with urllib.request.urlopen(req, timeout=180) as resp, open(MODEL_PATH, "wb") as f:
        total = 0
        while True:
            chunk = resp.read(1024 * 1024)
            if not chunk:
                break
            f.write(chunk)
            total += len(chunk)
    print(f"Downloaded {MODEL_PATH} ({total / 1e6:.1f} MB)")
    return MODEL_PATH


def run_depth_estimation(rgb_img: np.ndarray, model_path: Path) -> np.ndarray:
    """Runs Depth Anything V2 Small ONNX inference -> normalized [0, 1] depth (1=closest)."""
    input_size = 518
    resized = cv2.resize(rgb_img, (input_size, input_size), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255.0
    mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
    std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
    norm = (resized - mean) / std
    inp = np.transpose(norm, (2, 0, 1))[None, ...]  # (1, 3, 518, 518)

    sess = ort.InferenceSession(str(model_path), providers=["CPUExecutionProvider"])
    input_name = sess.get_inputs()[0].name
    outputs = sess.run(None, {input_name: inp})
    depth = outputs[0].squeeze().astype(np.float32)

    # Resize back to OUT_SIZE x OUT_SIZE
    depth = cv2.resize(depth, (OUT_SIZE, OUT_SIZE), interpolation=cv2.INTER_CUBIC)

    # Ensure positive correlation (higher = closer to camera)
    d_min, d_max = float(np.percentile(depth, 1.5)), float(np.percentile(depth, 99.5))
    depth = np.clip((depth - d_min) / max(1e-6, d_max - d_min), 0.0, 1.0)

    # Verify center face is closer than top-left background corner; invert if needed
    h, w = depth.shape
    center_val = float(np.median(depth[int(h * 0.30) : int(h * 0.60), int(w * 0.35) : int(w * 0.65)]))
    corner_val = float(np.median(depth[: int(h * 0.12), : int(w * 0.12)]))
    if center_val < corner_val:
        depth = 1.0 - depth

    # Subtle edge-preserving bilateral smooth to prevent jagged quantization noise in 3D mesh
    depth_u8 = (depth * 255.0).astype(np.uint8)
    depth_smooth = cv2.bilateralFilter(depth_u8, d=7, sigmaColor=22, sigmaSpace=12).astype(np.float32) / 255.0
    return depth_smooth


def build_subject_mask(rgb_img: np.ndarray, depth: np.ndarray) -> np.ndarray:
    """Combines Depth Anything V2 relief + OpenCV GrabCut + studio wall removal."""
    bgr = cv2.cvtColor(rgb_img, cv2.COLOR_RGB2BGR)
    h, w = bgr.shape[:2]

    # Seed GrabCut trimap using depth percentiles and obvious studio background borders
    gc_mask = np.full((h, w), cv2.GC_PR_BGD, dtype=np.uint8)
    # Outer top & side wall borders are definitely background
    gc_mask[: int(h * 0.04), :] = cv2.GC_BGD
    gc_mask[:, : int(w * 0.03)] = cv2.GC_BGD
    gc_mask[:, int(w * 0.97) :] = cv2.GC_BGD

    # Very far depth pixels are background
    gc_mask[depth < 0.22] = cv2.GC_BGD
    # Mid-close depth pixels inside center corridor are probable/definite foreground
    yy, xx = np.mgrid[0:h, 0:w]
    nx = (xx / w - 0.5) * 2.0
    ny = yy / h

    in_head = ((nx / 0.45) ** 2 + ((ny - 0.36) / 0.34) ** 2) < 1.0
    in_shoulders = ((nx / 0.85) ** 2 + ((ny - 0.86) / 0.38) ** 2) < 1.0
    gc_mask[(depth > 0.38) & (in_head | in_shoulders)] = cv2.GC_PR_FGD
    gc_mask[(depth > 0.52) & (((nx / 0.28) ** 2 + ((ny - 0.36) / 0.22) ** 2) < 1.0)] = cv2.GC_FGD
    # Lower center torso (dark shirt/blazer)
    gc_mask[(depth > 0.42) & (np.abs(nx) < 0.52) & (ny > 0.62)] = cv2.GC_FGD

    bgd_model = np.zeros((1, 65), np.float64)
    fgd_model = np.zeros((1, 65), np.float64)
    cv2.grabCut(bgr, gc_mask, None, bgd_model, fgd_model, 5, cv2.GC_INIT_WITH_MASK)

    fg_binary = np.where((gc_mask == cv2.GC_FGD) | (gc_mask == cv2.GC_PR_FGD), 1.0, 0.0).astype(np.float32)

    # Also drop obvious flat neutral studio wall strictly in the upper background zone
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV).astype(np.float32)
    wall_like = (hsv[:, :, 1] < 24) & (hsv[:, :, 2] > 175) & (depth < 0.46) & (ny < 0.56)
    fg_binary[wall_like] = 0.0

    # Gently fill small collar/lapel notches with morphological close
    kernel_close = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))
    fg_binary = cv2.morphologyEx(fg_binary, cv2.MORPH_CLOSE, kernel_close)

    # Keep only largest connected foreground component (Emad's bust)
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats((fg_binary > 0.5).astype(np.uint8), connectivity=8)
    if num_labels > 1:
        largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        fg_binary = (labels == largest).astype(np.float32)

    # Close tiny pinholes (e.g., bright glasses reflection) and smooth edges
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))
    fg_binary = cv2.morphologyEx(fg_binary, cv2.MORPH_CLOSE, kernel)
    mask = cv2.GaussianBlur(fg_binary, (11, 11), sigmaX=3.2)

    # Seamless organic elliptical dissolve (zero horizontal seam!)
    # Smooth bottom fade from upper chest (ny=0.64) to 0 at ny=0.96
    bottom_fade = np.clip((0.96 - ny) / 0.32, 0.0, 1.0)
    bottom_fade = bottom_fade * bottom_fade * (3.0 - 2.0 * bottom_fade)
    # Smooth lateral shoulder feathering so outer edges dissolve naturally into particles
    side_fade = np.clip((0.96 - np.abs(nx)) / 0.28, 0.0, 1.0)
    side_fade = side_fade * side_fade * (3.0 - 2.0 * side_fade)
    mask = mask * bottom_fade * side_fade

    return np.clip(mask, 0.0, 1.0)


def main() -> None:
    if not SRC_PATH.exists():
        raise FileNotFoundError(f"Missing source portrait: {SRC_PATH}")

    model_path = download_model()
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    full_img = Image.open(SRC_PATH).convert("RGB")
    fw, fh = full_img.size
    # Tight editorial crop focused strictly on head, neck, and upper shoulders
    # (excludes wide lower blazer torso so the bust sculpts naturally in 3D space)
    crop_box = (
        int(fw * 0.09),
        0,
        int(fw * 0.91),
        int(fh * 0.78),
    )
    cropped = full_img.crop(crop_box)
    pil_img = cropped.resize((OUT_SIZE, OUT_SIZE), Image.Resampling.LANCZOS)
    rgb = np.array(pil_img)

    print("Running Depth Anything V2 Small ONNX inference...")
    raw_depth = run_depth_estimation(rgb, model_path)

    print("Building GrabCut + Depth subject segmentation mask...")
    mask = build_subject_mask(rgb, raw_depth)

    # Normalize depth specifically across the foreground bust and slightly boost facial relief
    fg_vals = raw_depth[mask > 0.35]
    if fg_vals.size > 100:
        f_lo = float(np.percentile(fg_vals, 2.0))
        f_hi = float(np.percentile(fg_vals, 99.0))
        fg_depth = np.clip((raw_depth - f_lo) / max(1e-6, f_hi - f_lo), 0.0, 1.0)
        h, w = fg_depth.shape
        yy, xx = np.mgrid[0:h, 0:w]
        nx = (xx / w - 0.5) * 2.0
        ny = yy / h
        # Emphasize subtle real facial curvature (glasses/nose/chin) relative to torso plane
        face_zone = np.exp(-(((nx / 0.36) ** 2) + ((ny - 0.30) / 0.24) ** 2))
        fg_depth = np.clip(fg_depth * 0.78 + (fg_depth ** 1.15) * 0.22 + face_zone * 0.14 * fg_depth, 0.0, 1.0)
        final_depth = fg_depth * mask
    else:
        final_depth = raw_depth

    pil_img.save(OUT_DIR / "emad-source.jpg", quality=92, optimize=True)
    Image.fromarray((final_depth * 255.0).astype(np.uint8), mode="L").save(OUT_DIR / "emad-depth.png", optimize=True)
    Image.fromarray((mask * 255.0).astype(np.uint8), mode="L").save(OUT_DIR / "emad-mask.png", optimize=True)

    fg_ratio = float((mask > 0.25).mean()) * 100.0
    print(f"Saved portrait assets to {OUT_DIR} | Foreground coverage: {fg_ratio:.1f}%")
    print(f"Depth range: min={final_depth.min():.3f}, max={final_depth.max():.3f}, fg_median={np.median(final_depth[mask > 0.5]):.3f}")


if __name__ == "__main__":
    main()
