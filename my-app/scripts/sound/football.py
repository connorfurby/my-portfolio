"""Makes the Saturday sounds at Camp Randall: the announcer, the crowd and the hits.

  python3 football.py GeneralUser-GS.sf2 sources ../../public/audio

`sources` holds
  kokoro/  kokoro-en-v0_19 from github.com/k2-fsa/sherpa-onnx releases (Apache 2.0)
  crowd/   the seven ARENA_CROWD_BIG_CHEER files, big1.wav to big7.wav, and
           ud_WhistleReferee.wav as whistle.wav, from github.com/scoy/KoduGameLab (MIT)
  glove/   crowd_*, ball_* and airhorn.wav from
           github.com/oculus-samples/Unity-UltimateGloveBall (MIT)
  impact/  Kenney's impact sounds (CC0)

The announcer is a synthetic voice, not a recording or an impression of anyone.
Also needs onnxruntime and pyworld.
"""
import glob, subprocess, sys
import numpy as np
import onnxruntime, pyworld

FONT, SRC, OUT = sys.argv[1:4]
sys.argv = ["music", FONT, "", OUT]
from music import SR, filt, loudness, room
from scipy.signal import fftconvolve, resample_poly

rng = np.random.default_rng(1913)


def read(path, ss=0, t=None):
    cmd = ["ffmpeg", "-v", "error", "-ss", str(ss)] + (["-t", str(t)] if t else []) + ["-i", glob.glob(f"{SRC}/{path}")[0], "-f", "f32le", "-ar", str(SR), "-ac", "1", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).astype(float)


def one(x, kind, f, order=2):
    return filt(x[:, None], kind, f, order)[:, 0]


def save(name, x, kbps=80, loop=False):
    if loop:
        pad = int(SR * 0.25)
        x = np.concatenate([x[-pad:], x, x[:pad]])
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-ar", "32000", "-c:a", "libmp3lame", "-b:a", f"{kbps}k", f"{OUT}/city/{name}.mp3"],
        input=x.astype(np.float32).tobytes(),
        check=True,
    )


def shot(name, x, peak=0.6, fade=0.08, head=0.002):
    x = x.copy()
    a, b = int(head * SR), int(fade * SR)
    x[:a] *= np.linspace(0, 1, a)
    x[-b:] *= np.linspace(1, 0, b) ** 1.5
    save(name, x * peak / np.abs(x).max())


def bed(name, x, seconds, at, fold=2.0):
    n, f = int(seconds * SR), int(fold * SR)
    y, k = x[: n + f].copy(), np.linspace(0, 1, f)
    y[:f] = y[:f] * np.sqrt(k) + y[n : n + f] * np.sqrt(1 - k)
    y = one(y[:n], "high", 60)
    y *= 10 ** ((at - loudness(y[:, None].repeat(2, 1))) / 20)
    save(name, np.tanh(y / 0.8) * 0.8, 80, True)
    print(name, round(n / SR, 4))


def norm(x):
    return x / np.abs(x).max()


def at(length, *parts):
    """Layers sounds: seconds in, level, sound."""
    y = np.zeros(int(length * SR))
    for t, level, x in parts:
        i = int(t * SR)
        x = x[: len(y) - i]
        y[i : i + len(x)] += level * x
    return y


def pitched(x, k):
    return np.interp(np.arange(int(len(x) / k)) * k, np.arange(len(x)), x)


def ring(x, seconds, amount, bright=3600):
    y = np.concatenate([x, np.zeros(int(SR * seconds))])
    return y + fftconvolve(y, room(seconds, bright)[:, 0])[: len(y)] * amount


def drive(x, k):
    return np.tanh(norm(x) * k) / np.tanh(k)


# ------------------------------------------------------------------ the voice
ids = {}
for line in open(glob.glob(f"{SRC}/kokoro/tokens.txt")[0], encoding="utf8"):
    a, b = line.rstrip("\n").rsplit(" ", 1)
    ids[a or " "] = int(b)
voices = np.fromfile(f"{SRC}/kokoro/voices.bin", np.float32).reshape(11, -1, 256)
net = onnxruntime.InferenceSession(f"{SRC}/kokoro/model.onnx")
VR = 24000


def say(ipa, who, speed):
    t = [ids[c] for c in ipa]
    names = [i.name for i in net.get_inputs()]
    y = net.run(None, dict(zip(names, [np.array([[0, *t, 0]], np.int64), voices[who][len(t)][None], np.array([speed], np.float32)])))[0].ravel()
    loud = np.where(np.abs(y) > 0.012 * np.abs(y).max())[0]
    return y[max(0, loud[0] - 400) : loud[-1] + 1200].astype(float)


def shout(x, stretch, tune, throat=1.06):
    """Respeaks a word with its own timing and melody.

    stretch: (share of the word, how slow) pairs; tune: (share, Hz) pairs.
    """
    f0, t = pyworld.harvest(x, VR, f0_floor=60, f0_ceil=400)
    f0 = pyworld.stonemask(x, f0, t, VR)
    sp, ap = pyworld.cheaptrick(x, f0, t, VR), pyworld.d4c(x, f0, t, VR)
    n = len(f0)
    slow = np.interp(np.arange(n) / n, *zip(*stretch))
    clock = np.concatenate([[0], np.cumsum(slow)])
    where = np.interp(np.arange(int(clock[-1])), clock, np.arange(n + 1))
    i = np.clip(np.round(where).astype(int), 0, n - 1)
    voiced = f0[i] > 0
    # The melody, with a little of the original left in it and some strain.
    k = np.interp(where / n, *zip(*tune))
    mid = np.median(f0[f0 > 0])
    bend = np.where(voiced, (np.maximum(f0[i], 1) / mid) ** 0.25, 1)
    shake = 1 + 0.006 * np.sin(np.arange(len(i)) * 0.005 * 2 * np.pi * 5.4)
    pitch = np.where(voiced, k * bend * shake, 0)
    bins = sp.shape[1]
    # Raised voices are brighter, with the throat a little shorter.
    warp = np.clip(np.arange(bins) / throat, 0, bins - 1)
    lift = 10 ** (np.interp(np.arange(bins) * VR / 2 / (bins - 1), [0, 300, 900, 3200, 8000, 12000], [-5, -3, 2, 7, 5, 0]) / 10)
    sp2 = np.stack([np.interp(warp, np.arange(bins), sp[j]) for j in i]) * lift
    y = pyworld.synthesize(pitch, np.ascontiguousarray(sp2), np.ascontiguousarray(ap[i]), VR)
    y = resample_poly(y, SR // 300, VR // 300)
    # Shouting is all one level.
    env = np.sqrt(np.convolve(y**2, np.ones(1500) / 1500, "same")) + 0.02 * np.abs(y).max()
    return norm(y / env**0.55)


def horns(x):
    """Out of the stadium's speakers: a hard midrange, then the far stands answer."""
    y = one(one(x, "high", 260, 3), "low", 5200, 3)
    y = drive(y, 2.6)
    y = np.concatenate([y, np.zeros(int(SR * 3.2))])
    out = y.copy()
    for wait, level, dull in ((0.19, 0.42, 3200), (0.37, 0.34, 2500), (0.61, 0.22, 1900), (0.93, 0.13, 1500)):
        i = int(wait * SR)
        out[i:] += one(y, "low", dull)[:-i] * level
    return out + fftconvolve(y, room(2.8, 2600)[:, 0])[: len(y)] * 0.32


gap = np.zeros(int(SR * 0.24))
down = shout(
    say("tˈʌtʃdˈaʊn!", 6, 0.86),
    [(0, 1.05), (0.4, 1.0), (0.5, 1.5), (0.62, 2.7), (0.8, 2.5), (0.92, 1.4), (1, 1)],
    [(0, 176), (0.35, 188), (0.45, 226), (0.7, 252), (0.86, 236), (1, 196)],
)
wis = shout(
    say("wɪskˈɑːnsən!", 6, 0.86),
    [(0, 1.1), (0.25, 1.1), (0.38, 1.8), (0.55, 1.9), (0.68, 1.1), (0.85, 1.5), (1, 1.2)],
    [(0, 196), (0.25, 204), (0.36, 262), (0.55, 256), (0.7, 214), (1, 166)],
)
shot("touchdown1", horns(np.concatenate([down, gap, wis])), 0.92, 1.6)
fourth = shout(
    say("fˈoːɹθ dˈaʊn. fˈoːɹ sˈɛkəndz lˈɛft.", 6, 0.92),
    [(0, 1), (1, 1)],
    [(0, 140), (0.2, 150), (0.45, 128), (0.6, 152), (0.85, 138), (1, 112)],
    1.0,
)
shot("fourth1", horns(fourth), 0.7, 1.4)
# The quarterback, out on the field without a microphone.
for i, (ipa, tune) in enumerate([("dˈaʊn!", 172), ("sˈɛt!", 184), ("hˈʌt!", 206), ("hˈʌt!", 218)]):
    x = shout(say(ipa, 5, 1.15), [(0, 1), (1, 1)], [(0, tune), (0.6, tune * 1.08), (1, tune * 0.86)], 1.0)
    shot(f"hut{i + 1}", ring(one(drive(x, 1.6), "high", 180), 1.1, 0.24), 0.6, 0.5)

# ------------------------------------------------------------------ the crowd
big = {i: read(f"crowd/big{i}.wav") for i in range(1, 8)}
cut = lambda i, a, b: big[i][int(a * SR) : int(b * SR)]
wide = fftconvolve(cut(4, 3, 24), room(2.4, 3600)[:, 0])[: 21 * SR]
full = norm(cut(3, 7, 26.5)) + 0.9 * norm(cut(2, 1.5, 21)) + 0.5 * norm(wide)[: int(19.5 * SR)]
bed("roar", full, 17, -17)
rest = one(read("glove/crowd_idle_1.wav")[: int(17.8 * SR)], "low", 5200)
back = one(cut(5, 2, 19.8), "low", 1500)
rest = rest / np.sqrt((rest**2).mean()) + 0.5 * (back / np.sqrt((back**2).mean()))[: len(rest)]
bed("stadium", rest, 15.5, -22)
# The moment itself: seventy thousand people leaving their seats at once.
burst = at(
    8,
    (0, 1.0, norm(cut(6, 21.6, 29))),
    (0.05, 0.9, norm(cut(1, 13.6, 21.4))),
    (0.0, 0.8, norm(read("glove/crowd_hit_reaction_1.wav"))),
    (0.35, 0.7, norm(read("glove/crowd_hit_reaction_2.wav"))),
)
k = np.arange(len(burst)) / SR
shot("erupt1", drive(burst * np.minimum(1, 0.25 + k / 0.45) * np.exp(-np.maximum(0, k - 3) * 0.28), 1.5), 0.9, 2.5, 0.03)
shot("gasp1", read("glove/crowd_hit_reaction_3.wav"), 0.7, 0.8, 0.05)
for i, (n, a) in enumerate([(3, 12), (7, 9.5), (2, 13)]):
    x = cut(n, a, a + 3.8)
    k = np.linspace(0, 1, len(x))
    shot(f"cheer{i + 1}", x * np.sin(np.pi * np.minimum(1, k * 0.95 + 0.05)) ** 0.7, 0.5, 1.4, 0.2)
clap = read("glove/crowd_chant_2.wav", 0.6, 7.8)
shot("chant1", clap, 0.5, 0.6, 0.05)
y = read("glove/airhorn.wav")
shot("horn1", ring(one(y, "low", 3000), 1.6, 0.5, 2400), 0.4, 0.8)

# ------------------------------------------------------------------- the field
hit = lambda name, i=0: norm(read(f"impact/{name}_00{i}.ogg"))
hush = lambda long: rng.normal(size=int(SR * long))


def crack(i):
    """Plastic on plastic: helmets and shoulder pads."""
    y = at(0.4, (0, 1, one(hit("impact_plank_medium", i % 5), "high", 700)), (0.007, 0.8, one(hit("impact_plate_medium", (i + 2) % 5), "high", 1100)[: int(0.07 * SR)]), (0.0, 0.7, one(hit("impact_generic_light", i % 5), "high", 900)))
    return norm(y)


def oof(long, low):
    """The air going out of somebody."""
    x = hush(long)
    k = np.linspace(0, 1, len(x))
    y = sum(one(one(x, "high", f * 0.8), "low", f * 1.25) * g for f, g in ((low, 1), (low * 2.2, 0.6), (2600, 0.16)))
    return norm(y * np.minimum(1, k * 14) * np.exp(-k * 5))


for i in range(6):
    y = at(
        0.75,
        (0, 1.0, pitched(hit("impact_punch_heavy", i % 5), 0.86 + 0.05 * i)),
        (0.004, 0.75, crack(i)),
        (0.012, 0.8, one(hit("impact_soft_heavy", (i + 1) % 5), "low", 900)),
        (0.05 + 0.02 * (i % 3), 0.5, crack(i + 3)),
        (0.03, 0.3, oof(0.26, 380 + 40 * i)),
    )
    shot(f"pads{i + 1}", ring(drive(y, 1.8), 0.7, 0.1), 0.8, 0.4, 0.001)
for i in range(2):
    # A pile: the first hit, more bodies, then the turf.
    y = at(
        1.7,
        (0, 1.1, pitched(hit("impact_punch_heavy", i), 0.7)),
        (0, 0.9, crack(i)),
        (0.02, 0.9, pitched(hit("impact_soft_heavy", i + 1), 0.62)),
        (0.06, 0.4, oof(0.34, 340)),
        (0.13, 0.7, pitched(hit("impact_punch_medium", i + 2), 0.85)),
        (0.15, 0.5, crack(i + 4)),
        (0.27, 0.6, pitched(hit("impact_soft_heavy", 3 + i), 0.8)),
        (0.3, 0.35, crack(i + 1)),
        (0.36, 0.3, oof(0.3, 460)),
        (0.45, 0.5, one(hit("footstep_grass", i + 1), "low", 2500)),
        (0.52, 0.4, pitched(hit("impact_soft_medium", i + 1), 0.7)),
    )
    shot(f"pile{i + 1}", ring(drive(y, 2.0), 1.0, 0.14), 0.9, 0.7, 0.001)
leather = norm(read("glove/ball_hit_1.wav"))
grab = norm(read("glove/ball_grab_1.wav"))
y = at(0.5, (0, 0.8, one(leather, "high", 200)), (0.0, 0.6, hit("impact_soft_medium", 0)), (0.09, 0.9, one(leather, "high", 500)), (0.09, 0.7, grab))
shot("snap1", ring(drive(y, 1.4), 0.6, 0.1), 0.6, 0.3, 0.001)
for i in range(2):
    y = at(0.6, (0, 1, one(leather, "high", 260)), (0.0, 0.8, one(hit("impact_punch_medium", i + 1), "high", 220)), (0.004, 0.5, one(hush(0.05), "high", 1800) * np.exp(-np.linspace(0, 7, int(SR * 0.05))) * 0.35), (0.07, 0.4, hit("impact_soft_medium", i + 2)), (0.075, 0.35, grab))
    shot(f"grab{i + 1}", ring(drive(y, 1.7), 0.9, 0.16), 0.9, 0.4, 0.001)
# The arm comes over, the laces leave the fingers, and the ball turns away.
n = int(SR * 1.9)
k = np.arange(n) / SR
air = hush(1.9)[:n]
swing = one(one(air, "high", 420), "low", 2400) * np.exp(-(((k - 0.13) / 0.075) ** 2))
rip = one(air, "high", 2600) * np.exp(-(((k - 0.2) / 0.02) ** 2)) * 0.5
turn = 9.5 - 1.6 * k
spiral = one(one(air, "high", 700), "low", 2600) * (0.35 + 0.65 * np.maximum(0, np.sin(2 * np.pi * np.cumsum(turn) / SR)) ** 2) * np.minimum(1, np.maximum(0, k - 0.2) * 9) * np.exp(-np.maximum(0, k - 0.3) * 1.9) * 0.42
y = swing + rip + spiral
y += at(1.9, (0.03, 0.12, oof(0.24, 420)))[:n]
shot("pass1", ring(y, 0.7, 0.12)[:n], 0.75, 0.5, 0.01)
for i in range(4):
    y = at(0.3, (0, 1, one(hit("footstep_grass", i), "low", 3800)), (0.0, 0.7, one(hit("impact_soft_medium", i), "low", 420)))
    shot(f"cleat{i + 1}", y, 0.4, 0.12)
y = read("crowd/whistle.wav")
shot("whistle1", ring(one(y[: int(1.25 * SR)], "high", 900), 1.5, 0.22, 4800), 0.3, 0.9)
