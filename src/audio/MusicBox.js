// Polyphonic Web Audio API Celesta / Music Box playing classic Christmas melodies
// Zero external MP3 dependencies, audio-reactive energy readout

const NOTE_FREQ = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51
};

// [melodyNote, bassNote, beats]
const MEDLEY = [
  // We Wish You a Merry Christmas
  ['G4', 'C4', 1], ['C5', null, 1], ['C5', null, 0.5], ['D5', null, 0.5], ['C5', null, 0.5], ['B4', null, 0.5],
  ['A4', 'F4', 1], ['A4', null, 1], ['A4', null, 1],
  ['D5', 'G4', 1], ['D5', null, 0.5], ['E5', null, 0.5], ['D5', null, 0.5], ['C5', null, 0.5],
  ['B4', 'E4', 1], ['G4', null, 1], ['G4', null, 1],
  ['E5', 'A4', 1], ['E5', null, 0.5], ['F5', null, 0.5], ['E5', null, 0.5], ['D5', null, 0.5],
  ['C5', 'F4', 1], ['A4', null, 1], ['G4', null, 0.5], ['G4', null, 0.5],
  ['A4', 'D4', 1], ['D5', 'G4', 1], ['B4', null, 1], ['C5', 'C4', 2.5], [null, null, 0.5],

  // Jingle Bells (Music Box chorus)
  ['E5', 'C4', 1], ['E5', null, 1], ['E5', 'G4', 2],
  ['E5', 'C4', 1], ['E5', null, 1], ['E5', 'G4', 2],
  ['E5', 'C4', 1], ['G5', null, 1], ['C5', 'E4', 1.5], ['D5', null, 0.5], ['E5', 'C4', 3.5], [null, null, 0.5],
  ['F5', 'F4', 1], ['F5', null, 1], ['F5', 'A4', 1.5], ['F5', null, 0.5],
  ['F5', 'C4', 1], ['E5', null, 1], ['E5', 'G4', 1], ['E5', null, 0.5], ['E5', null, 0.5],
  ['E5', 'D4', 1], ['D5', null, 1], ['D5', 'G4', 1], ['E5', null, 1],
  ['D5', 'G4', 2], ['G5', 'B4', 2],

  ['E5', 'C4', 1], ['E5', null, 1], ['E5', 'G4', 2],
  ['E5', 'C4', 1], ['E5', null, 1], ['E5', 'G4', 2],
  ['E5', 'C4', 1], ['G5', null, 1], ['C5', 'E4', 1.5], ['D5', null, 0.5], ['E5', 'C4', 3.5], [null, null, 0.5],
  ['F5', 'F4', 1], ['F5', null, 1], ['F5', 'A4', 1.5], ['F5', null, 0.5],
  ['F5', 'C4', 1], ['E5', null, 1], ['E5', 'G4', 1], ['E5', null, 0.5], ['E5', null, 0.5],
  ['G5', 'G4', 1], ['G5', null, 1], ['F5', 'B4', 1], ['D5', null, 1],
  ['C5', 'C4', 3.5], [null, null, 1.5]
];

export class MusicBox {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.stepIndex = 0;
    this.timerId = null;
    this.energy = 0;
    this.tempoMs = 390;
  }

  _ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.28;

    // Gentle warm stereo delay for magical music-box shimmer
    const delay = this.ctx.createDelay();
    delay.delayTime.value = 0.28;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.28;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2600;

    this.masterGain.connect(this.ctx.destination);
    this.masterGain.connect(delay);
    delay.connect(filter);
    filter.connect(feedback);
    feedback.connect(delay);
    filter.connect(this.ctx.destination);
  }

  _playTone(freq, durationSec, volume = 0.35, isBass = false) {
    if (!this.ctx || !freq) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const overGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    // Bell-like celesta harmonic overtone
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * (isBass ? 2.0 : 3.0), now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.45, durationSec * 2.1));

    overGain.gain.setValueAtTime(0.0001, now);
    overGain.gain.exponentialRampToValueAtTime(volume * (isBass ? 0.12 : 0.2), now + 0.01);
    overGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + Math.max(0.55, durationSec * 2.2));
    overtone.stop(now + 0.45);
  }

  _tick() {
    if (!this.isPlaying) return;
    const [melody, bass, beats] = MEDLEY[this.stepIndex];
    const durSec = (beats * this.tempoMs) / 1000;

    if (melody && NOTE_FREQ[melody]) {
      this._playTone(NOTE_FREQ[melody], durSec, 0.42, false);
      this.energy = Math.min(1.0, this.energy + 0.72);
    }
    if (bass && NOTE_FREQ[bass]) {
      this._playTone(NOTE_FREQ[bass], durSec * 1.4, 0.22, true);
    }

    this.stepIndex = (this.stepIndex + 1) % MEDLEY.length;
    this.timerId = setTimeout(() => this._tick(), beats * this.tempoMs);
  }

  async toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    } else {
      await this.start();
      return true;
    }
  }

  async start() {
    this._ensureContext();
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    if (this.isPlaying) return;
    this.isPlaying = true;
    this._tick();
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  getEnergy() {
    this.energy *= 0.92;
    return this.isPlaying ? this.energy : 0;
  }
}
