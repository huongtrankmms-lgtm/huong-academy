# Bản nhạc nền tự soạn, phong cách K-pop/EDM sôi động, không lời (không dùng mẫu của ai).
import numpy as np, wave, sys
SR = 44100
BPM = 128
BEAT = 60 / BPM
BAR = 4 * BEAT
BARS = 32
N = int(BARS * BAR * SR)
rng = np.random.default_rng(7)

def t_(d): return np.arange(int(d * SR)) / SR
def midi(m): return 440.0 * 2 ** ((m - 69) / 12)

def saw(f, d, maxh=None):
    t = t_(d); out = np.zeros_like(t)
    H = int(min(9000 / f, 40)) if maxh is None else maxh
    for h in range(1, max(H, 1) + 1):
        out += np.sin(2 * np.pi * f * h * t) / h
    return out * 0.6

def square(f, d):
    t = t_(d); out = np.zeros_like(t)
    for h in range(1, int(min(8000 / f, 25)) + 1, 2):
        out += np.sin(2 * np.pi * f * h * t) / h
    return out * 0.8

def env(n, a=0.005, d=0.1, s=0.6, r=0.05):
    e = np.ones(n) * s
    A = int(a * SR); D = int(d * SR); R = int(r * SR)
    A = min(A, n); e[:A] = np.linspace(0, 1, A) if A else e[:A]
    D2 = min(D, n - A)
    if D2 > 0: e[A:A + D2] = np.linspace(1, s, D2)
    R = min(R, n)
    if R: e[-R:] *= np.linspace(1, 0, R)
    return e

def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); z = 0.0
    for i in range(len(x)):
        z = (1 - a) * x[i] + a * z; y[i] = z
    return y

def lp_fast(x, fc):  # 2 lần one-pole bằng lọc IIR vector hóa qua cumsum xấp xỉ -> dùng FFT
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (f / fc) ** 4)
    return np.fft.irfft(X, len(x))

def hp_fast(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= (f / fc) ** 2 / np.sqrt(1 + (f / fc) ** 4)
    return np.fft.irfft(X, len(x))

L = np.zeros(N); Rr = np.zeros(N)
def add(sig, start, gain=1.0, pan=0.0):
    i = int(start * SR)
    if i >= N: return
    sig = sig[: N - i]
    l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    L[i:i + len(sig)] += sig * gain * l * 1.414
    Rr[i:i + len(sig)] += sig * gain * r * 1.414

# ---- âm thanh trống
def kick():
    t = t_(0.35); f = 45 + 110 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 7) + 0.3 * np.exp(-t * 300) * rng.standard_normal(len(t)) * 0.2
KICK = kick()
def clap():
    t = t_(0.3); n = hp_fast(rng.standard_normal(len(t)), 1200)
    e = np.zeros(len(t))
    for o in (0, 0.012, 0.024):
        k = int(o * SR); e[k:] += np.exp(-(t[: len(t) - k]) * 60)
    e += 0.5 * np.exp(-t * 14)
    return n * e * 0.35
CLAP = clap()
def hat(open_=False):
    t = t_(0.25 if open_ else 0.06); n = hp_fast(rng.standard_normal(len(t)), 7000)
    return n * np.exp(-t * (14 if open_ else 70)) * 0.13
HAT, OHAT = hat(), hat(True)
def snare_roll_hit():
    t = t_(0.12); n = hp_fast(rng.standard_normal(len(t)), 900)
    return n * np.exp(-t * 35) * 0.25 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * 0.2
SN = snare_roll_hit()

# ---- hòa âm: Am - F - C - G (la thứ)
PROG = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [48, 52, 55]), (55, [55, 59, 62])]

def supersaw(notes, d, bright=3500):
    out = np.zeros(int(d * SR))
    for m in notes:
        for det in (-0.12, -0.05, 0, 0.05, 0.12):
            out += saw(midi(m + 12) * 2 ** (det / 12), d, maxh=12)
    out = lp_fast(out, bright)
    return out / (len(notes) * 5) * 1.4

def pluck(m, d):
    s = saw(midi(m), d, maxh=14) * 0.5 + square(midi(m), d) * 0.5
    t = t_(d)
    return lp_fast(s * np.exp(-t * 6), 5000) * env(len(t), 0.002, 0.02, 1, 0.03)

def whistle(m, d):
    t = t_(d); vib = 1 + 0.004 * np.sin(2 * np.pi * 5.5 * t) * np.clip(t * 4, 0, 1)
    ph = 2 * np.pi * np.cumsum(midi(m) * vib) / SR
    return (np.sin(ph) + 0.15 * np.sin(2 * ph)) * env(len(t), 0.03, 0.05, 0.9, 0.06)

def bass(m, d):
    s = saw(midi(m - 12), d, maxh=10) * 0.6 + np.sin(2 * np.pi * midi(m - 24) * t_(d)) * 0.9
    return lp_fast(s, 900) * env(len(s), 0.004, 0.05, 0.8, 0.03)

# câu hook (beat tương đối, nốt midi, độ dài beat) – 2 ô nhịp, lặp lại
HOOK = [(0, 69, 0.5), (0.5, 72, 0.5), (1, 76, 0.75), (2, 74, 0.5), (2.5, 72, 0.5), (3, 74, 0.5), (3.5, 76, 0.5),
        (4, 77, 0.75), (5, 76, 0.5), (5.5, 74, 0.5), (6, 72, 0.5), (6.5, 71, 0.5), (7, 72, 0.25), (7.5, 74, 0.5)]
HOOK_B = [(0, 69, 0.5), (0.5, 72, 0.5), (1, 76, 0.75), (2, 79, 0.5), (2.5, 77, 0.5), (3, 76, 0.5), (3.5, 74, 0.5),
          (4, 72, 0.75), (5, 74, 0.5), (5.5, 76, 0.5), (6, 74, 0.75), (7, 71, 0.5), (7.5, 67, 0.5)]

# cấu trúc: intro 4 | build 4 | drop 8 | break 4 | build 4 | drop 8  = 32 ô nhịp, vòng lặp liền mạch
def section(b):
    if b < 4: return "intro"
    if b < 8: return "build"
    if b < 16: return "drop"
    if b < 20: return "break"
    if b < 24: return "build2"
    return "drop2"

duck = np.ones(N)
for b in range(BARS):
    sec = section(b); t0 = b * BAR; root, chord = PROG[b % 4]
    drop = sec.startswith("drop")
    # trống
    for beat in range(4):
        tb = t0 + beat * BEAT
        if drop or (sec in ("build", "build2") and b % 4 >= 0) or (sec == "intro" and b >= 2):
            if not (sec == "intro" and beat % 2): add(KICK, tb, 0.9)
            k = int(tb * SR); m = min(int(0.22 * SR), N - k)
            if m > 0 and (drop or sec.startswith("build")): duck[k:k + m] = np.minimum(duck[k:k + m], 0.35 + 0.65 * np.linspace(0, 1, m) ** 0.6)
        if (drop or sec.startswith("build")) and beat in (1, 3): add(CLAP, tb, 0.8, 0.05)
        add(HAT, tb + BEAT / 2, 0.8 if sec != "break" else 0.5, 0.35)
        if drop: add(OHAT, tb + BEAT / 2, 0.35, -0.3); add(HAT, tb, 0.45, 0.35)
        if drop or sec == "break":
            add(HAT, tb + BEAT * 0.75, 0.35, -0.35)
    # dồn trống cuối đoạn build
    if sec in ("build", "build2") and (b % 4) == 3:
        for k in range(16): add(SN, t0 + k * BEAT / 4, 0.25 + 0.6 * k / 16, 0)
    # hợp âm
    if sec in ("intro", "break"):
        add(supersaw(chord, BAR, 1200 if sec == "intro" else 1800), t0, 0.5, 0)
    elif sec.startswith("build"):
        bright = 1500 + 3500 * ((b % 4) / 4)
        for e in range(8): add(supersaw(chord, BEAT * 0.45, bright), t0 + e * BEAT / 2, 0.45, 0)
    else:
        for e in range(4): add(supersaw(chord, BEAT * 0.4, 5000), t0 + e * BEAT + BEAT / 2, 0.55, 0)
    # bass
    if drop or sec.startswith("build"):
        pat = [0, 0.75, 1.5, 2, 2.75, 3.5] if drop else [0, 1, 2, 3]
        for p in pat: add(bass(root, BEAT * 0.45), t0 + p * BEAT, 0.7)
    # giai điệu
    if drop:
        hook = HOOK if (b // 2) % 2 == 0 else HOOK_B
        if b % 2 == 0:
            for (bt, m, d) in hook: add(pluck(m, d * BEAT), t0 + bt * BEAT, 0.42, -0.1); add(pluck(m + 12, d * BEAT), t0 + bt * BEAT, 0.12, 0.3)
    if sec == "break" and b % 2 == 0:
        for (bt, m, d) in HOOK: add(whistle(m + 12, d * BEAT * 0.95), t0 + bt * BEAT, 0.16, 0.15)

# sidechain cho phần không phải trống: áp dụng toàn bộ nhẹ nhàng (đơn giản)
mix = np.stack([L * (0.55 + 0.45 * duck), Rr * (0.55 + 0.45 * duck)])
# hiệu ứng vang đơn giản (delay chéo)
dl = int(BEAT * 0.75 * SR)
mix[0, dl:] += 0.18 * mix[1, :-dl]; mix[1, dl:] += 0.18 * mix[0, :-dl]
# fade đầu/cuối rất ngắn cho vòng lặp
f = int(0.01 * SR); mix[:, :f] *= np.linspace(0, 1, f); mix[:, -f:] *= np.linspace(1, 0, f)
mix = np.tanh(mix / np.max(np.abs(mix)) * 1.6)
mix = mix / np.max(np.abs(mix)) * 0.89
out = (mix.T * 32767).astype(np.int16)
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
print("ok", N / SR, "s")
