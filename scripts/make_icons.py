"""Turn the single image in img/ into the favicon set in src/icon/.

Refuses to run unless img/ holds exactly one image.
"""

import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
IN_DIR = ROOT / "img"
OUT_DIR = ROOT / "src" / "icon"
EXTS = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".tif", ".tiff"}
PNG_SIZES = [16, 32, 48, 180, 192, 512]
ICO_SIZES = [(16, 16), (32, 32), (48, 48)]


def main():
    files = sorted(
        p for p in IN_DIR.glob("*") if p.is_file() and p.suffix.lower() in EXTS
    )
    if len(files) != 1:
        names = [p.name for p in files]
        sys.exit(f"Need exactly one image in {IN_DIR}/, found {len(files)}: {names}")

    # Centre-crop to a square first, so every size keeps the same framing.
    base = ImageOps.fit(Image.open(files[0]).convert("RGBA"), (512, 512), Image.LANCZOS)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for size in PNG_SIZES:
        base.resize((size, size), Image.LANCZOS).save(OUT_DIR / f"favicon-{size}x{size}.png")
    base.save(OUT_DIR / "favicon.ico", sizes=ICO_SIZES)
    print(f"Wrote favicon set from {files[0].name} to {OUT_DIR.relative_to(ROOT)}/")


if __name__ == "__main__":
    main()
