"""Beat-matched 9:16 edit of the user's Vilnius clips, replicating the reference's cut list (160 BPM grid)."""
import sys, subprocess, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SRC = sys.argv[1]; OUT = sys.argv[2]
W, H, FPS = 1080, 1920, 30
BEAT = 60 / 160
rng = np.random.default_rng(5)

# Reference cut list, in beats (fitted to a 160 BPM grid from scene detection of the reference)
K = [0, 4, 6, 7, 8, 9, 10, 12, 14, 16, 18, 19, 20, 21, 22, 24, 26, 28, 32, 35, 36, 37, 38, 40, 41, 42, 43, 44,
     46, 48, 50, 52, 54, 55, 56, 57, 58, 59, 60, 64, 66, 68, 69, 70, 71, 72, 74, 76, 78, 79, 80, 81, 82, 84, 86,
     87, 88, 89, 90, 92, 94, 96, 97, 98, 99, 100, 101, 102, 104, 106, 108, 112, 114, 115, 116, 117, 118, 119, 120,
     122, 124, 126, 128, 130, 132, 136, 138, 140, 142, 144, 145, 146, 147, 148, 150, 152, 154, 156, 160]
FR = [round(k * BEAT * FPS) for k in K]          # frame index of each cut

# Sources: file, landscape?, wide focus, tight focus, usable start (s)
S = {
 "A": dict(f="IMG_1862.mp4", wide=(0.5, 0.50), tight=(0.50, 0.60), t0=0.0),    # Hotel Panorama, blue hour, people
 "B": dict(f="IMG_1873.mp4", wide=(0.42, 0.48), tight=(0.38, 0.34), t0=0.0),   # mural + swings
 "C": dict(f="IMG_1880.mp4", wide=(0.45, 0.50), tight=(0.33, 0.36), t0=0.0),   # statue with cane
 "D": dict(f="IMG_1890.mp4", wide=(0.20, 0.50), tight=(0.16, 0.32), t0=0.0, alt=(0.66, 0.5)),  # seated sculptures
 "E": dict(f="IMG_1900.mp4", wide=(0.50, 0.50), tight=(0.47, 0.40), t0=0.0),   # palace + flags
 "F": dict(f="IMG_1906.mp4", wide=(0.50, 0.50), tight=(0.50, 0.24), t0=0.0),   # Gediminas
 "G": dict(f="IMG_1958.mp4", wide=(0.50, 0.50), tight=(0.53, 0.30), t0=0.0),   # night statue
 "H": dict(f="IMG_1981.mp4", wide=(0.50, 0.50), tight=(0.60, 0.62), t0=0.0),   # gas station
 "P": dict(f="IMG_1953.jpeg", wide=(0.50, 0.50), tight=(0.50, 0.44), t0=0.0),  # Three Crosses (photo)
}
ORDER = ["F", "E", "C", "D", "B", "H", "A", "E", "G", "F", "P", "C", "D", "B", "A", "H", "E", "F", "C", "D", "B", "G", "A", "E", "F", "H", "C", "D", "B"]
SIZES = [3, 2, 4, 2, 3, 3, 2, 4, 2, 3]
FORCED = {0: "A", 15: "G", K.index(104): "P", K.index(156): "P"}   # title shot, post-break drops, finale

# ---------- build shot plan ----------
# Balanced rotation: every source once per cycle, no back-to-back repeats; a location "run" lasts 2-6 beats like the reference.
nshots = len(K) - 1
POOL = ["A", "B", "C", "D", "E", "F", "G", "H", "P"]
TARGETS = [4, 2, 3, 4, 2, 5, 3, 4, 2, 3]
order = []
prng = np.random.default_rng(21)
while len(order) < 80:
    cyc = list(prng.permutation(POOL))
    if order and cyc[0] == order[-1]: cyc.append(cyc.pop(0))
    order += cyc
plan = []; oi = 0; ti = 0; cur = None; acc = 0; target = 0; g = 0
for i in range(nshots):
    beats = K[i + 1] - K[i]
    if i in FORCED or acc >= target:
        if i in FORCED: cur = FORCED[i]
        else:
            nxt = order[oi]; oi += 1
            if nxt == cur or (i + 1 < nshots and FORCED.get(i + 1) == nxt): nxt = order[oi]; oi += 1
            cur = nxt
        acc = 0; g = 0; target = TARGETS[ti % len(TARGETS)]; ti += 1
    plan.append(dict(src=cur, n=FR[i + 1] - FR[i], g=g, first=(g == 0)))
    acc += beats; g += 1
# ---------- sources ----------
class Src:
    def __init__(self, key, cfg):
        self.cfg = cfg; path = f"{SRC}/{cfg['f']}"
        self.photo = path.lower().endswith((".jpg", ".jpeg"))
        if self.photo:
            im = cv2.imread(path); self.frames = None; self.img = im; self.nf = 10 ** 9
            self.h, self.w = im.shape[:2]; sample = im
        else:
            self.cap = cv2.VideoCapture(path); self.nf = int(self.cap.get(cv2.CAP_PROP_FRAME_COUNT))
            self.w = int(self.cap.get(cv2.CAP_PROP_FRAME_WIDTH)); self.h = int(self.cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
            self.cap.set(cv2.CAP_PROP_POS_FRAMES, self.nf // 2); _, sample = self.cap.read()
        self.cursor = int(cfg["t0"] * FPS); self.uses = 0
        # partial auto white balance: brightest 8% (snow/sky) -> cool neutral white
        f = sample.reshape(-1, 3).astype(np.float32); lum = f.mean(1)
        hi = f[lum >= np.percentile(lum, 92)].mean(0)
        target = np.array([246, 238, 232], np.float32)  # BGR: slightly cool white like the reference
        g = target / np.maximum(hi, 1); g = g / g.mean() * min(1.12, 236 / hi.mean())
        self.gain = 1 + 0.75 * (g - 1)
    def read(self, idx):
        if self.photo: return self.img
        idx = int(np.clip(idx, 0, self.nf - 1))
        if idx != getattr(self, "_next", -1): self.cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
        ok, fr = self.cap.read(); self._next = idx + 1
        if not ok: self.cap.set(cv2.CAP_PROP_POS_FRAMES, idx - 1); _, fr = self.cap.read(); self._next = idx
        return fr
SRCS = {k: Src(k, v) for k, v in S.items()}

def grade(fr, gain):
    f = fr.astype(np.float32) * gain
    lum = f @ np.array([0.114, 0.587, 0.299], np.float32)
    f = lum[..., None] + (f - lum[..., None]) * 0.86          # slightly muted colour
    f = (f - 128) * 1.07 + 128                                # gentle contrast
    f[..., 0] += 3; f[..., 2] -= 2                            # cool cast
    return f

def render_view(src, fr, scale, focus, push):
    """Crop a 9:16 window: scale>=1 zooms in from the largest 9:16 rect; focus = (fx, fy) in source fractions."""
    w, h = src.w, src.h
    bw, bh = (w, w * 16 / 9) if w / h < 9 / 16 else (h * 9 / 16, h)
    s = scale * push
    cw, ch = bw / s, bh / s
    cx = np.clip(focus[0] * w, cw / 2, w - cw / 2); cy = np.clip(focus[1] * h, ch / 2, h - ch / 2)
    k = W / cw
    M = np.float32([[k, 0, W / 2 - k * cx], [0, k, H / 2 - k * cy]])
    return cv2.warpAffine(fr, M, (W, H), flags=cv2.INTER_CUBIC if k > 1.2 else cv2.INTER_AREA, borderMode=cv2.BORDER_REFLECT)

# ---------- title (same layout as reference: two centred lines + flag, heavy white sans with dark shadow) ----------
def title_layer():
    fp = "/usr/share/fonts/opentype/inter/Inter-Black.otf"
    l1, l2 = "Soviet Vilnius", "Lithuania"
    size = 20; font = ImageFont.truetype(fp, size)
    while font.getlength(l1) < W * 0.80: size += 2; font = ImageFont.truetype(fp, size)
    asc, _ = font.getmetrics()
    y1 = int(H * 0.425); y2 = y1 + int(size * 1.12)
    emo = ImageFont.truetype("/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf", 109)
    fl = Image.new("RGBA", (200, 160), (0, 0, 0, 0))
    ImageDraw.Draw(fl).text((0, 0), "\U0001F1F1\U0001F1F9", font=emo, embedded_color=True)
    fl = fl.crop(fl.getbbox()); fh = int(size * 0.80)
    fl = fl.resize((int(fl.width * fh / fl.height), fh), Image.LANCZOS)
    gap = size * 0.3
    x1 = (W - font.getlength(l1)) / 2; x2 = (W - (font.getlength(l2) + gap + fl.width)) / 2
    fx, fy = int(x2 + font.getlength(l2) + gap), int(y2 + (asc - fh) * 0.62)
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(sh)
    for x, y, t in ((x1, y1, l1), (x2, y2, l2)):
        d.text((x + 3, y + 5), t, font=font, fill=(0, 0, 0, 235), stroke_width=7, stroke_fill=(0, 0, 0, 235))
    d.rectangle((fx + 3, fy + 5, fx + fl.width + 3, fy + fh + 5), fill=(0, 0, 0, 150))
    lay = sh.filter(ImageFilter.GaussianBlur(6)); d = ImageDraw.Draw(lay)
    for x, y, t in ((x1, y1, l1), (x2, y2, l2)):
        d.text((x, y), t, font=font, fill=(255, 255, 255, 255), stroke_width=2, stroke_fill=(20, 20, 20, 255))
    lay.alpha_composite(fl, (fx, fy))
    a = np.asarray(lay).astype(np.float32) / 255
    return a[..., :3][..., ::-1] * 255, a[..., 3:4]
TXT, TA = title_layer()

GRAIN = [cv2.resize(rng.standard_normal((H // 2, W // 2)).astype(np.float32), (W, H))[..., None] * 4.0 for _ in range(6)]

# ---------- render ----------
ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS),
                       "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p",
                       "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", OUT], stdin=subprocess.PIPE)
log = []
fno = 0
for i, p in enumerate(plan):
    src = SRCS[p["src"]]; cfg = src.cfg; n = p["n"]
    # jump-cut through the source: consecutive shots of a group step forward in time
    if not src.photo:
        if src.cursor + n > src.nf - 2:            # wrap: reuse from start with a different framing
            src.cursor = int(0.15 * src.nf * (src.uses % 3)); src.uses += 1
        start = src.cursor; src.cursor += n + (6 if p["g"] < 2 else 3)
    else:
        start = 0
    # framing: alternate wide / punch-in inside a group (reference: wide -> closer -> face)
    pattern = [1.0, 1.7, 1.0, 1.35] if src.w < src.h else [1.0, 1.35, 1.0, 1.2]
    scale = pattern[p["g"] % 4]
    focus = cfg["wide"] if scale == 1.0 else cfg["tight"]
    if "alt" in cfg and p["g"] % 4 == 2: focus = cfg["alt"]
    if i == 0: scale, focus = 1.0, (0.5, 0.48)
    # subtle handheld-like drift / push so stills and static clips still move
    push0, push1 = (1.0, 1.05) if (i % 2 == 0) else (1.04, 1.0)
    if src.photo: push0, push1 = (1.0, 1.10) if i == len(plan) - 1 else (1.0, 1.06)
    dx = rng.uniform(-0.012, 0.012); dy = rng.uniform(-0.008, 0.008)
    log.append(f"{i:3d} beat {K[i]:5.1f} {n:3d}f {p['src']} start={start/FPS:5.2f}s scale={scale}")
    for j in range(n):
        u = j / max(n - 1, 1)
        fr = src.read(start + j)
        foc = (focus[0] + dx * u, focus[1] + dy * u)
        v = render_view(src, fr, scale, foc, push0 + (push1 - push0) * u)
        v = grade(v, src.gain)
        if i == 0: v = v * (1 - TA) + TXT * TA
        if i == len(plan) - 1:                  # last shot: settle slightly darker into the hard end
            v = v * (1 - 0.25 * u)
        v = v + GRAIN[fno % len(GRAIN)]
        ff.stdin.write(np.clip(v, 0, 255).astype(np.uint8).tobytes()); fno += 1
ff.stdin.close(); ff.wait()
open(OUT + ".plan.txt", "w").write("\n".join(log))
print("frames", fno, "seconds", fno / FPS)
