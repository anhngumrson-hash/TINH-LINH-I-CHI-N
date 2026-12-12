import React from 'react';
import { BookOpen, Maximize2, Minimize2, Play, Volume2, VolumeX, X } from 'lucide-react';

interface ReadingPassagePanelProps {
  passage: string;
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

const CLOZE_TOKEN_REGEX =
  /((?:_{2,}\s*\(\d+\)\s*_{2,})|(?:\(\d+\)\s*_{2,})|(?:\[\d+\]\s*_{2,})|(?:_{2,}\s*\[\d+\]\s*_{2,})|(?:\(\d+\))|(?:\[\d+\])|(?:_{3,}))/g;

export function renderHighlightedPassage(text: string): React.ReactNode {
  const paragraphs = text.split('\n');
  return paragraphs.map((para, pIdx) => {
    const trimmed = para.trim();
    if (!trimmed) {
      return <div key={pIdx} className="h-2.5" aria-hidden="true" />;
    }

    const parts = para.split(CLOZE_TOKEN_REGEX);
    return (
      <p key={pIdx} className="mb-2.5 last:mb-0 leading-[1.68] text-slate-100">
        {parts.map((part, idx) => {
          if (!part) return null;
          CLOZE_TOKEN_REGEX.lastIndex = 0;
          if (CLOZE_TOKEN_REGEX.test(part)) {
            return (
              <span
                key={idx}
                className="mx-0.5 inline-block rounded-sm border-b-2 border-amber-300 bg-amber-400/22 px-1.5 py-0.5 font-display font-black text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.22)]"
              >
                {part}
              </span>
            );
          }
          return <React.Fragment key={idx}>{part}</React.Fragment>;
        })}
      </p>
    );
  });
}

export const ReadingPassagePanel: React.FC<ReadingPassagePanelProps> = ({
  passage,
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
  const canDecrease = fontSize > 16;
  const canIncrease = fontSize < 28;

  return (
    <div
      className="flex h-full min-h-0 flex-col rounded-xl bg-slate-950/42 backdrop-blur-md backdrop-saturate-150 overflow-hidden"
      style={{
        border: `1.5px solid ${accentColor}`,
        boxShadow: `0 0 24px ${glowRgba}, inset 0 1px 0 rgba(255,255,255,0.22)`,
      }}
    >
      {/* Compact Header Toolbar */}
      <div className="flex items-center justify-between gap-2 border-b border-white/20 bg-slate-950/35 px-3.5 py-2 shrink-0">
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
          <div className="flex items-center rounded-md border border-slate-700 bg-slate-950/90 p-0.5">
            <button
              type="button"
              disabled={!canDecrease}
              onClick={() => onChangeFontSize(Math.max(16, fontSize - 2))}
              title="Giảm cỡ chữ"
              className="px-2 py-0.5 text-xs font-extrabold text-slate-200 hover:bg-slate-800 rounded disabled:opacity-35 cursor-pointer whitespace-nowrap"
            >
              A-
            </button>
            <span className="px-1 text-[11px] font-mono text-slate-400 tabular-nums">
              {fontSize}
            </span>
            <button
              type="button"
              disabled={!canIncrease}
              onClick={() => onChangeFontSize(Math.min(28, fontSize + 2))}
              title="Tăng cỡ chữ (tối đa 28px cho Tivi)"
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

      {/* Scrollable High-Contrast Passage Body */}
      <div
        className="flex-1 min-h-0 overflow-y-auto px-4 py-3 xl:px-5 xl:py-3.5 font-medium tracking-[0.01em] [text-shadow:0_2px_7px_rgba(2,6,23,0.95)]"
        style={{ fontSize: `${fontSize}px` }}
      >
        {renderHighlightedPassage(passage)}
      </div>

      {/* Reading Prep Pause Footer (Only on Q1 of a Reading Group when Timer is active) */}
      {readingPrepPaused && (
        <div className="flex items-center justify-between gap-3 border-t border-amber-400/45 bg-amber-500/15 px-4 py-2 shrink-0">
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
  accentColor,
  fontSize,
  onChangeFontSize,
  groupPosition,
  groupTotal,
  isReadingAloud,
  onToggleReadPassage,
  onClose,
}) => {
  const modalFontSize = Math.min(32, fontSize + 4);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 backdrop-blur-md p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Phóng to đoạn văn Đọc hiểu"
    >
      <div
        className="flex h-[88vh] w-[90vw] max-w-6xl flex-col rounded-2xl bg-slate-950/95 shadow-2xl overflow-hidden"
        style={{
          border: `2px solid ${accentColor}`,
          boxShadow: `0 0 48px rgba(56,189,248,0.28)`,
        }}
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-700/80 bg-slate-900/90 px-6 py-3.5 shrink-0">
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
                disabled={fontSize <= 16}
                onClick={() => onChangeFontSize(Math.max(16, fontSize - 2))}
                className="px-2.5 py-1 text-sm font-extrabold text-slate-200 hover:bg-slate-800 rounded disabled:opacity-35 cursor-pointer"
              >
                A-
              </button>
              <span className="px-2 text-xs font-mono text-slate-400 tabular-nums">
                {modalFontSize}px
              </span>
              <button
                type="button"
                disabled={fontSize >= 28}
                onClick={() => onChangeFontSize(Math.min(28, fontSize + 2))}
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

        <div
          className="flex-1 min-h-0 overflow-y-auto px-8 py-6 xl:px-10 xl:py-8 font-medium tracking-[0.015em]"
          style={{ fontSize: `${modalFontSize}px` }}
        >
          {renderHighlightedPassage(passage)}
        </div>
      </div>
    </div>
  );
};
