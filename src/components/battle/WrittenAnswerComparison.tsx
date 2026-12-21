import React from 'react';
import { CheckCircle2, Sparkles, XCircle } from 'lucide-react';
import { WrittenGradeResult } from '../../utils/writtenAnswerGrader';

interface WrittenAnswerComparisonProps {
  result: WrittenGradeResult;
  compact?: boolean;
  largeFont?: boolean;
}

/**
 * Bảng đối chiếu trực quan giữa Đáp án học sinh đã ghi & Đáp án mẫu:
 * - Tô màu từng từ (xanh lá = khớp hoàn toàn, vàng ngọc = khớp sau khi bỏ qua viết hoa/dấu câu, đỏ = sai/dư, xanh dương = từ thiếu ở đáp án mẫu).
 * - Hiển thị rõ thông báo khi lỗi viết hoa đầu câu / dấu câu được tự động bỏ qua và tính ĐÚNG.
 */
export const WrittenAnswerComparison: React.FC<WrittenAnswerComparisonProps> = ({
  result,
  compact = false,
  largeFont = false,
}) => {
  const otherModels = result.allModels.filter(
    (m) => m.toLowerCase() !== result.matchedModel.toLowerCase()
  );

  const textSizeClass = compact
    ? largeFont
      ? 'text-[clamp(23px,1.8vw,31px)] leading-[1.28]'
      : 'text-[clamp(20px,1.5vw,26px)] leading-[1.3]'
    : largeFont
      ? 'text-[26px] xl:text-[31px] leading-snug'
      : 'text-[22px] xl:text-[26px] leading-snug';

  return (
    <div
      className={`rounded-xl border-2 ${
        result.isCorrect
          ? 'border-emerald-400/85 bg-emerald-950/75 shadow-[0_0_24px_rgba(16,185,129,0.25)]'
          : 'border-rose-400/85 bg-slate-950/90 shadow-[0_0_24px_rgba(244,63,94,0.22)]'
      } ${compact ? 'px-4 py-3 space-y-2.5' : 'px-5 py-4 space-y-3.5'}`}
    >
      {/* Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className={`flex items-center gap-2 font-display font-black uppercase tracking-wider ${
            compact ? 'text-xs xl:text-sm' : 'text-sm xl:text-base'
          } ${result.isCorrect ? 'text-emerald-300' : 'text-rose-300'}`}
        >
          {result.isCorrect ? (
            <CheckCircle2 className="h-5 w-5 shrink-0" />
          ) : (
            <XCircle className="h-5 w-5 shrink-0" />
          )}
          <span>
            {result.isCorrect
              ? result.isExactMatch
                ? 'CHÍNH XÁC TUYỆT ĐỐI 100%!'
                : 'CHÍNH XÁC! (BỎ QUA LỖI HÌNH THỨC KHÔNG ẢNH HƯỞNG NGỮ PHÁP)'
              : `CHƯA KHỚP ĐÁP ÁN MẪU (ĐỘ KHỚP ${result.similarityPercent}%)`}
          </span>
        </div>

        {result.isCorrect && result.ignoredMinorNotes.length > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/65 bg-amber-400/20 px-2.5 py-1 text-xs xl:text-sm font-extrabold text-amber-200">
            <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span>Đã bỏ qua: {result.ignoredMinorNotes.join(' · ')}</span>
          </span>
        )}
      </div>

      {/* 2-row direct comparison */}
      <div className="grid grid-cols-1 gap-2.5">
        {/* Row 1: Student's typed answer */}
        <div className="rounded-lg border border-white/15 bg-slate-950/75 px-3.5 py-2.5">
          <div className="mb-1 text-[11px] xl:text-xs font-black uppercase tracking-wider text-sky-300">
            Đáp án đã ghi:
          </div>
          {result.userRaw ? (
            <div className={`font-bold flex flex-wrap gap-x-1.5 gap-y-1 ${textSizeClass}`}>
              {result.userTokens.map((tok, idx) => {
                const tokenStyle =
                  tok.status === 'exact'
                    ? 'text-emerald-300'
                    : tok.status === 'forgiven'
                      ? 'rounded bg-amber-400/20 px-1 text-amber-200 ring-1 ring-amber-300/55'
                      : 'rounded bg-rose-500/25 px-1 text-rose-200 line-through decoration-rose-400 decoration-2 ring-1 ring-rose-400/60';
                return (
                  <span key={`${idx}-${tok.text}`} className={tokenStyle}>
                    {tok.text}
                  </span>
                );
              })}
            </div>
          ) : (
            <div className={`italic font-semibold text-slate-400 ${textSizeClass}`}>
              (Chưa nhập đáp án)
            </div>
          )}
        </div>

        {/* Row 2: Model answer */}
        <div className="rounded-lg border border-emerald-400/45 bg-emerald-950/55 px-3.5 py-2.5">
          <div className="mb-1 text-[11px] xl:text-xs font-black uppercase tracking-wider text-emerald-300">
            Đáp án mẫu chuẩn:
          </div>
          <div className={`font-black flex flex-wrap gap-x-1.5 gap-y-1 ${textSizeClass}`}>
            {result.modelTokens.map((tok, idx) => {
              const tokenStyle =
                tok.status === 'exact'
                  ? 'text-white'
                  : tok.status === 'forgiven'
                    ? 'text-emerald-200'
                    : 'rounded bg-emerald-400/25 px-1.5 text-emerald-200 ring-1 ring-emerald-300/80';
              return (
                <span key={`${idx}-${tok.text}`} className={tokenStyle}>
                  {tok.text}
                </span>
              );
            })}
          </div>

          {otherModels.length > 0 && (
            <div className="mt-2 border-t border-emerald-400/25 pt-1.5 text-xs xl:text-sm font-bold text-emerald-200/90 space-y-0.5">
              <div className="text-[11px] font-black uppercase tracking-wider text-emerald-300/80">
                Các đáp án mẫu khác cũng được chấp nhận:
              </div>
              {otherModels.map((alt, i) => (
                <div key={i} className="text-white/95">
                  • {alt}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Color legend when wrong or minor error forgiven */}
      {(!result.isCorrect || !result.isExactMatch) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] xl:text-xs font-bold text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-400" />
            Từ khớp đúng
          </span>
          {!result.isExactMatch && result.isCorrect && (
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-300" />
              Khác chữ hoa / dấu câu (được bỏ qua)
            </span>
          )}
          {!result.isCorrect && (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-400" />
                Từ sai / thừa
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-300 ring-1 ring-emerald-200" />
                Từ cần có trong đáp án mẫu
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
};
