import { TeachingSettings } from '../types/game';
import { audioEngine } from './audioEngine';

interface SpokenSegment {
  text: string;
  pauseAfterMs: number;
  pitchOffset: number;
  rateFactor: number;
}

/**
 * Dịch vụ đọc phát âm Tiếng Anh chuẩn Anh-Anh (British English en-GB) dùng Web Speech API (TTS).
 * - Ưu tiên tuyệt đối các giọng Neural / Natural Anh-Anh (Microsoft Sonia/Libby/Ryan Natural, Google UK English, macOS Serena/Daniel/Martha/Arthur...).
 * - Tách nhịp câu thông minh với khoảng dừng nghỉ tự nhiên tại chỗ trống (______), dấu câu (., ?, !, ;, :), hội thoại và câu viết lại (=>).
 * - Điều chỉnh ngữ điệu (pitch + rate micro-modulation) để câu hỏi, câu cảm thán và câu trần thuật có cảm xúc như giáo viên bản xứ đọc.
 */
class EnglishTtsService {
  private cachedVoice: SpeechSynthesisVoice | null = null;
  private voiceListeners = new Set<() => void>();
  private sessionId = 0;
  private pauseTimer: number | null = null;
  private watchdogTimer: number | null = null;
  private activeStateCallback: ((speaking: boolean) => void) | null = null;
  private isSpeakingActive = false;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.pickVoice();
      window.speechSynthesis.onvoiceschanged = () => {
        this.pickVoice();
        this.voiceListeners.forEach((fn) => fn());
      };
    }
  }

  public onVoicesUpdated(listener: () => void): () => void {
    this.voiceListeners.add(listener);
    return () => {
      this.voiceListeners.delete(listener);
    };
  }

  /** Chấm điểm độ tự nhiên của giọng đọc trên hệ thống — ưu tiên số 1 là Anh-Anh (en-GB) tự nhiên nhất */
  private scoreVoice(voice: SpeechSynthesisVoice): number {
    const lang = (voice.lang || '').replace('_', '-').toLowerCase();
    const name = (voice.name || '').toLowerCase();

    if (!lang.startsWith('en')) return -100;

    let score = 0;

    // 1. Ưu tiên tuyệt đối Anh-Anh (en-GB / UK / British)
    if (lang === 'en-gb' || lang.startsWith('en-gb-')) {
      score += 1000;
    } else if (/uk|british|england|united kingdom/i.test(name)) {
      score += 950;
    } else if (lang.startsWith('en-au') || lang.startsWith('en-ie') || lang.startsWith('en-nz')) {
      score += 350;
    } else if (lang.startsWith('en-us')) {
      score += 200;
    } else {
      score += 100;
    }

    // 2. Ưu tiên các giọng Neural / Online Natural / Enhanced chất lượng cao nhất
    if (/natural|neural|online/i.test(name)) score += 320;
    if (/enhanced|premium/i.test(name)) score += 260;

    // 3. Các giọng Anh-Anh nổi tiếng tự nhiên & giàu cảm xúc nhất trên Edge / Chrome / Windows / macOS
    if (/sonia|libby|maisie|ryan/i.test(name)) score += 240; // Microsoft Edge UK Natural voices
    if (/google uk english female/i.test(name)) score += 235;
    if (/google uk english male/i.test(name)) score += 225;
    if (/serena|martha|kate|stephanie|arthur|oliver|daniel/i.test(name)) score += 210; // Apple macOS/iOS UK
    if (/hazel|susan|george/i.test(name)) score += 130; // Windows built-in UK SAPI
    if (/google/i.test(name)) score += 110;

    // Tránh giọng robot cũ nếu có giọng tự nhiên hơn
    if (/espeak|festival|compact/i.test(name)) score -= 250;

    return score;
  }

  public getAvailableEnglishVoices(): SpeechSynthesisVoice[] {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
    const voices = window.speechSynthesis.getVoices();
    return voices
      .filter((v) => /^en/i.test(v.lang || ''))
      .sort((a, b) => this.scoreVoice(b) - this.scoreVoice(a));
  }

  public pickVoice(preferredVoiceName?: string): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const englishVoices = this.getAvailableEnglishVoices();
    if (!englishVoices.length) return null;

    if (preferredVoiceName && preferredVoiceName.trim()) {
      const exact = englishVoices.find((v) => v.name === preferredVoiceName.trim());
      if (exact) {
        this.cachedVoice = exact;
        return exact;
      }
    }

    const best = englishVoices[0] || null;
    this.cachedVoice = best;
    return best;
  }

  public getActiveVoiceInfo(preferredVoiceName?: string): {
    name: string;
    lang: string;
    isBritish: boolean;
  } {
    const v = this.pickVoice(preferredVoiceName);
    if (!v) {
      return { name: 'Mặc định trình duyệt (en-GB)', lang: 'en-GB', isBritish: true };
    }
    const langNorm = (v.lang || '').replace('_', '-');
    const isBritish =
      /^en-GB/i.test(langNorm) || /uk|british|united kingdom/i.test(v.name || '');
    return { name: v.name, lang: langNorm || 'en-GB', isBritish };
  }

  /**
   * Làm sạch ký hiệu đề thi và tách thành các nhịp đọc tự nhiên có khoảng nghỉ & sắc thái cảm xúc.
   */
  public buildExpressiveSegments(raw: string): SpokenSegment[] {
    let text = raw.trim();
    if (!text) return [];

    // 1. Gỡ nhãn lỗi sai [A], [B], [C], [D] và từ gốc Word Form viết hoa cuối câu như (CONSERVE)
    text = text.replace(/\(([A-Z][A-Z\s-]{1,24})\)\s*$/g, '');
    text = text.replace(/\[[A-D]\]/g, '');
    // Chuyển dấu gạch ngang dài hoặc dấu ngắt dòng thành dấu ngắt nhịp
    text = text.replace(/\r?\n+/g, ' || ');
    // Chuyển mũi tên viết lại câu (=> / ⇒) thành khoảng nghỉ dài rõ ràng
    text = text.replace(/\s*(?:=>|⇒)\s*/g, ' ||REWRITE|| ');
    // Chuyển chỗ trống ______ thành khoảng nghỉ tự nhiên để học sinh dễ hình dung từ cần điền
    text = text.replace(/\s*_{2,}\s*/g, ' ||BLANK|| ');
    text = text.replace(/\s+/g, ' ').trim();

    const segments: SpokenSegment[] = [];

    // Tách theo điểm ngắt đặc biệt (viết lại câu / xuống dòng / chỗ trống)
    const macroTokens = text.split(/(\|\|REWRITE\|\||\|\|BLANK\|\||\|\|)/);

    const pushSentenceChunks = (
      chunkText: string,
      trailingPauseMs: number,
      speakerShift = 0
    ) => {
      const cleaned = chunkText.replace(/\s+/g, ' ').trim();
      if (!cleaned) return;

      // Tách từng câu theo dấu chấm / chấm hỏi / chấm than / chấm phẩy
      const rawParts = cleaned
        .split(/(?<=[.?!;])\s+/)
        .map((p) => p.trim())
        .filter(Boolean);

      rawParts.forEach((part, idx) => {
        const isLastInChunk = idx === rawParts.length - 1;

        // Phát hiện lượt lời hội thoại (VD: "Lan: Hello!" hoặc "A: What time is it?")
        let spokenPart = part;
        let dialoguePitch = speakerShift;
        const dialogueMatch = part.match(/^([A-Z][a-zA-Z]{0,12}|[AB])\s*:\s*(.+)$/);
        if (dialogueMatch) {
          spokenPart = dialogueMatch[2].trim();
          // Đổi sắc thái nhẹ giữa người nói 1 và người nói 2
          dialoguePitch = segments.length % 2 === 0 ? 0.03 : -0.03;
        }

        if (!spokenPart) return;

        // Xác định cảm xúc ngữ điệu theo dấu kết câu
        let pitchOffset = 0.01 + dialoguePitch;
        let rateFactor = 1.0;
        let naturalPause = 360;

        if (spokenPart.endsWith('?')) {
          // Câu hỏi: giọng ấm, hơi nâng cuối câu để nghe thân thiện & rõ ràng
          pitchOffset = 0.05 + dialoguePitch;
          rateFactor = 0.98;
          naturalPause = 480;
        } else if (spokenPart.endsWith('!')) {
          // Câu cảm thán: giọng tươi sáng, giàu năng lượng hơn
          pitchOffset = 0.07 + dialoguePitch;
          rateFactor = 1.03;
          naturalPause = 460;
        } else if (spokenPart.endsWith(';')) {
          // Mệnh đề ngắt bằng chấm phẩy: dừng nhịp vừa phải
          pitchOffset = 0.01 + dialoguePitch;
          rateFactor = 0.99;
          naturalPause = 300;
        } else if (isLastInChunk && rawParts.length > 1) {
          // Mệnh đề chốt câu: hạ giọng nhẹ tự nhiên kiểu Anh-Anh
          pitchOffset = -0.01 + dialoguePitch;
          rateFactor = 0.97;
          naturalPause = 420;
        }

        segments.push({
          text: spokenPart,
          pauseAfterMs: isLastInChunk ? Math.max(naturalPause, trailingPauseMs) : naturalPause,
          pitchOffset,
          rateFactor,
        });
      });
    };

    for (let i = 0; i < macroTokens.length; i++) {
      const token = macroTokens[i];
      if (token === '||REWRITE||' || token === '||BLANK||' || token === '||') continue;

      const nextMarker = macroTokens[i + 1];
      let trailingPause = 0;
      if (nextMarker === '||REWRITE||') {
        trailingPause = 680; // Dừng rõ trước phần gợi ý viết lại câu
      } else if (nextMarker === '||BLANK||') {
        trailingPause = 520; // Dừng nhịp tự nhiên ngay vị trí chỗ trống ______
      } else if (nextMarker === '||') {
        trailingPause = 520; // Dừng nghỉ giữa các dòng hội thoại
      }

      pushSentenceChunks(token, trailingPause);
    }

    // Gỡ khoảng nghỉ dư sau đoạn cuối cùng
    if (segments.length > 0) {
      segments[segments.length - 1].pauseAfterMs = 0;
    }

    return segments;
  }

  public cleanQuestionForSpeech(raw: string): string {
    return this.buildExpressiveSegments(raw)
      .map((s) => s.text)
      .join(' ... ');
  }

  private clearTimers() {
    if (this.pauseTimer !== null) {
      window.clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
    if (this.watchdogTimer !== null) {
      window.clearTimeout(this.watchdogTimer);
      this.watchdogTimer = null;
    }
  }

  private finishActiveSpeech() {
    this.clearTimers();
    if (this.isSpeakingActive) {
      this.isSpeakingActive = false;
      audioEngine.setBgmDucked(false, 220);
    }
    const cb = this.activeStateCallback;
    this.activeStateCallback = null;
    cb?.(false);
  }

  public stop() {
    this.sessionId += 1;
    this.finishActiveSpeech();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors
    }
  }

  public speak(
    rawText: string,
    teaching: TeachingSettings,
    muted = false,
    onStateChange?: (speaking: boolean) => void
  ) {
    this.stop();

    if (muted || teaching.ttsVolume <= 0.01) {
      onStateChange?.(false);
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onStateChange?.(false);
      return;
    }

    const segments = this.buildExpressiveSegments(rawText);
    if (segments.length === 0) {
      onStateChange?.(false);
      return;
    }

    const mySession = this.sessionId;
    const voice = this.pickVoice(teaching.ttsVoiceName) || this.cachedVoice;
    const baseRate = Math.max(0.65, Math.min(1.2, teaching.ttsRate || 0.8));
    const volume = Math.max(0, Math.min(1, teaching.ttsVolume));

    this.activeStateCallback = onStateChange ?? null;
    this.isSpeakingActive = true;
    audioEngine.setBgmDucked(true, 180);
    onStateChange?.(true);

    const speakIndex = (idx: number) => {
      if (mySession !== this.sessionId) return;
      if (idx >= segments.length) {
        this.finishActiveSpeech();
        return;
      }

      const seg = segments[idx];
      const segmentRate = Math.max(0.65, Math.min(1.25, Number((baseRate * seg.rateFactor).toFixed(2))));

      // Safety watchdog in case a TV/Chromium speech engine silently drops onend/onerror
      const estimatedMs = Math.round((seg.text.length / 5.5) * (1 / segmentRate) * 1000);
      const watchdogMs = Math.max(5500, Math.min(24000, estimatedMs + 4500));
      if (this.watchdogTimer !== null) {
        window.clearTimeout(this.watchdogTimer);
      }
      this.watchdogTimer = window.setTimeout(() => {
        if (mySession !== this.sessionId) return;
        this.watchdogTimer = null;
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
        this.finishActiveSpeech();
      }, watchdogMs);

      try {
        const utterance = new SpeechSynthesisUtterance(seg.text);
        if (voice) {
          utterance.voice = voice;
          utterance.lang = voice.lang || 'en-GB';
        } else {
          utterance.lang = 'en-GB';
        }

        utterance.rate = segmentRate;
        utterance.pitch = Math.max(0.85, Math.min(1.18, Number((1.0 + seg.pitchOffset).toFixed(2))));
        utterance.volume = volume;

        if (idx === 0) {
          utterance.onstart = () => {
            if (mySession === this.sessionId) this.activeStateCallback?.(true);
          };
        }

        utterance.onend = () => {
          if (mySession !== this.sessionId) return;
          if (this.watchdogTimer !== null) {
            window.clearTimeout(this.watchdogTimer);
            this.watchdogTimer = null;
          }
          if (idx + 1 >= segments.length) {
            this.finishActiveSpeech();
            return;
          }
          if (seg.pauseAfterMs > 0) {
            this.pauseTimer = window.setTimeout(() => {
              this.pauseTimer = null;
              speakIndex(idx + 1);
            }, seg.pauseAfterMs);
          } else {
            speakIndex(idx + 1);
          }
        };

        utterance.onerror = () => {
          if (mySession === this.sessionId) {
            this.finishActiveSpeech();
          }
        };

        window.speechSynthesis.speak(utterance);
      } catch {
        if (mySession === this.sessionId) {
          this.finishActiveSpeech();
        }
      }
    };

    speakIndex(0);
  }
}

export const ttsService = new EnglishTtsService();
