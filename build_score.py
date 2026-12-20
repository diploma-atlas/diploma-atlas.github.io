"""Rebuild either Diploma Atlas stereo score with NumPy and ffmpeg.

Run python build_score.py for Orbit or python build_score.py --cinema for Parallax, then node check.mjs --update. All sounds are synthesized.
Timing follows BrandFilm (96 BPM) and filmDraw (80 BPM) in docs/atlas.js.
"""
import sys
import math
from pathlib import Path
import subprocess

import numpy as np

SR = 44100
cinema = '--cinema' in sys.argv
duration = 32 if cinema else 25
name = 'Parallax' if cinema else 'Orbit'
N = duration * SR
TAU = math.tau
rng = np.random.default_rng(24680)
music, fx, room = (np.zeros((2, N)) for _ in range(3))


def time(duration):
    return np.arange(round(duration * SR)) / SR


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def smooth(x):
    u = np.clip(x, 0, 1)
    return u * u * (3 - 2 * u)


def pan(target, at, signal, x=0, send=.3):
    i = round(at * SR)
    n = min(len(signal), N - i)
    if n <= 0:
        return
    phase = (x + 1) * TAU / 8
    pair = np.array((np.cos(phase) * signal, np.sin(phase) * signal))[:, :n]
    target[:, i:i+n] += pair
    room[:, i:i+n] += send * pair


def air(t, low, high):
    # Band-limited noise without external samples.
    f = np.fft.rfftfreq(len(t), 1 / SR)
    env = (1 - np.exp(-(f / low)**4)) * np.exp(-(f / high)**2)
    z = np.fft.irfft(np.fft.rfft(rng.normal(size=t.size)) * env, n=len(t))
    return z / z.std()


def bloom(at, notes, length, level):
    # Detuned, bowed partials with independent slow breathing on each channel.
    t = time(length)
    envelope = smooth(t / 1.36) * smooth((length - t) / 1.95)
    for k, note in enumerate(notes):
        f = hz(note)
        for side in [-1, 1]:
            detune = side * (.0012 + .00032 * k)
            wobble = TAU * (.09 + .015 * k) * t + rng.uniform(0, TAU)
            phase = TAU * t * f * (1 + detune) + .16 * np.sin(wobble)
            y = np.zeros_like(t)
            for j, amp in enumerate([1, .38, .21, .097, .048, .03], 1):
                y += amp * np.sin(phase * j + rng.uniform(0, TAU)) * (
                    .78 + .22 * np.cos(wobble * j + side))
            pan(music, at, level * envelope * y / (1 + .19 * k),
                side * (.38 + .43 * k / len(notes)), .52)


def chime(at, key, level, pos, life=1, reverse=False, target=music):
    t = time(3.2 * life)
    phase = hz(key) * TAU * t
    signal = np.zeros_like(t)
    for m, r, decay in [(1, 1, .82), (.999, .24, .91), (2.001, .26, .44),
                        (3.006, .11, .22), (4.16, .055, .15), (6.78, .021, .11)]:
        signal += r * np.sin(phase * m) * np.exp(-t / (life * decay))
    signal *= level * smooth(t / .015) * smooth((t[-1] - t) / .11)
    if reverse:
        pan(target, at - len(t) / SR, signal[::-1], pos, .6)
    else:
        pan(target, at, signal, pos, .58)
        pan(target, at + .469, signal * .18, -pos * .84, .28)
        pan(target, at + .9375, signal * .075, pos * .61, .27)


def fly(start, peak, end, gain, left, right):
    t = time(end - start)
    f = smooth(t / (end - start))
    crest = smooth(t / (peak - start)) * smooth((end - start - t) / (end - peak))
    for side in [-1, 1]:
        breath = air(t, 68, 420) + .51 * air(t, 350, 1550) * crest**2
        breath += .24 * air(t, 2000, 7900) * crest**6
        breath += .22 * np.sin(TAU * (166 * t + 62 * (1 - np.exp(-3*t))))
        pan(fx, start, gain * crest**2 * breath, (left + (right - left) * f)
            * .81 + .17 * side, .31)


def land(at, note, level):
    t = time(2.62)
    phase = TAU * (hz(note) * t + 3.2 * (1 - np.exp(-17 * t)))
    y = (np.sin(phase) + .39 * np.sin(2 * phase) + .14 * np.sin(3 * phase))
    pan(fx, at, level * y * smooth(t / .021) * np.exp(-t * 2.65), 0, .12)


# The longer map sequence moves in 1.5-second half bars (80 BPM).
# These events follow filmDraw in real seconds at the default playback speed.
def cinema_score():
    for start, length, chord, root, level in [
        (0, 6.4, [50, 57, 62, 64, 69], 38, .071),
        (4.1, 7.25, [47, 54, 61, 62, 66], 35, .078),
        (9.24, 6.49, [43, 50, 57, 62, 66], 31, .073),
        (13.77, 6.25, [52, 59, 62, 66, 71], 40, .070),
        (18.14, 6.38, [43, 50, 59, 66, 69], 31, .069),
        (22.73, 6.02, [45, 52, 59, 62, 64], 33, .070),
        (26.82, 5.2, [50, 57, 61, 64, 69], 38, .086),
    ]:
        bloom(start, chord, length, level)
        t = time(length)
        phase = TAU * hz(root) * t
        signal = np.sin(phase) + .35*np.sin(2*phase) + .125*np.sin(3*phase)
        pan(music, start, .14 * signal * smooth(t/.74) * smooth((length-t)/1.77), 0, .12)

    # Pinpricks of light, followed by the circular wash.
    chime(.05, 81, .124, -.35, 1.16)
    fly(.12, 1.07, 2.35, .035, -.48, .72)
    land(.78, 38, .229)
    for i, n in enumerate([74, 76, 81, 78]):
        chime(1.1 + .375*i, n, .093, .58*np.sin(1.57*i), .88)
    chime(3.85, 78, .087, .29, .84, True)

    # 4–6.15: lift into the rotating volume, then pass left to right.
    fly(3.86, 5.075, 6.65, .055, -.91, .94)
    land(5.24, 35, .35)
    chime(5.41, 66, .16, .12, 1.49)
    chime(6.17, 73, .12, .64, 1.45)
    chime(7.66, 74, .104, -.52, 1.52)
    chime(8.415, 78, .079, -.74, .88)

    # 9.5–11.5: the rotating cloud folds into six horizontal layers.
    fly(9.37, 10.5, 11.93, .044, .92, -.84)
    for i, n in enumerate([83, 81, 78, 74, 69, 62]):
        chime(9.91 + .262*i, n, .066+.011*i, .8-.29*i, .7, target=fx)
    land(11.46, 43, .243)
    chime(12.54, 69, .102, -.38)
    chime(13.93, 76, .097, -.57, .69, True)
    fly(13.55, 14.46, 15.26, .04, -.67, .47)

    # 2021–26: one bell per change. The camera flattens at the start of 2021.
    for i, (key, low) in enumerate(zip([71, 74, 76, 78, 81, 83], [52, 59, 54, 55, 62, 59])):
        at = 14 + i * 1.5
        side = -.67 + .268*i
        chime(at+.008, key, .122, side, .81, target=fx)
        chime(at+.045, low, .115, -.22*side, .91)
        chime(at+.75, key-12, .068, -side, .61)
        chime(at+1.125, key-5, .048, side, .45)
        fly(at-.16, at+.17, at+.61, .012, side-.16, side+.16)

    # 23–27: hold the comparison, then pull back to the shared themes.
    fly(22.74, 23.47, 24.54, .034, .76, -.33)
    land(23.47, 33, .241)
    chime(23.5, 69, .146, -.39, 1.17)
    chime(24.26, 76, .108, .42)
    chime(25.75, 71, .117, .14, 1.24)
    chime(27.4, 81, .106, .41, .97, True)
    fly(26.6, 27.55, 28.88, .048, -.85, .75)
    land(27.68, 38, .347)
    for i, key in enumerate([62, 69, 74, 78, 81]):
        chime(27.71+i*.1875, key, .142-.014*i, .65*np.cos(i*1.53), 1.04)
    chime(29.58, 86, .064, .08, 1.04, target=fx)


def orbit_score():
    # A two-note signal expands into the first wide chord.
    chime(.035, 81, .122, -.06, 1.06, target=fx)
    fly(.04, .56, 1.02, .016, 0, -.34)
    fly(.61, 1.51, 2.98, .057, -.26, .72)
    land(1.53, 38, .40)
    chime(1.565, 74, .204, .35, 1.44)
    chime(1.64, 78, .074, -.46, 1.39)
    for start, chord, bass, level in [
        (.25, [50, 57, 61, 64, 66], 38, .077),
        (4.24, [47, 54, 57, 62, 64], 35, .066),
        (9.18, [43, 50, 57, 59, 66], 31, .086),
        (14.2, [52, 59, 62, 66, 69], 40, .072),
        (19.44, [50, 57, 61, 64, 66, 69], 38, .092),
    ]:
        length = min(6.83, 25.04 - start)
        bloom(start, chord, length, level)
        t = time(length)
        phase = TAU * hz(bass) * t
        bassline = np.sin(phase) + .36 * np.sin(2 * phase) + .12 * np.sin(3 * phase)
        pan(music, start, bassline * .142 * smooth(t / .99) * smooth((length-t) / 2), 0, .08)

    # Four glints follow the ends of the lines from the library to the four other works.
    chime(3.106, 76, .093, -.36, .97)
    fly(4.12, 5.02, 5.83, .036, -.78, .83)
    chime(5.15, 66, .16, .1, .94)
    for i, key in enumerate([71, 74, 78, 81], 1):
        chime(5.74 + .32*i, key, .12 - i*.01, [-.57, .68, .54, -.68][i-1], .56, target=fx)
    chime(8.08, 76, .105, .26)
    chime(10.45, 78, .091, -.35, .88, True)
    fly(9.14, 10.14, 11.22, .049, .94, -.87)
    land(10.36, 43, .245)
    chime(10.42, 71, .155, -.55, 1.1)
    chime(11.32, 74, .135, -.27, 1.35, target=fx)
    chime(12.58, 81, .105, .47, 1.16)
    chime(13.19, 78, .082, -.33, .76)
    # The annual curves assemble, with a fast undercurrent and one high note per year.
    fly(13.89, 15.05, 16.25, .046, -.88, .87)
    land(15.12, 40, .24)
    for i, key in enumerate([52, 59, 64, 66, 71, 66, 64, 59, 52, 59, 64, 69, 71, 76, 78]):
        chime(14.98 + i * .3125, key, .083, .47 * np.sin(i * 1.72), .40)
    for i, key in enumerate([71, 74, 76, 78, 81, 83]):
        chime(15.7 + i/1.53, key, .077, -.54 + i*.23, .52, target=fx)
    # A brief intake of breath, then the original signal resolves over the orange star.
    fly(19.02, 19.77, 20.27, .065, .79, 0)
    chime(20.12, 76, .147, -.31, 1.05, True)
    land(20.44, 38, .375)
    chime(20.43, 74, .211, 0, 1.36, target=fx)
    chime(20.46, 81, .096, 0, 1.18, target=fx)
    for i, key in enumerate([66, 69, 73, 76, 78]):
        chime(21.21+i*.16, key, .065, .62 * np.cos(1.257*i+.54), .82, target=fx)
    chime(22.58, 86, .062, .12, .86)


if cinema:
    cinema_score()
else:
    orbit_score()

# Diffuse stereo impulse responses, high frequencies decay faster.
wet = np.zeros_like(room)
for i in range(2):
    t = time(4.3)
    ir = (air(t, 170, 2700) * np.exp(-t * 1.73) +
          air(t, 1500, 8100) * .46 * np.exp(-t * 3.2)) * smooth((t - .026)/.064)
    ir /= np.linalg.norm(ir)
    m = 1 << (N + len(ir) - 1).bit_length()
    wet[i] = np.fft.irfft(np.fft.rfft(room[i] + .22*room[1-i], m) *
                          np.fft.rfft(ir, m), m)[:N]
t = time(duration)
duck = 1 if cinema else 1 - .91 * smooth((t-19.66) / .48) * smooth((20.65-t) / .31)
master = (music + fx + .78*wet) * duck * smooth((duration-t)/1.68)
master = np.tanh(master*1.45)
out = Path(__file__).resolve().parent / 'docs' / (name.lower() + '.mp3')
subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'f32le',
                '-ar', str(SR), '-ac', '2', '-i', 'pipe:0', '-af',
                'highpass=f=30,loudnorm=I=-19:TP=-2.0:LRA=11,aresample=44100',
                '-codec:a', 'libmp3lame', '-b:a', '160k', '-metadata',
                f'title={name} - Diploma Atlas', str(out)], input=master.T.astype('<f4').tobytes(), check=True)
