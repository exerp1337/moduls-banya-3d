"""
Fetch CC0 Poly Haven HDRIs, sky panoramas (composited with European treeline),
10 real scanned CC0 PBR texture sets (with neutral-luminance tintable wood/metal maps),
and real Modul S reference photos & floorplans from modulsdom-brest.by.
"""
import io
import os
import numpy as np
import requests
from PIL import Image, ImageEnhance, ImageFilter

ROOT = r"C:\Users\exerp\.gemini\antigravity\scratch\moduls-banya-3d\public"
HDRI_DIR = os.path.join(ROOT, "hdri")
BACK_DIR = os.path.join(ROOT, "textures", "backdrop")
TEX_DIR = os.path.join(ROOT, "textures")
REF_DIR = os.path.join(ROOT, "references")

for d in (HDRI_DIR, BACK_DIR, TEX_DIR, REF_DIR):
    os.makedirs(d, exist_ok=True)

HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}


def download_bytes(url: str, timeout: int = 45) -> bytes:
    r = requests.get(url, headers=HEADERS, timeout=timeout)
    r.raise_for_status()
    return r.content


def fetch_hdri_1k(asset_id: str, dest: str) -> None:
    if os.path.exists(dest) and os.path.getsize(dest) > 50_000:
        print(f"Skip existing HDRI {os.path.basename(dest)}")
        return
    meta = requests.get(f"https://api.polyhaven.com/files/{asset_id}", timeout=20).json()
    url = meta["hdri"]["1k"]["hdr"]["url"]
    print(f"Downloading 1K HDRI {asset_id} -> {os.path.basename(dest)}")
    with open(dest, "wb") as f:
        f.write(download_bytes(url))


def fetch_tonemapped(asset_id: str, size=(2048, 1024)) -> Image.Image:
    meta = requests.get(f"https://api.polyhaven.com/files/{asset_id}", timeout=20).json()
    url = meta["tonemapped"]["url"]
    print(f"Downloading tonemapped panorama {asset_id}...")
    img = Image.open(io.BytesIO(download_bytes(url))).convert("RGB")
    if img.size != size:
        img = img.resize(size, Image.Resampling.LANCZOS)
    return img


def build_sky_panoramas() -> None:
    w, h = 2048, 1024
    day_sky = fetch_tonemapped("kloofendal_48d_partly_cloudy_puresky", (w, h))
    sunset_sky = fetch_tonemapped("citrus_orchard_puresky", (w, h))
    eve_sky = fetch_tonemapped("belfast_sunset_puresky", (w, h))
    meadow = fetch_tonemapped("hausdorf_meadow", (w, h))

    meadow_summer = ImageEnhance.Color(meadow).enhance(1.30)
    meadow_summer = ImageEnhance.Contrast(meadow_summer).enhance(1.06)

    day_arr = np.asarray(day_sky, dtype=np.float32) / 255.0
    sun_arr = np.asarray(sunset_sky, dtype=np.float32) / 255.0
    eve_arr = np.asarray(eve_sky, dtype=np.float32) / 255.0
    mdw_arr = np.asarray(meadow_summer, dtype=np.float32) / 255.0

    lum = 0.299 * mdw_arr[:, :, 0] + 0.587 * mdw_arr[:, :, 1] + 0.114 * mdw_arr[:, :, 2]
    y_norm = np.linspace(0.0, 1.0, h, dtype=np.float32)[:, None]

    tree_silhouette = np.clip((0.66 - lum) / 0.20, 0.0, 1.0)
    band_window = np.clip((y_norm - 0.31) / 0.06, 0.0, 1.0)
    below_horizon = np.clip((y_norm - 0.505) / 0.035, 0.0, 1.0)
    raw_mask = np.maximum(tree_silhouette * band_window, below_horizon)

    mask_img = Image.fromarray((raw_mask * 255.0).astype(np.uint8), mode="L").filter(
        ImageFilter.GaussianBlur(radius=1.2)
    )
    mask = np.asarray(mask_img, dtype=np.float32)[..., None] / 255.0
    ground_fade = np.clip((y_norm - 0.54) / 0.12, 0.0, 1.0)[..., None]

    # 1. Day panorama
    haze_day = np.array([0.74, 0.83, 0.92], dtype=np.float32)
    treeline_day = mdw_arr * np.array([0.92, 1.06, 0.90], dtype=np.float32) * 0.74 + haze_day * 0.26
    distant_grass_day = np.array([0.36, 0.46, 0.28], dtype=np.float32)
    treeline_day = treeline_day * (1.0 - ground_fade) + distant_grass_day * ground_fade
    comp_day = np.clip(day_arr * (1.0 - mask) + treeline_day * mask, 0.0, 1.0)
    Image.fromarray((comp_day * 255.0).astype(np.uint8), mode="RGB").save(
        os.path.join(BACK_DIR, "day_sky_pano.webp"), format="WEBP", quality=88, method=6
    )

    # 2. Sunset / Golden Hour panorama
    sun_graded = (sun_arr ** 1.05) * np.array([1.08, 0.86, 0.72], dtype=np.float32)
    haze_sun = np.array([0.86, 0.62, 0.46], dtype=np.float32)
    treeline_sun = mdw_arr * np.array([0.52, 0.44, 0.36], dtype=np.float32) * 0.70 + haze_sun * 0.30
    distant_grass_sun = np.array([0.28, 0.25, 0.18], dtype=np.float32)
    treeline_sun = treeline_sun * (1.0 - ground_fade) + distant_grass_sun * ground_fade
    comp_sun = np.clip(sun_graded * (1.0 - mask) + treeline_sun * mask, 0.0, 1.0)
    Image.fromarray((comp_sun * 255.0).astype(np.uint8), mode="RGB").save(
        os.path.join(BACK_DIR, "sunset_sky_pano.webp"), format="WEBP", quality=88, method=6
    )

    # 3. Evening blue-hour panorama
    eve_graded = (eve_arr ** 1.35) * np.array([0.50, 0.55, 0.76], dtype=np.float32)
    haze_eve = np.array([0.07, 0.10, 0.18], dtype=np.float32)
    treeline_eve = mdw_arr * np.array([0.13, 0.16, 0.24], dtype=np.float32) * 0.65 + haze_eve * 0.35
    distant_grass_eve = np.array([0.04, 0.06, 0.09], dtype=np.float32)
    treeline_eve = treeline_eve * (1.0 - ground_fade) + distant_grass_eve * ground_fade
    comp_eve = np.clip(eve_graded * (1.0 - mask) + treeline_eve * mask, 0.0, 1.0)
    Image.fromarray((comp_eve * 255.0).astype(np.uint8), mode="RGB").save(
        os.path.join(BACK_DIR, "evening_sky_pano.webp"), format="WEBP", quality=88, method=6
    )
    print("Saved 3 2K sky panoramas!")


def make_neutral_tint_albedo(rgb_img: Image.Image, target_mean: float = 215.0) -> Image.Image:
    """Convert rich wood/metal albedo into a bright neutral-grey grain map preserving seams & grain contrast."""
    arr = np.asarray(rgb_img, dtype=np.float32)
    lum = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    mean = float(np.mean(lum))
    if mean < 1.0:
        mean = 128.0
    # Center contrast around 1.0 and lift to target_mean so multiplying by color hex hits true hue & brightness
    norm = lum / mean
    # Slight gentle S-curve boost on plank seams/grain
    contrasted = 1.0 + (norm - 1.0) * 1.18
    out = np.clip(contrasted * target_mean, 24.0, 250.0)
    rgb = np.stack([out, out, out], axis=-1).astype(np.uint8)
    return Image.fromarray(rgb, mode="RGB")


def fetch_pbr_set(asset_id: str, target_sub: str, size_px: int = 1024, make_neutral: bool = False) -> None:
    out_dir = os.path.join(TEX_DIR, target_sub)
    os.makedirs(out_dir, exist_ok=True)
    expected = [os.path.join(out_dir, f) for f in ("albedo.webp", "normal.webp", "roughness.webp")]
    if make_neutral:
        expected.append(os.path.join(out_dir, "albedo_neutral.webp"))
    if all(os.path.exists(p) and os.path.getsize(p) > 2000 for p in expected):
        print(f"Skip existing PBR set {target_sub}")
        return

    meta = requests.get(f"https://api.polyhaven.com/files/{asset_id}", timeout=20).json()
    mapping = {
        "Diffuse": ("albedo.webp", "RGB"),
        "nor_gl": ("normal.webp", "RGB"),
        "Rough": ("roughness.webp", "L"),
    }

    for key, (filename, mode) in mapping.items():
        node = meta.get(key, {}).get("1k", {})
        file_info = node.get("jpg") or node.get("png")
        if not file_info:
            raise RuntimeError(f"Missing {key} 1k for {asset_id}")
        url = file_info["url"]
        print(f"Downloading {asset_id} [{key}] -> {target_sub}/{filename}")
        img = Image.open(io.BytesIO(download_bytes(url))).convert(mode)
        if img.size != (size_px, size_px):
            img = img.resize((size_px, size_px), Image.Resampling.LANCZOS)
        img.save(os.path.join(out_dir, filename), format="WEBP", quality=86, method=6)

        if key == "Diffuse" and make_neutral:
            neutral = make_neutral_tint_albedo(img, target_mean=216.0)
            neutral.save(os.path.join(out_dir, "albedo_neutral.webp"), format="WEBP", quality=88, method=6)
            print(f"Synthesized {target_sub}/albedo_neutral.webp")


def fetch_moduls_references() -> None:
    refs = {
        "7068511-ext.webp": "https://modulsdom-brest.by/catalog/img-1301.webp",
        "7068511-plan.webp": "https://modulsdom-brest.by/catalog/img-1296.webp",
        "6909223-ext.webp": "https://modulsdom-brest.by/catalog/img-1302.webp",
        "6909223-plan.webp": "https://modulsdom-brest.by/catalog/img-1294.webp",
        "7724257-ext.webp": "https://modulsdom-brest.by/catalog/img-3527.webp",
        "7724257-plan.webp": "https://modulsdom-brest.by/catalog/photo-2026-09-25-16.07.15.webp",
        "7541392-ext.webp": "https://modulsdom-brest.by/catalog/img-2868.webp",
        "7541392-plan.webp": "https://modulsdom-brest.by/catalog/photo-2026-09-25-16.08.07.webp",
        "7353288-ext.webp": "https://modulsdom-brest.by/catalog/img-2874.webp",
        "7353288-plan.webp": "https://modulsdom-brest.by/catalog/photo-2026-09-25-16.08.56.webp",
        "7291485-ext.webp": "https://modulsdom-brest.by/catalog/7291485-render.webp",
        "7291485-plan.webp": "https://modulsdom-brest.by/catalog/photo-2026-09-25-16.10.31.webp",
    }
    for fname, url in refs.items():
        dest = os.path.join(REF_DIR, fname)
        if os.path.exists(dest) and os.path.getsize(dest) > 5000:
            print(f"Skip existing ref {fname}")
            continue
        print(f"Downloading Modul S ref {fname}...")
        img = Image.open(io.BytesIO(download_bytes(url))).convert("RGB")
        max_w = 960
        if img.width > max_w:
            new_h = int(img.height * (max_w / img.width))
            img = img.resize((max_w, new_h), Image.Resampling.LANCZOS)
        img.save(dest, format="WEBP", quality=84, method=6)


if __name__ == "__main__":
    fetch_hdri_1k("kloofendal_48d_partly_cloudy_puresky", os.path.join(HDRI_DIR, "day.hdr"))
    fetch_hdri_1k("citrus_orchard_puresky", os.path.join(HDRI_DIR, "sunset.hdr"))
    fetch_hdri_1k("belfast_sunset_puresky", os.path.join(HDRI_DIR, "evening.hdr"))

    build_sky_panoramas()

    fetch_pbr_set("brown_planks_04", "wood_cladding", 1024, make_neutral=True)
    fetch_pbr_set("coated_pine", "wood_interior", 1024, make_neutral=True)
    fetch_pbr_set("brown_planks_03", "wood_deck", 1024, make_neutral=False)
    fetch_pbr_set("box_profile_metal_sheet", "metal_roof", 1024, make_neutral=True)
    fetch_pbr_set("bicolour_gravel", "gravel", 1024, make_neutral=False)
    fetch_pbr_set("concrete_pavers", "pavers", 1024, make_neutral=False)
    fetch_pbr_set("leafy_grass", "lawn", 1024, make_neutral=False)
    fetch_pbr_set("grey_tiles", "tile", 1024, make_neutral=False)
    fetch_pbr_set("pine_bark", "bark", 512, make_neutral=False)
    fetch_pbr_set("rock_08", "rock", 512, make_neutral=False)

    fetch_moduls_references()
    print("ALL_ASSETS_FETCHED_OK")
