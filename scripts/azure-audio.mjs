import { mkdir, writeFile } from 'node:fs/promises';
import { words } from '../words.js';

const key = process.env.AZURE_SPEECH_KEY;
const region = process.env.AZURE_SPEECH_REGION;
const full = process.argv.includes('--full');
if (!key || !region) throw new Error('Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION in the environment.');
if (!/^[a-z0-9]+$/.test(region)) throw new Error('Invalid Azure Speech region.');

const audition = new Set(['small', 'younger-sister', 'triangle', 'cat', 'umbrella', 'older-sister', 'purple']);
const output = new URL(full ? '../audio/' : '../.azure-audition/', import.meta.url);
const voices = { en: ['en-US', 'en-US-JennyNeural'], zh: ['zh-CN', 'zh-CN-XiaoxiaoNeural'] };
const xml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
for (const [language, [tag, voice]] of Object.entries(voices)) {
  await mkdir(new URL(language + '/', output), { recursive: true });
  for (const word of words.filter((item) => full || audition.has(item.id))) {
    const response = await fetch('https://' + region + '.tts.speech.microsoft.com/cognitiveservices/v1', {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      },
      body: `<speak version="1.0" xml:lang="${tag}"><voice name="${voice}">${xml(word[language])}</voice></speak>`,
    });
    if (!response.ok) throw new Error('Speech request failed for ' + word.id + ' (' + response.status + ').');
    await writeFile(new URL(language + '/' + word.id + '.mp3', output),
      Buffer.from(await response.arrayBuffer()));
  }
}
if (full) {
  await writeFile(new URL('azure-clips.js', output), 'export const azureClips = true;\n');
}
