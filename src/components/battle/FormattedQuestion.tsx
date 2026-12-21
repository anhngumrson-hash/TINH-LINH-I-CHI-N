import React from 'react';
import { ArrowRight } from 'lucide-react';

export interface SmartFontSizes {
  questionClass: string;
  optionClass: string;
}

/**
 * Loại bỏ các thẻ định dạng cho phép (`<u>`, `<b>`) để tính độ dài văn bản,
 * trích từ khóa ngữ pháp và đưa vào bộ đọc giọng nói TTS không bị đọc nhầm tên thẻ.
 */
export function stripRichTags(text: string): string {
  if (!text) return '';
  return text.replace(/<\/?(?:u|b)\s*>/gi, '');
}

const SAFE_INLINE_TAG_REGEX = /(<\/?(?:u|b)\s*>)/gi;

interface InlineStackFrame {
  tag: 'root' | 'u' | 'b';
  children: React.ReactNode[];
}

/**
 * Bộ phân tích thẻ inline an toàn 100% bằng React element (KHÔNG dùng dangerouslySetInnerHTML):
 * - Chỉ hỗ trợ chính xác `<u>...</u>` và `<b>...</b>` (kể cả lồng nhau).
 * - Mọi thẻ HTML khác (`<script>`, `<img>`, `<a>`, ...) được React tự động escape thành văn bản thường.
 */
export function renderSafeInlineMarkup(
  text: string,
  options?: {
    renderLeaf?: (plain: string, keyPrefix: string) => React.ReactNode;
    uClassName?: string;
    bClassName?: string;
    keyPrefix?: string;
  }
): React.ReactNode {
  if (!text) return null;
  const renderLeaf = options?.renderLeaf ?? ((plain: string) => plain);
  const uClassName =
    options?.uClassName ??
    'underline decoration-amber-300 decoration-[2.5px] underline-offset-[4px]';
  const bClassName = options?.bClassName ?? 'font-black';
  const keyPrefix = options?.keyPrefix ?? 'rt';

  // Fast path: không có thẻ <u> hay <b>
  if (!/<\/?(?:u|b)\s*>/i.test(text)) {
    return renderLeaf(text, keyPrefix);
  }

  const tokens = text.split(SAFE_INLINE_TAG_REGEX);
  const stack: InlineStackFrame[] = [{ tag: 'root', children: [] }];
  let nodeSeq = 0;

  const pushNode = (node: React.ReactNode) => {
    stack[stack.length - 1].children.push(node);
  };

  const wrapFrame = (frame: InlineStackFrame, key: string): React.ReactNode => {
    if (frame.tag === 'u') {
      return (
        <u key={key} className={uClassName}>
          {frame.children}
        </u>
      );
    }
    if (frame.tag === 'b') {
      return (
        <strong key={key} className={bClassName}>
          {frame.children}
        </strong>
      );
    }
    return <React.Fragment key={key}>{frame.children}</React.Fragment>;
  };

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (!token) continue;

    const openMatch = token.match(/^<(u|b)\s*>$/i);
    if (openMatch) {
      const tag = openMatch[1].toLowerCase() as 'u' | 'b';
      stack.push({ tag, children: [] });
      continue;
    }

    const closeMatch = token.match(/^<\/(u|b)\s*>$/i);
    if (closeMatch) {
      const tag = closeMatch[1].toLowerCase() as 'u' | 'b';
      // Tìm frame mở gần nhất khớp tag để đóng an toàn ngay cả khi thẻ lồng lệch
      let matchIdx = -1;
      for (let s = stack.length - 1; s >= 1; s--) {
        if (stack[s].tag === tag) {
          matchIdx = s;
          break;
        }
      }
      if (matchIdx !== -1) {
        while (stack.length - 1 >= matchIdx) {
          const popped = stack.pop()!;
          nodeSeq += 1;
          pushNode(wrapFrame(popped, `${keyPrefix}_${popped.tag}_${nodeSeq}`));
        }
      }
      continue;
    }

    nodeSeq += 1;
    const leaf = renderLeaf(token, `${keyPrefix}_t_${nodeSeq}`);
    pushNode(<React.Fragment key={`${keyPrefix}_f_${nodeSeq}`}>{leaf}</React.Fragment>);
  }

  // Đóng nốt các thẻ mở chưa có thẻ đóng để không mất chữ
  while (stack.length > 1) {
    const popped = stack.pop()!;
    nodeSeq += 1;
    pushNode(wrapFrame(popped, `${keyPrefix}_unclosed_${nodeSeq}`));
  }

  return <>{stack[0].children}</>;
}

/**
 * Hiển thị nội dung đáp án A–D có hỗ trợ an toàn thẻ `<u>...</u>` (câu phát âm / trọng âm) và `<b>...</b>`.
 */
export const FormattedOptionText: React.FC<{
  text: string;
  className?: string;
}> = ({ text, className }) => {
  return (
    <span className={className}>
      {renderSafeInlineMarkup(text, {
        uClassName: 'underline decoration-amber-300 decoration-[2.5px] underline-offset-[4px]',
        bClassName: 'font-black',
        keyPrefix: 'opt',
      })}
    </span>
  );
};

/**
 * Bảng cỡ chữ đồng nhất chuẩn Tivi lớp học 16:9 (1920x1080 & Laptop):
 * - Toàn bộ câu hỏi trong mọi phần thi (Ngắn/Dài, Ngữ pháp, Đọc hiểu, Nghe, Viết lại câu...) dùng CÙNG MỘT cỡ chữ thống nhất.
 * - Toàn bộ đáp án (A/B/C/D & ô ghi đáp án tự luận) dùng CÙNG MỘT cỡ chữ thống nhất.
 * - Hỗ trợ chế độ Cỡ Chữ Phòng Học Lớn (largeTvFont) tăng đồng đều toàn bộ câu hỏi và đáp án.
 */
export function getSmartFontSizes(
  _questionText: string,
  _maxOptionLen: number,
  largeTvFont = false,
  _readingMode = false
): SmartFontSizes {
  if (largeTvFont) {
    return {
      questionClass: 'text-[clamp(26px,2.1vw,36px)] leading-[1.36]',
      optionClass: 'text-[clamp(23px,1.8vw,31px)] leading-[1.28]',
    };
  }

  return {
    questionClass: 'text-[clamp(22px,1.75vw,30px)] leading-[1.38]',
    optionClass: 'text-[clamp(20px,1.5vw,26px)] leading-[1.3]',
  };
}

/**
 * Danh sách các từ khóa dấu hiệu ngữ pháp Tiếng Anh phổ biến (dùng cho Lăng Kính Gợi Ý & Bảng Giải Thích)
 */
const GRAMMAR_SIGNAL_REGEX =
  /\b(look forward to|in spite of|had better|would rather|used to|not only|as soon as|so that|in order to|how long|by the time|last night|last week|last year|last month|next week|next month|next year|at the moment|right now|every day|every week|yesterday|tomorrow|already|recently|lately|never|ever|since|until|unless|although|though|despite|however|therefore|because|whether|suggested|recommend|advised|promised|decided|enjoy|avoid|finish|mind|keep|wish|were|while|when|before|after|neither|either|than|more|most|ago|yet|just|for|if|by|whose|which|whom|where)\b/gi;

export function extractGrammarClues(questionText: string): string[] {
  const matches = stripRichTags(questionText).match(GRAMMAR_SIGNAL_REGEX) ?? [];
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const m of matches) {
    const low = m.toLowerCase();
    if (!seen.has(low)) {
      seen.add(low);
      unique.push(m);
    }
  }
  return unique.slice(0, 5);
}

/**
 * Ghép đáp án đúng vào chỗ trống ______ trong câu hỏi để nút [Đọc Lại Câu Đúng] phát âm hoàn chỉnh tự nhiên.
 */
export function buildCompletedCorrectSentence(
  questionText: string,
  correctOption: string
): string {
  const cleanQ = stripRichTags(questionText)
    .replace(/\(([A-Z][A-Z\s-]{1,24})\)\s*$/, '')
    .replace(/\[[A-D]\]\s*/g, '')
    .trim();
  const cleanOpt = stripRichTags(correctOption).trim();

  // Sentence transformation (e.g. "A" => "B ______")
  if (cleanQ.includes('=>') || cleanQ.includes('⇒')) {
    const parts = cleanQ.split(/=>|⇒/).map((p) => p.trim());
    const target = parts[parts.length - 1] || '';
    if (/_{2,}/.test(target)) {
      return target.replace(/_{2,}/, cleanOpt);
    }
    return `${target} ${cleanOpt}`.trim();
  }

  // Fill in the blank (replace first blank with correct option)
  if (/_{2,}/.test(cleanQ)) {
    return cleanQ.replace(/_{2,}/, cleanOpt);
  }

  // Error identification or full-sentence option -> read option if long, otherwise full question + answer
  if (cleanOpt.split(/\s+/).length >= 4) {
    return cleanOpt;
  }
  return `${cleanQ}. ${cleanOpt}`;
}

interface FormattedQuestionProps {
  text: string;
  sizeClassName?: string;
  highlightKeywords?: boolean;
  /** Khi truyền đáp án đúng (trong Bảng Giải Thích), điền trực tiếp vào chỗ trống và tô sáng xanh ngọc #34D399 */
  filledAnswer?: string;
}

/**
 * Hiển thị thông minh các dạng đề thi Tiếng Anh Việt Nam trên màn hình lớn 16:9:
 * 1. Hỗ trợ an toàn thẻ `<u>...</u>` & `<b>...</b>` (tự động escape mọi thẻ HTML khác).
 * 2. Tìm lỗi sai: tô sáng [A], [B], [C], [D] + gạch chân cụm từ liền sau.
 * 3. Word Form: tách từ gốc in hoa trong ngoặc (CONSERVE) thành huy hiệu nổi bật.
 * 4. Viết lại câu: tách 2 dòng rõ ràng khi có dấu => hoặc ⇒.
 * 5. Lăng Kính Gợi Ý & Bảng Giải Thích: tự động bôi sáng các từ khóa dấu hiệu ngữ pháp quan trọng
 *    và điền nổi bật đáp án đúng màu xanh ngọc #34D399 khi có `filledAnswer`.
 * 6. Xuống dòng tự nhiên (whitespace-normal break-words), tuyệt đối không cắt chữ.
 */
export const FormattedQuestion: React.FC<FormattedQuestionProps> = ({
  text,
  sizeClassName,
  highlightKeywords = false,
  filledAnswer,
}) => {
  const trimmed = text.trim();
  const cleanFilledAnswer = filledAnswer ? stripRichTags(filledAnswer) : undefined;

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

  const sizeClass = sizeClassName ?? getSmartFontSizes(trimmed, 0).questionClass;

  const renderKeywordHighlight = (plain: string) => {
    if (!highlightKeywords || !plain) return plain;
    const parts = plain.split(GRAMMAR_SIGNAL_REGEX);
    if (parts.length <= 1) return plain;
    return parts.map((chunk, idx) => {
      if (idx % 2 === 1) {
        return (
          <mark
            key={idx}
            className="rounded bg-amber-400/25 border-b-2 border-amber-300 px-1 py-0.2 text-amber-200 font-black"
          >
            {chunk}
          </mark>
        );
      }
      return <React.Fragment key={idx}>{chunk}</React.Fragment>;
    });
  };

  let blankConsumed = false;

  const renderBlanks = (str: string) => {
    if (!/_{2,}/.test(str)) return renderKeywordHighlight(str);
    const parts = str.split(/(_{2,})/g);
    return parts.map((p, i) => {
      if (/^_{2,}$/.test(p)) {
        if (cleanFilledAnswer && !blankConsumed) {
          blankConsumed = true;
          return (
            <span
              key={i}
              className="mx-1 inline-block rounded-md border-b-[3px] border-[#34D399] bg-emerald-400/20 px-2.5 py-0.5 font-black text-[#34D399] shadow-[0_0_16px_rgba(52,211,153,0.35)]"
            >
              {cleanFilledAnswer}
            </span>
          );
        }
        return (
          <span
            key={i}
            className="inline-block min-w-[4.2ch] mx-1 border-b-[3px] border-sky-400 text-center text-sky-300/70 align-baseline"
          >
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
          </span>
        );
      }
      return <React.Fragment key={i}>{renderKeywordHighlight(p)}</React.Fragment>;
    });
  };

  const renderSafeWithBlanks = (segment: string, keyPrefix: string) =>
    renderSafeInlineMarkup(segment, {
      renderLeaf: (plain) => renderBlanks(plain),
      uClassName:
        'underline decoration-amber-300 decoration-[2.5px] underline-offset-[4px] font-extrabold text-cyan-100',
      bClassName: 'font-black text-amber-100',
      keyPrefix,
    });

  const renderRichInline = (segment: string, segPrefix = 'seg') => {
    const hasErrorMarkers = /\[[A-D]\]/.test(segment);

    if (hasErrorMarkers) {
      const regex = /(\[[A-D]\]\s*[^\s,.;:?!]+(?:\s+[^\s,.;:?!]+)?)/g;
      const parts = segment.split(regex);

      return parts.map((part, idx) => {
        const markerMatch = part.match(/^(\[[A-D]\])\s*(.*)$/);
        if (markerMatch) {
          const [, label, phrase] = markerMatch;
          return (
            <span key={idx} className="whitespace-normal break-words mx-0.5">
              <span className="font-display inline-flex items-center justify-center rounded bg-amber-400 px-1.5 py-0.5 mr-1 text-[0.72em] font-black leading-none text-slate-950 shadow-sm align-baseline">
                {label}
              </span>
              <span className="text-cyan-200 underline decoration-amber-300 decoration-2 underline-offset-4 font-extrabold whitespace-normal break-words">
                {renderSafeInlineMarkup(phrase, {
                  uClassName: 'underline decoration-amber-300 decoration-2 underline-offset-4',
                  bClassName: 'font-black text-amber-100',
                  keyPrefix: `${segPrefix}_m_${idx}`,
                })}
              </span>
            </span>
          );
        }
        return (
          <React.Fragment key={idx}>
            {renderSafeWithBlanks(part, `${segPrefix}_p_${idx}`)}
          </React.Fragment>
        );
      });
    }

    return renderSafeWithBlanks(segment, segPrefix);
  };

  if (isTransform && transformParts.length >= 2) {
    const targetSegment = transformParts.slice(1).join(' ⇒ ');
    const targetHasBlank = /_{2,}/.test(targetSegment);

    return (
      <div className={`font-bold text-white space-y-1.5 whitespace-normal break-words ${sizeClass}`}>
        <div className="text-slate-100 whitespace-normal break-words">
          {renderRichInline(transformParts[0], 'tr0')}
        </div>
        <div className="flex items-start gap-2.5 text-sky-200">
          <span className="mt-1 inline-flex shrink-0 items-center justify-center rounded bg-sky-500/25 border border-sky-400/60 px-1.5 py-0.5 text-sky-300">
            <ArrowRight className="h-4 w-4" />
          </span>
          <span className="font-extrabold whitespace-normal break-words min-w-0 flex-1">
            {renderRichInline(targetSegment, 'tr1')}
            {cleanFilledAnswer && !targetHasBlank && (
              <span className="ml-2 inline-block rounded-md border-b-[3px] border-[#34D399] bg-emerald-400/20 px-2.5 py-0.5 font-black text-[#34D399]">
                {cleanFilledAnswer}
              </span>
            )}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-wrap items-center gap-x-3 gap-y-1 font-bold text-white whitespace-normal break-words ${sizeClass}`}
    >
      <span className="min-w-0 whitespace-normal break-words">
        {renderRichInline(mainText, 'main')}
      </span>
      {wordFormRoot && (
        <span className="font-display inline-flex items-center rounded-md bg-gradient-to-r from-amber-400 to-orange-400 px-3 py-0.5 text-[0.72em] font-black tracking-wide text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.45)] shrink-0">
          ({wordFormRoot})
        </span>
      )}
    </div>
  );
};

/**
 * Hiển thị lời giải thích Tiếng Việt / Công thức ngữ pháp với từ khóa và công thức đóng khung nổi bật.
 */
const EXPLANATION_HIGHLIGHT_REGEX =
  /((?:S|V|O|Adj|Adv|N|To\s+V|V-?ing|V-?ed|V[123](?:\/ed)?|be|have\/has|had|will|would|should|could)(?:\s*\+\s*(?:[A-Za-z0-9/()-]+(?:\s+[A-Za-z0-9/()-]+)?)){1,5}|"[^"]{1,48}"|'[^']{1,48}'|“[^”]{1,48}”|\b(?:quá khứ đơn|hiện tại đơn|hiện tại tiếp diễn|hiện tại hoàn thành|quá khứ tiếp diễn|quá khứ hoàn thành|tương lai đơn|câu bị động|câu điều kiện|câu gián tiếp|mệnh đề quan hệ|so sánh hơn|so sánh nhất|đảo ngữ|danh động từ|động từ nguyên mẫu)\b)/gi;

export const FormattedExplanation: React.FC<{
  text: string;
  className?: string;
}> = ({ text, className = '' }) => {
  const parts = text.split(EXPLANATION_HIGHLIGHT_REGEX);

  return (
    <p className={`font-semibold text-amber-50 whitespace-normal break-words ${className}`}>
      {parts.map((chunk, idx) => {
        if (idx % 2 === 1 && chunk.trim().length > 0) {
          return (
            <span
              key={idx}
              className="mx-0.5 inline-block rounded-md border border-amber-300/60 bg-amber-400/20 px-2 py-0.5 font-extrabold text-amber-200"
            >
              {chunk}
            </span>
          );
        }
        return <React.Fragment key={idx}>{chunk}</React.Fragment>;
      })}
    </p>
  );
};
