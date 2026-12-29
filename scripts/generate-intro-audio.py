"""Synthesise the original intro soundtrack, timed to the entry film.

Usage: python scripts/generate-intro-audio.py out.wav   (needs numpy)

Film timeline: 0-4s flight through cloud, 4-5s bare site, 5-7.5s roads draw in,
7.5-11s cottages and gardens appear, 11-12.25s finished community.
"""
import sys
import wave

import numpy as np

SR = 48000
DUR = 12.25
N = int(SR * DUR)
rng = np.random.default_rng(7)
mix = np.zeros((N, 2))


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def add(signal, start, gain=1.0, pan=0.0):
    i = int(start * SR)
    signal = signal[: N - i] * gain
    angle = (pan + 1) * np.pi / 4
    mix[i : i + len(signal), 0] += signal * np.cos(angle)
    mix[i : i + len(signal), 1] += signal * np.sin(angle)


def time(seconds):
    return np.arange(int(seconds * SR)) / SR


def swell(t, attack, release):
    return np.clip(t / attack, 0, 1) * np.clip((t[-1] - t) / release, 0, 1)


def pad(notes, start, length, gain):
    """Warm string-like chord: detuned partials, slightly different per side."""
    t = time(length)
    for n, note in enumerate(notes):
        for detune, pan in ((-0.07, -0.6), (0.07, 0.6)):
            f = hz(note + detune)
            tone = sum(np.sin(2 * np.pi * f * k * t + n + k) / k**1.7 for k in range(1, 7))
            add(tone * swell(t, 0.7, 0.9), start, gain, pan)


def piano(note, start, gain, pan=0.0, length=2.6):
    t = time(length)
    f = hz(note)
    tone = sum(
        np.sin(2 * np.pi * f * k * (1 + 0.0004 * k * k) * t) * np.exp(-t * (1.3 + 0.9 * k)) / k**1.4
        for k in range(1, 7)
    )
    add(tone * np.clip(t / 0.006, 0, 1) * np.clip((t[-1] - t) / 0.2, 0, 1), start, gain, pan)


def noise_band(length, low, high):
    spectrum = np.fft.rfft(rng.standard_normal(int(length * SR)))
    f = np.fft.rfftfreq(int(length * SR), 1 / SR)
    spectrum *= np.exp(-((np.log2(np.maximum(f, 1) / np.sqrt(low * high)) / (np.log2(high / low) / 2)) ** 2))
    out = np.fft.irfft(spectrum, int(length * SR))
    return out / np.max(np.abs(out))


# Wind while flying through the clouds.
t = time(5.0)
for pan in (-0.8, 0.8):
    add(noise_band(5.0, 250, 1400) * swell(t, 0.8, 3.0) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.45 * t + pan)), 0, 0.2, pan)

# Birdsong over the open country.
for start, pan in ((1.3, -0.5), (3.6, 0.6), (4.4, -0.3), (11.1, 0.45)):
    for chirp in range(3):
        t = time(0.09)
        f = 3200 + 900 * np.sin(np.pi * t / t[-1]) + 150 * chirp
        add(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / t[-1]) ** 2, start + chirp * 0.13, 0.045, pan)

# D major bed: D - Bm - G - A - D.
pad([50, 57, 62, 66], 0.0, 3.6, 0.045)
pad([47, 54, 62, 66], 2.9, 2.9, 0.046)
pad([43, 55, 59, 62], 5.1, 2.9, 0.050)
pad([45, 57, 61, 64], 7.3, 3.9, 0.055)
pad([38, 50, 57, 62, 66, 69], 10.5, 1.75, 0.060)

# Opening piano phrase.
for note, start in ((74, 0.35), (69, 1.15), (78, 2.0), (76, 3.05), (74, 3.85), (71, 4.65)):
    piano(note, start, 0.20, 0.15)

# Roads drawing across the site: rising whoosh and a climbing arpeggio.
t = time(2.4)
add(noise_band(2.4, 900, 5000) * np.sin(np.pi * t / t[-1]) ** 2 * (t / t[-1]), 5.2, 0.12)
for i, note in enumerate((55, 59, 62, 67, 71, 74, 79)):
    piano(note, 5.3 + i * 0.31, 0.14, -0.6 + i * 0.2, 1.8)

# Cottages popping up: pentatonic plucks that quicken.
start = 7.5
for i, note in enumerate((74, 76, 78, 81, 83, 81, 83, 86, 88, 86, 90, 93, 90, 93, 95, 98)):
    piano(note, start, 0.13, float(rng.uniform(-0.7, 0.7)), 0.9)
    start += max(0.14, 0.28 - i * 0.012)

# Arrival chord and bells.
for i, note in enumerate((50, 62, 66, 69, 74, 78)):
    piano(note, 10.85 + i * 0.045, 0.19, -0.4 + i * 0.16, DUR - 10.9)
t = time(1.3)
for note, pan in ((86, -0.4), (93, 0.4)):
    add(np.sin(2 * np.pi * hz(note) * t) * np.exp(-t * 3) * swell(t, 0.004, 0.2), 10.9, 0.06, pan)

# Short room reverb.
ir_t = time(1.4)
size = N + len(ir_t)
for ch in range(2):
    ir = rng.standard_normal(len(ir_t)) * np.exp(-ir_t * 4.2)
    ir /= np.sqrt(np.sum(ir**2))
    wet = np.fft.irfft(np.fft.rfft(mix[:, ch], size) * np.fft.rfft(ir, size), size)[:N]
    mix[:, ch] = mix[:, ch] * 0.82 + wet * 0.28

mix *= np.clip(np.arange(N) / (0.08 * SR), 0, 1)[:, None]
mix *= np.clip((N - np.arange(N)) / (0.6 * SR), 0, 1)[:, None]
mix /= np.max(np.abs(mix))

with wave.open(sys.argv[1], "wb") as out:
    out.setnchannels(2)
    out.setsampwidth(2)
    out.setframerate(SR)
    out.writeframes((mix * 0.9 * 32767).astype("<i2").tobytes())
