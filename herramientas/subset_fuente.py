#!/usr/bin/env python3
"""
Genera el subconjunto WOFF2 de DotGothic16 para Salaryman '95.
Reúne todos los caracteres de src/data/*.js + ASCII + español + símbolos UI.
"""
import glob
import os
import sys
import urllib.request
from fontTools.subset import main as pyftsubset_main

FONT_URL = "https://github.com/google/fonts/raw/main/ofl/dotgothic16/DotGothic16-Regular.ttf"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TTF_PATH = os.path.join(ROOT, "herramientas", "DotGothic16-Regular.ttf")
OUT_PATH = os.path.join(ROOT, "src", "assets", "fonts", "dotgothic16-sub.woff2")


def collect_chars() -> str:
    chars = set()
    # ASCII imprimible
    for cp in range(0x20, 0x7F):
        chars.add(chr(cp))
    # Español y puntuación común
    chars.update("áéíóúüÁÉÍÓÚÜñÑ¿¡«»°¥×÷−+✓✕▶▼◀▲ōūīēāŌŪĪĒĀ")
    # Caracteres usados en src/data/*.js y src/**/*.js
    patterns = [
        os.path.join(ROOT, "src", "data", "*.js"),
        os.path.join(ROOT, "src", "**", "*.js"),
        os.path.join(ROOT, "index.html"),
    ]
    for pat in patterns:
        for path in glob.glob(pat, recursive=True):
            with open(path, "r", encoding="utf-8") as f:
                chars.update(f.read())
    return "".join(sorted(chars))


def ensure_ttf():
    if os.path.exists(TTF_PATH) and os.path.getsize(TTF_PATH) > 100_000:
        return True
    print(f"[subset_fuente] Descargando DotGothic16-Regular.ttf...")
    try:
        urllib.request.urlretrieve(FONT_URL, TTF_PATH)
        return True
    except Exception as exc:
        print(f"[subset_fuente] No se pudo descargar la fuente: {exc}", file=sys.stderr)
        return False


def main():
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    if not ensure_ttf():
        if os.path.exists(OUT_PATH):
            print("[subset_fuente] Usando woff2 existente.")
            return
        sys.exit(1)

    text = collect_chars()
    txt_tmp = os.path.join(ROOT, "herramientas", "_chars.tmp.txt")
    with open(txt_tmp, "w", encoding="utf-8") as f:
        f.write(text)

    try:
        pyftsubset_main(
            [
                TTF_PATH,
                f"--text-file={txt_tmp}",
                "--flavor=woff2",
                f"--output-file={OUT_PATH}",
                "--layout-features=*",
            ]
        )
    finally:
        if os.path.exists(txt_tmp):
            os.remove(txt_tmp)

    kb = os.path.getsize(OUT_PATH) / 1024.0
    print(f"[subset_fuente] {OUT_PATH}: {kb:.2f} KB ({len(text)} glifos únicos)")


if __name__ == "__main__":
    main()
