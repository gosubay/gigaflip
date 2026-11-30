"""Record two Qwen Mandarin auditions without altering the game audio."""
import subprocess
import tempfile
from pathlib import Path

import numpy as np
import soundfile
import torch
from qwen_tts import Qwen3TTSModel

WORDS = ("小", "妹妹", "三角", "猫", "伞", "姐姐", "紫色")
MODEL = "Qwen/Qwen3-TTS-12Hz-0.6B-CustomVoice"


def usable_segment(samples, rate):
    voiced = np.flatnonzero(np.abs(samples) > 0.007)
    if not len(voiced):
        return None
    start = max(0, int(voiced[0]) - rate // 20)
    end = min(len(samples), int(voiced[-1]) + rate // 10)
    return samples[start:end] if 0.15 < (end - start) / rate < 3 else None


def render():
    torch.set_num_threads(4)
    torch.manual_seed(57)
    destination = Path("audio/auditions")
    destination.mkdir(parents=True, exist_ok=True)
    model = Qwen3TTSModel.from_pretrained(
        MODEL, device_map="cpu", dtype=torch.float32, attn_implementation="sdpa"
    )
    for voice in ("Vivian", "Serena"):
        with torch.inference_mode():
            clips, rate = model.generate_custom_voice(
                text=[word + "。" for word in WORDS],
                language="Chinese", speaker=voice, do_sample=False, max_new_tokens=64,
            )
        if len(clips) != len(WORDS):
            raise ValueError("Expected exactly seven sample recordings.")
        sections = []
        for word, samples in zip(WORDS, clips):
            segment = usable_segment(samples, rate)
            for spelling in (word, word + "。", word):
                if segment is not None:
                    break
                with torch.inference_mode():
                    retry, rate = model.generate_custom_voice(
                        text=spelling, language="Chinese", speaker=voice,
                        do_sample=True, top_k=25, max_new_tokens=40,
                    )
                segment = usable_segment(retry[0], rate)
            if segment is None:
                raise ValueError(f"{voice} could not synthesize {word} after three retries.")
            sections.extend((segment, np.zeros(int(rate * 0.48))))
            print(voice, word, round(len(segment) / rate, 3), flush=True)
        with tempfile.TemporaryDirectory() as temp:
            waveform = Path(temp) / "audition.wav"
            soundfile.write(waveform, np.concatenate(sections), rate)
            subprocess.run(
                ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(waveform),
                 "-codec:a", "libmp3lame", "-b:a", "64k",
                 str(destination / f"qwen-{voice.lower()}.mp3")],
                check=True,
            )


if __name__ == "__main__":
    render()
