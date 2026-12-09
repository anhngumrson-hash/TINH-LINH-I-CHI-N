import { MONSTER_MAP } from '../data/monsters';
import { Monster, PartyTeam, Rarity } from '../types/game';

export interface ScoreBreakdownChip {
  label: string;
  points: number;
  tone: 'base' | 'speed' | 'combo' | 'penalty';
}

export interface ScoreBreakdown {
  totalPoints: number;
  basePoints: number;
  speedBonus: number;
  speedLabel: string | null;
  comboBonus: number;
  comboLabel: string | null;
  chips: ScoreBreakdownChip[];
  isPenalty?: boolean;
}

export interface CalculateScoreParams {
  rarity: Rarity;
  isShieldBreak: boolean;
  timeLeft: number;
  maxTime: number;
  isUnlimitedTime: boolean;
  nextStreak: number;
}

/**
 * Công thức tính điểm chuẩn & minh bạch cho cả Chơi Đơn và Thi Đấu 2 Đội:
 * 1. Điểm Cơ Bản (Base):
 *    - Thú Thường (common): +100
 *    - Thú Hiếm (rare): +200
 *    - Boss Huyền Thoại (legendary): +100 khi phá 1 lớp Khiên, +400 khi kết liễu & thu phục
 * 2. Điểm Thưởng Tốc Độ (Speed Bonus - khi có bật đồng hồ):
 *    - Còn > 70% thời gian: +50 (Tia Chớp ⚡)
 *    - Còn 40% - 70% thời gian: +25 (Nhanh Nhẹn 💨)
 *    - Dưới 40% hoặc tắt đồng hồ: +0
 * 3. Điểm Thưởng Chuỗi Thắng (Combo Streak Bonus):
 *    - Combo x2: +30
 *    - Combo x3: +60
 *    - Combo x4+: +100 (Bùng Cháy 🔥)
 */
export function calculateCorrectScore({
  rarity,
  isShieldBreak,
  timeLeft,
  maxTime,
  isUnlimitedTime,
  nextStreak,
}: CalculateScoreParams): ScoreBreakdown {
  let basePoints = 100;
  let baseLabel = 'Thú Thường';

  if (rarity === 'legendary') {
    if (isShieldBreak) {
      basePoints = 100;
      baseLabel = 'Phá Khiên Boss';
    } else {
      basePoints = 400;
      baseLabel = 'Thu Phục Boss';
    }
  } else if (rarity === 'rare') {
    basePoints = 200;
    baseLabel = 'Thú Hiếm';
  }

  let speedBonus = 0;
  let speedLabel: string | null = null;
  if (!isUnlimitedTime && maxTime > 0) {
    const ratio = timeLeft / maxTime;
    if (ratio > 0.7) {
      speedBonus = 50;
      speedLabel = 'Tia Chớp ⚡';
    } else if (ratio >= 0.4) {
      speedBonus = 25;
      speedLabel = 'Nhanh Nhẹn 💨';
    }
  }

  let comboBonus = 0;
  let comboLabel: string | null = null;
  if (nextStreak >= 4) {
    comboBonus = 100;
    comboLabel = `Combo x${nextStreak} 🔥`;
  } else if (nextStreak === 3) {
    comboBonus = 60;
    comboLabel = 'Combo x3 🔥';
  } else if (nextStreak === 2) {
    comboBonus = 30;
    comboLabel = 'Combo x2';
  }

  const chips: ScoreBreakdownChip[] = [
    { label: `+${basePoints} ${baseLabel}`, points: basePoints, tone: 'base' },
  ];

  if (speedBonus > 0 && speedLabel) {
    chips.push({
      label: `+${speedBonus} ${speedLabel}`,
      points: speedBonus,
      tone: 'speed',
    });
  }

  if (comboBonus > 0 && comboLabel) {
    chips.push({
      label: `+${comboBonus} ${comboLabel}`,
      points: comboBonus,
      tone: 'combo',
    });
  }

  return {
    totalPoints: basePoints + speedBonus + comboBonus,
    basePoints,
    speedBonus,
    speedLabel,
    comboBonus,
    comboLabel,
    chips,
  };
}

export const WRONG_ANSWER_PENALTY_POINTS = 50;

export function calculateWrongPenalty(penaltyEnabled: boolean): ScoreBreakdown | null {
  if (!penaltyEnabled) return null;
  return {
    totalPoints: -WRONG_ANSWER_PENALTY_POINTS,
    basePoints: -WRONG_ANSWER_PENALTY_POINTS,
    speedBonus: 0,
    speedLabel: null,
    comboBonus: 0,
    comboLabel: null,
    isPenalty: true,
    chips: [
      {
        label: `-${WRONG_ANSWER_PENALTY_POINTS} Phạt trả lời sai`,
        points: -WRONG_ANSWER_PENALTY_POINTS,
        tone: 'penalty',
      },
    ],
  };
}

export function countCapturedBosses(monsterIds: string[] = []): number {
  return monsterIds.reduce((count, id) => {
    const m: Monster | undefined = MONSTER_MAP[id];
    return count + (m?.rarity === 'legendary' ? 1 : 0);
  }, 0);
}

/**
 * Xét chỉ số phụ khi 2 đội hòa điểm:
 * Ưu tiên: Số Boss Huyền Thoại bắt được -> Tổng số Quái thú bắt được -> Số câu đúng -> Chuỗi Combo dài nhất
 */
export function resolveTieBySubstats(
  t1: PartyTeam,
  t2: PartyTeam
): { winner: PartyTeam | null; reason: string } {
  const b1 = countCapturedBosses(t1.capturedMonsters);
  const b2 = countCapturedBosses(t2.capturedMonsters);
  if (b1 !== b2) {
    const win = b1 > b2 ? t1 : t2;
    return {
      winner: win,
      reason: `Hơn số Boss Huyền Thoại thu phục (${Math.max(b1, b2)} vs ${Math.min(b1, b2)})`,
    };
  }

  if (t1.capturedCount !== t2.capturedCount) {
    const win = t1.capturedCount > t2.capturedCount ? t1 : t2;
    return {
      winner: win,
      reason: `Hơn tổng số Quái Thú bắt được (${Math.max(t1.capturedCount, t2.capturedCount)} vs ${Math.min(t1.capturedCount, t2.capturedCount)})`,
    };
  }

  if (t1.correctCount !== t2.correctCount) {
    const win = t1.correctCount > t2.correctCount ? t1 : t2;
    return {
      winner: win,
      reason: `Hơn số câu trả lời đúng (${Math.max(t1.correctCount, t2.correctCount)} vs ${Math.min(t1.correctCount, t2.correctCount)})`,
    };
  }

  const m1 = t1.maxStreak ?? 0;
  const m2 = t2.maxStreak ?? 0;
  if (m1 !== m2) {
    const win = m1 > m2 ? t1 : t2;
    return {
      winner: win,
      reason: `Hơn chuỗi Combo dài nhất (x${Math.max(m1, m2)} vs x${Math.min(m1, m2)})`,
    };
  }

  return {
    winner: null,
    reason: 'Mọi chỉ số phụ (Boss, số Thú, câu đúng, Combo) đều ngang bằng tuyệt đối!',
  };
}
