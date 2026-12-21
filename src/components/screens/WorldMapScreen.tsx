import React, { useEffect, useId, useMemo, useState } from 'react';
import { ChevronRight, Crown, Shield, Sparkles } from 'lucide-react';
import { getMonstersByRegion } from '../../data/monsters';
import { filterQuestionsBySelection, getSelectionKey } from '../../data/questions';
import { REGIONS } from '../../data/regions';
import { audioEngine } from '../../services/audioEngine';
import {
  BackgroundAssetKey,
  driveAssetStore,
  useDriveAssetsVersion,
} from '../../services/driveAssetStore';
import { imagePreloader } from '../../services/imagePreloader';
import { isRawImageLoaded } from '../../services/transparentSpriteCache';
import { ActiveTestSelection, BattleStageLaunch, DriveSyncStatus, ELEMENT_META, RegionId, SaveData } from '../../types/game';
import { MonsterArtwork } from '../art/MonsterArtwork';
import { StageBackdrop } from '../art/StageBackdrop';
import { ActiveTestFilterBar } from '../common/ActiveTestSelector';
import { UtilityControls } from '../common/UtilityControls';
import { buildRegionStages, StageSelectModal } from '../world/StageSelectModal';

interface WorldMapScreenProps {
  save: SaveData;
  driveStatus?: DriveSyncStatus;
  progressVersion: number;
  focusedRegionIndex: number;
  onFocusRegionChange: (idx: number) => void;
  onLaunchStage: (launch: BattleStageLaunch) => void;
  onChangeActiveSelection: (next: ActiveTestSelection) => void;
  onToggleQuestionOrder: () => void;
  onResetProgress: () => void;
  onBack: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
}

/**
 * Ảnh đại diện phong cảnh cho từng vùng đất (6 vùng):
 * - Ưu tiên ảnh từ Google Drive -> /assets/maps/map_*.png -> /assets/backgrounds/bg_*.jpg -> Ảnh Anime mặc định tích hợp sẵn.
 * - Nếu tất cả ảnh lỗi, tự hiển thị tranh minh họa phong cảnh Anime SVG sắc nét riêng cho từng vùng.
 */
const RegionCardArtwork: React.FC<{
  bgKey: BackgroundAssetKey;
  regionId: RegionId;
  accentColor: string;
  selected: boolean;
  isBanner?: boolean;
}> = ({ bgKey, regionId, accentColor, selected, isBanner = false }) => {
  const uid = useId().replace(/:/g, '');
  const skyId = `regSky_${regionId}_${uid}`;
  const sunId = `regSun_${regionId}_${uid}`;
  const driveAssetsVersion = useDriveAssetsVersion();
  const candidates = useMemo(() => {
    void driveAssetsVersion;
    return driveAssetStore.getBackgroundCandidates(bgKey, 'card');
  }, [bgKey, driveAssetsVersion]);
  const bundledDefault = driveAssetStore.getBundledDefaultBackground(bgKey);
  const candidatesKey = `${driveAssetsVersion}:${candidates.join('|')}`;
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(() => {
    const first = candidates[0];
    return first && isRawImageLoaded(first) ? first : null;
  });

  useEffect(() => {
    setCandidateIdx(0);
    const first = candidates[0];
    setLoadedUrl(first && isRawImageLoaded(first) ? first : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidatesKey]);

  const activeSrc = candidates[candidateIdx];
  const showFallbackSvg = !activeSrc && !bundledDefault;
  const isActiveLoaded =
    Boolean(activeSrc) &&
    (loadedUrl === activeSrc || activeSrc === bundledDefault || isRawImageLoaded(activeSrc));

  const imgMotionClass = isBanner
    ? 'scale-105'
    : selected
      ? 'scale-[1.06]'
      : 'group-hover:scale-[1.06]';

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {!showFallbackSvg ? (
        <>
          {/* Instant 0ms bundled Anime region image underneath while Drive custom map fades in */}
          {bundledDefault && activeSrc !== bundledDefault && (
            <img
              src={bundledDefault}
              alt=""
              className={`absolute inset-0 h-full w-full object-cover object-center transition-transform duration-300 ease-out ${imgMotionClass} ${
                isBanner ? 'opacity-85' : 'opacity-100'
              }`}
            />
          )}
          {activeSrc && (
            <img
              src={activeSrc}
              alt=""
              referrerPolicy="no-referrer"
              decoding="async"
              onLoad={() => setLoadedUrl(activeSrc)}
              onError={() => setCandidateIdx((i) => i + 1)}
              className={`absolute inset-0 h-full w-full object-cover object-center transition-all duration-300 ease-out ${imgMotionClass} ${
                isActiveLoaded ? (isBanner ? 'opacity-85' : 'opacity-100') : 'opacity-0'
              }`}
            />
          )}
        </>
      ) : (
        <svg
          viewBox="0 0 640 360"
          preserveAspectRatio="xMidYMid slice"
          className={`h-full w-full transition-transform duration-300 ease-out ${
            isBanner
              ? 'scale-105'
              : selected
                ? 'scale-[1.06]'
                : 'group-hover:scale-[1.06]'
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
                  <stop offset="0%" stopColor="#86efac" stopOpacity="0.85" />
                  <stop offset="55%" stopColor="#22c55e" stopOpacity="0.3" />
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
                  <stop offset="52%" stopColor="#4c1d6e" />
                  <stop offset="100%" stopColor="#11081f" />
                </linearGradient>
                <radialGradient id={sunId} cx="74%" cy="30%" r="44%">
                  <stop offset="0%" stopColor="#e9d5ff" stopOpacity="0.85" />
                  <stop offset="48%" stopColor="#a855f7" stopOpacity="0.38" />
                  <stop offset="100%" stopColor="#581c87" stopOpacity="0" />
                </radialGradient>
              </>
            )}
            {regionId === 'volcano' && (
              <>
                <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2e0a07" />
                  <stop offset="52%" stopColor="#7c2d12" />
                  <stop offset="100%" stopColor="#170705" />
                </linearGradient>
                <radialGradient id={sunId} cx="70%" cy="28%" r="46%">
                  <stop offset="0%" stopColor="#fde047" stopOpacity="0.85" />
                  <stop offset="45%" stopColor="#f97316" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#7c2d12" stopOpacity="0" />
                </radialGradient>
              </>
            )}
            {regionId === 'ocean' && (
              <>
                <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#083358" />
                  <stop offset="52%" stopColor="#0369a1" />
                  <stop offset="100%" stopColor="#05172e" />
                </linearGradient>
                <radialGradient id={sunId} cx="50%" cy="14%" r="54%">
                  <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.85" />
                  <stop offset="48%" stopColor="#0ea5e9" stopOpacity="0.38" />
                  <stop offset="100%" stopColor="#082f49" stopOpacity="0" />
                </radialGradient>
              </>
            )}
          </defs>

          {regionId === 'forest' && (
            <g>
              <rect width="640" height="360" fill={`url(#${skyId})`} />
              <rect width="640" height="360" fill={`url(#${sunId})`} />
              <path d="M0 245 Q130 165 280 220 T640 195 L640 360 L0 360 Z" fill="#064e3b" opacity="0.82" />
              <path d="M0 282 Q190 218 390 265 T640 250 L640 360 L0 360 Z" fill="#043429" />
              <path d="M465 315 L485 160 L515 315 Z" fill="#052e23" />
              <circle cx="490" cy="148" r="72" fill="#22c55e" opacity="0.35" />
              <circle cx="452" cy="176" r="46" fill="#4ade80" opacity="0.28" />
              <circle cx="536" cy="178" r="42" fill="#16a34a" opacity="0.34" />
              <circle cx="380" cy="130" r="3" fill="#a7f3d0" />
              <circle cx="430" cy="195" r="2.5" fill="#6ee7b7" />
              <circle cx="545" cy="120" r="3.5" fill="#d1fae5" />
            </g>
          )}

          {regionId === 'cyber' && (
            <g>
              <rect width="640" height="360" fill={`url(#${skyId})`} />
              <rect width="640" height="360" fill={`url(#${sunId})`} />
              <rect x="110" y="135" width="46" height="168" fill="#1e1b4b" />
              <rect x="172" y="96" width="54" height="207" fill="#312e81" />
              <rect x="330" y="128" width="44" height="175" fill="#1e1b4b" />
              <rect x="385" y="88" width="54" height="215" fill="#312e81" />
              <rect x="452" y="112" width="46" height="191" fill="#1e1b4b" />
              <rect x="512" y="68" width="58" height="235" fill="#3b0764" />
              <rect x="396" y="106" width="8" height="72" fill="#fde047" opacity="0.78" />
              <rect x="526" y="88" width="10" height="86" fill="#eab308" opacity="0.82" />
              <polyline
                points="488,52 462,110 486,118 446,184"
                fill="none"
                stroke="#fde047"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path d="M0 258 L640 258 L640 360 L0 360 Z" fill="#0d0a24" opacity="0.92" />
              <line x1="0" y1="258" x2="640" y2="258" stroke="#c084fc" strokeWidth="2" opacity="0.85" />
            </g>
          )}

          {regionId === 'glacier' && (
            <g>
              <rect width="640" height="360" fill={`url(#${skyId})`} />
              <rect width="640" height="360" fill={`url(#${sunId})`} />
              <path d="M0 105 Q170 42 350 96 T640 68 L640 132 Q450 96 290 138 T0 152 Z" fill="#38bdf8" opacity="0.28" />
              <polygon points="180,305 345,126 510,305" fill="#0e3b6e" />
              <polygon points="345,126 392,188 308,192" fill="#e0f2fe" opacity="0.65" />
              <polygon points="390,305 522,94 640,285 640,305" fill="#134e8a" />
              <polygon points="522,94 562,162 486,166" fill="#bae6fd" opacity="0.72" />
              <path d="M0 282 Q320 250 640 284 L640 360 L0 360 Z" fill="#081e3b" />
            </g>
          )}

          {regionId === 'temple' && (
            <g>
              <rect width="640" height="360" fill={`url(#${skyId})`} />
              <rect width="640" height="360" fill={`url(#${sunId})`} />
              <circle cx="320" cy="156" r="76" fill="none" stroke="#c084fc" strokeWidth="2.8" opacity="0.78" />
              <circle cx="320" cy="156" r="108" fill="none" stroke="#fde047" strokeWidth="2" strokeDasharray="12 10" opacity="0.7" />
              <rect x="230" y="182" width="20" height="122" fill="#2e1042" />
              <rect x="390" y="182" width="20" height="122" fill="#2e1042" />
              <path d="M196 292 L444 292 L418 320 L222 320 Z" fill="#3b0f47" />
              <path d="M0 286 Q320 264 640 290 L640 360 L0 360 Z" fill="#140921" opacity="0.92" />
            </g>
          )}

          {regionId === 'volcano' && (
            <g>
              <rect width="640" height="360" fill={`url(#${skyId})`} />
              <rect width="640" height="360" fill={`url(#${sunId})`} />
              <polygon points="40,310 210,115 390,310" fill="#2b0c08" />
              <polygon points="184,148 210,115 238,152 214,174 196,162" fill="#f97316" opacity="0.88" />
              <polygon points="290,315 470,92 640,305 640,315" fill="#1f0805" />
              <path d="M468 96 Q442 188 398 286" fill="none" stroke="#fb923c" strokeWidth="10" opacity="0.85" />
              <path d="M0 280 Q240 252 460 284 T640 272 L640 360 L0 360 Z" fill="#160604" />
              <path d="M110 306 Q320 284 540 318" fill="none" stroke="#f97316" strokeWidth="7" opacity="0.8" />
              <circle cx="240" cy="94" r="3" fill="#fde047" />
              <circle cx="430" cy="72" r="3.5" fill="#fdba74" />
              <circle cx="520" cy="118" r="2.5" fill="#fde047" />
            </g>
          )}

          {regionId === 'ocean' && (
            <g>
              <rect width="640" height="360" fill={`url(#${skyId})`} />
              <rect width="640" height="360" fill={`url(#${sunId})`} />
              <polygon points="200,0 290,0 380,320 230,320" fill="#7dd3fc" opacity="0.16" />
              <polygon points="360,0 440,0 530,320 390,320" fill="#bae6fd" opacity="0.14" />
              <path d="M210 296 L210 176 Q320 96 430 176 L430 296" fill="none" stroke="#7dd3fc" strokeWidth="10" opacity="0.55" />
              <path d="M0 286 Q180 246 360 282 T640 268 L640 360 L0 360 Z" fill="#06203d" />
              <circle cx="145" cy="160" r="8" fill="#bae6fd" opacity="0.45" />
              <circle cx="496" cy="138" r="10" fill="#bae6fd" opacity="0.42" />
              <circle cx="524" cy="186" r="5" fill="#e0f2fe" opacity="0.5" />
            </g>
          )}
        </svg>
      )}

      {/* Subtle accent glow + balanced scrim */}
      <div
        className="absolute -right-8 -top-8 h-28 w-28 rounded-full blur-2xl opacity-30"
        style={{ backgroundColor: accentColor }}
      />
      {isBanner ? (
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/65 via-slate-950/35 to-slate-950/88" />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/25" />
      )}
    </div>
  );
};

export const WorldMapScreen: React.FC<WorldMapScreenProps> = ({
  save,
  driveStatus,
  progressVersion,
  focusedRegionIndex,
  onFocusRegionChange,
  onLaunchStage,
  onChangeActiveSelection,
  onToggleQuestionOrder,
  onResetProgress,
  onBack,
  isFullscreen,
  onToggleFullscreen,
  onToggleMute,
}) => {
  const [stageModalRegionId, setStageModalRegionId] = useState<RegionId | null>(null);
  const activeRegion = REGIONS[focusedRegionIndex] ?? REGIONS[0];
  const activeMonsters = getMonstersByRegion(activeRegion.id);
  const activeCaptured = activeMonsters.filter((m) => Boolean(save.captured[m.id])).length;

  useEffect(() => {
    imagePreloader.preloadRegion(activeRegion.id);
  }, [activeRegion.id]);

  useEffect(() => {
    if (!stageModalRegionId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setStageModalRegionId(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [stageModalRegionId]);

  const activePool = useMemo(
    () => filterQuestionsBySelection(save.questionBank, save.activeSelection),
    [save.questionBank, save.activeSelection]
  );
  const activePoolCount = activePool.length;
  const activeTestKey = getSelectionKey(save.activeSelection);

  const regionStageMeta = useMemo(() => {
    const map: Record<RegionId, { done: number; total: number; bossCleared: boolean }> = {} as Record<
      RegionId,
      { done: number; total: number; bossCleared: boolean }
    >;
    for (const r of REGIONS) {
      const stages = buildRegionStages(activePool, r.id, activeTestKey);
      const done = stages.filter((s) => Boolean(save.stageProgress?.[s.stageKey]?.completed)).length;
      const bossStage = stages.find((s) => s.isBossStage);
      const bossCleared = Boolean(bossStage && save.stageProgress?.[bossStage.stageKey]?.completed);
      map[r.id] = { done, total: stages.length, bossCleared };
    }
    return map;
  }, [activePool, activeTestKey, save.stageProgress]);

  const activeRegionStageInfo = regionStageMeta[activeRegion.id] ?? {
    done: 0,
    total: 0,
    bossCleared: false,
  };

  const stageModalRegion = stageModalRegionId
    ? REGIONS.find((r) => r.id === stageModalRegionId) ?? activeRegion
    : null;

  return (
    <div className="h-screen w-screen overflow-hidden">
      <StageBackdrop bgKey="world_map">
        <div className="tv-safe-zone flex h-full w-full flex-col gap-3">
          {/* Header */}
          <div className="flex items-center justify-between gap-6 shrink-0">
            <div>
              <h1 className="font-display text-2xl xl:text-3xl font-extrabold tracking-tight text-white">
                Bản Đồ Săn Thú & Bài Kiểm Tra Trọn Gói
              </h1>
              <p className="text-xs xl:text-sm text-slate-300 mt-0.5">
                Chọn Lớp → Bài kiểm tra bên dưới rồi vào bất kỳ 1 trong 6 vùng đất Anime (54 loài Tinh Linh) để săn thú xuyên suốt toàn đề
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

          {/* Compact 1-Row Seamless Test Selector */}
          <ActiveTestFilterBar
            questionBank={save.questionBank}
            selection={save.activeSelection}
            questionOrder={save.teaching.questionOrder}
            progressVersion={progressVersion}
            driveCatalog={driveStatus?.catalog}
            loadingExamId={driveStatus?.loadingExamId}
            onChangeSelection={onChangeActiveSelection}
            onToggleQuestionOrder={onToggleQuestionOrder}
            onResetProgress={onResetProgress}
          />

          {/* Main 16:9 World Atlas Split: Left 8 cols (3x2 Grid of 6 Regions) + Right 4 cols (Detail Roster) */}
          <div className="grid flex-1 grid-cols-12 gap-4 min-h-0">
            {/* Left 8 cols: 3 Columns x 2 Rows Grid (6 Regions, Zero-Scroll) */}
            <div className="col-span-8 grid grid-cols-3 grid-rows-2 gap-3 min-h-0">
              {REGIONS.map((region, idx) => {
                const isSelected = idx === focusedRegionIndex;
                const elMeta = ELEMENT_META[region.element];
                const rMonsters = getMonstersByRegion(region.id);
                const rCaptured = rMonsters.filter((m) => Boolean(save.captured[m.id])).length;
                const pct = Math.round((rCaptured / Math.max(1, rMonsters.length)) * 100);
                const stageInfo = regionStageMeta[region.id] ?? {
                  done: 0,
                  total: 0,
                  bossCleared: false,
                };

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
                      onFocusRegionChange(idx);
                      setStageModalRegionId(region.id);
                    }}
                    style={{
                      boxShadow: isSelected
                        ? `0 0 0 2.5px #f8fafc, 0 0 32px ${region.glowRgba}`
                        : `0 6px 20px rgba(2, 6, 23, 0.45)`,
                      borderColor: isSelected
                        ? region.accentColor
                        : stageInfo.bossCleared
                          ? 'rgba(250, 204, 21, 0.55)'
                          : undefined,
                    }}
                    className={`group clip-angled-sm relative flex flex-col text-left transition-all duration-200 cursor-pointer overflow-hidden border-2 min-h-0 ${
                      isSelected
                        ? 'bg-slate-900/95 scale-[1.018] z-10'
                        : 'bg-slate-950/90 hover:bg-slate-900 border-slate-700/70'
                    }`}
                  >
                    {/* Top 58%: Dedicated Wide Region Thumbnail Artwork with scale(1.06) hover zoom */}
                    <div className="relative h-[58%] w-full shrink-0 overflow-hidden bg-slate-950">
                      <RegionCardArtwork
                        bgKey={region.bgKey}
                        regionId={region.id}
                        accentColor={region.accentColor}
                        selected={isSelected}
                      />

                      {/* Top Overlay Row: Element Label + Boss Crown / Stage Progress */}
                      <div className="relative z-10 flex items-center justify-between gap-2 px-3 pt-2.5 text-[11px] xl:text-xs font-extrabold">
                        <span
                          className="rounded-md bg-slate-950/82 px-2 py-0.5 backdrop-blur-sm border border-white/15 whitespace-nowrap"
                          style={{ color: region.accentColor }}
                        >
                          {region.elementLabel}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {stageInfo.bossCleared && (
                            <span
                              title="Đã chinh phục Chặng Boss Đại Chiến!"
                              className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(250,204,21,0.85)]"
                            >
                              <Crown className="h-3.5 w-3.5" />
                            </span>
                          )}
                          <span className="rounded-md bg-slate-950/80 px-2 py-0.5 font-display tabular-nums text-white border border-white/15 whitespace-nowrap">
                            Chặng {stageInfo.done}/{stageInfo.total}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Bottom 42%: Clean Region Title, Subtitle & Dual Progress Indicator */}
                    <div className="flex flex-1 flex-col justify-between px-3.5 py-2 bg-slate-950/94 min-h-0">
                      <div className="min-w-0">
                        <div className="flex items-center justify-between gap-1.5">
                          <h2 className="font-display text-base xl:text-lg font-extrabold text-white leading-tight truncate">
                            {region.name}
                          </h2>
                          {stageInfo.bossCleared && (
                            <span className="text-[10px] font-black uppercase tracking-wide text-amber-300 shrink-0">
                              Hoàn tất Boss
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] xl:text-xs text-slate-300 truncate mt-0.5">
                          {region.subtitle}
                        </p>
                      </div>

                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between text-[11px] xl:text-xs tabular-nums">
                          <span className="text-slate-400">
                            Tinh Linh:{' '}
                            <strong className="text-white">
                              {rCaptured}/{rMonsters.length}
                            </strong>
                          </span>
                          <span
                            className="font-display font-bold"
                            style={{ color: elMeta.color }}
                          >
                            {pct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${pct}%`, backgroundColor: region.accentColor }}
                          />
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right 4 cols: Detailed Region Preview & Native Monster Roster (all 9 species) */}
            <div className="col-span-4 anime-glass clip-angled flex flex-col justify-between p-4 min-h-0">
              <div className="flex flex-1 flex-col gap-2.5 min-h-0">
                {/* Region Scenic Banner Header */}
                <div className="relative shrink-0 overflow-hidden rounded-xl border border-slate-700/70 px-3.5 py-3">
                  <RegionCardArtwork
                    bgKey={activeRegion.bgKey}
                    regionId={activeRegion.id}
                    accentColor={activeRegion.accentColor}
                    selected
                    isBanner
                  />
                  <div className="relative z-10 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold">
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
                    <h2 className="font-display text-lg xl:text-xl font-black text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                      {activeRegion.name}
                    </h2>
                    <p className="text-[11px] xl:text-xs leading-relaxed text-slate-100/90 line-clamp-2 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                      {activeRegion.description}
                    </p>
                    <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-bold">
                      <span className="text-emerald-300 tabular-nums">
                        Tiến độ chặng: {activeRegionStageInfo.done}/{activeRegionStageInfo.total} chặng xong
                      </span>
                      {activeRegionStageInfo.bossCleared && (
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <Crown className="h-3.5 w-3.5" />
                          <span>Đã hạ Boss</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Native Monsters Showcase (3x3 compact grid for all 9 species) */}
                <div className="flex flex-1 flex-col gap-1.5 min-h-0">
                  <div className="flex shrink-0 items-center justify-between text-xs font-semibold text-slate-300">
                    <span>Tinh Linh cư ngụ tại vùng này</span>
                    <span className="tabular-nums text-sky-300">
                      Thu phục {activeCaptured}/{activeMonsters.length}
                    </span>
                  </div>

                  <div className="grid flex-1 min-h-0 grid-cols-3 gap-1.5 overflow-y-auto pr-1 content-start">
                    {activeMonsters.map((m) => {
                      const rec = save.captured[m.id];
                      const isCaught = Boolean(rec);
                      return (
                        <div
                          key={m.id}
                          className="flex flex-col items-center rounded-xl bg-slate-950/70 border border-slate-700/50 p-1.5 text-center"
                        >
                          <MonsterArtwork
                            monster={m}
                            evolved={Boolean(rec?.evolved)}
                            silhouette={!isCaught}
                            showAura={isCaught}
                            size="thumb"
                            className="h-12 w-12 xl:h-14 xl:w-14"
                          />
                          <div className="mt-1 w-full truncate text-[11px] font-bold text-white">
                            {isCaught ? (rec?.evolved ? m.evolvedName : m.name) : '???'}
                          </div>
                          <div className="mt-0.5 flex items-center justify-center gap-0.5 text-[10px] text-slate-400">
                            {m.rarity === 'legendary' && (
                              <Shield className="h-2.5 w-2.5 text-amber-400 shrink-0" />
                            )}
                            {m.rarity === 'rare' && (
                              <Sparkles className="h-2.5 w-2.5 text-sky-400 shrink-0" />
                            )}
                            <span className="truncate">
                              {m.rarity === 'legendary'
                                ? 'Boss'
                                : m.rarity === 'rare'
                                  ? 'Hiếm'
                                  : 'Thường'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="pt-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playSfx('click');
                    setStageModalRegionId(activeRegion.id);
                  }}
                  style={{ backgroundColor: activeRegion.accentColor }}
                  className="tv-focusable clip-angled-sm flex w-full items-center justify-center gap-2 px-5 py-2.5 xl:py-3 text-base xl:text-lg font-extrabold text-slate-950 transition-transform duration-150 hover:brightness-110 active:scale-[0.99] whitespace-nowrap cursor-pointer"
                >
                  <span>Chọn Chặng &amp; Vào Trận</span>
                  <ChevronRight className="h-5 w-5" />
                  <span className="font-display text-xs xl:text-sm opacity-75">[Enter]</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {stageModalRegion && (
          <StageSelectModal
            region={stageModalRegion}
            save={save}
            activePool={activePool}
            onLaunchStage={(launch) => {
              setStageModalRegionId(null);
              onLaunchStage(launch);
            }}
            onClose={() => setStageModalRegionId(null)}
          />
        )}
      </StageBackdrop>
    </div>
  );
};
