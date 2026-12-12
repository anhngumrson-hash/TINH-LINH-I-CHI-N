import React, { useEffect, useState } from 'react';
import { driveAssetStore, useDriveAssetsVersion } from '../../services/driveAssetStore';
import { BattlePhase, ELEMENT_META, ElementType, Monster } from '../../types/game';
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

export interface ElementalCounterInfo {
  attackElement: ElementType;
  defenderElement: ElementType;
  isCounter: boolean;
  headline: string;
  matchupLabel: string;
  primaryColor: string;
  accentColor: string;
  glowRgba: string;
}

export const PRIMARY_COUNTER_ELEMENT: Record<ElementType, ElementType> = {
  fire: 'water',
  water: 'electric',
  grass: 'fire',
  ice: 'fire',
  electric: 'grass',
  cosmic: 'ice',
};

const ELEMENT_COUNTER_TARGETS: Record<ElementType, ElementType[]> = {
  fire: ['grass', 'ice'],
  water: ['fire'],
  electric: ['water', 'ice'],
  grass: ['water', 'electric'],
  ice: ['grass', 'cosmic'],
  cosmic: ['fire', 'electric'],
};

export const ELEMENT_VFX_PALETTE: Record<
  ElementType,
  { primary: string; accent: string; dark: string; glow: string; attackName: string }
> = {
  fire: {
    primary: '#f97316',
    accent: '#fef08a',
    dark: '#dc2626',
    glow: 'rgba(249, 115, 22, 0.92)',
    attackName: 'Hỏa Trảm Phân Hạch',
  },
  water: {
    primary: '#0ea5e9',
    accent: '#e0f2fe',
    dark: '#0369a1',
    glow: 'rgba(56, 189, 248, 0.92)',
    attackName: 'Thủy Nhận Xuyên Giáp',
  },
  electric: {
    primary: '#facc15',
    accent: '#fef9c3',
    dark: '#a855f7',
    glow: 'rgba(250, 204, 21, 0.92)',
    attackName: 'Lôi Thương Nguyên Tử',
  },
  grass: {
    primary: '#10b981',
    accent: '#a7f3d0',
    dark: '#047857',
    glow: 'rgba(16, 185, 129, 0.92)',
    attackName: 'Phi Diệp Đoạn Không',
  },
  ice: {
    primary: '#38bdf8',
    accent: '#f0f9ff',
    dark: '#0284c7',
    glow: 'rgba(103, 232, 249, 0.95)',
    attackName: 'Hàn Tinh Băng Kiếm',
  },
  cosmic: {
    primary: '#a855f7',
    accent: '#f5d0fe',
    dark: '#ec4899',
    glow: 'rgba(192, 132, 252, 0.92)',
    attackName: 'Tinh Không Lượng Tử',
  },
};

export function isElementCounter(attacker: ElementType, defender: ElementType): boolean {
  return ELEMENT_COUNTER_TARGETS[attacker].includes(defender);
}

export function getElementCounterInfo(
  attackElement: ElementType,
  defenderElement: ElementType
): ElementalCounterInfo {
  const isCounter = isElementCounter(attackElement, defenderElement);
  const pal = ELEMENT_VFX_PALETTE[attackElement];
  const atkLabel = ELEMENT_META[attackElement].label.replace(/^Hệ\s+/i, '');
  const defLabel = ELEMENT_META[defenderElement].label.replace(/^Hệ\s+/i, '');
  return {
    attackElement,
    defenderElement,
    isCounter,
    headline: isCounter ? 'KHẮC CHẾ NGUYÊN TỬ!' : 'ĐÒN NGUYÊN TỐ!',
    matchupLabel: isCounter
      ? `${atkLabel} khắc ${defLabel} · ${pal.attackName}`
      : pal.attackName,
    primaryColor: pal.primary,
    accentColor: pal.accent,
    glowRgba: pal.glow,
  };
}

interface BattleVfxLayerProps {
  phase: BattlePhase;
  monster: Monster;
  attackElement?: ElementType;
  isCounterAttack?: boolean;
  counterMatchupLabel?: string;
  hasPassage?: boolean;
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

// Pre-computed Fire (Hệ Hỏa) attack particles: 32 glowing embers + 10 radial flame petals
const FIRE_ATTACK_EMBERS = Array.from({ length: 32 }, (_, i) => {
  const angle = (i / 32) * Math.PI * 2 + (i % 4) * 0.11;
  const dist = 72 + (i % 5) * 42;
  const palette = ['#ffffff', '#fef08a', '#facc15', '#fb923c', '#f97316', '#ef4444'];
  return {
    id: i,
    tx: `${Math.round(Math.cos(angle) * dist)}px`,
    ty: `${Math.round(Math.sin(angle) * dist * 0.78 - 14)}px`,
    color: palette[i % palette.length],
    size: i % 4 === 0 ? 15 : i % 3 === 0 ? 11 : 7,
    isDiamond: i % 2 === 0,
    delay: `${(i % 6) * 26}ms`,
    dur: `${0.62 + (i % 4) * 0.12}s`,
  };
});

const FIRE_FLAME_PETALS = Array.from({ length: 10 }, (_, i) => ({
  id: i,
  angle: `${i * 36 + (i % 2 === 0 ? 0 : 12)}deg`,
  width: i % 2 === 0 ? 22 : 16,
  height: i % 2 === 0 ? 52 : 38,
  delay: `${(i % 4) * 32}ms`,
  dur: `${0.52 + (i % 3) * 0.1}s`,
}));

// Pre-computed Water (Hệ Thủy) attack particles: 28 ballistic droplets + 14 specular pearl bubbles
const WATER_ATTACK_DROPLETS = Array.from({ length: 28 }, (_, i) => {
  const angle = -Math.PI * 0.92 + (i / 27) * Math.PI * 1.84;
  const dist = 78 + (i % 5) * 38;
  const palette = ['#ffffff', '#e0f2fe', '#bae6fd', '#7dd3fc', '#38bdf8', '#0ea5e9'];
  return {
    id: i,
    tx: `${Math.round(Math.cos(angle) * dist)}px`,
    ty: `${Math.round(Math.sin(angle) * dist * 0.85 - 24)}px`,
    rot: `${Math.round((angle * 180) / Math.PI + 90)}deg`,
    color: palette[i % palette.length],
    width: i % 3 === 0 ? 11 : 8,
    height: i % 3 === 0 ? 18 : 13,
    delay: `${(i % 6) * 24}ms`,
    dur: `${0.66 + (i % 4) * 0.11}s`,
  };
});

const WATER_ATTACK_BUBBLES = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  bx: `${Math.round(((i % 7) - 3) * 44 + (i % 2 === 0 ? 12 : -12))}px`,
  size: 12 + (i % 4) * 8,
  delay: `${(i % 5) * 48}ms`,
  dur: `${0.85 + (i % 3) * 0.18}s`,
}));

// Pre-computed Razor Atomic Energy Needles (radial laser-sharp spikes on elemental & counter impacts)
const ATOMIC_RAZOR_NEEDLES = Array.from({ length: 20 }, (_, i) => {
  const angleDeg = i * 18 + (i % 2 === 0 ? 0 : 6);
  const length = i % 4 === 0 ? 74 : i % 2 === 0 ? 52 : 36;
  const dist = 92 + (i % 4) * 34;
  return {
    id: i,
    angle: `${angleDeg}deg`,
    length,
    thickness: i % 4 === 0 ? 4 : 2.5,
    dist: `${dist}px`,
    delay: `${(i % 5) * 24}ms`,
    dur: `${0.44 + (i % 3) * 0.08}s`,
  };
});

// Pre-computed Grass (Hệ Cỏ) Razor Leaf-Blades
const GRASS_RAZOR_LEAVES = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2 + (i % 3) * 0.14;
  const dist = 84 + (i % 4) * 38;
  return {
    id: i,
    tx: `${Math.round(Math.cos(angle) * dist)}px`,
    ty: `${Math.round(Math.sin(angle) * dist * 0.85 - 10)}px`,
    rot: `${Math.round((angle * 180) / Math.PI)}deg`,
    width: i % 3 === 0 ? 28 : 20,
    height: i % 3 === 0 ? 11 : 8,
    delay: `${(i % 6) * 24}ms`,
    dur: `${0.54 + (i % 3) * 0.1}s`,
  };
});

// Pre-computed Ice (Hệ Băng) Glacial Crystal Spears & Shards
const ICE_CRYSTAL_SHARDS = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2 + 0.1;
  const dist = 82 + (i % 4) * 40;
  return {
    id: i,
    tx: `${Math.round(Math.cos(angle) * dist)}px`,
    ty: `${Math.round(Math.sin(angle) * dist * 0.88 - 8)}px`,
    rot: `${Math.round((angle * 180) / Math.PI + 45)}deg`,
    width: i % 3 === 0 ? 26 : 16,
    height: i % 3 === 0 ? 10 : 7,
    delay: `${(i % 5) * 26}ms`,
    dur: `${0.56 + (i % 3) * 0.1}s`,
  };
});

// Pre-computed Cosmic (Hệ Huyền Bí) Quantum Starlight Shards
const COSMIC_QUANTUM_SHARDS = Array.from({ length: 22 }, (_, i) => {
  const angle = (i / 22) * Math.PI * 2 + (i % 4) * 0.09;
  const dist = 80 + (i % 5) * 36;
  const palette = ['#ffffff', '#f5d0fe', '#e879f9', '#c084fc', '#818cf8', '#38bdf8'];
  return {
    id: i,
    tx: `${Math.round(Math.cos(angle) * dist)}px`,
    ty: `${Math.round(Math.sin(angle) * dist * 0.86 - 10)}px`,
    rot: `${Math.round((angle * 180) / Math.PI)}deg`,
    color: palette[i % palette.length],
    size: i % 3 === 0 ? 16 : i % 2 === 0 ? 11 : 8,
    delay: `${(i % 6) * 22}ms`,
    dur: `${0.58 + (i % 4) * 0.1}s`,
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
  attackElement,
  isCounterAttack = false,
  counterMatchupLabel,
  hasPassage = false,
  urgent,
  itemCutInText,
  showSlashFx,
  hitStopKey = 0,
  floatingRewards = [],
  scoreBreakdown = null,
}) => {
  const elMeta = ELEMENT_META[monster.element];
  const resolvedElement: ElementType = attackElement ?? monster.element;
  const attackPal = ELEMENT_VFX_PALETTE[resolvedElement];
  const isElementalAttackPhase =
    phase === 'ANSWER_RIGHT' || phase === 'IMPACT' || phase === 'SHIELD_BREAK';
  const targetLeftClass = hasPassage ? 'left-[78%]' : 'left-[71%]';
  const targetTopClass = hasPassage ? 'top-[32%]' : 'top-[35%]';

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

      {/* 5c. Elemental Fire (Hệ Hỏa) & Water (Hệ Thủy) High-Impact Attack Particle Bursts */}
      {isElementalAttackPhase && resolvedElement === 'fire' && (
        <div
          key={`fire-burst-${phase}-${hitStopKey}`}
          className={`pointer-events-none absolute ${targetLeftClass} ${targetTopClass} z-35 -translate-x-1/2 -translate-y-1/2`}
        >
          {/* Radiant Core Inferno Glow */}
          <div
            className="animate-fire-ring absolute -left-24 -top-24 h-48 w-48 rounded-full blur-2xl"
            style={{
              background:
                'radial-gradient(circle, rgba(254,240,138,0.95) 0%, rgba(249,115,22,0.78) 46%, rgba(220,38,38,0) 76%)',
            }}
          />
          {/* Dual Scorching Shockwave Rings */}
          <div
            className="animate-fire-ring absolute -left-20 -top-20 h-40 w-40 rounded-full border-[5px] border-amber-300 shadow-[0_0_42px_rgba(249,115,22,0.95)]"
            style={{ '--ring-delay': '0ms' } as React.CSSProperties}
          />
          <div
            className="animate-fire-ring absolute -left-16 -top-16 h-32 w-32 rounded-full border-[4px] border-orange-500/90 shadow-[0_0_32px_rgba(239,68,68,0.9)]"
            style={{ '--ring-delay': '75ms' } as React.CSSProperties}
          />
          {/* 10 Blazing Teardrop Flame Petals */}
          {FIRE_FLAME_PETALS.map((fl) => (
            <span
              key={`flame-${fl.id}`}
              className="absolute block"
              style={
                {
                  left: -fl.width / 2,
                  top: -fl.height / 2,
                  width: fl.width,
                  height: fl.height,
                  borderRadius: '50% 50% 50% 50% / 68% 68% 32% 32%',
                  background:
                    'linear-gradient(180deg, #ffffff 0%, #fef08a 28%, #f97316 68%, #dc2626 100%)',
                  boxShadow: '0 0 20px rgba(249, 115, 22, 0.95)',
                  '--angle': fl.angle,
                  animation: `fireTongueFlare ${fl.dur} cubic-bezier(0.16, 1, 0.3, 1) ${fl.delay} forwards`,
                } as React.CSSProperties
              }
            />
          ))}
          {/* 32 Rising Magma Embers & Diamond Fire Sparks */}
          {FIRE_ATTACK_EMBERS.map((em) => (
            <span
              key={`ember-${em.id}`}
              className={`absolute block ${em.isDiamond ? 'rotate-45 rounded-[2px]' : 'rounded-full'}`}
              style={
                {
                  width: em.size,
                  height: em.size,
                  backgroundColor: em.color,
                  boxShadow: `0 0 ${em.size + 8}px ${em.color}`,
                  '--tx': em.tx,
                  '--ty': em.ty,
                  animation: `fireEmberBurst ${em.dur} cubic-bezier(0.16, 1, 0.3, 1) ${em.delay} forwards`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {isElementalAttackPhase && resolvedElement === 'water' && (
        <div
          key={`water-burst-${phase}-${hitStopKey}`}
          className={`pointer-events-none absolute ${targetLeftClass} ${targetTopClass} z-35 -translate-x-1/2 -translate-y-1/2`}
        >
          {/* Radiant Aqua Impact Core */}
          <div
            className="animate-water-ripple absolute -left-24 -top-24 h-48 w-48 rounded-full blur-2xl"
            style={{
              background:
                'radial-gradient(circle, rgba(224,242,254,0.95) 0%, rgba(56,189,248,0.75) 48%, rgba(14,165,233,0) 76%)',
            }}
          />
          {/* Concentric Hydro Ripple Shockwaves */}
          <div
            className="animate-water-ripple absolute -left-24 -top-20 h-40 w-48 rounded-full border-[5px] border-cyan-200 shadow-[0_0_40px_rgba(56,189,248,0.95)]"
            style={{ '--ring-delay': '0ms' } as React.CSSProperties}
          />
          <div
            className="animate-water-ripple absolute -left-20 -top-16 h-32 w-40 rounded-full border-[4px] border-sky-400/90 shadow-[0_0_30px_rgba(14,165,233,0.9)]"
            style={{ '--ring-delay': '90ms' } as React.CSSProperties}
          />
          {/* Twin Anime Hydro Splash Wave Crests */}
          <svg
            viewBox="0 0 120 80"
            className="animate-water-wave absolute -left-28 -top-12 h-24 w-32 drop-shadow-[0_0_16px_rgba(56,189,248,0.9)]"
            style={{ '--wx': '-26px' } as React.CSSProperties}
          >
            <path
              d="M110 66 Q56 62 24 22 Q48 16 74 34 Q46 6 12 10 Q28 56 108 74 Z"
              fill="url(#waterWaveGradL)"
            />
            <defs>
              <linearGradient id="waterWaveGradL" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="48%" stopColor="#7dd3fc" />
                <stop offset="100%" stopColor="#0284c7" />
              </linearGradient>
            </defs>
          </svg>
          <svg
            viewBox="0 0 120 80"
            className="animate-water-wave absolute -right-28 -top-12 h-24 w-32 drop-shadow-[0_0_16px_rgba(56,189,248,0.9)]"
            style={{ '--wx': '26px' } as React.CSSProperties}
          >
            <path
              d="M10 66 Q64 62 96 22 Q72 16 46 34 Q74 6 108 10 Q92 56 12 74 Z"
              fill="url(#waterWaveGradR)"
            />
            <defs>
              <linearGradient id="waterWaveGradR" x1="1" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="48%" stopColor="#7dd3fc" />
                <stop offset="100%" stopColor="#0284c7" />
              </linearGradient>
            </defs>
          </svg>
          {/* 28 Ballistic Water Splash Droplets */}
          {WATER_ATTACK_DROPLETS.map((dr) => (
            <span
              key={`drop-${dr.id}`}
              className="absolute block"
              style={
                {
                  width: dr.width,
                  height: dr.height,
                  borderRadius: '50% 50% 50% 50% / 72% 72% 28% 28%',
                  background: `linear-gradient(180deg, #ffffff 0%, ${dr.color} 55%, #0284c7 100%)`,
                  boxShadow: `0 0 14px ${dr.color}`,
                  '--tx': dr.tx,
                  '--ty': dr.ty,
                  '--rot': dr.rot,
                  animation: `waterDropletArc ${dr.dur} cubic-bezier(0.22, 0.85, 0.36, 1) ${dr.delay} forwards`,
                } as React.CSSProperties
              }
            />
          ))}
          {/* 14 Specular Crystal Pearl Bubbles */}
          {WATER_ATTACK_BUBBLES.map((bb) => (
            <span
              key={`bubble-${bb.id}`}
              className="absolute block rounded-full border-2 border-cyan-100/90"
              style={
                {
                  width: bb.size,
                  height: bb.size,
                  background:
                    'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.95) 0%, rgba(125,211,252,0.32) 45%, rgba(14,165,233,0.18) 100%)',
                  boxShadow: '0 0 14px rgba(125, 211, 252, 0.85)',
                  '--bx': bb.bx,
                  animation: `waterBubbleRise ${bb.dur} ease-out ${bb.delay} forwards`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* 5d. Electric (Hệ Điện) Jagged Thunder Spear & Plasma Surge */}
      {isElementalAttackPhase && resolvedElement === 'electric' && (
        <div
          key={`electric-burst-${phase}-${hitStopKey}`}
          className={`pointer-events-none absolute ${targetLeftClass} ${targetTopClass} z-35 -translate-x-1/2 -translate-y-1/2`}
        >
          {/* High-Voltage Plasma Core */}
          <div
            className="animate-fire-ring absolute -left-24 -top-24 h-48 w-48 rounded-full blur-2xl"
            style={{
              background:
                'radial-gradient(circle, rgba(254,249,195,0.98) 0%, rgba(250,204,21,0.78) 44%, rgba(168,85,247,0) 76%)',
            }}
          />
          {/* Dual Voltage Arc Rings */}
          <div
            className="animate-fire-ring absolute -left-20 -top-20 h-40 w-40 rounded-full border-[4px] border-yellow-200 shadow-[0_0_42px_rgba(250,204,21,0.95)]"
            style={{ '--ring-delay': '0ms' } as React.CSSProperties}
          />
          <div
            className="animate-fire-ring absolute -left-16 -top-16 h-32 w-32 rounded-full border-[3px] border-purple-400/95 shadow-[0_0_32px_rgba(168,85,247,0.9)]"
            style={{ '--ring-delay': '65ms' } as React.CSSProperties}
          />
          {/* 3 Jagged Sky-to-Target Thunderbolts */}
          {[
            { left: -64, top: -185, rot: '-12deg', delay: '0ms', scale: 1.05 },
            { left: -12, top: -205, rot: '4deg', delay: '55ms', scale: 1.2 },
            { left: 32, top: -175, rot: '16deg', delay: '105ms', scale: 0.96 },
          ].map((bolt, idx) => (
            <svg
              key={`bolt-${idx}`}
              viewBox="0 0 80 220"
              className="animate-thunder-strike absolute h-56 w-20"
              style={
                {
                  left: bolt.left,
                  top: bolt.top,
                  transform: `rotate(${bolt.rot}) scale(${bolt.scale})`,
                  filter: 'drop-shadow(0 0 14px rgba(250, 204, 21, 0.98))',
                  '--bolt-delay': bolt.delay,
                } as React.CSSProperties
              }
            >
              <polyline
                points="44,0 24,58 46,66 16,136 42,144 26,216"
                fill="none"
                stroke="#facc15"
                strokeWidth="10"
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
              <polyline
                points="44,0 24,58 46,66 16,136 42,144 26,216"
                fill="none"
                stroke="#ffffff"
                strokeWidth="4.5"
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
            </svg>
          ))}
        </div>
      )}

      {/* 5e. Grass (Hệ Cỏ) Emerald Razor-Leaf Whirlwind & Crescent Arcs */}
      {isElementalAttackPhase && resolvedElement === 'grass' && (
        <div
          key={`grass-burst-${phase}-${hitStopKey}`}
          className={`pointer-events-none absolute ${targetLeftClass} ${targetTopClass} z-35 -translate-x-1/2 -translate-y-1/2`}
        >
          <div
            className="animate-fire-ring absolute -left-24 -top-24 h-48 w-48 rounded-full blur-2xl"
            style={{
              background:
                'radial-gradient(circle, rgba(209,250,229,0.95) 0%, rgba(16,185,129,0.75) 48%, rgba(4,120,87,0) 76%)',
            }}
          />
          <div
            className="animate-fire-ring absolute -left-20 -top-20 h-40 w-40 rounded-full border-[4px] border-emerald-200 shadow-[0_0_38px_rgba(16,185,129,0.95)]"
            style={{ '--ring-delay': '0ms' } as React.CSSProperties}
          />
          {/* 18 Razor-Sharp Spinning Emerald Leaf Blades */}
          {GRASS_RAZOR_LEAVES.map((lf) => (
            <span
              key={`leaf-${lf.id}`}
              className="absolute block"
              style={
                {
                  left: -lf.width / 2,
                  top: -lf.height / 2,
                  width: lf.width,
                  height: lf.height,
                  clipPath: 'polygon(0% 50%, 28% 0%, 100% 50%, 28% 100%)',
                  background:
                    'linear-gradient(90deg, #059669 0%, #34d399 48%, #ffffff 100%)',
                  boxShadow: '0 0 14px rgba(52, 211, 153, 0.95)',
                  '--tx': lf.tx,
                  '--ty': lf.ty,
                  '--rot': lf.rot,
                  animation: `elementalShardSlice ${lf.dur} cubic-bezier(0.16, 1, 0.3, 1) ${lf.delay} forwards`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* 5f. Ice (Hệ Băng) Glacial Diamond Crystal Shatter */}
      {isElementalAttackPhase && resolvedElement === 'ice' && (
        <div
          key={`ice-burst-${phase}-${hitStopKey}`}
          className={`pointer-events-none absolute ${targetLeftClass} ${targetTopClass} z-35 -translate-x-1/2 -translate-y-1/2`}
        >
          <div
            className="animate-fire-ring absolute -left-24 -top-24 h-48 w-48 rounded-full blur-2xl"
            style={{
              background:
                'radial-gradient(circle, rgba(240,249,255,0.98) 0%, rgba(56,189,248,0.75) 48%, rgba(2,132,199,0) 76%)',
            }}
          />
          {/* Hexagonal Frost Shatter Frame */}
          <div
            className="animate-counter-diamond absolute -left-20 -top-20 h-40 w-40 border-[4px] border-cyan-100 bg-sky-300/15 shadow-[0_0_40px_rgba(103,232,249,0.95)]"
            style={{ '--ring-delay': '0ms' } as React.CSSProperties}
          />
          {/* 18 Piercing Diamond Ice Shards */}
          {ICE_CRYSTAL_SHARDS.map((sh) => (
            <span
              key={`ice-${sh.id}`}
              className="absolute block"
              style={
                {
                  left: -sh.width / 2,
                  top: -sh.height / 2,
                  width: sh.width,
                  height: sh.height,
                  clipPath: 'polygon(0% 50%, 35% 0%, 100% 50%, 35% 100%)',
                  background:
                    'linear-gradient(90deg, #0284c7 0%, #67e8f9 45%, #ffffff 100%)',
                  boxShadow: '0 0 16px rgba(186, 230, 253, 0.95)',
                  '--tx': sh.tx,
                  '--ty': sh.ty,
                  '--rot': sh.rot,
                  animation: `elementalShardSlice ${sh.dur} cubic-bezier(0.14, 0.95, 0.25, 1) ${sh.delay} forwards`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* 5g. Cosmic (Hệ Huyền Bí) Astral Quantum Rift & Starlight Shards */}
      {isElementalAttackPhase && resolvedElement === 'cosmic' && (
        <div
          key={`cosmic-burst-${phase}-${hitStopKey}`}
          className={`pointer-events-none absolute ${targetLeftClass} ${targetTopClass} z-35 -translate-x-1/2 -translate-y-1/2`}
        >
          <div
            className="animate-fire-ring absolute -left-24 -top-24 h-48 w-48 rounded-full blur-2xl"
            style={{
              background:
                'radial-gradient(circle, rgba(250,232,255,0.96) 0%, rgba(168,85,247,0.78) 46%, rgba(236,72,153,0) 76%)',
            }}
          />
          <div
            className="animate-fire-ring absolute -left-20 -top-20 h-40 w-40 rounded-full border-[4px] border-fuchsia-300 shadow-[0_0_42px_rgba(192,132,252,0.95)]"
            style={{ '--ring-delay': '0ms' } as React.CSSProperties}
          />
          {/* 22 Quantum Diamond Starlight Shards */}
          {COSMIC_QUANTUM_SHARDS.map((qs) => (
            <span
              key={`cos-${qs.id}`}
              className="absolute block"
              style={
                {
                  left: -qs.size / 2,
                  top: -qs.size / 2,
                  width: qs.size,
                  height: qs.size,
                  clipPath: 'polygon(50% 0%, 66% 34%, 100% 50%, 66% 66%, 50% 100%, 34% 66%, 0% 50%, 34% 34%)',
                  backgroundColor: qs.color,
                  boxShadow: `0 0 16px ${qs.color}`,
                  '--tx': qs.tx,
                  '--ty': qs.ty,
                  '--rot': qs.rot,
                  animation: `elementalShardSlice ${qs.dur} cubic-bezier(0.14, 0.92, 0.25, 1) ${qs.delay} forwards`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* 5h. RAZOR ATOMIC SLASH & ELEMENTAL COUNTER FINISHER OVERLAY (ALL 6 ELEMENTS · AMPLIFIED ON KHẮC CHẾ!) */}
      {isElementalAttackPhase && (
        <div
          key={`atomic-razor-${phase}-${resolvedElement}-${isCounterAttack ? 'ctr' : 'std'}-${hitStopKey}`}
          className={`pointer-events-none absolute ${targetLeftClass} ${targetTopClass} z-40 -translate-x-1/2 -translate-y-1/2`}
        >
          {/* Razor 4-Point Atomic Fission Starburst Core */}
          <div
            className="animate-atomic-core absolute -left-20 -top-20 h-40 w-40"
            style={{
              clipPath:
                'polygon(50% 0%, 58% 42%, 100% 50%, 58% 58%, 50% 100%, 42% 58%, 0% 50%, 42% 42%)',
              background: `radial-gradient(circle, #ffffff 0%, ${attackPal.accent} 40%, ${attackPal.primary} 78%, transparent 100%)`,
              filter: `drop-shadow(0 0 22px ${attackPal.glow})`,
            }}
          />

          {/* Tapered Razor Katana/Plasma Atomic Slashes (2 slashes standard, 3 rapid X-Cross + Horizontal cleave on Counter!) */}
          {[
            { angle: '-28deg', delay: '0ms', dur: '0.42s', width: isCounterAttack ? 370 : 285, height: isCounterAttack ? 32 : 24 },
            { angle: '34deg', delay: '65ms', dur: '0.44s', width: isCounterAttack ? 360 : 270, height: isCounterAttack ? 30 : 22 },
            ...(isCounterAttack
              ? [{ angle: '-6deg', delay: '125ms', dur: '0.46s', width: 410, height: 34 }]
              : []),
          ].map((sl, idx) => (
            <svg
              key={`slash-${idx}`}
              viewBox="0 0 400 44"
              className="animate-atomic-slash absolute overflow-visible"
              style={
                {
                  left: -sl.width / 2,
                  top: -sl.height / 2,
                  width: sl.width,
                  height: sl.height,
                  filter: `drop-shadow(0 0 14px ${attackPal.glow}) drop-shadow(0 0 6px #ffffff)`,
                  '--slash-angle': sl.angle,
                  '--slash-delay': sl.delay,
                  '--slash-dur': sl.dur,
                } as React.CSSProperties
              }
            >
              {/* Outer Elemental Razor Blade */}
              <path
                d="M 0 22 Q 200 4 400 22 Q 200 40 0 22 Z"
                fill={attackPal.primary}
                opacity="0.92"
              />
              {/* Inner Razor White-Hot Cutting Core */}
              <path
                d="M 14 22 Q 200 13 386 22 Q 200 31 14 22 Z"
                fill="#ffffff"
              />
            </svg>
          ))}

          {/* High-Velocity Directional Razor Energy Needles */}
          {(isCounterAttack ? ATOMIC_RAZOR_NEEDLES : ATOMIC_RAZOR_NEEDLES.slice(0, 12)).map((nd) => (
            <span
              key={`needle-${nd.id}`}
              className="animate-atomic-needle absolute block"
              style={
                {
                  left: 0,
                  top: -nd.thickness / 2,
                  width: nd.length,
                  height: nd.thickness,
                  clipPath: 'polygon(0% 50%, 24% 0%, 100% 50%, 24% 100%)',
                  background: `linear-gradient(90deg, ${attackPal.primary} 0%, ${attackPal.accent} 45%, #ffffff 100%)`,
                  boxShadow: `0 0 12px ${attackPal.glow}`,
                  '--n-angle': nd.angle,
                  '--n-dist': nd.dist,
                  '--n-delay': nd.delay,
                  '--n-dur': nd.dur,
                } as React.CSSProperties
              }
            />
          ))}

          {/* Counter-Exclusive: Twin Spinning Atomic Electron Orbitals + Diamond Shockwave Frame */}
          {isCounterAttack && (
            <>
              <div
                className="animate-atomic-orbit absolute -left-28 -top-12 h-24 w-56 rounded-full border-[3px]"
                style={
                  {
                    borderColor: attackPal.accent,
                    boxShadow: `0 0 24px ${attackPal.glow}, inset 0 0 14px ${attackPal.glow}`,
                    '--orbit-tilt': '28deg',
                    '--orbit-delay': '0ms',
                  } as React.CSSProperties
                }
              />
              <div
                className="animate-atomic-orbit absolute -left-28 -top-12 h-24 w-56 rounded-full border-[3px]"
                style={
                  {
                    borderColor: attackPal.primary,
                    boxShadow: `0 0 24px ${attackPal.glow}, inset 0 0 14px ${attackPal.glow}`,
                    '--orbit-tilt': '-32deg',
                    '--orbit-delay': '70ms',
                  } as React.CSSProperties
                }
              />
              <div
                className="animate-counter-diamond absolute -left-16 -top-16 h-32 w-32 border-[4px]"
                style={
                  {
                    borderColor: '#ffffff',
                    boxShadow: `0 0 30px ${attackPal.glow}`,
                    '--ring-delay': '35ms',
                  } as React.CSSProperties
                }
              />
            </>
          )}

          {/* Kinetic Anime "KHẮC CHẾ NGUYÊN TỬ!" Slash Callout Badge */}
          {isCounterAttack && (phase === 'ANSWER_RIGHT' || phase === 'SHIELD_BREAK') && (
            <div className="animate-counter-callout absolute left-0 -top-28 z-50 whitespace-nowrap">
              <div
                className="clip-angled-sm border-2 bg-slate-950/88 px-4 py-1.5 backdrop-blur-md"
                style={{
                  borderColor: attackPal.accent,
                  boxShadow: `0 0 28px ${attackPal.glow}, inset 0 1px 0 rgba(255,255,255,0.45)`,
                }}
              >
                <div
                  className="font-display text-xs xl:text-sm font-black tracking-[0.16em] uppercase"
                  style={{
                    color: attackPal.accent,
                    textShadow: `0 0 14px ${attackPal.glow}`,
                  }}
                >
                  ⚡ KHẮC CHẾ NGUYÊN TỬ!
                </div>
                {counterMatchupLabel && (
                  <div className="text-[11px] xl:text-xs font-extrabold text-white/95 drop-shadow">
                    {counterMatchupLabel}
                  </div>
                )}
              </div>
            </div>
          )}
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

      {/* 9. Beat 6: Capture Success Staggered Star & Elemental Fireworks (Joy & Delight) */}
      {phase === 'CAPTURE_SUCCESS' && (
        <div className={`absolute ${targetLeftClass} ${targetTopClass} -translate-x-1/2 -translate-y-1/2`}>
          {FIREWORK_SPARKS.map((sp) => {
            const sparkColor =
              resolvedElement === 'fire'
                ? ['#ffffff', '#fef08a', '#facc15', '#fb923c', '#f97316', '#ef4444'][sp.id % 6]
                : resolvedElement === 'water'
                  ? ['#ffffff', '#e0f2fe', '#bae6fd', '#67e8f9', '#38bdf8', '#0ea5e9'][sp.id % 6]
                  : resolvedElement === 'electric'
                    ? ['#ffffff', '#fef9c3', '#fde047', '#facc15', '#c084fc', '#a855f7'][sp.id % 6]
                    : resolvedElement === 'grass'
                      ? ['#ffffff', '#d1fae5', '#6ee7b7', '#34d399', '#10b981', '#059669'][sp.id % 6]
                      : resolvedElement === 'ice'
                        ? ['#ffffff', '#f0f9ff', '#bae6fd', '#67e8f9', '#38bdf8', '#818cf8'][sp.id % 6]
                        : ['#ffffff', '#f5d0fe', '#e879f9', '#c084fc', '#818cf8', '#38bdf8'][sp.id % 6];
            return (
              <span
                key={sp.id}
                className={`absolute block ${sp.isStar ? 'rotate-45 rounded-[2px]' : 'rounded-full'}`}
                style={
                  {
                    width: sp.size,
                    height: sp.size,
                    backgroundColor: sparkColor,
                    boxShadow: `0 0 18px ${sparkColor}`,
                    '--tx': sp.tx,
                    '--ty': sp.ty,
                    animation: `fireworkBurst ${sp.dur} cubic-bezier(0.34, 1.56, 0.64, 1) ${sp.delay} forwards`,
                  } as React.CSSProperties
                }
              />
            );
          })}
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
