"""Emulsion, brush edges and paper: everything tiles.

Needs numpy, scipy, opencv-python and pillow. Writes to frontend/public/print/. Run: python textures.py
"""

import numpy as np, cv2
from pathlib import Path

OUT = str(Path(__file__).resolve().parents[3] / "frontend/public/print")
from PIL import Image
from scipy.ndimage import gaussian_filter as g, gaussian_filter1d as g1

r = np.random.default_rng(5)


def n(h, w, sy, sx, seed):
    z = np.random.default_rng(seed).standard_normal((h, w))
    z = g(z, (sy, sx), mode="wrap")
    return (z - z.mean()) / z.std()


def rgba(p, L, A, q=60):
    o = np.zeros(L.shape + (4,), np.uint8)
    o[..., :3] = L[..., None]
    o[..., 3] = np.clip(A, 0, 255)
    cv2.imwrite(p, o, [cv2.IMWRITE_WEBP_QUALITY, q])


O = OUT + "/"


def tint(p, z, up, dn, au, ad, q):
    """z lifts toward `up` or sinks toward `dn`; alpha kept to a few levels so the file stays small."""
    A = np.where(z > 0, au, ad) * np.abs(z)
    A = np.clip(A, 0, 255)
    o = np.zeros(z.shape + (4,), np.uint8)
    o[..., :3] = np.where((z > 0)[..., None], up[::-1], dn[::-1])
    o[..., 3] = A
    Image.fromarray(o[..., [2, 1, 0, 3]]).save(O + p, quality=q, alpha_quality=70, method=6)


O = OUT + "/"
# Emulsion: broad overlapping passes of a hake brush, a little pooling, the tooth of the paper under it.
H, W = 576, 896
wide = n(H, W, 166, 22, 1)
pool = n(H, W, 60, 76, 3)
hair = n(H, W, 110, 0.8, 2) * np.clip(n(H, W, 38, 26, 12) + 0.6, 0, 2)
tooth = n(H, W, 0.8, 0.8, 6)
z = 0.62 * wide + 0.72 * pool + 0.20 * hair + 0.16 * tooth
tint("emulsion.webp", z / z.std(), (74, 164, 220), (2, 20, 42), 20, 40, 40)
P = 320
z = 0.9 * n(P, P, 0.9, 0.9, 7) + 0.35 * n(P, P, 0.6, 3.2, 8) + 0.35 * n(P, P, 3.2, 0.6, 9) + 0.12 * n(P, P, 30, 30, 10)
tint("paper.webp", z / z.std(), (255, 255, 255), (40, 86, 118), 18, 4, 40)


# Edges, as masks. A pass of the brush ends in one stroke-wide step; only its last hairs drag.
def steps(w, seed, lo, hi):
    q = np.random.default_rng(seed)
    e = np.zeros(w)
    x = 0
    prev = 0.5
    while x < w:
        k = int(q.integers(lo, hi))
        v = np.clip(prev + q.normal(0, 0.33), 0, 1)
        e[x : x + k] = v
        prev = v
        x += k
    return g1(e, 20, mode="wrap")


def put(p, a):
    o = np.zeros(a.shape + (4,), np.uint8)
    o[..., 3] = np.round(np.clip(a, 0, 1) * 63) * 4
    cv2.imwrite(O + p, o, [cv2.IMWRITE_WEBP_QUALITY, 70])


w, h = 2400, 72
q = np.random.default_rng(3)
e = 0.30 + 0.40 * steps(w, 4, 90, 320) + 0.02 * g1(q.standard_normal(w), 30, mode="wrap") * 5
hairs = g1(q.standard_normal(w), 1.1, mode="wrap")
hairs = (hairs - hairs.min()) / (hairs.max() - hairs.min())
reach = 0.02 + 0.20 * np.clip(g1(q.standard_normal(w), 55, mode="wrap") * 8 + 0.35, 0, 1)
y = np.arange(h)[:, None] / h
body = 1 / (1 + np.exp((y - e[None]) * h / 1.3))
drag = (y - e[None]) / np.maximum(reach * hairs[None], 1e-3)
put("edge-bottom.webp", np.maximum(body, np.clip(1 - drag, 0, 1) ** 0.8 * (hairs[None] > 0.5) * 0.6))


# The long sides of a strip run with the brush, so they are nearly straight, with dry lines beside them.
def side(seed, h=1200, w=22):
    q = np.random.default_rng(seed)
    e = 0.55 + 0.16 * (steps(h, seed, 160, 420) - 0.5) * 2 + 0.035 * g1(q.standard_normal(h), 12, mode="wrap") * 4
    x = np.arange(w)[None] / w
    a = 1 / (1 + np.exp((x - e[:, None]) * w / 1.0))
    dry = g(q.standard_normal((h, w)), (46, 0.55), mode="wrap")
    dry /= dry.std()
    near = np.clip((x - e[:, None] + 0.42) / 0.42, 0, 1)
    return np.clip(a * (1 - 0.5 * near * np.clip(dry - 0.5, 0, 1)), 0, 1)


put("edge-right.webp", side(8))
put("edge-left.webp", side(9)[:, ::-1])
