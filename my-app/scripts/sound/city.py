"""Cuts the city's sounds from open recordings into short loops and one-shots.

  python3 city.py GeneralUser-GS.sf2 moodist/public/sounds blanket/data/resources/sounds \
      kenney-interface-sounds ../../public/audio

Recordings: github.com/remvze/moodist (Pixabay Content License and CC0),
github.com/rafaelmardojai/blanket (CC0 and public domain ones only) and Kenney's
interface sounds (CC0). Bands, bells and the drumline are played on GeneralUser GS.
"""
import subprocess, sys, glob, os
import numpy as np

FONT, MOOD, BLANKET, KENNEY, OUT = sys.argv[1:6]
sys.argv = ["music", FONT, "", OUT]
import music as m
from music import SR, Song, filt, grid, level, loudness, midi, room
from scipy.signal import fftconvolve

rng = np.random.default_rng(1848)


def read(path, ss=0, t=None, rate=1.0):
    cmd = ["ffmpeg", "-v", "error", "-ss", str(ss)] + (["-t", str(t)] if t else []) + ["-i", path, "-f", "f32le", "-ar", str(int(SR / rate)), "-ac", "1", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True).stdout, np.float32).astype(float)


def mood(name, **k):
    return read(glob.glob(f"{MOOD}/*/{name}.mp3")[0], **k)


def kit(name):
    return read(glob.glob(f"{KENNEY}/**/{name}.wav", recursive=True)[0])


def one(x, kind, f):
    return filt(x[:, None], kind, f)[:, 0]


def echo(x, seconds=1.2, amount=0.25, bright=4200):
    ir = room(seconds, bright)[:, 0]
    y = np.concatenate([x, np.zeros(int(SR * seconds))])
    return y + fftconvolve(y, ir)[: len(y)] * amount


def save(name, x, kbps, loop):
    if loop:
        pad = int(SR * 0.25)
        x = np.concatenate([x[-pad:], x, x[:pad]])
    p = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-ar", "32000", "-c:a", "libmp3lame", "-b:a", f"{kbps}k", f"{OUT}/city/{name}.mp3"],
        input=x.astype(np.float32).tobytes(),
    )
    assert p.returncode == 0, name


loops, shots = {}, {}


def bed(name, x, seconds=16.0, at=-23.0, fold=1.5):
    """A loop whose end melts into its start."""
    n, f = int(seconds * SR), int(fold * SR)
    if len(x) < n + f:
        n = len(x) - f
    y = x[: n + f].copy()
    k = np.linspace(0, 1, f)
    y[:f] = y[:f] * np.sqrt(k) + y[n : n + f] * np.sqrt(1 - k)
    y = one(y[:n], "high", 45)
    y *= 10 ** ((at - loudness(y[:, None].repeat(2, 1))) / 20)
    p = np.abs(y).max()
    if p > 0.8:
        y = np.tanh(y / 0.8 * 1.0) * 0.8
    loops[name] = round(n / SR, 4)
    save(name, y, 64, True)


def shot(name, x, peak=0.5, fade=0.06, head=0.004):
    x = x.copy()
    a, b = int(head * SR), int(fade * SR)
    x[:a] *= np.linspace(0, 1, a)
    x[-b:] *= np.linspace(1, 0, b) ** 1.5
    x *= peak / np.abs(x).max()
    shots.setdefault(name.rstrip("0123456789"), []).append(name)
    save(name, x, 72, False)


def onsets(x, count, long, gap=None, lead=0.03):
    """The clearest separate moments in a recording."""
    hop = int(SR * 0.01)
    e = np.sqrt(np.convolve(x**2, np.ones(hop) / hop, "same")[::hop])
    slow = np.convolve(e, np.ones(40) / 40, "same") + 1e-5
    score = e / slow * np.sqrt(e / e.max())
    picks = []
    gap = int((gap or long) * 100)
    for i in np.argsort(-score):
        if i * hop + long * SR > len(x) or i * hop < lead * SR:
            continue
        if all(abs(i - j) > gap for j in picks):
            picks.append(i)
        if len(picks) == count:
            break
    return [x[int(i * hop - lead * SR) : int(i * hop - lead * SR + long * SR)] for i in sorted(picks)]


def many(name, x, count, long, peak=0.5, **k):
    fade = k.pop("fade", min(0.25, long * 0.4))
    for i, cut in enumerate(onsets(x, count, long, **k)):
        shot(f"{name}{i + 1}", cut, peak, fade)


# ------------------------------------------------------------------ all around
bed("wind", mood("wind-in-trees", ss=6, t=24) + 0.6 * mood("wind", ss=8, t=24)[: 24 * SR], 20)
bed("waves", mood("waves", ss=10, t=26), 22, fold=2.5)
bed("rain", mood("light-rain", ss=20, t=20))
bed("street", one(mood("traffic", ss=3, t=24), "low", 2600), 18)
bed("crickets", mood("crickets", ss=20, t=20))
bed("birds", mood("birds", ss=12, t=26), 22, at=-26)
bed("night", mood("night-village", ss=20, t=22), 18, at=-26)
# ----------------------------------------------------------------- somewhere
bed("fountain", read(f"{BLANKET}/stream.ogg", ss=3, t=20))
bed("chatter", one(mood("crowd", ss=8, t=26), "low", 7000), 20)
bed("cafe", mood("cafe", ss=30, t=26), 20)
bed("bar", mood("crowded-bar", ss=6, t=24), 18)
bed("library", mood("library", ss=30, t=26), 20, at=-27)
bed("sizzle", one(mood("rain-on-tent", ss=30, t=20), "high", 2400), at=-26)
bed("fan", mood("ceiling-fan", t=14), 11)
bed("gym", one(mood("dryer", ss=4, t=20), "low", 2400))
bed("harbor", mood("sailboat", ss=30, t=26), 20)
bed("site", mood("construction-site", ss=20, t=26), 20)
hall = room(3.2, 3200)[:, 0]
c1, c2 = mood("crowd", ss=8, t=30), mood("crowded-bar", ss=8, t=30)
pack = c1[: 28 * SR] + 0.8 * c2[: 28 * SR]
pack = pack + 0.8 * np.interp(np.arange(len(pack)) * 0.84, np.arange(len(pack)), np.roll(pack, 7 * SR))
bed("stadium", fftconvolve(pack, hall)[: len(pack)] * 0.9 + pack * 0.4, 20)
bed("rink", echo(one(mood("laundry-room", ss=4, t=20), "low", 900), 2.6, 0.7, 2600)[: 19 * SR])
pool = mood("rowing-boat", ss=2, t=20)[: 19 * SR] * 0.8 + 0.5 * mood("crowd", ss=30, t=20)[: 19 * SR]
bed("pool", fftconvolve(pool, room(3.4, 3000)[:, 0])[: len(pool)] + pool * 0.25)
bed("tires", one(one(mood("highway", ss=30, t=16), "low", 3400), "high", 90), 12)
bed("diesel", one(mood("submarine", ss=6, t=16), "low", 900) + 0.7 * one(mood("airplane", ss=10, t=16)[: 16 * SR], "low", 420)[: 16 * SR], 12)
bed("bubbling", mood("bubbles", t=6), 4.2)

# -------------------------------------------------------------------- moments
many("step", one(mood("walk-on-gravel", ss=4, t=30), "low", 5200), 5, 0.34, 0.4)
many("snowstep", mood("walk-in-snow", ss=3, t=28), 4, 0.42, 0.45)
many("bird", mood("birds", ss=30, t=60), 6, 1.3, 0.4, gap=2.5)
many("gull", mood("seagulls", ss=2), 4, 1.7, 0.4, gap=3)
many("crow", mood("crows", ss=2), 3, 1.4, 0.35, gap=3)
many("owl", mood("owl"), 2, 3.2, 0.4, gap=3.4)
many("dog", mood("dog-barking"), 3, 1.0, 0.35, gap=1.6)
many("drip", mood("droplets", ss=2), 1, 0.5, 0.4)
many("frog", mood("frog", ss=3), 2, 1.6, 0.35, gap=2.5)
many("splash", mood("rowing-boat", ss=1), 4, 1.1, 0.5, gap=1.6)
many("chime", mood("wind-chimes", ss=3), 3, 3.4, 0.35, gap=6)
many("thunder", mood("thunder"), 3, 6.5, 0.85, gap=8, fade=2.2)
many("shell", mood("fireworks"), 4, 2.0, 0.75, gap=2.4, fade=0.9)
x = mood("church", ss=2, t=16)
shot("church1", x, 0.4, 5)
x = mood("airplane", ss=8, t=6)
k = np.linspace(-1, 1, len(x))
shot("jets1", np.interp(np.cumsum(1.35 - 0.55 * (k + 1) / 2), np.arange(len(x)), np.roll(x, 0)) * np.exp(-((k * 2.6) ** 2)) + 0, 0.9, 1.0)
x = mood("boiling-water", ss=3, t=3)
shot("espresso1", one(x, "high", 700), 0.3, 0.8, 0.3)

# ----------------------------------------------------------------- small stuff
for i, n in enumerate(["glass_001", "glass_004", "glass_006"]):
    shot(f"clink{i + 1}", kit(n), 0.35)
for i, n in enumerate(["drop_001", "drop_004"]):
    shot(f"door{i + 1}", echo(np.interp(np.arange(int(len(kit(n)) / 0.55)) * 0.55, np.arange(len(kit(n))), kit(n)), 0.7, 0.4), 0.6)
shot("tap1", kit("select_001"), 0.34)
shot("tap2", kit("select_002"), 0.34)
shot("open1", kit("open_001"), 0.4)
shot("theme1", kit("maximize_006"), 0.4)


# --------------------------------------------------------------- played music
def piece(name, bpm, beats, parts, size=1.4, swing=0.0, at=-20.0, loop=True, wet=1.0, low=None):
    s = Song(name, bpm, beats, swing, size, 4800)
    for program, notes, k in parts:
        s.play(program, notes, **k)
    y = s.mix + wet * np.stack([fftconvolve(s.wet[:, c], s.ir[:, c])[: len(s.mix)] for c in (0, 1)], 1)
    if loop:
        z = y[: s.n].copy()
        for i in range(s.n, len(y), s.n):
            p = y[i : i + s.n]
            z[: len(p)] += p
        z = z.mean(1)
        if low:
            z = one(np.concatenate([z, z]), "low", low)[len(z) :]
        z *= 10 ** ((at - loudness(z[:, None].repeat(2, 1))) / 20)
        z = np.tanh(z * 1.1) / 1.1
        loops[name] = round(s.n / SR, 4)
        save(name, z, 72, True)
    else:
        return y.mean(1)


drums = dict(bank=128)
# Two bars of cadence for the walk through the arch, four times over.
line = []
for r in range(4):
    t = r * 8
    line += grid("X.xxX.xxX.x.xxX. X.xxX.xxXxXxX.X.", 38, start=t, vel=0.62)
    line += grid("x...x...x..xx... x...x...x.x.x...", 36, start=t, vel=0.9)
    line += grid("..x...x...x...x. ..x...x...x...xx", 47 if r % 2 else 45, start=t, vel=0.5)
    line += grid("X............... ........X.......", 49, start=t, vel=0.5)
piece("drumline", 126, 32, [(0, line, dict(drums, gain=1, send=0.5, loose=0.004))], 2.2)
# What is coming out of the speakers at 237.
B = [45, 45, 41, 43] * 2
house = [(b * 1.0, 36, 0.5, 1) for b in range(32)] + [(b + 0.5, 46, 0.3, 0.5) for b in range(32)] + [(b, 39, 0.4, 0.7) for b in range(1, 32, 2)]
bassline = [(i * 4 + o, B[i] - 12, 0.4, v) for i in range(8) for o, v in ((0.5, 1), (1.25, 0.8), (1.75, 0.9), (2.5, 1), (3.5, 0.9))]
stabs = [(i * 4 + o, n, 0.3, 0.7) for i in range(8) for n in ([57, 60, 64], [57, 60, 64], [57, 60, 65], [59, 62, 67])[i % 4] for o in (0, 0.75, 1.5, 2.75)]
piece("party", 124, 32, [(25, house, dict(drums, gain=1.1)), (38, bassline, dict(gain=1.0, low=1400)), (5, stabs, dict(gain=0.7, send=0.5))], 1.0, low=3200)
# A trio on the Terrace stage.
F = [(41, [57, 60, 63, 67]), (46, [56, 60, 62, 67]), (41, [57, 60, 63, 67]), (41, [57, 60, 63, 67]), (46, [56, 60, 62, 67]), (46, [56, 60, 62, 67]), (41, [57, 60, 63, 67]), (38, [54, 60, 63, 69]), (43, [58, 62, 65, 69]), (36, [58, 62, 64, 69]), (41, [57, 60, 63, 67]), (36, [58, 62, 64, 69])]
walk, comp = [], []
for i, (r, v) in enumerate(F):
    nxt = F[(i + 1) % 12][0]
    walk += [(i * 4 + k, n, 0.9, 0.8) for k, n in enumerate([r, r + 4, r + 7, nxt + (1 if nxt < r + 7 else -1)])]
    comp += [(i * 4 + o, n, 0.5, 0.55) for n in v for o in ((1.5, 3) if i % 2 else (0, 2.5))]
sax = m.tune("""r:1 C5:.5 D5:.5 F5:1 Ab5:.5 F5:.5 | D5:1.5 Bb4:.5 r:2 | r:.5 C5:.5 Eb5:.5 F5:.5 A5:1 G5:1 | F5:2 r:2
 | r:1 D5:.5 F5:.5 Ab5:1 G5:.5 F5:.5 | D5:1 F5:1 Bb4:2 | C5:.5 D5:.5 F5:1 A5:1.5 G5:.5 | F#5:1 Eb5:1 C5:2
 | D5:1 F5:.5 G5:.5 A5:1 F5:1 | E5:1 D5:.5 C5:.5 Bb4:2 | A4:.5 C5:.5 F5:2 r:1 | r:4""", vel=0.7)
ride = [(b, 51, 0.4, 0.55) for b in range(48)] + [(b + 0.5, 51, 0.3, 0.3) for b in range(1, 48, 2)] + [(b, 44, 0.2, 0.5) for b in range(1, 48, 2)]
piece("trio", 148, 48, [(32, walk, dict(gain=0.95)), (0, comp, dict(gain=0.62, low=4200)), (66, sax, dict(gain=0.92, send=0.35, low=4600)), (40, ride, dict(drums, gain=0.5))], 1.3, swing=0.0)
# Fingerpicking in the park.
G = [[43, 59, 62, 67], [40, 59, 64, 67], [48, 60, 64, 67], [50, 57, 62, 66]] * 2
pick_ = []
for i, v in enumerate(G):
    for k, j in enumerate([0, 2, 1, 3, 0, 2, 1, 2]):
        pick_.append((i * 4 + k * 0.5, v[j], 0.9, 0.75 if j == 0 else 0.55))
    if i % 2 == 0:
        pick_ += [(i * 4 + 1, 71, 1, 0.6), (i * 4 + 2.5, 74, 1.2, 0.62)]
    else:
        pick_ += [(i * 4 + 0, 72, 1.4, 0.6), (i * 4 + 2, 71, 1, 0.55), (i * 4 + 3, 69, 0.9, 0.5)]
piece("busker", 104, 32, [(25, pick_, dict(gain=1, send=0.2))], 0.8)
# The carillon, three short calls.
calls = [[(0, 67), (1, 71), (2, 74), (3, 79), (4.5, 74), (6, 71), (7, 67)], [(0, 74), (1, 72), (2, 71), (3.5, 67), (5, 64), (6, 62), (7.5, 55)], [(0, 62), (0, 71), (1.5, 74), (3, 76), (3, 60), (4.5, 74), (6, 71), (6, 55)]]
for i, call in enumerate(calls):
    y = piece("bells", 92, 9, [(14, [(b, n, 3, 0.7) for b, n in call], dict(gain=1, send=0.9)), (10, [(b, n + 12, 2, 0.5) for b, n in call], dict(gain=0.24, send=0.9))], 3.8, loop=False)
    shot(f"bells{i + 1}", y[: int(SR * 8.5)], 0.6, 2.4)
y = piece("ding", 100, 2, [(11, [(0, 76, 1, 0.8), (0.5, 72, 1.5, 0.7)], dict(gain=1, send=0.4))], 1.0, loop=False)
shot("ding1", y[: int(SR * 1.8)], 0.35, 0.9)
y = piece("found", 120, 3, [(8, [(0, 72, 0.5, 0.7), (0.25, 76, 0.5, 0.7), (0.5, 79, 0.5, 0.75), (0.75, 84, 1.6, 0.85)], dict(gain=1, send=0.5)), (46, [(0, 60, 2, 0.6), (0.5, 67, 2, 0.5)], dict(gain=0.4, send=0.5))], 1.6, loop=False)
shot("found1", y[: int(SR * 2.2)], 0.42, 1.0)
y = piece("all", 132, 8, [(56, [(0, 67, 0.5, 0.8), (0.5, 67, 0.4, 0.7), (1, 72, 1, 0.9), (2, 76, 1, 0.9), (3, 79, 3, 1)], dict(gain=0.9, send=0.4)), (57, [(1, 60, 1, 0.8), (2, 64, 1, 0.8), (3, 67, 3, 0.9), (3, 55, 3, 0.8)], dict(gain=0.7, send=0.4)), (0, grid("xxxxX...", 38, start=0, vel=0.6) + [(3, 49, 3, 0.9), (3, 36, 1, 1)], dict(drums, gain=0.8, send=0.3))], 2.2, loop=False)
shot("all1", y[: int(SR * 4)], 0.6, 1.6)
# Applause from the sound bank, with a real crowd under it.
roar = one(mood("crowd", ss=20, t=5), "high", 200)
for i in range(3):
    y = piece("clap", 60, 4, [(126, [(0, 60 + i * 2, 3, 0.8), (0.1, 64 + i, 3, 0.8)], dict(gain=1, send=0.3))], 1.4, loop=False)[: int(SR * 3.4)]
    k = np.linspace(0, 1, len(y))
    r = roar[: len(y)] / np.abs(roar).max() * np.sin(np.pi * k) ** 0.6
    shot(f"cheer{i + 1}", y / np.abs(y).max() * np.sin(np.pi * np.minimum(1, k * 1.1 + 0.08)) + r * 0.9, 0.5, 1.4, 0.2)
shot("clap1", y / np.abs(y).max(), 0.32, 1.6, 0.05)

# ------------------------------------------------------------ games and rooms
def drum(notes, wet=0.5, size=1.4, seconds=1.2, low=None, high=None, bpm=60):
    y = piece("drum", bpm, 4, [(0, [(a, n, 1, v) for a, n, v in notes], dict(drums, gain=1, send=wet, loose=0))], size, loop=False)
    y = y[: int(SR * seconds)]
    if low:
        y = one(y, "low", low)
    if high:
        y = one(y, "high", high)
    return y


for i, n in enumerate([41, 43, 41]):
    shot(f"bounce{i + 1}", drum([(0, n, 0.7), (0.004, 36, 0.4)], 0.7, 2.2, 0.8, low=900 + i * 250), 0.5, 0.4)
for i, n in enumerate([37, 77, 76]):
    shot(f"racket{i + 1}", drum([(0, n, 0.6), (0.002, 45, 0.4)], 0.3, 1.0, 0.5, low=3600), 0.42, 0.3)
for i, n in enumerate([36, 41]):
    shot(f"kick{i + 1}", drum([(0, n, 0.7), (0.003, 64, 0.35)], 0.15, 0.8, 0.45, low=1500), 0.5, 0.3)
for i, n in enumerate([37, 75]):
    shot(f"puck{i + 1}", drum([(0, n, 0.8), (0.002, 36, 0.5)], 1.0, 2.6, 1.6, low=4200), 0.5, 1.0)
for i, n in enumerate([56, 68, 67]):
    shot(f"plates{i + 1}", drum([(0, n, 0.45), (0.05, n, 0.25), (0.006, 41, 0.7)], 0.7, 1.8, 1.2, low=2600), 0.42, 0.8)
rumble = one(mood("submarine", ss=8, t=3), "low", 420)[: int(SR * 1.7)]
rumble = rumble / np.abs(rumble).max() * np.linspace(0.15, 0.7, len(rumble)) ** 1.4
for i in range(2):
    pins = drum([(1.62 + t, n, v) for t, n, v in zip(np.sort(rng.exponential(0.09, 12)), rng.choice([76, 77, 75, 37, 62], 12).tolist(), np.linspace(0.8, 0.3, 12))], 0.8, 1.6, 3.2, low=5200)
    pins = pins / np.abs(pins).max()
    pins[: len(rumble)] += rumble * 0.5
    shot(f"bowl{i + 1}", pins, 0.5, 0.9, 0.2)
for i, n in enumerate([98, 101]):
    y = piece("bikebell", 60, 3, [(9, [(0, n, 0.5, 0.6), (0.17, n, 0.8, 0.7)], dict(gain=1, send=0.2))], 0.8, loop=False)
    shot(f"bikebell{i + 1}", y[: int(SR * 1.2)], 0.24, 0.7)
y = drum([(0, 72, 0.4)], 0.9, 1.8, 1.0, low=5200)
shot("whistle1", y, 0.16, 0.6)
y = piece("loon", 60, 6, [(79, [(0, 69, 0.7, 0.6), (0.62, 74, 1.5, 0.7), (2.0, 69, 0.9, 0.45)], dict(gain=0.7, send=1.6, loose=0))], 4.5, loop=False)
shot("loon1", one(y[: int(SR * 5)], "low", 2400), 0.3, 2.0, 0.1)
y = piece("loon", 60, 6, [(79, [(0, 71, 0.4, 0.5), (0.38, 76, 0.4, 0.6), (0.76, 71, 0.4, 0.5), (1.14, 76, 0.4, 0.6), (1.5, 71, 0.9, 0.4)], dict(gain=0.7, send=1.6, loose=0))], 4.5, loop=False)
shot("loon2", one(y[: int(SR * 4.4)], "low", 2400), 0.26, 2.0, 0.1)
many("hen", mood("chickens", ss=3), 3, 1.1, 0.35, gap=2)
many("key", mood("keyboard"), 5, 0.22, 0.35, gap=0.3, fade=0.1)
many("skate", one(mood("walk-in-snow", ss=20, t=24), "high", 1500), 4, 0.6, 0.35, gap=1.2, fade=0.35)
gust = mood("wind-in-trees", ss=12, t=3)
for i, (long, lo) in enumerate([(1.0, 3000), (1.5, 2200)]):
    k = np.linspace(0, 1, int(SR * long))
    g = one(one(gust[: len(k)], "low", lo), "high", 160)
    shot(f"whoosh{i + 1}", g / np.abs(g).max() * np.sin(np.pi * k**0.7) ** 2, 0.5, 0.3, 0.1)
k = np.linspace(0, 1, int(SR * 1.1))
g = one(mood("dryer", ss=9, t=1.1)[: len(k)], "low", 1600)
shot("glide1", g / np.abs(g).max() * np.sin(np.pi * k) ** 1.2, 0.35, 0.3, 0.1)

print("export const loops =", loops)
print("export const shots =", {k: len(v) for k, v in shots.items()})
