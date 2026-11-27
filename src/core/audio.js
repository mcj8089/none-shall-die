/**
 * audio.js —— WebAudio 音频管理。全部音效/BGM 为 tools/gen_audio.py 原创合成。
 * 解码后缓存 AudioBuffer，play() 走独立 source；BGM 单独循环通道。
 */
import { Storage } from './storage.js';

const MANIFEST = [
  { id: 'bgm',      src: 'assets/audio/bgm.wav',      loop: true,  gain: 0.5 },
  { id: 'jump',     src: 'assets/audio/jump.wav',     loop: false, gain: 0.9 },
  { id: 'land',     src: 'assets/audio/land.wav',     loop: false, gain: 0.7 },
  { id: 'death',    src: 'assets/audio/death.wav',    loop: false, gain: 1.0 },
  { id: 'click',    src: 'assets/audio/click.wav',    loop: false, gain: 0.8 },
  { id: 'record',   src: 'assets/audio/record.wav',   loop: false, gain: 0.9 },
  { id: 'gameover', src: 'assets/audio/gameover.wav', loop: false, gain: 0.9 },
  { id: 'scream',   src: 'assets/audio/scream.wav',   loop: false, gain: 0.9 },
];

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.buffers = new Map();
    this.master = null;
    this.bgmGain = null;
    this.bgmSource = null;
    this.muted = Storage.getMuted();
    this.loaded = 0;
    this.total = MANIFEST.length;
    this.failures = 0;
  }

  /** 预加载全部音频；onProgress(loaded, total)。永不 reject，缺文件只计数。 */
  async load(onProgress) {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) { this.ctx = null; return; }
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 1;
    this.master.connect(this.ctx.destination);
    this.bgmGain = this.ctx.createGain();
    this.bgmGain.gain.value = 1;
    this.bgmGain.connect(this.master);

    await Promise.all(MANIFEST.map(async (m) => {
      try {
        // 单文件版：音频以 base64 注入 window.__NSD_AUDIO；开发版走 fetch
        const src = (window.__NSD_AUDIO && window.__NSD_AUDIO[m.id]) || m.src;
        if (src.startsWith('data:')) {
          const buf = await this.ctx.decodeAudioData(await (await fetch(src)).arrayBuffer());
          this.buffers.set(m.id, { buf, loop: m.loop, gain: m.gain });
        } else {
          const res = await fetch(src);
          if (!res.ok) throw new Error(res.status);
          const buf = await this.ctx.decodeAudioData(await res.arrayBuffer());
          this.buffers.set(m.id, { buf, loop: m.loop, gain: m.gain });
        }
      } catch (e) { this.failures++; }
      this.loaded++;
      if (onProgress) onProgress(this.loaded, this.total);
    }));
  }

  get loadedCount() { return this.loaded; }
  get totalCount() { return this.total; }

  resumeCtx() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }

  play(id) {
    if (!this.ctx || this.muted) return;
    const entry = this.buffers.get(id);
    if (!entry) return;
    this.resumeCtx();
    const src = this.ctx.createBufferSource();
    src.buffer = entry.buf;
    src.loop = entry.loop;
    const g = this.ctx.createGain();
    g.gain.value = entry.gain;
    src.connect(g);
    g.connect(id === 'bgm' ? this.bgmGain : this.master);
    src.start(0);
    if (id === 'bgm') this.bgmSource = src;
    return src;
  }

  startBgm() {
    if (this.bgmSource) return;
    this.play('bgm');
  }
  stopBgm() {
    if (this.bgmSource) { try { this.bgmSource.stop(); } catch (e) {} this.bgmSource = null; }
  }

  setMuted(m) {
    this.muted = m;
    Storage.setMuted(m);
    if (this.master) this.master.gain.value = m ? 0 : 1;
  }
  toggleMute() { this.setMuted(!this.muted); return this.muted; }
}
