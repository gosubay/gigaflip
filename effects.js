const cardClips = new Set(['dog', 'duck', 'frog', 'bird', 'drum', 'guitar', 'flute', 'bell']);

export class Effects {
  constructor(gameEnabled, cardEnabled) {
    this.enabled = { game: gameEnabled, card: cardEnabled };
    this.buffers = new Map();
    this.playing = new Map();
  }

  setEnabled(channel, enabled) {
    this.enabled[channel] = enabled;
    if (enabled) this.prepare();
    else this.stop(channel);
  }

  prepare() {
    if (!this.enabled.game && !this.enabled.card) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try {
      this.context ??= new AudioContext();
      if (this.context.state !== 'running') this.context.resume().catch(() => {});
    } catch {
      return;
    }
    if (this.enabled.game) {
      this.load('flip');
      this.load('match');
    }
    if (this.enabled.card) cardClips.forEach((clip) => this.load(clip));
  }

  load(clip) {
    if (!this.buffers.has(clip)) {
      const buffer = fetch(new URL(`./audio/effects/${clip}.mp3`, import.meta.url))
        .then((response) => {
          if (!response.ok) throw new Error('Missing sound effect.');
          return response.arrayBuffer();
        })
        .then((bytes) => this.context.decodeAudioData(bytes))
        .catch(() => {
          this.buffers.delete(clip);
          return null;
        });
      this.buffers.set(clip, buffer);
    }
    return this.buffers.get(clip);
  }

  playCard(card) {
    if (card.kind === 'picture' && cardClips.has(card.word.id)) {
      this.play('card', card.word.id);
    }
  }

  async play(channel, clip) {
    if (!this.enabled[channel] || !this.context) return;
    this.stop(channel);
    const playback = {};
    this.playing.set(channel, playback);
    const buffer = await this.load(clip);
    if (this.playing.get(channel) !== playback || !buffer) return;
    const source = this.context.createBufferSource();
    playback.source = source;
    source.buffer = buffer;
    source.connect(this.context.destination);
    source.onended = () => {
      if (this.playing.get(channel) === playback) this.playing.delete(channel);
    };
    source.start();
  }

  stop(channel) {
    const playback = this.playing.get(channel);
    this.playing.delete(channel);
    playback?.source?.stop();
  }
}
