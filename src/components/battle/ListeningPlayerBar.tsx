import React from 'react';
import {
  FileText,
  Headphones,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import {
  ListeningPlaybackState,
  ListeningRate,
  parseTranscriptDialogue,
} from '../../services/listeningAudioService';

interface ListeningPlayerBarProps {
  playback: ListeningPlaybackState;
  hasTranscript: boolean;
  transcriptOpen: boolean;
  groupPosition?: number;
  groupTotal?: number;
  compact?: boolean;
  onTogglePlay: () => void;
  onRestart: () => void;
  onSeek: (seconds: number) => void;
  onChangeRate: (rate: ListeningRate) => void;
  onToggleTranscript: () => void;
}

const SPEED_OPTIONS: ListeningRate[] = [0.75, 0.9, 1.0];

// 12-bar Anime audio wave parameters
const EQ_BARS = [
  { dur: '0.58s', delay: '0.00s', idle: 0.24 },
  { dur: '0.72s', delay: '0.12s', idle: 0.36 },
  { dur: '0.52s', delay: '0.24s', idle: 0.45 },
  { dur: '0.68s', delay: '0.08s', idle: 0.32 },
  { dur: '0.61s', delay: '0.30s', idle: 0.50 },
  { dur: '0.50s', delay: '0.16s', idle: 0.60 },
  { dur: '0.74s', delay: '0.22s', idle: 0.42 },
  { dur: '0.56s', delay: '0.05s', idle: 0.54 },
  { dur: '0.66s', delay: '0.28s', idle: 0.38 },
  { dur: '0.54s', delay: '0.14s', idle: 0.46 },
  { dur: '0.70s', delay: '0.20s', idle: 0.30 },
  { dur: '0.60s', delay: '0.10s', idle: 0.22 },
];

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const ListeningPlayerBar: React.FC<ListeningPlayerBarProps> = ({
  playback,
  hasTranscript,
  transcriptOpen,
  groupPosition,
  groupTotal,
  compact = false,
  onTogglePlay,
  onRestart,
  onSeek,
  onChangeRate,
  onToggleTranscript,
}) => {
  const isPlaying = playback.status === 'playing';
  const isLoading = playback.status === 'loading';
  const progressPct =
    playback.duration > 0
      ? Math.max(0, Math.min(100, (playback.currentTime / playback.duration) * 100))
      : 0;

  return (
    <div
      className={`clip-angled-sm w-full border bg-slate-950/42 backdrop-blur-md backdrop-saturate-150 transition-all [text-shadow:0_1px_5px_rgba(2,6,23,0.92)] ${
        isPlaying
          ? 'border-cyan-300/80 shadow-[0_0_28px_rgba(34,211,238,0.35),inset_0_1px_0_rgba(255,255,255,0.22)]'
          : 'border-sky-300/55 shadow-[0_6px_22px_rgba(2,6,23,0.45),inset_0_1px_0_rgba(255,255,255,0.2)]'
      } ${compact ? 'px-3 py-2' : 'px-4 py-2.5'}`}
    >
      {/* Top Info Row */}
      <div className="flex items-center justify-between gap-3 text-xs mb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <Headphones className="h-4 w-4 text-cyan-300 shrink-0" />
          <span className="font-display font-black tracking-wider text-cyan-300 whitespace-nowrap">
            LISTENING
          </span>
          {groupPosition && groupTotal && (
            <>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="font-bold text-amber-300 tabular-nums whitespace-nowrap">
                Bài nghe • Câu {groupPosition} / {groupTotal}
              </span>
            </>
          )}
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="text-slate-300 font-semibold truncate">{playback.sourceLabel}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isPlaying && playback.activeSpeaker && (
            <span className="flex items-center gap-1.5 font-bold text-emerald-300 whitespace-nowrap">
              <Volume2 className="h-3.5 w-3.5" />
              <span>Đang nói: {playback.activeSpeaker}</span>
            </span>
          )}
          {isPlaying && (
            <span className="font-bold text-cyan-200 whitespace-nowrap">
              Đang phát băng nghe... (Tạm dừng đồng hồ)
            </span>
          )}
          {!isPlaying && playback.errorNote && (
            <span className="font-semibold text-amber-300 truncate max-w-xs">
              {playback.errorNote}
            </span>
          )}
        </div>
      </div>

      {/* Main Controls Row */}
      <div className="flex items-center gap-2.5">
        {/* Play / Pause [R] */}
        <button
          type="button"
          onClick={onTogglePlay}
          disabled={isLoading}
          title="Phát / Tạm dừng băng nghe (Phím R)"
          className={`tv-focusable clip-angled-sm flex items-center gap-1.5 px-3.5 py-2 text-xs xl:text-sm font-black transition-all shrink-0 cursor-pointer whitespace-nowrap disabled:opacity-65 ${
            isPlaying
              ? 'bg-cyan-300 hover:bg-cyan-200 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.65)]'
              : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
          }`}
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : isPlaying ? (
            <Pause className="h-4 w-4 fill-slate-950" />
          ) : (
            <Play className="h-4 w-4 fill-slate-950" />
          )}
          <span>{isLoading ? 'Đang tải' : isPlaying ? 'Tạm dừng' : 'Phát băng'}</span>
          <span className="font-display text-[11px] opacity-80">[R]</span>
        </button>

        {/* Restart */}
        <button
          type="button"
          onClick={onRestart}
          title="Nghe lại từ đầu"
          className="flex items-center gap-1 rounded-lg border border-slate-600 bg-slate-900/90 hover:bg-slate-800 hover:border-sky-400 px-2.5 py-2 text-xs font-bold text-slate-200 shrink-0 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {!compact && <span>Nghe lại</span>}
        </button>

        {/* 12-Bar Anime Animated Equalizer */}
        <div
          className="flex h-7 items-end gap-[3px] px-1.5 shrink-0"
          aria-hidden="true"
        >
          {EQ_BARS.map((bar, idx) => (
            <span
              key={idx}
              className={`w-[3.5px] h-full rounded-full transition-colors ${
                isPlaying
                  ? 'animate-anime-eq bg-gradient-to-t from-sky-500 via-cyan-300 to-amber-200'
                  : 'bg-slate-600/80'
              }`}
              style={
                isPlaying
                  ? ({
                      '--eq-dur': bar.dur,
                      '--eq-delay': bar.delay,
                    } as React.CSSProperties)
                  : { transform: `scaleY(${bar.idle})`, transformOrigin: 'bottom' }
              }
            />
          ))}
        </div>

        {/* Scrubber + Clock */}
        <div className="flex flex-1 items-center gap-2.5 min-w-0">
          <div className="relative flex-1 h-2.5 rounded-full bg-slate-800/95 border border-slate-700/80 overflow-hidden cursor-pointer">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-300 transition-[width] duration-150"
              style={{ width: `${progressPct}%` }}
            />
            <input
              type="range"
              min={0}
              max={Math.max(1, playback.duration || 1)}
              step={0.5}
              value={Math.min(playback.currentTime, Math.max(1, playback.duration || 1))}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Tiến trình bài nghe"
              className="absolute inset-0 h-full w-full opacity-0 cursor-pointer"
            />
          </div>
          <span className="font-mono text-xs font-bold text-slate-200 tabular-nums shrink-0">
            {formatClock(playback.currentTime)} / {formatClock(playback.duration)}
          </span>
        </div>

        {/* Speed Selector: 0.75x | 0.9x | 1.0x */}
        <div className="flex items-center gap-0.5 rounded-lg border border-slate-700 bg-slate-950/90 p-0.5 shrink-0">
          {SPEED_OPTIONS.map((rate) => {
            const active = playback.playbackRate === rate;
            return (
              <button
                key={rate}
                type="button"
                onClick={() => onChangeRate(rate)}
                className={`rounded-md px-2 py-1 text-[11px] font-extrabold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {rate}x
              </button>
            );
          })}
        </div>

        {/* Toggle Transcript [T] */}
        {hasTranscript && (
          <button
            type="button"
            onClick={onToggleTranscript}
            title="Hiện / Ẩn lời thoại Transcript (Phím T)"
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-bold transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
              transcriptOpen
                ? 'bg-emerald-400 border-emerald-200 text-slate-950'
                : 'bg-slate-900/90 border-emerald-400/50 text-emerald-300 hover:bg-slate-800'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>{transcriptOpen ? 'Ẩn Script [T]' : 'Transcript [T]'}</span>
          </button>
        )}
      </div>
    </div>
  );
};

interface ListeningTranscriptModalProps {
  transcript: string;
  activeLineIndex: number;
  isPlaying: boolean;
  evidence?: string;
  showEvidence?: boolean;
  onClose: () => void;
}

function escapeTranscriptRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderTranscriptLineText(text: string, evidenceRegex: RegExp | null): React.ReactNode {
  if (!evidenceRegex) return text;
  const parts = text.split(evidenceRegex);
  if (parts.length <= 1) return text;
  return parts.map((chunk, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={idx}
        className="rounded-sm border-b-2 border-emerald-300 bg-emerald-400/30 px-1 py-0.5 font-extrabold text-emerald-100"
      >
        {chunk}
      </mark>
    ) : (
      <React.Fragment key={idx}>{chunk}</React.Fragment>
    )
  );
}

export const ListeningTranscriptModal: React.FC<ListeningTranscriptModalProps> = ({
  transcript,
  activeLineIndex,
  isPlaying,
  evidence,
  showEvidence = false,
  onClose,
}) => {
  const lines = parseTranscriptDialogue(transcript);
  const cleanEvidence = showEvidence && evidence ? evidence.replace(/<\/?(?:u|b)\s*>/gi, '').trim() : '';
  const evidenceRegex =
    cleanEvidence.length >= 3
      ? new RegExp(`(${escapeTranscriptRegex(cleanEvidence)})`, 'gi')
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 backdrop-blur-md p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Lời thoại bài nghe Transcript"
    >
      <div className="anime-glass clip-angled flex max-h-[82vh] w-full max-w-3xl flex-col border-cyan-400/70 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 border-b border-slate-700/80 bg-slate-900/90 px-6 py-3.5 shrink-0">
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-cyan-300" />
            <h2 className="font-display text-lg xl:text-xl font-black text-white">
              LISTENING TRANSCRIPT · BẢN CHỮ LỜI THOẠI
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 px-3.5 py-1.5 text-xs xl:text-sm font-bold text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <span>Đóng [T / Esc]</span>
            <X className="h-4 w-4" />
          </button>
        </div>

        {cleanEvidence && (
          <div className="border-b border-emerald-400/40 bg-emerald-500/15 px-6 py-2.5 shrink-0">
            <p className="text-sm font-bold text-emerald-100">
              <span className="font-black text-emerald-300 mr-1.5">Dẫn chứng đáp án:</span>
              “{cleanEvidence}”
            </p>
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-3">
          {lines.map((line, idx) => {
            const isActive = isPlaying && activeLineIndex === idx;
            const hasEvidenceMatch =
              Boolean(cleanEvidence) &&
              line.text.toLowerCase().includes(cleanEvidence.toLowerCase());
            return (
              <div
                key={idx}
                className={`rounded-xl border px-4 py-3 transition-all ${
                  isActive
                    ? 'bg-cyan-500/20 border-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.28)]'
                    : hasEvidenceMatch
                      ? 'bg-emerald-500/15 border-emerald-400/70'
                      : 'bg-slate-950/75 border-slate-800'
                }`}
              >
                {line.speaker && (
                  <div
                    className={`font-display text-xs font-black tracking-wider uppercase mb-1 ${
                      line.voiceSlot === 1 ? 'text-sky-300' : 'text-amber-300'
                    }`}
                  >
                    {line.speaker}
                    {isActive ? ' · Đang nói' : ''}
                    {hasEvidenceMatch ? ' · Dẫn chứng' : ''}
                  </div>
                )}
                <p className="text-base xl:text-lg leading-relaxed text-slate-100 font-medium">
                  {renderTranscriptLineText(line.text, evidenceRegex)}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
