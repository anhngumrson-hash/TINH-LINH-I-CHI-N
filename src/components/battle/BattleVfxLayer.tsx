import React, { useEffect, useState } from 'react';
import { driveAssetStore, useDriveAssetsVersion } from '../../services/driveAssetStore';
import { BattlePhase, ELEMENT_META, Monster } from '../../types/game';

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

  const strokeColor = unlimited
    ? '#34d399'
    : frozen
      ? '#67e8f9'
      : urgent
        ? '#f43f5e'
        : ratio < 0.45
          ? '#f59e0b'
          : '#38bdf8';

  return (
    <div
      className={`relative flex h-16 w-16 items-center justify-center shrink-0 rounded-full transition-transform ${
        !unlimited && urgent && !frozen ? 'animate-heartbeat' : ''
      }`}
      style={{
        boxShadow: unlimited
          ? '0 0 16px rgba(52, 211, 153, 0.4)'
          : frozen
            ? '0 0 22px rgba(103, 232, 249, 0.75)'
            : urgent
              ? '0 0 22px rgba(244, 63, 94, 0.7)'
              : '0 0 14px rgba(56, 189, 248, 0.35)',
      }}
    >
      <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="rgba(8, 13, 28, 0.85)"
          stroke="rgba(148, 163, 184, 0.22)"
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
          style={{ transition: 'stroke-dashoffset 120ms linear, stroke 180ms ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className={`font-display font-black tabular-nums leading-none ${
            unlimited
              ? 'text-2xl text-emerald-300'
              : frozen
                ? 'text-lg text-cyan-200'
                : urgent
                  ? 'text-lg text-rose-300'
                  : 'text-lg text-white'
          }`}
        >
          {unlimited ? '∞' : Math.ceil(timeLeft)}
        </span>
        <span className="text-[8.5px] font-bold tracking-wider text-slate-300 mt-0.5 text-center leading-none">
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
}

const FIREWORK_SPARKS = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const dist = 95 + (i % 3) * 48;
  return {
    id: i,
    tx: `${Math.round(Math.cos(angle) * dist)}px`,
    ty: `${Math.round(Math.sin(angle) * dist)}px`,
    color: ['#fde047', '#34d399', '#38bdf8', '#f472b6', '#ffffff'][i % 5],
    size: i % 2 === 0 ? 12 : 8,
  };
});

const SHATTER_SHARDS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2;
  const dist = 75 + (i % 3) * 35;
  return {
    id: i,
    tx: `${Math.round(Math.cos(angle) * dist)}px`,
    ty: `${Math.round(Math.sin(angle) * dist)}px`,
  };
});

export const BattleVfxLayer: React.FC<BattleVfxLayerProps> = ({
  phase,
  monster,
  urgent,
  itemCutInText,
  showSlashFx,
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

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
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

      {/* 2. Boss Cut-In Strip (1.2s) */}
      {phase === 'BOSS_CUTIN' && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/70">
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
              /* Stylized Fierce Boss Eyes Close-Up Fallback */
              <svg viewBox="0 0 260 90" className="relative z-10 h-24 w-64 shrink-0">
                <path d="M18 28 L108 42 L94 68 Q46 72 18 46 Z" fill="#090d1a" stroke="#fde047" strokeWidth="3" />
                <ellipse cx="64" cy="48" rx="18" ry="12" fill={monster.eyeColor} />
                <circle cx="58" cy="44" r="5" fill="#ffffff" />
                <path d="M242 28 L152 42 L166 68 Q214 72 242 46 Z" fill="#090d1a" stroke="#fde047" strokeWidth="3" />
                <ellipse cx="196" cy="48" rx="18" ry="12" fill={monster.eyeColor} />
                <circle cx="190" cy="44" r="5" fill="#ffffff" />
              </svg>
            )}
          </div>
        </div>
      )}

      {/* 3. Item Activation Fast Cut-In (0.5s) */}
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
            boxShadow: 'inset 0 0 70px rgba(244, 63, 94, 0.85), inset 0 0 18px rgba(244, 63, 94, 0.95)',
          }}
        />
      )}

      {/* 5. Beat 3: High-Contrast ~80ms Impact Frame */}
      {phase === 'IMPACT' && (
        <div className="animate-impact-frame absolute inset-0 bg-gradient-to-tr from-sky-200 via-white to-amber-100" />
      )}

      {/* 6. Shield Shatter Burst */}
      {phase === 'SHIELD_BREAK' && (
        <div className="absolute inset-0 flex items-center justify-center pb-[26vh]">
          <div className="animate-shield-shatter h-64 w-64 rounded-full border-[6px] border-amber-300 bg-amber-400/20 shadow-[0_0_60px_rgba(250,204,21,0.85)]" />
        </div>
      )}

      {/* 7. 50/50 Slash Effect */}
      {showSlashFx && (
        <div className="absolute inset-x-0 bottom-[16%] flex justify-center">
          <div className="animate-slash-cut h-2 w-3/4 rounded-full bg-gradient-to-r from-transparent via-amber-300 to-transparent shadow-[0_0_24px_#fde047]" />
        </div>
      )}

      {/* 8. Orb Shatter Sparks on Fail */}
      {phase === 'ORB_SHATTER' && (
        <div className="absolute left-1/2 top-[31%] -translate-x-1/2 -translate-y-1/2">
          {SHATTER_SHARDS.map((s) => (
            <span
              key={s.id}
              className="absolute h-3 w-3 rounded-sm bg-rose-400 shadow-[0_0_12px_#fb7185]"
              style={
                {
                  '--tx': s.tx,
                  '--ty': s.ty,
                  animation: 'fireworkBurst 0.55s ease-out forwards',
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      {/* 9. Beat 6: Capture Success Star Fireworks */}
      {phase === 'CAPTURE_SUCCESS' && (
        <div className="absolute left-1/2 top-[30%] -translate-x-1/2 -translate-y-1/2">
          {FIREWORK_SPARKS.map((sp) => (
            <span
              key={sp.id}
              className="absolute block rounded-full"
              style={
                {
                  width: sp.size,
                  height: sp.size,
                  backgroundColor: sp.color,
                  boxShadow: `0 0 16px ${sp.color}`,
                  '--tx': sp.tx,
                  '--ty': sp.ty,
                  animation: 'fireworkBurst 0.9s cubic-bezier(0.16, 1, 0.3, 1) forwards',
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};
