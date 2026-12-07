import React, { useMemo, useState } from 'react';
import { Coins, Sparkles, Star } from 'lucide-react';
import { MONSTERS } from '../../data/monsters';
import { REGION_MAP, REGIONS } from '../../data/regions';
import { audioEngine } from '../../services/audioEngine';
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

export const MonsterDexScreen: React.FC<MonsterDexScreenProps> = ({
  save,
  onEvolveMonster,
  onBack,
  isFullscreen,
  onToggleFullscreen,
  onToggleMute,
}) => {
  const [regionFilter, setRegionFilter] = useState<'all' | RegionId>('all');
  const [selectedId, setSelectedId] = useState<string>(MONSTERS[0].id);
  const [evolvingFlash, setEvolvingFlash] = useState(false);

  const filteredMonsters = useMemo(
    () =>
      regionFilter === 'all'
        ? MONSTERS
        : MONSTERS.filter((m) => m.regionId === regionFilter),
    [regionFilter]
  );

  const selectedMonster =
    filteredMonsters.find((m) => m.id === selectedId) ?? filteredMonsters[0] ?? MONSTERS[0];
  const record = save.captured[selectedMonster.id];
  const isCaptured = Boolean(record);
  const isEvolved = Boolean(record?.evolved);
  const elMeta = ELEMENT_META[selectedMonster.element];
  const regionInfo = REGION_MAP[selectedMonster.regionId];
  const canEvolve = isCaptured && !isEvolved && save.gold >= selectedMonster.evolutionCost;

  const totalCaptured = Object.keys(save.captured).length;
  const totalEvolved = Object.values(save.captured).filter((r) => r.evolved).length;

  const handleEvolve = () => {
    if (!canEvolve) return;
    const ok = onEvolveMonster(selectedMonster);
    if (ok) {
      audioEngine.playSfx('evolve');
      setEvolvingFlash(true);
      window.setTimeout(() => setEvolvingFlash(false), 950);
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden">
      <StageBackdrop bgKey="dex">
        <div className="tv-safe-zone flex h-full w-full flex-col gap-4">
          {/* Header */}
          <div className="flex items-center justify-between gap-6">
            <div>
              <h1 className="font-display text-2xl xl:text-3xl font-extrabold text-white">
                Bộ Sưu Tập Tinh Linh (Monster Dex)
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
            {/* Left 7 Cols: Filter Tabs + Monster Cards Grid */}
            <div className="col-span-7 flex flex-col gap-3 min-h-0">
              {/* Interactive Filter Segmented Bar */}
              <div className="flex items-center gap-1.5 rounded-xl bg-slate-950/75 p-1.5 border border-slate-700/60">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playSfx('click');
                    setRegionFilter('all');
                  }}
                  className={`flex-1 rounded-lg px-3 py-2 text-xs xl:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    regionFilter === 'all'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  Tất cả ({MONSTERS.length})
                </button>
                {REGIONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      setRegionFilter(r.id);
                    }}
                    className={`flex-1 rounded-lg px-3 py-2 text-xs xl:text-sm font-bold transition-colors whitespace-nowrap truncate cursor-pointer ${
                      regionFilter === r.id
                        ? 'bg-slate-100 text-slate-950'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {r.elementLabel}
                  </button>
                ))}
              </div>

              {/* Card Grid */}
              <div className="grid flex-1 grid-cols-4 grid-rows-3 gap-3 min-h-0">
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
                      className={`tv-focusable clip-angled-sm flex flex-col items-center justify-between p-2.5 text-center transition-all cursor-pointer border ${
                        isSelected
                          ? 'bg-slate-800/95'
                          : 'bg-slate-900/78 border-slate-700/60 hover:bg-slate-800/85'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between text-[11px] font-bold">
                        <span style={{ color: meta.color }}>
                          {evo ? 'Bậc 2' : caught ? 'Đã bắt' : 'Ẩn'}
                        </span>
                        <span className="text-amber-300">★{m.stars}</span>
                      </div>
                      <MonsterArtwork
                        monster={m}
                        evolved={evo}
                        silhouette={!caught}
                        showAura={caught}
                        className="h-20 w-20 xl:h-24 xl:w-24"
                      />
                      <div className="w-full truncate text-xs xl:text-sm font-bold text-white">
                        {caught ? (evo ? m.evolvedName : m.name) : '???'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right 5 Cols: Large Animated Showcase + Lore + Evolution */}
            <div className="col-span-5 anime-glass clip-angled relative flex flex-col justify-between p-6 min-h-0 overflow-hidden">
              {/* Evolution Flash Burst Overlay */}
              {evolvingFlash && (
                <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-white/80">
                  <div className="animate-evo-burst h-72 w-72 rounded-full bg-gradient-to-tr from-amber-300 via-white to-sky-300 blur-xl" />
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs xl:text-sm font-bold">
                  <span style={{ color: elMeta.color }}>
                    {elMeta.label} · {regionInfo.name}
                  </span>
                  <span className={RARITY_META[selectedMonster.rarity].textClass}>
                    {RARITY_META[selectedMonster.rarity].label}
                  </span>
                </div>

                <div>
                  <h2 className="font-display text-2xl xl:text-3xl font-black text-white">
                    {isCaptured
                      ? isEvolved
                        ? selectedMonster.evolvedName
                        : selectedMonster.name
                      : 'Tinh Linh Bí Ẩn'}
                  </h2>
                  <div className="flex items-center gap-3 mt-1 text-sm text-slate-300">
                    <span>
                      {isCaptured
                        ? isEvolved
                          ? selectedMonster.evolvedTitle
                          : selectedMonster.title
                        : 'Hãy thu phục để mở khóa hồ sơ'}
                    </span>
                    <span className="flex items-center text-amber-400">
                      {Array.from({ length: selectedMonster.stars }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                      ))}
                    </span>
                  </div>
                </div>
              </div>

              {/* Large Animated Monster Display */}
              <div className="relative flex flex-1 items-center justify-center min-h-0 py-2">
                <div className="animate-float-idle">
                  <MonsterArtwork
                    monster={selectedMonster}
                    evolved={isEvolved}
                    silhouette={!isCaptured}
                    showAura={isCaptured}
                    className="h-48 w-48 xl:h-56 xl:w-56"
                  />
                </div>
              </div>

              {/* Lore & Capture Info + Evolution Action */}
              <div className="space-y-4">
                <div className="rounded-xl bg-slate-950/75 border border-slate-700/60 p-4 space-y-2">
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
                    <div className="clip-angled-sm flex items-center justify-center gap-2 bg-emerald-500/20 border border-emerald-400/60 py-3.5 text-base font-extrabold text-emerald-300">
                      <Sparkles className="h-5 w-5" />
                      <span>Đã Đạt Bậc Tiến Hóa Tối Thượng</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canEvolve}
                      onClick={handleEvolve}
                      className={`tv-focusable clip-angled-sm flex w-full items-center justify-center gap-3 py-3.5 px-5 text-base xl:text-lg font-black transition-all whitespace-nowrap cursor-pointer ${
                        canEvolve
                          ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 hover:brightness-110'
                          : 'bg-slate-800/80 text-slate-400 border border-slate-700 cursor-not-allowed'
                      }`}
                    >
                      <Sparkles className="h-5 w-5" />
                      <span>Tiến Hóa → {selectedMonster.evolvedName}</span>
                      <span className="flex items-center gap-1 font-display text-sm tabular-nums">
                        <Coins className="h-4 w-4" />
                        {selectedMonster.evolutionCost}
                      </span>
                    </button>
                  )
                ) : (
                  <div className="clip-angled-sm bg-slate-900/80 border border-slate-700/60 py-3.5 text-center text-sm font-semibold text-slate-400">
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
