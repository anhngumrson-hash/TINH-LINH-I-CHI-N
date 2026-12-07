import React, { useMemo } from 'react';
import { ChevronRight, Shield, Sparkles } from 'lucide-react';
import { getMonstersByRegion } from '../../data/monsters';
import { filterQuestionsBySelection } from '../../data/questions';
import { REGIONS } from '../../data/regions';
import { audioEngine } from '../../services/audioEngine';
import { ActiveTestSelection, ELEMENT_META, RegionId, SaveData } from '../../types/game';
import { MonsterArtwork } from '../art/MonsterArtwork';
import { StageBackdrop } from '../art/StageBackdrop';
import { ActiveTestFilterBar } from '../common/ActiveTestSelector';
import { UtilityControls } from '../common/UtilityControls';

interface WorldMapScreenProps {
  save: SaveData;
  progressVersion: number;
  focusedRegionIndex: number;
  onFocusRegionChange: (idx: number) => void;
  onSelectRegion: (regionId: RegionId) => void;
  onChangeActiveSelection: (next: ActiveTestSelection) => void;
  onToggleQuestionOrder: () => void;
  onResetProgress: () => void;
  onBack: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
}

export const WorldMapScreen: React.FC<WorldMapScreenProps> = ({
  save,
  progressVersion,
  focusedRegionIndex,
  onFocusRegionChange,
  onSelectRegion,
  onChangeActiveSelection,
  onToggleQuestionOrder,
  onResetProgress,
  onBack,
  isFullscreen,
  onToggleFullscreen,
  onToggleMute,
}) => {
  const activeRegion = REGIONS[focusedRegionIndex] ?? REGIONS[0];
  const activeMonsters = getMonstersByRegion(activeRegion.id);
  const activeCaptured = activeMonsters.filter((m) => Boolean(save.captured[m.id])).length;

  const activePoolCount = useMemo(
    () => filterQuestionsBySelection(save.questionBank, save.activeSelection).length,
    [save.questionBank, save.activeSelection]
  );

  return (
    <div className="h-screen w-screen overflow-hidden">
      <StageBackdrop bgKey="world_map">
        <div className="tv-safe-zone flex h-full w-full flex-col gap-3.5">
          {/* Header */}
          <div className="flex items-center justify-between gap-6">
            <div>
              <h1 className="font-display text-2xl xl:text-3xl font-extrabold tracking-tight text-white">
                Bản Đồ Săn Thú & Bài Kiểm Tra Trọn Gói
              </h1>
              <p className="text-xs xl:text-sm text-slate-300 mt-0.5">
                Chọn Lớp → Bài kiểm tra bên dưới rồi vào bất kỳ 1 trong 4 bản đồ Anime để chơi xuyên suốt toàn đề (tự nạp tối thiểu 5 Cầu)
              </p>
            </div>
            <UtilityControls
              muted={save.audio.muted}
              isFullscreen={isFullscreen}
              onToggleMute={onToggleMute}
              onToggleFullscreen={onToggleFullscreen}
              onBack={onBack}
            />
          </div>

          {/* Compact 1-Row Seamless Test Selector (Class -> Test -> Random/Sequential toggle + Progress) */}
          <ActiveTestFilterBar
            questionBank={save.questionBank}
            selection={save.activeSelection}
            questionOrder={save.teaching.questionOrder}
            progressVersion={progressVersion}
            onChangeSelection={onChangeActiveSelection}
            onToggleQuestionOrder={onToggleQuestionOrder}
            onResetProgress={onResetProgress}
          />

          {/* Main 16:9 World Atlas Split */}
          <div className="grid flex-1 grid-cols-12 gap-5 min-h-0">
            {/* Left 7 cols: 2x2 Independent Anime Hunting Regions */}
            <div className="col-span-7 grid grid-cols-2 grid-rows-2 gap-3.5 min-h-0">
              {REGIONS.map((region, idx) => {
                const isSelected = idx === focusedRegionIndex;
                const elMeta = ELEMENT_META[region.element];
                const rMonsters = getMonstersByRegion(region.id);
                const rCaptured = rMonsters.filter((m) => Boolean(save.captured[m.id])).length;
                const pct = Math.round((rCaptured / rMonsters.length) * 100);

                return (
                  <button
                    key={region.id}
                    type="button"
                    onMouseEnter={() => {
                      if (focusedRegionIndex !== idx) {
                        onFocusRegionChange(idx);
                        audioEngine.playSfx('hover');
                      }
                    }}
                    onClick={() => {
                      audioEngine.playSfx('click');
                      onSelectRegion(region.id);
                    }}
                    style={{
                      boxShadow: isSelected
                        ? `0 0 0 3px #f8fafc, 0 0 32px ${region.glowRgba}`
                        : undefined,
                      borderColor: isSelected ? region.accentColor : undefined,
                    }}
                    className={`clip-angled relative flex flex-col justify-between p-4 xl:p-5 text-left transition-all duration-150 cursor-pointer overflow-hidden border ${
                      isSelected
                        ? 'bg-slate-800/95 scale-[1.015] z-10'
                        : 'anime-glass hover:bg-slate-800/85 border-slate-700/60'
                    }`}
                  >
                    <div
                      className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full blur-2xl opacity-45"
                      style={{ backgroundColor: region.accentColor }}
                    />

                    <div className="relative z-10 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                        <span style={{ color: region.accentColor }}>{region.elementLabel}</span>
                        <span className="text-slate-400">3 Tinh Linh bản địa</span>
                      </div>
                      <h2 className="font-display text-xl xl:text-2xl font-extrabold text-white leading-snug">
                        {region.name}
                      </h2>
                      <p className="text-xs xl:text-sm text-slate-300 line-clamp-2">{region.subtitle}</p>
                    </div>

                    <div className="relative z-10 mt-2 space-y-1.5">
                      <div className="flex items-center justify-between text-xs xl:text-sm">
                        <span className="text-slate-300">
                          Đã bắt: <strong className="tabular-nums text-white">{rCaptured}/{rMonsters.length}</strong>
                        </span>
                        <span className="font-display font-bold tabular-nums" style={{ color: elMeta.color }}>
                          {pct}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-950/80">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: region.accentColor }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right 5 cols: Detailed Region Preview & Native Monster Roster */}
            <div className="col-span-5 anime-glass clip-angled flex flex-col justify-between p-5 xl:p-6 min-h-0">
              <div className="space-y-3 min-h-0">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs xl:text-sm font-semibold">
                    <span style={{ color: activeRegion.accentColor }}>{activeRegion.elementLabel}</span>
                    <span aria-hidden="true" className="text-slate-500">·</span>
                    <span className="text-slate-300 truncate">{save.activeSelection.className}</span>
                    <span aria-hidden="true" className="text-slate-500">·</span>
                    <span className="tabular-nums text-amber-300 shrink-0">{activePoolCount} câu</span>
                  </div>
                  <h2 className="font-display text-2xl xl:text-3xl font-black text-white">
                    {activeRegion.name}
                  </h2>
                  <p className="text-xs xl:text-sm leading-relaxed text-slate-300">
                    {activeRegion.description}
                  </p>
                </div>

                {/* Native Monsters Showcase */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-xs xl:text-sm font-semibold text-slate-300">
                    <span>Tinh Linh cư ngụ tại bản đồ này</span>
                    <span className="tabular-nums text-sky-300">
                      Thu phục {activeCaptured}/{activeMonsters.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    {activeMonsters.map((m) => {
                      const rec = save.captured[m.id];
                      const isCaught = Boolean(rec);
                      return (
                        <div
                          key={m.id}
                          className="flex flex-col items-center rounded-xl bg-slate-950/70 border border-slate-700/50 p-2.5 text-center"
                        >
                          <MonsterArtwork
                            monster={m}
                            evolved={Boolean(rec?.evolved)}
                            silhouette={!isCaught}
                            showAura={isCaught}
                            className="h-20 w-20 xl:h-24 xl:w-24"
                          />
                          <div className="mt-1 w-full truncate text-xs xl:text-sm font-bold text-white">
                            {isCaught ? (rec?.evolved ? m.evolvedName : m.name) : '???'}
                          </div>
                          <div className="mt-0.5 flex items-center justify-center gap-1 text-[11px] text-slate-400">
                            {m.rarity === 'legendary' && <Shield className="h-3 w-3 text-amber-400" />}
                            {m.rarity === 'rare' && <Sparkles className="h-3 w-3 text-sky-400" />}
                            <span>
                              {m.rarity === 'legendary'
                                ? `Boss · Cấp 3`
                                : m.rarity === 'rare'
                                  ? 'Hiếm · Cấp 2'
                                  : 'Thường · Cấp 1'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playSfx('click');
                    onSelectRegion(activeRegion.id);
                  }}
                  style={{ backgroundColor: activeRegion.accentColor }}
                  className="tv-focusable clip-angled-sm flex w-full items-center justify-center gap-2 px-6 py-3.5 text-lg font-extrabold text-slate-950 transition-transform duration-150 hover:brightness-110 active:scale-[0.99] whitespace-nowrap cursor-pointer"
                >
                  <span>Vào Săn Tinh Linh</span>
                  <ChevronRight className="h-5 w-5" />
                  <span className="font-display text-sm opacity-75">[Enter]</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </StageBackdrop>
    </div>
  );
};
