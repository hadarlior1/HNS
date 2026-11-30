"""Prepare a new presenter from one full-body image (transparent PNG or figure on black).

    python scripts/prepare-presenter.py <image>

Writes:
  public/brand/presenter.webp                 welcome screen (404 px wide)
  public/avatar/fig-0.webp, fig-1, fig-2      site still while the voice plays without a video (540x952)
  private/presenter-heygen-1080x1920.png      upload this to HeyGen as a new look (flattened on pure black)
  private/presenter-check.png                 the figure on orange: look at it before using it

Why flatten: a transparent PNG can hide colours under fully transparent pixels; HeyGen ignores the alpha
and shows them as red/white fringes around the figure. On pure black nothing hidden remains.
"""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent


def figure(src: Path) -> Image.Image:
    im = Image.open(src).convert("RGBA")
    a = np.array(im)
    alpha = a[..., 3]
    if alpha.min() == 255:  # no transparency: treat near-black connected to the border as background
        mx = a[..., :3].max(axis=2)
        dark = (mx < 18).astype(np.uint8)
        n, lab = cv2.connectedComponents(dark, connectivity=4)
        border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
        alpha = np.where(np.isin(lab, border[border != 0]), 0, 255).astype(np.uint8)
    # keep the largest figure only (drops stray specks), then pull the edge in by a pixel and soften it
    n, lab, st, _ = cv2.connectedComponentsWithStats((alpha > 40).astype(np.uint8), connectivity=8)
    k = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
    keep = cv2.dilate((lab == k).astype(np.uint8), np.ones((3, 3), np.uint8))
    alpha = cv2.GaussianBlur(cv2.erode((alpha * keep).astype(np.uint8), np.ones((3, 3), np.uint8)), (3, 3), 0)
    a[..., 3] = alpha
    x, y, w, h = st[k, 0], st[k, 1], st[k, 2], st[k, 3]
    return Image.fromarray(a).crop((max(0, x - 6), max(0, y - 6), x + w + 6, y + h + 6))


def fit(fig: Image.Image, W: int, H: int, height_share: float, bottom_pad: float, bg) -> Image.Image:
    s = min(W * 0.78 / fig.width, H * height_share / fig.height)
    f = fig.resize((round(fig.width * s), round(fig.height * s)), Image.LANCZOS)
    c = Image.new("RGBA", (W, H), bg)
    c.alpha_composite(f, ((W - f.width) // 2, H - f.height - int(H * bottom_pad)))
    return c


def main() -> None:
    fig = figure(Path(sys.argv[1]))
    (ROOT / "private").mkdir(exist_ok=True)
    fit(fig, 1080, 1920, 0.94, 0.02, (0, 0, 0, 255)).convert("RGB").save(ROOT / "private" / "presenter-heygen-1080x1920.png")
    still = fit(fig, 540, 952, 1.0, 0.0, (0, 0, 0, 0))
    for i in range(3):
        still.save(ROOT / "public" / "avatar" / f"fig-{i}.webp", "WEBP", quality=92, method=6)
    p = fig.resize((404, round(fig.height * 404 / fig.width)), Image.LANCZOS)
    p.save(ROOT / "public" / "brand" / "presenter.webp", "WEBP", quality=92, method=6)
    check = Image.new("RGBA", p.size, (230, 120, 60, 255))
    check.alpha_composite(p)
    check.convert("RGB").save(ROOT / "private" / "presenter-check.png")
    print(f"presenter.webp {p.size}; fig-*.webp 540x952; HeyGen image private/presenter-heygen-1080x1920.png")
    print(f"welcome image height is {p.height}px: set it in src/components/Welcome.tsx (width={{404}} height={{...}})")


if __name__ == "__main__":
    main()
