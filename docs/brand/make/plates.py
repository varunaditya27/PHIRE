"""Photograms: vessel trees grown by space colonisation inside the outline of an organ, rendered the way a cyanotype sees them.

Needs numpy, scipy, opencv-python, pillow and cairocffi. Writes to frontend/public/print/. Run: python plates.py [heart lungs kidney eye]
"""

import numpy as np, cv2, sys, math
from scipy.spatial import cKDTree
import cairocffi as cairo
from PIL import Image
from pathlib import Path

OUT = Path(__file__).resolve().parents[3] / "frontend/public/print"
S = 1600


def smooth_poly(pts, n=900):
    p = np.array(pts, float)
    k = len(p)
    out = []
    for i in range(k):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % k], p[(i + 2) % k]
        for t in np.linspace(0, 1, n // k, endpoint=False):
            out.append(
                0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t**3)
            )
    return np.array(out)


def fill(polys):
    m = np.zeros((S, S), np.uint8)
    for q in polys:
        cv2.fillPoly(m, [np.round(q).astype(np.int32)], 255, cv2.LINE_AA)
    return m


def noise(seed, scale, o=4):
    r = np.random.default_rng(seed)
    z = np.zeros((S, S), np.float32)
    a = 1
    for i in range(o):
        n = max(2, int(scale * 2**i))
        z += a * cv2.resize(r.standard_normal((n, n)).astype(np.float32), (S, S), interpolation=cv2.INTER_CUBIC)
        a *= 0.5
    z -= z.min()
    return z / z.max()


def curve(path, step):
    p = np.array(path, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1 : i + 3]
        m = max(2, int(np.hypot(*(c - b)) / step))
        for t in np.linspace(0, 1, m, endpoint=False):
            out.append(
                0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t**3)
            )
    return out


def grow(
    mask,
    roots,
    seed,
    step=5.0,
    void=None,
    bare=False,
    stages=(
        (26, 900, 60, 0.16),
        (150, 420, 34, 0.2),
        (900, 170, 18, 0.24),
        (5200, 80, 8.5, 0.28),
        (9000, 40, 6.5, 0.3),
    ),
):
    """Coarse to fine: a few large branches claim the organ first, then each generation fills what the last left empty."""
    r = np.random.default_rng(seed)
    ys, xs = np.where(mask > 128)
    P = []
    par = []
    D = []
    for path in roots:
        last = -1
        q = curve(path, step)
        if P:  # a later root springs from the nearest point already drawn
            last = int(np.argmin(np.hypot(*(np.array(P) - q[0]).T)))
            q = q[1:]
        for i, x in enumerate(q):
            v = q[min(i + 1, len(q) - 1)] - q[max(i - 1, 0)]
            P.append(x)
            par.append(last)
            D.append(v / max(np.hypot(*v), 1e-6))
            last = len(P) - 1
    cut = len(curve(roots[0], step)) - 6 if bare else 0  # the first root is a pipe, nothing sprouts from it
    for n, infl, kill, wob in stages:
        i = r.choice(len(xs), min(n, len(xs)), replace=False)
        A = np.c_[xs[i], ys[i]].astype(float)
        if void is not None:
            A = A[r.random(len(A)) < void[A[:, 1].astype(int), A[:, 0].astype(int)]]
        A = A[cKDTree(np.array(P)).query(A)[0] > kill]
        turn = r.uniform(0, 6.28)
        for it in range(500):
            if len(A) == 0:
                break
            T = cKDTree(np.array(P[cut:]))
            d, j = T.query(A, distance_upper_bound=infl)
            ok = np.isfinite(d)
            j = j + cut
            if not ok.any():
                break
            Pa = np.array(P)
            V = np.zeros((len(P), 2))
            u = (A[ok] - Pa[j[ok]]) / np.maximum(d[ok], 1e-6)[:, None]
            np.add.at(V, j[ok], u)
            n0 = len(P)
            for k in np.unique(j[ok]):
                v = V[k]
                l = np.hypot(*v)
                if l < 1e-6:
                    continue
                v = v / l * 0.45 + D[k] * 0.55 + r.normal(0, wob, 2)
                v /= np.hypot(*v)
                q = P[k] + v * step
                if T.query(q)[0] < step * 0.6:
                    continue
                P.append(q)
                par.append(k)
                D.append(v)
            if len(P) == n0:
                break
            A = A[cKDTree(np.array(P[n0:])).query(A)[0] > kill]
    return np.array(P), np.array(par)


def radii(P, par, tip=0.6, e=2.35):
    w = np.zeros(len(P))
    ch = np.bincount(par[par >= 0], minlength=len(P))
    w[ch == 0] = tip**e
    for i in range(len(P) - 1, -1, -1):
        if w[i] == 0:
            w[i] = tip**e
        if par[i] >= 0:
            w[par[i]] += w[i]
    return w ** (1 / e)


def draw(P, par, R, lo=0, hi=1e9, k=1.0):
    # chains between forks, so strokes are continuous curves
    s = cairo.ImageSurface(cairo.FORMAT_A8, S, S)
    c = cairo.Context(s)
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    Q = P.copy()
    for _ in range(6):  # relax the steps out of the curves
        ch = np.zeros_like(Q)
        n = np.bincount(par[par >= 0], minlength=len(Q))
        np.add.at(ch, par[par >= 0], Q[par >= 0])
        ok = (n > 0) & (par >= 0)
        Q[ok] = 0.5 * Q[ok] + 0.25 * Q[par[ok]] + 0.25 * ch[ok] / n[ok][:, None]
    for i in range(len(Q)):
        if par[i] < 0 or not (lo <= R[i] < hi):
            continue
        c.set_line_width(2 * R[i] * k)
        c.move_to(*Q[par[i]])
        c.line_to(*Q[i])
        c.stroke()
    s.flush()
    a = np.frombuffer(s.get_data(), np.uint8).reshape(S, s.get_stride())[:, :S].copy()
    return a


def photogram(P, par, R, mask, seed, tissue=0.2, veil=None):
    f = lambda a: a.astype(np.float32) / 255
    fine, mid, big = f(draw(P, par, R, 0, 1.5)), f(draw(P, par, R, 1.5, 4.2)), f(draw(P, par, R, 4.2))
    m = f(mask)
    d = cv2.distanceTransform((mask > 128).astype(np.uint8), cv2.DIST_L2, 5)
    rim = np.exp(-d / 16) * m
    n1, n2 = noise(seed, 5), noise(seed + 1, 40, 5)
    body = m * (tissue * (0.45 + 0.9 * n1) * (0.75 + 0.5 * n2) + 0.22 * rim * (0.4 + n1))
    # tissue near a vessel is thicker, so it blocks a little more light
    near = cv2.GaussianBlur(np.maximum(mid, big), (0, 0), 18) * m
    a = 1 - (1 - np.clip(body, 0, 1)) * (1 - 0.55 * fine) * (1 - 0.8 * mid) * (1 - 0.97 * big) * (
        1 - 0.35 * np.clip(near * 1.6, 0, 1)
    )
    # where the specimen lifted off the paper the light crept under it
    lift = np.clip((noise(seed + 2, 2, 3) - 0.42) * 3.0, 0, 1)
    soft = cv2.GaussianBlur(a, (0, 0), 7)
    vsoft = cv2.GaussianBlur(a, (0, 0), 20)
    out = a * (1 - lift) + soft * lift
    out = np.maximum(out * 0.98, 0) + 0.10 * vsoft
    out *= 0.80 + 0.34 * noise(seed + 3, 3, 3)
    return np.clip(out, 0, 1)


def mirror(p, cx=S / 2):
    q = np.array(p, float)
    q[:, 0] = 2 * cx - q[:, 0]
    return q[::-1]


def tube(m, path, w0, w1):
    q = np.array(curve(path, 4.0))
    n = len(q)
    for i in range(n - 1):
        cv2.line(
            m,
            tuple(np.round(q[i]).astype(int).tolist()),
            tuple(np.round(q[i + 1]).astype(int).tolist()),
            255,
            int(w0 + (w1 - w0) * i / n),
            cv2.LINE_AA,
        )


def heart():
    # ventricles tilted so the apex points down and to the viewer's right, atria above, great vessels leaving the top
    body = smooth_poly(
        [
            (560, 600),
            (700, 520),
            (860, 540),
            (1010, 580),
            (1150, 680),
            (1240, 840),
            (1255, 1020),
            (1200, 1200),
            (1110, 1360),
            (1010, 1450),
            (900, 1430),
            (740, 1310),
            (580, 1140),
            (470, 960),
            (450, 780),
            (490, 660),
        ]
    )
    ra = smooth_poly([(470, 560), (560, 500), (660, 530), (690, 640), (640, 780), (520, 840), (420, 780), (400, 660)])
    la = smooth_poly([(960, 520), (1080, 500), (1180, 560), (1210, 660), (1140, 730), (1020, 700), (950, 620)])
    m = fill([body, ra, la])
    tube(
        m, [(720, 600), (690, 440), (700, 300), (790, 190), (920, 180), (1010, 270), (1030, 420), (1025, 560)], 150, 112
    )
    tube(m, [(760, 230), (740, 120), (725, -10)], 50, 42)
    tube(m, [(845, 190), (850, 90), (870, -10)], 46, 38)
    tube(m, [(930, 195), (960, 95), (1010, -10)], 48, 38)
    tube(m, [(560, 560), (545, 400), (540, 240), (545, 60)], 104, 96)
    tube(m, [(860, 600), (880, 470), (960, 410), (1130, 385), (1330, 310)], 120, 74)
    tube(m, [(900, 430), (800, 400), (690, 410), (330, 392)], 60, 44)
    q = [
        [(720, 480), (730, 560), (740, 600)],
        [(740, 600), (640, 690), (560, 800), (560, 940), (640, 1090), (760, 1220)],
        [(740, 600), (850, 650), (930, 760), (960, 920), (990, 1100), (1010, 1300)],
        [(860, 655), (1000, 690), (1110, 780), (1160, 920), (1140, 1080)],
        [(945, 840), (850, 960), (800, 1080)],
    ]
    return (
        m,
        q,
        dict(
            bare=True,
            stages=(
                (22, 620, 70, 0.16),
                (140, 360, 34, 0.2),
                (850, 160, 18, 0.24),
                (5200, 80, 8.5, 0.28),
                (9000, 40, 6.5, 0.3),
            ),
        ),
    )


def lungs():
    L = [
        (640, 300),
        (705, 450),
        (715, 640),
        (700, 820),
        (690, 1010),
        (640, 1180),
        (480, 1330),
        (280, 1400),
        (170, 1340),
        (150, 1120),
        (200, 820),
        (320, 520),
        (480, 320),
        (570, 270),
    ]
    R = [
        (960, 300),
        (1030, 270),
        (1120, 320),
        (1280, 520),
        (1400, 820),
        (1450, 1120),
        (1430, 1340),
        (1320, 1400),
        (1130, 1330),
        (980, 1200),
        (930, 1060),
        (960, 930),
        (890, 800),
        (885, 640),
        (895, 450),
    ]
    m = fill([smooth_poly(L), smooth_poly(R)])
    return (
        m,
        [
            [(800, 20), (803, 200), (797, 380), (800, 540)],
            [(800, 540), (730, 610), (640, 660), (540, 760), (450, 900)],
            [(800, 540), (880, 600), (970, 650), (1070, 750), (1160, 890)],
            [(640, 660), (560, 600), (500, 500)],
            [(970, 650), (1040, 590), (1090, 490)],
        ],
        dict(bare=True),
    )


def kidney():
    o = smooth_poly(
        [
            (820, 190),
            (1040, 200),
            (1230, 330),
            (1360, 560),
            (1390, 820),
            (1340, 1080),
            (1190, 1300),
            (980, 1410),
            (780, 1400),
            (650, 1290),
            (620, 1120),
            (690, 960),
            (730, 810),
            (690, 660),
            (610, 520),
            (610, 350),
            (690, 240),
        ]
    )
    return (
        fill([o]),
        [
            [(40, 880), (220, 830), (420, 800), (600, 805), (740, 800)],
            [(740, 800), (850, 700), (930, 560), (950, 410)],
            [(740, 800), (880, 790), (1050, 770), (1190, 720)],
            [(740, 800), (840, 920), (900, 1080), (910, 1230)],
        ],
        dict(bare=True),
    )


def eye():
    m = np.zeros((S, S), np.uint8)
    cv2.circle(m, (800, 800), 690, 255, -1, cv2.LINE_AA)
    yy, xx = np.mgrid[:S, :S]
    v = np.clip(1 - 1.25 * np.exp(-(((xx - 1030) / 165.0) ** 2 + ((yy - 815) / 130.0) ** 2)), 0, 1)
    c = (540, 790)
    roots = [
        [c, (565, 650), (660, 480), (840, 360), (1080, 330), (1260, 420)],
        [c, (560, 930), (660, 1100), (850, 1220), (1080, 1240), (1250, 1140)],
        [c, (490, 680), (400, 560), (290, 480)],
        [c, (480, 910), (390, 1050), (300, 1130)],
        [c, (585, 700), (690, 600), (840, 540), (980, 560)],
        [c, (590, 890), (700, 1000), (850, 1060), (1000, 1030)],
    ]
    return m, roots, dict(void=v)


if __name__ == "__main__":
    for i, n in enumerate(sys.argv[1:] or ["heart", "lungs", "kidney", "eye"]):
        m, roots, kw = globals()[n]()
        P, par = grow(m, roots, 11 + i, **kw)
        R = radii(P, par)
        R = R * min(1, 30 / R.max())
        if n == "heart":
            k0 = len(curve(roots[0], 5.0))
            R[:k0] *= np.linspace(0.12, 1, k0) ** 0.8
        a = photogram(P, par, R, m, 40 + i * 9, 0.10 if n == "eye" else 0.2)
        yy, xx = np.mgrid[:S, :S].astype(np.float32)  # the trunk runs off into the emulsion instead of being cut
        if n == "lungs":
            a *= np.clip((yy - 20) / 200, 0, 1) ** 1.2
        if n == "heart":
            top = np.clip((520 - yy) / 60, 0, 1)
            side = np.clip((1310 - xx) / 230, 0, 1) ** 1.3 * np.clip((xx - 345) / 200, 0, 1) ** 1.3
            a *= np.clip(yy / 150, 0, 1) ** 1.1 * (1 - top * (1 - side))
        if n == "kidney":
            a *= np.clip((xx - 30) / 320, 0, 1) ** 1.2
        rgba = np.zeros((S, S, 4), np.uint8)
        rgba[..., 0], rgba[..., 1], rgba[..., 2] = 251, 244, 232
        rgba[..., 3] = np.clip(a * 1.04, 0, 1) * 255
        Image.fromarray(cv2.resize(rgba, (1280, 1280), interpolation=cv2.INTER_AREA)[..., [2, 1, 0, 3]]).save(
            f"{OUT}/{n}.webp", quality=40, alpha_quality=90, method=6
        )
