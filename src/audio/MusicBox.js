// Dual-mode Christmas Music Box:
// 1. Built-in Web Audio Celesta / Music Box medley (zero external deps)
// 2. Custom local audio import (MP3/WAV/M4A/OGG/FLAC) & local video audio extraction (MP4/MOV/WebM)
//    with real-time FFT AnalyserNode audio-reactive energy + optional WAV export!

const NOTE_FREQ = {
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.0, B5: 987.77,
  C6: 1046.5, D6: 1174.66, E6: 1318.51
};

const MEDLEY = [
  ['G4', 'C4', 1], ['C5', null, 1], ['C5', null, 0.5], ['D5', null, 0.5], ['C5', null, 0.5], ['B4', null, 0.5],
  ['A4', 'F4', 1], ['A4', null, 1], ['A4', null, 1],
  ['D5', 'G4', 1], ['D5', null, 0.5], ['E5', null, 0.5], ['D5', null, 0.5], ['C5', null, 0.5],
  ['B4', 'E4', 1], ['G4', null, 1], ['G4', null, 1],
  ['E5', 'A4', 1], ['E5', null, 0.5], ['F5', null, 0.5], ['E5', null, 0.5], ['D5', null, 0.5],
  ['C5', 'F4', 1], ['A4', null, 1], ['G4', null, 0.5], ['G4', null, 0.5],
  ['A4', 'D4', 1], ['D5', 'G4', 1], ['B4', null, 1], ['C5', 'C4', 2.5], [null, null, 0.5],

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

function encodeWavFromAudioBuffer(audioBuffer) {
  const numChannels = Math.min(2, audioBuffer.numberOfChannels);
  const sampleRate = audioBuffer.sampleRate;
  const numFrames = audioBuffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(audioBuffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export class MusicBox {
  constructor() {
    this.ctx = null;
    this.synthGain = null;
    this.mediaGain = null;
    this.analyser = null;
    this.freqData = null;

    this.mode = 'synth'; // 'synth' | 'custom'
    this.isPlaying = false;
    this.volume = 0.7;

    this.stepIndex = 0;
    this.timerId = null;
    this.energy = 0;
    this.tempoMs = 390;

    // Reusable hidden <video> element handles BOTH audio/* and video/* (extracting audio smoothly)
    this.mediaEl = document.createElement('video');
    this.mediaEl.loop = true;
    this.mediaEl.playsInline = true;
    this.mediaEl.preload = 'auto';
    this.mediaEl.crossOrigin = 'anonymous';
    this.mediaEl.style.display = 'none';
    document.body.appendChild(this.mediaEl);

    this.mediaSourceNode = null;
    this.currentObjectUrl = null;
    this.currentFile = null;
    this.trackName = '内置 · 圣诞八音盒';
    this.isVideoSource = false;
  }

  _ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    // Built-in synth chain with gentle music-box reverb/delay
    this.synthGain = this.ctx.createGain();
    this.synthGain.gain.value = 0.36 * this.volume;

    const delay = this.ctx.createDelay();
    delay.delayTime.value = 0.28;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.28;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2600;

    this.synthGain.connect(this.ctx.destination);
    this.synthGain.connect(delay);
    delay.connect(filter);
    filter.connect(feedback);
    feedback.connect(delay);
    filter.connect(this.ctx.destination);

    // Custom audio / extracted video audio chain with real-time FFT analyser
    this.mediaGain = this.ctx.createGain();
    this.mediaGain.gain.value = this.volume;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.78;
    this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

    this.mediaSourceNode = this.ctx.createMediaElementSource(this.mediaEl);
    this.mediaSourceNode.connect(this.analyser);
    this.analyser.connect(this.mediaGain);
    this.mediaGain.connect(this.ctx.destination);
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val)));
    if (this.synthGain) this.synthGain.gain.value = 0.36 * this.volume;
    if (this.mediaGain) this.mediaGain.gain.value = this.volume;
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
    gain.connect(this.synthGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + Math.max(0.55, durationSec * 2.2));
    overtone.stop(now + 0.45);
  }

  _tick() {
    if (!this.isPlaying || this.mode !== 'synth') return;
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

  async loadFile(file) {
    if (!file) return null;
    this._ensureContext();
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    this.stop();

    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
    }
    this.currentObjectUrl = URL.createObjectURL(file);
    this.currentFile = file;
    this.isVideoSource =
      file.type.startsWith('video/') || /\.(mp4|mov|webm|mkv|m4v|avi)$/i.test(file.name);
    const cleanName = file.name.replace(/\.[^.]+$/, '');
    this.trackName = this.isVideoSource ? `🎬 视频音轨 · ${cleanName}` : `🎵 ${cleanName}`;
    this.mode = 'custom';

    this.mediaEl.src = this.currentObjectUrl;
    this.mediaEl.currentTime = 0;

    await new Promise((resolve, reject) => {
      const onReady = () => {
        cleanup();
        resolve();
      };
      const onErr = () => {
        cleanup();
        reject(new Error('浏览器无法解码该音视频格式，建议更换 MP3 / WAV / MP4'));
      };
      const cleanup = () => {
        this.mediaEl.removeEventListener('loadedmetadata', onReady);
        this.mediaEl.removeEventListener('error', onErr);
      };
      this.mediaEl.addEventListener('loadedmetadata', onReady);
      this.mediaEl.addEventListener('error', onErr);
    });

    await this.start();
    return {
      trackName: this.trackName,
      isVideoSource: this.isVideoSource
    };
  }

  async exportExtractedWav() {
    if (!this.currentFile) {
      throw new Error('请先导入视频或音频文件');
    }
    this._ensureContext();
    const arrayBuffer = await this.currentFile.arrayBuffer();
    const audioBuffer = await this.ctx.decodeAudioData(arrayBuffer.slice(0));
    const wavBlob = encodeWavFromAudioBuffer(audioBuffer);
    const url = URL.createObjectURL(wavBlob);
    const baseName = this.currentFile.name.replace(/\.[^.]+$/, '');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName}-extracted-audio.wav`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return `${baseName}-extracted-audio.wav`;
  }

  async switchToBuiltIn() {
    const wasPlaying = this.isPlaying;
    this.stop();
    this.mode = 'synth';
    this.isVideoSource = false;
    this.currentFile = null;
    this.trackName = '内置 · 圣诞八音盒';
    if (wasPlaying) {
      await this.start();
    }
  }

  serializeAudio() {
    return {
      mode: this.mode,
      volume: this.volume,
      fileName: this.currentFile?.name || null,
      isVideoSource: this.isVideoSource,
      blob: this.mode === 'custom' && this.currentFile ? this.currentFile : null
    };
  }

  async restoreAudio(savedAudio) {
    if (!savedAudio) return;
    if (typeof savedAudio.volume === 'number') {
      this.setVolume(savedAudio.volume);
    }
    if (savedAudio.mode === 'custom' && savedAudio.blob) {
      if (this.currentObjectUrl) {
        URL.revokeObjectURL(this.currentObjectUrl);
      }
      const fileName = savedAudio.fileName || '已保存的音乐';
      // Keep original File or wrap Blob with name property
      const restoredFile =
        savedAudio.blob instanceof File
          ? savedAudio.blob
          : new File([savedAudio.blob], fileName, { type: savedAudio.blob.type || 'audio/mpeg' });
      this.currentFile = restoredFile;
      this.currentObjectUrl = URL.createObjectURL(restoredFile);
      this.isVideoSource = Boolean(savedAudio.isVideoSource);
      const cleanName = fileName.replace(/\.[^.]+$/, '');
      this.trackName = this.isVideoSource ? `🎬 视频音轨 · ${cleanName}` : `🎵 ${cleanName}`;
      this.mode = 'custom';
      this.mediaEl.src = this.currentObjectUrl;
    }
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

    if (this.mode === 'custom') {
      await this.mediaEl.play();
    } else {
      this._tick();
    }
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (!this.mediaEl.paused) {
      this.mediaEl.pause();
    }
  }

  getEnergy() {
    if (!this.isPlaying) {
      this.energy *= 0.88;
      return this.energy;
    }
    if (this.mode === 'custom' && this.analyser && this.freqData) {
      this.analyser.getByteFrequencyData(this.freqData);
      // Average warm bass + mid frequency bins for musical starlight pulse
      let sum = 0;
      const bins = Math.min(36, this.freqData.length);
      for (let i = 1; i < bins; i++) sum += this.freqData[i];
      const target = Math.min(1.0, (sum / (bins * 255)) * 1.65);
      this.energy += (target - this.energy) * 0.25;
      return this.energy;
    }
    this.energy *= 0.92;
    return this.energy;
  }
}
