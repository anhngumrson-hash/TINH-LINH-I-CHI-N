import React from 'react';
import { ArrowRight } from 'lucide-react';

interface FormattedQuestionProps {
  text: string;
}

/**
 * Hiển thị thông minh các dạng đề thi Tiếng Anh Việt Nam trên màn hình lớn 16:9:
 * 1. Tìm lỗi sai: tô sáng [A], [B], [C], [D] + gạch chân cụm từ liền sau.
 * 2. Word Form: tách từ gốc in hoa trong ngoặc (CONSERVE) thành huy hiệu nổi bật.
 * 3. Viết lại câu: tách 2 dòng rõ ràng khi có dấu => hoặc ⇒.
 * 4. Tự động co giãn cỡ chữ theo độ dài câu để không bao giờ tràn khung.
 */
export const FormattedQuestion: React.FC<FormattedQuestionProps> = ({ text }) => {
  const trimmed = text.trim();

  // Detect trailing Word Form root word e.g. "(CONSERVE)"
  const wordFormMatch = trimmed.match(/\(([A-Z][A-Z\s-]{1,24})\)\s*$/);
  const wordFormRoot = wordFormMatch ? wordFormMatch[1].trim() : null;
  const mainText = wordFormMatch
    ? trimmed.slice(0, wordFormMatch.index).trim()
    : trimmed;

  // Detect Sentence Transformation (=> or ⇒)
  const isTransform = mainText.includes('=>') || mainText.includes('⇒');
  const transformParts = isTransform
    ? mainText.split(/=>|⇒/).map((p) => p.trim())
    : [mainText];

  // Smart Auto-Scale font size based on length & format
  const len = mainText.length;
  let sizeClass = 'text-2xl xl:text-[31px] leading-snug';
  if (isTransform) {
    sizeClass =
      len > 110
        ? 'text-lg xl:text-[21px] leading-snug'
        : 'text-xl xl:text-[24px] leading-snug';
  } else if (len > 105) {
    sizeClass = 'text-xl xl:text-[24px] leading-snug';
  } else if (len > 75) {
    sizeClass = 'text-xl xl:text-[27px] leading-snug';
  }

  // Render inline text with Error Identification [A]..[D] + underlined segment & blank slots ______
  const renderRichInline = (segment: string) => {
    // Check if segment contains Error Identification markers [A]..[D]
    const hasErrorMarkers = /\[[A-D]\]/.test(segment);

    if (hasErrorMarkers) {
      // Split keeping [A]..[D] plus the immediate 1-3 words underlined for visual clarity
      const regex = /(\[[A-D]\]\s*[^\s,.;:?!]+(?:\s+[^\s,.;:?!]+)?)/g;
      const parts = segment.split(regex);

      return parts.map((part, idx) => {
        const markerMatch = part.match(/^(\[[A-D]\])\s*(.*)$/);
        if (markerMatch) {
          const [, label, phrase] = markerMatch;
          return (
            <span key={idx} className="inline-flex items-baseline gap-1 mx-0.5">
              <span className="font-display inline-flex items-center justify-center rounded bg-amber-400 px-1.5 py-0.5 text-[0.72em] font-black leading-none text-slate-950 shadow-sm">
                {label}
              </span>
              <span className="text-cyan-200 underline decoration-amber-300 decoration-2 underline-offset-4 font-extrabold">
                {phrase}
              </span>
            </span>
          );
        }
        return <React.Fragment key={idx}>{renderBlanks(part)}</React.Fragment>;
      });
    }

    return renderBlanks(segment);
  };

  const renderBlanks = (str: string) => {
    if (!/_{2,}/.test(str)) return str;
    const parts = str.split(/(_{2,})/g);
    return parts.map((p, i) =>
      /^_{2,}$/.test(p) ? (
        <span
          key={i}
          className="inline-block min-w-[4.2ch] mx-1 border-b-[3px] border-sky-400 text-center text-sky-300/70 align-baseline"
        >
          &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
        </span>
      ) : (
        <React.Fragment key={i}>{p}</React.Fragment>
      )
    );
  };

  if (isTransform && transformParts.length >= 2) {
    return (
      <div className={`font-bold text-white space-y-1 ${sizeClass}`}>
        <div className="text-slate-100">{renderRichInline(transformParts[0])}</div>
        <div className="flex items-start gap-2 text-sky-200">
          <span className="mt-1 inline-flex shrink-0 items-center justify-center rounded bg-sky-500/25 border border-sky-400/60 px-1.5 py-0.5 text-sky-300">
            <ArrowRight className="h-4 w-4" />
          </span>
          <span className="font-extrabold">{renderRichInline(transformParts.slice(1).join(' ⇒ '))}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 font-bold text-white ${sizeClass}`}>
      <span className="min-w-0">{renderRichInline(mainText)}</span>
      {wordFormRoot && (
        <span className="font-display inline-flex items-center rounded-md bg-gradient-to-r from-amber-400 to-orange-400 px-3 py-0.5 text-[0.72em] font-black tracking-wide text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.45)] shrink-0">
          ({wordFormRoot})
        </span>
      )}
    </div>
  );
};
