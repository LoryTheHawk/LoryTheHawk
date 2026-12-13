"""20 s cut: reference cut grid (160 BPM), each location appears once, no reused frames, no animated zooms."""
import sys, subprocess, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
SRC, OUT = sys.argv[1], sys.argv[2]
W, H, FPS = 1080, 1920, 30
_e = open(sys.argv[3]).read()
exec(_e[_e.index("def title_layer"):_e.index("TXT, TA = title_layer()")])   # same title as before
BEAT = 60 / 160
END_S = 20.0

# Runs: (source, [cut beats...], framings per shot as (scale, focus) or None=wide)
# Cut beats follow the reference's cut list over its first 20 s.
RUNS = [
 ("A", [0, 4, 6]),                     # intro: hotel at blue hour + title, then people crossing
 ("E", [6, 7, 8, 9, 10, 12]),          # Presidential Palace, flags
 ("F", [12, 14, 16]),                  # Gediminas
 ("C", [16, 18, 19, 20]),              # statue with cane
 ("B", [20, 21, 22, 24]),              # mural + swings (into the music break)
 ("G", [24, 26, 28, 32]),              # night statue on the drop
 ("D", [32, 35, 36, 37, 38, 40]),      # seated sculptures / square
 ("H", [40, 41, 42, 43, 44, 46]),      # gas station
 ("P", [46, 50, END_S / BEAT]),  # Three Crosses in fog, held to the end
]
FILES = {"A": "IMG_1862.mp4", "B": "IMG_1873.mp4", "C": "IMG_1880.mp4", "D": "IMG_1890.mp4", "E": "IMG_1900.mp4",
         "F": "IMG_1906.mp4", "G": "IMG_1958.mp4", "H": "IMG_1981.mp4", "P": "IMG_1953.jpeg"}
# per-shot framing (scale, fx, fy); scale 1 = full 9:16 frame. At most one mild crop change per location.
FRAMING = {
 "A": [(1, .5, .48), (1, .5, .5)],
 "E": [(1, .5, .5), (1, .5, .5), (1.25, .47, .40), (1, .5, .5), (1, .5, .5)],
 "F": [(1, .5, .5), (1.2, .5, .32)],
 "C": [(1, .45, .5), (1, .45, .5), (1.25, .36, .40)],
 "B": [(1, .42, .48), (1, .42, .48), (1, .42, .48)],
 "G": [(1, .5, .5), (1, .5, .5), (1.15, .52, .40)],
 "D": [(1, .20, .5), (1, .20, .5), (1, .66, .5), (1, .20, .5), (1, .66, .5)],
 "H": [(1, .5, .5), (1, .5, .5), (1.2, .6, .6), (1, .5, .5), (1, .5, .5)],
 "P": [(1, .5, .5), (1.15, .5, .46)],
}
START = {"A": [0.0, 2.6]}   # explicit source start times (s); others are spread evenly over the clip

def gain_for(sample):
    f = sample.reshape(-1, 3).astype(np.float32); lum = f.mean(1)
    hi = f[lum >= np.percentile(lum, 92)].mean(0)
    g = np.array([246, 238, 232], np.float32) / np.maximum(hi, 1); g = g / g.mean() * min(1.12, 236 / hi.mean())
    return 1 + 0.75 * (g - 1)

def grade(fr, gain):
    f = fr.astype(np.float32) * gain
    lum = f @ np.array([0.114, 0.587, 0.299], np.float32)
    f = lum[..., None] + (f - lum[..., None]) * 0.86
    f = (f - 128) * 1.07 + 128
    f[..., 0] += 3; f[..., 2] -= 2
    return f

def view(fr, scale, fx, fy):
    h, w = fr.shape[:2]
    bw, bh = (w, w * 16 / 9) if w / h < 9 / 16 else (h * 9 / 16, h)
    cw, ch = bw / scale, bh / scale
    cx = np.clip(fx * w, cw / 2, w - cw / 2); cy = np.clip(fy * h, ch / 2, h - ch / 2)
    k = W / cw
    M = np.float32([[k, 0, W / 2 - k * cx], [0, k, H / 2 - k * cy]])
    return cv2.warpAffine(fr, M, (W, H), flags=cv2.INTER_CUBIC if k > 1.2 else cv2.INTER_AREA, borderMode=cv2.BORDER_REFLECT)

TXT, TA = title_layer()
rng = np.random.default_rng(5)
GRAIN = [cv2.resize(rng.standard_normal((H // 2, W // 2)).astype(np.float32), (W, H))[..., None] * 4.0 for _ in range(6)]

ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS),
                       "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p",
                       "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", OUT], stdin=subprocess.PIPE)
fno = 0; first_shot = True; log = []
for key, cuts in RUNS:
    path = f"{SRC}/{FILES[key]}"
    frames_n = [round(b * BEAT * FPS) for b in cuts]
    lens = [b - a for a, b in zip(frames_n, frames_n[1:])]
    if path.endswith(".jpeg"):
        img = cv2.imread(path); gain = gain_for(img); get = lambda idx: img; nf = 10 ** 9
        starts = [0] * len(lens)
    else:
        cap = cv2.VideoCapture(path); nf = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        cap.set(cv2.CAP_PROP_POS_FRAMES, nf // 2); _, smp = cap.read(); gain = gain_for(smp)
        if key in START: starts = [int(s * FPS) for s in START[key]]
        else:   # spread the shots evenly over the clip, never overlapping
            usable = nf - 12; spare = usable - sum(lens); gap = spare / len(lens)
            starts = []; pos = 6 + gap / 2
            for L in lens: starts.append(int(pos)); pos += L + gap
        state = {"n": -1}
        def get(idx, cap=cap, state=state):
            if idx != state["n"]: cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
            ok, fr = cap.read(); state["n"] = idx + 1
            return fr
    for si, (L, st) in enumerate(zip(lens, starts)):
        sc, fx, fy = FRAMING[key][si]
        log.append(f"{key} shot{si} {L}f src {st/FPS:.2f}-{(st+L)/FPS:.2f}s scale {sc}")
        for j in range(L):
            fr = get(st + j)
            v = grade(view(fr, sc, fx, fy), gain)
            if first_shot: v = v * (1 - TA) + TXT * TA
            v = v + GRAIN[fno % len(GRAIN)]
            ff.stdin.write(np.clip(v, 0, 255).astype(np.uint8).tobytes()); fno += 1
        first_shot = False
ff.stdin.close(); ff.wait()
print("\n".join(log)); print("frames", fno, fno / FPS)
