import React, { useEffect, useId, useMemo, useState } from 'react';
import { ChevronRight, Shield, Sparkles } from 'lucide-react';
import { getMonstersByRegion } from '../../data/monsters';
import { filterQuestionsBySelection } from '../../data/questions';
import { REGIONS } from '../../data/regions';
import { audioEngine } from '../../services/audioEngine';
import {
  BackgroundAssetKey,
  driveAssetStore,
  useDriveAssetsVersion,
} from '../../services/driveAssetStore';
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

/**
 * Ảnh đại diện phong cảnh cho từng vùng đất:
 * - Tự động tải ảnh nền thực từ Google Drive / thư mục /assets/backgrounds (bg_forest, bg_cyber/bg_tech, bg_glacier/bg_ice, bg_temple/bg_cosmos).
 * - Nếu chưa có ảnh ngoài, tự hiển thị tranh minh họa phong cảnh Anime SVG sắc nét riêng cho từng vùng.
 */
const RegionCardArtwork: React.FC<{
  bgKey: BackgroundAssetKey;
  regionId: RegionId;
  accentColor: string;
  selected: boolean;
}> = ({ bgKey, regionId, accentColor, selected }) => {
  const uid = useId().replace(/:/g, '');
  const skyId = `regSky_${regionId}_${uid}`;
  const sunId = `regSun_${regionId}_${uid}`;
  const driveAssetsVersion = useDriveAssetsVersion();
  const candidates = driveAssetStore.getBackgroundCandidates(bgKey);
  const candidatesKey = `${driveAssetsVersion}:${candidates.join('|')}`;
  const [candidateIdx, setCandidateIdx] = useState(0);

  useEffect(() => {
    setCandidateIdx(0);
  }, [candidatesKey]);

  const activeSrc = candidates[candidateIdx];
  const showFallbackSvg = !activeSrc;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {!showFallbackSvg ? (
        <img
          src={activeSrc}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setCandidateIdx((i) => i + 1)}
          className={`h-full w-full object-cover object-center transition-transform duration-500 ease-out ${
            selected ? 'scale-105 opacity-90' : 'opacity-75 group-hover:scale-105 group-hover:opacity-90'
          }`}
        />
      ) : (
        <svg
          viewBox="0 0 640 360"
          preserveAspectRatio="xMidYMid slice"
          className={`h-full w-full transition-transform duration-500 ease-out ${
            selected ? 'scale-105' : 'group-hover:scale-105'
          }`}
        >
          <defs>
            {regionId === 'forest' && (
              <>
                <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#063d35" />
                  <stop offset="55%" stopColor="#0d6954" />
                  <stop offset="100%" stopColor="#051c1a" />
                </linearGradient>
                <radialGradient id={sunId} cx="76%" cy="28%" r="42%">
                  <stop offset="0%" stopColor="#6ee7b7" stopOpacity="0.85" />
                  <stop offset="55%" stopColor="#10b981" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
                </radialGradient>
              </>
            )}
            {regionId === 'cyber' && (
              <>
                <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#170b3b" />
                  <stop offset="55%" stopColor="#2c1669" />
                  <stop offset="100%" stopColor="#0b0820" />
                </linearGradient>
                <radialGradient id={sunId} cx="78%" cy="28%" r="44%">
                  <stop offset="0%" stopColor="#fde047" stopOpacity="0.78" />
                  <stop offset="50%" stopColor="#a855f7" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#1e1b4b" stopOpacity="0" />
                </radialGradient>
              </>
            )}
            {regionId === 'glacier' && (
              <>
                <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#08244a" />
                  <stop offset="55%" stopColor="#144d82" />
                  <stop offset="100%" stopColor="#07172e" />
                </linearGradient>
                <radialGradient id={sunId} cx="74%" cy="24%" r="46%">
                  <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.85" />
                  <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#0c4a6e" stopOpacity="0" />
                </radialGradient>
              </>
            )}
            {regionId === 'temple' && (
              <>
                <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#260c36" />
                  <stop offset="52%" stopColor="#4c1747" />
                  <stop offset="100%" stopColor="#11081f" />
                </linearGradient>
                <radialGradient id={sunId} cx="74%" cy="30%" r="44%">
                  <stop offset="0%" stopColor="#fdba74" stopOpacity="0.88" />
                  <stop offset="48%" stopColor="#f97316" stopOpacity="0.36" />
                  <stop offset="100%" stopColor="#581c87" stopOpacity="0" />
                </radialGradient>
              </>
            )}
          </defs>

          {regionId === 'forest' && (
            <g>
              <rect width="640" height="360" fill={`url(#${skyId})`} />
              <rect width="640" height="360" fill={`url(#${sunId})`} />
              {/* Distant Emerald Hills */}
              <path d="M0 245 Q130 165 280 220 T640 195 L640 360 L0 360 Z" fill="#064e3b" opacity="0.82" />
              <path d="M0 282 Q190 218 390 265 T640 250 L640 360 L0 360 Z" fill="#043429" />
              {/* Glowing Sacred Tree */}
              <path d="M465 315 L485 160 L515 315 Z" fill="#052e23" />
              <circle cx="490" cy="148" r="72" fill="#10b981" opacity="0.32" />
              <circle cx="452" cy="176" r="46" fill="#34d399" opacity="0.28" />
              <circle cx="536" cy="178" r="42" fill="#059669" opacity="0.34" />
              {/* Left Forest Silhouette */}
              <path d="M62 320 L84 185 L108 320 Z" fill="#052e23" opacity="0.85" />
              <circle cx="85" cy="182" r="44" fill="#34d399" opacity="0.22" />
              {/* Fireflies */}
              <circle cx="380" cy="130" r="3" fill="#a7f3d0" />
              <circle cx="430" cy="195" r="2.5" fill="#6ee7b7" />
              <circle cx="545" cy="120" r="3.5" fill="#d1fae5" />
              <circle cx="295" cy="185" r="2" fill="#a7f3d0" />
            </g>
          )}

          {regionId === 'cyber' && (
            <g>
              <rect width="640" height="360" fill={`url(#${skyId})`} />
              <rect width="640" height="360" fill={`url(#${sunId})`} />
              {/* Futuristic Neon Towers */}
              <rect x="330" y="128" width="44" height="175" fill="#1e1b4b" />
              <rect x="385" y="88" width="54" height="215" fill="#312e81" />
              <rect x="452" y="112" width="46" height="191" fill="#1e1b4b" />
              <rect x="512" y="68" width="58" height="235" fill="#3b0764" />
              <rect x="582" y="140" width="40" height="163" fill="#1e1b4b" />
              {/* Glowing Windows & Accent Stripes */}
              <rect x="396" y="106" width="8" height="72" fill="#fde047" opacity="0.72" />
              <rect x="414" y="120" width="6" height="58" fill="#38bdf8" opacity="0.72" />
              <rect x="526" y="88" width="10" height="86" fill="#facc15" opacity="0.78" />
              <rect x="546" y="104" width="6" height="70" fill="#e879f9" opacity="0.78" />
              {/* Lightning Arc */}
              <polyline
                points="488,52 462,110 486,118 446,184"
                fill="none"
                stroke="#fde047"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.88"
              />
              {/* Perspective Cyber Grid Floor */}
              <path d="M0 258 L640 258 L640 360 L0 360 Z" fill="#0d0a24" opacity="0.92" />
              <line x1="0" y1="258" x2="640" y2="258" stroke="#c084fc" strokeWidth="2" opacity="0.85" />
              <line x1="0" y1="286" x2="640" y2="286" stroke="#facc15" strokeWidth="1.2" opacity="0.45" />
              <line x1="0" y1="318" x2="640" y2="318" stroke="#a855f7" strokeWidth="1.2" opacity="0.45" />
            </g>
          )}

          {regionId === 'glacier' && (
            <g>
              <rect width="640" height="360" fill={`url(#${skyId})`} />
              <rect width="640" height="360" fill={`url(#${sunId})`} />
              {/* Aurora Borealis Ribbons */}
              <path
                d="M0 105 Q170 42 350 96 T640 68 L640 132 Q450 96 290 138 T0 152 Z"
                fill="#38bdf8"
                opacity="0.28"
              />
              <path
                d="M90 132 Q270 72 460 122 T640 106 L640 150 Q450 132 270 158 T90 165 Z"
                fill="#818cf8"
                opacity="0.24"
              />
              {/* Crystal Snow Mountain Peaks */}
              <polygon points="180,305 345,126 510,305" fill="#0e3b6e" />
              <polygon points="345,126 392,188 308,192" fill="#e0f2fe" opacity="0.65" />
              <polygon points="390,305 522,94 640,285 640,305" fill="#134e8a" />
              <polygon points="522,94 562,162 486,166" fill="#bae6fd" opacity="0.72" />
              <polygon points="0,310 132,168 264,310" fill="#0c2f59" />
              <path d="M0 282 Q320 250 640 284 L640 360 L0 360 Z" fill="#081e3b" />
              {/* Ice Crystals */}
              <polygon points="468,266 478,220 490,266" fill="#7dd3fc" opacity="0.75" />
              <polygon points="488,272 504,234 514,272" fill="#bae6fd" opacity="0.65" />
            </g>
          )}

          {regionId === 'temple' && (
            <g>
              <rect width="640" height="360" fill={`url(#${skyId})`} />
              <rect width="640" height="360" fill={`url(#${sunId})`} />
              {/* Starfield */}
              <circle cx="340" cy="64" r="2.2" fill="#fef3c7" opacity="0.85" />
              <circle cx="412" cy="48" r="1.8" fill="#e9d5ff" opacity="0.85" />
              <circle cx="566" cy="76" r="2.5" fill="#fde68a" opacity="0.9" />
              <circle cx="268" cy="96" r="1.6" fill="#fed7aa" opacity="0.8" />
              {/* Cosmic Celestial Rings */}
              <circle cx="475" cy="148" r="76" fill="none" stroke="#fb923c" strokeWidth="2.8" opacity="0.75" />
              <circle
                cx="475"
                cy="148"
                r="104"
                fill="none"
                stroke="#c084fc"
                strokeWidth="2"
                strokeDasharray="12 10"
                opacity="0.7"
              />
              <circle cx="475" cy="148" r="34" fill="#fdba74" opacity="0.35" />
              {/* Ancient Floating Temple Pillars & Arch */}
              <rect x="386" y="182" width="20" height="122" fill="#2e1042" />
              <rect x="378" y="174" width="36" height="11" fill="#581c87" />
              <rect x="544" y="182" width="20" height="122" fill="#2e1042" />
              <rect x="536" y="174" width="36" height="11" fill="#581c87" />
              <path d="M352 292 L598 292 L572 320 L378 320 Z" fill="#3b0f47" />
              <path d="M0 286 Q320 264 640 290 L640 360 L0 360 Z" fill="#140921" opacity="0.92" />
            </g>
          )}
        </svg>
      )}

      {/* Atmospheric Accent Glow + Balanced Contrast Scrim so both Artwork & Text shine */}
      <div
        className="absolute -right-10 -top-10 h-36 w-36 rounded-full blur-2xl opacity-35"
        style={{ backgroundColor: accentColor }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/78 via-slate-950/28 to-slate-950/90" />
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/72 via-slate-950/20 to-transparent" />
    </div>
  );
};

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
            {/* Left 7 cols: 2x2 Independent Anime Hunting Regions with Rich Scenic Thumbnails */}
            <div className="col-span-7 grid grid-cols-2 grid-rows-2 gap-3.5 min-h-0">
              {REGIONS.map((region, idx) => {
                const isSelected = idx === focusedRegionIndex;
                const elMeta = ELEMENT_META[region.element];
                const rMonsters = getMonstersByRegion(region.id);
                const rCaptured = rMonsters.filter((m) => Boolean(save.captured[m.id])).length;
                const pct = Math.round((rCaptured / Math.max(1, rMonsters.length)) * 100);
                // Featured representative guardian of this region (prefer captured starter/boss or starter silhouette)
                const featuredMonster =
                  rMonsters.find((m) => Boolean(save.captured[m.id])) ?? rMonsters[0];
                const featuredCaptured = featuredMonster
                  ? Boolean(save.captured[featuredMonster.id])
                  : false;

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
                    className={`group clip-angled relative flex flex-col justify-between p-4 xl:p-5 text-left transition-all duration-150 cursor-pointer overflow-hidden border ${
                      isSelected
                        ? 'bg-slate-900 scale-[1.015] z-10'
                        : 'bg-slate-950/90 hover:bg-slate-900 border-slate-700/70'
                    }`}
                  >
                    {/* Full-bleed Scenic Region Artwork (Drive / Local Image with Anime SVG Fallback) */}
                    <RegionCardArtwork
                      bgKey={region.bgKey}
                      regionId={region.id}
                      accentColor={region.accentColor}
                      selected={isSelected}
                    />

                    {/* Subtle Featured Native Monster Emblem on Right-Center */}
                    {featuredMonster && (
                      <div className="pointer-events-none absolute right-3 bottom-12 z-10 opacity-90 transition-transform duration-300 group-hover:scale-110">
                        <MonsterArtwork
                          monster={featuredMonster}
                          evolved={Boolean(save.captured[featuredMonster.id]?.evolved)}
                          silhouette={!featuredCaptured}
                          showAura={featuredCaptured}
                          className="h-20 w-20 xl:h-24 xl:w-24 drop-shadow-[0_8px_16px_rgba(2,6,23,0.85)]"
                        />
                      </div>
                    )}

                    <div className="relative z-10 space-y-1.5 pr-16">
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span
                          className="drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]"
                          style={{ color: region.accentColor }}
                        >
                          {region.elementLabel}
                        </span>
                        <span className="text-slate-200/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] whitespace-nowrap">
                          {rMonsters.length} Tinh Linh bản địa
                        </span>
                      </div>
                      <h2 className="font-display text-xl xl:text-2xl font-extrabold text-white leading-snug drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                        {region.name}
                      </h2>
                      <p className="text-xs xl:text-sm text-slate-100/90 line-clamp-2 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                        {region.subtitle}
                      </p>
                    </div>

                    <div className="relative z-10 mt-2 space-y-1.5">
                      <div className="flex items-center justify-between text-xs xl:text-sm">
                        <span className="text-slate-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                          Đã bắt:{' '}
                          <strong className="tabular-nums text-white">
                            {rCaptured}/{rMonsters.length}
                          </strong>
                        </span>
                        <span
                          className="font-display font-bold tabular-nums drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]"
                          style={{ color: elMeta.color }}
                        >
                          {pct}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-950/85 border border-white/10">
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

            {/* Right 5 cols: Detailed Region Preview & Native Monster Roster (all 9 species) */}
            <div className="col-span-5 anime-glass clip-angled flex flex-col justify-between p-4 xl:p-5 min-h-0">
              <div className="flex flex-1 flex-col gap-3 min-h-0">
                {/* Region Scenic Banner Header */}
                <div className="relative shrink-0 overflow-hidden rounded-xl border border-slate-700/70 px-4 py-3">
                  <RegionCardArtwork
                    bgKey={activeRegion.bgKey}
                    regionId={activeRegion.id}
                    accentColor={activeRegion.accentColor}
                    selected
                  />
                  <div className="relative z-10 space-y-1">
                    <div className="flex items-center gap-2 text-xs xl:text-sm font-bold">
                      <span style={{ color: activeRegion.accentColor }}>
                        {activeRegion.elementLabel}
                      </span>
                      <span aria-hidden="true" className="text-slate-400">
                        ·
                      </span>
                      <span className="text-slate-100 truncate">
                        {save.activeSelection.className}
                      </span>
                      <span aria-hidden="true" className="text-slate-400">
                        ·
                      </span>
                      <span className="tabular-nums text-amber-300 shrink-0">
                        {activePoolCount} câu
                      </span>
                    </div>
                    <h2 className="font-display text-xl xl:text-2xl font-black text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                      {activeRegion.name}
                    </h2>
                    <p className="text-xs leading-relaxed text-slate-100/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                      {activeRegion.description}
                    </p>
                  </div>
                </div>

                {/* Native Monsters Showcase (Scroll-safe for all 9 species) */}
                <div className="flex flex-1 flex-col gap-2 min-h-0">
                  <div className="flex shrink-0 items-center justify-between text-xs xl:text-sm font-semibold text-slate-300">
                    <span>Tinh Linh cư ngụ tại bản đồ này</span>
                    <span className="tabular-nums text-sky-300">
                      Thu phục {activeCaptured}/{activeMonsters.length}
                    </span>
                  </div>

                  <div className="grid flex-1 min-h-0 grid-cols-3 gap-2 overflow-y-auto pr-1 content-start">
                    {activeMonsters.map((m) => {
                      const rec = save.captured[m.id];
                      const isCaught = Boolean(rec);
                      return (
                        <div
                          key={m.id}
                          className="flex flex-col items-center rounded-xl bg-slate-950/70 border border-slate-700/50 p-2 text-center"
                        >
                          <MonsterArtwork
                            monster={m}
                            evolved={Boolean(rec?.evolved)}
                            silhouette={!isCaught}
                            showAura={isCaught}
                            className="h-14 w-14 xl:h-16 xl:w-16"
                          />
                          <div className="mt-1 w-full truncate text-xs font-bold text-white">
                            {isCaught ? (rec?.evolved ? m.evolvedName : m.name) : '???'}
                          </div>
                          <div className="mt-0.5 flex items-center justify-center gap-1 text-[10px] xl:text-[11px] text-slate-400">
                            {m.rarity === 'legendary' && (
                              <Shield className="h-3 w-3 text-amber-400 shrink-0" />
                            )}
                            {m.rarity === 'rare' && (
                              <Sparkles className="h-3 w-3 text-sky-400 shrink-0" />
                            )}
                            <span className="truncate">
                              {m.rarity === 'legendary'
                                ? 'Boss · Cấp 3'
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

              <div className="pt-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playSfx('click');
                    onSelectRegion(activeRegion.id);
                  }}
                  style={{ backgroundColor: activeRegion.accentColor }}
                  className="tv-focusable clip-angled-sm flex w-full items-center justify-center gap-2 px-6 py-3 text-lg font-extrabold text-slate-950 transition-transform duration-150 hover:brightness-110 active:scale-[0.99] whitespace-nowrap cursor-pointer"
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
