import React from 'react';
import {
  Award,
  Camera,
  Crown,
  Flame,
  Home,
  RotateCcw,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { getTeamMascot } from '../../config/assetsConfig';
import { MONSTER_MAP } from '../../data/monsters';
import { audioEngine } from '../../services/audioEngine';
import { PartyMatchState, PartyTeam, SaveData } from '../../types/game';
import { countCapturedBosses } from '../../utils/scoringEngine';
import { exportZaloSummaryPng } from '../../utils/zaloReportCanvas';
import { MonsterArtwork } from '../art/MonsterArtwork';
import { StageBackdrop } from '../art/StageBackdrop';
import { TeamMascotArtwork } from '../art/TeamMascotArtwork';
import { UtilityControls } from '../common/UtilityControls';

interface PartyVictoryScreenProps {
  save: SaveData;
  match: PartyMatchState;
  onPlayAgain: () => void;
  onStartRedemption?: () => void;
  onStartSuddenDeath: () => void;
  onResolveTieBySubstats: () => void;
  onChangeSetup: () => void;
  onGoHome: () => void;
  onShowToast?: (type: 'ok' | 'warn', text: string) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
}

const FIREWORK_BURSTS = [
  { left: '14%', top: '18%', color: '#fde047', delay: '0s' },
  { left: '84%', top: '20%', color: '#38bdf8', delay: '0.4s' },
  { left: '24%', top: '40%', color: '#fb7185', delay: '0.9s' },
  { left: '76%', top: '38%', color: '#34d399', delay: '1.2s' },
  { left: '50%', top: '12%', color: '#facc15', delay: '0.6s' },
];

const CONFETTI_PIECES = Array.from({ length: 34 }, (_, i) => {
  const colors = ['#fde047', '#38bdf8', '#fb7185', '#34d399', '#f97316', '#c084fc', '#ffffff'];
  return {
    id: i,
    left: `${(i * 3.1 + (i % 4) * 1.7) % 98}%`,
    color: colors[i % colors.length],
    width: i % 3 === 0 ? 11 : 8,
    height: i % 2 === 0 ? 18 : 12,
    drift: `${((i % 5) - 2) * 28}px`,
    dur: `${3.6 + (i % 5) * 0.65}s`,
    delay: `${(i % 7) * 0.45}s`,
  };
});

export const PartyVictoryScreen: React.FC<PartyVictoryScreenProps> = ({
  save,
  match,
  onPlayAgain,
  onStartRedemption,
  onStartSuddenDeath,
  onResolveTieBySubstats,
  onChangeSetup,
  onGoHome,
  onShowToast,
  isFullscreen,
  onToggleFullscreen,
  onToggleMute,
}) => {
  const [t1, t2] = match.teams;

  // Determine outcome:
  // 1) Sudden Death / Substats resolved winner
  // 2) Unresolved exact score tie -> Dramatic Tie-Breaker Choice (Sudden Death or Substats)
  // 3) Clear score winner
  const unresolvedTie =
    t1.score === t2.score && !match.suddenDeathWinnerId && !match.tieBreakReason;

  let winner: PartyTeam | null = null;
  if (match.suddenDeathWinnerId) {
    winner = match.suddenDeathWinnerId === 1 ? t1 : t2;
  } else if (t1.score !== t2.score) {
    winner = t1.score > t2.score ? t1 : t2;
  }

  const runnerUp: PartyTeam | null =
    winner ? (winner.id === t1.id ? t2 : t1) : null;

  const isTrueDraw = !unresolvedTie && winner === null;
  const mascot1 = getTeamMascot(t1.mascotId);
  const mascot2 = getTeamMascot(t2.mascotId);
  const winnerMascot = winner ? getTeamMascot(winner.mascotId) : mascot1;
  const runnerUpMascot = runnerUp ? getTeamMascot(runnerUp.mascotId) : mascot2;

  // Combined Class Captured Monsters Showcase
  const allCapturedEntries = [
    ...(t1.capturedMonsters ?? []).map((monsterId, idx) => ({
      key: `t1_${monsterId}_${idx}`,
      monsterId,
      teamName: t1.name,
      teamColor: mascot1.primaryColor,
    })),
    ...(t2.capturedMonsters ?? []).map((monsterId, idx) => ({
      key: `t2_${monsterId}_${idx}`,
      monsterId,
      teamName: t2.name,
      teamColor: mascot2.primaryColor,
    })),
  ];

  // Featured MVP Monster for Podium #3 (highest rarity caught by the class!)
  const mvpMonster =
    allCapturedEntries
      .map((entry) => MONSTER_MAP[entry.monsterId])
      .filter(Boolean)
      .sort((a, b) => {
        const rank = { legendary: 3, rare: 2, common: 1 };
        return rank[b.rarity] - rank[a.rarity];
      })[0] ?? null;

  const totalClassCaught = allCapturedEntries.length;
  const totalClassBosses = countCapturedBosses(allCapturedEntries.map((e) => e.monsterId));
  const totalClassCorrect = t1.correctCount + t2.correctCount;
  const totalClassTurns = Math.max(
    (t1.totalTurns ?? t1.correctCount) + (t2.totalTurns ?? t2.correctCount),
    totalClassCorrect
  );
  const classAccuracyPct =
    totalClassTurns > 0 ? Math.round((totalClassCorrect / totalClassTurns) * 100) : 0;

  const getTeamStats = (team: PartyTeam) => {
    const turns = Math.max(team.totalTurns ?? 0, team.correctCount);
    const accuracy = turns > 0 ? Math.round((team.correctCount / turns) * 100) : 0;
    const maxCombo = Math.max(team.maxStreak ?? 0, team.streak ?? 0, team.combo ?? 0);
    const bosses = countCapturedBosses(team.capturedMonsters ?? []);
    return { turns, accuracy, maxCombo, bosses };
  };

  return (
    <div className="h-screen w-screen overflow-hidden">
      <StageBackdrop bgKey="temple">
        {/* 1. Overhead Volumetric Stage Spotlight Beams */}
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          <div
            className="animate-spotlight-sway absolute -top-12 left-[22%] h-[92vh] w-[26vw]"
            style={
              {
                '--beam-from': '-14deg',
                '--beam-to': '-4deg',
                '--beam-dur': '5.4s',
                background:
                  'linear-gradient(180deg, rgba(250,204,21,0.34) 0%, rgba(250,204,21,0.08) 62%, transparent 100%)',
                clipPath: 'polygon(42% 0%, 58% 0%, 100% 100%, 0% 100%)',
              } as React.CSSProperties
            }
          />
          <div
            className="animate-spotlight-sway absolute -top-12 left-1/2 -translate-x-1/2 h-[96vh] w-[32vw]"
            style={
              {
                '--beam-from': '-3deg',
                '--beam-to': '3deg',
                '--beam-dur': '4.6s',
                background: `linear-gradient(180deg, rgba(254,240,138,0.44) 0%, ${winnerMascot.glowRgba.replace('0.85', '0.16')} 58%, transparent 100%)`,
                clipPath: 'polygon(40% 0%, 60% 0%, 100% 100%, 0% 100%)',
              } as React.CSSProperties
            }
          />
          <div
            className="animate-spotlight-sway absolute -top-12 right-[22%] h-[92vh] w-[26vw]"
            style={
              {
                '--beam-from': '14deg',
                '--beam-to': '4deg',
                '--beam-dur': '5.8s',
                background:
                  'linear-gradient(180deg, rgba(56,189,248,0.30) 0%, rgba(56,189,248,0.07) 62%, transparent 100%)',
                clipPath: 'polygon(42% 0%, 58% 0%, 100% 100%, 0% 100%)',
              } as React.CSSProperties
            }
          />

          {/* 2. Falling Confetti Ribbons */}
          {CONFETTI_PIECES.map((c) => (
            <span
              key={c.id}
              className="animate-confetti-fall absolute top-0 rounded-[2px]"
              style={
                {
                  left: c.left,
                  width: `${c.width}px`,
                  height: `${c.height}px`,
                  backgroundColor: c.color,
                  boxShadow: `0 0 8px ${c.color}88`,
                  '--confetti-drift': c.drift,
                  '--confetti-dur': c.dur,
                  '--confetti-delay': c.delay,
                } as React.CSSProperties
              }
            />
          ))}

          {/* 3. Celebratory Fireworks */}
          {FIREWORK_BURSTS.map((fw, idx) => (
            <div key={idx} className="absolute" style={{ left: fw.left, top: fw.top }}>
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const tx = Math.round(Math.cos(rad) * 68);
                const ty = Math.round(Math.sin(rad) * 68);
                return (
                  <span
                    key={deg}
                    className="absolute h-2.5 w-2.5 rounded-full"
                    style={
                      {
                        backgroundColor: idx % 2 === 0 ? fw.color : winnerMascot.primaryColor,
                        boxShadow: `0 0 10px ${fw.color}`,
                        '--tx': `${tx}px`,
                        '--ty': `${ty}px`,
                        animation: `fireworkBurst 1.9s cubic-bezier(0.16, 1, 0.3, 1) ${fw.delay} infinite`,
                      } as React.CSSProperties
                    }
                  />
                );
              })}
            </div>
          ))}
        </div>

        <div className="tv-safe-zone relative z-20 flex h-full w-full flex-col justify-between gap-2.5">
          {/* Top Bar */}
          <div className="flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-5 w-5 text-amber-300" />
              <span className="font-display text-sm xl:text-lg font-extrabold text-amber-300 tracking-wide">
                {unresolvedTie
                  ? `HÒA ĐIỂM KỊCH TÍNH · PHÂN ĐỊNH CHIẾN THẮNG (${match.config.totalRounds} CÂU)`
                  : `BỤC VINH QUANG 1-2-3 · THI ĐẤU 2 ĐỘI (${match.config.totalRounds} CÂU)`}
              </span>
            </div>
            <UtilityControls
              muted={save.audio.muted}
              isFullscreen={isFullscreen}
              onToggleMute={onToggleMute}
              onToggleFullscreen={onToggleFullscreen}
            />
          </div>

          {/* Title Headline / Tie-Breaker Action Row */}
          <div className="shrink-0 flex flex-col items-center text-center animate-victory-banner">
            {unresolvedTie ? (
              <>
                <div className="font-display text-2xl xl:text-4xl font-black text-amber-300 drop-shadow-[0_0_22px_rgba(250,204,21,0.75)]">
                  ⚡ HÒA ĐIỂM KỊCH TÍNH! ({t1.score.toLocaleString('vi-VN')} - {t2.score.toLocaleString('vi-VN')}) ⚡
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('boss_cutin');
                      onStartSuddenDeath();
                    }}
                    className="tv-focusable btn-3d-cta clip-angled-sm flex items-center gap-2 bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 px-5 py-2.5 text-sm xl:text-base font-black text-slate-950 cursor-pointer whitespace-nowrap"
                    style={{ '--cta-ledge': '#9a3412' } as React.CSSProperties}
                  >
                    <Swords className="h-5 w-5" />
                    <span>Đấu Câu Hỏi Phụ Quyết Định (Sudden Death)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      onResolveTieBySubstats();
                    }}
                    className="tv-focusable btn-3d-cta clip-angled-sm flex items-center gap-2 bg-sky-500 hover:bg-sky-400 px-5 py-2.5 text-sm xl:text-base font-black text-slate-950 cursor-pointer whitespace-nowrap"
                    style={{ '--cta-ledge': '#0369a1' } as React.CSSProperties}
                  >
                    <Scale className="h-5 w-5" />
                    <span>Xét Chỉ Số Phụ (So Boss / Quái Thú)</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 text-xs xl:text-sm font-extrabold uppercase tracking-widest text-amber-300">
                  <Sparkles className="h-4 w-4" />
                  <span>
                    {isTrueDraw
                      ? 'NGANG TÀI NGANG SỨC TUYỆT ĐỐI'
                      : `NHÀ VÔ ĐỊCH ĐẠI CHIẾN · ${winnerMascot.name.toUpperCase()}`}
                  </span>
                  <Sparkles className="h-4 w-4" />
                </div>
                <h1 className="font-display text-3xl xl:text-5xl font-black text-white drop-shadow-[0_4px_24px_rgba(250,204,21,0.45)]">
                  {isTrueDraw ? 'HÒA NHAU NGOẠN MỤC!' : winner?.name}
                </h1>
                {match.tieBreakReason && (
                  <div className="mt-1 text-xs xl:text-sm font-bold text-amber-200">
                    {match.tieBreakReason}
                  </div>
                )}
              </>
            )}
          </div>

          {/* ==================== STAGING: TIERED 1-2-3 VICTORY PODIUM ==================== */}
          <div className="flex flex-1 min-h-0 w-full max-w-6xl mx-auto flex-col justify-end gap-3">
            <div className="grid grid-cols-12 items-end gap-3 xl:gap-5 flex-1 min-h-0">
              {/* PODIUM #2 (SILVER — LEFT, 4 cols) */}
              {(() => {
                const secondTeam = runnerUp ?? t2;
                const secondMascot = runnerUp ? runnerUpMascot : mascot2;
                const st = getTeamStats(secondTeam);
                return (
                  <div
                    className="animate-podium-rise col-span-4 flex flex-col items-center justify-end h-full"
                    style={{ '--podium-delay': '140ms' } as React.CSSProperties}
                  >
                    <div className="mb-1.5 flex flex-col items-center">
                      <TeamMascotArtwork
                        mascotId={secondMascot.id}
                        active={unresolvedTie || isTrueDraw}
                        showAura={unresolvedTie || isTrueDraw}
                        className="h-20 w-20 xl:h-24 xl:w-24"
                      />
                    </div>
                    <div
                      className="jrpg-panel-gold clip-angled-sm w-full !border-slate-300/85 bg-gradient-to-b from-slate-800/92 to-slate-950/95 p-3 xl:p-4 text-center space-y-1.5"
                      style={{ minHeight: '148px' }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display rounded-md bg-slate-200 px-2.5 py-0.5 text-xs xl:text-sm font-black text-slate-950">
                          {unresolvedTie || isTrueDraw ? '#1 ĐỒNG HẠNG' : 'HẠNG 2 · Á QUÂN'}
                        </span>
                        <span className="text-xs font-bold text-slate-300">
                          {secondMascot.name}
                        </span>
                      </div>
                      <div
                        className="font-display text-lg xl:text-2xl font-black truncate"
                        style={{ color: secondMascot.primaryColor }}
                      >
                        {secondTeam.name}
                      </div>
                      <div className="font-display text-2xl xl:text-3xl font-black text-white tabular-nums">
                        {secondTeam.score.toLocaleString('vi-VN')} <span className="text-sm text-slate-300">điểm</span>
                      </div>
                      <div className="flex items-center justify-center gap-3 text-xs font-bold text-slate-300 tabular-nums pt-0.5">
                        <span className="flex items-center gap-1 text-emerald-300">
                          <Target className="h-3.5 w-3.5" />
                          {st.accuracy}% ({secondTeam.correctCount}/{st.turns})
                        </span>
                        <span className="flex items-center gap-1 text-amber-300">
                          <Flame className="h-3.5 w-3.5 fill-orange-400 text-orange-400" />
                          x{st.maxCombo}
                        </span>
                        <span>{secondTeam.capturedCount} thú</span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* PODIUM #1 (TALL GOLD CHAMPION — CENTER, 4 cols) */}
              {(() => {
                const firstTeam = winner ?? t1;
                const firstMascot = winner ? winnerMascot : mascot1;
                const st = getTeamStats(firstTeam);
                return (
                  <div
                    className="animate-podium-rise col-span-4 flex flex-col items-center justify-end h-full"
                    style={{ '--podium-delay': '0ms' } as React.CSSProperties}
                  >
                    <div className="relative mb-1.5 flex flex-col items-center">
                      <div
                        className="pointer-events-none absolute -inset-4 rounded-full blur-2xl opacity-75"
                        style={{
                          background: `radial-gradient(circle, ${firstMascot.glowRgba} 0%, rgba(250,204,21,0.35) 55%, transparent 75%)`,
                        }}
                      />
                      <div className="relative z-10 mb-0.5 flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-amber-200 to-amber-500 text-slate-950 shadow-[0_0_24px_rgba(250,204,21,0.9)]">
                        {unresolvedTie ? <Zap className="h-5 w-5 fill-slate-950" /> : <Crown className="h-5 w-5" />}
                      </div>
                      <TeamMascotArtwork
                        mascotId={firstMascot.id}
                        active
                        showAura
                        showSparks
                        celebrating={!unresolvedTie}
                        className="relative z-10 h-24 w-24 xl:h-30 xl:w-30"
                      />
                    </div>

                    <div
                      className="jrpg-panel-gold clip-angled w-full !border-amber-300 bg-gradient-to-b from-amber-500/28 via-slate-900/95 to-slate-950/95 p-3.5 xl:p-5 text-center space-y-1.5 shadow-[0_0_45px_rgba(250,204,21,0.4)]"
                      style={{ minHeight: '190px' }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display inline-flex items-center gap-1 rounded-md bg-gradient-to-r from-amber-300 to-yellow-400 px-2.5 py-0.5 text-xs xl:text-sm font-black text-slate-950 shadow">
                          <Crown className="h-3.5 w-3.5" />
                          <span>{unresolvedTie || isTrueDraw ? '#1 ĐỒNG HẠNG' : 'HẠNG 1 · VÔ ĐỊCH'}</span>
                        </span>
                        <span className="text-xs font-extrabold text-amber-200">
                          {firstMascot.name}
                        </span>
                      </div>
                      <div
                        className="font-display text-xl xl:text-3xl font-black truncate"
                        style={{ color: firstMascot.primaryColor }}
                      >
                        {firstTeam.name}
                      </div>
                      <div className="font-display text-3xl xl:text-4xl font-black text-white tabular-nums drop-shadow">
                        {firstTeam.score.toLocaleString('vi-VN')} <span className="text-sm text-amber-200">điểm</span>
                      </div>
                      <div className="flex items-center justify-center gap-3 text-xs xl:text-sm font-bold text-slate-200 tabular-nums pt-1">
                        <span className="flex items-center gap-1 text-emerald-300">
                          <Target className="h-4 w-4" />
                          {st.accuracy}% ({firstTeam.correctCount}/{st.turns})
                        </span>
                        <span className="flex items-center gap-1 text-amber-300">
                          <Flame className="h-4 w-4 fill-orange-400 text-orange-400" />
                          x{st.maxCombo}
                        </span>
                        <span className="text-sky-300">{firstTeam.capturedCount} thú</span>
                      </div>
                      {st.bosses > 0 && (
                        <div className="text-xs font-extrabold text-amber-300">
                          ★ Thu phục {st.bosses} Boss Huyền Thoại
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* PODIUM #3 (BRONZE CLASS MVP / TOP CAPTURED MONSTER — RIGHT, 4 cols) */}
              <div
                className="animate-podium-rise col-span-4 flex flex-col items-center justify-end h-full"
                style={{ '--podium-delay': '260ms' } as React.CSSProperties}
              >
                <div className="mb-1.5 flex flex-col items-center">
                  {mvpMonster ? (
                    <div className="animate-float-idle">
                      <MonsterArtwork
                        monster={mvpMonster}
                        className="h-20 w-20 xl:h-24 xl:w-24"
                      />
                    </div>
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-amber-500/60 bg-slate-900/90 text-amber-300">
                      <Award className="h-10 w-10" />
                    </div>
                  )}
                </div>
                <div
                  className="jrpg-panel-gold clip-angled-sm w-full !border-amber-600/85 bg-gradient-to-b from-amber-950/60 to-slate-950/95 p-3 xl:p-4 text-center space-y-1.5"
                  style={{ minHeight: '124px' }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display rounded-md bg-amber-600 px-2.5 py-0.5 text-xs xl:text-sm font-black text-white">
                      HẠNG 3 · TINH THẦN LỚP
                    </span>
                    <span className="text-xs font-bold text-amber-300">MVP</span>
                  </div>
                  <div className="font-display text-base xl:text-xl font-black text-amber-200 truncate">
                    {mvpMonster ? `Chiến Tích: ${mvpMonster.name}` : 'Cả Lớp Xuất Sắc!'}
                  </div>
                  <div className="flex items-center justify-center gap-3 text-xs xl:text-sm font-bold text-slate-200 tabular-nums">
                    <span className="text-emerald-300">Độ chính xác {classAccuracyPct}%</span>
                    <span aria-hidden="true" className="text-slate-500">·</span>
                    <span className="text-sky-300">{totalClassCaught} Tinh Linh</span>
                    {totalClassBosses > 0 && (
                      <>
                        <span aria-hidden="true" className="text-slate-500">·</span>
                        <span className="text-amber-300">{totalClassBosses} Boss</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* FULL CLASS CAPTURED MONSTERS SHOWCASE GRID */}
            <div className="anime-glass clip-angled-sm shrink-0 px-4 py-2.5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2 text-xs xl:text-sm font-extrabold text-amber-300">
                  <Sparkles className="h-4 w-4" />
                  <span>
                    BỘ SƯU TẬP TINH LINH CẢ LỚP VỪA THU PHỤC ({totalClassCaught} LINH THÚ)
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs font-bold">
                  <span style={{ color: mascot1.primaryColor }}>
                    ● {t1.name}: {t1.capturedCount}
                  </span>
                  <span style={{ color: mascot2.primaryColor }}>
                    ● {t2.name}: {t2.capturedCount}
                  </span>
                </div>
              </div>

              {allCapturedEntries.length > 0 ? (
                <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                  {allCapturedEntries.map((entry) => {
                    const m = MONSTER_MAP[entry.monsterId];
                    if (!m) return null;
                    const isBoss = m.rarity === 'legendary';
                    return (
                      <div
                        key={entry.key}
                        title={`${m.name} — Thu phục bởi ${entry.teamName}`}
                        className="relative flex flex-col items-center justify-center rounded-xl border-2 bg-slate-900/90 px-2 py-1 shrink-0 min-w-[68px]"
                        style={{
                          borderColor: isBoss ? '#fcd34d' : entry.teamColor,
                          boxShadow: isBoss
                            ? '0 0 12px rgba(250,204,21,0.55)'
                            : undefined,
                        }}
                      >
                        <MonsterArtwork monster={m} className="h-10 w-10 xl:h-11 xl:w-11" />
                        <span className="mt-0.5 text-[10px] font-bold text-slate-200 max-w-[64px] truncate">
                          {m.name}
                        </span>
                        {isBoss && (
                          <Crown className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 text-amber-300 fill-amber-300 drop-shadow" />
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-xs xl:text-sm italic text-slate-400 py-1">
                  Chưa thu phục được Tinh Linh nào trong trận này — hãy thử sức lại nhé!
                </div>
              )}
              {/* Compact Per-Section Skill Accuracy Strip (Flags < 70% as "Cần ôn thêm") */}
              {match.sectionStats && Object.keys(match.sectionStats).length > 0 && (
                <div className="mt-2 pt-2 border-t border-slate-700/70 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-sky-300 shrink-0">
                    Kỹ năng:
                  </span>
                  {Object.entries(match.sectionStats).map(([sec, st]) => {
                    const pct = st.total > 0 ? Math.round((st.correct / st.total) * 100) : 100;
                    const needsReview = pct < 70;
                    return (
                      <span
                        key={sec}
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                          needsReview
                            ? 'border-rose-400/70 bg-rose-950/70 text-rose-200'
                            : 'border-emerald-400/55 bg-emerald-950/60 text-emerald-200'
                        }`}
                      >
                        {sec}: {pct}% ({st.correct}/{st.total})
                        {needsReview ? ' · Cần ôn thêm' : ''}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Tactile 3D Actions */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 xl:gap-3 shrink-0 pb-1">
            {(match.missedItems?.length ?? 0) > 0 && onStartRedemption && (
              <button
                type="button"
                onClick={() => {
                  audioEngine.playSfx('boss_cutin');
                  onStartRedemption();
                }}
                className="tv-focusable btn-3d-cta clip-angled-sm flex items-center gap-2 bg-gradient-to-r from-rose-500 via-orange-500 to-amber-400 px-5 py-2.5 text-sm xl:text-base font-black text-slate-950 cursor-pointer whitespace-nowrap"
                style={{ '--cta-ledge': '#9f1239' } as React.CSSProperties}
              >
                <Swords className="h-5 w-5" />
                <span>Vòng Phục Thù (Giải Cứu {match.missedItems?.length} Tinh Linh)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                audioEngine.playSfx('capture_success');
                const sorted = [...match.teams].sort((a, b) => b.score - a.score);
                exportZaloSummaryPng({
                  lessonTitle: `${save.activeSelection.className} · ${save.activeSelection.testName}`,
                  stageLabel: match.stageLabel || `Thi Đấu 2 Đội (${match.config.totalRounds} câu)`,
                  modeLabel:
                    match.turnMode === 'all_team' ? 'ĐỒNG LOẠT CẢ LỚP' : 'ĐỐI KHÁNG 2 ĐỘI',
                  entries: sorted.map((tm) => {
                    const st = getTeamStats(tm);
                    const msc = getTeamMascot(tm.mascotId);
                    return {
                      name: tm.name,
                      score: tm.score,
                      capturedCount: tm.capturedCount,
                      accuracy: st.accuracy,
                      maxStreak: st.maxCombo,
                      accentColor: msc.primaryColor,
                      subtitle: msc.name,
                    };
                  }),
                  sectionStats: match.sectionStats ?? {},
                });
                onShowToast?.(
                  'ok',
                  '📸 Đã tải ảnh tổng kết Tong_Ket_Tinh_Linh_Dai_Chien.png sẵn sàng gửi Zalo!'
                );
              }}
              className="tv-focusable btn-3d-cta clip-angled-sm flex items-center gap-2 bg-gradient-to-r from-emerald-400 to-cyan-300 px-5 py-2.5 text-sm xl:text-base font-black text-slate-950 cursor-pointer whitespace-nowrap"
              style={{ '--cta-ledge': '#047857' } as React.CSSProperties}
            >
              <Camera className="h-5 w-5" />
              <span>Tải Ảnh Tổng Kết Gửi Zalo (.PNG)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                audioEngine.playSfx('click');
                onPlayAgain();
              }}
              className="tv-focusable btn-3d-cta clip-angled-sm flex items-center gap-2 bg-gradient-to-r from-amber-400 to-orange-500 px-5 py-2.5 text-sm xl:text-base font-black text-slate-950 cursor-pointer whitespace-nowrap"
              style={{ '--cta-ledge': '#b45309' } as React.CSSProperties}
            >
              <RotateCcw className="h-5 w-5" />
              <span>Chơi Lại</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playSfx('click');
                onChangeSetup();
              }}
              className="tv-focusable btn-3d-cta clip-angled-sm flex items-center gap-2 bg-sky-500 hover:bg-sky-400 px-5 py-2.5 text-sm xl:text-base font-black text-slate-950 cursor-pointer whitespace-nowrap"
              style={{ '--cta-ledge': '#0369a1' } as React.CSSProperties}
            >
              <SlidersHorizontal className="h-5 w-5" />
              <span>Đổi Đề / Thiết Lập</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playSfx('click');
                onGoHome();
              }}
              className="tv-focusable btn-3d-cta clip-angled-sm flex items-center gap-2 bg-slate-900/90 border border-slate-500 px-5 py-2.5 text-sm xl:text-base font-bold text-slate-100 hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              style={{ '--cta-ledge': '#0f172a' } as React.CSSProperties}
            >
              <Home className="h-5 w-5 text-sky-400" />
              <span>Màn Hình Chính</span>
            </button>
          </div>
        </div>
      </StageBackdrop>
    </div>
  );
};
