import { ActiveTestSelection, QuestionItem } from '../types/game';

/**
 * Danh sách ID của các bộ đề demo cũ đã gỡ bỏ (dùng để tự động dọn sạch trong localStorage người dùng cũ).
 */
export const LEGACY_DEMO_QUESTION_IDS = new Set<string>([
  '9se1_rev_01', '9se1_rev_02', '9se1_rev_03', '9se1_rev_04',
  '9se1_rev_05', '9se1_rev_06', '9se1_rev_07', '9se1_rev_08',
  '9se1_rev_09', '9se1_rev_10', '9se1_rev_11', '9se1_rev_12',
  '9se1_rev_13', '9se1_rev_14', '9se1_rev_15', '9se1_rev_16',
  '7a_rev_01', '7a_rev_02', '7a_rev_03', '7a_rev_04', '7a_rev_05', '7a_rev_06',
  '5a_u1_01', '5a_u1_02', '5a_u1_03', '5a_u1_04',
]);

export function isLegacyDemoQuestion(q: Pick<QuestionItem, 'id' | 'source'>): boolean {
  return q.source === 'default' || LEGACY_DEMO_QUESTION_IDS.has(q.id);
}

/**
 * Không cài sẵn đề demo — toàn bộ kho đề lấy trực tiếp từ Google Drive hoặc file giáo viên tự nhập.
 */
export const DEFAULT_QUESTIONS: QuestionItem[] = [];

export const DEFAULT_ACTIVE_SELECTION: ActiveTestSelection = {
  className: '',
  testName: '',
};

/**
 * Quy đổi ngày tạo (createdAt) / ngày cập nhật (updatedAt) sang mốc mili-giây để sắp xếp đề mới nhất lên đầu.
 * Nếu createdAt là ngày thuần (YYYY-MM-DD) và updatedAt trùng ngày đó, ưu tiên giờ chi tiết của updatedAt.
 */
export function getExamDateTimestamp(createdAt?: string, updatedAt?: string): number {
  const c = typeof createdAt === 'string' ? createdAt.trim() : '';
  const u = typeof updatedAt === 'string' ? updatedAt.trim() : '';
  const uMs = u ? Date.parse(u) : NaN;
  const cMs = c ? Date.parse(c) : NaN;

  if (c && /^\d{4}-\d{2}-\d{2}$/.test(c) && u && u.startsWith(c) && Number.isFinite(uMs)) {
    return uMs;
  }
  if (Number.isFinite(cMs)) return cMs;
  if (Number.isFinite(uMs)) return uMs;
  return 0;
}

/**
 * Định dạng ngày tạo đề ngắn gọn theo chuẩn DD/MM/YYYY cho giao diện chọn đề.
 */
export function formatExamDateLabel(createdAt?: string, updatedAt?: string): string {
  const raw = (createdAt && createdAt.trim()) || (updatedAt && updatedAt.trim()) || '';
  if (!raw) return '';
  const ymd = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (ymd) {
    return `${ymd[3]}/${ymd[2]}/${ymd[1]}`;
  }
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) return '';
  return new Date(ms).toLocaleDateString('vi-VN');
}

export function getSelectionKey(selection: ActiveTestSelection): string {
  return `${selection.className}::${selection.testName}`;
}

/**
 * Lấy trọn gói toàn bộ câu hỏi của Bài kiểm tra đang chọn (không chia cắt theo phần).
 */
export function filterQuestionsBySelection(
  bank: QuestionItem[],
  selection: ActiveTestSelection
): QuestionItem[] {
  if (bank.length === 0) return [];
  if (!selection.className && !selection.testName) return bank;
  const byClass = bank.filter((q) => q.className === selection.className);
  const byTest = byClass.filter((q) => q.testName === selection.testName);

  if (byTest.length > 0) return byTest;
  if (byClass.length > 0) return byClass;
  return [];
}

export function getQuestionOptions(q: QuestionItem): [string, string, string, string] {
  return [q.optionA, q.optionB, q.optionC, q.optionD];
}

/**
 * Kiểm tra câu hỏi có đủ các phương án trắc nghiệm (ít nhất 2 lựa chọn không rỗng) hay không.
 */
export function hasMcqOptions(q: QuestionItem): boolean {
  const nonEmpty = [q.optionA, q.optionB, q.optionC, q.optionD].filter(
    (opt) => typeof opt === 'string' && opt.trim().length > 0
  );
  return nonEmpty.length >= 2;
}

/**
 * Nhận diện câu hỏi dạng tự luận / phải ghi đáp án (rewrite, fill_blank, word_form, word_bank, short_answer, written...)
 * hoặc câu có danh sách đáp án mẫu `acceptedAnswers` / không có phương án A–D.
 */
export function isWrittenQuestion(q: QuestionItem): boolean {
  const qType = q.questionType?.trim().toLowerCase();
  if (qType && qType !== 'mcq' && qType !== 'multiple_choice') {
    return true;
  }
  if (Array.isArray(q.acceptedAnswers) && q.acceptedAnswers.some((a) => a.trim().length > 0)) {
    return true;
  }
  if (!hasMcqOptions(q)) {
    return true;
  }
  return false;
}

/**
 * Trả về danh sách các đáp án mẫu chuẩn của câu hỏi (ưu tiên `acceptedAnswers`, kèm đáp án đúng chính `options[correctIndex]`).
 */
export function getModelAnswers(q: QuestionItem): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  const pushClean = (raw?: string) => {
    const trimmed = typeof raw === 'string' ? raw.trim() : '';
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  };

  if (Array.isArray(q.acceptedAnswers)) {
    for (const ans of q.acceptedAnswers) {
      pushClean(ans);
    }
  }
  const opts = getQuestionOptions(q);
  pushClean(opts[q.correctIndex]);
  if (result.length === 0) {
    pushClean(opts.find((o) => o.trim().length > 0));
  }
  return result;
}

/**
 * Bộ phân tích CSV chuẩn RFC-4180 (UTF-8):
 * Xử lý chính xác dấu ngoặc kép "...", dấu phẩy bên trong câu hỏi/đáp án,
 * dấu ngoặc kép lồng nhau "" và cả xuống dòng bên trong ô trích dẫn.
 */
export function parseCsvRowsRFC4180(raw: string): string[][] {
  const text = raw.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field.trim());
        field = '';
      } else if (ch === '\r') {
        if (text[i + 1] === '\n') i++;
        row.push(field.trim());
        if (row.some((cell) => cell.length > 0)) rows.push(row);
        row = [];
        field = '';
      } else if (ch === '\n') {
        row.push(field.trim());
        if (row.some((cell) => cell.length > 0)) rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) rows.push(row);
  return rows;
}

function parseCorrectIndex(raw: unknown): 0 | 1 | 2 | 3 | -1 {
  const s = String(raw ?? '').trim().toUpperCase();
  if (s === '0' || s === 'A') return 0;
  if (s === '1' || s === 'B') return 1;
  if (s === '2' || s === 'C') return 2;
  if (s === '3' || s === 'D') return 3;
  return -1;
}

function parseDifficulty(raw: unknown): 1 | 2 | 3 {
  const n = Number(raw);
  if (n === 2) return 2;
  if (n === 3) return 3;
  return 1;
}

/**
 * Chuyển đổi chuỗi '\n' (2 ký tự) trong passage / transcript thành ký tự xuống dòng thật.
 */
export function decodeMultilineText(raw?: string): string | undefined {
  if (!raw) return undefined;
  const normalized = raw
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\r\n/g, '\n')
    .trim();
  return normalized.length > 0 ? normalized : undefined;
}

/**
 * Cơ chế kế thừa thông minh theo groupId:
 * Nếu nhiều câu hỏi cùng groupId (trong cùng Lớp + Bài kiểm tra) và giáo viên chỉ dán
 * passage / audioUrl / transcript ở câu đầu tiên của nhóm, các câu còn lại tự động kế thừa.
 */
export function applyGroupInheritance(questions: QuestionItem[]): QuestionItem[] {
  const groupCache = new Map<
    string,
    {
      passage?: string;
      wordBank?: string[];
      audioUrl?: string;
      transcript?: string;
      imageUrl?: string;
    }
  >();

  return questions.map((q) => {
    const groupId = q.groupId?.trim() || undefined;
    const passage = decodeMultilineText(q.passage);
    const wordBank =
      Array.isArray(q.wordBank) && q.wordBank.length > 0
        ? q.wordBank.map((w) => String(w ?? '').trim()).filter(Boolean)
        : undefined;
    const audioUrl = sanitizeExternalMediaUrl(q.audioUrl);
    const transcript = decodeMultilineText(q.transcript);
    const imageUrl = sanitizeExternalMediaUrl(q.imageUrl);

    if (!groupId) {
      return {
        ...q,
        groupId: undefined,
        passage,
        wordBank: wordBank && wordBank.length > 0 ? wordBank : undefined,
        audioUrl,
        transcript,
        imageUrl,
      };
    }

    const scopeKey = `${q.className}::${q.testName}::${groupId}`;
    const cached = groupCache.get(scopeKey) || {};

    const resolvedPassage = passage ?? cached.passage;
    const resolvedWordBank =
      wordBank && wordBank.length > 0 ? wordBank : cached.wordBank;
    const resolvedAudioUrl = audioUrl ?? cached.audioUrl;
    const resolvedTranscript = transcript ?? cached.transcript;
    const resolvedImageUrl = imageUrl ?? cached.imageUrl;

    groupCache.set(scopeKey, {
      passage: resolvedPassage,
      wordBank: resolvedWordBank,
      audioUrl: resolvedAudioUrl,
      transcript: resolvedTranscript,
      imageUrl: resolvedImageUrl,
    });

    return {
      ...q,
      groupId,
      passage: resolvedPassage,
      wordBank: resolvedWordBank,
      audioUrl: resolvedAudioUrl,
      transcript: resolvedTranscript,
      imageUrl: resolvedImageUrl,
    };
  });
}

/**
 * Kiểm tra & làm sạch URL media (audioUrl / imageUrl) từ JSON/CSV bên ngoài:
 * - Giữ nguyên "TTS", đường dẫn tương đối (/assets/...), và tên file Drive (vd: u7_track1.mp3)
 * - Chặn tuyệt đối các scheme nguy hiểm (javascript:, data:, vbscript:, file:)
 */
export function sanitizeExternalMediaUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.toUpperCase() === 'TTS') return 'TTS';
  // Chặn protocol-relative hoặc scheme nguy hiểm
  if (trimmed.startsWith('//')) return undefined;
  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme !== 'http' && scheme !== 'https') {
      return undefined;
    }
  }
  return trimmed;
}

interface MrSonExamAudio {
  src?: string;
  fallbackTts?: boolean;
}

interface MrSonExamGroup {
  id?: string;
  title?: string;
  passage?: string;
  wordBank?: unknown;
  transcript?: string;
  audio?: MrSonExamAudio | null;
  image?: string;
  media?: { image?: string; audio?: string } | null;
}

interface MrSonExamQuestion {
  id?: string | number;
  section?: string;
  skill?: string;
  type?: string;
  prompt?: string;
  question?: string;
  options?: unknown[];
  optionA?: string;
  optionB?: string;
  optionC?: string;
  optionD?: string;
  answerIndex?: number | string;
  correctIndex?: number | string;
  acceptedAnswers?: unknown;
  correctAnswer?: string;
  answer?: string;
  difficulty?: number | string;
  isBoss?: boolean;
  explanationVi?: string;
  explanation?: string;
  evidence?: string;
  groupId?: string | null;
  passage?: string;
  wordBank?: unknown;
  transcript?: string;
  audio?: MrSonExamAudio | null;
  audioUrl?: string;
  imageUrl?: string;
  media?: { image?: string; audio?: string } | null;
}

interface MrSonExamData {
  schema?: string;
  schemaVersion?: string;
  meta?: {
    id?: string;
    schema?: string;
    className?: string;
    testName?: string;
    title?: string;
    createdAt?: string;
  };
  groups?: Record<string, MrSonExamGroup> | MrSonExamGroup[];
  questions?: MrSonExamQuestion[];
}

export function isMrSonExamV1(data: unknown): data is MrSonExamData {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const obj = data as Record<string, unknown>;
  if (!Array.isArray(obj.questions)) return false;
  const meta =
    obj.meta && typeof obj.meta === 'object' && !Array.isArray(obj.meta)
      ? (obj.meta as Record<string, unknown>)
      : null;

  if (obj.schema === 'mrson-exam-v1' || meta?.schema === 'mrson-exam-v1') {
    return true;
  }
  if (meta && ('className' in meta || 'testName' in meta || 'id' in meta)) {
    return true;
  }
  if (obj.groups && typeof obj.groups === 'object') {
    return true;
  }
  const first = obj.questions[0];
  if (first && typeof first === 'object' && !Array.isArray(first)) {
    const f = first as Record<string, unknown>;
    if ('prompt' in f && ('answerIndex' in f || 'explanationVi' in f || 'isBoss' in f)) {
      return true;
    }
  }
  return false;
}

function normalizeWordBank(raw: unknown): string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const items = raw
    .map((item) => (typeof item === 'string' || typeof item === 'number' ? String(item).trim() : ''))
    .filter(Boolean);
  return items.length > 0 ? items : undefined;
}

function normalizeAcceptedAnswers(raw: unknown): string[] | undefined {
  const list: string[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string' || typeof item === 'number') {
        const s = String(item).trim();
        if (s) list.push(s);
      }
    }
  } else if (typeof raw === 'string' && raw.trim()) {
    const parts = raw
      .split(/\r?\n|\s*\|\|\s*|\s*\|\s*/)
      .map((s) => s.trim())
      .filter(Boolean);
    list.push(...parts);
  }
  if (list.length === 0) return undefined;
  const deduped: string[] = [];
  const seen = new Set<string>();
  for (const item of list) {
    const k = item.toLowerCase();
    if (!seen.has(k)) {
      seen.add(k);
      deduped.push(item);
    }
  }
  return deduped.length > 0 ? deduped : undefined;
}

export interface ParseMrSonOptions {
  fallbackClassName?: string;
  fallbackTestName?: string;
  createdAt?: string;
  source?: QuestionItem['source'];
  sourceFileId?: string;
  usedIds?: Set<string>;
}

/**
 * Chuyển đổi file JSON chuẩn `mrson-exam-v1` sang mảng `QuestionItem[]` của Tinh Linh Đại Chiến:
 * - Gộp toàn bộ `data.questions` vào 1 `className` (`data.meta.className`) & 1 `testName` (`data.meta.testName`).
 * - Kế thừa đầy đủ `passage`, `wordBank`, `transcript`, `audio.src` / `fallbackTts -> "TTS"`, `image` từ `data.groups[q.groupId]`.
 * - Luôn giữ 4 đáp án A–D cho mọi dạng câu hỏi (rewrite, word_form, word_bank, fill_blank...) để 50/50 chạy ổn định.
 */
export function parseMrSonJsonToQuizCatcher(
  data: unknown,
  options: ParseMrSonOptions = {}
): QuestionItem[] {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
  const doc = data as MrSonExamData;
  const rawQuestions = Array.isArray(doc.questions) ? doc.questions : [];
  if (rawQuestions.length === 0) return [];

  const meta = doc.meta && typeof doc.meta === 'object' ? doc.meta : {};
  const metaId = typeof meta.id === 'string' && meta.id.trim() ? meta.id.trim() : '';
  const createdAt =
    (typeof meta.createdAt === 'string' && meta.createdAt.trim()) ||
    (options.createdAt && options.createdAt.trim()) ||
    undefined;
  const className =
    (typeof meta.className === 'string' && meta.className.trim()) ||
    (options.fallbackClassName || '').trim() ||
    'Google Drive';
  const testName =
    (typeof meta.testName === 'string' && meta.testName.trim()) ||
    (typeof meta.title === 'string' && meta.title.trim()) ||
    (options.fallbackTestName || '').trim() ||
    'Bài kiểm tra mới';

  // Chuẩn hóa bảng tra cứu groups (hỗ trợ cả Record<string, Group> chuẩn và Array<Group>)
  const groupMap = new Map<string, MrSonExamGroup>();
  if (doc.groups) {
    if (Array.isArray(doc.groups)) {
      for (const g of doc.groups) {
        if (g && typeof g === 'object' && typeof g.id === 'string' && g.id.trim()) {
          groupMap.set(g.id.trim(), g);
        }
      }
    } else if (typeof doc.groups === 'object') {
      for (const [k, v] of Object.entries(doc.groups)) {
        if (v && typeof v === 'object') {
          groupMap.set(k.trim(), v);
        }
      }
    }
  }

  const usedIds = options.usedIds ?? new Set<string>();
  const parsed: QuestionItem[] = [];

  for (let i = 0; i < rawQuestions.length; i++) {
    const q = rawQuestions[i];
    if (!q || typeof q !== 'object') continue;

    const promptText =
      (typeof q.prompt === 'string' && q.prompt.trim()) ||
      (typeof q.question === 'string' && q.question.trim()) ||
      '';
    if (!promptText) continue;

    let optionA = typeof q.optionA === 'string' ? q.optionA.trim() : '';
    let optionB = typeof q.optionB === 'string' ? q.optionB.trim() : '';
    let optionC = typeof q.optionC === 'string' ? q.optionC.trim() : '';
    let optionD = typeof q.optionD === 'string' ? q.optionD.trim() : '';

    if (Array.isArray(q.options) && q.options.length > 0) {
      optionA = String(q.options[0] ?? '').trim();
      optionB = String(q.options[1] ?? '').trim();
      optionC = String(q.options[2] ?? '').trim();
      optionD = String(q.options[3] ?? '').trim();
    }

    const questionType =
      typeof q.type === 'string' && q.type.trim() ? q.type.trim().toLowerCase() : undefined;

    let acceptedAnswers = normalizeAcceptedAnswers(q.acceptedAnswers);
    if (!acceptedAnswers) {
      const fallbackTextAns =
        (typeof q.correctAnswer === 'string' && q.correctAnswer.trim()) ||
        (typeof q.answer === 'string' &&
        q.answer.trim() &&
        parseCorrectIndex(q.answer) === -1
          ? q.answer.trim()
          : '');
      if (fallbackTextAns) {
        acceptedAnswers = normalizeAcceptedAnswers(fallbackTextAns);
      }
    }

    const hasAnyOption = Boolean(optionA || optionB || optionC || optionD);
    if (!hasAnyOption && (!acceptedAnswers || acceptedAnswers.length === 0)) continue;

    if (!hasAnyOption && acceptedAnswers && acceptedAnswers.length > 0) {
      optionA = acceptedAnswers[0];
    }

    const rawAnswer = q.answerIndex !== undefined ? q.answerIndex : q.correctIndex;
    let correctIndex = parseCorrectIndex(rawAnswer);
    if (correctIndex === -1) {
      if (acceptedAnswers && acceptedAnswers.length > 0) {
        const optsCheck = [optionA, optionB, optionC, optionD];
        const matchedOptIdx = optsCheck.findIndex(
          (o) => o && acceptedAnswers!.some((a) => a.toLowerCase() === o.toLowerCase())
        );
        correctIndex = (matchedOptIdx >= 0 ? matchedOptIdx : 0) as 0 | 1 | 2 | 3;
      } else {
        continue;
      }
    }

    const rawQId =
      q.id !== undefined && q.id !== null && String(q.id).trim() !== ''
        ? String(q.id).trim()
        : `q${i + 1}`;
    const baseId =
      metaId && !rawQId.startsWith(`${metaId}_`) ? `${metaId}_${rawQId}` : rawQId;
    let uniqueId = baseId;
    if (usedIds.has(uniqueId)) {
      uniqueId = `${baseId}_${i + 1}`;
    }
    usedIds.add(uniqueId);

    const skill =
      typeof q.skill === 'string' && q.skill.trim() ? q.skill.trim() : undefined;
    const section =
      (typeof q.section === 'string' && q.section.trim()) || skill || 'Trắc nghiệm';

    const difficulty: 1 | 2 | 3 =
      q.isBoss === true ? 3 : parseDifficulty(q.difficulty);

    const opts = [optionA, optionB, optionC, optionD];
    const primaryAnswerText = acceptedAnswers?.[0] || opts[correctIndex];
    const explanation =
      (typeof q.explanationVi === 'string' && q.explanationVi.trim()) ||
      (typeof q.explanation === 'string' && q.explanation.trim()) ||
      `Đáp án đúng là: ${primaryAnswerText}.`;

    const evidence =
      typeof q.evidence === 'string' && q.evidence.trim()
        ? q.evidence.trim()
        : undefined;

    const groupId =
      typeof q.groupId === 'string' && q.groupId.trim()
        ? q.groupId.trim()
        : undefined;
    const group = groupId ? groupMap.get(groupId) : undefined;

    const passage = decodeMultilineText(
      (typeof group?.passage === 'string' && group.passage.trim() ? group.passage : undefined) ??
        (typeof q.passage === 'string' ? q.passage : undefined)
    );

    const wordBank = normalizeWordBank(group?.wordBank) ?? normalizeWordBank(q.wordBank);

    const transcript = decodeMultilineText(
      (typeof group?.transcript === 'string' && group.transcript.trim()
        ? group.transcript
        : undefined) ?? (typeof q.transcript === 'string' ? q.transcript : undefined)
    );

    // Ưu tiên audio từ group.audio -> q.audio -> q.audioUrl; fallbackTts === true -> "TTS"
    const audioSourceObj = group?.audio ?? q.audio;
    let audioUrl: string | undefined;
    const rawAudioSrc =
      (typeof audioSourceObj?.src === 'string' && audioSourceObj.src.trim()) ||
      (typeof q.media?.audio === 'string' && q.media.audio.trim()) ||
      (typeof q.audioUrl === 'string' && q.audioUrl.trim()) ||
      '';
    if (rawAudioSrc) {
      audioUrl = sanitizeExternalMediaUrl(rawAudioSrc);
    } else if (audioSourceObj?.fallbackTts === true) {
      audioUrl = 'TTS';
    }

    // Ưu tiên ảnh riêng của câu hỏi q.media?.image (hoặc q.imageUrl), sau đó fallback sang g.image
    const imageUrl = sanitizeExternalMediaUrl(
      (typeof q.media?.image === 'string' && q.media.image.trim() ? q.media.image : undefined) ??
        (typeof q.imageUrl === 'string' && q.imageUrl.trim() ? q.imageUrl : undefined) ??
        (typeof group?.image === 'string' && group.image.trim() ? group.image : undefined) ??
        (typeof group?.media?.image === 'string' && group.media.image.trim()
          ? group.media.image
          : undefined)
    );

    parsed.push({
      id: uniqueId,
      className,
      testName,
      section,
      skill,
      questionType,
      difficulty,
      question: promptText,
      optionA,
      optionB,
      optionC,
      optionD,
      correctIndex,
      acceptedAnswers,
      explanation,
      evidence,
      groupId,
      passage,
      wordBank,
      audioUrl,
      transcript,
      imageUrl,
      source: options.source,
      sourceFileId: options.sourceFileId,
      createdAt,
    });
  }

  return applyGroupInheritance(parsed);
}

/**
 * Chuẩn hóa CSV 12 cột & 16 cột (Reading + Listening):
 * id,className,testName,section,difficulty,question,optionA,optionB,optionC,optionD,correctIndex,explanation,groupId,passage,audioUrl,transcript
 * (Tương thích ngược 100% với file CSV 12 cột & 9 cột cũ)
 */
export function parseQuestionsFromCsv(raw: string): { questions: QuestionItem[]; error?: string } {
  const rows = parseCsvRowsRFC4180(raw);
  if (rows.length < 2) {
    return { questions: [], error: 'File CSV cần có dòng tiêu đề và ít nhất 1 câu hỏi.' };
  }

  const header = rows[0].map((h) => h.toLowerCase().trim());
  const is12PlusCol =
    header.includes('classname') ||
    header.includes('testname') ||
    header.includes('groupid') ||
    header.length >= 12;

  const findHeaderCol = (names: string[], fallbackIdx: number): number => {
    for (const name of names) {
      const idx = header.indexOf(name);
      if (idx !== -1) return idx;
    }
    return fallbackIdx;
  };

  const colId = findHeaderCol(['id', 'qid'], 0);
  const colClass = findHeaderCol(['classname', 'class', 'lop', 'lớp'], 1);
  const colTest = findHeaderCol(['testname', 'test', 'topic', 'bai'], 2);
  const colSection = findHeaderCol(['section', 'part', 'dangbai', 'type'], 3);
  const colDiff = findHeaderCol(['difficulty', 'diff', 'level'], 4);
  const colQuestion = findHeaderCol(['question', 'prompt', 'cauhoi'], 5);
  const colA = findHeaderCol(['optiona', 'a'], 6);
  const colB = findHeaderCol(['optionb', 'b'], 7);
  const colC = findHeaderCol(['optionc', 'c'], 8);
  const colD = findHeaderCol(['optiond', 'd'], 9);
  const colCorrect = findHeaderCol(['correctindex', 'correct', 'answer', 'dapan'], 10);
  const colExplain = findHeaderCol(['explanation', 'explain', 'giaithich'], 11);
  const colGroupId = findHeaderCol(['groupid', 'group', 'manhom'], 12);
  const colPassage = findHeaderCol(['passage', 'reading', 'doanvan'], 13);
  const colAudioUrl = findHeaderCol(['audiourl', 'audio', 'mp3', 'fileaudio'], 14);
  const colTranscript = findHeaderCol(['transcript', 'script', 'loithoai'], 15);

  const questions: QuestionItem[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    if (is12PlusCol) {
      if (cols.length < 11) {
        return {
          questions: [],
          error: `Dòng ${i + 1} thiếu cột (chuẩn 12–16 cột: id,className,testName,section,difficulty,question,optionA,optionB,optionC,optionD,correctIndex,explanation[,groupId,passage,audioUrl,transcript]).`,
        };
      }
      const getCell = (idx: number) => (idx >= 0 && idx < cols.length ? cols[idx].trim() : '');

      const rawId = getCell(colId);
      const className = getCell(colClass);
      const testName = getCell(colTest);
      const section = getCell(colSection);
      const rawDiff = getCell(colDiff);
      const question = getCell(colQuestion);
      const optionA = getCell(colA);
      const optionB = getCell(colB);
      const optionC = getCell(colC);
      const optionD = getCell(colD);
      const rawCorrect = getCell(colCorrect);
      const explanation = getCell(colExplain);
      const groupId = getCell(colGroupId) || undefined;
      const passage = decodeMultilineText(getCell(colPassage));
      const audioUrl = sanitizeExternalMediaUrl(getCell(colAudioUrl));
      const transcript = decodeMultilineText(getCell(colTranscript));

      const correctIndex = parseCorrectIndex(rawCorrect);
      if (correctIndex === -1) {
        return {
          questions: [],
          error: `Dòng ${i + 1} có correctIndex không hợp lệ ("${rawCorrect}" — dùng 0–3 hoặc A–D).`,
        };
      }
      if (!question) {
        return { questions: [], error: `Dòng ${i + 1} bị trống nội dung câu hỏi.` };
      }

      const opts = [optionA, optionB, optionC, optionD];
      questions.push({
        id: rawId || `csv_${Date.now()}_${i}`,
        className: className || 'Lớp Nhập Mới',
        testName: testName || 'Bài Kiểm Tra Mới',
        section: section || '1. Trắc nghiệm',
        difficulty: parseDifficulty(rawDiff),
        question,
        optionA,
        optionB,
        optionC,
        optionD,
        correctIndex,
        explanation: explanation || `Đáp án đúng là: ${opts[correctIndex]}.`,
        groupId,
        passage,
        audioUrl,
        transcript,
      });
    } else {
      // Legacy 9-col CSV fallback: regionId,difficulty,prompt,optionA,optionB,optionC,optionD,correctIndex,explanation
      if (cols.length < 8) {
        return { questions: [], error: `Dòng ${i + 1} trong CSV thiếu cột bắt buộc.` };
      }
      const [rawRegion, rawDiff, prompt, optionA, optionB, optionC, optionD, rawCorrect, explanation = ''] = cols;
      const correctIndex = parseCorrectIndex(rawCorrect);
      if (correctIndex === -1) {
        return { questions: [], error: `Dòng ${i + 1} có correctIndex không hợp lệ.` };
      }
      const opts = [optionA, optionB, optionC, optionD];
      questions.push({
        id: `legacy_csv_${Date.now()}_${i}`,
        className: 'Bộ Đề Nhập Cũ',
        testName: `Chủ đề ${rawRegion || 'Tổng hợp'}`,
        section: '1. Trắc nghiệm',
        difficulty: parseDifficulty(rawDiff),
        question: prompt,
        optionA,
        optionB,
        optionC,
        optionD,
        correctIndex,
        explanation: explanation || `Đáp án đúng là: ${opts[correctIndex]}.`,
      });
    }
  }

  return { questions: applyGroupInheritance(questions) };
}

export function normalizeRawQuestionObject(item: Record<string, unknown>, idx: number): QuestionItem | null {
  const questionText =
    typeof item.question === 'string'
      ? item.question.trim()
      : typeof item.prompt === 'string'
        ? item.prompt.trim()
        : '';

  if (!questionText) return null;

  let optionA = typeof item.optionA === 'string' ? item.optionA.trim() : '';
  let optionB = typeof item.optionB === 'string' ? item.optionB.trim() : '';
  let optionC = typeof item.optionC === 'string' ? item.optionC.trim() : '';
  let optionD = typeof item.optionD === 'string' ? item.optionD.trim() : '';

  if (Array.isArray(item.options) && item.options.length > 0) {
    optionA = String(item.options[0] ?? '').trim();
    optionB = String(item.options[1] ?? '').trim();
    optionC = String(item.options[2] ?? '').trim();
    optionD = String(item.options[3] ?? '').trim();
  }

  const questionType =
    typeof item.questionType === 'string' && item.questionType.trim()
      ? item.questionType.trim().toLowerCase()
      : typeof item.type === 'string' && item.type.trim()
        ? item.type.trim().toLowerCase()
        : undefined;

  const acceptedAnswers = normalizeAcceptedAnswers(
    item.acceptedAnswers ?? item.correctAnswer
  );

  const hasAnyOption = Boolean(optionA || optionB || optionC || optionD);
  if (!hasAnyOption && (!acceptedAnswers || acceptedAnswers.length === 0)) return null;
  if (!hasAnyOption && acceptedAnswers && acceptedAnswers.length > 0) {
    optionA = acceptedAnswers[0];
  }

  let correctIndex = parseCorrectIndex(
    item.correctIndex !== undefined ? item.correctIndex : item.answerIndex
  );
  if (correctIndex === -1) {
    if (acceptedAnswers && acceptedAnswers.length > 0) {
      correctIndex = 0;
    } else {
      return null;
    }
  }

  const rawSource =
    item.source === 'google_drive' || item.source === 'local' || item.source === 'default'
      ? item.source
      : undefined;

  const opts = [optionA, optionB, optionC, optionD];
  const primaryAnswerText = acceptedAnswers?.[0] || opts[correctIndex];
  const explanationText =
    (typeof item.explanation === 'string' && item.explanation.trim()) ||
    (typeof item.explanationVi === 'string' && item.explanationVi.trim()) ||
    `Đáp án đúng là: ${primaryAnswerText}.`;

  return {
    id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `q_${Date.now()}_${idx}`,
    className:
      typeof item.className === 'string' && item.className.trim()
        ? item.className.trim()
        : 'Lớp Nhập Mới',
    testName:
      typeof item.testName === 'string' && item.testName.trim()
        ? item.testName.trim()
        : 'Bài Kiểm Tra Mới',
    section:
      typeof item.section === 'string' && item.section.trim()
        ? item.section.trim()
        : typeof item.skill === 'string' && item.skill.trim()
          ? item.skill.trim()
          : 'Trắc nghiệm',
    skill: typeof item.skill === 'string' && item.skill.trim() ? item.skill.trim() : undefined,
    questionType,
    difficulty: item.isBoss === true ? 3 : parseDifficulty(item.difficulty),
    question: questionText,
    optionA,
    optionB,
    optionC,
    optionD,
    correctIndex,
    acceptedAnswers,
    explanation: explanationText,
    evidence:
      typeof item.evidence === 'string' && item.evidence.trim() ? item.evidence.trim() : undefined,
    groupId:
      typeof item.groupId === 'string' && item.groupId.trim() ? item.groupId.trim() : undefined,
    passage:
      typeof item.passage === 'string' ? decodeMultilineText(item.passage) : undefined,
    wordBank: normalizeWordBank(item.wordBank),
    audioUrl: sanitizeExternalMediaUrl(item.audioUrl),
    transcript:
      typeof item.transcript === 'string' ? decodeMultilineText(item.transcript) : undefined,
    imageUrl: sanitizeExternalMediaUrl(item.imageUrl),
    source: rawSource,
    sourceFileId:
      typeof item.sourceFileId === 'string' && item.sourceFileId.trim()
        ? item.sourceFileId.trim()
        : undefined,
    createdAt:
      typeof item.createdAt === 'string' && item.createdAt.trim()
        ? item.createdAt.trim()
        : undefined,
  };
}

export function parseQuestionsFromJson(
  raw: string,
  options?: { fallbackClassName?: string; fallbackTestName?: string; source?: QuestionItem['source'] }
): { questions: QuestionItem[]; error?: string } {
  try {
    const parsed = JSON.parse(raw);

    // Tự động nhận diện chuẩn đề thi mới `mrson-exam-v1`
    if (isMrSonExamV1(parsed)) {
      const converted = parseMrSonJsonToQuizCatcher(parsed, {
        fallbackClassName: options?.fallbackClassName,
        fallbackTestName: options?.fallbackTestName,
        source: options?.source ?? 'local',
      });
      if (converted.length === 0) {
        return {
          questions: [],
          error: 'File JSON chuẩn mrson-exam-v1 không có câu hỏi hợp lệ nào (kiểm tra prompt, options và answerIndex).',
        };
      }
      return { questions: converted };
    }

    const list = Array.isArray(parsed) ? parsed : parsed?.questions || parsed?.questionBank;
    if (!Array.isArray(list) || list.length === 0) {
      return { questions: [], error: 'File JSON phải chứa mảng câu hỏi hoặc đúng chuẩn mrson-exam-v1.' };
    }
    const normalized: QuestionItem[] = [];
    for (let i = 0; i < list.length; i++) {
      const q = normalizeRawQuestionObject(list[i] as Record<string, unknown>, i);
      if (!q) {
        return {
          questions: [],
          error: `Câu hỏi thứ #${i + 1} trong JSON bị thiếu trường bắt buộc (question, optionA–D, correctIndex).`,
        };
      }
      normalized.push(q);
    }
    return { questions: applyGroupInheritance(normalized) };
  } catch {
    return { questions: [], error: 'Không thể đọc file JSON. Vui lòng kiểm tra lại cú pháp.' };
  }
}

export function exportQuestionsToCsv(questions: QuestionItem[]): string {
  const header =
    'id,className,testName,section,difficulty,question,optionA,optionB,optionC,optionD,correctIndex,explanation,groupId,passage,audioUrl,transcript';
  const esc = (val: string | number | undefined) => {
    // Encode real newlines as literal \n so Excel / Google Sheets stays cleanly 1 row per question
    const s = String(val ?? '').replace(/\r?\n/g, '\\n');
    if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const rows = questions.map((q) =>
    [
      esc(q.id),
      esc(q.className),
      esc(q.testName),
      esc(q.section),
      q.difficulty,
      esc(q.question),
      esc(q.optionA),
      esc(q.optionB),
      esc(q.optionC),
      esc(q.optionD),
      q.correctIndex,
      esc(q.explanation),
      esc(q.groupId ?? ''),
      esc(q.passage ?? ''),
      esc(q.audioUrl ?? ''),
      esc(q.transcript ?? ''),
    ].join(',')
  );
  return '\uFEFF' + [header, ...rows].join('\n');
}

/**
 * Tạo file CSV mẫu chuẩn 16 cột gồm:
 * - 1 câu Trắc nghiệm thông thường
 * - 2 câu Đọc hiểu (Reading Cloze) dùng chung groupId "read_01" (chỉ cần điền passage ở câu 1)
 * - 2 câu Nghe hiểu (Listening) dùng chung groupId "listen_01" (chỉ cần điền audioUrl & transcript ở câu 1)
 */
export function generateSampleCsvTemplate(): string {
  const sampleRows: QuestionItem[] = [
    {
      id: 'sample_mcq_01',
      className: 'Lớp 9SE1',
      testName: 'Đề Mẫu 16 Cột (Reading & Listening)',
      section: 'Unit 7 • Trắc nghiệm',
      difficulty: 1,
      question: 'Ha Long Bay is one of the most famous natural ______ in Viet Nam.',
      optionA: 'wonders',
      optionB: 'schedules',
      optionC: 'passengers',
      optionD: 'souvenirs',
      correctIndex: 0,
      explanation: '"Natural wonders" nghĩa là kỳ quan thiên nhiên.',
    },
    {
      id: 'sample_read_01',
      className: 'Lớp 9SE1',
      testName: 'Đề Mẫu 16 Cột (Reading & Listening)',
      section: 'Reading • Cloze Test',
      difficulty: 2,
      question: 'Choose the best word to fill in blank (1) in the passage.',
      optionA: 'located',
      optionB: 'locating',
      optionC: 'location',
      optionD: 'locate',
      correctIndex: 0,
      explanation: 'Cấu trúc bị động "is located in..." (tọa lạc tại...).',
      groupId: 'read_01',
      passage:
        'Phong Nha - Ke Bang National Park is (1) ___ in Quang Binh Province, central Viet Nam. It is famous for its magnificent limestone mountains and huge cave systems.\nEvery year, thousands of tourists visit the park to (2) ___ underground rivers and learn about rare wildlife species.',
    },
    {
      id: 'sample_read_02',
      className: 'Lớp 9SE1',
      testName: 'Đề Mẫu 16 Cột (Reading & Listening)',
      section: 'Reading • Cloze Test',
      difficulty: 2,
      question: 'Choose the best word to fill in blank (2) in the passage.',
      optionA: 'explore',
      optionB: 'invent',
      optionC: 'produce',
      optionD: 'repair',
      correctIndex: 0,
      explanation: 'Động từ "explore" (khám phá) phù hợp với ngữ cảnh khám phá sông ngầm.',
      groupId: 'read_01',
      // Cố tình để trống passage ở câu 2 để minh họa cơ chế tự kế thừa theo groupId!
    },
    {
      id: 'sample_listen_01',
      className: 'Lớp 9SE1',
      testName: 'Đề Mẫu 16 Cột (Reading & Listening)',
      section: 'Listening • Hội thoại',
      difficulty: 2,
      question: 'Where is Lan planning to go with her family this weekend?',
      optionA: 'Ba Vi National Park',
      optionB: 'Da Nang Beach',
      optionC: 'Sa Pa Town',
      optionD: 'Phu Quoc Island',
      correctIndex: 0,
      explanation: 'Trong đoạn hội thoại, Lan nói: "We are going to Ba Vi National Park on Saturday morning."',
      groupId: 'listen_01',
      audioUrl: 'TTS',
      transcript:
        'Nam: Hi Lan! Do you have any plans for this weekend?\nLan: Yes! My family and I are going to Ba Vi National Park on Saturday morning.\nNam: That sounds wonderful! How will you get there?\nLan: My dad will drive our car, and we plan to have a picnic near the pine forest.',
    },
    {
      id: 'sample_listen_02',
      className: 'Lớp 9SE1',
      testName: 'Đề Mẫu 16 Cột (Reading & Listening)',
      section: 'Listening • Hội thoại',
      difficulty: 2,
      question: 'How will Lan’s family travel to the destination?',
      optionA: 'By train',
      optionB: 'By car',
      optionC: 'By coach',
      optionD: 'By motorbike',
      correctIndex: 1,
      explanation: 'Lan nói rõ: "My dad will drive our car".',
      groupId: 'listen_01',
      // Cố tình để trống audioUrl & transcript ở câu 2 để minh họa tự kế thừa theo groupId!
    },
  ];
  return exportQuestionsToCsv(sampleRows);
}

export function generateSampleJsonTemplate(): string {
  return JSON.stringify(DEFAULT_QUESTIONS.slice(0, 12), null, 2);
}

/**
 * Gộp câu hỏi mới vào ngân hàng đề hiện có (Append / Merge), tự động bỏ qua trùng ID
 */
export function mergeQuestionsSkipDuplicates(
  existing: QuestionItem[],
  incoming: QuestionItem[]
): { merged: QuestionItem[]; addedCount: number; skippedCount: number } {
  const existingIds = new Set(existing.map((q) => q.id));
  const toAdd: QuestionItem[] = [];
  let skippedCount = 0;

  for (const item of incoming) {
    if (existingIds.has(item.id)) {
      skippedCount++;
    } else {
      existingIds.add(item.id);
      toAdd.push(item);
    }
  }

  return {
    merged: [...existing, ...toAdd],
    addedCount: toAdd.length,
    skippedCount,
  };
}
