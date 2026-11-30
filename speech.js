import { englishClips } from './audio/english-clips.js';
import { mandarinClips } from './audio/mandarin-clips.js?v=vivian-1';
import { azureClips } from './audio/azure-clips.js';

const locale = { en: 'en-US', zh: 'zh-CN' };
const recordings = {
  en: { clips: englishClips, file: new URL('./audio/english.mp3', import.meta.url) },
  zh: { clips: mandarinClips, file: new URL('./audio/mandarin.mp3?v=vivian-1', import.meta.url) },
};

export class Speech {
  constructor(onUnavailable, onActiveChange = () => {}) {
    this.onUnavailable = onUnavailable;
    this.onActiveChange = onActiveChange;
    this.queue = [];
    this.buffers = new Map();
    this.active = false;
    this.generation = 0;
    this.audio = new Audio();
  }

  prepare(language) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!azureClips && AudioContext) {
      this.context ??= new AudioContext();
      this.ready = this.context.resume().catch(() => {});
      if (language) this.loadBank(language);
    }
    window.speechSynthesis?.getVoices();
  }

  loadBank(language) {
    if (!this.buffers.has(language)) {
      const { file } = recordings[language];
      const buffer = fetch(file)
        .then((response) => {
          if (!response.ok) throw new Error('Missing prerecorded audio.');
          return response.arrayBuffer();
        })
        .then((bytes) => this.context.decodeAudioData(bytes))
        .catch(() => null);
      this.buffers.set(language, buffer);
    }
    return this.buffers.get(language);
  }

  say(word, language) {
    this.queue.push({ word, language });
    if (!this.active) this.next(this.generation);
  }

  stop() {
    this.generation++;
    this.queue.length = 0;
    this.setActive(false);
    this.source?.stop();
    this.source = null;
    this.audio.pause();
    this.audio.removeAttribute('src');
    window.speechSynthesis?.cancel();
  }

  setActive(active) {
    if (this.active === active) return;
    this.active = active;
    this.onActiveChange(active);
  }

  async next(generation) {
    if (generation !== this.generation) return;
    const job = this.queue.shift();
    this.setActive(!!job);
    if (!job) return;

    const done = () => this.next(generation);
    const { word, language } = job;
    const clip = recordings[language].clips[word.id];
    if (!azureClips && clip && this.context) {
      await this.ready;
      if (generation !== this.generation) return;
      const buffer = this.context.state === 'running' ? await this.loadBank(language) : null;
      if (generation !== this.generation) return;
      if (buffer) {
        const source = this.context.createBufferSource();
        this.source = source;
        source.buffer = buffer;
        source.connect(this.context.destination);
        source.onended = () => {
          if (this.source === source) this.source = null;
          done();
        };
        source.start(0, clip[0], clip[1]);
        return;
      }
    }

    if (azureClips && word.audio[language]) {
      this.audio.src = word.audio[language];
      this.audio.onended = done;
      try {
        await this.audio.play();
        return;
      } catch {
        if (generation !== this.generation) return;
      }
    }

    const synthesis = window.speechSynthesis;
    const voice = synthesis?.getVoices().find((item) =>
      item.localService && item.lang.replace('_', '-').toLowerCase() === locale[language].toLowerCase());
    if (!voice) {
      this.onUnavailable();
      done();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(word[language]);
    utterance.lang = locale[language];
    utterance.voice = voice;
    utterance.onend = done;
    utterance.onerror = done;
    synthesis.speak(utterance);
  }
}
