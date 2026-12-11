import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Compass,
  FileSpreadsheet,
  Play,
  RefreshCw,
  RotateCcw,
  Settings,
  ShoppingBag,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import { MONSTERS } from '../../data/monsters';
import { filterQuestionsBySelection, getSelectionKey } from '../../data/questions';
import { audioEngine } from '../../services/audioEngine';
import { driveAssetStore, useDriveAssetsVersion } from '../../services/driveAssetStore';
import { questionDeck } from '../../services/questionDeck';
import { useTransparentSprite } from '../../services/transparentSpriteCache';
import { ActiveTestSelection, DriveSyncStatus, SaveData, ScreenId } from '../../types/game';
import { MonsterArtwork } from '../art/MonsterArtwork';
import { StageBackdrop } from '../art/StageBackdrop';
import { QuickTestPickerModal } from '../common/ActiveTestSelector';
import { UtilityControls } from '../common/UtilityControls';

interface TitleScreenProps {
  save: SaveData;
  driveStatus: DriveSyncStatus;
  progressVersion: number;
  focusedIndex: number;
  onFocusChange: (idx: number) => void;
  onNavigate: (screen: ScreenId) => void;
  onQuickSoloPlay: () => void;
  onChangeActiveSelection: (next: ActiveTestSelection) => void;
  onToggleQuestionOrder: () => void;
  onSyncDriveNow: () => void;
  onResetActiveTest: () => void;
  onResetSpecificTest: (target: ActiveTestSelection) => void;
  onResetSessionKeepTests: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
}

export const TITLE_MENU_ITEMS: Array<{
  id: string;
  label: string;
  sub: string;
  icon: React.FC<{ className?: string }>;
  accent: string;
}> = [
  {
    id: 'solo',
    label: 'Chơi Đơn',
    sub: 'Chơi xuyên suốt bài kiểm tra đang chọn ngay lập tức',
    icon: Play,
    accent: 'from-sky-500 to-cyan-400',
  },
  {
    id: 'party',
    label: 'Thi Đấu 2 Đội (Lớp học / Tivi)',
    sub: 'Chia 2 đội đối kháng 10 / 16 / 24 câu trên lớp',
    icon: Swords,
    accent: 'from-amber-500 to-orange-500',
  },
  {
    id: 'world_map',
    label: 'Bản Đồ Săn Thú',
    sub: 'Chọn Lớp, Bài kiểm tra & 4 vùng đất Anime',
    icon: Compass,
    accent: 'from-emerald-500 to-teal-400',
  },
  {
    id: 'dex',
    label: 'Bộ Sưu Tập (Monster Dex)',
    sub: 'Xem 12 Tinh Linh & Tiến hóa bậc 2',
    icon: BookOpen,
    accent: 'from-violet-500 to-indigo-400',
  },
  {
    id: 'shop',
    label: 'Cửa Hàng',
    sub: 'Mua Cầu Thu Phục & Vật phẩm hỗ trợ',
    icon: ShoppingBag,
    accent: 'from-pink-500 to-rose-400',
  },
  {
    id: 'questions',
    label: 'Quản Lý Lớp & Bài Kiểm Tra',
    sub: 'Tạo lớp, quản lý đề, nhập/xuất CSV 12 cột',
    icon: FileSpreadsheet,
    accent: 'from-cyan-500 to-blue-400',
  },
  {
    id: 'settings',
    label: 'Cài Đặt',
    sub: 'Chế độ Giáo viên, Thứ tự đề, TTS & Sao lưu',
    icon: Settings,
    accent: 'from-slate-400 to-slate-500',
  },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  save,
  driveStatus,
  progressVersion,
  focusedIndex,
  onFocusChange,
  onNavigate,
  onQuickSoloPlay,
  onChangeActiveSelection,
  onToggleQuestionOrder,
  onSyncDriveNow,
  onResetActiveTest,
  onResetSpecificTest,
  onResetSessionKeepTests,
  isFullscreen,
  onToggleFullscreen,
  onToggleMute,
}) => {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [quickSwitchOpen, setQuickSwitchOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const driveAssetsVersion = useDriveAssetsVersion();
  const logoCandidates = useMemo(() => {
    void driveAssetsVersion;
    return driveAssetStore.getSpecialCandidates('logo_game', 'banner');
  }, [driveAssetsVersion]);
  const {
    src: activeLogoSrc,
    status: logoStatus,
    handleError: handleLogoError,
  } = useTransparentSprite(logoCandidates, {
    removeInteriorPureWhite: true,
    autoTrim: true,
  });

  const capturedCount = Object.keys(save.captured).length;
  const heroMonster = MONSTERS[11];

  const activePool = useMemo(
    () => filterQuestionsBySelection(save.questionBank, save.activeSelection),
    [save.questionBank, save.activeSelection]
  );

  const totalTestCount = useMemo(
    () => new Set(save.questionBank.map((q) => `${q.className}::${q.testName}`)).size,
    [save.questionBank]
  );

  const testProgress = useMemo(() => {
    void progressVersion;
    return questionDeck.getProgress(activePool, getSelectionKey(save.activeSelection));
  }, [activePool, progressVersion, save.activeSelection]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const nx = (e.clientX / window.innerWidth - 0.5) * 2;
    const ny = (e.clientY / window.innerHeight - 0.5) * 2;
    setParallax({ x: nx, y: ny });
  };

  const triggerMenuItem = (id: string) => {
    audioEngine.unlock();
    audioEngine.playSfx('click');
    if (id === 'solo') {
      onQuickSoloPlay();
    } else if (id === 'party') {
      onNavigate('party_setup');
    } else {
      onNavigate(id as ScreenId);
    }
  };

  return (
    <div onMouseMove={handleMouseMove} className="h-screen w-screen overflow-hidden">
      <StageBackdrop bgKey="title" parallax={parallax}>
        <div className="tv-safe-zone relative flex h-full w-full flex-col justify-between">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-6">
            <div className="flex items-center gap-3 text-sm font-medium text-slate-300">
              <span className="font-display font-bold tracking-wide text-amber-300">
                MR. SON ENGLISH CENTER
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="tabular-nums">Bộ sưu tập: {capturedCount}/{MONSTERS.length} Tinh Linh</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="tabular-nums text-amber-300">{save.gold.toLocaleString('vi-VN')} Vàng</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="tabular-nums">Kho đề: {save.questionBank.length} câu</span>
            </div>
            <UtilityControls
              muted={save.audio.muted}
              isFullscreen={isFullscreen}
              onToggleMute={onToggleMute}
              onToggleFullscreen={onToggleFullscreen}
            />
          </div>

          {/* Center Split: Hero Logo + Active Test Card Left | Angled Vertical Menu Right */}
          <div className="grid flex-1 grid-cols-12 items-center gap-8 min-h-0 py-3">
            {/* Left Column */}
            <div className="col-span-7 flex h-full flex-col justify-between pr-4 py-1">
              {/* Center Branding + Game Title / Artwork Logo */}
              <div className="relative pt-0.5 space-y-2">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-16 w-16 xl:h-20 xl:w-20 shrink-0 items-center justify-center rounded-full bg-white/95 p-1 ring-2 ring-amber-300/85 shadow-[0_6px_26px_rgba(251,191,36,0.38)]">
                    <img
                      src="/assets/aistudio/logo1_cf444ae0.png"
                      alt="Logo Mr. Son English Center"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-lg xl:text-2xl font-black tracking-wider bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 bg-clip-text text-transparent drop-shadow-[0_2px_14px_rgba(251,191,36,0.35)] leading-tight">
                      MR. SON ENGLISH CENTER
                    </div>
                    <p className="mt-1 font-display text-sm xl:text-base font-extrabold tracking-[0.14em] text-sky-300 uppercase">
                      TINH LINH ĐẠI CHIẾN: QUIZ CATCHER
                    </p>
                  </div>
                </div>

                {logoStatus === 'ready' && activeLogoSrc ? (
                  <div className="pt-0.5">
                    <img
                      src={activeLogoSrc}
                      alt="Tinh Linh Đại Chiến: Quiz Catcher"
                      referrerPolicy="no-referrer"
                      decoding="async"
                      onError={handleLogoError}
                      className="h-24 xl:h-32 w-auto max-w-full object-contain drop-shadow-[0_8px_28px_rgba(56,189,248,0.5)]"
                    />
                  </div>
                ) : logoStatus === 'loading' ? (
                  <div
                    className="pt-0.5 h-24 xl:h-32 flex items-center"
                    aria-label="Đang nạp logo trò chơi"
                  >
                    <div className="h-14 w-64 xl:w-80 rounded-2xl bg-gradient-to-r from-sky-500/15 via-cyan-300/25 to-amber-400/15 border border-sky-400/25 animate-pulse" />
                  </div>
                ) : (
                  <div className="pt-0.5">
                    <h1
                      className="font-display font-black leading-[1.04] tracking-tight text-white drop-shadow-[0_6px_30px_rgba(56,189,248,0.45)]"
                      style={{ fontSize: 'clamp(2.1rem, 4.1vw, 3.8rem)', textWrap: 'balance' }}
                    >
                      TINH LINH
                      <span className="block bg-gradient-to-r from-sky-300 via-cyan-200 to-amber-300 bg-clip-text text-transparent">
                        ĐẠI CHIẾN
                      </span>
                    </h1>
                    <div className="mt-1 flex items-center gap-3">
                      <span className="h-[2px] w-14 bg-gradient-to-r from-sky-400 to-transparent" />
                      <span className="font-display text-sm xl:text-base font-extrabold tracking-[0.22em] text-amber-300">
                        QUIZ CATCHER
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Mascot Showcase */}
              <div className="relative flex items-center gap-5">
                <div
                  className="animate-float-idle shrink-0"
                  style={{
                    transform: `translate(${parallax.x * 10}px, ${parallax.y * 8}px)`,
                  }}
                >
                  <MonsterArtwork
                    monster={heroMonster}
                    evolved={Boolean(save.captured[heroMonster.id]?.evolved)}
                    className="h-32 w-32 xl:h-44 xl:w-44"
                  />
                </div>
                <div className="max-w-md space-y-2">
                  <p className="text-sm xl:text-base leading-relaxed text-slate-200">
                    Chọn <strong>Lớp học & Bài kiểm tra</strong> bất kỳ để săn Tinh Linh qua 4 vùng đất Anime với đầy đủ dạng đề <em>Trắc nghiệm, Viết lại câu, Tìm lỗi sai, Word Form</em> và phát âm giọng Anh-Anh tự nhiên.
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                    <span>[1–4 / A–D]: Đáp án</span>
                    <span aria-hidden="true">·</span>
                    <span>[R]: Đọc phát âm</span>
                    <span aria-hidden="true">·</span>
                    <span>[F]: Toàn màn hình</span>
                  </div>
                </div>
              </div>

              {/* Bottom-Left Active Test Card + Google Drive Sync Status */}
              <div className="anime-glass clip-angled-sm flex items-center justify-between gap-3 border-sky-400/50 px-4 py-3 w-full">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-bold text-sky-300">
                    <span>BÀI KIỂM TRA ĐANG CHỌN</span>
                    <span aria-hidden="true" className="text-slate-500">·</span>
                    <span className="text-amber-300 tabular-nums">
                      Đã làm: {testProgress.completedCount} / {testProgress.totalCount} câu
                    </span>
                    <span aria-hidden="true" className="text-slate-500">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          driveStatus.syncing
                            ? 'bg-sky-400 animate-ping'
                            : driveStatus.status === 'synced'
                              ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                              : driveStatus.status === 'offline' || driveStatus.status === 'error'
                                ? 'bg-amber-400'
                                : 'bg-slate-500'
                        }`}
                      />
                      <span
                        className={
                          driveStatus.syncing
                            ? 'text-sky-200'
                            : driveStatus.status === 'synced'
                              ? 'text-emerald-300'
                              : driveStatus.status === 'offline' || driveStatus.status === 'error'
                                ? 'text-amber-300'
                                : 'text-slate-400'
                        }
                      >
                        {driveStatus.syncing
                          ? 'Đang đồng bộ Drive...'
                          : driveStatus.status === 'synced'
                            ? `Drive: Đã đồng bộ (${driveStatus.files.length} đề)`
                            : driveStatus.status === 'offline'
                              ? `Drive: Offline (${driveStatus.files.length} đề đệm)`
                              : driveStatus.status === 'error'
                                ? 'Drive: Lỗi kết nối'
                                : 'Drive: Sẵn sàng'}
                      </span>
                    </span>
                  </div>
                  <div className="text-base xl:text-lg font-extrabold text-white truncate">
                    {save.activeSelection.className} • {save.activeSelection.testName} — {activePool.length} câu
                  </div>
                  <div className="text-xs text-slate-300 truncate">
                    Thứ tự:{' '}
                    <strong className="text-emerald-300">
                      {save.teaching.questionOrder === 'random'
                        ? 'Trộn ngẫu nhiên toàn đề'
                        : 'Chạy lần lượt theo thứ tự đề'}
                    </strong>
                    {save.teaching.teacherPauseMode ? ' · Chế độ Giáo viên: Bật' : ''}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={driveStatus.syncing}
                    title="Đồng bộ nóng thư mục đề Google Drive ngay bây giờ"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      onSyncDriveNow();
                    }}
                    className="tv-focusable flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800/95 hover:bg-emerald-500 hover:text-slate-950 border border-emerald-400/50 text-emerald-300 transition-colors cursor-pointer disabled:opacity-60"
                    aria-label="Đồng bộ Google Drive ngay"
                  >
                    <RefreshCw className={`h-4 w-4 ${driveStatus.syncing ? 'animate-spin' : ''}`} />
                  </button>

                  <button
                    type="button"
                    title="Chơi lại bài đang chọn từ Câu 1 hoặc reset phiên chơi lớp mới"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      setResetModalOpen(true);
                    }}
                    className="tv-focusable flex items-center gap-1.5 rounded-lg bg-slate-800/95 hover:bg-amber-400 hover:text-slate-950 border border-amber-400/60 px-3 py-2.5 text-sm font-extrabold text-amber-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Chơi lại</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      setQuickSwitchOpen(true);
                    }}
                    className="tv-focusable clip-angled-sm flex items-center gap-2 bg-sky-500 hover:bg-sky-400 px-4 py-2.5 text-sm font-black text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                    <span>Đổi Đề ({totalTestCount} bài)</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Angled JRPG Vertical Menu */}
            <nav
              aria-label="Menu chính"
              className="col-span-5 flex flex-col justify-center gap-2 pl-2"
            >
              {TITLE_MENU_ITEMS.map((item, idx) => {
                const Icon = item.icon;
                const isFocused = focusedIndex === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => {
                      if (focusedIndex !== idx) {
                        onFocusChange(idx);
                        audioEngine.playSfx('hover');
                      }
                    }}
                    onClick={() => triggerMenuItem(item.id)}
                    className={`clip-angled-sm group relative flex items-center justify-between gap-4 px-5 py-2.5 xl:py-3 text-left transition-all duration-150 cursor-pointer border ${
                      isFocused
                        ? 'tv-focus-active bg-slate-800/95 border-sky-300 text-white translate-x-1'
                        : 'bg-slate-900/78 border-slate-700/60 text-slate-200 hover:bg-slate-800/90 hover:border-sky-400/60'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`flex h-9 w-9 xl:h-10 xl:w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${item.accent} text-slate-950 shadow-md`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-base xl:text-lg font-bold tracking-tight truncate">
                          {item.label}
                        </div>
                        <div className="text-xs xl:text-sm text-slate-400 truncate">
                          {item.sub}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`font-display text-xs font-bold shrink-0 transition-transform duration-150 ${
                        isFocused ? 'text-sky-300 translate-x-0.5' : 'text-slate-500'
                      }`}
                    >
                      {isFocused ? '▶' : `0${idx + 1}`}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* 1-Click Quick Switch Class / Test Modal */}
          {quickSwitchOpen && (
            <QuickTestPickerModal
              questionBank={save.questionBank}
              selection={save.activeSelection}
              questionOrder={save.teaching.questionOrder}
              progressVersion={progressVersion}
              onSelectTest={onChangeActiveSelection}
              onResetSpecificTest={onResetSpecificTest}
              onToggleQuestionOrder={onToggleQuestionOrder}
              onOpenManager={() => onNavigate('questions')}
              onClose={() => setQuickSwitchOpen(false)}
            />
          )}

          {/* 2-Option Reset / Chơi Lại Từ Đầu Modal */}
          {resetModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-6">
              <div className="anime-glass clip-angled w-full max-w-2xl border-amber-400/70 p-6 space-y-5 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-700/70 pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <RotateCcw className="h-6 w-6 text-amber-300" />
                    <div>
                      <h3 className="font-display text-xl font-black text-white">
                        Chơi Lại Từ Đầu / Reset Nhanh
                      </h3>
                      <p className="text-xs text-slate-400">
                        Chọn đặt lại riêng bài kiểm tra hiện tại hoặc mở phiên chơi mới cho lớp khác.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setResetModalOpen(false)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                    aria-label="Đóng"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Option 1: Reset current test back to Câu 1 */}
                  <div className="flex flex-col justify-between gap-4 rounded-xl border border-sky-400/50 bg-sky-500/10 p-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-sky-300 font-extrabold text-base">
                        <RotateCcw className="h-5 w-5 shrink-0" />
                        <span>Chơi Lại Bài Đang Chọn</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Đặt lại tiến độ bài{' '}
                        <strong className="text-white">
                          {save.activeSelection.className} • {save.activeSelection.testName}
                        </strong>{' '}
                        về <strong>Câu 1 (0/{testProgress.totalCount})</strong>. Vẫn giữ nguyên Vàng, Tinh Linh và tất cả các đề.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('capture_success');
                        onResetActiveTest();
                        setResetModalOpen(false);
                      }}
                      className="clip-angled-sm w-full bg-sky-500 hover:bg-sky-400 py-2.5 text-sm font-black text-slate-950 cursor-pointer"
                    >
                      Đặt Lại Về Câu 1
                    </button>
                  </div>

                  {/* Option 2: Fresh Class Session (Keep all tests!) */}
                  <div className="flex flex-col justify-between gap-4 rounded-xl border border-amber-400/60 bg-amber-500/10 p-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 text-amber-300 font-extrabold text-base">
                        <Sparkles className="h-5 w-5 shrink-0" />
                        <span>Bắt Đầu Lớp Mới (Từ Đầu)</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Đặt lại <strong>Vàng (300), Tim, Cầu, Bộ sưu tập Tinh Linh</strong> và toàn bộ tiến độ câu hỏi về 0 để dạy lớp mới —{' '}
                        <strong className="text-emerald-300">giữ nguyên 100% các đề Google Drive & máy tính</strong>.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('capture_success');
                        onResetSessionKeepTests();
                        setResetModalOpen(false);
                      }}
                      className="clip-angled-sm w-full bg-amber-400 hover:bg-amber-300 py-2.5 text-sm font-black text-slate-950 cursor-pointer"
                    >
                      Reset Phiên Chơi Mới
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </StageBackdrop>
    </div>
  );
};
