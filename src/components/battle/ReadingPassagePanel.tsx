import React, { useEffect, useRef } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Layers,
  Maximize2,
  Minimize2,
  Play,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { renderSafeInlineMarkup, stripRichTags } from './FormattedQuestion';

interface ReadingPassagePanelProps {
  passage: string;
  wordBank?: string[];
  evidence?: string;
  showEvidence?: boolean;
  accentColor: string;
  glowRgba: string;
  fontSize: number;
  onChangeFontSize: (next: number) => void;
  groupPosition?: number;
  groupTotal?: number;
  isReadingAloud: boolean;
  onToggleReadPassage: () => void;
  onOpenFullscreen: () => void;
  readingPrepPaused: boolean;
  onStartAnswering: () => void;
}

const MIN_PASSAGE_FONT = 22;
const MAX_PASSAGE_FONT = 52;
const PASSAGE_FONT_STEP = 4;

const CLOZE_TOKEN_REGEX =
  /((?:_{2,}\s*\(\d+\)\s*_{2,})|(?:\(\d+\)\s*_{2,})|(?:\[\d+\]\s*_{2,})|(?:_{2,}\s*\[\d+\]\s*_{2,})|(?:\(\d+\))|(?:\[\d+\])|(?:_{3,}))/g;

function escapeRegexLiteral(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderClozeTokens(text: string, keyPrefix: string): React.ReactNode {
  const parts = text.split(CLOZE_TOKEN_REGEX);
  return parts.map((part, idx) => {
    if (!part) return null;
    CLOZE_TOKEN_REGEX.lastIndex = 0;
    if (CLOZE_TOKEN_REGEX.test(part)) {
      return (
        <span
          key={`${keyPrefix}_c_${idx}`}
          className="mx-0.5 inline-block rounded-sm border-b-2 border-amber-300 bg-amber-400/28 px-2 py-0.5 font-display font-black text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.28)]"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={`${keyPrefix}_p_${idx}`}>{part}</React.Fragment>;
  });
}

function renderEvidenceAndCloze(
  plain: string,
  evidenceRegex: RegExp | null,
  keyPrefix: string
): React.ReactNode {
  if (!evidenceRegex || !plain) {
    return renderClozeTokens(plain, keyPrefix);
  }
  const chunks = plain.split(evidenceRegex);
  if (chunks.length <= 1) {
    return renderClozeTokens(plain, keyPrefix);
  }
  return chunks.map((chunk, idx) => {
    if (!chunk) return null;
    if (idx % 2 === 1) {
      return (
        <mark
          key={`${keyPrefix}_ev_${idx}`}
          className="rounded-sm border-b-2 border-emerald-300 bg-emerald-400/35 px-1.5 py-0.5 font-extrabold text-emerald-100 shadow-[0_0_14px_rgba(52,211,153,0.38)]"
        >
          {renderClozeTokens(chunk, `${keyPrefix}_evc_${idx}`)}
        </mark>
      );
    }
    return (
      <React.Fragment key={`${keyPrefix}_tx_${idx}`}>
        {renderClozeTokens(chunk, `${keyPrefix}_txc_${idx}`)}
      </React.Fragment>
    );
  });
}

export function renderHighlightedPassage(
  text: string,
  evidence?: string,
  showEvidence = false
): React.ReactNode {
  const cleanEvidence = showEvidence && evidence ? stripRichTags(evidence).trim() : '';
  const evidenceRegex =
    cleanEvidence.length >= 3
      ? new RegExp(`(${escapeRegexLiteral(cleanEvidence)})`, 'gi')
      : null;

  const paragraphs = text.split('\n');
  return paragraphs.map((para, pIdx) => {
    const trimmed = para.trim();
    if (!trimmed) {
      return <div key={pIdx} className="h-3" aria-hidden="true" />;
    }

    return (
      <p key={pIdx} className="mb-3 last:mb-0 leading-[1.52] text-white">
        {renderSafeInlineMarkup(para, {
          renderLeaf: (plain, kp) => renderEvidenceAndCloze(plain, evidenceRegex, kp),
          uClassName:
            'underline decoration-amber-300 decoration-[3px] underline-offset-4 text-cyan-100 font-extrabold',
          bClassName: 'font-black text-amber-200',
          keyPrefix: `pg_${pIdx}`,
        })}
      </p>
    );
  });
}

const WordBankBox: React.FC<{ wordBank: string[]; large?: boolean }> = ({
  wordBank,
  large = false,
}) => {
  if (!wordBank || wordBank.length === 0) return null;
  return (
    <div
      className={`border-b border-amber-300/40 bg-slate-950/90 shrink-0 ${
        large ? 'px-8 py-4 xl:px-10' : 'px-4 py-2.5 xl:px-5'
      }`}
    >
      <div className="flex items-center gap-2 mb-2">
        <Layers className="h-4 w-4 text-amber-300 shrink-0" />
        <span className="font-display text-xs xl:text-sm font-black tracking-wider text-amber-200 uppercase">
          WORD BANK · NGÂN HÀNG TỪ ({wordBank.length})
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {wordBank.map((word, idx) => (
          <span
            key={`${word}_${idx}`}
            className={`rounded-md border border-amber-300/60 bg-slate-900/95 font-extrabold text-amber-100 shadow-sm ${
              large
                ? 'px-4 py-2 text-2xl xl:text-3xl'
                : 'px-3 py-1 text-lg xl:text-2xl'
            }`}
          >
            {word}
          </span>
        ))}
      </div>
    </div>
  );
};

export const ReadingPassagePanel: React.FC<ReadingPassagePanelProps> = ({
  passage,
  wordBank,
  evidence,
  showEvidence = false,
  accentColor,
  glowRgba,
  fontSize,
  onChangeFontSize,
  groupPosition,
  groupTotal,
  isReadingAloud,
  onToggleReadPassage,
  onOpenFullscreen,
  readingPrepPaused,
  onStartAnswering,
}) => {
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const canDecrease = fontSize > MIN_PASSAGE_FONT;
  const canIncrease = fontSize < MAX_PASSAGE_FONT;

  useEffect(() => {
    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }
  }, [passage]);

  const handleScrollStep = (direction: -1 | 1) => {
    scrollBodyRef.current?.scrollBy({
      top: direction * 200,
      behavior: 'smooth',
    });
  };

  return (
    <div
      className="flex h-full min-h-0 flex-col rounded-xl bg-slate-950/88 backdrop-blur-2xl backdrop-saturate-150 overflow-hidden"
      style={{
        border: `1.5px solid ${accentColor}`,
        boxShadow: `0 0 28px ${glowRgba}, 0 12px 32px rgba(2,6,23,0.72), inset 0 1px 0 rgba(255,255,255,0.22)`,
      }}
    >
      {/* Compact Header Toolbar */}
      <div className="flex items-center justify-between gap-2 border-b border-white/25 bg-slate-950/92 px-3.5 py-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="h-4 w-4 shrink-0" style={{ color: accentColor }} />
          <span
            className="font-display text-xs xl:text-sm font-black tracking-wider whitespace-nowrap"
            style={{ color: accentColor }}
          >
            READING PASSAGE
          </span>
          {groupPosition && groupTotal && (
            <>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="text-xs xl:text-sm font-bold text-amber-300 tabular-nums whitespace-nowrap">
                Bài đọc • Câu {groupPosition} / {groupTotal}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Quick Up/Down Scroll Controls for TV */}
          <div className="flex items-center rounded-md border border-slate-700 bg-slate-900/95 p-0.5">
            <button
              type="button"
              onClick={() => handleScrollStep(-1)}
              title="Cuộn đoạn văn lên"
              className="px-1.5 py-0.5 text-slate-200 hover:bg-slate-800 hover:text-sky-300 rounded cursor-pointer"
              aria-label="Cuộn đoạn văn lên"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleScrollStep(1)}
              title="Cuộn đoạn văn xuống"
              className="px-1.5 py-0.5 text-slate-200 hover:bg-slate-800 hover:text-sky-300 rounded cursor-pointer"
              aria-label="Cuộn đoạn văn xuống"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center rounded-md border border-slate-700 bg-slate-900/95 p-0.5">
            <button
              type="button"
              disabled={!canDecrease}
              onClick={() => onChangeFontSize(Math.max(MIN_PASSAGE_FONT, fontSize - PASSAGE_FONT_STEP))}
              title="Giảm cỡ chữ"
              className="px-2 py-0.5 text-xs font-extrabold text-slate-200 hover:bg-slate-800 rounded disabled:opacity-35 cursor-pointer whitespace-nowrap"
            >
              A-
            </button>
            <span className="px-1 text-[11px] font-mono text-amber-200 tabular-nums">
              {fontSize}
            </span>
            <button
              type="button"
              disabled={!canIncrease}
              onClick={() => onChangeFontSize(Math.min(MAX_PASSAGE_FONT, fontSize + PASSAGE_FONT_STEP))}
              title={`Tăng cỡ chữ (tối đa ${MAX_PASSAGE_FONT}px cho Tivi)`}
              className="px-2 py-0.5 text-xs font-extrabold text-slate-200 hover:bg-slate-800 rounded disabled:opacity-35 cursor-pointer whitespace-nowrap"
            >
              A+
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleReadPassage}
            title="Đọc toàn bộ đoạn văn bằng giọng Anh-Anh (TTS)"
            className={`flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              isReadingAloud
                ? 'bg-sky-400 border-sky-200 text-slate-950'
                : 'bg-slate-900 border-sky-400/50 text-sky-300 hover:bg-slate-800'
            }`}
          >
            {isReadingAloud ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            <span>{isReadingAloud ? 'Dừng đọc' : 'Đọc đoạn văn'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenFullscreen}
            title="Phóng to toàn màn hình Tivi để cả lớp đọc kỹ (Phím Tab)"
            className="flex items-center gap-1 rounded-md border border-amber-400/50 bg-slate-900 hover:bg-amber-400 hover:text-slate-950 px-2.5 py-1 text-xs font-bold text-amber-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Phóng to [Tab]</span>
          </button>
        </div>
      </div>

      {/* Optional Word Bank directly above passage */}
      {wordBank && wordBank.length > 0 && <WordBankBox wordBank={wordBank} />}

      {/* Highlighted Evidence Banner after answer reveal */}
      {showEvidence && evidence && evidence.trim().length > 0 && (
        <div className="flex items-start gap-2 border-b border-emerald-400/45 bg-emerald-950/85 px-4 py-2 shrink-0">
          <Sparkles className="h-4 w-4 text-emerald-300 shrink-0 mt-0.5" />
          <p className="text-sm xl:text-base font-bold text-emerald-100 leading-snug">
            <span className="font-black text-emerald-300 mr-1.5">Dẫn chứng:</span>
            “{stripRichTags(evidence.trim())}”
          </p>
        </div>
      )}

      {/* Scrollable High-Contrast Passage Body */}
      <div
        ref={scrollBodyRef}
        className="reading-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-smooth px-5 py-4 xl:px-6 xl:py-5 font-semibold tracking-[0.01em] [text-shadow:0_2px_6px_rgba(2,6,23,0.95)]"
        style={{ fontSize: `${fontSize}px` }}
      >
        {renderHighlightedPassage(passage, evidence, showEvidence)}
      </div>

      {/* Reading Prep Pause Footer (Only on Q1 of a Reading Group when Timer is active) */}
      {readingPrepPaused && (
        <div className="flex items-center justify-between gap-3 border-t border-amber-400/45 bg-amber-950/85 px-4 py-2 shrink-0">
          <span className="text-xs xl:text-sm font-bold text-amber-200 truncate">
            Đồng hồ đang tạm dừng để học sinh đọc đoạn văn
          </span>
          <button
            type="button"
            onClick={onStartAnswering}
            className="tv-focusable clip-angled-sm flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 px-4 py-1.5 text-xs xl:text-sm font-black text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-slate-950" />
            <span>Bắt đầu trả lời [Space]</span>
          </button>
        </div>
      )}
    </div>
  );
};

interface ReadingFullscreenModalProps {
  passage: string;
  wordBank?: string[];
  evidence?: string;
  showEvidence?: boolean;
  accentColor: string;
  fontSize: number;
  onChangeFontSize: (next: number) => void;
  groupPosition?: number;
  groupTotal?: number;
  isReadingAloud: boolean;
  onToggleReadPassage: () => void;
  onClose: () => void;
}

export const ReadingPassageFullscreenModal: React.FC<ReadingFullscreenModalProps> = ({
  passage,
  wordBank,
  evidence,
  showEvidence = false,
  accentColor,
  fontSize,
  onChangeFontSize,
  groupPosition,
  groupTotal,
  isReadingAloud,
  onToggleReadPassage,
  onClose,
}) => {
  const modalFontSize = Math.min(58, fontSize + 6);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/94 backdrop-blur-2xl p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Phóng to đoạn văn Đọc hiểu"
    >
      <div
        className="flex h-[88vh] w-[92vw] max-w-6xl flex-col rounded-2xl bg-slate-950/98 shadow-2xl overflow-hidden"
        style={{
          border: `2px solid ${accentColor}`,
          boxShadow: `0 0 48px rgba(56,189,248,0.28)`,
        }}
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-700/80 bg-slate-900/95 px-6 py-3.5 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <BookOpen className="h-5 w-5 shrink-0" style={{ color: accentColor }} />
            <h2
              className="font-display text-lg xl:text-xl font-black tracking-wider whitespace-nowrap"
              style={{ color: accentColor }}
            >
              READING PASSAGE · CHẾ ĐỘ ĐỌC TOÀN MÀN HÌNH
            </h2>
            {groupPosition && groupTotal && (
              <>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-sm xl:text-base font-bold text-amber-300 tabular-nums whitespace-nowrap">
                  Bài đọc • Câu {groupPosition} / {groupTotal}
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center rounded-lg border border-slate-700 bg-slate-950 p-1">
              <button
                type="button"
                disabled={fontSize <= MIN_PASSAGE_FONT}
                onClick={() => onChangeFontSize(Math.max(MIN_PASSAGE_FONT, fontSize - PASSAGE_FONT_STEP))}
                className="px-2.5 py-1 text-sm font-extrabold text-slate-200 hover:bg-slate-800 rounded disabled:opacity-35 cursor-pointer"
              >
                A-
              </button>
              <span className="px-2 text-xs font-mono text-amber-200 tabular-nums">
                {modalFontSize}px
              </span>
              <button
                type="button"
                disabled={fontSize >= MAX_PASSAGE_FONT}
                onClick={() => onChangeFontSize(Math.min(MAX_PASSAGE_FONT, fontSize + PASSAGE_FONT_STEP))}
                className="px-2.5 py-1 text-sm font-extrabold text-slate-200 hover:bg-slate-800 rounded disabled:opacity-35 cursor-pointer"
              >
                A+
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleReadPassage}
              className={`flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-bold cursor-pointer whitespace-nowrap ${
                isReadingAloud
                  ? 'bg-sky-400 border-sky-200 text-slate-950'
                  : 'bg-slate-900 border-sky-400/60 text-sky-200 hover:bg-slate-800'
              }`}
            >
              {isReadingAloud ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              <span>{isReadingAloud ? 'Dừng đọc' : 'Đọc đoạn văn'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 px-4 py-2 text-sm font-black text-slate-950 cursor-pointer whitespace-nowrap"
            >
              <Minimize2 className="h-4 w-4" />
              <span>Thu nhỏ [Tab / Esc]</span>
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {wordBank && wordBank.length > 0 && <WordBankBox wordBank={wordBank} large />}

        {showEvidence && evidence && evidence.trim().length > 0 && (
          <div className="flex items-start gap-2.5 border-b border-emerald-400/45 bg-emerald-950/90 px-8 py-3 shrink-0">
            <Sparkles className="h-5 w-5 text-emerald-300 shrink-0 mt-0.5" />
            <p className="text-lg xl:text-xl font-bold text-emerald-100 leading-snug">
              <span className="font-black text-emerald-300 mr-2">Dẫn chứng:</span>
              “{stripRichTags(evidence.trim())}”
            </p>
          </div>
        )}

        <div
          className="reading-scroll flex-1 min-h-0 overflow-y-auto overscroll-contain scroll-smooth px-8 py-6 xl:px-10 xl:py-8 font-semibold tracking-[0.015em]"
          style={{ fontSize: `${modalFontSize}px` }}
        >
          {renderHighlightedPassage(passage, evidence, showEvidence)}
        </div>
      </div>
    </div>
  );
};

