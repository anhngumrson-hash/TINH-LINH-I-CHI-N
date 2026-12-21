import { stripRichTags } from '../components/battle/FormattedQuestion';

export type DiffTokenStatus = 'exact' | 'forgiven' | 'mismatch' | 'missing';

export interface DiffToken {
  text: string;
  status: DiffTokenStatus;
}

export interface WrittenGradeResult {
  userRaw: string;
  isCorrect: boolean;
  isExactMatch: boolean;
  matchedModel: string;
  allModels: string[];
  ignoredMinorNotes: string[];
  userTokens: DiffToken[];
  modelTokens: DiffToken[];
  similarityPercent: number;
}

const NEGATIVE_CONTRACTION_MAP: Array<[RegExp, string]> = [
  [/\bcan't\b/g, 'cannot'],
  [/\bcan not\b/g, 'cannot'],
  [/\bwon't\b/g, 'will not'],
  [/\bshan't\b/g, 'shall not'],
  [/\bdon't\b/g, 'do not'],
  [/\bdoesn't\b/g, 'does not'],
  [/\bdidn't\b/g, 'did not'],
  [/\bisn't\b/g, 'is not'],
  [/\baren't\b/g, 'are not'],
  [/\bwasn't\b/g, 'was not'],
  [/\bweren't\b/g, 'were not'],
  [/\bhaven't\b/g, 'have not'],
  [/\bhasn't\b/g, 'has not'],
  [/\bhadn't\b/g, 'had not'],
  [/\bwouldn't\b/g, 'would not'],
  [/\bcouldn't\b/g, 'could not'],
  [/\bshouldn't\b/g, 'should not'],
  [/\bmustn't\b/g, 'must not'],
  [/\bmightn't\b/g, 'might not'],
  [/\bneedn't\b/g, 'need not'],
];

/**
 * Chuẩn hóa ký tự dấu nháy, gạch ngang và khoảng trắng (giữ nguyên chữ hoa/thường để phân biệt lỗi nhỏ).
 */
function normalizeTypography(raw: string): string {
  return stripRichTags(raw)
    .replace(/[\u2018\u2019\u02BC`]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,;:!?])([^\s"')\]]|$)/g, (_, p: string, next: string) => (next ? `${p} ${next}` : p))
    .trim();
}

/**
 * Chuẩn hóa để so sánh ngữ pháp cốt lõi:
 * - Bỏ qua mọi khác biệt viết hoa/thường (ví dụ: quên viết hoa đầu câu, viết hoa thừa không ảnh hưởng ngữ pháp).
 * - Bỏ qua dấu chấm/chấm than/chấm hỏi cuối câu và khoảng trắng thừa.
 * - Chuẩn hóa viết tắt phủ định tương đương (don't <-> do not, hasn't <-> has not, can't <-> cannot...).
 */
export function normalizeForGrammarCompare(raw: string): string {
  let s = normalizeTypography(raw).toLowerCase();
  // Bỏ dấu câu cuối câu (. ! ?) nếu có
  s = s.replace(/[.!?]+$/g, '').trim();
  // Bỏ dấu phẩy/chấm phẩy dư ở rìa
  s = s.replace(/[,;:]+$/g, '').trim();
  // Chuẩn hóa các dạng phủ định viết tắt tương đương ngữ pháp
  for (const [pattern, replacement] of NEGATIVE_CONTRACTION_MAP) {
    s = s.replace(pattern, replacement);
  }
  return s.replace(/\s+/g, ' ').trim();
}

/**
 * Chuẩn hóa 1 từ đơn để so khớp từng từ trong chế độ Diff hiển thị so sánh.
 */
function normalizeSingleToken(word: string): string {
  return normalizeTypography(word)
    .toLowerCase()
    .replace(/^[("'[\]]+|[)"'\].,!?;:]+$/g, '')
    .trim();
}

/**
 * Trích phần mở đầu gợi ý sau dấu `=>` / `->` / `→` trước chỗ trống `___` (nếu có)
 * để chấp nhận cả 2 cách: học sinh gõ riêng phần điền vào chỗ trống HOẶC gõ nguyên câu hoàn chỉnh.
 */
function extractRewriteStarter(questionPrompt?: string): string {
  if (!questionPrompt) return '';
  const clean = stripRichTags(questionPrompt);
  const arrowMatch = clean.match(/(?:=>|->|→)\s*([^\n]+)$/);
  if (!arrowMatch) return '';
  const tail = arrowMatch[1].trim();
  const blankIdx = tail.search(/_{2,}|\.{3,}|…/);
  if (blankIdx <= 0) return '';
  return tail.slice(0, blankIdx).trim();
}

function buildAcceptableVariants(modelAnswer: string, starter: string): string[] {
  const cleanModel = normalizeTypography(modelAnswer);
  const variants = [cleanModel];
  if (!starter) return variants;

  const cleanStarter = normalizeTypography(starter);
  const normModel = cleanModel.toLowerCase();
  const normStarter = cleanStarter.toLowerCase();

  if (normModel.startsWith(normStarter) && cleanModel.length > cleanStarter.length) {
    const remainder = cleanModel.slice(cleanStarter.length).trim();
    if (remainder.length > 0) {
      variants.push(remainder);
    }
  } else if (!normModel.startsWith(normStarter)) {
    variants.push(`${cleanStarter} ${cleanModel}`.trim());
  }

  return variants;
}

/**
 * So sánh từng từ bằng LCS (Longest Common Subsequence) để tô màu trực quan:
 * - Xanh lá: khớp hoàn toàn
 * - Vàng/Xanh ngọc: khớp sau khi bỏ qua lỗi viết hoa / dấu câu
 * - Đỏ: từ sai / dư ở bài làm
 * - Xanh nổi bật: từ bị thiếu ở đáp án mẫu
 */
function computeWordDiff(
  userRaw: string,
  modelRaw: string
): { userTokens: DiffToken[]; modelTokens: DiffToken[]; similarityPercent: number } {
  const userWords = normalizeTypography(userRaw).split(' ').filter(Boolean);
  const modelWords = normalizeTypography(modelRaw).split(' ').filter(Boolean);

  if (userWords.length === 0) {
    return {
      userTokens: [],
      modelTokens: modelWords.map((text) => ({ text, status: 'missing' })),
      similarityPercent: 0,
    };
  }
  if (modelWords.length === 0) {
    return {
      userTokens: userWords.map((text) => ({ text, status: 'mismatch' })),
      modelTokens: [],
      similarityPercent: 0,
    };
  }

  const uNorm = userWords.map(normalizeSingleToken);
  const mNorm = modelWords.map(normalizeSingleToken);
  const n = uNorm.length;
  const m = mNorm.length;

  const dp: number[][] = Array.from({ length: n + 1 }, () => Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (uNorm[i] && uNorm[i] === mNorm[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const userMatched = new Map<number, number>();
  const modelMatched = new Map<number, number>();
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (uNorm[i] && uNorm[i] === mNorm[j]) {
      userMatched.set(i, j);
      modelMatched.set(j, i);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }

  const userTokens: DiffToken[] = userWords.map((word, idx) => {
    const matchedIdx = userMatched.get(idx);
    if (matchedIdx === undefined) {
      return { text: word, status: 'mismatch' };
    }
    const exact = word === modelWords[matchedIdx];
    return { text: word, status: exact ? 'exact' : 'forgiven' };
  });

  const modelTokens: DiffToken[] = modelWords.map((word, idx) => {
    const matchedIdx = modelMatched.get(idx);
    if (matchedIdx === undefined) {
      return { text: word, status: 'missing' };
    }
    const exact = word === userWords[matchedIdx];
    return { text: word, status: exact ? 'exact' : 'forgiven' };
  });

  const matchedCount = userMatched.size;
  const denom = Math.max(n, m, 1);
  const similarityPercent = Math.round((matchedCount / denom) * 100);

  return { userTokens, modelTokens, similarityPercent };
}

/**
 * Phát hiện các lỗi nhỏ không ảnh hưởng ngữ pháp đã được hệ thống tự động bỏ qua khi chấm ĐÚNG.
 */
function detectForgivenMinorNotes(userRaw: string, matchedTarget: string): string[] {
  const notes: string[] = [];
  const uTypo = normalizeTypography(userRaw);
  const mTypo = normalizeTypography(matchedTarget);

  if (uTypo === mTypo) return notes;

  // 1. Lỗi viết hoa đầu câu hoặc chữ hoa/thường
  const uNoEndPunct = uTypo.replace(/[.!?]+$/g, '').trim();
  const mNoEndPunct = mTypo.replace(/[.!?]+$/g, '').trim();
  if (uNoEndPunct !== mNoEndPunct && uNoEndPunct.toLowerCase() === mNoEndPunct.toLowerCase()) {
    const firstCharDiff =
      uNoEndPunct.length > 0 &&
      mNoEndPunct.length > 0 &&
      uNoEndPunct[0] !== mNoEndPunct[0] &&
      uNoEndPunct[0].toLowerCase() === mNoEndPunct[0].toLowerCase();
    notes.push(
      firstCharDiff
        ? 'Viết hoa đầu câu / chữ hoa-thường'
        : 'Chữ hoa / chữ thường'
    );
  }

  // 2. Dấu chấm / chấm hỏi / chấm than cuối câu
  const uEndPunct = (uTypo.match(/[.!?]+$/) || [''])[0];
  const mEndPunct = (mTypo.match(/[.!?]+$/) || [''])[0];
  if (uEndPunct !== mEndPunct) {
    notes.push('Dấu câu cuối câu');
  }

  // 3. Khoảng trắng thừa
  if (userRaw.trim() !== uTypo) {
    notes.push('Khoảng trắng / dấu nháy');
  }

  // 4. Dạng viết tắt phủ định tương đương (don't / do not)
  if (
    uNoEndPunct.toLowerCase() !== mNoEndPunct.toLowerCase() &&
    normalizeForGrammarCompare(uTypo) === normalizeForGrammarCompare(mTypo)
  ) {
    notes.push('Dạng viết tắt tương đương');
  }

  return notes;
}

/**
 * Chấm điểm & so sánh trực quan bài làm tự luận / viết lại câu / điền từ với danh sách đáp án mẫu.
 */
export function gradeWrittenAnswer(
  userInput: string,
  modelAnswers: string[],
  questionPrompt?: string
): WrittenGradeResult {
  const cleanModels = modelAnswers
    .map((m) => stripRichTags(m).trim())
    .filter(Boolean);

  const userRaw = userInput.trim();
  if (cleanModels.length === 0) {
    return {
      userRaw,
      isCorrect: false,
      isExactMatch: false,
      matchedModel: '',
      allModels: [],
      ignoredMinorNotes: [],
      userTokens: userRaw ? [{ text: userRaw, status: 'mismatch' }] : [],
      modelTokens: [],
      similarityPercent: 0,
    };
  }

  const starter = extractRewriteStarter(questionPrompt);
  const normUser = normalizeForGrammarCompare(userRaw);

  // 1. Kiểm tra khớp ĐÚNG với bất kỳ đáp án mẫu hoặc biến thể hợp lệ nào
  if (normUser.length > 0) {
    for (const model of cleanModels) {
      const variants = buildAcceptableVariants(model, starter);
      for (const variant of variants) {
        const normVariant = normalizeForGrammarCompare(variant);
        if (normVariant && normUser === normVariant) {
          const isExactMatch = normalizeTypography(userRaw) === normalizeTypography(variant);
          const ignoredMinorNotes = isExactMatch
            ? []
            : detectForgivenMinorNotes(userRaw, variant);
          const diff = computeWordDiff(userRaw, variant);
          return {
            userRaw,
            isCorrect: true,
            isExactMatch,
            matchedModel: model,
            allModels: cleanModels,
            ignoredMinorNotes,
            userTokens: diff.userTokens.map((t) =>
              t.status === 'mismatch' ? { ...t, status: 'forgiven' } : t
            ),
            modelTokens: diff.modelTokens.map((t) =>
              t.status === 'missing' ? { ...t, status: 'forgiven' } : t
            ),
            similarityPercent: 100,
          };
        }
      }
    }
  }

  // 2. Nếu chưa đúng, chọn đáp án mẫu gần nhất (độ tương đồng cao nhất) để hiển thị so sánh chi tiết
  let bestModel = cleanModels[0];
  let bestDiff = computeWordDiff(userRaw, cleanModels[0]);

  for (let idx = 0; idx < cleanModels.length; idx++) {
    const model = cleanModels[idx];
    const variants = buildAcceptableVariants(model, starter);
    for (const variant of variants) {
      const candidateDiff = computeWordDiff(userRaw, variant);
      if (candidateDiff.similarityPercent > bestDiff.similarityPercent) {
        bestModel = model;
        bestDiff = candidateDiff;
      }
    }
  }

  return {
    userRaw,
    isCorrect: false,
    isExactMatch: false,
    matchedModel: bestModel,
    allModels: cleanModels,
    ignoredMinorNotes: [],
    userTokens: bestDiff.userTokens,
    modelTokens: bestDiff.modelTokens,
    similarityPercent: bestDiff.similarityPercent,
  };
}
