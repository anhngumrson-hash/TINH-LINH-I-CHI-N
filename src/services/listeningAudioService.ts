import { DriveAudioFile, TeachingSettings } from '../types/game';
import { audioEngine } from './audioEngine';
import { getStoredDriveSyncUrl, loadCachedDriveMeta } from './googleDriveSync';
import { ttsService } from './ttsService';

export type ListeningRate = 0.75 | 0.9 | 1.0;

export interface DialogueLine {
  speaker: string | null;
  text: string;
  voiceSlot: 0 | 1; // 0 = Female / Speaker A, 1 = Male / Speaker B
  estimatedSec: number;
}

export interface ListeningPlaybackState {
  status: 'idle' | 'loading' | 'playing' | 'paused' | 'ended' | 'error';
  sourceMode: 'drive' | 'url' | 'tts';
  sourceLabel: string;
  currentTime: number;
  duration: number;
  playbackRate: ListeningRate;
  activeSpeaker: string | null;
  activeLineIndex: number;
  totalLines: number;
  errorNote?: string;
}

const MALE_SPEAKER_REGEX =
  /\b(man|boy|male|father|dad|mr|sir|uncle|brother|son|nam|minh|hung|tuan|long|duc|khanh|tom|john|david|peter|mike|alex|ben|jack|mark|paul|speaker\s*2|b)\b/i;
const FEMALE_SPEAKER_REGEX =
  /\b(woman|girl|female|mother|mom|mum|ms|mrs|miss|aunt|sister|daughter|lan|mai|linh|hoa|ngoc|trang|huong|anna|sarah|mary|emma|lisa|kate|lucy|jane|speaker\s*1|a)\b/i;

const MALE_VOICE_HINT = /\b(male|ryan|daniel|arthur|oliver|george|david|mark|alex|guy|christopher|james|thomas|uk english male)\b/i;
const FEMALE_VOICE_HINT = /\b(female|sonia|libby|maisie|serena|martha|kate|stephanie|hazel|susan|aria|jenny|samantha|uk english female)\b/i;

export function parseTranscriptDialogue(transcript?: string): DialogueLine[] {
  if (!transcript || !transcript.trim()) return [];
  const rawLines = transcript
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const speakerSlotMap = new Map<string, 0 | 1>();
  let nextFallbackSlot: 0 | 1 = 0;

  return rawLines.map((line) => {
    const match = line.match(/^([A-Za-zÀ-ỹ0-9][A-Za-zÀ-ỹ0-9\s.'-]{0,20})\s*:\s*(.+)$/);
    let speaker: string | null = null;
    let text = line;
    let voiceSlot: 0 | 1 = 0;

    if (match) {
      speaker = match[1].trim();
      text = match[2].trim();
      const key = speaker.toLowerCase();
      if (speakerSlotMap.has(key)) {
        voiceSlot = speakerSlotMap.get(key)!;
      } else {
        if (MALE_SPEAKER_REGEX.test(speaker)) {
          voiceSlot = 1;
        } else if (FEMALE_SPEAKER_REGEX.test(speaker)) {
          voiceSlot = 0;
        } else {
          voiceSlot = nextFallbackSlot;
          nextFallbackSlot = nextFallbackSlot === 0 ? 1 : 0;
        }
        speakerSlotMap.set(key, voiceSlot);
      }
    }

    const words = text.split(/\s+/).filter(Boolean).length;
    const estimatedSec = Math.max(1.8, words / 2.25);

    return { speaker, text, voiceSlot, estimatedSec };
  });
}

function decodeBase64ToBlobUrl(base64Raw: string, mimeType = 'audio/mpeg'): string {
  const cleaned = base64Raw.includes(',') ? base64Raw.split(',')[1] : base64Raw;
  const binary = window.atob(cleaned.replace(/\s+/g, ''));
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType || 'audio/mpeg' });
  return URL.createObjectURL(blob);
}

/**
 * Dịch vụ phát âm thanh Nghe hiểu (Listening) đa nguồn:
 * 1. File .mp3 / .wav / .m4a từ thư mục Google Drive (Apps Script v2 action=audio&fileId=...)
 *    với bộ nhớ đệm Blob URL trong RAM theo fileId (câu 2, 3, 4 phát tức thì 0 độ trễ).
 * 2. Link URL âm thanh trực tiếp (https://... hoặc /assets/...).
 * 3. Tự động đọc hội thoại 2 giọng Nam/Nữ bằng Web Speech API (TTS Fallback)
 *    kèm highlight tên người đang nói và tự động hạ nhạc nền BGM xuống 0 trong lúc phát.
 */
class ListeningAudioService {
  private driveAudioMap = new Map<string, DriveAudioFile>();
  private blobUrlCache = new Map<string, string>(); // fileId -> objectURL
  private listeners = new Set<(state: ListeningPlaybackState) => void>();

  private audioEl: HTMLAudioElement | null = null;
  private rafId: number | null = null;
  private ttsSessionId = 0;
  private ttsPauseTimer: number | null = null;
  private ttsClockTimer: number | null = null;

  private activeTrackKey = '';
  private activeGroupScopeKey = '';
  private currentAudioUrl = '';
  private currentTranscript = '';
  private currentDialogue: DialogueLine[] = [];
  private currentTeaching: TeachingSettings | null = null;
  private currentMuted = false;
  private ttsLineIndex = 0;
  private ttsLineStartOffsetSec = 0;
  private ttsLineStartedAtMs = 0;

  private state: ListeningPlaybackState = {
    status: 'idle',
    sourceMode: 'tts',
    sourceLabel: 'Hội thoại AI (TTS)',
    currentTime: 0,
    duration: 0,
    playbackRate: 0.9,
    activeSpeaker: null,
    activeLineIndex: -1,
    totalLines: 0,
  };

  constructor() {
    // Khởi nạp danh sách file audio Drive đã lưu đệm từ lần đồng bộ trước
    const meta = loadCachedDriveMeta();
    if (meta.audioFiles?.length) {
      this.setDriveAudioFiles(meta.audioFiles);
    }
  }

  public setDriveAudioFiles(files: DriveAudioFile[]) {
    this.driveAudioMap.clear();
    for (const file of files) {
      if (!file?.fileName) continue;
      const lower = file.fileName.trim().toLowerCase();
      this.driveAudioMap.set(lower, file);
      const base = lower.split('/').pop();
      if (base && !this.driveAudioMap.has(base)) {
        this.driveAudioMap.set(base, file);
      }
    }
  }

  public getDriveAudioFiles(): DriveAudioFile[] {
    const seen = new Set<string>();
    const list: DriveAudioFile[] = [];
    for (const file of this.driveAudioMap.values()) {
      if (seen.has(file.fileId)) continue;
      seen.add(file.fileId);
      list.push(file);
    }
    return list;
  }

  public findDriveAudioFile(audioUrl?: string): DriveAudioFile | null {
    if (!audioUrl) return null;
    const key = audioUrl.trim().toLowerCase();
    if (!key || key === 'tts') return null;
    const direct = this.driveAudioMap.get(key);
    if (direct) return direct;
    const base = key.split('/').pop() || '';
    return this.driveAudioMap.get(base) || null;
  }

  public subscribe(listener: (state: ListeningPlaybackState) => void): () => void {
    this.listeners.add(listener);
    listener({ ...this.state });
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getState(): ListeningPlaybackState {
    return { ...this.state };
  }

  private emit(patch: Partial<ListeningPlaybackState>) {
    this.state = { ...this.state, ...patch };
    const shouldDuck = this.state.status === 'playing';
    audioEngine.setBgmDucked(shouldDuck, 300);
    const snapshot = { ...this.state };
    this.listeners.forEach((fn) => fn(snapshot));
  }

  private clearHtmlAudio() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.onended = null;
      this.audioEl.onerror = null;
      this.audioEl.onloadedmetadata = null;
      this.audioEl.ontimeupdate = null;
      this.audioEl.src = '';
      this.audioEl = null;
    }
  }

  private clearTtsPlayback() {
    this.ttsSessionId += 1;
    if (this.ttsPauseTimer !== null) {
      window.clearTimeout(this.ttsPauseTimer);
      this.ttsPauseTimer = null;
    }
    if (this.ttsClockTimer !== null) {
      window.clearInterval(this.ttsClockTimer);
      this.ttsClockTimer = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore cancel error
      }
    }
  }

  public stop() {
    this.clearHtmlAudio();
    this.clearTtsPlayback();
    this.ttsLineIndex = 0;
    this.activeTrackKey = '';
    this.activeGroupScopeKey = '';
    this.emit({
      status: 'idle',
      currentTime: 0,
      activeSpeaker: null,
      activeLineIndex: -1,
      errorNote: undefined,
    });
  }

  /**
   * Chuẩn bị nguồn phát cho câu hỏi hiện tại (KHÔNG reset audio đang phát khi chuyển giữa các câu cùng `groupId`).
   */
  public prepareTrack(
    audioUrl: string | undefined,
    transcript: string | undefined,
    teaching: TeachingSettings,
    muted: boolean,
    groupScopeKey?: string
  ) {
    this.currentTeaching = teaching;
    this.currentMuted = muted;

    const cleanUrl = (audioUrl || '').trim();
    const cleanTranscript = (transcript || '').trim();
    const cleanGroupScope = (groupScopeKey || '').trim();
    const nextKey = `${cleanUrl}::${cleanTranscript}`;

    const isSameGroup =
      Boolean(cleanGroupScope) &&
      cleanGroupScope === this.activeGroupScopeKey &&
      this.state.status !== 'error';
    const isSameTrack = nextKey === this.activeTrackKey && this.state.status !== 'error';

    if (isSameGroup || isSameTrack) {
      // Vẫn cùng bài nghe (VD chuyển từ câu 1 sang câu 2 cùng groupId): giữ nguyên tiến trình audio đang phát!
      if (this.audioEl) {
        this.audioEl.muted = muted;
      }
      return;
    }

    this.stop();
    this.activeTrackKey = nextKey;
    this.activeGroupScopeKey = cleanGroupScope;
    this.currentAudioUrl = cleanUrl;
    this.currentTranscript = cleanTranscript;
    this.currentDialogue = parseTranscriptDialogue(cleanTranscript);

    const driveFile = this.findDriveAudioFile(cleanUrl);
    const isDirectUrl = /^https?:\/\//i.test(cleanUrl) || cleanUrl.startsWith('/assets/');
    const isExplicitTts = !cleanUrl || cleanUrl.toLowerCase() === 'tts';

    const estimatedTtsDur = this.currentDialogue.reduce((sum, l) => sum + l.estimatedSec, 0);

    if (!isExplicitTts && driveFile) {
      this.emit({
        status: 'idle',
        sourceMode: 'drive',
        sourceLabel: `Drive: ${driveFile.fileName}`,
        currentTime: 0,
        duration: 0,
        activeSpeaker: null,
        activeLineIndex: -1,
        totalLines: this.currentDialogue.length,
        errorNote: undefined,
      });
    } else if (!isExplicitTts && isDirectUrl) {
      this.emit({
        status: 'idle',
        sourceMode: 'url',
        sourceLabel: 'Audio MP3',
        currentTime: 0,
        duration: 0,
        activeSpeaker: null,
        activeLineIndex: -1,
        totalLines: this.currentDialogue.length,
        errorNote: undefined,
      });
    } else {
      this.emit({
        status: 'idle',
        sourceMode: 'tts',
        sourceLabel:
          this.currentDialogue.some((l) => Boolean(l.speaker))
            ? 'Hội thoại AI (2 giọng Anh-Anh)'
            : 'Giọng đọc AI (Anh-Anh)',
        currentTime: 0,
        duration: Math.round(estimatedTtsDur),
        activeSpeaker: null,
        activeLineIndex: -1,
        totalLines: this.currentDialogue.length,
        errorNote: undefined,
      });
    }
  }

  public updateAudioPrefs(teaching: TeachingSettings, muted: boolean) {
    this.currentTeaching = teaching;
    this.currentMuted = muted;
    if (this.audioEl) {
      this.audioEl.muted = muted;
    }
  }

  public setRate(rate: ListeningRate) {
    this.emit({ playbackRate: rate });
    if (this.audioEl) {
      this.audioEl.playbackRate = rate;
    }
    if (this.state.sourceMode === 'tts' && this.state.status === 'playing') {
      // Áp dụng ngay tốc độ mới từ câu thoại đang đọc
      const resumeAt = Math.max(0, this.ttsLineIndex);
      this.clearTtsPlayback();
      this.startTtsFromLine(resumeAt);
    }
  }

  public seek(seconds: number) {
    if (this.audioEl && Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 0) {
      const clamped = Math.max(0, Math.min(this.audioEl.duration, seconds));
      this.audioEl.currentTime = clamped;
      this.emit({ currentTime: clamped });
      return;
    }
    if (this.state.sourceMode === 'tts' && this.currentDialogue.length > 0) {
      let acc = 0;
      let targetIdx = 0;
      for (let i = 0; i < this.currentDialogue.length; i++) {
        if (seconds <= acc + this.currentDialogue[i].estimatedSec) {
          targetIdx = i;
          break;
        }
        acc += this.currentDialogue[i].estimatedSec;
        targetIdx = i;
      }
      this.ttsLineIndex = targetIdx;
      const wasPlaying = this.state.status === 'playing';
      this.clearTtsPlayback();
      this.emit({ currentTime: acc, activeLineIndex: targetIdx });
      if (wasPlaying) {
        this.startTtsFromLine(targetIdx);
      }
    }
  }

  public async togglePlay() {
    if (this.state.status === 'playing') {
      this.pause();
    } else {
      await this.play();
    }
  }

  public pause() {
    if (this.audioEl) {
      this.audioEl.pause();
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.emit({ status: 'paused' });
      return;
    }
    if (this.state.sourceMode === 'tts' && this.state.status === 'playing') {
      this.clearTtsPlayback();
      this.emit({ status: 'paused' });
    }
  }

  public async restart() {
    if (this.audioEl) {
      this.audioEl.currentTime = 0;
      this.emit({ currentTime: 0 });
      await this.play();
      return;
    }
    this.clearTtsPlayback();
    this.ttsLineIndex = 0;
    this.emit({ currentTime: 0, activeLineIndex: -1, activeSpeaker: null });
    await this.play();
  }

  private async fetchDriveAudioBlobUrl(file: DriveAudioFile): Promise<string> {
    const cached = this.blobUrlCache.get(file.fileId);
    if (cached) return cached;

    const syncUrl = getStoredDriveSyncUrl().trim();
    if (!syncUrl) {
      throw new Error('Chưa cấu hình URL Google Apps Script.');
    }

    const sep = syncUrl.includes('?') ? '&' : '?';
    // Simple GET request without custom headers -> zero CORS preflight!
    const url = `${syncUrl}${sep}action=audio&fileId=${encodeURIComponent(file.fileId)}`;
    const res = await fetch(url, { method: 'GET', redirect: 'follow' });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const rawText = await res.text();
    const json = JSON.parse(rawText) as {
      ok?: boolean;
      base64?: string;
      mimeType?: string;
      error?: string;
    };
    if (json.ok === false || !json.base64) {
      throw new Error(json.error || 'Apps Script không trả về dữ liệu base64 âm thanh.');
    }

    const blobUrl = decodeBase64ToBlobUrl(json.base64, json.mimeType || file.mimeType || 'audio/mpeg');
    this.blobUrlCache.set(file.fileId, blobUrl);
    return blobUrl;
  }

  private startHtmlAudioClock() {
    if (this.rafId !== null) window.cancelAnimationFrame(this.rafId);
    const tick = () => {
      if (!this.audioEl || this.audioEl.paused) {
        this.rafId = null;
        return;
      }
      this.emit({
        currentTime: this.audioEl.currentTime || 0,
        duration: Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : this.state.duration,
      });
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private async playHtmlAudioSrc(src: string, sourceMode: 'drive' | 'url', sourceLabel: string) {
    this.clearTtsPlayback();
    ttsService.stop();

    if (this.audioEl && this.audioEl.dataset.srcKey === src) {
      if (this.state.status === 'ended') {
        this.audioEl.currentTime = 0;
      }
      this.audioEl.playbackRate = this.state.playbackRate;
      this.audioEl.muted = this.currentMuted;
      await this.audioEl.play();
      this.emit({ status: 'playing', sourceMode, sourceLabel, errorNote: undefined });
      this.startHtmlAudioClock();
      return;
    }

    this.clearHtmlAudio();
    const el = new Audio(src);
    el.dataset.srcKey = src;
    el.preload = 'auto';
    el.playbackRate = this.state.playbackRate;
    el.muted = this.currentMuted;
    el.volume = 1;

    el.onloadedmetadata = () => {
      if (this.audioEl === el && Number.isFinite(el.duration)) {
        this.emit({ duration: el.duration });
      }
    };
    el.onended = () => {
      if (this.audioEl !== el) return;
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.emit({
        status: 'ended',
        currentTime: Number.isFinite(el.duration) ? el.duration : this.state.duration,
      });
    };
    el.onerror = () => {
      if (this.audioEl !== el) return;
      this.fallbackToTts('Không phát được file MP3 — đã tự chuyển sang giọng đọc hội thoại AI.');
    };

    this.audioEl = el;
    await el.play();
    this.emit({
      status: 'playing',
      sourceMode,
      sourceLabel,
      duration: Number.isFinite(el.duration) ? el.duration : this.state.duration,
      errorNote: undefined,
    });
    this.startHtmlAudioClock();
  }

  private fallbackToTts(note?: string) {
    this.clearHtmlAudio();
    if (this.currentDialogue.length === 0) {
      this.emit({
        status: 'error',
        errorNote: note || 'Không thể tải file âm thanh và chưa có Transcript dự phòng.',
      });
      return;
    }
    const totalDur = this.currentDialogue.reduce((s, l) => s + l.estimatedSec, 0);
    this.emit({
      sourceMode: 'tts',
      sourceLabel: 'Hội thoại AI (Dự phòng TTS)',
      duration: Math.round(totalDur),
      errorNote: note,
    });
    this.startTtsFromLine(0);
  }

  private pickTwoDialogueVoices(): [SpeechSynthesisVoice | null, SpeechSynthesisVoice | null] {
    const voices = ttsService.getAvailableEnglishVoices();
    if (voices.length === 0) return [null, null];

    const preferred = this.currentTeaching?.ttsVoiceName
      ? ttsService.pickVoice(this.currentTeaching.ttsVoiceName)
      : null;

    const female =
      voices.find((v) => FEMALE_VOICE_HINT.test(v.name)) ||
      preferred ||
      voices[0];
    const male =
      voices.find((v) => v !== female && MALE_VOICE_HINT.test(v.name)) ||
      voices.find((v) => v !== female) ||
      female;

    return [female, male];
  }

  private startTtsFromLine(startIdx: number) {
    if (this.currentMuted) {
      this.emit({ status: 'paused', errorNote: 'Đang tắt tiếng hệ thống (M để bật âm thanh).' });
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      this.emit({ status: 'error', errorNote: 'Trình duyệt không hỗ trợ đọc TTS.' });
      return;
    }
    if (this.currentDialogue.length === 0) {
      this.emit({ status: 'error', errorNote: 'Chưa có nội dung Transcript để đọc.' });
      return;
    }

    ttsService.stop();
    this.clearTtsPlayback();

    const mySession = this.ttsSessionId;
    const [voiceFemale, voiceMale] = this.pickTwoDialogueVoices();
    const rate = this.state.playbackRate;
    const volume = Math.max(0.2, Math.min(1, this.currentTeaching?.ttsVolume ?? 0.95));
    const totalDuration = this.currentDialogue.reduce((s, l) => s + l.estimatedSec / rate, 0);

    const speakLine = (idx: number) => {
      if (mySession !== this.ttsSessionId) return;
      if (idx >= this.currentDialogue.length) {
        if (this.ttsClockTimer !== null) {
          window.clearInterval(this.ttsClockTimer);
          this.ttsClockTimer = null;
        }
        this.ttsLineIndex = 0;
        this.emit({
          status: 'ended',
          currentTime: totalDuration,
          duration: totalDuration,
          activeSpeaker: null,
          activeLineIndex: -1,
        });
        return;
      }

      this.ttsLineIndex = idx;
      const line = this.currentDialogue[idx];
      const offsetBefore = this.currentDialogue
        .slice(0, idx)
        .reduce((s, l) => s + l.estimatedSec / rate, 0);
      this.ttsLineStartOffsetSec = offsetBefore;
      this.ttsLineStartedAtMs = performance.now();

      const chosenVoice = line.voiceSlot === 1 ? voiceMale : voiceFemale;
      const sameVoiceFallback = voiceFemale && voiceMale && voiceFemale.name === voiceMale.name;

      // Luôn giữ phân biệt rõ Nam (pitch trầm hơn) vs Nữ (pitch sáng hơn)
      const basePitch =
        line.voiceSlot === 1
          ? sameVoiceFallback
            ? 0.92
            : 0.96
          : sameVoiceFallback
            ? 1.12
            : 1.05;

      const utterance = new SpeechSynthesisUtterance(line.text);
      if (chosenVoice) {
        utterance.voice = chosenVoice;
        utterance.lang = chosenVoice.lang || 'en-GB';
      } else {
        utterance.lang = 'en-GB';
      }
      utterance.rate = Math.max(0.65, Math.min(1.2, rate * 0.96));
      utterance.pitch = line.text.endsWith('?') ? Math.min(1.18, basePitch + 0.04) : basePitch;
      utterance.volume = volume;

      this.emit({
        status: 'playing',
        sourceMode: 'tts',
        currentTime: offsetBefore,
        duration: totalDuration,
        activeSpeaker: line.speaker || (this.currentDialogue.length > 1 ? `Câu ${idx + 1}` : 'Người đọc'),
        activeLineIndex: idx,
        totalLines: this.currentDialogue.length,
      });

      utterance.onend = () => {
        if (mySession !== this.ttsSessionId) return;
        this.ttsPauseTimer = window.setTimeout(() => {
          this.ttsPauseTimer = null;
          speakLine(idx + 1);
        }, 420);
      };

      utterance.onerror = () => {
        if (mySession !== this.ttsSessionId) return;
        if (this.ttsClockTimer !== null) {
          window.clearInterval(this.ttsClockTimer);
          this.ttsClockTimer = null;
        }
        this.emit({ status: 'paused', activeSpeaker: null });
      };

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        this.emit({ status: 'error', errorNote: 'Không thể khởi chạy giọng đọc TTS.' });
      }
    };

    this.ttsClockTimer = window.setInterval(() => {
      if (mySession !== this.ttsSessionId) return;
      const elapsedLine = (performance.now() - this.ttsLineStartedAtMs) / 1000;
      const currentLine = this.currentDialogue[this.ttsLineIndex];
      const maxLineDur = currentLine ? currentLine.estimatedSec / rate : 3;
      const est = Math.min(totalDuration, this.ttsLineStartOffsetSec + Math.min(maxLineDur, elapsedLine));
      this.emit({ currentTime: est, duration: totalDuration });
    }, 180);

    speakLine(startIdx >= this.currentDialogue.length ? 0 : startIdx);
  }

  public async play() {
    audioEngine.unlock();
    const cleanUrl = this.currentAudioUrl;
    const isExplicitTts = !cleanUrl || cleanUrl.toLowerCase() === 'tts';

    // 1. Nguồn Google Drive Audio (Apps Script v2 action=audio&fileId=...)
    const driveFile = !isExplicitTts ? this.findDriveAudioFile(cleanUrl) : null;
    if (driveFile) {
      if (this.audioEl && this.state.status === 'paused') {
        try {
          await this.playHtmlAudioSrc(
            this.audioEl.dataset.srcKey || '',
            'drive',
            `Drive: ${driveFile.fileName}`
          );
          return;
        } catch {
          // continue below
        }
      }
      this.emit({
        status: 'loading',
        sourceMode: 'drive',
        sourceLabel: `Đang tải ${driveFile.fileName}...`,
        errorNote: undefined,
      });
      try {
        const blobUrl = await this.fetchDriveAudioBlobUrl(driveFile);
        await this.playHtmlAudioSrc(blobUrl, 'drive', `Drive: ${driveFile.fileName}`);
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          this.emit({
            status: 'paused',
            sourceMode: 'drive',
            sourceLabel: `Drive: ${driveFile.fileName}`,
            errorNote: 'Trình duyệt cần 1 chạm để phát — bấm Phát [R] để nghe ngay.',
          });
          return;
        }
        if (driveFile.directUrl) {
          try {
            await this.playHtmlAudioSrc(
              driveFile.directUrl,
              'drive',
              `Drive: ${driveFile.fileName}`
            );
            return;
          } catch (directErr) {
            if (directErr instanceof DOMException && directErr.name === 'NotAllowedError') {
              this.emit({
                status: 'paused',
                sourceMode: 'drive',
                sourceLabel: `Drive: ${driveFile.fileName}`,
                errorNote: 'Trình duyệt cần 1 chạm để phát — bấm Phát [R] để nghe ngay.',
              });
              return;
            }
            // fall through to TTS
          }
        }
        this.fallbackToTts(`Không tải được ${driveFile.fileName} từ Drive — đã chuyển sang giọng đọc AI.`);
        return;
      }
    }

    // 2. Nguồn URL trực tiếp hoặc thư mục /assets/...
    if (!isExplicitTts && (/^https?:\/\//i.test(cleanUrl) || cleanUrl.startsWith('/assets/'))) {
      this.emit({ status: 'loading', sourceMode: 'url', sourceLabel: 'Đang tải audio...' });
      try {
        await this.playHtmlAudioSrc(cleanUrl, 'url', 'Audio MP3');
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          this.emit({
            status: 'paused',
            sourceMode: 'url',
            sourceLabel: 'Audio MP3',
            errorNote: 'Trình duyệt cần 1 chạm để phát — bấm Phát [R] để nghe ngay.',
          });
          return;
        }
        this.fallbackToTts('Link audio không phản hồi — đã tự chuyển sang giọng đọc AI.');
        return;
      }
    }

    // 3. Nguồn TTS hội thoại 2 giọng Nam/Nữ
    const startIdx = this.state.status === 'paused' ? this.ttsLineIndex : 0;
    this.startTtsFromLine(startIdx);
  }

  /** Nghe thử nhanh 1 file audio trong popup Danh Sách File Drive */
  public async previewDriveFile(file: DriveAudioFile): Promise<{ ok: boolean; error?: string }> {
    try {
      this.stop();
      const blobUrl = await this.fetchDriveAudioBlobUrl(file);
      await this.playHtmlAudioSrc(blobUrl, 'drive', `Drive: ${file.fileName}`);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Không thể phát file âm thanh từ Google Drive.',
      };
    }
  }
}

export const listeningAudioService = new ListeningAudioService();
