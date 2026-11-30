import { englishClips } from './audio/english-clips.js';

import { azureClips } from './audio/azure-clips.js';

const locale = { en: 'en-US', zh: 'zh-CN' };

export class Speech {
  constructor(onUnavailable) {
    this.onUnavailable = onUnavailable;
    this.queue = [];
    this.active = false;
    this.generation = 0;
    this.audio = new Audio();
  }

  prepare() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!azureClips && AudioContext && !this.context && Object.keys(englishClips).length) {
      this.context = new AudioContext();
      this.english = fetch(new URL('./audio/english.mp3', import.meta.url))
        .then((response) => {
          if (!response.ok) throw new Error('Missing English audio.');
          return response.arrayBuffer();
        })
        .then((bytes) => this.context.decodeAudioData(bytes))
        .catch(() => null);
    }
    this.context?.resume().catch(() => {});
    window.speechSynthesis?.getVoices();
  }

  say(word, language) {
    this.queue.push({ word, language });
    if (!this.active) this.next(this.generation);
  }

  stop() {
    this.generation++;
    this.queue.length = 0;
    this.active = false;
    this.source?.stop();
    this.source = null;
    this.audio.pause();
    this.audio.removeAttribute('src');
    window.speechSynthesis?.cancel();
  }

  async next(generation) {
    if (generation !== this.generation) return;
    const job = this.queue.shift();
    this.active = !!job;
    if (!job) return;

    const done = () => this.next(generation);
    const { word, language } = job;
    const clip = englishClips[word.id];
    if (language === 'en' && clip && this.context?.state === 'running') {
      const buffer = await this.english;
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
