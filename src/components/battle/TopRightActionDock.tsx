import React from 'react';
import { CaptureOrbTier, Inventory, ShopItemId } from '../../types/game';
import { ItemSprite } from '../art/AnimeUiSprites';

interface TopRightActionDockProps {
  mode: 'solo' | 'party';
  inventory: Inventory;
  disabled: boolean;
  compact?: boolean;
  activeOrbTier: CaptureOrbTier;
  onSelectOrbTier: (tier: CaptureOrbTier) => void;
  onUseSupportItem: (item: Exclude<ShopItemId, 'orb' | 'great_orb' | 'master_orb' | 'stasis_net'>) => void;
  fiftyUsed: boolean;
  timeDisabled: boolean;
  hintActive: boolean;
  comboShieldArmed: boolean;
  doubleScoreArmed: boolean;
  evolutionStoneArmed: boolean;
  partyUsedOrbs: { great: boolean; master: boolean };
}

/**
 * Thanh Vật Phẩm & Trợ Giúp Độc Lập góc trên bên phải chuẩn Tivi 16:9 (72px × 72px).
 * - 6 ô chủ lực: Cầu Thường [Q], Cầu Siêu Cấp [W], Cầu Huyền Thoại [M], 50/50 [Z], Đóng Băng [X], Gợi Ý [G].
 * - 3 thẻ chiến thuật bổ trợ: Khiên Combo [V], ×2 Điểm [N], Đá Tiến Hóa [U].
 */
export const TopRightActionDock: React.FC<TopRightActionDockProps> = ({
  mode,
  inventory,
  disabled,
  compact = false,
  activeOrbTier,
  onSelectOrbTier,
  onUseSupportItem,
  fiftyUsed,
  timeDisabled,
  hintActive,
  comboShieldArmed,
  doubleScoreArmed,
  evolutionStoneArmed,
  partyUsedOrbs,
}) => {
  const orbTiles: Array<{
    tier: CaptureOrbTier;
    itemId: 'orb' | 'great_orb' | 'master_orb';
    label: string;
    hotkey: string;
    count: number;
    available: boolean;
    activeRing: string;
    readyRing: string;
    tooltip: string;
  }> = [
    {
      tier: 'basic',
      itemId: 'orb',
      label: 'Thường',
      hotkey: 'Q',
      count: inventory.orbs,
      available: mode === 'party' ? true : inventory.orbs > 0,
      activeRing:
        'border-sky-300 bg-sky-500/30 shadow-[0_0_20px_rgba(56,189,248,0.75)] ring-1 ring-sky-200/80',
      readyRing:
        'border-sky-400/50 bg-slate-900/90 hover:border-sky-300 hover:bg-slate-800/95 shadow-[0_0_10px_rgba(56,189,248,0.22)]',
      tooltip: 'Cầu Thường [Q]: Thu phục tiêu chuẩn',
    },
    {
      tier: 'great',
      itemId: 'great_orb',
      label: 'Siêu Cấp',
      hotkey: 'W',
      count: inventory.great_orb,
      available: mode === 'party' ? !partyUsedOrbs.great : inventory.great_orb > 0,
      activeRing:
        'border-amber-300 bg-amber-500/30 shadow-[0_0_20px_rgba(251,191,36,0.82)] ring-1 ring-amber-200/80',
      readyRing:
        'border-amber-400/55 bg-slate-900/90 hover:border-amber-300 hover:bg-slate-800/95 shadow-[0_0_12px_rgba(251,191,36,0.25)]',
      tooltip: 'Cầu Siêu Cấp [W]: +50 điểm thưởng & phá liền 2 lớp Khiên Boss!',
    },
    {
      tier: 'master',
      itemId: 'master_orb',
      label: 'Huyền Thoại',
      hotkey: 'O',
      count: inventory.master_orb,
      available: mode === 'party' ? !partyUsedOrbs.master : inventory.master_orb > 0,
      activeRing:
        'border-fuchsia-300 bg-fuchsia-500/30 shadow-[0_0_22px_rgba(232,121,249,0.85)] ring-1 ring-fuchsia-200/80',
      readyRing:
        'border-fuchsia-400/55 bg-slate-900/90 hover:border-fuchsia-300 hover:bg-slate-800/95 shadow-[0_0_12px_rgba(232,121,249,0.28)]',
      tooltip: 'Cầu Huyền Thoại [O]: Phá toàn bộ Khiên Boss & thu phục 100% ngay lập tức!',
    },
  ];

  const primarySupports: Array<{
    id: 'fifty_fifty' | 'time_crystal' | 'hint_lens';
    label: string;
    hotkey: string;
    count: number;
    active: boolean;
    available: boolean;
    activeRing: string;
    readyRing: string;
    tooltip: string;
  }> = [
    {
      id: 'fifty_fifty',
      label: '50/50',
      hotkey: 'Z',
      count: inventory.fifty_fifty,
      active: fiftyUsed,
      available: !fiftyUsed && (mode === 'party' ? true : inventory.fifty_fifty > 0),
      activeRing: 'border-amber-300 bg-amber-500/25 shadow-[0_0_16px_rgba(251,191,36,0.65)]',
      readyRing:
        'border-amber-400/50 bg-slate-900/90 hover:border-amber-300 hover:bg-slate-800/95 shadow-[0_0_10px_rgba(251,191,36,0.22)]',
      tooltip: 'Trợ Giúp 50/50 [Z]: Loại ngay 2 đáp án sai',
    },
    {
      id: 'time_crystal',
      label: 'Đóng Băng',
      hotkey: 'X',
      count: inventory.time_crystal,
      active: false,
      available: !timeDisabled && (mode === 'party' ? true : inventory.time_crystal > 0),
      activeRing: 'border-cyan-300 bg-cyan-500/25 shadow-[0_0_16px_rgba(103,232,249,0.75)]',
      readyRing:
        'border-cyan-400/50 bg-slate-900/90 hover:border-cyan-300 hover:bg-slate-800/95 shadow-[0_0_10px_rgba(56,189,248,0.22)]',
      tooltip: 'Đóng Băng Thời Gian [X]: +20 giây & đóng băng đồng hồ 5 giây',
    },
    {
      id: 'hint_lens',
      label: 'Gợi Ý',
      hotkey: 'G',
      count: inventory.hint_lens,
      active: hintActive,
      available: !hintActive && (mode === 'party' ? true : inventory.hint_lens > 0),
      activeRing: 'border-yellow-300 bg-yellow-400/25 shadow-[0_0_18px_rgba(250,204,21,0.75)]',
      readyRing:
        'border-yellow-400/50 bg-slate-900/90 hover:border-yellow-300 hover:bg-slate-800/95 shadow-[0_0_10px_rgba(250,204,21,0.22)]',
      tooltip: 'Lăng Kính Gợi Ý [G]: Soi sáng từ khóa dấu hiệu ngữ pháp trong câu hỏi',
    },
  ];

  const extraBuffs: Array<{
    id: 'combo_shield' | 'double_score' | 'evolution_stone';
    label: string;
    hotkey: string;
    count: number;
    active: boolean;
    available: boolean;
    activeRing: string;
    tooltip: string;
  }> = [
    {
      id: 'combo_shield',
      label: 'Khiên CB',
      hotkey: 'V',
      count: inventory.combo_shield,
      active: comboShieldArmed,
      available: !comboShieldArmed && (mode === 'party' ? true : inventory.combo_shield > 0),
      activeRing: 'border-emerald-300 bg-emerald-500/30 text-emerald-100 shadow-[0_0_14px_rgba(52,211,153,0.7)]',
      tooltip: 'Khiên Bảo Vệ Combo [V]: Giữ nguyên chuỗi Combo nếu chọn nhầm đáp án sai',
    },
    {
      id: 'double_score',
      label: '×2 Điểm',
      hotkey: 'N',
      count: inventory.double_score,
      active: doubleScoreArmed,
      available: !doubleScoreArmed && (mode === 'party' ? true : inventory.double_score > 0),
      activeRing: 'border-orange-300 bg-orange-500/30 text-orange-100 shadow-[0_0_14px_rgba(251,146,60,0.75)]',
      tooltip: 'Bùa Nhân Đôi Điểm [N]: Nhân đôi (×2) toàn bộ điểm ở lượt trả lời đúng này',
    },
    {
      id: 'evolution_stone',
      label: 'Đá Tiến Hóa',
      hotkey: 'U',
      count: inventory.evolution_stone ?? 0,
      active: evolutionStoneArmed,
      available:
        !evolutionStoneArmed && (mode === 'party' ? true : (inventory.evolution_stone ?? 0) > 0),
      activeRing:
        'border-fuchsia-300 bg-gradient-to-r from-amber-500/35 to-fuchsia-500/35 text-amber-100 shadow-[0_0_16px_rgba(232,121,249,0.8)]',
      tooltip:
        'Đá Tiến Hóa [U]: Tiến hóa ngay Tinh Linh vừa bắt trên sân khấu (+200 điểm Tiến Hóa). Đạt Combo ×3 cũng tự kích hoạt miễn phí!',
    },
  ];

  const tileSize = compact
    ? 'w-[58px] h-[58px] xl:w-[66px] xl:h-[66px]'
    : 'w-[64px] h-[64px] xl:w-[72px] xl:h-[72px]';
  const spriteSize = compact ? 'h-7 w-7 xl:h-8 xl:w-8' : 'h-8 w-8 xl:h-10 xl:w-10';

  return (
    <div className="pointer-events-auto flex flex-col items-end gap-1">
      {/* Main 6-Tile TV Action Dock (72x72 on 1080p TV) */}
      <div className="anime-glass flex items-center gap-1.5 rounded-2xl p-1.5 shadow-2xl">
        {/* 3 Pokeballs [Q] [W] [M] */}
        {orbTiles.map((orb) => {
          const isSelected = activeOrbTier === orb.tier;
          const isDisabled = disabled || (!orb.available && !isSelected);
          return (
            <button
              key={orb.tier}
              type="button"
              disabled={isDisabled}
              onClick={() => onSelectOrbTier(orb.tier)}
              title={orb.tooltip}
              className={`tv-focusable btn-juice relative flex flex-col items-center justify-center rounded-xl border-2 transition-all cursor-pointer ${tileSize} ${
                isSelected
                  ? `${orb.activeRing} scale-[1.04]`
                  : isDisabled
                    ? 'bg-slate-950/60 border-slate-800/80 opacity-35 cursor-not-allowed'
                    : orb.readyRing
              }`}
            >
              <span className="font-display absolute left-1 top-0.5 rounded bg-slate-950/85 px-1 text-[9px] xl:text-[10px] font-black text-sky-200 leading-tight">
                {orb.hotkey}
              </span>
              <span className="font-display absolute right-1 top-0.5 rounded bg-slate-950/90 px-1 text-[9px] xl:text-[10px] font-black text-amber-300 tabular-nums leading-tight">
                {mode === 'party' ? (orb.available ? 'SẴN' : 'HẾT') : `×${orb.count}`}
              </span>

              <ItemSprite itemId={orb.itemId} className={`juice-badge mt-1.5 ${spriteSize}`} />

              <span className="mt-0.5 text-[9px] xl:text-[10px] font-extrabold text-slate-100 leading-none whitespace-nowrap">
                {orb.label}
              </span>
            </button>
          );
        })}

        <div className="h-10 w-[1px] bg-slate-700/75 mx-0.5" aria-hidden="true" />

        {/* 3 Core Classroom Support Items [Z] [X] [G] */}
        {primarySupports.map((item) => {
          const isDisabled = disabled || !item.available;
          return (
            <button
              key={item.id}
              type="button"
              disabled={isDisabled}
              onClick={() => onUseSupportItem(item.id)}
              title={item.tooltip}
              className={`tv-focusable btn-juice relative flex flex-col items-center justify-center rounded-xl border-2 transition-all cursor-pointer ${tileSize} ${
                item.active
                  ? item.activeRing
                  : isDisabled
                    ? 'bg-slate-950/60 border-slate-800/80 opacity-35 cursor-not-allowed'
                    : item.readyRing
              }`}
            >
              <span className="font-display absolute left-1 top-0.5 rounded bg-slate-950/85 px-1 text-[9px] xl:text-[10px] font-black text-sky-200 leading-tight">
                {item.hotkey}
              </span>
              <span
                className={`font-display absolute right-1 top-0.5 rounded px-1 text-[9px] xl:text-[10px] font-black tabular-nums leading-tight ${
                  item.active
                    ? 'bg-emerald-400 text-slate-950'
                    : 'bg-slate-950/90 text-amber-300'
                }`}
              >
                {item.active ? 'BẬT' : mode === 'party' ? 'SẴN' : `×${item.count}`}
              </span>

              <ItemSprite itemId={item.id} className={`juice-badge mt-1.5 ${spriteSize}`} />

              <span className="mt-0.5 text-[9px] xl:text-[10px] font-extrabold text-slate-100 leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Slim Tactical Buff Strip: [V] Khiên Combo · [N] ×2 Điểm · [U] Đá Tiến Hóa */}
      <div className="flex items-center gap-1.5">
        {extraBuffs.map((buff) => {
          const isDisabled = disabled || !buff.available;
          return (
            <button
              key={buff.id}
              type="button"
              disabled={isDisabled}
              onClick={() => onUseSupportItem(buff.id)}
              title={buff.tooltip}
              className={`tv-focusable btn-juice flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[10px] xl:text-[11px] font-extrabold backdrop-blur-md transition-all cursor-pointer whitespace-nowrap ${
                buff.active
                  ? buff.activeRing
                  : isDisabled
                    ? 'bg-slate-950/65 border-slate-800/80 text-slate-500 opacity-45 cursor-not-allowed'
                    : 'bg-slate-950/85 border-slate-600/80 text-slate-100 hover:border-amber-300'
              }`}
            >
              <span className="font-display text-sky-300">[{buff.hotkey}]</span>
              <ItemSprite itemId={buff.id} className="h-4 w-4 shrink-0" />
              <span>{buff.label}</span>
              <span className="font-display text-amber-300 tabular-nums">
                {buff.active ? 'BẬT' : mode === 'party' ? 'SẴN' : `×${buff.count}`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
