"""Render the original GigaFlip score with NumPy and FFmpeg."""

from functools import lru_cache
from pathlib import Path
import subprocess

import numpy as np


RATE = 24000
OUTPUT = Path(__file__).resolve().parents[1] / "audio" / "music"
MAJOR = (0, 2, 4, 5, 7, 9, 11)
CHORDS = {
    "I": (0, 2, 4), "ii": (1, 3, 5), "iii": (2, 4, 6),
    "IV": (3, 5, 7), "V": (4, 6, 8), "vi": (5, 7, 9),
}

# Each melody bar has eight eighth-note slots. A dash sustains the previous
# note, a dot leaves space, and a digit is a scale degree from 1 to 9.
SCORES = [
    ("morning-meadow", 76, 60, False, (
        ("I V vi IV I ii V I", "3-5-6-5- 2---5-4- 3-6-8-7- 6---5-3- 2-3-5--- 4-3-2--- 2---7-5- 1---...."),
        ("vi iii IV I ii vi IV V", "6---8-9- 9-7-5--- 6-5-4--- 5---3--- 4-6-5-4- 3----6-- 4-6-8--- 7---5---"),
        ("IV I ii V vi iii IV V", "8---6-4- 5---3-5- 6-4-2--- 5---7--- 8---9-8- 7-5-3--- 4---6--- 5---2---"),
    )),
    ("paper-moon", 72, 65, False, (
        ("I iii IV I vi ii V I", "5---3-2- 3---7--- 6-5-4--- 3---5--- 6---8-7- 6---4--- 2-4-5--- 3---1---"),
        ("vi IV I V vi iii ii V", "3---6--- 4---6-8- 8-7-5--- 7---5--- 6---8--- 7-5-3--- 4---6--- 5---2---"),
        ("ii IV vi iii IV I ii V", "2---4-6- 8---6--- 8---9--- 7---5--- 6-5-4--- 3---5--- 4---2--- 7---5---"),
    )),
    ("little-parade", 90, 62, True, (
        ("I IV I V vi IV V I", "3-5.3-5. 4-6.5-4. 3-5.8-5. 2---5-7. 8-6.3-6. 4-6.8-6. 5-4.2-7. 8---5---"),
        ("IV I ii V IV I V I", "6---8--- 5-3.5--- 6-4.2--- 5-7.9--- 8-6.4--- 3-5.8--- 7-5.2--- 3---1---"),
        ("vi iii IV I ii IV V I", "6.6-8-9. 7---5-7. 6.6-8-6. 5---3--- 4-6.9-6. 8-6.4--- 5-7.9-7. 8---5---"),
    )),
    ("lanterns-at-dusk", 80, 58, False, (
        ("I vi IV I ii IV V I", "3---5-8- 6-5-3--- 4---6--- 5---3--- 2---4-6- 8-6-4--- 5---7--- 8---5---"),
        ("IV V iii vi ii I IV V", "6---5-4- 5---7-9- 7---5--- 6---3--- 4---6--- 5---8--- 6-5-4--- 2---5---"),
        ("vi IV I iii IV ii V I", "8---9-8- 6---4--- 5---3-5- 7---5--- 6---8--- 9---6--- 7---5--- 8---1---"),
    )),
]


def pitch(key, degree):
    octave, position = divmod(degree, len(MAJOR))
    return key + octave * 12 + MAJOR[position]


@lru_cache(maxsize=256)
def tone(note, held_samples, plucked):
    release = 0.42 if plucked else 0.65
    time = np.arange(held_samples + int(release * RATE)) / RATE
    frequency = 440 * 2 ** ((note - 69) / 12)
    partials = (1, .34, .14, .052, .028) if plucked else (1, .43, .24, .13, .075, .04, .022)
    signal = np.zeros_like(time)
    for harmonic, strength in enumerate(partials, 1):
        stretched = frequency * harmonic * (1 + .00009 * harmonic ** 2)
        if stretched >= RATE / 2:
            break
        decay = (1.3 if plucked else .63) + harmonic * .24
        phase = 2 * np.pi * stretched * time
        signal += strength * (np.sin(phase) + .25 * np.sin(phase * 1.0019)) * np.exp(-time * decay)
    signal *= (1 - np.exp(-time * (360 if plucked else 150)))
    signal *= np.exp(-np.maximum(0, time - held_samples / RATE) * (15 if plucked else 9))
    signal[-200:] *= np.linspace(1, 0, 200)
    return signal.astype(np.float32)


def render(score):
    name, tempo, key, playful, phrases = score
    beat = 60 / tempo
    form = (0, 0, 1, 0, 2, 1, 0)
    duration = beat * (len(form) * 32 + 4) + 1.7
    mix = np.zeros((int(duration * RATE), 2), dtype=np.float32)
    rng = np.random.default_rng(23)

    def add(at, note, held, volume, pan, plucked=False):
        start = max(0, int((at * beat + rng.uniform(-.013, .013)) * RATE))
        sound = tone(note, round(held * beat * RATE), plucked)[:len(mix) - start]
        stereo = np.sqrt([1 - pan, pan]) * volume * rng.uniform(.93, 1.07)
        mix[start:start + len(sound)] += sound[:, None] * stereo

    for section, phrase in enumerate(form):
        harmony, melody = (part.split() for part in phrases[phrase])
        for bar, (chord, notes) in enumerate(zip(harmony, melody, strict=True)):
            at = section * 32 + bar * 4
            root, third, fifth = CHORDS[chord]
            bass = pitch(key - 12, root)
            if bass > 54:
                bass -= 12
            add(at, bass, 2.25, .15, .35)
            pattern = ((1, fifth, .9), (2, third, .95), (3, fifth, .9))
            if not playful:
                pattern = ((.5, fifth, 1.25), (1.5, third, 1.6), (2.5, root + 7, 1.25), (3.5, fifth, .8))
            for offset, degree, held in pattern:
                add(at + offset, pitch(key - 12, degree), held, .094, .42)
            if playful and section in (1, 2, 4, 5):
                add(at + 1.5, pitch(key, third), .2, .055, .70, plucked=True)
                add(at + 3.5, pitch(key, fifth), .2, .045, .70, plucked=True)
            for slot, symbol in enumerate(notes):
                if not symbol.isdigit():
                    continue
                sustains = len(notes[slot + 1:]) - len(notes[slot + 1:].lstrip("-"))
                note = pitch(key, int(symbol) - 1)
                weight = .22 if slot % 2 == 0 else .17
                if section == len(form) - 1:
                    weight *= .88
                add(at + .5 * slot, note, .43 + .5 * sustains, weight, .58)

    ending = len(form) * 32
    for offset, degree, volume, pan in ((0, -14, .13, .32), (.25, -3, .10, .42), (.5, 2, .12, .55), (.75, 7, .18, .60)):
        add(ending + offset, pitch(key, degree), 3, volume, pan)

    dry = mix.copy()
    for delay, gain in ((.039, .11), (.081, .075), (.137, .056), (.213, .041), (.331, .027)):
        samples = round(delay * RATE)
        mix[samples:] += dry[:-samples, ::-1] * gain
    fade = int(.7 * RATE)
    mix[:fade] *= np.linspace(.15, 1, fade)[:, None]
    mix[-fade:] *= np.linspace(1, 0, fade)[:, None]

    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", "2",
         "-i", "-", "-af", "loudnorm=I=-20:LRA=7:TP=-3", "-ar", "44100",
         "-c:a", "libmp3lame", "-b:a", "80k", "-metadata", f"title={name.replace('-', ' ').title()}",
         str(OUTPUT / f"{name}.mp3")],
        input=mix.astype("<f4", copy=False).tobytes(), check=True,
    )


if __name__ == "__main__":
    OUTPUT.mkdir(exist_ok=True)
    for score in SCORES:
        render(score)
