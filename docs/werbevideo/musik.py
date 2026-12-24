"""Erzeugt musik.wav für das Werbevideo (nur Standardbibliothek, keine fremden Samples).

100 BPM, 4/4, 15 Takte = 36 s. Takt 0–3 nur Fläche und Arpeggio, ab Takt 4 (Logo) Bass und
Schlagzeug, Takt 14 ein ausklingender Schlussakkord. Die Szenenwechsel in video.html liegen auf
denselben Taktgrenzen.
"""
import math
import os
import random
import struct
import wave

RATE = 44100
BPM = 100
BEAT = 60 / BPM
BAR = 4 * BEAT
BARS = 15
N = int(BARS * BAR * RATE)
buf = [0.0] * N
random.seed(7)


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def add(start, length, fn):
    """fn(t) liefert den Wert zur Zeit t seit Beginn der Note."""
    i0 = max(0, int(start * RATE))
    i1 = min(N, int((start + length) * RATE))
    for i in range(i0, i1):
        buf[i] += fn((i - i0) / RATE)


def pad(start, length, notes, vol=0.05):
    rel = 0.8
    def fn(t):
        env = min(1, t / 0.5) * (1 if t < length - rel else max(0, (length - t) / rel))
        s = 0
        for f in notes:
            for d in (-0.15, 0.15):                      # leicht verstimmte Paare = breiter Klang
                w = 2 * math.pi * f * (1 + d / 100) * t
                s += math.sin(w) + 0.25 * math.sin(2 * w) + 0.08 * math.sin(3 * w)
        return vol * env * s
    add(start, length, fn)


def pluck(start, f, vol=0.11, decay=0.22):
    def fn(t):
        w = 2 * math.pi * f * t
        return vol * math.exp(-t / decay) * min(1, t / 0.004) * (math.sin(w) + 0.35 * math.sin(2 * w) + 0.1 * math.sin(4 * w))
    add(start, decay * 5, fn)


def bass(start, f, length, vol=0.22):
    def fn(t):
        env = min(1, t / 0.01) * math.exp(-t / 0.5) * (1 if t < length - 0.05 else max(0, (length - t) / 0.05))
        w = 2 * math.pi * f * t
        return vol * env * (math.sin(w) + 0.2 * math.sin(2 * w))
    add(start, length, fn)


def kick(start, vol=0.5):
    def fn(t):
        f = 45 + 85 * math.exp(-t / 0.035)
        ph = 2 * math.pi * (45 * t + 85 * 0.035 * (1 - math.exp(-t / 0.035)))
        return vol * math.exp(-t / 0.16) * math.sin(ph)
    add(start, 0.45, fn)


def hat(start, vol=0.045, decay=0.03):
    last = [0.0]
    def fn(t):
        n = random.uniform(-1, 1)
        s = n - last[0]                                  # einfacher Hochpass
        last[0] = n
        return vol * math.exp(-t / decay) * s
    add(start, decay * 6, fn)


def clap(start, vol=0.08):
    def fn(t):
        bursts = sum(math.exp(-max(0, t - o) / 0.012) for o in (0, 0.011, 0.022) if t >= o)
        return vol * random.uniform(-1, 1) * (bursts / 3 + 0.6 * math.exp(-t / 0.12))
    add(start, 0.4, fn)


def swell(start, length, vol=0.06):
    last = [0.0]
    def fn(t):
        n = random.uniform(-1, 1)
        last[0] = 0.92 * last[0] + 0.08 * n               # Tiefpass: weiches Rauschen
        return vol * (t / length) ** 2.5 * last[0] * 6
    add(start, length, fn)


# Akkorde (MIDI): Cmaj7, Am7, Fmaj7, G6/sus – freundlich, ohne Spannung
CHORDS = [
    ([48], [60, 64, 67, 71]),
    ([45], [57, 60, 64, 67]),
    ([41], [57, 60, 65, 69]),
    ([43], [59, 62, 67, 69]),
]
ARP = [0, 1, 2, 3, 2, 1, 2, 3]

for bar in range(BARS):
    t0 = bar * BAR
    root, chord = CHORDS[bar % 4]
    if bar == BARS - 1:                                    # Schluss: C-Dur mit None, klingt aus
        pad(t0, BAR, [hz(n) for n in (60, 64, 67, 71, 74)], vol=0.05)
        bass(t0, hz(36), BAR, vol=0.2)
        for j, n in enumerate((72, 76, 79, 83, 86)):
            pluck(t0 + j * BEAT / 2, hz(n), vol=0.08, decay=0.5)
        kick(t0, vol=0.4)
        break
    pad(t0, BAR + 0.8, [hz(n) for n in chord])
    for j in range(8):                                     # Achtel-Arpeggio eine Oktave höher
        pluck(t0 + j * BEAT / 2, hz(chord[ARP[j]] + 12), vol=0.07 if bar < 4 else 0.09)
    if bar >= 4:
        for b in range(4):
            kick(t0 + b * BEAT)
            hat(t0 + b * BEAT + BEAT / 2)
            if b in (1, 3):
                clap(t0 + b * BEAT)
        bass(t0, hz(root[0]), BEAT * 1.5)
        bass(t0 + BEAT * 1.5, hz(root[0]), BEAT)
        bass(t0 + BEAT * 2.5, hz(root[0] + 12 if bar % 2 else root[0]), BEAT * 1.5)
    if bar == 3:                                           # Anlauf auf das Logo
        swell(t0 + BAR * 0.5, BAR * 0.5)

# Mastern: weich begrenzen, ein- und ausblenden, auf -1 dBFS normalisieren
fade_in, fade_out = int(0.2 * RATE), int(2.0 * RATE)
for i in range(N):
    x = math.tanh(buf[i] * 1.3)
    if i < fade_in:
        x *= i / fade_in
    if i > N - fade_out:
        x *= (N - i) / fade_out
    buf[i] = x
peak = max(abs(x) for x in buf) or 1
gain = 0.89 / peak

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'musik.wav')
with wave.open(out, 'wb') as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(RATE)
    w.writeframes(b''.join(struct.pack('<h', int(x * gain * 32767)) for x in buf))
print('geschrieben:', out, f'{N / RATE:.1f} s')
