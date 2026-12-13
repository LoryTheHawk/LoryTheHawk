"""Original dark synth / post-punk track: 160 BPM, F minor, muffled lo-fi master, 160 beats (60 s)."""
import sys, numpy as np
from scipy.signal import butter, lfilter, sosfilt, fftconvolve
from scipy.io import wavfile

SR = 44100; BPM = 160; BEAT = 60 / BPM
NB = 160
DUR = NB * BEAT + 0.6
N = int(DUR * SR)
rng = np.random.default_rng(11)
BREAKS = [(22.5, 24), (102.5, 104)]   # silence/filter dips like the reference

def T(n): return np.arange(n) / SR
def midi(m): return 440 * 2 ** ((m - 69) / 12)
def lp(x, fc, o=2): return sosfilt(butter(o, fc / (SR / 2), 'low', output='sos'), x)
def hp(x, fc, o=2): return sosfilt(butter(o, fc / (SR / 2), 'high', output='sos'), x)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo / (SR / 2), hi / (SR / 2)], 'band', output='sos'), x)
def saw(f, n, ph=0.0): return 2 * ((f * T(n) + ph) % 1) - 1
def adsr(n, a, d, s, r):
    e = np.full(n, s, float); A, D, R = int(a * SR), int(d * SR), min(int(r * SR), n)
    if A: e[:A] = np.linspace(0, 1, A)
    e[A:A + D] = np.linspace(1, s, len(e[A:A + D]))
    if R: e[-R:] *= np.linspace(1, 0, R)
    return e
def place(buf, x, t, g=1.0):
    i = int(t * SR); j = min(N, i + len(x))
    if 0 <= i < N: buf[i:j] += g * x[:j - i]
def in_break(b): return any(s <= b < e for s, e in BREAKS)

kick_b = np.zeros(N); snare_b = np.zeros(N); hat_b = np.zeros(N)
bass_b = np.zeros(N); pad_b = np.zeros((2, N)); lead_b = np.zeros(N); arp_b = np.zeros(N)

def kick():
    n = int(0.3 * SR); t = T(n); f = 48 + 95 * np.exp(-t * 30)
    return np.tanh(2.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 10))
def snare():
    n = int(0.35 * SR); t = T(n)
    return 0.7 * bp(rng.standard_normal(n), 900, 5000) * np.exp(-t * 11) + 0.4 * np.sin(2 * np.pi * 185 * t) * np.exp(-t * 20)
def hat():
    n = int(0.06 * SR); return hp(rng.standard_normal(n), 6500, 4) * np.exp(-T(n) * 60)
K, S = kick(), snare()

for b in range(NB):
    if in_break(b): continue
    tb = b * BEAT
    place(kick_b, K, tb, 0.42)                       # four on the floor
    if b % 2 == 1: place(snare_b, S, tb, 0.5)
    if b >= 8: place(hat_b, hat(), tb + BEAT / 2, 0.22)

# riser + reverse-swell into each break re-entry
for s, e in BREAKS:
    n = int((e - s) * BEAT * SR); t = T(n)
    place(hat_b, hp(rng.standard_normal(n), 1500) * (t / t[-1]) ** 2, s * BEAT, 0.25)

prog = [[53, 56, 60], [49, 53, 56], [56, 60, 63], [51, 55, 58]]   # Fm Db Ab Eb
roots = [41, 37, 44, 39]
for bar in range(NB // 4):
    ci = bar % 4; t0 = bar * 4 * BEAT
    for e8 in range(8):
        b = bar * 4 + e8 / 2
        if in_break(b): continue
        n = int(BEAT / 2 * SR * 0.9)
        f = midi(roots[ci] - 12 + (12 if e8 % 4 == 3 else 0))
        x = 0.5 * (saw(f, n) + saw(f * 1.005, n, 0.37))
        place(bass_b, lp(x, 700) * adsr(n, 0.003, 0.06, 0.65, 0.02), t0 + e8 * BEAT / 2, 0.45)
    n = int(4 * BEAT * SR)
    for ch in range(2):
        x = np.zeros(n)
        for m in prog[ci]:
            for det in (-0.007, 0.007):
                x += saw(midi(m + 12) * (1 + det * (1 if ch else -1)), n, rng.random())
        place(pad_b[ch], lp(x, 1400) * adsr(n, 0.08, 0.2, 0.85, 0.15), t0, 0.08)
    # 16th-note arpeggio from beat 24 on (the "busy" mid-section)
    if bar >= 6:
        for s16 in range(16):
            b = bar * 4 + s16 / 4
            if in_break(b): continue
            m = prog[ci][s16 % 3] + 24 + (0 if s16 % 8 < 4 else -12)
            n = int(BEAT / 4 * SR)
            x = np.sign(np.sin(2 * np.pi * midi(m) * T(n))) * adsr(n, 0.002, 0.05, 0.3, 0.02)
            place(arp_b, lp(x, 2200), t0 + s16 * BEAT / 4, 0.05)

# vocal-like lead (formant-filtered saw), melancholic phrase in F minor, 8 bars, repeated
phrase = [(0, 72, 2), (2, 72, 1), (3, 70, 1), (4, 68, 3), (7, 67, 1),
          (8, 68, 2), (10, 70, 2), (12, 72, 4),
          (16, 75, 2), (18, 73, 1), (19, 72, 1), (20, 70, 3), (23, 68, 1),
          (24, 67, 2), (26, 68, 1), (27, 67, 1), (28, 65, 4)]
def vox(m_from, m, L):
    n = int(L * BEAT * SR); t = T(n)
    glide = np.minimum(t / 0.06, 1)
    f = midi(m_from + (m - m_from) * glide) * (1 + 0.006 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(t / 0.3, 1))
    ph = np.cumsum(f) / SR
    src = 2 * (ph % 1) - 1
    x = bp(src, 600, 900) * 1.0 + bp(src, 1050, 1350) * 0.6 + bp(src, 2300, 2700) * 0.15
    return x * adsr(n, 0.03, 0.1, 0.85, min(0.15, L * BEAT * 0.3))
for start in (24, 56, 104, 136):
    prev = 65
    for b, m, L in phrase:
        bb = start + b
        if bb >= NB or in_break(bb): continue
        place(lead_b, vox(prev, m, L), bb * BEAT, 0.6); prev = m

# --- mix
def ir(sec, dec):
    n = int(sec * SR); r = rng.standard_normal((2, n)) * np.exp(-np.arange(n) / (dec * SR)); r[:, 0] = 1
    return r / np.abs(r).sum(axis=1, keepdims=True) * 16
IR = ir(2.5, 0.6)
def st(x, wet):
    return np.stack([x + wet * fftconvolve(x, IR[c])[:N] for c in range(2)])
mix = st(kick_b, 0.03) + st(snare_b, 0.5) + st(hat_b, 0.15) + st(bass_b, 0.04) \
    + st(arp_b, 0.4) + st(lead_b, 0.7)
for c in range(2): mix[c] += pad_b[c] + 0.6 * fftconvolve(pad_b[c], IR[c])[:N]

# sidechain pump on everything but kick (dark synth feel)
t = T(N); ph = (t % BEAT) / BEAT
pump = 0.75 + 0.25 * np.minimum(ph / 0.35, 1)
mix = mix * pump + np.stack([kick_b, kick_b]) * 0.0
# break dips: duck to near silence with a short tail, like the reference
for s, e in BREAKS:
    i, j = int(s * BEAT * SR), int(e * BEAT * SR)
    env = np.ones(N); env[i:j] = np.linspace(0.35, 0.05, j - i)
    mix *= env
# lo-fi master: muffled top end, saturation, slight wow, hiss
for c in range(2): mix[c] = lp(mix[c], 4800, 4)
mix = np.tanh(mix * 2.0) / np.tanh(2.0)
for c in range(2): mix[c] += lp(rng.standard_normal(N), 4000) * 0.0025
# abrupt end after the last beat (short tail), fade-in over first 80 ms
end = int(NB * BEAT * SR); mix[:, end:] *= np.exp(-np.arange(N - end) / (0.12 * SR))
mix[:, :int(0.08 * SR)] *= np.linspace(0, 1, int(0.08 * SR))
mix /= np.abs(mix).max() * 1.1
wavfile.write(sys.argv[1], SR, (mix.T * 32767).astype(np.int16))
print("dur", DUR)
