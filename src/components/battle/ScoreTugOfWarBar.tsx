import React from 'react';
import { Zap } from 'lucide-react';
import { getTeamMascot } from '../../config/assetsConfig';
import { PartyTeam } from '../../types/game';
import { RollingNumber } from '../common/RollingNumber';

interface ScoreTugOfWarBarProps {
  team1: PartyTeam;
  team2: PartyTeam;
  suddenDeath?: boolean;
}

/**
 * Thanh Tỷ Số Đối Kháng Trung Tâm (Score Tug-of-War Bar) cho Tivi 16:9:
 * - Nửa trái mang màu chủ đạo của Linh vật Đội 1, nửa phải màu Linh vật Đội 2.
 * - Co giãn mượt theo tỷ lệ điểm số thực tế (hòa hoặc 0-0 -> 50% - 50% với tia sét VS ở giữa).
 */
export const ScoreTugOfWarBar: React.FC<ScoreTugOfWarBarProps> = ({
  team1,
  team2,
  suddenDeath = false,
}) => {
  const m1 = getTeamMascot(team1.mascotId);
  const m2 = getTeamMascot(team2.mascotId);

  const s1 = Math.max(0, team1.score);
  const s2 = Math.max(0, team2.score);
  const total = s1 + s2;

  // Smooth clamped ratio (18%..82%) so both sides always remain visible & dramatic on TV
  const leftPercent =
    total === 0 || s1 === s2
      ? 50
      : Math.max(18, Math.min(82, Math.round((s1 / total) * 100)));

  const diff = Math.abs(s1 - s2);
  const leader = s1 > s2 ? team1 : s2 > s1 ? team2 : null;
  const leaderMascot = leader ? getTeamMascot(leader.mascotId) : null;

  return (
    <div className="anime-glass clip-angled-sm flex flex-col gap-1 px-3 py-1.5 min-w-[200px] xl:min-w-[260px] max-w-[300px] w-full shadow-lg">
      {/* Top Row: Score Numbers + Lead / Tie Status */}
      <div className="flex items-center justify-between gap-2 text-[11px] xl:text-xs font-black">
        <span style={{ color: m1.primaryColor }} className="flex items-center gap-1 truncate">
          <RollingNumber value={s1} className="font-display text-xs xl:text-sm" />
        </span>

        {suddenDeath ? (
          <span className="flex items-center gap-1 rounded bg-amber-400/20 border border-amber-300/70 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300 animate-pulse whitespace-nowrap">
            <Zap className="h-3 w-3 fill-amber-300" />
            <span>SUDDEN DEATH</span>
          </span>
        ) : leader && leaderMascot ? (
          <span
            className="text-[10px] xl:text-[11px] font-extrabold whitespace-nowrap truncate"
            style={{ color: leaderMascot.primaryColor }}
          >
            {leader.name} +{diff}
          </span>
        ) : (
          <span className="text-[10px] xl:text-[11px] font-extrabold text-amber-300 whitespace-nowrap">
            CÂN BẰNG · 50 / 50
          </span>
        )}

        <span style={{ color: m2.primaryColor }} className="flex items-center gap-1 truncate">
          <RollingNumber value={s2} className="font-display text-xs xl:text-sm" />
        </span>
      </div>

      {/* Tug-of-War Neon Bar */}
      <div className="relative h-3.5 w-full overflow-visible rounded-full bg-slate-900/90 border border-slate-700/80 p-0.5">
        <div className="relative flex h-full w-full overflow-hidden rounded-full">
          {/* Team 1 Left Fill */}
          <div
            className="h-full transition-all duration-700 ease-out"
            style={{
              width: `${leftPercent}%`,
              background: `linear-gradient(90deg, ${m1.primaryColor}cc, ${m1.primaryColor})`,
              boxShadow: `0 0 12px ${m1.glowRgba}`,
            }}
          />
          {/* Team 2 Right Fill */}
          <div
            className="h-full flex-1 transition-all duration-700 ease-out"
            style={{
              background: `linear-gradient(90deg, ${m2.primaryColor}, ${m2.primaryColor}cc)`,
              boxShadow: `0 0 12px ${m2.glowRgba}`,
            }}
          />
        </div>

        {/* Center / Dynamic VS Lightning Bolt Emblem */}
        <div
          className="pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-all duration-700 ease-out z-10"
          style={{ left: `${leftPercent}%` }}
        >
          <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-amber-200 bg-slate-950 shadow-[0_0_12px_rgba(250,204,21,0.9)]">
            <Zap className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
          </div>
        </div>
      </div>
    </div>
  );
};
