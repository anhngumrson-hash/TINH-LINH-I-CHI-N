import React, { useMemo } from 'react';
import { CheckCircle2, Crown, Flame, Shield, Sparkles, X, Zap } from 'lucide-react';
import { getSelectionKey } from '../../data/questions';
import { audioEngine } from '../../services/audioEngine';
import {
  BattleStageLaunch,
  QuestionItem,
  RegionInfo,
  SaveData,
} from '../../types/game';

export const STAGE_CHUNK_SIZE = 12;

export interface ComputedStage {
  index: number;
  stageId: string;
  stageKey: string;
  title: string;
  subtitle: string;
  startIndex: number; // 1-based
  endIndex: number; // 1-based
  questions: QuestionItem[];
  isBossStage: boolean;
}

/**
 * Tự động chia bộ đề hiện tại thành các chặng nối tiếp nhau (mỗi chặng 12 câu hỏi).
 * Chặng cuối cùng luôn là "Chặng Boss Đại Chiến".
 */
export function buildRegionStages(
  pool: QuestionItem[],
  regionId: RegionInfo['id'],
  testKey: string
): ComputedStage[] {
  if (pool.length === 0) return [];
  const chunks: QuestionItem[][] = [];
  for (let i = 0; i < pool.length; i += STAGE_CHUNK_SIZE) {
    chunks.push(pool.slice(i, i + STAGE_CHUNK_SIZE));
  }

  let runningStart = 1;
  return chunks.map((qs, idx) => {
    const isLast = idx === chunks.length - 1;
    const startIdx = runningStart;
    const endIdx = runningStart + qs.length - 1;
    runningStart = endIdx + 1;

    const stageId = isLast ? 'stage_boss' : `stage_${idx + 1}`;
    const stageKey = `${testKey}::${regionId}::${stageId}`;

    return {
      index: idx,
      stageId,
      stageKey,
      title: isLast ? 'Chặng Boss Đại Chiến' : `Chặng ${idx + 1}`,
      subtitle: `Câu ${startIdx} – ${endIdx} (${qs.length} câu)`,
      startIndex: startIdx,
      endIndex: endIdx,
      questions: qs,
      isBossStage: isLast,
    };
  });
}

/**
 * Bốc ngẫu nhiên tối đa 15 câu hỏi (giữ nguyên các câu cùng groupId nếu có).
 */
export function buildQuickRandom15Questions(pool: QuestionItem[]): QuestionItem[] {
  if (pool.length <= 15) return [...pool];
  // Group by groupId so reading/listening clusters stay coherent
  const units: QuestionItem[][] = [];
  const groupMap = new Map<string, QuestionItem[]>();
  for (const q of pool) {
    const gid = q.groupId?.trim();
    if (!gid) {
      units.push([q]);
    } else {
      let arr = groupMap.get(gid);
      if (!arr) {
        arr = [];
        groupMap.set(gid, arr);
        units.push(arr);
      }
      arr.push(q);
    }
  }

  // Fisher-Yates shuffle units
  const shuffled = [...units];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const picked: QuestionItem[] = [];
  for (const unit of shuffled) {
    if (picked.length >= 15) break;
    if (picked.length + unit.length <= 15 || picked.length === 0) {
      picked.push(...unit);
    }
  }

  // Top up to 15 if grouping left slots open
  if (picked.length < 15) {
    const usedIds = new Set(picked.map((q) => q.id));
    for (const q of pool) {
      if (picked.length >= 15) break;
      if (!usedIds.has(q.id)) {
        picked.push(q);
        usedIds.add(q.id);
      }
    }
  }
  return picked.slice(0, 15);
}

interface StageSelectModalProps {
  region: RegionInfo;
  save: SaveData;
  activePool: QuestionItem[];
  onLaunchStage: (launch: BattleStageLaunch) => void;
  onClose: () => void;
}

export const StageSelectModal: React.FC<StageSelectModalProps> = ({
  region,
  save,
  activePool,
  onLaunchStage,
  onClose,
}) => {
  const testKey = getSelectionKey(save.activeSelection);
  const stages = useMemo(
    () => buildRegionStages(activePool, region.id, testKey),
    [activePool, region.id, testKey]
  );

  const completedStagesCount = stages.filter(
    (s) => save.stageProgress?.[s.stageKey]?.completed
  ).length;

  const handleQuick15 = () => {
    audioEngine.playSfx('click');
    const quickQuestions = buildQuickRandom15Questions(activePool);
    onLaunchStage({
      regionId: region.id,
      mode: 'quick15',
      stageId: 'quick_15',
      stageLabel: `⚡ Chơi Nhanh (${quickQuestions.length} Câu Ngẫu Nhiên)`,
      customQuestions: quickQuestions,
      isBossStage: false,
    });
  };

  const handleFullTest = () => {
    audioEngine.playSfx('click');
    onLaunchStage({
      regionId: region.id,
      mode: 'full',
      stageId: 'full_all',
      stageLabel: `🔥 Toàn Bộ Đề (${activePool.length} Câu)`,
      customQuestions: undefined,
      isBossStage: false,
    });
  };

  const handlePickStage = (stage: ComputedStage) => {
    audioEngine.playSfx('click');
    onLaunchStage({
      regionId: region.id,
      mode: 'stage',
      stageId: stage.stageId,
      stageKey: stage.stageKey,
      stageLabel: `${stage.title} · ${stage.subtitle}`,
      customQuestions: stage.questions,
      isBossStage: stage.isBossStage,
      stageIndex: stage.index,
      totalStages: stages.length,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 backdrop-blur-md p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Chọn Chặng Bản Đồ"
    >
      <div
        className="jrpg-panel-gold clip-angled flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden"
        style={{
          borderColor: region.accentColor,
          boxShadow: `0 0 48px ${region.glowRgba}`,
        }}
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-700/80 bg-slate-900/90 px-6 py-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-black tracking-widest uppercase">
              <span style={{ color: region.accentColor }}>{region.elementLabel}</span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="text-sky-300 truncate">
                {save.activeSelection.className} — {save.activeSelection.testName}
              </span>
              <span aria-hidden="true" className="text-slate-500">·</span>
              <span className="text-amber-300 tabular-nums shrink-0">
                {activePool.length} câu hỏi
              </span>
            </div>
            <h2 className="font-display text-xl xl:text-2xl font-black text-white mt-0.5 flex items-center gap-2.5">
              <span>Chọn Chặng — {region.name}</span>
              <span className="rounded-md bg-slate-800 border border-slate-600 px-2.5 py-0.5 text-xs font-extrabold text-emerald-300 tabular-nums">
                {completedStagesCount}/{stages.length} chặng xong
              </span>
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              audioEngine.playSfx('click');
              onClose();
            }}
            className="flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 px-3.5 py-2 text-xs xl:text-sm font-bold text-slate-200 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>Đóng [Esc]</span>
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 2 Fast-Launch Classroom Modes */}
        <div className="grid grid-cols-2 gap-3 border-b border-slate-800/90 bg-slate-950/60 px-6 py-3.5 shrink-0">
          <button
            type="button"
            onClick={handleQuick15}
            className="tv-focusable btn-3d-cta clip-angled-sm flex items-center justify-between gap-3 bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 px-5 py-3 text-left text-slate-950 cursor-pointer"
            style={{ '--cta-ledge': '#b45309' } as React.CSSProperties}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950/15">
                <Zap className="h-6 w-6 fill-slate-950 text-slate-950" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-sm xl:text-base font-black leading-tight">
                  ⚡ Chơi Nhanh (15 Câu Ngẫu Nhiên)
                </div>
                <div className="text-xs font-bold text-slate-900/80 truncate">
                  Khởi động đầu giờ — bốc nhanh {Math.min(15, activePool.length)} câu trong bộ đề
                </div>
              </div>
            </div>
            <span className="font-display text-xs font-black uppercase bg-slate-950/15 px-2.5 py-1 rounded shrink-0">
              Vào ngay
            </span>
          </button>

          <button
            type="button"
            onClick={handleFullTest}
            className="tv-focusable btn-3d-cta clip-angled-sm flex items-center justify-between gap-3 bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500 px-5 py-3 text-left text-white cursor-pointer"
            style={{ '--cta-ledge': '#9f1239' } as React.CSSProperties}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950/20">
                <Flame className="h-6 w-6 fill-amber-200 text-amber-200" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-sm xl:text-base font-black leading-tight">
                  🔥 Chinh Phục Toàn Bộ Đề
                </div>
                <div className="text-xs font-bold text-white/90 truncate">
                  Chơi liền mạch xuyên suốt cả {activePool.length} câu không ngắt quãng
                </div>
              </div>
            </div>
            <span className="font-display text-xs font-black uppercase bg-slate-950/25 px-2.5 py-1 rounded shrink-0">
              {activePool.length} câu
            </span>
          </button>
        </div>

        {/* Sequential Stage Path (12 Questions Per Stage + Boss Final Stage) */}
        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4">
          <div className="flex items-center justify-between mb-3 text-xs font-bold text-slate-300">
            <span>LỘ TRÌNH CHIA CHẶNG TỰ ĐỘNG ({STAGE_CHUNK_SIZE} CÂU / CHẶNG)</span>
            <span className="text-slate-400">
              Tiến độ chặng được lưu riêng (không mất cài đặt khi Reset Lớp Học)
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            {stages.map((stage) => {
              const rec = save.stageProgress?.[stage.stageKey];
              const isDone = Boolean(rec?.completed);
              const isBoss = stage.isBossStage;

              return (
                <button
                  key={stage.stageId}
                  type="button"
                  onClick={() => handlePickStage(stage)}
                  className={`tv-focusable btn-juice clip-angled-sm relative flex flex-col justify-between gap-2.5 border-2 p-4 text-left cursor-pointer transition-all ${
                    isBoss
                      ? isDone
                        ? 'border-amber-300 bg-gradient-to-br from-amber-950/80 via-fuchsia-950/75 to-slate-950/90 shadow-[0_0_24px_rgba(250,204,21,0.35)]'
                        : 'border-fuchsia-400/85 bg-gradient-to-br from-rose-950/75 via-fuchsia-950/75 to-slate-950/90 hover:border-amber-300 shadow-[0_0_22px_rgba(217,70,239,0.28)]'
                      : isDone
                        ? 'border-emerald-400/80 bg-emerald-950/40 hover:border-emerald-300'
                        : 'border-slate-700/80 bg-slate-900/85 hover:border-sky-400'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-display text-sm font-black ${
                          isBoss
                            ? 'bg-gradient-to-br from-amber-300 to-rose-500 text-slate-950 shadow-md'
                            : isDone
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-slate-800 border border-slate-600 text-sky-300'
                        }`}
                      >
                        {isBoss ? <Crown className="h-5 w-5" /> : stage.index + 1}
                      </span>
                      <div className="min-w-0">
                        <div
                          className={`font-display text-sm xl:text-base font-black leading-tight truncate ${
                            isBoss ? 'text-amber-300' : 'text-white'
                          }`}
                        >
                          {stage.title}
                        </div>
                        <div className="text-xs font-semibold text-slate-300 tabular-nums mt-0.5">
                          {stage.subtitle}
                        </div>
                      </div>
                    </div>

                    {isDone ? (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                    ) : isBoss ? (
                      <Shield className="h-5 w-5 text-fuchsia-300 shrink-0" />
                    ) : (
                      <Sparkles className="h-4 w-4 text-sky-400/75 shrink-0" />
                    )}
                  </div>

                  {/* Stage Footer Status */}
                  <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2 text-[11px] font-bold">
                    {isDone && rec ? (
                      <>
                        <span className="text-emerald-300">
                          ✓ Đã vượt qua · {rec.accuracy}% đúng
                        </span>
                        <span className="font-display text-amber-300 tabular-nums">
                          {rec.bestScore.toLocaleString('vi-VN')} đ
                        </span>
                      </>
                    ) : isBoss ? (
                      <>
                        <span className="text-fuchsia-200">
                          Đấu Boss Cược Điểm quyết định!
                        </span>
                        <span className="text-amber-300 shrink-0">Chiến ➔</span>
                      </>
                    ) : (
                      <>
                        <span className="text-slate-400">Chưa hoàn thành</span>
                        <span className="text-sky-300 shrink-0">Bắt đầu ➔</span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
