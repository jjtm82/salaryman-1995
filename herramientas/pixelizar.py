#!/usr/bin/env python3
"""
Pipeline de pixelado estilo PC-98 (16 colores, 4 bits por canal, tramado Bayer 4x4).
Uso:
  python3 herramientas/pixelizar.py entrada.png salida.png --preset fondo
  python3 herramientas/pixelizar.py entrada.png salida.png --width 640 --height 360 --magenta
"""
import argparse
import os
import sys
import numpy as np
from PIL import Image

PRESETS = {
    "fondo": (448, 280, False),
    "retrato": (96, 96, True),
    "sprite": (64, 128, True),
    "hoja": (640, 360, True),
}

BAYER_4X4 = (
    np.array(
        [
            [0, 8, 2, 10],
            [12, 4, 14, 6],
            [3, 11, 1, 9],
            [15, 7, 13, 5],
        ],
        dtype=np.float32,
    )
    / 16.0
    - 0.5
)


def crop_to_aspect(img: Image.Image, target_w: int, target_h: int) -> Image.Image:
    src_w, src_h = img.size
    target_ratio = target_w / target_h
    src_ratio = src_w / src_h
    if abs(src_ratio - target_ratio) < 1e-3:
        return img
    if src_ratio > target_ratio:
        new_w = int(round(src_h * target_ratio))
        left = (src_w - new_w) // 2
        return img.crop((left, 0, left + new_w, src_h))
    else:
        new_h = int(round(src_w / target_ratio))
        top = (src_h - new_h) // 2
        return img.crop((0, top, src_w, top + new_h))


def snap_4bit(rgb: np.ndarray) -> np.ndarray:
    """Redondea cada canal a múltiplos de 17 (4 bits por canal, paleta PC-98 de 4096 colores)."""
    return (np.round(rgb.astype(np.float32) / 17.0) * 17.0).clip(0, 255).astype(np.uint8)


def extract_magenta_mask(rgba: np.ndarray, tolerance: int) -> np.ndarray:
    """Detecta fondo magenta #FF00FF con tolerancia configurable y limpia bordes rosados."""
    rgb = rgba[:, :, :3].astype(np.int32)
    alpha = rgba[:, :, 3]
    # Distancia respecto a (255, 0, 255)
    dr = 255 - rgb[:, :, 0]
    dg = rgb[:, :, 1]
    db = 255 - rgb[:, :, 2]
    dist = np.sqrt(dr * dr + dg * dg + db * db)
    # También detecta píxeles fuertemente magentas en bordes (R y B altos, G bajo)
    is_pink_fringe = (
        (rgb[:, :, 0] > 170)
        & (rgb[:, :, 2] > 170)
        & (rgb[:, :, 1] < 110)
        & (np.minimum(rgb[:, :, 0], rgb[:, :, 2]) - rgb[:, :, 1] > max(60, 120 - tolerance))
    )
    transparent = (alpha < 128) | (dist <= tolerance) | is_pink_fringe
    return transparent


def build_palette_16(rgb_pixels: np.ndarray, max_colors: int) -> np.ndarray:
    """Extrae hasta max_colors usando Pillow MEDIANCUT y los ajusta a 4 bits."""
    if len(rgb_pixels) == 0:
        return np.array([[0, 0, 0]], dtype=np.uint8)
    side = int(np.ceil(np.sqrt(len(rgb_pixels))))
    padded = np.zeros((side * side, 3), dtype=np.uint8)
    padded[: len(rgb_pixels)] = rgb_pixels
    tmp = Image.fromarray(padded.reshape((side, side, 3)), mode="RGB")
    q = tmp.quantize(colors=max_colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    pal_raw = np.array(q.getpalette()[: max_colors * 3], dtype=np.uint8).reshape((-1, 3))
    pal_4bit = snap_4bit(pal_raw)
    # Deduplicar colores tras el redondeo a 4 bits
    unique_colors = np.unique(pal_4bit, axis=0)
    return unique_colors[:max_colors]


def apply_dither(
    rgb: np.ndarray, palette: np.ndarray, mode: str, mask_opaque: np.ndarray
) -> np.ndarray:
    h, w, _ = rgb.shape
    out = np.zeros((h, w, 3), dtype=np.uint8)
    pal_f = palette.astype(np.float32)

    if mode == "bayer":
        tiled = np.tile(BAYER_4X4, (h // 4 + 1, w // 4 + 1))[:h, :w]
        spread = 36.0
        adjusted = rgb.astype(np.float32) + tiled[:, :, None] * spread
        adjusted = np.clip(adjusted, 0, 255)
        flat = adjusted.reshape((-1, 3))
        # Distancia euclidiana vectorizada
        dists = np.sum((flat[:, None, :] - pal_f[None, :, :]) ** 2, axis=2)
        idx = np.argmin(dists, axis=1)
        out = palette[idx].reshape((h, w, 3))
    elif mode == "fs":
        buf = rgb.astype(np.float32).copy()
        for y in range(h):
            for x in range(w):
                if not mask_opaque[y, x]:
                    continue
                old = np.clip(buf[y, x], 0, 255)
                dists = np.sum((pal_f - old) ** 2, axis=1)
                new = pal_f[np.argmin(dists)]
                out[y, x] = new.astype(np.uint8)
                err = old - new
                if x + 1 < w and mask_opaque[y, x + 1]:
                    buf[y, x + 1] += err * (7.0 / 16.0)
                if y + 1 < h:
                    if x - 1 >= 0 and mask_opaque[y + 1, x - 1]:
                        buf[y + 1, x - 1] += err * (3.0 / 16.0)
                    if mask_opaque[y + 1, x]:
                        buf[y + 1, x] += err * (5.0 / 16.0)
                    if x + 1 < w and mask_opaque[y + 1, x + 1]:
                        buf[y + 1, x + 1] += err * (1.0 / 16.0)
    else:  # none
        flat = rgb.astype(np.float32).reshape((-1, 3))
        dists = np.sum((flat[:, None, :] - pal_f[None, :, :]) ** 2, axis=2)
        idx = np.argmin(dists, axis=1)
        out = palette[idx].reshape((h, w, 3))

    return out


def process_image(
    input_path: str,
    output_path: str,
    width: int,
    height: int,
    use_magenta: bool,
    tolerance: int,
    dither: str,
    resample_name: str,
):
    img = Image.open(input_path).convert("RGBA")
    img = crop_to_aspect(img, width, height)

    resample_filter = (
        Image.Resampling.BOX if resample_name == "box" else Image.Resampling.LANCZOS
    )
    img = img.resize((width, height), resample=resample_filter)
    rgba = np.array(img, dtype=np.uint8)

    if use_magenta:
        transparent = extract_magenta_mask(rgba, tolerance)
    else:
        transparent = rgba[:, :, 3] < 128

    mask_opaque = ~transparent
    opaque_rgb = rgba[:, :, :3][mask_opaque]

    max_colors = 15 if np.any(transparent) else 16
    palette = build_palette_16(opaque_rgb, max_colors=max_colors)
    quantized_rgb = apply_dither(rgba[:, :, :3], palette, dither, mask_opaque)

    if np.any(transparent):
        out_rgba = np.zeros((height, width, 4), dtype=np.uint8)
        out_rgba[:, :, :3] = quantized_rgb
        out_rgba[:, :, 3] = np.where(mask_opaque, 255, 0)
        # Cuantizar a PNG indexado con transparencia (máximo 16 colores)
        pal_img = Image.fromarray(out_rgba, mode="RGBA").quantize(
            colors=16, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE
        )
        os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)
        pal_img.save(output_path, format="PNG", optimize=True)
    else:
        out_img = Image.fromarray(quantized_rgb, mode="RGB").quantize(
            colors=16, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE
        )
        os.makedirs(os.path.dirname(output_path) or ".", exist_ok=True)
        out_img.save(output_path, format="PNG", optimize=True)

    # Verificar salida
    check = Image.open(output_path)
    colors_used = len(check.getcolors(maxcolors=256) or [])
    size_kb = os.path.getsize(output_path) / 1024.0
    print(f"[pixelizar] {output_path}: {check.size[0]}x{check.size[1]}, {colors_used} colores, {size_kb:.2f} KB")
    if colors_used > 16:
        print(f"ADVERTENCIA: {output_path} tiene {colors_used} colores (> 16)", file=sys.stderr)


def main():
    parser = argparse.ArgumentParser(description="Pipeline de pixelado PC-98 (16 colores).")
    parser.add_argument("input", help="Imagen de entrada (arte/crudo/...)")
    parser.add_argument("output", help="Imagen PNG de salida (src/assets/img/...)")
    parser.add_argument("--preset", choices=PRESETS.keys(), help="fondo, retrato, sprite, hoja")
    parser.add_argument("--width", type=int, help="Ancho objetivo")
    parser.add_argument("--height", type=int, help="Alto objetivo")
    parser.add_argument("--magenta", action="store_true", help="Convertir fondo #FF00FF en transparencia")
    parser.add_argument("--tolerance", type=int, default=42, help="Tolerancia magenta (por defecto 42)")
    parser.add_argument("--dither", choices=["bayer", "fs", "none"], default="bayer")
    parser.add_argument("--filter", choices=["box", "lanczos"], default="lanczos")
    args = parser.parse_args()

    if args.preset:
        w, h, mag = PRESETS[args.preset]
    else:
        w, h, mag = args.width or 448, args.height or 280, args.magenta

    if args.magenta:
        mag = True

    process_image(
        args.input,
        args.output,
        w,
        h,
        mag,
        args.tolerance,
        args.dither,
        args.filter,
    )


if __name__ == "__main__":
    main()
