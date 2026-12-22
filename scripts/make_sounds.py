"""Synthesises every sound from scratch, so the game ships no third-party audio. Needs numpy. Run: python3 scripts/make_sounds.py"""
import os, wave
import numpy as np
R = 22050
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sounds')
rng = np.random.default_rng(11)

def write(name, x, level=.88):
    x = x / max(1e-6, np.abs(x).max()) * level
    with wave.open(os.path.join(OUT, name + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(R)
        w.writeframes((x * 32767).astype('<i2').tobytes())
def tone(f, secs, partials=((1, 1),), decay=6., attack=.004, to=None, vib=0., vibrate=5.5):
    n = int(R * secs); t = np.arange(n) / R
    fr = np.full(n, float(f)) if to is None else f * (to / f) ** (t / secs)
    fr = fr * (1 + vib * np.sin(2 * np.pi * vibrate * t))
    ph = 2 * np.pi * np.cumsum(fr) / R
    y = sum(a * np.sin(k * ph) for k, a in partials)
    return y * np.minimum(1, t / attack) * np.exp(-decay * t) * np.minimum(1, (n - np.arange(n)) / 120)
def noise(secs, decay, bright=1.):
    n = int(R * secs); x = rng.uniform(-1, 1, n)
    k = max(1, int(round(1 / bright))); x = np.convolve(x, np.ones(k) / k, 'same')
    return x * np.exp(-decay * np.arange(n) / R)
def mix(*parts):
    out = np.zeros(max(int(at * R) + len(d) for at, d, _ in parts))
    for at, d, g in parts: k = int(at * R); out[k:k + len(d)] += d * g
    return out
ORGAN = ((1, 1), (2, .5), (3, .25), (4, .12))
SAX = ((1, 1), (2, .7), (3, .5), (4, .3), (5, .18), (6, .1))
PIANO = ((1, 1), (2, .45), (3, .18), (4, .1))
BELL = ((1, 1), (2.76, .55), (5.4, .3), (8.9, .12))

write('tap', mix((0, tone(900, .05, decay=70, to=600), 1), (0, noise(.02, 200), .5)))            # a switch on a chrome counter
write('catch', mix((0, tone(392, .3, ((1, 1), (4, .3)), 14), 1), (0, noise(.05, 90, .4), .5)))      # plate "tock", played higher each time
write('silly', mix((0, tone(170, .4, ((1, 1), (2, .4)), 5, to=430, vib=.09, vibrate=17), 1)))      # rubbery boing
write('toss', mix((0, tone(420, .28, decay=6, to=1500), .8), (0, noise(.22, 12, .5), .5)))        # slide-whistle flick
write('bell', mix((0, tone(1568, .9, BELL, 5.5), 1), (.13, tone(1568, 1., BELL, 5), .9)))           # the counter bell: order up
write('giggle', mix(*[(i * .1, tone(f, .09, SAX[:4], 9, to=f * .8, attack=.012), 1 - i * .1) for i, f in enumerate((520, 560, 500, 540, 470, 430))]))
write('sparkle', mix((0, tone(1319, .25, decay=14), .8), (.06, tone(1976, .35, decay=11), .8)))
write('best', mix(*[(t, tone(f, .5, ORGAN, 4), .6) for t, f in ((0, 349), (.13, 440), (.26, 523), (.39, 698), (.39, 523), (.39, 440))], (.39, noise(.5, 7), .25)))

# Music: an original 16-bar doo-wop shuffle in F, 104 beats a minute. Triplet piano, upright bass, finger snaps, a crooning
# sax for the A parts and a little organ answer in the B part. 12 triplet steps to a bar; tails wrap round to the start.
beat = 60 / 104; step = beat / 3
total = int(R * beat * 64); music = np.zeros(total)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(bar, st, d, g):
    k = int((bar * 12 + st) * step * R); i = (k + np.arange(len(d))) % total
    np.add.at(music, i, d * g)
F_, Dm, Bb, C7, Gm = (41, (65, 69, 72)), (38, (65, 69, 74)), (46, (65, 70, 74)), (36, (64, 70, 72)), (43, (67, 70, 74))
bars = [F_, Dm, Bb, C7, F_, Dm, Gm, C7, Bb, Bb, F_, Dm, Gm, C7, F_, C7]
# (step, note, length in steps) for each bar
sax = {0: [(0, 72, 5), (6, 69, 2), (8, 72, 1), (9, 74, 3)], 1: [(0, 72, 3), (5, 69, 1), (6, 65, 5)], 2: [(0, 70, 5), (6, 69, 2), (8, 70, 1), (9, 74, 3)], 3: [(0, 72, 8), (9, 67, 2), (11, 70, 1)],
       4: [(0, 72, 5), (6, 76, 2), (8, 77, 1), (9, 76, 3)], 5: [(0, 74, 3), (5, 72, 1), (6, 69, 5)], 6: [(0, 70, 3), (3, 69, 2), (5, 67, 1), (6, 70, 5)], 7: [(0, 69, 3), (3, 67, 6)],
       12: [(0, 74, 3), (3, 72, 2), (5, 70, 1), (6, 67, 5)], 13: [(0, 70, 3), (3, 69, 2), (5, 67, 1), (6, 64, 5)], 14: [(0, 65, 10)]}
organ = {8: [(2, 77), (3, 74), (5, 70), (8, 74), (9, 77)], 9: [(2, 79), (3, 77), (5, 74)], 10: [(2, 77), (3, 72), (5, 69), (8, 72), (9, 77)], 11: [(2, 81), (3, 77), (5, 74)], 15: [(6, 72), (7, 74), (8, 76), (9, 79)]}
for b, (root, ch) in enumerate(bars):
    fifth = root + 7 if root + 7 <= 48 else root - 5
    for st, m in ((0, root), (3, root), (5, root), (6, fifth), (9, root + 4 if b % 2 else fifth), (11, root)):
        add(b, st, tone(hz(m), .42, ((1, 1), (2, .35), (3, .1)), 5.5), .55)
    for st in range(12):
        for m in ch: add(b, st, tone(hz(m), .3, PIANO, 9), (.085 if st % 3 == 0 else .05))
    for st in (3, 9): add(b, st, noise(.09, 45), .22); add(b, st, tone(1900, .03, decay=80), .12)
    for st in (0, 2, 3, 5, 6, 8, 9, 11): add(b, st, noise(.05, 70), .06 if st % 3 else .035)
    for st, m, n in sax.get(b, []): add(b, st, tone(hz(m - 12), n * step + .06, SAX, 1.1, .03, vib=.006), .15)
    for st, m in organ.get(b, []): add(b, st, tone(hz(m), .3, ORGAN, 5), .16)
write('music', music)
