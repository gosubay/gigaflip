"""Render GigaFlip's offline Mandarin audio sprite from the vocabulary bank."""

import json
import subprocess
import tempfile
import wave
from pathlib import Path

import numpy as np
import torch
from kokoro import KPipeline

ROOT = Path(__file__).resolve().parents[1]
RATE = 24_000
VOICE = "zf_001"
MODEL = "hexgrad/Kokoro-82M-v1.1-zh"
SAMPLES = ("small", "younger-sister", "triangle", "cat", "umbrella", "older-sister", "purple")


def render():
    vocabulary = subprocess.check_output(
        ["node", "--input-type=module", "-e",
         "import {words} from './words.js'; console.log(JSON.stringify(words));"],
        cwd=ROOT, encoding="utf-8",
    )
    entries = json.loads(vocabulary)
    torch.set_num_threads(2)
    pipeline = KPipeline(lang_code="z", repo_id=MODEL, device="cpu")
    clips = {}
    frames = 0
    gap = bytes(int(RATE * 0.11) * 2)
    with tempfile.TemporaryDirectory() as temp:
        wav_path = Path(temp) / "mandarin.wav"
        with wave.open(str(wav_path), "wb") as wav:
            wav.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
            ordered = sorted(entries, key=lambda word: word["id"])
            for word in ordered:
                result, = pipeline(word["zh"] + "。", voice=VOICE, speed=0.92, split_pattern=None)
                samples = result.audio.detach().cpu().numpy().reshape(-1)
                voiced = np.flatnonzero(np.abs(samples) > 0.004)
                if not len(voiced):
                    raise ValueError(f"Silent output for {word['id']}")
                start = max(0, int(voiced[0]) - int(0.06 * RATE))
                end = min(len(samples), int(voiced[-1]) + int(0.1 * RATE))
                samples = samples[start:end]
                duration = len(samples) / RATE
                if not 0.12 < duration < 3.0 or not np.isfinite(samples).all():
                    raise ValueError(f"Invalid audio for {word['id']}: {duration:g} seconds")
                clips[word["id"]] = [round(frames / RATE, 5), round(duration, 5)]
                peak = np.max(np.abs(samples))
                wav.writeframes((samples / peak * 0.85 * 32767).astype("<i2").tobytes())
                wav.writeframes(gap)
                frames += len(samples) + len(gap) // 2
                if word["id"] in SAMPLES:
                    print(word["zh"], word["py"], result.phonemes, f"{duration:.2f}s", flush=True)
        subprocess.run(
            ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(wav_path),
             "-codec:a", "libmp3lame", "-b:a", "32k", str(ROOT / "audio/mandarin.mp3")], check=True,
        )
    (ROOT / "audio/mandarin-clips.js").write_text(
        "export const mandarinClips = " + json.dumps(clips, indent=2) + ";\n",
        encoding="utf-8",
    )
    print(f"Rendered {len(clips)} Mandarin recordings ({frames / RATE:.1f}s).", flush=True)


if __name__ == "__main__":
    render()

