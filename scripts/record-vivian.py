"""Build GigaFlip's Mandarin MP3 and time index using the selected Vivian voice."""

import json
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import soundfile
import torch
from qwen_tts import Qwen3TTSModel

MODEL = "Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice"
VOICE = "Vivian"
AUDITION = ("small", "younger-sister", "triangle", "cat", "umbrella", "older-sister", "purple")
BATCH_SIZE = 12
ROOT = Path(__file__).resolve().parents[1]


def usable_segment(samples, rate):
    voiced = np.flatnonzero(np.abs(samples) > 0.007)
    if not len(voiced):
        return None
    start = max(0, int(voiced[0]) - rate // 20)
    end = min(len(samples), int(voiced[-1]) + rate // 10)
    clip = samples[start:end]
    if not 0.15 < len(clip) / rate < 3 or not np.isfinite(clip).all():
        return None
    return clip


def render_batch(model, words):
    texts = [word["zh"] + "。" for word in words]
    with torch.inference_mode():
        outputs, rate = model.generate_custom_voice(
            text=texts, language="Chinese", speaker=VOICE, do_sample=False, max_new_tokens=64,
        )
        if len(outputs) != len(words):
            raise ValueError("The model returned the wrong number of recordings.")
        for word, samples in zip(words, outputs):
            clip = usable_segment(samples, rate)
            for text in (word["zh"], word["zh"] + "。") * 3:
                if clip is not None:
                    break
                retry, retry_rate = model.generate_custom_voice(
                    text=text, language="Chinese", speaker=VOICE,
                    do_sample=True, top_k=25, max_new_tokens=40,
                )
                if rate != retry_rate:
                    raise ValueError("Inconsistent synthesis sample rate.")
                clip = usable_segment(retry[0], rate)
            if clip is None:
                raise ValueError(f"Vivian could not record {word['id']} ({word['zh']}).")
            print(word["id"], word["zh"], f"{len(clip) / rate:.3f}s", flush=True)
            yield word["id"], clip, rate


def main():
    vocabulary = json.loads(subprocess.check_output(
        ["node", "--input-type=module", "-e",
         "import {words} from './words.js'; console.log(JSON.stringify(words));"],
        cwd=ROOT, encoding="utf-8",
    ))
    bank = {word["id"]: word for word in vocabulary}
    torch.set_num_threads(4)
    torch.manual_seed(57)
    model = Qwen3TTSModel.from_pretrained(
        MODEL, device_map="cpu", dtype=torch.float32, attn_implementation="sdpa",
    )
    other = [bank[key] for key in sorted(bank.keys() - set(AUDITION))]
    batches = [[bank[key] for key in AUDITION]]
    batches.extend(other[i:i + BATCH_SIZE] for i in range(0, len(other), BATCH_SIZE))
    recordings = {}
    sample_rate = None
    for batch in batches:
        for key, audio, rate in render_batch(model, batch):
            if sample_rate is not None and rate != sample_rate:
                raise ValueError("Inconsistent synthesis sample rate.")
            sample_rate = rate
            recordings[key] = audio
    if recordings.keys() != bank.keys():
        raise ValueError("The recordings do not match the vocabulary bank.")

    timestamps = {}
    frames = 0
    gap = np.zeros(sample_rate // 10, dtype=np.float32)
    with tempfile.TemporaryDirectory() as temp:
        wav = Path(temp) / "mandarin.wav"
        with soundfile.SoundFile(wav, "w", samplerate=sample_rate, channels=1, subtype="PCM_16") as output:
            for key in sorted(recordings):
                clip = recordings[key]
                timestamps[key] = [round(frames / sample_rate, 5), round(len(clip) / sample_rate, 5)]
                output.write(clip)
                output.write(gap)
                frames += len(clip) + len(gap)
        subprocess.run(
            ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(wav),
             "-codec:a", "libmp3lame", "-q:a", "3", str(ROOT / "audio/mandarin.mp3")],
            check=True,
        )
    (ROOT / "audio/mandarin-clips.js").write_text(
        "export const mandarinClips = " + json.dumps(timestamps, indent=2) + ";\n", encoding="utf-8",
    )
    print(f"Recorded {len(timestamps)} Vivian clips ({frames / sample_rate:.2f}s).")


if __name__ == "__main__":
    main()
