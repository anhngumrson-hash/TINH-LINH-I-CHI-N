import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Coins, Lock, Sparkles, Star } from 'lucide-react';
import { MONSTERS } from '../../data/monsters';
import { REGION_MAP, REGIONS } from '../../data/regions';
import { audioEngine } from '../../services/audioEngine';
import { imagePreloader } from '../../services/imagePreloader';
import { ELEMENT_META, Monster, RARITY_META, RegionId, SaveData } from '../../types/game';
import { MonsterArtwork } from '../art/MonsterArtwork';
import { StageBackdrop } from '../art/StageBackdrop';
import { UtilityControls } from '../common/UtilityControls';

interface MonsterDexScreenProps {
  save: SaveData;
  onEvolveMonster: (monster: Monster) => boolean;
  onBack: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
}

type DexStatusFilter = 'all' | 'captured' | 'evolved' | 'boss';

export const MonsterDexScreen: React.FC<MonsterDexScreenProps> = ({
  save,
  onEvolveMonster,
  onBack,
  isFullscreen,
  onToggleFullscreen,
  onToggleMute,
}) => {
  const [regionFilter, setRegionFilter] = useState<RegionId | 'all'>('forest');
  const [statusFilter, setStatusFilter] = useState<DexStatusFilter>('all');
  const [compareEvolution, setCompareEvolution] = useState<boolean>(false);
  const [selectedId, setSelectedId] = useState<string>(MONSTERS[0].id);
  const [evoStage, setEvoStage] = useState<'idle' | 'charge' | 'flash' | 'reveal'>('idle');
  const [evoBannerText, setEvoBannerText] = useState<string | null>(null);

  const filteredMonsters = useMemo(() => {
    return MONSTERS.filter((m) => {
      if (regionFilter !== 'all' && m.regionId !== regionFilter) return false;
      const rec = save.captured[m.id];
      if (statusFilter === 'captured') return Boolean(rec);
      if (statusFilter === 'evolved') return Boolean(rec?.evolved);
      if (statusFilter === 'boss') return m.rarity === 'legendary';
      return true;
    });
  }, [regionFilter, save.captured, statusFilter]);

  const selectedMonster =
    filteredMonsters.find((m) => m.id === selectedId) ??
    MONSTERS.find((m) => m.id === selectedId) ??
    filteredMonsters[0] ??
    MONSTERS[0];
  const record = save.captured[selectedMonster.id];
  const isCaptured = Boolean(record);
  const isEvolved = Boolean(record?.evolved);
  const elMeta = ELEMENT_META[selectedMonster.element];
  const regionInfo = REGION_MAP[selectedMonster.regionId];
  const canEvolve =
    isCaptured && !isEvolved && save.gold >= selectedMonster.evolutionCost && evoStage === 'idle';

  const totalCaptured = Object.keys(save.captured).length;
  const totalEvolved = Object.values(save.captured).filter((r) => r.evolved).length;

  useEffect(() => {
    if (regionFilter !== 'all') {
      imagePreloader.preloadRegion(regionFilter);
    }
  }, [regionFilter]);

  useEffect(() => {
    imagePreloader.preloadMonster(selectedMonster.id, true);
  }, [selectedMonster.id]);

  const handleEvolve = () => {
    if (!canEvolve) return;
    const targetMonster = selectedMonster;
    setCompareEvolution(false);
    audioEngine.playSfx('evolve');

    // Beat 1: Shrink anticipation -> accelerating Slow-In spin (720ms)
    setEvoStage('charge');
    setEvoBannerText(null);

    // Beat 2: Peak white flash + commit evolution swap right at apex!
    window.setTimeout(() => {
      const ok = onEvolveMonster(targetMonster);
      if (!ok) {
        setEvoStage('idle');
        return;
      }
      setEvoStage('flash');
    }, 680);

    // Beat 3: Evolved form bursts out with overshoot (scale 1.24 -> 1.0) + radial sparks!
    window.setTimeout(() => {
      setEvoStage('reveal');
      setEvoBannerText(`TIẾN HÓA THÀNH CÔNG: ${targetMonster.evolvedName}!`);
    }, 1020);

    window.setTimeout(() => {
      setEvoStage('idle');
    }, 1900);

    window.setTimeout(() => {
      setEvoBannerText(null);
    }, 3200);
  };

  return (
    <div className="h-screen w-screen overflow-hidden">
      <StageBackdrop bgKey="dex">
        <div className="tv-safe-zone flex h-full w-full flex-col gap-3.5">
          {/* Header */}
          <div className="flex items-center justify-between gap-6 shrink-0">
            <div>
              <h1 className="font-display text-2xl xl:text-3xl font-extrabold text-white">
                Bộ Sưu Tập Tinh Linh (Monster Dex · {MONSTERS.length} Loài / {MONSTERS.length * 2} Hình Thái)
              </h1>
              <div className="flex items-center gap-3 text-sm text-slate-300 mt-0.5 tabular-nums">
                <span>Đã thu phục: {totalCaptured}/{MONSTERS.length}</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span>Đã tiến hóa: {totalEvolved}/{MONSTERS.length}</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-amber-300 font-bold">
                  Vàng hiện có: {save.gold.toLocaleString('vi-VN')}
                </span>
              </div>
            </div>
            <UtilityControls
              muted={save.audio.muted}
              isFullscreen={isFullscreen}
              onToggleMute={onToggleMute}
              onToggleFullscreen={onToggleFullscreen}
              onBack={onBack}
            />
          </div>

          {/* 2-Column Dex Workspace */}
          <div className="grid flex-1 grid-cols-12 gap-5 min-h-0">
            {/* Left 7 Cols: Region Tabs + Status Filter Bar + Monster Cards Grid */}
            <div className="col-span-7 flex flex-col gap-2.5 min-h-0">
              {/* Row 1: All + 6 Region / Element Tabs */}
              <div className="grid grid-cols-7 gap-1 rounded-xl bg-slate-950/75 p-1.5 border border-slate-700/60 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playSfx('click');
                    setRegionFilter('all');
                  }}
                  className={`rounded-lg px-1.5 py-1.5 text-[11px] xl:text-xs font-extrabold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 whitespace-nowrap ${
                    regionFilter === 'all'
                      ? 'bg-sky-400 text-slate-950 shadow-[0_0_16px_rgba(56,189,248,0.55)]'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span>Tất Cả</span>
                  <span
                    className={`rounded px-1.5 text-[10px] font-black tabular-nums ${
                      regionFilter === 'all'
                        ? 'bg-slate-950/20 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {totalCaptured}/{MONSTERS.length}
                  </span>
                </button>
                {REGIONS.map((r) => {
                  const regionMonsters = MONSTERS.filter((m) => m.regionId === r.id);
                  const caughtInRegion = regionMonsters.filter((m) => Boolean(save.captured[m.id])).length;
                  const active = regionFilter === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        setRegionFilter(r.id);
                        if (regionMonsters[0]) setSelectedId(regionMonsters[0].id);
                      }}
                      style={
                        active
                          ? {
                              backgroundColor: r.accentColor,
                              boxShadow: `0 0 18px ${r.glowRgba}`,
                            }
                          : undefined
                      }
                      className={`rounded-lg px-1.5 py-1.5 text-[11px] xl:text-xs font-extrabold transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 whitespace-nowrap ${
                        active
                          ? 'text-slate-950'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <span className="truncate max-w-full">{r.elementLabel}</span>
                      <span
                        className={`rounded px-1.5 text-[10px] font-black tabular-nums ${
                          active ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {caughtInRegion}/{regionMonsters.length}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Row 2: Quick Status Filter Bar */}
              <div className="flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-1 rounded-lg bg-slate-950/75 p-1 border border-slate-700/60">
                  {(
                    [
                      { id: 'all', label: 'Tất cả' },
                      { id: 'captured', label: 'Đã bắt' },
                      { id: 'evolved', label: 'Đã tiến hóa' },
                      { id: 'boss', label: 'Cấp Boss' },
                    ] as Array<{ id: DexStatusFilter; label: string }>
                  ).map((tab) => {
                    const active = statusFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          audioEngine.playSfx('click');
                          setStatusFilter(tab.id);
                        }}
                        className={`rounded-md px-3 py-1 text-xs font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs font-semibold text-slate-400 tabular-nums">
                  Hiển thị {filteredMonsters.length} loài
                </span>
              </div>

              {/* Monster Cards Grid (Zero-scroll 3x3 for single region, scrollable for "All") */}
              {filteredMonsters.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-slate-700/60 bg-slate-950/60 p-8 text-center">
                  <p className="font-display text-lg font-bold text-slate-200">
                    Chưa có Tinh Linh nào khớp bộ lọc này
                  </p>
                  <p className="mt-1 text-sm text-slate-400">
                    Hãy chuyển sang tab &ldquo;Tất cả&rdquo; hoặc vào trận đấu để thu phục thêm Tinh Linh nhé!
                  </p>
                </div>
              ) : (
                <div
                  className={`grid flex-1 grid-cols-3 gap-2.5 min-h-0 ${
                    regionFilter === 'all' || filteredMonsters.length > 9
                      ? 'overflow-y-auto pr-1 auto-rows-[minmax(132px,1fr)]'
                      : 'grid-rows-3'
                  }`}
                >
                  {filteredMonsters.map((m) => {
                    const rec = save.captured[m.id];
                    const caught = Boolean(rec);
                    const evo = Boolean(rec?.evolved);
                    const isSelected = m.id === selectedMonster.id;
                    const meta = ELEMENT_META[m.element];

                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          audioEngine.playSfx('click');
                          setSelectedId(m.id);
                        }}
                        style={{
                          borderColor: isSelected ? meta.color : undefined,
                          boxShadow: isSelected ? `0 0 0 2px #f8fafc, 0 0 20px ${meta.glow}` : undefined,
                        }}
                        className={`tv-focusable btn-juice clip-angled-sm flex flex-col items-center justify-between p-2.5 text-center cursor-pointer border min-h-0 ${
                          isSelected
                            ? 'bg-slate-800/95'
                            : 'bg-slate-900/78 border-slate-700/60 hover:bg-slate-800/85'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between text-[11px] font-bold">
                          <span style={{ color: meta.color }}>
                            {evo ? 'Bậc 2' : caught ? 'Đã bắt' : m.rarity === 'legendary' ? 'Boss' : 'Ẩn'}
                          </span>
                          <span className="juice-badge text-amber-300">★{m.stars}</span>
                        </div>
                        <MonsterArtwork
                          monster={m}
                          evolved={evo}
                          silhouette={!caught}
                          showAura={caught}
                          size="thumb"
                          className="h-18 w-18 xl:h-22 xl:w-22"
                        />
                        <div className="w-full text-xs xl:text-sm font-bold text-white leading-tight truncate">
                          {caught ? (evo ? m.evolvedName : m.name) : '???'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right 5 Cols: Large Animated Showcase + Bậc 1 -> Bậc 2 Comparison + Lore + Evolution */}
            <div className="col-span-5 anime-glass clip-angled relative flex flex-col justify-between p-5 xl:p-6 min-h-0 overflow-hidden">
              {/* Evolution Peak Flash Burst Overlay */}
              {evoStage === 'flash' && (
                <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-white/90">
                  <div className="animate-evo-burst h-80 w-80 rounded-full bg-gradient-to-tr from-amber-300 via-white to-sky-300 blur-xl" />
                </div>
              )}

              {/* Evolution Radiant Reveal Sparks */}
              {evoStage === 'reveal' && (
                <div className="pointer-events-none absolute left-1/2 top-[44%] z-30 -translate-x-1/2 -translate-y-1/2">
                  {Array.from({ length: 16 }, (_, i) => {
                    const angle = (i / 16) * Math.PI * 2;
                    const dist = 88 + (i % 3) * 34;
                    const color = ['#fde047', '#38bdf8', '#f472b6', '#ffffff'][i % 4];
                    return (
                      <span
                        key={i}
                        className="absolute block h-2.5 w-2.5 rotate-45 rounded-[2px]"
                        style={
                          {
                            backgroundColor: color,
                            boxShadow: `0 0 14px ${color}`,
                            '--tx': `${Math.round(Math.cos(angle) * dist)}px`,
                            '--ty': `${Math.round(Math.sin(angle) * dist)}px`,
                            animation: `fireworkBurst 0.85s cubic-bezier(0.34, 1.56, 0.64, 1) ${(i % 4) * 35}ms forwards`,
                          } as React.CSSProperties
                        }
                      />
                    );
                  })}
                </div>
              )}

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs xl:text-sm font-bold">
                  <span style={{ color: elMeta.color }} className="truncate">
                    {elMeta.label} · {regionInfo.name}
                  </span>
                  <span className={`${RARITY_META[selectedMonster.rarity].textClass} shrink-0`}>
                    {RARITY_META[selectedMonster.rarity].label}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-display text-2xl xl:text-3xl font-black text-white truncate">
                      {isCaptured
                        ? isEvolved
                          ? selectedMonster.evolvedName
                          : selectedMonster.name
                        : 'Tinh Linh Bí Ẩn'}
                    </h2>
                    <div className="flex items-center gap-3 mt-1 text-sm text-slate-300">
                      <span className="truncate">
                        {isCaptured
                          ? isEvolved
                            ? selectedMonster.evolvedTitle
                            : selectedMonster.title
                          : 'Hãy thu phục để mở khóa hồ sơ'}
                      </span>
                      <span className="flex items-center text-amber-400 shrink-0">
                        {Array.from({ length: selectedMonster.stars }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                        ))}
                      </span>
                    </div>
                  </div>

                  {/* Interactive Form 1 -> Form 2 Comparison Mode Toggle */}
                  {isCaptured && (
                    <div className="flex items-center gap-1 rounded-lg bg-slate-950/80 p-1 border border-slate-700/70 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playSfx('click');
                          setCompareEvolution(false);
                        }}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-extrabold cursor-pointer transition-colors whitespace-nowrap ${
                          !compareEvolution
                            ? 'bg-sky-400 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Chi tiết
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playSfx('click');
                          setCompareEvolution(true);
                        }}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-extrabold cursor-pointer transition-colors whitespace-nowrap ${
                          compareEvolution
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        Bậc 1 ➔ 2
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Large Animated Showcase OR Side-by-Side Evolution Comparison */}
              <div className="relative flex flex-1 items-center justify-center min-h-0 py-2">
                {compareEvolution && isCaptured && evoStage === 'idle' ? (
                  <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-2 px-1">
                    {/* Stage 1 Base Form */}
                    <div className="flex flex-col items-center rounded-xl border border-slate-700/70 bg-slate-950/65 p-3 text-center">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-300">
                        Dạng Gốc (Bậc 1)
                      </span>
                      <MonsterArtwork
                        monster={selectedMonster}
                        evolved={false}
                        showAura
                        className="my-2 h-32 w-32 xl:h-36 xl:w-36"
                      />
                      <div className="font-display text-sm xl:text-base font-black text-white truncate max-w-full">
                        {selectedMonster.name}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate max-w-full">
                        {selectedMonster.title}
                      </div>
                    </div>

                    {/* Evolution Arrow */}
                    <div className="flex flex-col items-center gap-1 text-amber-300">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full border border-amber-300/60 bg-amber-400/15 shadow-[0_0_16px_rgba(250,204,21,0.35)]">
                        <ArrowRight className="h-5 w-5" />
                      </div>
                      <span className="text-[10px] font-black uppercase">Tiến hóa</span>
                    </div>

                    {/* Stage 2 Evolved Form */}
                    <div
                      className={`flex flex-col items-center rounded-xl border p-3 text-center ${
                        isEvolved
                          ? 'border-amber-300/75 bg-amber-950/25 shadow-[0_0_24px_rgba(250,204,21,0.2)]'
                          : 'border-slate-700/70 bg-slate-950/75'
                      }`}
                    >
                      <span
                        className={`text-[11px] font-extrabold uppercase tracking-wider ${
                          isEvolved ? 'text-amber-300' : 'text-slate-400'
                        }`}
                      >
                        {isEvolved ? 'Tối Thượng (Bậc 2)' : 'Bậc 2 (Chưa mở)'}
                      </span>
                      <div className="relative my-2 flex items-center justify-center">
                        <MonsterArtwork
                          monster={selectedMonster}
                          evolved
                          silhouette={!isEvolved}
                          showAura={isEvolved}
                          className="h-32 w-32 xl:h-36 xl:w-36"
                        />
                        {!isEvolved && (
                          <span className="pointer-events-none absolute flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/85 border border-amber-400/60 text-amber-300">
                            <Lock className="h-4 w-4" />
                          </span>
                        )}
                      </div>
                      <div className="font-display text-sm xl:text-base font-black text-white truncate max-w-full">
                        {isEvolved ? selectedMonster.evolvedName : '???'}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate max-w-full">
                        {isEvolved ? selectedMonster.evolvedTitle : `${selectedMonster.evolutionCost} Vàng để mở`}
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {evoStage === 'charge' && (
                      <div className="pointer-events-none absolute h-56 w-56 rounded-full bg-gradient-to-tr from-amber-300/35 via-white/50 to-sky-300/35 blur-2xl animate-pulse" />
                    )}
                    {evoStage === 'reveal' && (
                      <div
                        className="animate-shockwave pointer-events-none absolute h-44 w-44 rounded-full border-4"
                        style={{ borderColor: elMeta.color }}
                      />
                    )}
                    <div
                      key={`${selectedMonster.id}-${evoStage}`}
                      className={
                        evoStage === 'charge'
                          ? 'animate-evo-charge'
                          : evoStage === 'reveal'
                            ? 'animate-evo-reveal'
                            : selectedMonster.rarity === 'legendary'
                              ? 'animate-idle-boss'
                              : selectedMonster.rarity === 'rare'
                                ? 'animate-idle-rare'
                                : 'animate-idle-common'
                      }
                    >
                      <MonsterArtwork
                        monster={selectedMonster}
                        evolved={isEvolved}
                        silhouette={!isCaptured}
                        showAura={isCaptured}
                        className="h-48 w-48 xl:h-56 xl:w-56"
                      />
                    </div>
                  </>
                )}

                {evoBannerText && (
                  <div className="animate-victory-banner pointer-events-none absolute bottom-1 inset-x-2 flex justify-center">
                    <span className="rounded-lg bg-amber-400/95 px-4 py-1.5 font-display text-xs xl:text-sm font-black text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.85)]">
                      {evoBannerText}
                    </span>
                  </div>
                )}
              </div>

              {/* Lore & Capture Info + Evolution Action */}
              <div className="space-y-3.5">
                <div className="rounded-xl bg-slate-950/75 border border-slate-700/60 p-3.5 space-y-1.5">
                  <p className="text-sm xl:text-base leading-relaxed text-slate-200">
                    {isCaptured
                      ? isEvolved
                        ? selectedMonster.evolvedLore
                        : selectedMonster.lore
                      : `Tinh Linh này sinh sống tại ${regionInfo.name}. Hãy khám phá vùng đất và giải đúng câu hỏi Tiếng Anh để thu phục!`}
                  </p>
                  {record && (
                    <div className="flex items-center gap-3 text-xs text-slate-400 pt-1 tabular-nums">
                      <span>Ngày thu phục: {record.firstCapturedAt}</span>
                      <span aria-hidden="true">·</span>
                      <span>Số lần bắt: {record.capturedCount}</span>
                    </div>
                  )}
                </div>

                {/* Evolution Button */}
                {isCaptured ? (
                  isEvolved ? (
                    <div className="clip-angled-sm flex items-center justify-center gap-2 bg-emerald-500/20 border border-emerald-400/60 py-3 text-base font-extrabold text-emerald-300">
                      <Sparkles className="h-5 w-5" />
                      <span>Đã Đạt Bậc Tiến Hóa Tối Thượng</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canEvolve}
                      onClick={handleEvolve}
                      className={`tv-focusable btn-juice clip-angled-sm flex w-full items-center justify-center gap-3 py-3 px-5 text-base xl:text-lg font-black whitespace-nowrap cursor-pointer ${
                        canEvolve
                          ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 hover:brightness-110'
                          : 'bg-slate-800/80 text-slate-400 border border-slate-700 cursor-not-allowed'
                      }`}
                    >
                      <Sparkles className="juice-badge h-5 w-5" />
                      <span>
                        {evoStage !== 'idle'
                          ? 'Đang Tiến Hóa...'
                          : `Tiến Hóa → ${selectedMonster.evolvedName}`}
                      </span>
                      <span className="flex items-center gap-1 font-display text-sm tabular-nums">
                        <Coins className="h-4 w-4" />
                        {selectedMonster.evolutionCost}
                      </span>
                    </button>
                  )
                ) : (
                  <div className="clip-angled-sm bg-slate-900/80 border border-slate-700/60 py-3 text-center text-sm font-semibold text-slate-400">
                    Chưa mở khóa Tiến Hóa (Cần thu phục trước)
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </StageBackdrop>
    </div>
  );
};
