const tracks = ['morning-meadow', 'paper-moon', 'little-parade', 'lanterns-at-dusk']
  .map((name) => new URL(`./audio/music/${name}.mp3`, import.meta.url).href);
const normalVolume = 0.23;
const speechVolume = 0.045;

export class Music {
  constructor(enabled) {
    this.enabled = enabled;
    this.index = 0;
    this.ducked = false;
  }

  startOnLoad() {
    if (!this.enabled) return;
    this.play();

    const interaction = new AbortController();
    const retry = () => {
      if (window.navigator.userActivation?.isActive === false) return;
      interaction.abort();
      this.play();
    };
    const options = { capture: true, signal: interaction.signal };
    document.addEventListener('click', retry, options);
    document.addEventListener('keydown', retry, options);
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (enabled) this.play();
    else this.audio?.pause();
  }

  setDucked(ducked) {
    this.ducked = ducked;
    this.updateVolume();
  }

  updateVolume(immediate = false) {
    const value = this.ducked ? speechVolume : normalVolume;
    if (this.gain) {
      const now = this.context.currentTime;
      this.gain.gain.cancelScheduledValues(now);
      if (immediate) this.gain.gain.setValueAtTime(value, now);
      else this.gain.gain.setTargetAtTime(value, now, this.ducked ? 0.035 : 0.18);
    } else if (this.audio) {
      this.audio.volume = value;
    }
  }

  play() {
    if (!this.enabled) return;
    if (!this.audio) {
      this.audio = new Audio();
      this.audio.addEventListener('ended', () => {
        this.index = (this.index + 1) % tracks.length;
        this.audio.src = tracks[this.index];
        this.play();
      });
      this.audio.src = tracks[this.index];

      // Use Web Audio gain so the mix also works on phones that ignore media volume.
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        try {
          this.context = new AudioContext();
          const gain = this.context.createGain();
          gain.connect(this.context.destination);
          this.context.createMediaElementSource(this.audio).connect(gain);
          this.gain = gain;
        } catch {
          // Older browsers can still use the media element's own volume.
        }
      }
      this.updateVolume(true);
    }
    if (this.context && this.context.state !== 'running') this.context.resume().catch(() => {});
    if (this.audio.error) this.audio.load();
    if (this.audio.paused) this.audio.play().catch(() => {
      // The first interaction or Music toggle can unlock playback.
    });
  }
}
