# GigaFlip Memory Game · 巨翻｜汉字配对翻翻乐

A bilingual, same-device Memory game for one or two players. Choose a 4×4, 6×6 or 8×8 board and match English with pictures, Hanzi with pictures, or Hanzi with pinyin.

Run `python -m http.server 8000` and open `http://localhost:8000/`. Run `npm test` to validate the complete vocabulary and the 63 combinations of size, pairing mode and vocabulary selection. Each combination is dealt with 100 seeded shuffle orders. No install or build step is needed.

## Vocabulary and pictures

The bank contains 64 entries each for Nursery, Kindergarten and Primary. It was curated using [Singapore MOE's Primary One character list](https://www.moe.gov.sg/-/media/files/primary/2015characterlistprimarychinese.pdf) and the [Cambridge Pre A1 Starters picture wordlist](https://www.cambridgeenglish.org/images/351849-pre-a1-starters-wordlist-picture-book.pdf) as references. Pictures use original illustrated cards, CSS shapes and colour faces, and bundled Twemoji pictograms for common objects and animals. See [art credits](art/TWEMOJI-LICENSE.md).

## Read aloud

The release bundles 192 US-English recordings from Windows speech and 192 Mandarin recordings generated with [Kokoro-82M v1.1 zh](https://huggingface.co/hexgrad/Kokoro-82M-v1.1-zh) (Apache 2.0; voice zf_001). The game makes no speech API calls and shares the Mandarin recordings across both Chinese modes and the Word list. The MP3 files and their time indexes live in `audio/`. The Mandarin bank can be regenerated with `scripts/record-mandarin.py` using Python 3.11, Node, FFmpeg, PyTorch, `kokoro==0.9.4` and `misaki[zh]`.

Azure Xiaoxiao and Jenny require an Azure Speech key and region. With `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` set outside the repository, run `node scripts/azure-audio.mjs` to generate the audition set in the ignored `.azure-audition/` directory. Listen to 小, 妹妹 and 三角 along with the other samples. After sign-off, run `node scripts/azure-audio.mjs --full` to generate and enable the static bank under `audio/`. Commit the clips and manifest. The Chinese recordings use the Hanzi source text for both pairing modes.

## GitHub Pages

Publish from the root of the main branch. The site uses relative asset URLs to support the `/gigaflip/` project path.
