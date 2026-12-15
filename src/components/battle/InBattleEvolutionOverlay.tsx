import React, { useEffect, useState } from 'react';
import { Crown, Sparkles, Star } from 'lucide-react';
import { audioEngine } from '../../services/audioEngine';
import { ELEMENT_META, Monster, RARITY_META } from '../../types/game';
import { MonsterArtwork } from '../art/MonsterArtwork';

interface InBattleEvolutionOverlayProps {
  monster: Monster;
  triggerLabel: string; // e.g., "ĐÁ TIẾN HÓA" or "COMBO ×3 TIẾN HÓA MIỄN PHÍ"
  teamLabel?: string;
  bonusPoints?: number;
  onComplete: () => void;
}

/**
 * Hiệu ứng Tiến Hóa trực tiếp trên sân khấu (In-Battle Evolution):
 * - Giai đoạn 1 (charge): Hội tụ luồng năng lượng vàng/trắng quanh ảnh gốc [id].png
 * - Giai đoạn 2 (flash): Chớp sáng trắng toàn sân khấu
 * - Giai đoạn 3 (reveal): Hiện hình thái tiến hóa [id]_evo.png cùng hào quang vàng rực & +200 điểm Tiến Hóa
 */
export const InBattleEvolutionOverlay: React.FC<InBattleEvolutionOverlayProps> = ({
  monster,
  triggerLabel,
  teamLabel,
  bonusPoints = 200,
  onComplete,
}) => {
  const [stage, setStage] = useState<'charge' | 'flash' | 'reveal'>('charge');
  const elMeta = ELEMENT_META[monster.element];

  useEffect(() => {
    audioEngine.playSfx('item_use');
    const t1 = window.setTimeout(() => {
      setStage('flash');
      audioEngine.playSfx('evolve');
    }, 850);
    const t2 = window.setTimeout(() => {
      setStage('reveal');
    }, 1250);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 backdrop-blur-md p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Tiến Hóa Tinh Linh"
    >
      {/* Converging Golden-White Radial Light Rays */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden flex items-center justify-center">
        <div
          className="h-[72vmin] w-[72vmin] rounded-full blur-3xl transition-all duration-500"
          style={{
            background:
              stage === 'reveal'
                ? 'radial-gradient(circle, rgba(254,240,138,0.62) 0%, rgba(245,158,11,0.34) 48%, transparent 72%)'
                : 'radial-gradient(circle, rgba(255,255,255,0.5) 0%, rgba(192,132,252,0.3) 50%, transparent 72%)',
          }}
        />
        {stage === 'flash' && (
          <div className="animate-evo-burst absolute h-[65vmin] w-[65vmin] rounded-full bg-white" />
        )}
      </div>

      <div className="jrpg-panel-gold clip-angled relative z-10 flex w-full max-w-2xl flex-col items-center gap-4 px-8 py-7 text-center border-amber-300 shadow-[0_0_70px_rgba(250,204,21,0.55)]">
        <div className="flex items-center gap-2 rounded-lg bg-amber-400/20 border border-amber-300/80 px-4 py-1 text-xs xl:text-sm font-black tracking-widest uppercase text-amber-200">
          <Sparkles className="h-4 w-4 text-amber-300 animate-spin" />
          <span>{triggerLabel}</span>
          {teamLabel && (
            <>
              <span aria-hidden="true" className="text-amber-300/60">·</span>
              <span className="text-white">{teamLabel}</span>
            </>
          )}
        </div>

        <h2 className="font-display text-2xl xl:text-3xl font-black text-white">
          {stage === 'reveal' ? (
            <>
              <span className="text-amber-300">{monster.name}</span> ➔{' '}
              <span className="bg-gradient-to-r from-amber-200 via-yellow-300 to-orange-300 bg-clip-text text-transparent">
                {monster.evolvedName}!
              </span>
            </>
          ) : (
            <span>{monster.name} đang bùng phát năng lượng Tiến Hóa...</span>
          )}
        </h2>

        {/* Monster Evolution Stage */}
        <div className="relative flex h-52 w-52 xl:h-60 xl:w-60 items-center justify-center">
          {/* Spinning Golden Aura Halo */}
          <div
            className={`pointer-events-none absolute -inset-4 rounded-full border-4 border-dashed ${
              stage === 'reveal'
                ? 'border-amber-300 shadow-[0_0_48px_rgba(250,204,21,0.85)] animate-mascot-aura-spin'
                : 'border-white/80 animate-spin'
            }`}
          />
          {stage !== 'reveal' ? (
            <div className="animate-evo-charge">
              <MonsterArtwork monster={monster} evolved={false} className="h-44 w-44 xl:h-52 xl:w-52" />
            </div>
          ) : (
            <div className="animate-evo-reveal">
              <MonsterArtwork
                monster={monster}
                evolved
                showAura
                className="h-48 w-48 xl:h-56 xl:w-56 drop-shadow-[0_0_32px_rgba(250,204,21,0.95)]"
              />
            </div>
          )}
        </div>

        {stage === 'reveal' ? (
          <div className="space-y-4 w-full">
            <div className="flex flex-wrap items-center justify-center gap-3 text-sm xl:text-base font-extrabold">
              <span style={{ color: elMeta.color }}>{elMeta.label}</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="text-slate-200">{monster.evolvedTitle}</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="rounded-lg bg-emerald-400/20 border border-emerald-300/80 px-3 py-0.5 font-display text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.45)]">
                +{bonusPoints} ĐIỂM TIẾN HÓA!
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                audioEngine.playSfx('click');
                onComplete();
              }}
              className="tv-focusable btn-3d-cta clip-angled-sm bg-gradient-to-r from-amber-300 via-yellow-300 to-orange-400 px-8 py-3 text-base xl:text-lg font-black text-slate-950 cursor-pointer"
              style={{ '--cta-ledge': '#b45309' } as React.CSSProperties}
            >
              Tuyệt Vời! Tiếp Tục Trận Đấu ➔ (Space / Enter)
            </button>
          </div>
        ) : (
          <p className="text-sm font-bold text-amber-200/90 animate-pulse">
            Luồng năng lượng ánh sáng đang hội tụ...
          </p>
        )}
      </div>
    </div>
  );
};

interface MysteryEggOverlayProps {
  hatchedMonster: Monster;
  groupKindLabel: string; // e.g. "READING" or "LISTENING"
  teamLabel?: string;
  onComplete: () => void;
}

/**
 * Phần thưởng Trứng Bí Ẩn (Mystery Egg — group_id Mastery):
 * - Rơi xuống sân khấu, lắc 3 nhịp kịch tính (shake 1 -> 2 -> 3)
 * - Bùng sáng và nở ra Tinh Linh Hiếm hoặc Boss ngẫu nhiên của vùng đất!
 */
export const MysteryEggOverlay: React.FC<MysteryEggOverlayProps> = ({
  hatchedMonster,
  groupKindLabel,
  teamLabel,
  onComplete,
}) => {
  const [beat, setBeat] = useState<0 | 1 | 2 | 3 | 4>(0);
  const elMeta = ELEMENT_META[hatchedMonster.element];
  const rarityMeta = RARITY_META[hatchedMonster.rarity];

  useEffect(() => {
    audioEngine.playSfx('item_use');
    const t1 = window.setTimeout(() => {
      setBeat(1);
      audioEngine.playSfx('shake', 0);
    }, 450);
    const t2 = window.setTimeout(() => {
      setBeat(2);
      audioEngine.playSfx('shake', 1);
    }, 1050);
    const t3 = window.setTimeout(() => {
      setBeat(3);
      audioEngine.playSfx('shake', 2);
    }, 1650);
    const t4 = window.setTimeout(() => {
      setBeat(4);
      audioEngine.playSfx('capture_success');
    }, 2250);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, []);

  const isHatched = beat === 4;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/84 backdrop-blur-md p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Trứng Bí Ẩn Nở Tinh Linh"
    >
      <div className="jrpg-panel-gold clip-angled relative z-10 flex w-full max-w-2xl flex-col items-center gap-4 px-8 py-7 text-center border-fuchsia-400 shadow-[0_0_70px_rgba(192,132,252,0.55)]">
        <div className="flex items-center gap-2 rounded-lg bg-fuchsia-500/25 border border-fuchsia-300/80 px-4 py-1 text-xs xl:text-sm font-black tracking-widest uppercase text-fuchsia-200">
          <Crown className="h-4 w-4 text-amber-300" />
          <span>TRỨNG BÍ ẨN · HOÀN HẢO CỤM {groupKindLabel}</span>
          {teamLabel && (
            <>
              <span aria-hidden="true" className="text-fuchsia-300/60">·</span>
              <span className="text-white">{teamLabel}</span>
            </>
          )}
        </div>

        <h2 className="font-display text-2xl xl:text-3xl font-black text-white">
          {isHatched ? (
            <>
              Nở Ra{' '}
              <span className="text-amber-300">{hatchedMonster.name}</span>!
            </>
          ) : (
            <span>Trứng Bí Ẩn đang rung lắc... ({beat}/3)</span>
          )}
        </h2>

        <div className="relative flex h-52 w-52 xl:h-60 xl:w-60 items-center justify-center">
          {!isHatched ? (
            <div
              key={beat}
              className={`origin-orb ${
                beat === 1
                  ? 'animate-orb-shake-left'
                  : beat === 2
                    ? 'animate-orb-shake-right'
                    : beat === 3
                      ? 'animate-orb-shake-final'
                      : 'animate-monster-drop'
              }`}
            >
              {/* Shimmering Anime Mystery Egg SVG */}
              <svg viewBox="0 0 160 190" className="h-44 w-36 xl:h-52 xl:w-44 drop-shadow-[0_0_32px_rgba(217,70,239,0.85)]">
                <defs>
                  <radialGradient id="eggShellGrad" cx="38%" cy="30%" r="72%">
                    <stop offset="0%" stopColor="#fef9c3" />
                    <stop offset="45%" stopColor="#e879f9" />
                    <stop offset="100%" stopColor="#4c1d95" />
                  </radialGradient>
                </defs>
                <ellipse cx="80" cy="176" rx="46" ry="10" fill="rgba(15,23,42,0.75)" />
                <path
                  d="M80 14 C122 14 142 74 140 120 C138 158 114 176 80 176 C46 176 22 158 20 120 C18 74 38 14 80 14 Z"
                  fill="url(#eggShellGrad)"
                  stroke="#fde047"
                  strokeWidth="4.5"
                />
                {/* Glowing Star Spots */}
                <circle cx="56" cy="78" r="14" fill="#fde047" opacity="0.72" />
                <circle cx="106" cy="112" r="18" fill="#38bdf8" opacity="0.65" />
                <circle cx="66" cy="136" r="11" fill="#f472b6" opacity="0.72" />
                <ellipse cx="56" cy="52" rx="12" ry="22" fill="#ffffff" opacity="0.32" transform="rotate(-18 56 52)" />
                {beat >= 2 && (
                  <path
                    d="M52 94 L72 106 L86 92 L106 108"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                )}
                {beat >= 3 && (
                  <path
                    d="M36 118 L64 128 L88 112 L122 126"
                    fill="none"
                    stroke="#fef08a"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                )}
              </svg>
            </div>
          ) : (
            <div className="animate-evo-reveal relative flex items-center justify-center">
              <div
                className="pointer-events-none absolute -inset-5 rounded-full blur-2xl opacity-75"
                style={{ backgroundColor: elMeta.glow }}
              />
              <MonsterArtwork
                monster={hatchedMonster}
                showAura
                className="h-48 w-48 xl:h-56 xl:w-56 drop-shadow-[0_0_32px_rgba(250,204,21,0.9)]"
              />
            </div>
          )}
        </div>

        {isHatched ? (
          <div className="space-y-4 w-full">
            <div className="flex flex-wrap items-center justify-center gap-2.5 text-sm xl:text-base font-extrabold">
              <span className={rarityMeta.textClass}>{rarityMeta.label}</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span style={{ color: elMeta.color }}>{elMeta.label}</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="flex items-center text-amber-300">
                {Array.from({ length: hatchedMonster.stars }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-amber-300" />
                ))}
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="text-emerald-300">+150 Điểm Thưởng!</span>
            </div>

            <button
              type="button"
              onClick={() => {
                audioEngine.playSfx('click');
                onComplete();
              }}
              className="tv-focusable btn-3d-cta clip-angled-sm bg-gradient-to-r from-fuchsia-400 via-amber-300 to-emerald-300 px-8 py-3 text-base xl:text-lg font-black text-slate-950 cursor-pointer"
              style={{ '--cta-ledge': '#86198f' } as React.CSSProperties}
            >
              Thu Nhận Tinh Linh Bí Ẩn ➔ (Space / Enter)
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`h-3 w-3 rounded-full transition-all ${
                  beat >= n
                    ? 'bg-amber-300 scale-125 shadow-[0_0_12px_#fde047]'
                    : 'bg-slate-700'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
