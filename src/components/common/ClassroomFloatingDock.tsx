import React, { useEffect, useRef, useState } from 'react';
import {
  ALargeSmall,
  BookOpen,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioEngine } from '../../services/audioEngine';

interface ClassroomFloatingDockProps {
  isFullscreen: boolean;
  muted: boolean;
  blackout: boolean;
  largeTvFont: boolean;
  canToggleExplain: boolean;
  explainOpen: boolean;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
  onToggleBlackout: () => void;
  onToggleLargeTvFont: () => void;
  onToggleExplain: () => void;
}

/**
 * Thanh Công Cụ Nổi Tối Giản (Floating SVG Dock) chuẩn Tivi góc dưới bên trái:
 * - Các nút icon SVG sắc nét (không chữ rườm rà): Fullscreen, Mute/Unmute, Blackout, Cỡ Chữ Phòng Lớn, Giải Thích Cỡ Đại.
 * - Tự động ẩn mờ sau 5 giây không di chuột và hiện lại ngay lập tức khi rê chuột hoặc focus.
 */
export const ClassroomFloatingDock: React.FC<ClassroomFloatingDockProps> = ({
  isFullscreen,
  muted,
  blackout,
  largeTvFont,
  canToggleExplain,
  explainOpen,
  onToggleFullscreen,
  onToggleMute,
  onToggleBlackout,
  onToggleLargeTvFont,
  onToggleExplain,
}) => {
  const [visible, setVisible] = useState(true);
  const [pinnedHover, setPinnedHover] = useState(false);
  const idleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const resetIdleTimer = () => {
      setVisible(true);
      if (idleTimerRef.current) {
        window.clearTimeout(idleTimerRef.current);
      }
      idleTimerRef.current = window.setTimeout(() => {
        setVisible(false);
      }, 5000);
    };

    resetIdleTimer();
    window.addEventListener('mousemove', resetIdleTimer, { passive: true });
    window.addEventListener('pointerdown', resetIdleTimer, { passive: true });
    window.addEventListener('touchstart', resetIdleTimer, { passive: true });

    return () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      window.removeEventListener('mousemove', resetIdleTimer);
      window.removeEventListener('pointerdown', resetIdleTimer);
      window.removeEventListener('touchstart', resetIdleTimer);
    };
  }, []);

  const isShown = visible || pinnedHover || blackout;

  return (
    <div
      onMouseEnter={() => setPinnedHover(true)}
      onMouseLeave={() => setPinnedHover(false)}
      onFocus={() => setPinnedHover(true)}
      onBlur={() => setPinnedHover(false)}
      className={`fixed bottom-2 left-5 z-[95] flex items-center gap-1 rounded-xl border border-white/20 bg-slate-950/80 p-1 backdrop-blur-md shadow-[0_6px_22px_rgba(2,6,23,0.65)] transition-all duration-300 ${
        isShown
          ? 'opacity-100 translate-y-0'
          : 'opacity-15 hover:opacity-100 translate-y-0.5'
      }`}
      aria-label="Thanh công cụ giáo viên"
    >
      {/* 1. Fullscreen 1-tap */}
      <button
        type="button"
        onClick={() => {
          audioEngine.playSfx('click');
          onToggleFullscreen();
        }}
        title={isFullscreen ? 'Thoát toàn màn hình [F]' : 'Toàn màn hình 1 chạm [F]'}
        aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
        className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-all cursor-pointer ${
          isFullscreen
            ? 'border-sky-300 bg-sky-500/30 text-sky-200'
            : 'border-white/15 bg-slate-900/80 text-slate-200 hover:border-sky-300 hover:text-white'
        }`}
      >
        {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
      </button>

      {/* 2. Quick Mute / Unmute */}
      <button
        type="button"
        onClick={onToggleMute}
        title={muted ? 'Bật âm thanh [M]' : 'Tắt âm thanh nhanh [M]'}
        aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
        className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-all cursor-pointer ${
          muted
            ? 'border-rose-400/80 bg-rose-500/25 text-rose-200'
            : 'border-white/15 bg-slate-900/80 text-slate-200 hover:border-emerald-300 hover:text-white'
        }`}
      >
        {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </button>

      {/* 3. Focus Blackout Screen */}
      <button
        type="button"
        onClick={() => {
          audioEngine.playSfx('click');
          onToggleBlackout();
        }}
        title={blackout ? 'Tắt màn che Tập Trung [B]' : 'Màn che Tập Trung (Blackout) [B]'}
        aria-label={blackout ? 'Tắt màn che Tập Trung' : 'Bật màn che Tập Trung'}
        className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-all cursor-pointer ${
          blackout
            ? 'border-amber-300 bg-amber-400 text-slate-950 shadow-[0_0_14px_rgba(250,204,21,0.75)]'
            : 'border-white/15 bg-slate-900/80 text-slate-200 hover:border-amber-300 hover:text-amber-200'
        }`}
      >
        {blackout ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
      </button>

      {/* 4. Classroom Large Font Toggle (TV / Phòng học rộng) */}
      <button
        type="button"
        onClick={() => {
          audioEngine.playSfx('click');
          onToggleLargeTvFont();
        }}
        title={
          largeTvFont
            ? 'Đang bật Cỡ Chữ Phòng Lớn — bấm để về Tiêu chuẩn'
            : 'Bật Cỡ Chữ Phòng Học Lớn (ưu tiên Tivi / cuối lớp)'
        }
        aria-label="Chuyển đổi Cỡ Chữ Phòng Học Lớn"
        aria-pressed={largeTvFont}
        className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-all cursor-pointer ${
          largeTvFont
            ? 'border-cyan-200 bg-cyan-400 text-slate-950 shadow-[0_0_14px_rgba(34,211,238,0.7)]'
            : 'border-white/15 bg-slate-900/80 text-slate-200 hover:border-cyan-300 hover:text-cyan-200'
        }`}
      >
        <ALargeSmall className="h-4 w-4" />
      </button>

      {/* 5. Toggle Large Explanation Board */}
      <button
        type="button"
        disabled={!canToggleExplain}
        onClick={() => {
          audioEngine.playSfx('click');
          onToggleExplain();
        }}
        title={
          canToggleExplain
            ? explainOpen
              ? 'Đóng Bảng Giải Thích Cỡ Đại [E]'
              : 'Mở Bảng Giải Thích Cỡ Đại [E]'
            : 'Chỉ dùng trong màn hình chiến đấu [E]'
        }
        aria-label="Mở hoặc đóng Bảng Giải Thích Cỡ Đại"
        className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-all ${
          !canToggleExplain
            ? 'border-slate-800 bg-slate-950/60 text-slate-600 cursor-not-allowed'
            : explainOpen
              ? 'border-emerald-300 bg-emerald-400 text-slate-950 shadow-[0_0_14px_rgba(52,211,153,0.7)] cursor-pointer'
              : 'border-white/15 bg-slate-900/80 text-slate-200 hover:border-emerald-300 hover:text-emerald-200 cursor-pointer'
        }`}
      >
        <BookOpen className="h-4 w-4" />
      </button>
    </div>
  );
};

interface ClassroomBlackoutOverlayProps {
  onDismiss: () => void;
}

/**
 * Màn che Tập Trung (Blackout) — phủ tối dịu toàn màn hình để thu hút học sinh khi giảng bài.
 */
export const ClassroomBlackoutOverlay: React.FC<ClassroomBlackoutOverlayProps> = ({
  onDismiss,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Màn che tập trung"
      onClick={onDismiss}
      className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-[#040712]/96 backdrop-blur-xl cursor-pointer select-none px-8 text-center"
    >
      <div
        className="pointer-events-none absolute h-[60vmin] w-[60vmin] rounded-full blur-3xl opacity-35"
        style={{
          background:
            'radial-gradient(circle, rgba(56,189,248,0.45) 0%, rgba(168,85,247,0.2) 55%, transparent 72%)',
        }}
      />
      <div className="relative z-10 space-y-5 max-w-3xl">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-2 border-amber-300/60 bg-slate-900/80 shadow-[0_0_36px_rgba(250,204,21,0.3)]">
          <Eye className="h-10 w-10 text-amber-300" />
        </div>
        <h2 className="font-display text-4xl xl:text-6xl font-black tracking-tight text-white drop-shadow-[0_4px_24px_rgba(56,189,248,0.4)]">
          Hãy nhìn lên thầy/cô nhé!
        </h2>
        <p className="text-base xl:text-xl font-semibold text-slate-400">
          Nhấn phím <span className="text-amber-300 font-black">[B]</span> hoặc chạm vào màn hình để tiếp tục trò chơi
        </p>
      </div>
    </div>
  );
};
