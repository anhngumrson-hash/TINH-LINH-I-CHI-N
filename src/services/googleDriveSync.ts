import { DEFAULT_GOOGLE_DRIVE_SYNC_URL } from '../config/assetsConfig';
import {
  applyGroupInheritance,
  decodeMultilineText,
  getExamDateTimestamp,
  isLegacyDemoQuestion,
  isMrSonExamV1,
  parseCsvRowsRFC4180,
  parseMrSonJsonToQuizCatcher,
  parseQuestionsFromJson,
  sanitizeExternalMediaUrl,
} from '../data/questions';
import {
  DriveAudioFile,
  DriveExamListItem,
  DriveMediaAsset,
  DriveSyncedFileSummary,
  DriveSyncFile,
  DriveSyncResponse,
  DriveSyncStatus,
  QuestionItem,
} from '../types/game';
import { driveAssetStore, extractGoogleDriveFileId } from './driveAssetStore';

const DRIVE_URL_STORAGE_KEY = 'anime_quiz_drive_sync_url';
const DRIVE_META_STORAGE_KEY = 'anime_quiz_drive_sync_meta';

interface StoredDriveMeta {
  folderName: string;
  lastSyncedAt: string | null;
  files: DriveSyncedFileSummary[];
  catalog: DriveExamListItem[];
  audioFiles: DriveAudioFile[];
}

const LEGACY_HARDCODED_URLS = new Set<string>([
  'https://script.google.com/macros/s/AKfycbydQG3QMS4OWjUFJFagRGZYJd6Qe94ooWHPB4daB75OqeRm0msEjSK4IKv3WIok71_iwA/exec',
  'https://script.google.com/macros/s/AKfycbwWWDnc6c6r_bXQB23Z61QkniAquXFL4N1SOjReaRO5GYm8yEO9zBdTCcRgX052xMDSkA/exec',
  'https://script.google.com/macros/s/AKfycbzfQxLtn7EDUnERFDyQMPVdkI1NL9gS9bUX3UFppzleo3RR-sGy9wvvYmVFhANF4xCqnw/exec',
  'https://script.google.com/macros/s/AKfycbxcNl3j-Oc4OHNyzsyQ_VZ5vVjMKFlHnS8VhfnaQmPtJgIWUQ3l4uBvKPmQyKPMxfCN/exec',
]);

export function getStoredDriveSyncUrl(): string {
  try {
    const saved = window.localStorage.getItem(DRIVE_URL_STORAGE_KEY)?.trim();
    if (saved && saved.length > 0) {
      if (LEGACY_HARDCODED_URLS.has(saved)) {
        window.localStorage.setItem(DRIVE_URL_STORAGE_KEY, DEFAULT_GOOGLE_DRIVE_SYNC_URL);
        return DEFAULT_GOOGLE_DRIVE_SYNC_URL;
      }
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_GOOGLE_DRIVE_SYNC_URL;
}

export function saveDriveSyncUrl(url: string): string {
  const cleaned = url.trim();
  try {
    if (cleaned) {
      window.localStorage.setItem(DRIVE_URL_STORAGE_KEY, cleaned);
    } else {
      window.localStorage.removeItem(DRIVE_URL_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
  return cleaned || DEFAULT_GOOGLE_DRIVE_SYNC_URL;
}

export function loadCachedDriveMeta(): StoredDriveMeta {
  try {
    const raw = window.localStorage.getItem(DRIVE_META_STORAGE_KEY);
    if (!raw) {
      return { folderName: '', lastSyncedAt: null, files: [], catalog: [], audioFiles: [] };
    }
    const parsed = JSON.parse(raw) as Partial<StoredDriveMeta>;
    return {
      folderName: typeof parsed.folderName === 'string' ? parsed.folderName : '',
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
      files: Array.isArray(parsed.files) ? parsed.files : [],
      catalog: Array.isArray(parsed.catalog) ? parsed.catalog : [],
      audioFiles: Array.isArray(parsed.audioFiles) ? parsed.audioFiles : [],
    };
  } catch {
    return { folderName: '', lastSyncedAt: null, files: [], catalog: [], audioFiles: [] };
  }
}

export function saveCachedDriveMeta(meta: StoredDriveMeta): void {
  try {
    window.localStorage.setItem(DRIVE_META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // ignore storage errors
  }
}

export function createInitialDriveStatus(questionBank: QuestionItem[]): DriveSyncStatus {
  const meta = loadCachedDriveMeta();
  const driveQuestionsCount = questionBank.filter((q) => q.source === 'google_drive').length;
  const assetStats = driveAssetStore.getStats();
  return {
    syncUrl: getStoredDriveSyncUrl(),
    syncing: false,
    status: meta.lastSyncedAt ? 'synced' : 'idle',
    folderName: meta.folderName,
    lastSyncedAt: meta.lastSyncedAt,
    files: meta.files,
    catalog: meta.catalog,
    loadingExamId: null,
    audioFiles: meta.audioFiles,
    totalDriveQuestions: driveQuestionsCount,
    totalDriveAssets: assetStats.total,
  };
}

function parseFlexibleCorrectIndex(raw: unknown): 0 | 1 | 2 | 3 | -1 {
  const s = String(raw ?? '').trim().toUpperCase();
  if (s === '0' || s === 'A') return 0;
  if (s === '1' || s === 'B') return 1;
  if (s === '2' || s === 'C') return 2;
  if (s === '3' || s === 'D') return 3;
  return -1;
}

function parseFlexibleDifficulty(raw: unknown): 1 | 2 | 3 {
  const n = Number(String(raw ?? '').trim());
  if (n === 2) return 2;
  if (n === 3) return 3;
  return 1;
}

function stripExamExtension(fileName: string): string {
  return fileName.replace(/\.(json|csv|xlsx?|gsheet)$/i, '').trim();
}

/**
 * Suy luận cặp (className, testName) đồng nhất cho 1 mục đề thi từ `?action=list`
 * - Ưu tiên `exam.meta.className` & `exam.meta.testName` (chuẩn `mrson-exam-v1`)
 * - Nếu là file CSV cũ chưa có meta: suy luận nhẹ từ tên file (VD: "9SE1 - Test 1.csv") hoặc fallback "Google Drive"
 */
export function resolveExamClassAndTest(exam: {
  name?: string;
  title?: string;
  meta?: { className?: string; testName?: string; title?: string };
}): { className: string; testName: string } {
  const metaClass = typeof exam.meta?.className === 'string' ? exam.meta.className.trim() : '';
  const metaTest =
    (typeof exam.meta?.testName === 'string' && exam.meta.testName.trim()) ||
    (typeof exam.meta?.title === 'string' && exam.meta.title.trim()) ||
    '';

  const baseName = stripExamExtension(exam.title || exam.name || '') || 'Bài kiểm tra Drive';
  if (metaClass && metaTest) {
    return { className: metaClass, testName: metaTest };
  }

  // Tách nhẹ theo dấu " - " hoặc " | " nếu file CSV cũ không có meta
  const parts = baseName.split(/\s+[-|–—]\s+/);
  if (!metaClass && parts.length >= 2) {
    return {
      className: parts[0].trim() || 'Google Drive',
      testName: metaTest || parts.slice(1).join(' - ').trim() || baseName,
    };
  }

  return {
    className: metaClass || 'Google Drive',
    testName: metaTest || baseName,
  };
}

function normalizeExamFormat(rawFormat: unknown, fileName?: string): 'json' | 'csv' {
  const f = String(rawFormat ?? '').trim().toLowerCase();
  if (f === 'json') return 'json';
  if (f === 'csv') return 'csv';
  if (fileName && /\.json$/i.test(fileName.trim())) return 'json';
  return 'csv';
}

function normalizeCatalogItem(raw: unknown): DriveExamListItem | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' ? obj.id.trim() : '';
  const name = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (!id && !name) return null;

  const format = normalizeExamFormat(obj.format, name);
  const title =
    (typeof obj.title === 'string' && obj.title.trim()) ||
    stripExamExtension(name) ||
    id;

  const rawMeta =
    obj.meta && typeof obj.meta === 'object' && !Array.isArray(obj.meta)
      ? (obj.meta as Record<string, unknown>)
      : undefined;

  const meta = rawMeta
    ? {
        id: typeof rawMeta.id === 'string' ? rawMeta.id.trim() : undefined,
        schema: typeof rawMeta.schema === 'string' ? rawMeta.schema.trim() : undefined,
        className: typeof rawMeta.className === 'string' ? rawMeta.className.trim() : undefined,
        testName: typeof rawMeta.testName === 'string' ? rawMeta.testName.trim() : undefined,
        title: typeof rawMeta.title === 'string' ? rawMeta.title.trim() : undefined,
        createdAt:
          typeof rawMeta.createdAt === 'string' && rawMeta.createdAt.trim()
            ? rawMeta.createdAt.trim()
            : undefined,
        questionCount:
          typeof rawMeta.questionCount === 'number' && Number.isFinite(rawMeta.questionCount)
            ? rawMeta.questionCount
            : typeof rawMeta.totalQuestions === 'number' && Number.isFinite(rawMeta.totalQuestions)
              ? rawMeta.totalQuestions
              : undefined,
      }
    : undefined;

  return {
    id: id || name,
    name: name || title,
    title,
    format,
    size: typeof obj.size === 'number' ? obj.size : undefined,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : undefined,
    meta,
    parseWarning: typeof obj.parseWarning === 'string' ? obj.parseWarning : undefined,
  };
}

/**
 * Parse 1 file CSV (hoặc Google Sheet export CSV) trả về từ Google Apps Script
 * theo chuẩn RFC-4180, hỗ trợ cả 12 cột cũ lẫn 16 cột mới (Reading & Listening + kế thừa groupId).
 */
function parseDriveCsvFile(
  file: DriveSyncFile,
  usedIds: Set<string>
): QuestionItem[] {
  if (!file.csvContent || !file.csvContent.trim()) return [];
  const rows = parseCsvRowsRFC4180(file.csvContent);
  if (rows.length < 2) return [];

  const header = rows[0].map((h) => h.toLowerCase().trim());

  const findCol = (names: string[], fallbackIdx: number): number => {
    for (const name of names) {
      const idx = header.indexOf(name);
      if (idx !== -1) return idx;
    }
    return fallbackIdx;
  };

  const colId = findCol(['id', 'qid'], 0);
  const colClass = findCol(['classname', 'class', 'lop', 'lớp'], 1);
  const colTest = findCol(['testname', 'test', 'topic', 'bai'], 2);
  const colSection = findCol(['section', 'part', 'dangbai', 'type'], 3);
  const colDiff = findCol(['difficulty', 'diff', 'level'], 4);
  const colQuestion = findCol(['question', 'prompt', 'cauhoi'], 5);
  const colA = findCol(['optiona', 'a'], 6);
  const colB = findCol(['optionb', 'b'], 7);
  const colC = findCol(['optionc', 'c'], 8);
  const colD = findCol(['optiond', 'd'], 9);
  const colCorrect = findCol(['correctindex', 'correct', 'answer', 'dapan'], 10);
  const colExplain = findCol(['explanation', 'explain', 'giaithich'], 11);
  const colGroupId = findCol(['groupid', 'group', 'manhom'], 12);
  const colPassage = findCol(['passage', 'reading', 'doanvan'], 13);
  const colAudioUrl = findCol(['audiourl', 'audio', 'mp3', 'fileaudio'], 14);
  const colTranscript = findCol(['transcript', 'script', 'loithoai'], 15);

  const fallbackClass =
    (file.fallbackClassName || '').trim() || 'Google Drive';
  const fallbackTest =
    (file.fallbackTestName || '').trim() ||
    stripExamExtension(file.fileName) ||
    'Bài kiểm tra Drive';

  const parsed: QuestionItem[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    const getCell = (idx: number) => (idx >= 0 && idx < cols.length ? cols[idx].trim() : '');

    const question = getCell(colQuestion);
    const optionA = getCell(colA);
    const optionB = getCell(colB);
    const optionC = getCell(colC);
    const optionD = getCell(colD);
    const correctIndex = parseFlexibleCorrectIndex(getCell(colCorrect));

    // Skip blank or malformed rows gracefully without aborting the entire Drive sync
    if (!question || correctIndex === -1 || (!optionA && !optionB && !optionC && !optionD)) {
      continue;
    }

    const rawId = getCell(colId);
    let uniqueId = rawId ? rawId : `${file.fileId}_${i}`;
    if (usedIds.has(uniqueId)) {
      uniqueId = `${file.fileId}_${rawId || i}_${i}`;
    }
    usedIds.add(uniqueId);

    const className = getCell(colClass) || fallbackClass;
    const testName = getCell(colTest) || fallbackTest;
    const section = getCell(colSection) || 'Trắc nghiệm';
    const difficulty = parseFlexibleDifficulty(getCell(colDiff));
    const opts = [optionA, optionB, optionC, optionD];
    const explanation =
      getCell(colExplain) || `Đáp án đúng là: ${opts[correctIndex]}.`;

    const groupId = getCell(colGroupId) || undefined;
    const passage = decodeMultilineText(getCell(colPassage));
    const audioUrl = sanitizeExternalMediaUrl(getCell(colAudioUrl));
    const transcript = decodeMultilineText(getCell(colTranscript));

    parsed.push({
      id: uniqueId,
      className,
      testName,
      section,
      difficulty,
      question,
      optionA,
      optionB,
      optionC,
      optionD,
      correctIndex,
      explanation,
      groupId,
      passage,
      audioUrl,
      transcript,
      source: 'google_drive',
      sourceFileId: file.fileId,
      createdAt: file.lastUpdated || undefined,
    });
  }

  return applyGroupInheritance(parsed);
}

/**
 * Phân luồng parse 1 bản ghi đề thi từ Web App API mới (`?action=get` hoặc phần tử trong `?action=all`):
 * - `format === 'json'` -> `parseMrSonJsonToQuizCatcher(data)` (hoặc fallback JSON chuẩn cũ)
 * - `format === 'csv'`  -> `parseDriveCsvFile(...)`
 */
function parseApiExamPayload(
  entry: {
    format?: unknown;
    file?: {
      id?: string;
      name?: string;
      title?: string;
      size?: number;
      updatedAt?: string;
      meta?: { className?: string; testName?: string; title?: string; createdAt?: string };
    };
    data?: unknown;
    content?: unknown;
  },
  fallbackExam: Partial<DriveExamListItem> | undefined,
  usedIds: Set<string>
): {
  questions: QuestionItem[];
  fileSummary: DriveSyncedFileSummary;
  className: string;
  testName: string;
} {
  const fileId =
    (typeof entry.file?.id === 'string' && entry.file.id.trim()) ||
    fallbackExam?.id ||
    `drive_${Date.now()}`;
  const fileName =
    (typeof entry.file?.name === 'string' && entry.file.name.trim()) ||
    fallbackExam?.name ||
    `${fileId}.json`;
  const format = normalizeExamFormat(entry.format ?? fallbackExam?.format, fileName);
  const title =
    (typeof entry.file?.title === 'string' && entry.file.title.trim()) ||
    fallbackExam?.title ||
    stripExamExtension(fileName);
  const updatedAt =
    (typeof entry.file?.updatedAt === 'string' && entry.file.updatedAt) ||
    fallbackExam?.updatedAt ||
    '';
  const fallbackCreatedAt =
    (typeof entry.file?.meta?.createdAt === 'string' && entry.file.meta.createdAt.trim()) ||
    (typeof fallbackExam?.meta?.createdAt === 'string' && fallbackExam.meta.createdAt.trim()) ||
    updatedAt ||
    undefined;

  const resolvedMeta = resolveExamClassAndTest({
    name: fileName,
    title,
    meta: entry.file?.meta ?? fallbackExam?.meta,
  });

  let questions: QuestionItem[] = [];

  if (format === 'json') {
    let jsonObj: unknown = entry.data;
    if (jsonObj === undefined && typeof entry.content === 'string' && entry.content.trim()) {
      try {
        jsonObj = JSON.parse(entry.content);
      } catch {
        jsonObj = undefined;
      }
    }

    if (jsonObj && isMrSonExamV1(jsonObj)) {
      questions = parseMrSonJsonToQuizCatcher(jsonObj, {
        fallbackClassName: resolvedMeta.className,
        fallbackTestName: resolvedMeta.testName,
        source: 'google_drive',
        sourceFileId: fileId,
        createdAt: fallbackCreatedAt,
        usedIds,
      });
    } else if (jsonObj !== undefined) {
      const parsedFallback = parseQuestionsFromJson(JSON.stringify(jsonObj), {
        fallbackClassName: resolvedMeta.className,
        fallbackTestName: resolvedMeta.testName,
        source: 'google_drive',
      });
      questions = parsedFallback.questions.map((q, idx) => {
        let uid = q.id || `${fileId}_${idx + 1}`;
        if (usedIds.has(uid)) {
          uid = `${fileId}_${uid}_${idx + 1}`;
        }
        usedIds.add(uid);
        return {
          ...q,
          id: uid,
          source: 'google_drive',
          sourceFileId: fileId,
          createdAt: q.createdAt || fallbackCreatedAt,
        };
      });
    }
  } else {
    const csvContent =
      typeof entry.content === 'string'
        ? entry.content
        : typeof entry.data === 'string'
          ? entry.data
          : '';
    questions = parseDriveCsvFile(
      {
        fileId,
        fileName,
        sourceType: 'csv',
        fallbackClassName: resolvedMeta.className,
        fallbackTestName: resolvedMeta.testName,
        lastUpdated: updatedAt,
        csvContent,
      },
      usedIds
    );
  }

  const finalClass = questions[0]?.className || resolvedMeta.className;
  const finalTest = questions[0]?.testName || resolvedMeta.testName;
  const finalCreatedAt = questions[0]?.createdAt || fallbackCreatedAt;

  return {
    questions,
    className: finalClass,
    testName: finalTest,
    fileSummary: {
      fileId,
      fileName,
      sourceType: format === 'json' ? 'json' : 'csv',
      format,
      title,
      size: typeof entry.file?.size === 'number' ? entry.file.size : fallbackExam?.size,
      fallbackClassName: finalClass,
      fallbackTestName: finalTest,
      createdAt: finalCreatedAt,
      lastUpdated: updatedAt,
      questionCount: questions.length,
      loaded: true,
      parseWarning: fallbackExam?.parseWarning,
    },
  };
}

function buildAppsScriptUrl(baseUrl: string, params: Record<string, string>): string {
  const trimmed = baseUrl.trim();
  const [withoutHash] = trimmed.split('#');
  const [basePart, existingQuery] = withoutHash.split('?');
  const search = new URLSearchParams(existingQuery || '');
  for (const [k, v] of Object.entries(params)) {
    search.set(k, v);
  }
  search.set('t', String(Date.now()));
  return `${basePart}?${search.toString()}`;
}

async function simpleGetJson(
  url: string
): Promise<{ ok: true; payload: Record<string, unknown> } | { ok: false; error: string }> {
  try {
    // Simple GET request: TUYỆT ĐỐI KHÔNG gắn custom headers (tránh CORS preflight OPTIONS)
    const response = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
    });

    if (!response.ok) {
      return { ok: false, error: `Máy chủ trả về mã lỗi HTTP ${response.status}.` };
    }

    const rawText = await response.text();
    let payload: unknown;
    try {
      payload = JSON.parse(rawText);
    } catch {
      return {
        ok: false,
        error:
          'Phản hồi từ Apps Script không phải JSON hợp lệ (hãy kiểm tra quyền truy cập Web App là "Anyone / Bất kỳ ai").',
      };
    }

    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return { ok: false, error: 'Dữ liệu phản hồi từ Google Apps Script không đúng định dạng.' };
    }

    return { ok: true, payload: payload as Record<string, unknown> };
  } catch {
    return {
      ok: false,
      error: 'Không thể kết nối tới Google Drive (mất mạng hoặc bị chặn).',
    };
  }
}

export interface DriveSyncResult {
  ok: boolean;
  folderName: string;
  syncedAt: string;
  fileSummaries: DriveSyncedFileSummary[];
  catalog: DriveExamListItem[];
  driveQuestions: QuestionItem[];
  driveAudioFiles: DriveAudioFile[];
  driveAssets: DriveMediaAsset[];
  hasAssetsField: boolean;
  error?: string;
}

export interface DriveCatalogResult {
  ok: boolean;
  mode: 'catalog' | 'legacy_full';
  folderName: string;
  syncedAt: string;
  catalog: DriveExamListItem[];
  fileSummaries: DriveSyncedFileSummary[];
  // Chỉ có dữ liệu nếu Apps Script là bản cũ trả thẳng `files[]`
  legacyDriveQuestions?: QuestionItem[];
  driveAudioFiles: DriveAudioFile[];
  driveAssets: DriveMediaAsset[];
  hasAssetsField: boolean;
  error?: string;
}

export interface DriveSingleExamResult {
  ok: boolean;
  examId: string;
  format: 'json' | 'csv';
  className: string;
  testName: string;
  questions: QuestionItem[];
  fileSummary?: DriveSyncedFileSummary;
  error?: string;
}

function isAudioFileName(fileName: string, mimeType?: string): boolean {
  if (mimeType && mimeType.toLowerCase().startsWith('audio/')) return true;
  return /\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(fileName.trim());
}

function extractAudioAndAssets(payload: DriveSyncResponse): {
  driveAssets: DriveMediaAsset[];
  hasAssetsField: boolean;
  driveAudioFiles: DriveAudioFile[];
} {
  const hasAssetsField = Array.isArray(payload.assets);
  const driveAssets: DriveMediaAsset[] = hasAssetsField
    ? (payload.assets || []).filter(
        (a): a is DriveMediaAsset =>
          Boolean(a && typeof a.fileId === 'string' && typeof a.fileName === 'string')
      )
    : [];

  const audioByKey = new Map<string, DriveAudioFile>();
  if (Array.isArray(payload.audioFiles)) {
    for (const af of payload.audioFiles) {
      if (!af || typeof af.fileName !== 'string' || typeof af.fileId !== 'string') continue;
      audioByKey.set(af.fileName.trim().toLowerCase(), {
        fileId: af.fileId,
        fileName: af.fileName.trim(),
        mimeType: af.mimeType,
        folderPath: af.folderPath,
        directUrl: af.directUrl,
        size: af.size,
        lastUpdated: af.lastUpdated,
      });
    }
  }
  for (const asset of driveAssets) {
    if (!isAudioFileName(asset.fileName, asset.mimeType)) continue;
    const key = asset.fileName.trim().toLowerCase();
    if (!audioByKey.has(key)) {
      audioByKey.set(key, {
        fileId: asset.fileId,
        fileName: asset.fileName.trim(),
        mimeType: asset.mimeType,
        folderPath: asset.folderPath,
        directUrl: asset.directUrl,
        lastUpdated: asset.lastUpdated,
      });
    }
  }

  return {
    driveAssets,
    hasAssetsField,
    driveAudioFiles: Array.from(audioByKey.values()),
  };
}

/**
 * BƯỚC 1 (Nhanh): Gọi `?action=list` để lấy danh mục toàn bộ đề thi (JSON `mrson-exam-v1` & CSV)
 * kèm `meta.className` / `meta.testName` giúp mở trang chọn Lớp & Bài kiểm tra tức thì.
 * Tự động tương thích ngược nếu URL là Apps Script cũ trả về `{ ok, files }`.
 */
export async function fetchDriveExamCatalog(syncUrl: string): Promise<DriveCatalogResult> {
  const trimmed = syncUrl.trim();
  if (!trimmed) {
    return {
      ok: false,
      mode: 'catalog',
      folderName: '',
      syncedAt: new Date().toISOString(),
      catalog: [],
      fileSummaries: [],
      driveAudioFiles: [],
      driveAssets: [],
      hasAssetsField: false,
      error: 'Chưa cấu hình đường dẫn Google Apps Script URL.',
    };
  }
  if (!/^https?:\/\//i.test(trimmed)) {
    return {
      ok: false,
      mode: 'catalog',
      folderName: '',
      syncedAt: new Date().toISOString(),
      catalog: [],
      fileSummaries: [],
      driveAudioFiles: [],
      driveAssets: [],
      hasAssetsField: false,
      error: 'Đường dẫn phải bắt đầu bằng https://',
    };
  }

  const url = buildAppsScriptUrl(trimmed, { action: 'list' });
  const res = await simpleGetJson(url);
  if (!res.ok) {
    return {
      ok: false,
      mode: 'catalog',
      folderName: '',
      syncedAt: new Date().toISOString(),
      catalog: [],
      fileSummaries: [],
      driveAudioFiles: [],
      driveAssets: [],
      hasAssetsField: false,
      error: res.error,
    };
  }

  const payload = res.payload as unknown as DriveSyncResponse;
  if (payload.ok === false) {
    return {
      ok: false,
      mode: 'catalog',
      folderName: payload.folderName || '',
      syncedAt: payload.syncedAt || new Date().toISOString(),
      catalog: [],
      fileSummaries: [],
      driveAudioFiles: [],
      driveAssets: [],
      hasAssetsField: false,
      error: payload.error || 'Google Apps Script báo lỗi khi lấy danh sách đề thi.',
    };
  }

  const folderName = payload.folderName || 'Google Drive';
  const syncedAt = payload.syncedAt || new Date().toISOString();
  const { driveAssets, hasAssetsField, driveAudioFiles } = extractAudioAndAssets(payload);

  if (hasAssetsField && !driveAssetStore.getDedicatedAssetsUrl()) {
    driveAssetStore.updateAssets(driveAssets, folderName, syncedAt);
  }

  // API mới: { ok, folderName, total, exams: [{ id, name, title, format, size, updatedAt, meta?, parseWarning? }] }
  if (Array.isArray(payload.exams)) {
    const catalog = payload.exams
      .map(normalizeCatalogItem)
      .filter((item): item is DriveExamListItem => item !== null)
      .sort(
        (a, b) =>
          getExamDateTimestamp(b.meta?.createdAt, b.updatedAt) -
          getExamDateTimestamp(a.meta?.createdAt, a.updatedAt)
      );

    const fileSummaries: DriveSyncedFileSummary[] = catalog.map((exam) => {
      const { className, testName } = resolveExamClassAndTest(exam);
      return {
        fileId: exam.id,
        fileName: exam.name,
        sourceType: exam.format === 'json' ? 'json' : 'csv',
        format: exam.format,
        title: exam.title,
        size: exam.size,
        fallbackClassName: className,
        fallbackTestName: testName,
        createdAt: exam.meta?.createdAt || exam.updatedAt || undefined,
        lastUpdated: exam.updatedAt || '',
        questionCount: exam.meta?.questionCount ?? 0,
        loaded: false,
        parseWarning: exam.parseWarning,
      };
    });

    return {
      ok: true,
      mode: 'catalog',
      folderName,
      syncedAt,
      catalog,
      fileSummaries,
      driveAudioFiles,
      driveAssets,
      hasAssetsField,
    };
  }

  // Tương thích ngược với Apps Script cũ trả trực tiếp `{ ok, files: [...] }`
  if (Array.isArray(payload.files)) {
    const usedIds = new Set<string>();
    const allDriveQuestions: QuestionItem[] = [];
    const fileSummaries: DriveSyncedFileSummary[] = [];
    const catalog: DriveExamListItem[] = [];

    for (const file of payload.files) {
      const qs = parseDriveCsvFile(file, usedIds);
      allDriveQuestions.push(...qs);
      const className = qs[0]?.className || file.fallbackClassName || 'Google Drive';
      const testName =
        qs[0]?.testName || file.fallbackTestName || stripExamExtension(file.fileName);
      fileSummaries.push({
        fileId: file.fileId,
        fileName: file.fileName,
        sourceType: file.sourceType === 'google_sheet' ? 'google_sheet' : 'csv',
        format: 'csv',
        title: testName,
        fallbackClassName: className,
        fallbackTestName: testName,
        createdAt: file.lastUpdated || undefined,
        lastUpdated: file.lastUpdated || '',
        questionCount: qs.length,
        loaded: true,
      });
      catalog.push({
        id: file.fileId,
        name: file.fileName,
        title: testName,
        format: 'csv',
        updatedAt: file.lastUpdated || '',
        meta: {
          className,
          testName,
          createdAt: file.lastUpdated || undefined,
          questionCount: qs.length,
        },
      });
    }

    catalog.sort(
      (a, b) =>
        getExamDateTimestamp(b.meta?.createdAt, b.updatedAt) -
        getExamDateTimestamp(a.meta?.createdAt, a.updatedAt)
    );
    fileSummaries.sort(
      (a, b) =>
        getExamDateTimestamp(b.createdAt, b.lastUpdated) -
        getExamDateTimestamp(a.createdAt, a.lastUpdated)
    );

    saveCachedDriveMeta({
      folderName,
      lastSyncedAt: syncedAt,
      files: fileSummaries,
      catalog,
      audioFiles: driveAudioFiles,
    });

    return {
      ok: true,
      mode: 'legacy_full',
      folderName,
      syncedAt,
      catalog,
      fileSummaries,
      legacyDriveQuestions: allDriveQuestions,
      driveAudioFiles,
      driveAssets,
      hasAssetsField,
    };
  }

  return {
    ok: true,
    mode: 'catalog',
    folderName,
    syncedAt,
    catalog: [],
    fileSummaries: [],
    driveAudioFiles,
    driveAssets,
    hasAssetsField,
  };
}

/**
 * BƯỚC 2 (Tải theo nhu cầu): Gọi `?action=get&id=<encodeURIComponent(exam.id)>`
 * và tự phân luồng JSON (`mrson-exam-v1`) hoặc CSV cũ.
 */
export async function fetchDriveExamById(
  syncUrl: string,
  exam: Pick<DriveExamListItem, 'id'> & Partial<DriveExamListItem>
): Promise<DriveSingleExamResult> {
  const trimmed = syncUrl.trim();
  const examId = (exam.id || '').trim();
  const fallbackFormat = normalizeExamFormat(exam.format, exam.name);
  const resolvedFallback = resolveExamClassAndTest(exam);

  if (!trimmed || !/^https?:\/\//i.test(trimmed) || !examId) {
    return {
      ok: false,
      examId,
      format: fallbackFormat,
      className: resolvedFallback.className,
      testName: resolvedFallback.testName,
      questions: [],
      error: 'Thiếu đường dẫn Apps Script hoặc mã đề thi.',
    };
  }

  // Dùng encodeURIComponent rõ ràng cho exam.id (URLSearchParams tự encode đúng chuẩn)
  const separator = trimmed.includes('?') ? '&' : '?';
  const url = `${trimmed}${separator}action=get&id=${encodeURIComponent(examId)}&t=${Date.now()}`;
  const res = await simpleGetJson(url);

  if (!res.ok) {
    return {
      ok: false,
      examId,
      format: fallbackFormat,
      className: resolvedFallback.className,
      testName: resolvedFallback.testName,
      questions: [],
      error: res.error,
    };
  }

  const payload = res.payload as {
    ok?: boolean;
    format?: unknown;
    file?: {
      id?: string;
      name?: string;
      title?: string;
      size?: number;
      updatedAt?: string;
      meta?: { className?: string; testName?: string; title?: string };
    };
    data?: unknown;
    content?: unknown;
    error?: string;
  };

  if (payload.ok === false) {
    return {
      ok: false,
      examId,
      format: fallbackFormat,
      className: resolvedFallback.className,
      testName: resolvedFallback.testName,
      questions: [],
      error: payload.error || 'Không thể tải chi tiết đề thi này từ Google Drive.',
    };
  }

  const usedIds = new Set<string>();
  const parsed = parseApiExamPayload(payload, exam, usedIds);
  const actualFormat = normalizeExamFormat(payload.format ?? exam.format, payload.file?.name ?? exam.name);

  if (parsed.questions.length === 0) {
    return {
      ok: false,
      examId,
      format: actualFormat,
      className: parsed.className,
      testName: parsed.testName,
      questions: [],
      fileSummary: parsed.fileSummary,
      error: `Đề "${parsed.testName}" không có câu hỏi hợp lệ nào.`,
    };
  }

  return {
    ok: true,
    examId,
    format: actualFormat,
    className: parsed.className,
    testName: parsed.testName,
    questions: parsed.questions,
    fileSummary: parsed.fileSummary,
  };
}

/**
 * Tải toàn bộ đề thi trong 1 lần gọi `?action=all` (hỗ trợ cả JSON `mrson-exam-v1` & CSV,
 * tự bỏ qua mọi phần tử có `ok === false`, đồng thời tương thích ngược với API `{ ok, files }` cũ).
 */
export async function fetchGoogleDriveQuestions(syncUrl: string): Promise<DriveSyncResult> {
  const trimmed = syncUrl.trim();
  if (!trimmed) {
    return {
      ok: false,
      folderName: '',
      syncedAt: new Date().toISOString(),
      fileSummaries: [],
      catalog: [],
      driveQuestions: [],
      driveAudioFiles: [],
      driveAssets: [],
      hasAssetsField: false,
      error: 'Chưa cấu hình đường dẫn Google Apps Script URL.',
    };
  }

  if (!/^https?:\/\//i.test(trimmed)) {
    return {
      ok: false,
      folderName: '',
      syncedAt: new Date().toISOString(),
      fileSummaries: [],
      catalog: [],
      driveQuestions: [],
      driveAudioFiles: [],
      driveAssets: [],
      hasAssetsField: false,
      error: 'Đường dẫn phải bắt đầu bằng https://',
    };
  }

  const url = buildAppsScriptUrl(trimmed, { action: 'all' });
  const res = await simpleGetJson(url);

  if (!res.ok) {
    return {
      ok: false,
      folderName: '',
      syncedAt: new Date().toISOString(),
      fileSummaries: [],
      catalog: [],
      driveQuestions: [],
      driveAudioFiles: [],
      driveAssets: [],
      hasAssetsField: false,
      error: res.error,
    };
  }

  const payload = res.payload as unknown as DriveSyncResponse;
  if (payload.ok === false) {
    return {
      ok: false,
      folderName: payload.folderName || '',
      syncedAt: payload.syncedAt || new Date().toISOString(),
      fileSummaries: [],
      catalog: [],
      driveQuestions: [],
      driveAudioFiles: [],
      driveAssets: [],
      hasAssetsField: false,
      error: payload.error || 'Google Apps Script báo lỗi khi quét thư mục Drive.',
    };
  }

  const folderName = payload.folderName || 'Google Drive';
  const syncedAt = payload.syncedAt || new Date().toISOString();
  const { driveAssets, hasAssetsField, driveAudioFiles } = extractAudioAndAssets(payload);

  if (hasAssetsField && !driveAssetStore.getDedicatedAssetsUrl()) {
    driveAssetStore.updateAssets(driveAssets, folderName, syncedAt);
  }

  const usedIds = new Set<string>();
  const allDriveQuestions: QuestionItem[] = [];
  const fileSummaries: DriveSyncedFileSummary[] = [];
  const catalog: DriveExamListItem[] = [];

  // API mới: { ok, folderName, total, exams: [ ...{ ok, format, file, data | content } ] }
  if (Array.isArray(payload.exams)) {
    for (const rawItem of payload.exams) {
      if (!rawItem || typeof rawItem !== 'object' || Array.isArray(rawItem)) continue;
      const item = rawItem as {
        ok?: boolean;
        format?: unknown;
        file?: {
          id?: string;
          name?: string;
          title?: string;
          size?: number;
          updatedAt?: string;
          meta?: { className?: string; testName?: string; title?: string; createdAt?: string };
        };
        data?: unknown;
        content?: unknown;
      };
      // Bắt buộc bỏ qua mọi phần tử có ok === false
      if (item.ok === false) continue;

      const parsed = parseApiExamPayload(item, undefined, usedIds);
      allDriveQuestions.push(...parsed.questions);
      fileSummaries.push(parsed.fileSummary);
      catalog.push({
        id: parsed.fileSummary.fileId,
        name: parsed.fileSummary.fileName,
        title: parsed.fileSummary.title || parsed.testName,
        format: parsed.fileSummary.format || 'json',
        size: parsed.fileSummary.size,
        updatedAt: parsed.fileSummary.lastUpdated,
        meta: {
          className: parsed.className,
          testName: parsed.testName,
          createdAt: parsed.fileSummary.createdAt,
          questionCount: parsed.questions.length,
        },
      });
    }
  } else if (Array.isArray(payload.files)) {
    // Tương thích ngược với Apps Script cũ trả `{ ok, files: [...] }`
    for (const file of payload.files) {
      const qs = parseDriveCsvFile(file, usedIds);
      allDriveQuestions.push(...qs);
      const className = qs[0]?.className || file.fallbackClassName || 'Google Drive';
      const testName =
        qs[0]?.testName || file.fallbackTestName || stripExamExtension(file.fileName);
      fileSummaries.push({
        fileId: file.fileId,
        fileName: file.fileName,
        sourceType: file.sourceType === 'google_sheet' ? 'google_sheet' : 'csv',
        format: 'csv',
        title: testName,
        fallbackClassName: className,
        fallbackTestName: testName,
        createdAt: file.lastUpdated || undefined,
        lastUpdated: file.lastUpdated || '',
        questionCount: qs.length,
        loaded: true,
      });
      catalog.push({
        id: file.fileId,
        name: file.fileName,
        title: testName,
        format: 'csv',
        updatedAt: file.lastUpdated || '',
        meta: {
          className,
          testName,
          createdAt: file.lastUpdated || undefined,
          questionCount: qs.length,
        },
      });
    }
  }

  catalog.sort(
    (a, b) =>
      getExamDateTimestamp(b.meta?.createdAt, b.updatedAt) -
      getExamDateTimestamp(a.meta?.createdAt, a.updatedAt)
  );
  fileSummaries.sort(
    (a, b) =>
      getExamDateTimestamp(b.createdAt, b.lastUpdated) -
      getExamDateTimestamp(a.createdAt, a.lastUpdated)
  );

  saveCachedDriveMeta({
    folderName,
    lastSyncedAt: syncedAt,
    files: fileSummaries,
    catalog,
    audioFiles: driveAudioFiles,
  });

  return {
    ok: true,
    folderName,
    syncedAt,
    fileSummaries,
    catalog,
    driveQuestions: allDriveQuestions,
    driveAudioFiles,
    driveAssets,
    hasAssetsField,
  };
}

export interface DriveAssetsSyncResult {
  ok: boolean;
  folderName: string;
  syncedAt: string;
  assets: DriveMediaAsset[];
  missingAssetsField?: boolean;
  error?: string;
}

/**
 * Quét riêng kho Ảnh & Âm thanh từ Google Apps Script (dùng link riêng hoặc dùng chung link Drive chính).
 * Simple GET request (không custom headers) để không lỗi CORS.
 */
export async function fetchGoogleDriveAssets(syncUrl: string): Promise<DriveAssetsSyncResult> {
  const trimmed = syncUrl.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) {
    return {
      ok: false,
      folderName: '',
      syncedAt: new Date().toISOString(),
      assets: [],
      error: 'Vui lòng nhập đường dẫn Google Apps Script (/exec) hợp lệ.',
    };
  }

  const separator = trimmed.includes('?') ? '&' : '?';
  const cacheBustedUrl = `${trimmed}${separator}t=${Date.now()}`;

  try {
    const response = await fetch(cacheBustedUrl, {
      method: 'GET',
      redirect: 'follow',
    });
    if (!response.ok) {
      return {
        ok: false,
        folderName: '',
        syncedAt: new Date().toISOString(),
        assets: [],
        error: `Máy chủ trả về mã lỗi HTTP ${response.status}.`,
      };
    }

    const rawText = await response.text();
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return {
        ok: false,
        folderName: '',
        syncedAt: new Date().toISOString(),
        assets: [],
        error: 'Phản hồi từ Apps Script không phải JSON hợp lệ.',
      };
    }

    if (!payload || payload.ok === false || payload.status === 'error') {
      return {
        ok: false,
        folderName: typeof payload?.folderName === 'string' ? payload.folderName : '',
        syncedAt: typeof payload?.syncedAt === 'string' ? payload.syncedAt : new Date().toISOString(),
        assets: [],
        error:
          (typeof payload?.error === 'string' && payload.error) ||
          (typeof payload?.message === 'string' && payload.message) ||
          'Google Apps Script báo lỗi khi quét thư mục tài nguyên.',
      };
    }

    const folderName =
      (typeof payload.folderName === 'string' && payload.folderName) || 'Kho Ảnh Google Drive';
    const syncedAt =
      (typeof payload.syncedAt === 'string' && payload.syncedAt) || new Date().toISOString();

    const inferMimeFromName = (name: string): string => {
      const lower = name.toLowerCase();
      if (lower.endsWith('.png')) return 'image/png';
      if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
      if (lower.endsWith('.webp')) return 'image/webp';
      if (lower.endsWith('.gif')) return 'image/gif';
      if (lower.endsWith('.svg')) return 'image/svg+xml';
      if (lower.endsWith('.mp3')) return 'audio/mpeg';
      if (lower.endsWith('.wav')) return 'audio/wav';
      if (lower.endsWith('.ogg')) return 'audio/ogg';
      if (lower.endsWith('.m4a')) return 'audio/mp4';
      return 'application/octet-stream';
    };

    let assets: DriveMediaAsset[] = [];

    // Format 1: { ok: true, assets: [{ fileId, fileName, folderPath, mimeType }] }
    if (Array.isArray(payload.assets)) {
      assets = (payload.assets as DriveMediaAsset[]).filter(
        (a): a is DriveMediaAsset =>
          Boolean(a && typeof a.fileName === 'string' && (typeof a.fileId === 'string' || typeof a.directUrl === 'string'))
      );
    }
    // Format 2: { status: "success", files: { "forest_01.png": "https://lh3.googleusercontent.com/d/..." }, byFolder?: { ... } }
    else if (
      payload.files &&
      typeof payload.files === 'object' &&
      !Array.isArray(payload.files)
    ) {
      const folderLookup = new Map<string, string>();
      if (payload.byFolder && typeof payload.byFolder === 'object' && !Array.isArray(payload.byFolder)) {
        for (const [folderKey, folderFiles] of Object.entries(
          payload.byFolder as Record<string, unknown>
        )) {
          if (folderFiles && typeof folderFiles === 'object' && !Array.isArray(folderFiles)) {
            for (const fName of Object.keys(folderFiles as Record<string, unknown>)) {
              folderLookup.set(fName, folderKey === 'root' ? '' : folderKey);
            }
          }
        }
      }

      for (const [fileName, urlVal] of Object.entries(payload.files as Record<string, unknown>)) {
        if (typeof urlVal !== 'string' || !urlVal.trim()) continue;
        const directUrl = urlVal.trim();
        const extractedId = extractGoogleDriveFileId(directUrl) || '';
        assets.push({
          fileId: extractedId,
          fileName,
          folderPath: folderLookup.get(fileName) || '',
          mimeType: inferMimeFromName(fileName),
          directUrl,
        });
      }
    } else {
      return {
        ok: true,
        folderName,
        syncedAt,
        assets: [],
        missingAssetsField: true,
      };
    }

    driveAssetStore.updateAssets(assets, folderName, syncedAt);

    return {
      ok: true,
      folderName,
      syncedAt,
      assets,
    };
  } catch {
    return {
      ok: false,
      folderName: '',
      syncedAt: new Date().toISOString(),
      assets: [],
      error: 'Không thể kết nối tới Google Drive (mất mạng hoặc bị chặn).',
    };
  }
}

/**
 * Gộp thông minh bộ câu hỏi mới đồng bộ từ Google Drive vào ngân hàng đề:
 * - Gỡ bỏ các câu source === 'google_drive' cũ và các câu đề mẫu demo cũ
 * - Giữ nguyên 100% các câu giáo viên tự nhập / tạo thủ công trên máy tính (source === 'local').
 */
export function mergeDriveQuestionsIntoBank(
  existingBank: QuestionItem[],
  driveQuestions: QuestionItem[]
): QuestionItem[] {
  const nonDriveQuestions = existingBank.filter((q) => {
    if (q.source === 'google_drive') return false;
    if (isLegacyDemoQuestion(q)) return false;
    return true;
  });

  return [...driveQuestions, ...nonDriveQuestions];
}

/**
 * Gộp 1 đề thi vừa tải qua `?action=get&id=...` vào ngân hàng câu hỏi hiện có:
 * - Chỉ thay thế các câu của đúng đề (`sourceFileId === examFileId` hoặc cùng `className::testName` từ Drive)
 * - Giữ nguyên các đề Drive khác đã tải và toàn bộ đề nội bộ (source === 'local')
 */
export function mergeSingleDriveExamIntoBank(
  existingBank: QuestionItem[],
  examFileId: string,
  examQuestions: QuestionItem[]
): QuestionItem[] {
  if (examQuestions.length === 0) return existingBank;
  const incomingTestKeys = new Set(
    examQuestions.map((q) => `${q.className}::${q.testName}`)
  );

  const kept = existingBank.filter((q) => {
    if (isLegacyDemoQuestion(q)) return false;
    if (q.source === 'google_drive') {
      if (q.sourceFileId === examFileId) return false;
      if (incomingTestKeys.has(`${q.className}::${q.testName}`)) return false;
      return true;
    }
    return true;
  });

  return [...examQuestions, ...kept];
}

/**
 * Dọn sạch các câu hỏi Drive cũ không còn tồn tại trong danh mục `?action=list` mới nhất
 */
export function pruneRemovedDriveExamsFromBank(
  existingBank: QuestionItem[],
  validExamIds: Set<string>
): QuestionItem[] {
  return existingBank.filter((q) => {
    if (q.source !== 'google_drive') return true;
    if (!q.sourceFileId) return false;
    return validExamIds.has(q.sourceFileId);
  });
}
