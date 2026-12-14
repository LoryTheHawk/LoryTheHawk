"""20 s Baltic cut (Vilnius, Riga, Tallinn): reference cut grid (160 BPM), one continuous shot per location, no text.
Text versions are composited afterwards by texts_baltic.py."""
import sys, subprocess, numpy as np, cv2

SRC, OUT = sys.argv[1], sys.argv[2]
W, H, FPS = 1080, 1920, 30
BEAT = 60 / 160
END_S = 20.0

# (file, start beat, end beat, source start s or None = centred, framing (scale, fx, fy))
SHOTS = [
 ("IMG_2054.mp4",  0,  4, 0.60, (1,    .50, .50)),   # Tallinn: Soviet block facade (opener, title)
 ("IMG_2051.mp4",  4,  6, 0.30, (1,    .50, .50)),   # Tallinn: bus station
 ("IMG_2066.mp4",  6,  7, 1.20, (1,    .50, .50)),   # Tallinn: chimney            } 1-beat burst,
 ("IMG_1873.mp4",  7,  8, 2.00, (2.3,  1.0, .55)),   # Vilnius: crumbling courtyard } a different place
 ("IMG_1981.mp4",  8,  9, 1.50, (1,    .50, .50)),   # Lithuania: roadside station  } on every cut
 ("IMG_1880.mp4",  9, 10, 1.00, (1.3,  .38, .45)),   # Vilnius: bronze statue      }
 ("IMG_2107.mp4", 10, 12, 1.20, (1,    .50, .50)),   # Tallinn: snowed-in car at night, Estonian flag
 ("IMG_1890.mp4", 12, 16, 0.40, (1,    .20, .50)),   # Vilnius: seated sculptures
 ("IMG_1862.mp4", 16, 20, 1.90, (1,    .50, .50)),   # Vilnius: Hotel Panorama, people crossing the snow
 ("IMG_1953.jpeg", 20, 24, 0.0, (1,    .50, .50)),   # Vilnius: Three Crosses in fog (into the music break)
 ("IMG_1958.mp4", 24, 30, 2.40, (1,    .50, .50)),   # Vilnius: snowed-in statue at night (drop)
 ("IMG_1991.mp4", 30, 34, 0.80, (1,    .50, .50)),   # Riga: Central Market hall
 ("IMG_1906.mp4", 34, 40, 2.20, (1,    .50, .50)),   # Vilnius: Gediminas monument
 ("IMG_1890.mp4", 40, 44, 3.40, (1,    .66, .50)),   # Vilnius: snowy square
 ("IMG_2022.mp4", 44, END_S / BEAT, 1.00, (1, .50, .50)),  # Riga: Freedom Monument, tilt up to the statue (finale)
]

def gain_for(sample):
    f = sample.reshape(-1, 3).astype(np.float32); lum = f.mean(1)
    hi = f[lum >= np.percentile(lum, 92)].mean(0)
    g = np.array([246, 238, 232], np.float32) / np.maximum(hi, 1); g = g / g.mean() * min(1.12, 236 / hi.mean())
    return 1 + 0.6 * (g - 1)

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

rng = np.random.default_rng(5)
GRAIN = [cv2.resize(rng.standard_normal((H // 2, W // 2)).astype(np.float32), (W, H))[..., None] * 4.0 for _ in range(6)]
ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS),
                       "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p",
                       "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", OUT], stdin=subprocess.PIPE)
fno = 0
for f, b0, b1, st, (sc, fx, fy) in SHOTS:
    n = round(b1 * BEAT * FPS) - round(b0 * BEAT * FPS)
    path = f"{SRC}/{f}"
    if path.endswith(".jpeg"):
        img = cv2.imread(path); get = lambda i: img; gain = gain_for(img)
    else:
        cap = cv2.VideoCapture(path); nf = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        cap.set(cv2.CAP_PROP_POS_FRAMES, nf // 2); _, smp = cap.read(); gain = gain_for(smp)
        s0 = int(st * FPS)
        assert s0 + n <= nf, (f, s0, n, nf)
        cap.set(cv2.CAP_PROP_POS_FRAMES, s0)
        def get(i, cap=cap): return cap.read()[1]
    print(f"{f:14s} beats {b0:5.1f}-{b1:5.1f}  {n:3d} frames  src {st:.2f}s")
    for j in range(n):
        v = grade(view(get(j), sc, fx, fy), gain) + GRAIN[fno % len(GRAIN)]
        ff.stdin.write(np.clip(v, 0, 255).astype(np.uint8).tobytes()); fno += 1
ff.stdin.close(); ff.wait()
print("frames", fno, fno / FPS)
