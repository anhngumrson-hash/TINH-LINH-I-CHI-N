import React, { useEffect, useMemo, useState } from 'react';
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
import { resolveExamClassAndTest } from '../../services/googleDriveSync';
import { questionDeck } from '../../services/questionDeck';
import {
  ActiveTestSelection,
  DriveSyncStatus,
  ELEMENT_META,
  SaveData,
  ScreenId,
} from '../../types/game';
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
    label: 'Chơi Đơn Nhanh',
    sub: 'Vào trận ngay với bài kiểm tra đang chọn',
    icon: Play,
    accent: 'from-sky-400 to-cyan-300',
  },
  {
    id: 'party',
    label: 'Thi Đấu 2 Đội (Tivi)',
    sub: '8 / 12 / 16 / 24 câu · Chế độ Đồng Loạt Cả Lớp',
    icon: Swords,
    accent: 'from-amber-400 to-orange-500',
  },
  {
    id: 'world_map',
    label: 'Bản Đồ Săn Thú & Chia Chặng',
    sub: '6 vùng đất Anime · Chia chặng 12 câu & Boss Đại Chiến',
    icon: Compass,
    accent: 'from-emerald-400 to-teal-400',
  },
  {
    id: 'dex',
    label: 'Bộ Sưu Tập',
    sub: '54 loài · 108 hình thái',
    icon: BookOpen,
    accent: 'from-violet-400 to-indigo-400',
  },
  {
    id: 'shop',
    label: 'Cửa Hàng',
    sub: 'Cầu bắt thú & Đá Tiến Hóa',
    icon: ShoppingBag,
    accent: 'from-pink-400 to-rose-400',
  },
  {
    id: 'questions',
    label: 'Quản Lý Đề',
    sub: 'Drive · JSON & CSV',
    icon: FileSpreadsheet,
    accent: 'from-cyan-400 to-blue-400',
  },
  {
    id: 'settings',
    label: 'Cài Đặt',
    sub: 'Tivi, TTS & Phím tắt',
    icon: Settings,
    accent: 'from-slate-300 to-slate-400',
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

  const capturedCount = Object.keys(save.captured).length;
  const [showcaseIndex, setShowcaseIndex] = useState(0);

  // Rotating monster showcase: prioritize evolved/rare/recent captures, fallback to 6 iconic guardians
  const showcaseRoster = useMemo(() => {
    const capturedList = MONSTERS.filter((m) => Boolean(save.captured[m.id])).sort((a, b) => {
      const aEvo = save.captured[a.id]?.evolved ? 2 : 0;
      const bEvo = save.captured[b.id]?.evolved ? 2 : 0;
      const aRare = a.rarity === 'legendary' ? 2 : a.rarity === 'rare' ? 1 : 0;
      const bRare = b.rarity === 'legendary' ? 2 : b.rarity === 'rare' ? 1 : 0;
      return bEvo + bRare - (aEvo + aRare);
    });
    if (capturedList.length >= 3) {
      return capturedList.slice(0, 6);
    }
    const signatureIndices = [2, 11, 20, 29, 38, 47];
    const defaults = signatureIndices.map((idx) => MONSTERS[idx]).filter(Boolean);
    return capturedList.length > 0
      ? [
          ...capturedList,
          ...defaults.filter((m) => !capturedList.some((c) => c.id === m.id)),
        ].slice(0, 6)
      : defaults;
  }, [save.captured]);

  useEffect(() => {
    if (showcaseRoster.length <= 1) return;
    const timer = window.setInterval(() => {
      setShowcaseIndex((i) => (i + 1) % showcaseRoster.length);
    }, 4600);
    return () => window.clearInterval(timer);
  }, [showcaseRoster.length]);

  const rosterLen = Math.max(1, showcaseRoster.length);
  const activeHeroIdx = showcaseIndex % rosterLen;
  const prevHeroIdx = (activeHeroIdx - 1 + rosterLen) % rosterLen;
  const nextHeroIdx = (activeHeroIdx + 1) % rosterLen;

  const heroMonster = showcaseRoster[activeHeroIdx] ?? MONSTERS[11];
  const prevMonster = rosterLen > 1 ? showcaseRoster[prevHeroIdx] : null;
  const nextMonster = rosterLen > 2 ? showcaseRoster[nextHeroIdx] : null;
  const heroCapturedRec = save.captured[heroMonster.id];
  const heroIsEvolved = Boolean(heroCapturedRec?.evolved);
  const heroElMeta = ELEMENT_META[heroMonster.element];

  const activePool = useMemo(
    () => filterQuestionsBySelection(save.questionBank, save.activeSelection),
    [save.questionBank, save.activeSelection]
  );

  const totalTestCount = useMemo(() => {
    const keys = new Set(save.questionBank.map((q) => `${q.className}::${q.testName}`));
    for (const exam of driveStatus.catalog || []) {
      const { className, testName } = resolveExamClassAndTest(exam);
      keys.add(`${className}::${testName}`);
    }
    return keys.size;
  }, [driveStatus.catalog, save.questionBank]);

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
              {/* Center Branding Header */}
              <div className="relative pt-0.5 shrink-0">
                <div className="flex items-center gap-4">
                  <div className="flex h-16 w-16 xl:h-20 xl:w-20 shrink-0 items-center justify-center rounded-full bg-white/95 p-1 ring-2 ring-amber-300/85 shadow-[0_6px_26px_rgba(251,191,36,0.38)]">
                    <img
                      src="/assets/aistudio/logo1_cf444ae0.png"
                      alt="Logo Mr. Son English Center"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display text-xl xl:text-3xl font-black tracking-wider bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 bg-clip-text text-transparent drop-shadow-[0_2px_14px_rgba(251,191,36,0.35)] leading-tight">
                      MR. SON ENGLISH CENTER
                    </div>
                    <p className="mt-1 font-display text-base xl:text-xl font-extrabold tracking-[0.14em] text-sky-300 uppercase drop-shadow-[0_2px_12px_rgba(56,189,248,0.4)]">
                      TINH LINH ĐẠI CHIẾN: QUIZ CATCHER
                    </p>
                  </div>
                </div>
              </div>

              {/* Grand Living Monster Trio Showcase */}
              <div className="relative flex-1 min-h-0 flex flex-col items-center justify-center py-2">
                <div className="relative flex w-full items-end justify-center gap-3 xl:gap-6">
                  {/* Left Companion Spirit */}
                  {prevMonster && (
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('hover');
                        setShowcaseIndex(prevHeroIdx);
                      }}
                      title={`Xem ${prevMonster.name}`}
                      className="group relative shrink-0 cursor-pointer pb-4 opacity-85 hover:opacity-100 transition-all duration-300 focus-visible:outline-none"
                    >
                      <div
                        className="animate-float-idle transition-transform duration-300 group-hover:scale-110"
                        style={{
                          animationDelay: '0.6s',
                          transform: `translate(${parallax.x * 6}px, ${parallax.y * 5}px)`,
                        }}
                      >
                        <MonsterArtwork
                          monster={prevMonster}
                          evolved={Boolean(save.captured[prevMonster.id]?.evolved)}
                          showAura
                          className="h-32 w-32 xl:h-44 xl:w-44 2xl:h-48 2xl:w-48"
                        />
                      </div>
                    </button>
                  )}

                  {/* Center Hero Spirit (Large Centerpiece) */}
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('hover');
                      setShowcaseIndex((i) => (i + 1) % rosterLen);
                    }}
                    title="Bấm để chuyển Tinh Linh trưng bày"
                    className="group relative z-10 shrink-0 cursor-pointer text-center focus-visible:outline-none"
                  >
                    <div
                      key={heroMonster.id}
                      className="animate-float-idle transition-transform duration-300 group-hover:scale-105"
                      style={{
                        transform: `translate(${parallax.x * 12}px, ${parallax.y * 9}px)`,
                      }}
                    >
                      <MonsterArtwork
                        monster={heroMonster}
                        evolved={heroIsEvolved}
                        showAura
                        className="h-56 w-56 xl:h-72 xl:w-72 2xl:h-80 2xl:w-80"
                      />
                    </div>
                  </button>

                  {/* Right Companion Spirit */}
                  {nextMonster && (
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('hover');
                        setShowcaseIndex(nextHeroIdx);
                      }}
                      title={`Xem ${nextMonster.name}`}
                      className="group relative shrink-0 cursor-pointer pb-4 opacity-85 hover:opacity-100 transition-all duration-300 focus-visible:outline-none"
                    >
                      <div
                        className="animate-float-idle transition-transform duration-300 group-hover:scale-110"
                        style={{
                          animationDelay: '1.2s',
                          transform: `translate(${parallax.x * 6}px, ${parallax.y * 5}px)`,
                        }}
                      >
                        <MonsterArtwork
                          monster={nextMonster}
                          evolved={Boolean(save.captured[nextMonster.id]?.evolved)}
                          showAura
                          className="h-32 w-32 xl:h-44 xl:w-44 2xl:h-48 2xl:w-48"
                        />
                      </div>
                    </button>
                  )}
                </div>

                {/* Clean Spirit Caption & Interactive Switcher Dots */}
                <div className="mt-1.5 flex flex-col items-center gap-1.5">
                  <div className="flex items-center justify-center gap-2 text-sm xl:text-base font-extrabold [text-shadow:0_2px_8px_rgba(2,6,23,0.95)]">
                    <span className="font-display tracking-wide" style={{ color: heroElMeta.color }}>
                      {heroIsEvolved ? heroMonster.evolvedName : heroMonster.name}
                    </span>
                    <span aria-hidden="true" className="text-slate-500">·</span>
                    <span className="text-slate-200">
                      {heroIsEvolved ? 'Tiến hóa Bậc 2' : heroCapturedRec ? 'Đã thu phục' : heroElMeta.label}
                    </span>
                  </div>
                  {rosterLen > 1 && (
                    <div className="flex items-center gap-1.5">
                      {showcaseRoster.map((m, idx) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            audioEngine.playSfx('hover');
                            setShowcaseIndex(idx);
                          }}
                          aria-label={`Hiển thị ${m.name}`}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            idx === activeHeroIdx
                              ? 'w-6 bg-amber-300 shadow-[0_0_10px_rgba(250,204,21,0.8)]'
                              : 'w-2 bg-slate-500/70 hover:bg-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                  )}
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
                    {save.activeSelection.className && save.activeSelection.testName
                      ? `${save.activeSelection.className} • ${save.activeSelection.testName} — ${activePool.length} câu`
                      : driveStatus.syncing || driveStatus.loadingExamId
                        ? 'Đang tải đề mới nhất từ Google Drive...'
                        : 'Chưa chọn đề — Bấm Đổi Đề để nạp từ Google Drive'}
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

            {/* Right Column: Hierarchical Game Menu (2 Primary Play CTAs + Featured World Map + 2x2 Utility Grid) */}
            <nav
              aria-label="Menu chính"
              className="col-span-5 flex flex-col justify-center gap-2.5 pl-2"
            >
              {/* Tier 1: Primary Play Hero Cards (Solo & Party 2-Team) */}
              <div className="flex flex-col gap-2.5">
                {TITLE_MENU_ITEMS.slice(0, 2).map((item, idx) => {
                  const Icon = item.icon;
                  const isFocused = focusedIndex === idx;
                  const isParty = item.id === 'party';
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
                      style={{ '--cta-ledge': isParty ? '#b45309' : '#0369a1' } as React.CSSProperties}
                      className={`btn-3d-cta clip-angled-sm group relative flex items-center justify-between gap-4 px-5 py-3.5 xl:py-4 text-left transition-all duration-150 cursor-pointer border-2 ${
                        isParty
                          ? 'bg-gradient-to-r from-amber-500/95 via-orange-500/95 to-amber-400/95 border-amber-200/90 text-slate-950'
                          : 'bg-gradient-to-r from-sky-500/95 via-cyan-400/95 to-sky-400/95 border-sky-200/90 text-slate-950'
                      } ${isFocused ? 'tv-focus-active translate-x-1' : ''}`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="flex h-11 w-11 xl:h-12 xl:w-12 shrink-0 items-center justify-center rounded-xl bg-slate-950/18 text-slate-950 shadow-inner">
                          <Icon className="h-6 w-6" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display text-lg xl:text-xl font-black tracking-tight truncate">
                            {item.label}
                          </div>
                          <div className="text-xs xl:text-sm font-bold text-slate-950/80 truncate">
                            {item.sub}
                          </div>
                        </div>
                      </div>
                      <span className="font-display text-sm font-black shrink-0 bg-slate-950/15 px-2.5 py-1 rounded-md">
                        {isFocused ? '▶ VÀO' : `0${idx + 1}`}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Tier 2: Featured Wide World Map & Stage Progression Card */}
              {(() => {
                const item = TITLE_MENU_ITEMS[2];
                const Icon = item.icon;
                const isFocused = focusedIndex === 2;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => {
                      if (focusedIndex !== 2) {
                        onFocusChange(2);
                        audioEngine.playSfx('hover');
                      }
                    }}
                    onClick={() => triggerMenuItem(item.id)}
                    className={`clip-angled-sm group relative flex items-center justify-between gap-4 px-5 py-3 xl:py-3.5 text-left transition-all duration-150 cursor-pointer border-2 ${
                      isFocused
                        ? 'tv-focus-active bg-emerald-950/90 border-emerald-300 text-white translate-x-1'
                        : 'bg-slate-900/86 border-emerald-500/45 text-slate-100 hover:bg-emerald-950/75 hover:border-emerald-300'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${item.accent} text-slate-950 shadow-md`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display text-base xl:text-lg font-extrabold tracking-tight truncate">
                          {item.label}
                        </div>
                        <div className="text-xs xl:text-sm text-emerald-200/80 truncate">
                          {item.sub}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`font-display text-xs font-black shrink-0 ${
                        isFocused ? 'text-emerald-300' : 'text-slate-400'
                      }`}
                    >
                      {isFocused ? '▶' : '03'}
                    </span>
                  </button>
                );
              })()}

              {/* Tier 3: Compact 2x2 Utility Grid (Dex, Shop, Question Manager, Settings) */}
              <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                {TITLE_MENU_ITEMS.slice(3).map((item, offset) => {
                  const idx = offset + 3;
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
                      className={`clip-angled-sm group relative flex items-center gap-3 px-3.5 py-2.5 xl:py-3 text-left transition-all duration-150 cursor-pointer border ${
                        isFocused
                          ? 'tv-focus-active bg-slate-800/95 border-sky-300 text-white'
                          : 'bg-slate-900/82 border-slate-700/70 text-slate-200 hover:bg-slate-800/92 hover:border-sky-400/60'
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${item.accent} text-slate-950 shadow-sm`}
                      >
                        <Icon className="h-4 w-4 xl:h-5 xl:w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm xl:text-base font-bold tracking-tight truncate">
                          {item.label}
                        </div>
                        <div className="text-[11px] xl:text-xs text-slate-400 truncate">
                          {item.sub}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </nav>
          </div>

          {/* 1-Click Quick Switch Class / Test Modal */}
          {quickSwitchOpen && (
            <QuickTestPickerModal
              questionBank={save.questionBank}
              selection={save.activeSelection}
              questionOrder={save.teaching.questionOrder}
              progressVersion={progressVersion}
              driveCatalog={driveStatus.catalog}
              driveSyncing={driveStatus.syncing}
              loadingExamId={driveStatus.loadingExamId}
              onSyncDriveNow={onSyncDriveNow}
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
                          {save.activeSelection.className && save.activeSelection.testName
                            ? `${save.activeSelection.className} • ${save.activeSelection.testName}`
                            : 'Bài kiểm tra hiện tại'}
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
