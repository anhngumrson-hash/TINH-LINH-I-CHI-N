import React from 'react';
import { ArrowLeft, Maximize, Minimize, Volume2, VolumeX } from 'lucide-react';
import { audioEngine } from '../../services/audioEngine';

interface UtilityControlsProps {
  muted: boolean;
  isFullscreen: boolean;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onBack?: () => void;
  backLabel?: string;
}

export const UtilityControls: React.FC<UtilityControlsProps> = ({
  muted,
  isFullscreen,
  onToggleMute,
  onToggleFullscreen,
  onBack,
  backLabel = 'Quay lại',
}) => {
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      {onBack && (
        <button
          type="button"
          onClick={() => {
            audioEngine.playSfx('click');
            onBack();
          }}
          className="tv-focusable clip-angled-sm flex items-center gap-2 bg-slate-900/85 hover:bg-slate-800 border border-slate-600/60 px-4 py-2 text-sm font-semibold text-slate-100 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 text-sky-400" />
          <span>{backLabel}</span>
          <span className="font-display text-xs text-slate-400">[Esc]</span>
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          audioEngine.playSfx('click');
          onToggleMute();
        }}
        title={muted ? 'Bật âm thanh (M)' : 'Tắt âm thanh (M)'}
        aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
        className="tv-focusable clip-angled-sm flex items-center gap-1.5 bg-slate-900/85 hover:bg-slate-800 border border-slate-600/60 px-3.5 py-2 text-sm font-semibold text-slate-100 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
      >
        {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
        <span className="font-display text-xs text-slate-400">[M]</span>
      </button>
      <button
        type="button"
        onClick={() => {
          audioEngine.playSfx('click');
          onToggleFullscreen();
        }}
        title={isFullscreen ? 'Thoát Toàn màn hình (F)' : 'Toàn màn hình (F)'}
        aria-label={isFullscreen ? 'Thoát Toàn màn hình' : 'Toàn màn hình'}
        className="tv-focusable clip-angled-sm flex items-center gap-1.5 bg-slate-900/85 hover:bg-slate-800 border border-slate-600/60 px-3.5 py-2 text-sm font-semibold text-slate-100 transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
      >
        {isFullscreen ? (
          <Minimize className="h-4 w-4 text-amber-300" />
        ) : (
          <Maximize className="h-4 w-4 text-sky-400" />
        )}
        <span className="font-display text-xs text-slate-400">[F]</span>
      </button>
    </div>
  );
};
