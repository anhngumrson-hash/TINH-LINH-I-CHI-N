import React, { useEffect, useState } from 'react';
import { driveAssetStore, useDriveAssetsVersion } from '../../services/driveAssetStore';
import { BattlePhase, ELEMENT_META, Monster } from '../../types/game';
import { ScoreBreakdown } from '../../utils/scoringEngine';

export interface FloatingRewardItem {
  id: string;
  text: string;
  tone: 'gold' | 'combo' | 'score' | 'shield';
  offsetX: number;
  delayMs: number;
}

export interface FloatingScoreBreakdownPopup {
  id: number;
  breakdown: ScoreBreakdown;
  accentColor?: string;
  targetSide?: 'left' | 'team1' | 'team2' | 'center';
}

interface CircularTimerProps {
  timeLeft: number;
  maxTime: number;
  frozen: boolean;
  freezeLabel?: string;
  urgent: boolean;
  unlimited?: boolean;
}

export const CircularEnergyTimer: React.FC<CircularTimerProps> = ({
  timeLeft,
  maxTime,
  frozen,
  freezeLabel = 'ĐÓNG BĂNG',
  urgent,
  unlimited = false,
}) => {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const ratio = unlimited ? 1 : Math.max(0, Math.min(1, timeLeft / Math.max(1, maxTime)));
  const dashOffset = circumference * (1 - ratio);
  const isWarningAmber = !unlimited && !frozen && !urgent && timeLeft <= 10;

  const strokeColor = unlimited
    ? '#34d399'
    : frozen
      ? '#67e8f9'
      : urgent
        ? '#f43f5e'
        : isWarningAmber
          ? '#f59e0b'
          : '#38bdf8';

  return (
    <div
      className={`relative flex h-16 w-16 xl:h-[68px] xl:w-[68px] items-center justify-center shrink-0 rounded-full transition-transform ${
        !unlimited && urgent && !frozen ? 'animate-heartbeat' : ''
      }`}
      style={{
        boxShadow: unlimited
          ? '0 0 18px rgba(52, 211, 153, 0.45)'
          : frozen
            ? '0 0 26px rgba(103, 232, 249, 0.85), inset 0 0 14px rgba(165, 243, 252, 0.5)'
            : urgent
              ? '0 0 26px rgba(244, 63, 94, 0.85)'
              : isWarningAmber
                ? '0 0 22px rgba(245, 158, 11, 0.65)'
                : '0 0 16px rgba(56, 189, 248, 0.4)',
      }}
    >
      <svg className="h-full w-full -rotate-90" viewBox="0 0 64 64">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill={frozen ? 'rgba(8, 47, 73, 0.92)' : 'rgba(8, 13, 28, 0.90)'}
          stroke={frozen ? 'rgba(103, 232, 249, 0.45)' : 'rgba(148, 163, 184, 0.25)'}
          strokeWidth="5"
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{
            transition:
              'stroke-dashoffset 120ms cubic-bezier(0.25, 0.1, 0.25, 1), stroke 180ms cubic-bezier(0.0, 0.0, 0.2, 1)',
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={`font-display font-black tabular-nums leading-none ${
            unlimited
              ? 'text-2xl text-emerald-300'
              : frozen
                ? 'text-lg xl:text-xl text-cyan-200'
                : urgent
                  ? 'text-lg xl:text-xl text-rose-300 animate-pulse'
                  : isWarningAmber
                    ? 'text-lg xl:text-xl text-amber-300'
                    : 'text-lg xl:text-xl text-white'
          }`}
        >
          {unlimited ? '∞' : Math.ceil(timeLeft)}
        </span>
        <span
          className={`text-[8.5px] font-extrabold tracking-wider mt-0.5 text-center leading-none ${
            frozen ? 'text-cyan-200' : isWarningAmber ? 'text-amber-200' : 'text-slate-300'
          }`}
        >
          {unlimited ? 'TỰ DO' : frozen ? freezeLabel : 'GIÂY'}
        </span>
      </div>
    </div>
  );
};

interface BattleVfxLayerProps {
  phase: BattlePhase;
  monster: Monster;
  urgent: boolean;
  itemCutInText: string | null;
  showSlashFx: boolean;
  hitStopKey?: number;
  floatingRewards?: FloatingRewardItem[];
  scoreBreakdown?: FloatingScoreBreakdownPopup | null;
}

// Straight-Ahead curved firework particles with staggered delays & varied sizes (Principle 4 + 7 + 10)
const FIREWORK_SPARKS = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * Math.PI * 2 + (i % 3) * 0.08;
  const dist = 85 + (i % 4) * 44;
  return {
    id: i,
    tx: `${Math.round(Math.cos(angle) * dist)}px`,
    ty: `${Math.round(Math.sin(angle) * dist - 22)}px`,
    color: ['#fde047', '#34d399', '#38bdf8', '#f472b6', '#ffffff', '#fb923c'][i % 6],
    size: i % 3 === 0 ? 14 : i % 2 === 0 ? 10 : 7,
    isStar: i % 3 === 0,
    delay: `${(i % 5) * 40}ms`,
    dur: `${0.75 + (i % 4) * 0.12}s`,
  };
});

// Curved arc shatter shards when capture fails (Principle 7)
const SHATTER_SHARDS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2 + 0.15;
  const dist = 70 + (i % 3) * 42;
  return {
    id: i,
    tx: `${Math.round(Math.cos(angle) * dist)}px`,
    ty: `${Math.round(Math.sin(angle) * dist - 18)}px`,
    delay: `${(i % 4) * 28}ms`,
    size: i % 2 === 0 ? 12 : 8,
  };
});

const REWARD_TONE_CLASS: Record<FloatingRewardItem['tone'], string> = {
  gold: 'text-amber-300 drop-shadow-[0_3px_14px_rgba(251,191,36,0.9)]',
  combo: 'text-orange-400 drop-shadow-[0_3px_16px_rgba(249,115,22,0.95)]',
  score: 'text-sky-300 drop-shadow-[0_3px_14px_rgba(56,189,248,0.9)]',
  shield: 'text-yellow-200 drop-shadow-[0_3px_16px_rgba(250,204,21,0.95)]',
};

export const BattleVfxLayer: React.FC<BattleVfxLayerProps> = ({
  phase,
  monster,
  urgent,
  itemCutInText,
  showSlashFx,
  hitStopKey = 0,
  floatingRewards = [],
  scoreBreakdown = null,
}) => {
  const elMeta = ELEMENT_META[monster.element];
  const driveAssetsVersion = useDriveAssetsVersion();
  const cutInCandidates = driveAssetStore.getBossCutInCandidates(monster.regionId);
  const cutInKey = `${driveAssetsVersion}:${monster.regionId}:${cutInCandidates.join('|')}`;
  const [cutInIdx, setCutInIdx] = useState(0);

  useEffect(() => {
    setCutInIdx(0);
  }, [cutInKey]);

  const activeCutInSrc = cutInCandidates[cutInIdx];
  const showStagingDimmer =
    phase === 'ABSORB_ZOOM' || phase === 'SHAKE_3' || phase === 'CAPTURE_SUCCESS';

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {/* 0. Staging Focus Vignette (Principle 3: Direct classroom gaze to the focal event) */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: showStagingDimmer ? 1 : 0,
          background:
            'radial-gradient(circle at 50% 34%, transparent 22%, rgba(2, 6, 23, 0.56) 78%)',
        }}
      />

      {/* 1. Encounter Diagonal Flash + Anime Speedlines */}
      {phase === 'ENCOUNTER' && (
        <>
          <div className="animate-diagonal-flash absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/75 to-transparent" />
          <svg
            viewBox="0 0 1600 900"
            preserveAspectRatio="none"
            className="animate-speedlines absolute inset-0 h-full w-full"
          >
            {Array.from({ length: 28 }, (_, i) => {
              const angle = (i / 28) * Math.PI * 2;
              const x1 = 800 + Math.cos(angle) * 380;
              const y1 = 450 + Math.sin(angle) * 230;
              const x2 = 800 + Math.cos(angle) * 950;
              const y2 = 450 + Math.sin(angle) * 600;
              return (
                <line
                  key={i}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={elMeta.color}
                  strokeWidth={i % 3 === 0 ? 6 : 2.5}
                  opacity="0.7"
                />
              );
            })}
          </svg>
        </>
      )}

      {/* 2. Boss Cut-In Strip (1.2s · Principle 3 Staging with dark backdrop) */}
      {phase === 'BOSS_CUTIN' && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/78 backdrop-blur-[2px]">
          <div
            className="animate-boss-cutin clip-cutin relative flex w-full items-center justify-between px-16 py-8 border-y-4 overflow-hidden"
            style={{
              background: `linear-gradient(90deg, rgba(9,13,26,0.96) 0%, ${monster.primaryColor}cc 48%, rgba(9,13,26,0.96) 100%)`,
              borderColor: '#fde047',
            }}
          >
            {activeCutInSrc && (
              <img
                src={activeCutInSrc}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setCutInIdx((i) => i + 1)}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-50"
              />
            )}
            <div className="relative z-10 space-y-1">
              <div className="font-display text-sm font-black tracking-[0.28em] text-amber-200 drop-shadow">
                CẢNH BÁO · BOSS HUYỀN THOẠI XUẤT HIỆN
              </div>
              <div className="font-display text-4xl xl:text-6xl font-black text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)]">
                {monster.name}
              </div>
              <div className="text-lg font-bold text-amber-200 drop-shadow">
                {monster.title} · Khiên Năng Lượng {monster.shieldLayers} Lớp
              </div>
            </div>
            {!activeCutInSrc && (
              <svg viewBox="0 0 260 90" className="relative z-10 h-24 w-64 shrink-0">
                <path
                  d="M18 28 L108 42 L94 68 Q46 72 18 46 Z"
                  fill="#090d1a"
                  stroke="#fde047"
                  strokeWidth="3"
                />
                <ellipse cx="64" cy="48" rx="18" ry="12" fill={monster.eyeColor} />
                <circle cx="58" cy="44" r="5" fill="#ffffff" />
                <path
                  d="M242 28 L152 42 L166 68 Q214 72 242 46 Z"
                  fill="#090d1a"
                  stroke="#fde047"
                  strokeWidth="3"
                />
                <ellipse cx="196" cy="48" rx="18" ry="12" fill={monster.eyeColor} />
                <circle cx="190" cy="44" r="5" fill="#ffffff" />
              </svg>
            )}
          </div>
        </div>
      )}

      {/* 3. Item Activation Fast Cut-In (0.55s) */}
      {itemCutInText && (
        <div className="absolute inset-x-0 top-[24%] flex justify-center">
          <div className="animate-item-cutin clip-angled bg-gradient-to-r from-sky-500 via-indigo-500 to-amber-400 px-12 py-3.5 shadow-[0_0_40px_rgba(56,189,248,0.75)]">
            <span className="font-display text-2xl xl:text-3xl font-black tracking-wide text-slate-950">
              KÍCH HOẠT: {itemCutInText}
            </span>
          </div>
        </div>
      )}

      {/* 4. Urgent < 5s Neon Crimson Screen Edge Pulse */}
      {urgent && phase === 'QUESTION' && (
        <div
          className="animate-urgent-edge absolute inset-0"
          style={{
            boxShadow:
              'inset 0 0 70px rgba(244, 63, 94, 0.85), inset 0 0 18px rgba(244, 63, 94, 0.95)',
          }}
        />
      )}

      {/* 5. Beat 3: High-Contrast ~75ms Impact Frame + Expanding Impact Ring (Hit-Stop Exaggeration) */}
      {phase === 'IMPACT' && (
        <>
          <div className="animate-impact-frame absolute inset-0 bg-gradient-to-tr from-sky-200 via-white to-amber-100" />
          <div className="absolute left-1/2 top-[31%] -translate-x-1/2 -translate-y-1/2">
            <div className="animate-impact-ring h-48 w-48 rounded-full border-[6px] border-white shadow-[0_0_45px_#ffffff]" />
          </div>
        </>
      )}

      {/* 5b. 60ms Dramatic Combo >= 3 / Shield Break Hit-Stop Flash + Radial Shockwave */}
      {hitStopKey > 0 && (
        <div key={`hitstop-${hitStopKey}`} className="pointer-events-none absolute inset-0 z-40">
          <div className="animate-hit-stop absolute inset-0 bg-gradient-to-tr from-amber-200/75 via-white/85 to-sky-200/75" />
          <div className="absolute left-[68%] top-[34%] -translate-x-1/2 -translate-y-1/2">
            <div className="animate-shockwave h-44 w-44 rounded-full border-[5px] border-amber-300 shadow-[0_0_50px_rgba(251,191,36,0.9)]" />
          </div>
        </div>
      )}

      {/* 6. Shield Shatter Burst + Hit Flash */}
      {phase === 'SHIELD_BREAK' && (
        <>
          <div className="animate-impact-frame absolute inset-0 bg-gradient-to-tr from-amber-200/80 via-white/85 to-yellow-100/80" />
          <div className="absolute inset-0 flex items-center justify-center pb-[26vh]">
            <div className="animate-shield-shatter h-64 w-64 rounded-full border-[6px] border-amber-300 bg-amber-400/20 shadow-[0_0_60px_rgba(250,204,21,0.85)]" />
          </div>
        </>
      )}

      {/* 7. 50/50 Slash Effect */}
      {showSlashFx && (
        <div className="absolute inset-x-0 bottom-[16%] flex justify-center">
          <div className="animate-slash-cut h-2 w-3/4 rounded-full bg-gradient-to-r from-transparent via-amber-300 to-transparent shadow-[0_0_24px_#fde047]" />
        </div>
      )}

      {/* 8. Orb Shatter Curved Arc Shards on Fail */}
      {phase === 'ORB_SHATTER' && (
        <div className="absolute left-1/2 top-[31%] -translate-x-1/2 -translate-y-1/2">
          {SHATTER_SHARDS.map((s) => (
            <span
              key={s.id}
              className="absolute block rounded-sm bg-gradient-to-br from-rose-300 to-rose-500 shadow-[0_0_12px_#fb7185]"
              style={
                {
                  width: s.size,
                  height: s.size,
                  '--tx': s.tx,
                  '--ty': s.ty,
                  animation: `shardArcOut 0.58s cubic-bezier(0.0, 0.0, 0.2, 1) ${s.delay} forwards`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* 9. Beat 6: Capture Success Staggered Star & Spark Fireworks (Joy & Delight) */}
      {phase === 'CAPTURE_SUCCESS' && (
        <div className="absolute left-1/2 top-[30%] -translate-x-1/2 -translate-y-1/2">
          {FIREWORK_SPARKS.map((sp) => (
            <span
              key={sp.id}
              className={`absolute block ${sp.isStar ? 'rotate-45 rounded-[2px]' : 'rounded-full'}`}
              style={
                {
                  width: sp.size,
                  height: sp.size,
                  backgroundColor: sp.color,
                  boxShadow: `0 0 18px ${sp.color}`,
                  '--tx': sp.tx,
                  '--ty': sp.ty,
                  animation: `fireworkBurst ${sp.dur} cubic-bezier(0.34, 1.56, 0.64, 1) ${sp.delay} forwards`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* 10. Floating Elastic Rewards (+Gold, +EXP, Combo xN!) (Principle 8 Secondary Action) */}
      {floatingRewards.length > 0 && (
        <div className="absolute left-1/2 top-[28%] -translate-x-1/2 z-40">
          {floatingRewards.map((item) => (
            <div
              key={item.id}
              className="absolute whitespace-nowrap -translate-x-1/2"
              style={{ left: `${item.offsetX}px` }}
            >
              <span
                className={`animate-floating-reward inline-block font-display text-2xl xl:text-3xl font-black tracking-wide tabular-nums ${REWARD_TONE_CLASS[item.tone]}`}
                style={{ '--float-delay': `${item.delayMs}ms` } as React.CSSProperties}
              >
                {item.text}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* 11. Curved Score Breakdown Flying from Monster Pedestal -> Active Team Scoreboard */}
      {scoreBreakdown && (
        <div
          key={scoreBreakdown.id}
          className="animate-curved-score-fly absolute left-[64%] top-[28%] z-50 -translate-x-1/2 flex flex-col items-center gap-1.5"
          style={
            {
              '--fly-tx':
                scoreBreakdown.targetSide === 'team1'
                  ? '-46vw'
                  : scoreBreakdown.targetSide === 'team2'
                    ? '-30vw'
                    : scoreBreakdown.targetSide === 'left'
                      ? '-42vw'
                      : '-14vw',
            } as React.CSSProperties
          }
        >
          <div
            className={`font-display text-3xl xl:text-5xl font-black tracking-tight tabular-nums whitespace-nowrap ${
              scoreBreakdown.breakdown.isPenalty
                ? 'text-rose-400 drop-shadow-[0_4px_20px_rgba(244,63,94,0.95)]'
                : 'text-amber-300 drop-shadow-[0_4px_22px_rgba(250,204,21,0.95)]'
            }`}
            style={
              !scoreBreakdown.breakdown.isPenalty && scoreBreakdown.accentColor
                ? { textShadow: `0 0 24px ${scoreBreakdown.accentColor}` }
                : undefined
            }
          >
            {scoreBreakdown.breakdown.totalPoints > 0
              ? `+${scoreBreakdown.breakdown.totalPoints} ĐIỂM`
              : `${scoreBreakdown.breakdown.totalPoints} ĐIỂM`}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-[520px]">
            {scoreBreakdown.breakdown.chips.map((chip, idx) => (
              <span
                key={idx}
                className={`rounded-md border px-2.5 py-1 text-xs xl:text-sm font-extrabold backdrop-blur-md whitespace-nowrap shadow-lg ${
                  chip.tone === 'penalty'
                    ? 'bg-rose-950/90 border-rose-400/80 text-rose-200'
                    : chip.tone === 'speed'
                      ? 'bg-sky-950/90 border-sky-300/80 text-sky-200'
                      : chip.tone === 'combo'
                        ? 'bg-orange-950/90 border-orange-300/80 text-orange-200'
                        : 'bg-slate-950/90 border-amber-300/80 text-amber-200'
                }`}
              >
                {chip.label}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
