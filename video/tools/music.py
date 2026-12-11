"""Procedural music bed for the UPA showcase (no samples, no outside service).

python3 tools/music.py out/music.wav [seconds]

Soft pads, a plucked arpeggio with echo, sub bass and a light beat that follows the
video's chapters: a gentle intro, a steady groove under the demos, a darker progression
under the technical part, and a resolving outro. Mixed quietly so voices sit on top.
"""
import sys, wave
import numpy as np

SR = 48000
OUT = sys.argv[1] if len(sys.argv) > 1 else "music.wav"
DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 570.0
N = int(DUR * SR)
BPM = 96.0
BEAT = 60.0 / BPM
BAR = 4 * BEAT
rng = np.random.default_rng(7)

# chapter times (s): intro, demo 1, demo 2, tech, ending
T_DEMO, T_AI, T_TECH, T_END, T_OUTRO = 86.0, 167.0, 444.0, 527.0, 558.0

def midi(n): return 440.0 * 2 ** ((n - 69) / 12)

# progressions (MIDI chord tones); each chord lasts two bars
BRIGHT = [[50, 57, 61, 64, 66], [47, 54, 57, 61, 62], [43, 50, 54, 57, 62], [45, 52, 57, 59, 64]]   # Dmaj9 Bm9 Gmaj7 A6sus
DARK = [[47, 54, 57, 62, 66], [43, 50, 55, 59, 62], [50, 57, 62, 64, 66], [45, 52, 57, 61, 64]]     # Bm G D A
def chord_at(t):
    prog = DARK if T_TECH <= t < T_END else BRIGHT
    return prog[int(t // (2 * BAR)) % 4]

L = np.zeros(N); R = np.zeros(N)
def add(buf, start, sig):
    i = int(start * SR)
    if i >= N: return
    j = min(N, i + len(sig)); buf[i:j] += sig[: j - i]

def env_adsr(n, a, r):
    e = np.ones(n); na, nr = int(a * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, 1, na) ** 2
    if nr: e[-nr:] *= np.linspace(1, 0, nr) ** 1.5
    return e

# ---------- pad: additive, slightly detuned, slow swell per chord ----------
pad_L = np.zeros(N); pad_R = np.zeros(N)
step = 2 * BAR
t = 0.0
while t < DUR:
    ch = chord_at(t + 0.01)
    seg = step + 2.0
    n = int(seg * SR); tt = np.arange(n) / SR
    e = env_adsr(n, 1.6, 2.2)
    for k, note in enumerate(ch):
        f = midi(note + 12 if note < 52 else note)
        for side, det in ((pad_L, -0.11), (pad_R, 0.13)):
            ph = rng.uniform(0, 2 * np.pi)
            s = np.zeros(n)
            for h, amp in ((1, 1.0), (2, 0.32), (3, 0.14), (4, 0.06)):
                s += amp * np.sin(2 * np.pi * (f + det * h) * h * tt + ph * h)
            add(side, t, s * e * (0.05 if k else 0.06))
    t += step
lfo = 0.85 + 0.15 * np.sin(2 * np.pi * np.arange(N) / SR / 9.0)
pad_L *= lfo; pad_R *= lfo

# ---------- pluck arpeggio (8th notes) ----------
pl = np.zeros(N)
pat = [0, 2, 3, 4, 3, 2, 4, 1]
nlen = int(1.1 * SR); tn = np.arange(nlen) / SR
eb = np.exp(-tn / 0.28) * (1 - np.exp(-tn / 0.004))
t = 0.0; i = 0
while t < DUR:
    ch = chord_at(t)
    note = ch[pat[i % 8]] + 12
    f = midi(note)
    s = (np.sin(2 * np.pi * f * tn) + 0.28 * np.sin(4 * np.pi * f * tn) + 0.08 * np.sin(6 * np.pi * f * tn)) * eb
    vel = 0.75 + 0.25 * (i % 2 == 0)
    add(pl, t, s * vel * 0.045)
    t += BEAT / 2; i += 1
# dotted-8th echo, ping-ponged
d = int(0.75 * BEAT * SR)
pl_L = pl.copy(); pl_R = pl.copy()
for k in range(1, 6):
    g = 0.42 ** k
    tgt = pl_L if k % 2 else pl_R
    tgt[k * d:] += pl[: N - k * d] * g

# ---------- sub bass, kick, hats ----------
sub = np.zeros(N); kick = np.zeros(N); hat = np.zeros(N)
klen = int(0.42 * SR); tk = np.arange(klen) / SR
kf = 44 + 70 * np.exp(-tk / 0.035)
ks = np.sin(2 * np.pi * np.cumsum(kf) / SR) * np.exp(-tk / 0.16)
hlen = int(0.07 * SR)
hn = rng.standard_normal(hlen); hn = np.diff(np.concatenate([[0], hn])) * np.exp(-np.arange(hlen) / SR / 0.018)
b = 0
while b * BEAT < DUR:
    tb = b * BEAT
    if b % 4 == 0:
        ch = chord_at(tb + 0.01)
        n = int(BAR * SR); tt = np.arange(n) / SR
        f = midi(ch[0] - 12)
        add(sub, tb, np.sin(2 * np.pi * f * tt) * env_adsr(n, 0.05, 0.4) * 0.065)
    add(kick, tb, ks * (0.12 if b % 2 == 0 else 0.08))
    add(hat, tb + BEAT / 2, hn * 0.05)
    b += 1
# sidechain-style pump on the pads and sub, keyed by the beat
tt = np.arange(N) / SR
pump = 1 - 0.22 * np.exp(-((tt % BEAT) / 0.12))

# ---------- arrangement curves ----------
def ramp(t0, t1, a, b_):
    return np.clip((tt - t0) / max(1e-6, t1 - t0), 0, 1) * (b_ - a) + a
def gate(t0, t1, fade=3.0):
    return np.clip((tt - t0) / fade, 0, 1) * np.clip((t1 - tt) / fade, 0, 1)

beat_on = gate(T_DEMO - 2, T_OUTRO + 4, 4.0) * (1 - 0.45 * gate(T_TECH, T_END, 2.0))
pluck_on = np.maximum(ramp(4, 20, 0, 1) * (tt < T_OUTRO + 6), 0) * np.clip((T_OUTRO + 8 - tt) / 6, 0, 1)
sub_on = gate(20, T_OUTRO + 6, 6.0)
master = np.clip(tt / 4.0, 0, 1) * np.clip((DUR - tt) / 6.0, 0, 1)

L = (pad_L * pump + pl_L * pluck_on + (sub * pump) * sub_on + kick * beat_on + hat * beat_on * 0.8)
R = (pad_R * pump + pl_R * pluck_on + (sub * pump) * sub_on + kick * beat_on + hat * beat_on * 1.1)

# ---------- small room reverb (FFT convolution with a decaying-noise impulse) ----------
irn = int(2.2 * SR); ti = np.arange(irn) / SR
def ir(seed):
    r = np.random.default_rng(seed).standard_normal(irn) * np.exp(-ti / 0.55)
    # darken: simple moving-average low-pass
    k = 12; r = np.convolve(r, np.ones(k) / k, mode="same")
    return r / np.sqrt(np.sum(r ** 2))
def conv(x, h):
    B = 1 << 19; out = np.zeros(len(x) + len(h)); H = np.fft.rfft(h, B + len(h))
    for s0 in range(0, len(x), B):
        seg = x[s0:s0 + B]; y = np.fft.irfft(np.fft.rfft(seg, B + len(h)) * H)[: len(seg) + len(h) - 1]
        out[s0:s0 + len(y)] += y
    return out[: len(x)]
wet = 0.22
L = L + wet * conv(pad_L * 0.6 + pl_L, ir(1))
R = R + wet * conv(pad_R * 0.6 + pl_R, ir(2))
L *= master; R *= master

# gentle tilt (remove extreme lows below the kick) and normalise to a quiet bed
def hp(x, fc=28.0):
    k = int(SR / fc); c = np.cumsum(np.concatenate([[0.0], x]))
    ma = (c[k:] - c[:-k]) / k
    ma = np.concatenate([np.full(k // 2, ma[0]), ma, np.full(len(x) - len(ma) - k // 2, ma[-1])])
    return x - ma
L = hp(L); R = hp(R)
peak = max(np.abs(L).max(), np.abs(R).max())
g = 0.5 / peak
L *= g; R *= g
pcm = np.stack([L, R], 1)
pcm = np.clip(pcm, -1, 1)
with wave.open(OUT, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((pcm * 32767).astype("<i2").tobytes())
print(OUT, f"{DUR:.0f}s", f"peak gain {g:.3f}")
