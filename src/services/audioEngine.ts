import { BgmTrackKey, SfxKey } from '../config/assetsConfig';
import { AudioSettings } from '../types/game';
import { driveAssetStore } from './driveAssetStore';

/**
 * Hệ thống âm thanh hai tầng:
 * 1. Ưu tiên kiểm tra file .mp3 trong /assets/audio/... (nếu người dùng đã thêm file thật).
 * 2. Tự động fallback sang Web Audio API Anime Synthesizer hoàn chỉnh (0 lỗi, hoạt động ngay lập tức).
 */
class AnimeAudioEngine {
  private ctx: AudioContext | null = null;
  private settings: AudioSettings = { bgmVolume: 0.45, sfxVolume: 0.75, muted: false };
  private currentBgmKey: BgmTrackKey | null = null;
  private bgmAudioEl: HTMLAudioElement | null = null;
  private synthBgmTimer: number | null = null;
  private synthStep = 0;
  private fileExistsCache = new Map<string, boolean>();
  private unlocked = false;
  private bgmDucked = false;
  private bgmDuckFactor = 1; // 1 = full volume, 0 = fully ducked for Listening
  private duckFadeRaf: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    this.ensureContext();
    if (this.currentBgmKey) {
      this.startBgm(this.currentBgmKey);
    }
  }

  private getEffectiveBgmVolume(): number {
    if (this.settings.muted) return 0;
    return Math.max(0, Math.min(1, this.settings.bgmVolume * this.bgmDuckFactor));
  }

  /**
   * Tự động hạ nhạc nền BGM xuống 0 mượt trong 300ms khi băng Listening đang phát,
   * và tự động nâng trở lại mức cài đặt khi tạm dừng hoặc phát xong.
   */
  public setBgmDucked(ducked: boolean, durationMs = 300) {
    if (this.bgmDucked === ducked && this.duckFadeRaf === null) return;
    this.bgmDucked = ducked;

    if (this.duckFadeRaf !== null) {
      window.cancelAnimationFrame(this.duckFadeRaf);
      this.duckFadeRaf = null;
    }

    const startFactor = this.bgmDuckFactor;
    const targetFactor = ducked ? 0 : 1;
    if (Math.abs(targetFactor - startFactor) < 0.005 || durationMs <= 0) {
      this.bgmDuckFactor = targetFactor;
      if (this.bgmAudioEl) {
        this.bgmAudioEl.volume = this.getEffectiveBgmVolume();
      }
      return;
    }

    const startTime = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      this.bgmDuckFactor = startFactor + (targetFactor - startFactor) * progress;
      if (this.bgmAudioEl) {
        this.bgmAudioEl.volume = this.getEffectiveBgmVolume();
      }
      if (progress < 1) {
        this.duckFadeRaf = window.requestAnimationFrame(step);
      } else {
        this.bgmDuckFactor = targetFactor;
        this.duckFadeRaf = null;
      }
    };
    this.duckFadeRaf = window.requestAnimationFrame(step);
  }

  public updateSettings(next: AudioSettings) {
    this.settings = { ...next };
    if (this.bgmAudioEl) {
      this.bgmAudioEl.volume = this.getEffectiveBgmVolume();
    }
    if (this.settings.muted || this.settings.bgmVolume <= 0.001) {
      this.stopSynthBgm();
    } else if (this.unlocked && this.currentBgmKey && !this.bgmAudioEl && !this.synthBgmTimer) {
      this.startSynthBgm(this.currentBgmKey);
    }
  }

  private async checkAssetExists(url: string): Promise<boolean> {
    if (this.fileExistsCache.has(url)) return this.fileExistsCache.get(url)!;
    try {
      const res = await fetch(url, { method: 'HEAD' });
      const contentType = res.headers.get('content-type') || '';
      const ok = res.ok && (contentType.includes('audio') || contentType.includes('octet-stream'));
      this.fileExistsCache.set(url, ok);
      return ok;
    } catch {
      this.fileExistsCache.set(url, false);
      return false;
    }
  }

  public async playBgm(track: BgmTrackKey) {
    if (this.currentBgmKey === track && (this.bgmAudioEl || this.synthBgmTimer)) return;
    this.currentBgmKey = track;
    if (!this.unlocked) return;
    await this.startBgm(track);
  }

  private async startBgm(track: BgmTrackKey) {
    this.stopBgm(false);
    const { url, isExternal } = driveAssetStore.getBgmUrl(track);
    const exists = isExternal ? true : await this.checkAssetExists(url);
    if (this.currentBgmKey !== track) return;

    if (exists) {
      try {
        const audio = new Audio(url);
        audio.loop = true;
        audio.volume = this.getEffectiveBgmVolume();
        await audio.play();
        this.bgmAudioEl = audio;
        return;
      } catch {
        // Fallback to synth
      }
    }
    if (!this.settings.muted && this.settings.bgmVolume > 0.001) {
      this.startSynthBgm(track);
    }
  }

  public stopBgm(clearKey = true) {
    if (clearKey) this.currentBgmKey = null;
    if (this.bgmAudioEl) {
      this.bgmAudioEl.pause();
      this.bgmAudioEl.src = '';
      this.bgmAudioEl = null;
    }
    this.stopSynthBgm();
  }

  private stopSynthBgm() {
    if (this.synthBgmTimer !== null) {
      window.clearInterval(this.synthBgmTimer);
      this.synthBgmTimer = null;
    }
  }

  private startSynthBgm(track: BgmTrackKey) {
    this.stopSynthBgm();
    const melodies: Record<BgmTrackKey, { notes: number[]; bass: number[]; tempoMs: number; wave: OscillatorType }> = {
      title: {
        notes: [523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 587.33],
        bass: [130.81, 130.81, 146.83, 164.81],
        tempoMs: 360,
        wave: 'triangle',
      },
      world_map: {
        notes: [440, 523.25, 659.25, 587.33, 523.25, 440, 392, 440],
        bass: [110, 130.81, 146.83, 130.81],
        tempoMs: 390,
        wave: 'sine',
      },
      battle_forest: {
        notes: [523.25, 587.33, 659.25, 783.99, 659.25, 880, 783.99, 659.25],
        bass: [130.81, 164.81, 196, 164.81],
        tempoMs: 250,
        wave: 'triangle',
      },
      battle_cyber: {
        notes: [587.33, 739.99, 880, 739.99, 987.77, 880, 739.99, 659.25],
        bass: [146.83, 146.83, 185, 220],
        tempoMs: 215,
        wave: 'sawtooth',
      },
      battle_glacier: {
        notes: [659.25, 783.99, 987.77, 1174.66, 987.77, 783.99, 739.99, 659.25],
        bass: [164.81, 196, 146.83, 164.81],
        tempoMs: 270,
        wave: 'sine',
      },
      battle_temple: {
        notes: [440, 523.25, 659.25, 880, 783.99, 659.25, 622.25, 587.33],
        bass: [110, 110, 130.81, 123.47],
        tempoMs: 210,
        wave: 'sawtooth',
      },
      battle_volcano: {
        notes: [440, 493.88, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25],
        bass: [110, 146.83, 130.81, 164.81],
        tempoMs: 205,
        wave: 'sawtooth',
      },
      battle_ocean: {
        notes: [523.25, 659.25, 783.99, 987.77, 880, 783.99, 659.25, 587.33],
        bass: [130.81, 196, 174.61, 164.81],
        tempoMs: 255,
        wave: 'triangle',
      },
      shop: {
        notes: [523.25, 659.25, 783.99, 659.25, 880, 783.99, 659.25, 587.33],
        bass: [174.61, 196, 130.81, 164.81],
        tempoMs: 340,
        wave: 'triangle',
      },
    };

    const pattern = melodies[track] || melodies.title;
    this.synthStep = 0;

    this.synthBgmTimer = window.setInterval(() => {
      const effVol = this.getEffectiveBgmVolume();
      if (effVol <= 0.002) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const vol = effVol * 0.095;
      const freq = pattern.notes[this.synthStep % pattern.notes.length];

      // Lead voice
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = pattern.wave === 'sawtooth' ? 1400 : 2800;

      osc.type = pattern.wave;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(vol, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + pattern.tempoMs / 1000 * 0.9);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + pattern.tempoMs / 1000);

      // Soft bass on every 2nd step
      if (this.synthStep % 2 === 0) {
        const bassFreq = pattern.bass[Math.floor(this.synthStep / 2) % pattern.bass.length];
        const bOsc = ctx.createOscillator();
        const bGain = ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bassFreq, now);
        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.exponentialRampToValueAtTime(vol * 1.1, now + 0.03);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + (pattern.tempoMs / 1000) * 1.8);
        bOsc.connect(bGain);
        bGain.connect(ctx.destination);
        bOsc.start(now);
        bOsc.stop(now + (pattern.tempoMs / 1000) * 1.85);
      }

      this.synthStep++;
    }, pattern.tempoMs);
  }

  public async playSfx(key: SfxKey, pitchStep = 0) {
    if (this.settings.muted || this.settings.sfxVolume <= 0.001) return;
    this.unlock();

    const { url, isExternal } = driveAssetStore.getSfxUrl(key);
    if (pitchStep === 0) {
      const exists = isExternal ? true : await this.checkAssetExists(url);
      if (exists) {
        try {
          const el = new Audio(url);
          el.volume = this.settings.sfxVolume;
          await el.play();
          return;
        } catch {
          // fallback to synth
        }
      }
    }

    this.playSynthSfx(key, pitchStep);
  }

  private playSynthSfx(key: SfxKey, pitchStep = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = this.settings.sfxVolume * 0.25;

    const tone = (
      freqStart: number,
      freqEnd: number,
      dur: number,
      type: OscillatorType = 'sine',
      delay = 0,
      gainScale = 1
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now + delay);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + delay + dur);
      }
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.001, vol * gainScale), now + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };

    const noise = (dur: number, delay = 0, gainScale = 0.6, cutoff = 1800) => {
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = cutoff;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol * gainScale, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now + delay);
    };

    switch (key) {
      case 'click':
        // Crystal anime UI click
        tone(1180, 1760, 0.075, 'triangle', 0, 0.65);
        tone(1760, 2340, 0.06, 'sine', 0.03, 0.45);
        break;
      case 'hover':
        tone(820, 960, 0.04, 'sine', 0, 0.22);
        break;
      case 'encounter':
        tone(220, 660, 0.26, 'sawtooth', 0, 0.6);
        tone(440, 880, 0.28, 'triangle', 0.08, 0.65);
        noise(0.18, 0.04, 0.5, 2200);
        break;
      case 'boss_cutin':
        tone(110, 55, 0.55, 'sawtooth', 0, 0.9);
        tone(220, 440, 0.35, 'square', 0.06, 0.5);
        tone(660, 990, 0.4, 'triangle', 0.2, 0.7);
        noise(0.3, 0, 0.75, 900);
        break;
      case 'item_use':
        tone(659, 987, 0.14, 'triangle', 0, 0.7);
        tone(987, 1318, 0.16, 'sine', 0.08, 0.75);
        tone(1318, 1760, 0.2, 'sine', 0.16, 0.7);
        break;
      case 'correct':
        tone(587.33, 587.33, 0.1, 'triangle', 0, 0.75);
        tone(880, 880, 0.18, 'triangle', 0.08, 0.85);
        tone(1174.66, 1174.66, 0.24, 'sine', 0.16, 0.7);
        break;
      case 'throw':
        // Whoosh rising then curving
        tone(260, 920, 0.24, 'sine', 0, 0.75);
        tone(920, 420, 0.22, 'triangle', 0.2, 0.6);
        noise(0.32, 0.02, 0.55, 1600);
        break;
      case 'impact':
        tone(180, 48, 0.22, 'sawtooth', 0, 1.0);
        tone(1200, 320, 0.14, 'triangle', 0, 0.8);
        noise(0.16, 0, 0.95, 1200);
        break;
      case 'shake': {
        // Ascending pitch per beat (pitchStep = 0, 1, 2)
        const base = 330 * Math.pow(1.22, pitchStep);
        tone(base, base * 1.18, 0.13, 'triangle', 0, 0.8);
        tone(base * 1.5, base * 1.35, 0.12, 'sine', 0.09, 0.6);
        break;
      }
      case 'capture_success': {
        // Classic anime Victory Fanfare!
        const fanfare = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
        const delays = [0, 0.11, 0.22, 0.34, 0.52, 0.64];
        const durs = [0.11, 0.11, 0.12, 0.18, 0.11, 0.48];
        fanfare.forEach((f, idx) => {
          tone(f, f, durs[idx], 'triangle', delays[idx], 0.9);
          tone(f * 0.5, f * 0.5, durs[idx], 'sine', delays[idx], 0.5);
        });
        break;
      }
      case 'shield_break':
        noise(0.28, 0, 1.0, 3200);
        tone(1480, 420, 0.22, 'sawtooth', 0, 0.8);
        tone(980, 260, 0.26, 'triangle', 0.06, 0.7);
        break;
      case 'fail':
        // Glass shatter + descending fail tone
        noise(0.35, 0, 0.95, 3600);
        tone(420, 180, 0.28, 'sawtooth', 0.02, 0.8);
        tone(310, 130, 0.36, 'square', 0.14, 0.6);
        break;
      case 'evolve': {
        const chord = [440, 554.37, 659.25, 880, 1108.73, 1318.51];
        chord.forEach((f, idx) => {
          tone(f, f * 1.02, 0.35, 'triangle', idx * 0.09, 0.85);
        });
        break;
      }
      case 'buy':
        tone(987.77, 987.77, 0.09, 'sine', 0, 0.75);
        tone(1318.51, 1318.51, 0.22, 'triangle', 0.08, 0.85);
        break;
      case 'tick':
        tone(880, 740, 0.055, 'square', 0, 0.38);
        break;
    }
  }
}

export const audioEngine = new AnimeAudioEngine();
