"""Paints the map you can open in free roam, from the city itself.

Run it after changing any building and after scripts/walk, from the app folder:
    python3 scripts/atlas/make.py path/to/esbuild
It needs node, gcc, numpy and opencv. Writes public/map/atlas/.
"""
import gzip, os, shutil, struct, subprocess, sys, tempfile
import cv2, numpy as np

X0, Z0, WIDE, DEEP, S = -3280, -1080, 3840, 1920, 3
W, H, TILE = WIDE * S, DEEP * S, 160 * S
app, here = os.getcwd(), os.path.dirname(os.path.abspath(__file__))
tmp = sys.argv[2] if len(sys.argv) > 2 else tempfile.mkdtemp()
os.makedirs(tmp, exist_ok=True)
LW, LH = WIDE // 4 + 2, DEEP // 4 + 2
if not os.path.exists(tmp + "/pos.raw"):
    subprocess.check_call(["node", "--max-old-space-size=6000", here + "/dump.mjs", os.path.abspath(sys.argv[1]), tmp, *map(str, (X0, Z0, LW, LH))])
subprocess.check_call(["gcc", "-O3", "-march=native", "-ffast-math", "-o", tmp + "/draw", here + "/draw.c", "-lm"])

# ------------------------------------------------------------------ the ground
MX, MZ, MW, MD = -3600, -1800, 5300, 2900
def sheet(img, how=cv2.INTER_LINEAR):
    h, w = img.shape
    m = np.float32([[S * MW / w, 0, (MX - X0) * S + S * MW / w / 2], [0, S * MD / h, (MZ - Z0) * S + S * MD / h / 2]])
    return cv2.warpAffine(img, m, (W, H), flags=how, borderMode=cv2.BORDER_REPLICATE)
shore = sheet(cv2.imread("public/map/madison.png")[..., 1])
cover = cv2.imread("public/map/cover.png", 0)
rng = np.random.default_rng(1848)
grain = cv2.resize(rng.integers(0, 255, (H // 24, W // 24), np.uint8), (W, H), interpolation=cv2.INTER_CUBIC)
fine = cv2.resize(rng.integers(0, 255, (H // 3 + 1, W // 3 + 1), np.uint8), (W, H), interpolation=cv2.INTER_NEAREST)
g = np.zeros((H, W, 3), np.uint8)
def fill(mask, rgb): g[mask] = rgb
fill(slice(None), (190, 184, 170))
kind = [sheet(((cover == k * 60) * 255).astype(np.uint8)) > 127 for k in range(5)]
town = kind[0]
fill(town & (grain > 128), (182, 178, 162))
for k, tones in ((1, ((142, 178, 96), (130, 168, 90), (152, 186, 104))), (3, ((96, 140, 84), (86, 130, 80), (106, 150, 88))), (4, ((142, 178, 96), (130, 168, 90), (152, 186, 104)))):
    m = kind[k]
    fill(m, tones[0]); fill(m & (grain < 110), tones[1]); fill(m & (fine > 236), tones[2])
fill(kind[2], (128, 124, 140))
# Streets: pavement, kerb, tarmac, then the paint.
raw = open("public/map/streets.bin", "rb").read()
at, ways = 2, []
for _ in range(struct.unpack_from("<H", raw)[0]):
    half, sort, many = raw[at] / 10, raw[at + 1] & 15, struct.unpack_from("<H", raw, at + 2)[0]
    line = np.frombuffer(raw, "<i2", many * 2, at + 4).reshape(-1, 2) / 4.0
    at += 4 + many * 4
    ways.append((half, sort, line))
def stroke(line, wide, rgb):
    p = np.round(((line - (X0, Z0)) * S) * 16).astype(np.int32)
    cv2.polylines(g, [p], False, rgb, max(1, int(round(wide * S))), cv2.LINE_8, 4)
# Paths and plazas, from the same outlines the city paints.
rings = gzip.decompress(open("public/map/paved.bin.gz", "rb").read())
spot, outlines = 2, []
for _ in range(struct.unpack_from("<H", rings)[0]):
    many, x, z = struct.unpack_from("<Hhh", rings, spot)
    steps = np.frombuffer(rings, np.int8, (many - 1) * 2, spot + 6).reshape(-1, 2).astype(int)
    spot += 6 + (many - 1) * 2
    line = np.vstack([[x, z], np.array([x, z]) + np.cumsum(steps, 0)]) / 8
    outlines.append(np.round((line - (X0, Z0)) * S * 16).astype(np.int32))
cv2.fillPoly(g, outlines, (214, 200, 172), cv2.LINE_8, 4)
for half, sort, line in ways:
    if sort <= 2: stroke(line, half * 2 + 5, (222, 212, 194))
for half, sort, line in ways:
    if sort <= 2: stroke(line, half * 2 + 1, (150, 140, 150))
for half, sort, line in ways:
    if sort <= 2: stroke(line, half * 2, (112, 106, 126))
for half, sort, line in ways:
    if sort <= 2 and half > 3.6:
        run = 0
        for a, b in zip(line[:-1], line[1:]):
            l = float(np.hypot(*(b - a)))
            u = -(run % 14)
            while u < l:
                s, e = max(0, u), min(l, u + 6)
                if e > s and l: stroke(np.array([a + (b - a) * s / l, a + (b - a) * e / l]), 0.5, (240, 208, 120))
                u += 14
            run += l
# The lakes: sand, shallows, then deeper blues with broken lines of light.
water = shore < 1
beach = ~water & (shore < 4)
fill(beach & (fine > 60), (226, 206, 160))
deep = cv2.distanceTransform(water.astype(np.uint8), cv2.DIST_L2, 5) / S
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
wob = deep + (grain.astype(np.float32) - 128) * 0.16
for d, rgb in ((-99, (150, 206, 208)), (5, (112, 180, 200)), (16, (84, 152, 190)), (44, (66, 128, 176)), (110, (54, 108, 160)), (230, (46, 92, 146))):
    fill(water & (wob > d), rgb)
wave = (np.sin(xx * 0.09 + np.sin(yy * 0.21) * 3) + np.sin(yy * 0.9 + np.sin(xx * 0.031) * 6)) > 1.72
fill(water & wave & (fine > 90), (140, 196, 216))
fill(water & (deep < 1.2), (236, 246, 240))
g.tofile(tmp + "/ground.raw")
subprocess.check_call([tmp + "/draw", tmp, *map(str, (X0, Z0, W, H, S, LW, LH))])
pic = np.fromfile(tmp + "/out.raw", np.uint8).reshape(H, W, 3)
cv2.imwrite(tmp + "/full.png", pic[..., ::-1])

# ---------------------------------------------------------- where you can walk
raw = gzip.decompress(open("public/map/walk.bin.gz", "rb").read())
wx, wz, across, n = struct.unpack_from("<4i", raw)
T, EACH = 32, 32 * 32 + 128
ids = np.frombuffer(raw, "<i4", n * 2, 16)[::2]
cells = np.frombuffer(raw, np.uint8, n * EACH, 16 + n * 8).reshape(n, EACH)[:, : T * T]
cells = np.cumsum(cells, 1, dtype=np.uint8)
# Half-metre squares, whatever the picture is drawn at.
open_ = np.zeros((DEEP * 2, WIDE * 2), np.uint8)
for i in range(n):
    x, z = (ids[i] % across) * 16 + wx, (ids[i] // across) * 16 + wz
    a, b = (x - X0) * 2, (z - Z0) * 2
    t = (cells[i].reshape(T, T) > 1).astype(np.uint8)
    y0, x0 = max(0, b), max(0, a)
    y1, x1 = min(DEEP * 2, b + 32), min(WIDE * 2, a + 32)
    if y1 > y0 and x1 > x0: open_[y0:y1, x0:x1] |= t[y0 - b : y1 - b, x0 - a : x1 - a]
open_ = cv2.resize(open_, (W, H), interpolation=cv2.INTER_NEAREST)
np.save(tmp + "/open.npy", open_)
# Buildings inside count as part of it, but not the lake.
small = cv2.resize(open_ * 255, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
small = (small > 40).astype(np.uint8)
disc = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (r * 2 + 1, r * 2 + 1))
near = cv2.morphologyEx(cv2.copyMakeBorder(small, 40, 40, 40, 40, cv2.BORDER_CONSTANT), cv2.MORPH_CLOSE, disc(20))[40:-40, 40:-40]
near = cv2.dilate(near, disc(2))
# No holes smaller than a couple of blocks.
_, lab, stat, _ = cv2.connectedComponentsWithStats(1 - near)
for k in range(1, len(stat)):
    if stat[k][4] < 9000: near[lab == k] = 1
near = cv2.resize(near * 255, (W, H), interpolation=cv2.INTER_CUBIC) > 127
out = pic.astype(np.uint16)
dusk = np.uint16([88, 84, 132])
off = ~near & ~water
out[off] = (out[off] * 9 + dusk * 11) // 20
hatch = ((xx + yy).astype(np.int32) // 2 % 9 == 0) & off
out[hatch] = out[hatch] * 9 // 10
out = out.astype(np.uint8)
# A dashed line round the part that is open.
ring = cv2.morphologyEx(near.astype(np.uint8), cv2.MORPH_GRADIENT, disc(2)) > 0
dash = ((xx // 12 + yy // 12).astype(np.int32) % 2 == 0)
out[ring & dash & ~water] = (255, 232, 170)

# Few enough colours to look drawn, and to be small.
few = cv2.resize(out, (W // 8, H // 8), interpolation=cv2.INTER_NEAREST).reshape(-1, 3).astype(np.float32)
few = few[rng.permutation(len(few))[:60000]]
cv2.setRNGSeed(7)
_, _, inks = cv2.kmeans(few, 88, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 0.5), 2, cv2.KMEANS_PP_CENTERS)
inks = np.clip(np.round(inks), 0, 255).astype(np.uint8)
cube = np.stack(np.meshgrid(*[np.arange(0, 256, 4) + 2] * 3, indexing="ij"), -1).reshape(-1, 1, 3).astype(np.int32)
best = np.concatenate([((cube[i : i + 8192] - inks[None].astype(np.int32)) ** 2 * (3, 5, 2)).sum(-1).argmin(1) for i in range(0, len(cube), 8192)])
flat = inks[best[(out[..., 0] >> 2).astype(np.int32) * 4096 + (out[..., 1] >> 2).astype(np.int32) * 64 + (out[..., 2] >> 2)]]
dst = "public/map/atlas"
shutil.rmtree(dst, ignore_errors=True); os.makedirs(dst)
from PIL import Image
total = 0
for j in range(H // TILE):
    for i in range(W // TILE):
        p = f"{dst}/{i}_{j}.webp"
        Image.fromarray(flat[j * TILE : (j + 1) * TILE, i * TILE : (i + 1) * TILE]).save(p, lossless=True, quality=100, method=5)
        total += os.path.getsize(p)
all_ = cv2.resize(out, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
Image.fromarray(all_).save(dst + "/all.webp", quality=82, method=6)
print(W, H, "tiles", total // 1024, "KB, whole", os.path.getsize(dst + "/all.webp") // 1024, "KB")
