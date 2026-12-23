"""Turns the logos and pictures into pixel art for the boards in the city.
Needs Pillow, numpy, and cairosvg plus a simple-icons folder for the tool marks:
  python3 scripts/pixelize.py [simple-icons/icons] [folder with extra stills]"""
import io, sys, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageOps

ROOT = pathlib.Path(__file__).resolve().parent.parent / "public"
OUT = ROOT / "imgs/pixel"
OUT.mkdir(parents=True, exist_ok=True)
B2 = np.array([[0, 2], [3, 1]])
B4 = np.block([[4 * B2, 4 * B2 + 2], [4 * B2 + 3, 4 * B2 + 1]])
BAYER = (B4 + 0.5) / 16 - 0.5


def picture(src, name, size, colors=28, at=(0.5, 0.4), pop=1.12):
    im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
    im = ImageOps.fit(im, size, Image.BOX if im.width > size[0] * 3 else Image.LANCZOS, centering=at)
    a = np.asarray(im).astype(float)
    a = (a - 128) * pop + 132
    pal = Image.fromarray(a.clip(0, 255).astype("uint8")).quantize(colors, Image.MEDIANCUT, kmeans=3)
    h, w, _ = a.shape
    a += np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w, None] * 26
    Image.fromarray(a.clip(0, 255).astype("uint8")).quantize(palette=pal, dither=0).save(OUT / f"{name}.png")


def logo(src, name, wide=44, colors=7):
    im = Image.open(src).convert("RGBA")
    im = im.crop(im.getchannel("A").point(lambda v: 255 * (v > 60)).getbbox())
    s = wide / max(im.size)
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.BOX if s < 0.5 else Image.LANCZOS)
    a = np.asarray(im).copy()
    on = a[..., 3] > 118
    rgb = Image.fromarray(a[..., :3]).quantize(colors, Image.MEDIANCUT, kmeans=2).convert("RGB")
    out = np.dstack([np.asarray(rgb), np.where(on, 255, 0)]).astype("uint8")
    out[~on] = 0
    Image.fromarray(out).save(OUT / f"{name}.png", optimize=True)


for f in ["concierge-law", "district-zero", "jimmy-johns", "codebytes", "schoolhouse", "special-needs-stem-camp"]:
    logo(ROOT / f"experience-logos/{f}.png", "logo-" + f, 30 if f == "jimmy-johns" else 44)

P = ROOT / "imgs/passions"
for f, at in {
    "reading.JPG": (0.5, 0.5), "watersports.jpg": (0.6, 0.6), "skiing.jpg": (0.4, 0.75),
    "softwaredevelopment.png": (0.5, 0.5), "volunteering.JPG": (0.7, 0.4), "zelda.jpg": (0.5, 0.35),
    "music.jpg": (0.5, 0.6), "family.jpg": (0.5, 0.4), "running.png": (0.5, 0.3),
    "graphicdesign.PNG": (0.5, 0.4), "movies.jpg": (0.5, 0.35), "food.png": (0.5, 0.5),
}.items():
    picture(P / f, "tv-" + f.split(".")[0].lower(), (240, 150), 30, at)
picture(ROOT / "imgs/pfp2.png", "me", (96, 96), 24, (0.5, 0.25))

extra = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None
W, H = 176, 104
picture(ROOT / "imgs/slidecentral/slcimg1.png", "art-slidecentral", (W, H), 20, (0.98, 0.2), 1.05)
picture(ROOT / "imgs/slashercrush/scimg2.png", "art-slashercrush", (W, H), 12, (0.5, 0.72), 1.05)
picture(ROOT / "imgs/github1.png", "art-more", (W, H), 16, (0.2, 0.3), 1.05)
if extra:
    for a, b in [("city", "cityscape"), ("dodo", "ice-dodo"), ("dusk", "portfolio")]:
        picture(extra / f"{a}.png", "art-" + b, (W, H), 26)


def canvas(sky):
    im = Image.new("RGB", (W, H), sky)
    return im, ImageDraw.Draw(im)


# Chapter Command: the console, drawn from what it does.
im, d = canvas("#1a1230")
d.rectangle([6, 6, W - 7, H - 7], fill="#f4e6cf")
d.rectangle([6, 6, W - 7, 15], fill="#8c1f3c")
for i, c in enumerate(["#ffcf8a", "#ff8f7a", "#a1f5ec"]):
    d.rectangle([10 + i * 5, 9, 12 + i * 5, 12], fill=c)
d.rectangle([34, 9, 74, 12], fill="#c65a70")
d.rectangle([6, 16, 36, H - 7], fill="#2a1c48")
for i in range(9):
    d.rectangle([10, 21 + i * 8, 12, 23 + i * 8], fill="#ffcf8a" if i == 1 else "#7a64b0")
    d.rectangle([15, 21 + i * 8, 24 + (i * 7) % 8, 23 + i * 8], fill="#fff4e0" if i == 1 else "#5a4890")
for c, (x, col) in enumerate([(41, "#a99aff"), (72, "#ffb493"), (103, "#83dbc9")]):
    d.rectangle([x, 20, x + 27, 23], fill=col)
    for r in range(4 - c):
        y = 27 + r * 16
        d.rectangle([x, y, x + 27, y + 13], fill="#ffffff")
        d.rectangle([x, y + 13, x + 27, y + 13], fill="#d8c0a0")
        d.rectangle([x + 3, y + 3, x + 8, y + 9], fill=["#d0604a", "#5a78c0", "#3fa878", "#e0a030"][(r + c) % 4])
        d.rectangle([x + 4, y + 2, x + 7, y + 4], fill="#3a2430")
        d.rectangle([x + 11, y + 3, x + 23 - r, y + 5], fill="#4a3a60")
        d.rectangle([x + 11, y + 8, x + 18 + r, y + 9], fill="#b8a8c0")
for i, h in enumerate([8, 13, 10, 18, 22, 27]):
    d.rectangle([137 + i * 5, 62 - h, 140 + i * 5, 62], fill="#8c1f3c" if i < 5 else "#ffb030")
for y, row in enumerate(["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"]):
    for x, v in enumerate(row):
        if v == "1":
            d.rectangle([140 + x * 3, 74 + y * 3, 142 + x * 3, 76 + y * 3], fill="#d0304a" if x + y > 2 else "#ff7a8a")
im.save(OUT / "art-chapter-command.png")

# Offline India: the towers are dark, and phones pass a message hand to hand.
im, d = canvas("#241a4a")
for y in range(H):
    t = y / H
    d.line([0, y, W, y], fill=tuple(int(a + (b - a) * (int(t * 9) / 9)) for a, b in zip((36, 26, 74), (240, 130, 90))))
d.ellipse([108, 34, 142, 68], fill="#ffd98a")
sky = [(0, 22, 74), (20, 16, 66), (34, 24, 78), (56, 12, 60), (66, 26, 72), (90, 18, 80), (106, 22, 70), (126, 14, 62), (138, 22, 76), (158, 18, 68)]
for x, w, y in sky:
    d.rectangle([x, y, x + w, H], fill="#3a2050")
    for a in range(x + 3, x + w - 2, 5):
        for b in range(y + 5, 92, 7):
            if (a * 7 + b * 3) % 5 == 0:
                d.rectangle([a, b, a + 1, b + 2], fill="#ffb35a")
for cx, y in [(62, 60), (132, 62)]:
    d.pieslice([cx - 6, y - 7, cx + 6, y + 5], 180, 360, fill="#3a2050")
    d.rectangle([cx, y - 11, cx, y - 7], fill="#3a2050")
# A tower with no signal.
for i in range(5):
    d.line([26 - i, 34 + i * 9, 26 + i, 34 + i * 9], fill="#1a1030")
d.line([26, 22, 20, 78], fill="#1a1030")
d.line([26, 22, 32, 78], fill="#1a1030")
for i in range(13):
    d.point([(20 + i, 14 + i), (32 - i, 14 + i), (21 + i, 14 + i), (31 - i, 14 + i)], fill="#ff4a58")
d.rectangle([0, 92, W, H], fill="#1a1030")
pts = [(48, 86), (82, 80), (116, 87), (150, 81)]
for (a, b), (c, e) in zip(pts, pts[1:]):
    for i in range(1, 9):
        if i % 2:
            d.rectangle([a + (c - a) * i // 9, b - 6 + (e - b) * i // 9 - (4 - abs(i - 4)), a + (c - a) * i // 9 + 1, b - 5 + (e - b) * i // 9 - (4 - abs(i - 4))], fill="#a1f5ec")
for x, y in pts:
    d.rectangle([x - 6, y - 9, x + 6, y + 15], fill="#0f0a20")
    d.rectangle([x - 4, y - 6, x + 4, y + 10], fill="#fff4e0")
    d.rectangle([x - 3, y - 4, x + 1, y - 2], fill="#2a9a80")
    d.rectangle([x - 1, y, x + 3, y + 2], fill="#ff9a4a")
    d.rectangle([x - 3, y + 4, x + 2, y + 6], fill="#2a9a80")
im.save(OUT / "art-offline-india.png")

# Tool marks, one color each, side by side. Boards.tsx knows the order.
if len(sys.argv) > 1:
    import cairosvg
    icons = pathlib.Path(sys.argv[1])
    marks = ["react", "nextdotjs", "typescript", "javascript", "tailwindcss", "framer", "shadcnui", "nodedotjs", "express", "postgresql", "prisma", "clerk", "vercel", "openjdk", "python", "google", "git", "blender", "unity", "raspberrypi", "leaflet", "github", "figma", "githubcopilot"]
    S = 24
    strip = Image.new("RGBA", (S * len(marks), S))
    for i, m in enumerate(marks):
        f = icons / f"{m}.svg"
        if not f.exists():
            print("missing", m)
            continue
        big = Image.open(io.BytesIO(cairosvg.svg2png(url=str(f), output_width=S * 4 - 8, output_height=S * 4 - 8)))
        box = Image.new("RGBA", (S * 4, S * 4))
        box.paste(big, (4, 4))
        a = np.asarray(box.getchannel("A").resize((S, S), Image.BOX))
        strip.paste(Image.fromarray(np.dstack([np.full((S, S, 3), 255), np.where(a > 105, 255, 0)]).astype("uint8")), (i * S, 0))
    strip.save(OUT / "marks.png")
