import { DEFAULT_GOOGLE_DRIVE_SYNC_URL } from '../config/assetsConfig';
import {
  applyGroupInheritance,
  decodeMultilineText,
  DEFAULT_QUESTIONS,
  parseCsvRowsRFC4180,
} from '../data/questions';
import {
  DriveAudioFile,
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
  audioFiles: DriveAudioFile[];
}

const LEGACY_HARDCODED_URLS = new Set<string>([
  'https://script.google.com/macros/s/AKfycbydQG3QMS4OWjUFJFagRGZYJd6Qe94ooWHPB4daB75OqeRm0msEjSK4IKv3WIok71_iwA/exec',
  'https://script.google.com/macros/s/AKfycbwWWDnc6c6r_bXQB23Z61QkniAquXFL4N1SOjReaRO5GYm8yEO9zBdTCcRgX052xMDSkA/exec',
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
    if (!raw) return { folderName: '', lastSyncedAt: null, files: [], audioFiles: [] };
    const parsed = JSON.parse(raw) as Partial<StoredDriveMeta>;
    return {
      folderName: typeof parsed.folderName === 'string' ? parsed.folderName : '',
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
      files: Array.isArray(parsed.files) ? parsed.files : [],
      audioFiles: Array.isArray(parsed.audioFiles) ? parsed.audioFiles : [],
    };
  } catch {
    return { folderName: '', lastSyncedAt: null, files: [], audioFiles: [] };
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

  // Map column positions flexibly by header name, falling back to standard 12-16 col indices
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
    file.fileName.replace(/\.(csv|xlsx?|gsheet)$/i, '').trim() ||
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
    const audioUrl = getCell(colAudioUrl) || undefined;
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
    });
  }

  return applyGroupInheritance(parsed);
}

export interface DriveSyncResult {
  ok: boolean;
  folderName: string;
  syncedAt: string;
  fileSummaries: DriveSyncedFileSummary[];
  driveQuestions: QuestionItem[];
  driveAudioFiles: DriveAudioFile[];
  driveAssets: DriveMediaAsset[];
  hasAssetsField: boolean;
  error?: string;
}

function isAudioFileName(fileName: string, mimeType?: string): boolean {
  if (mimeType && mimeType.toLowerCase().startsWith('audio/')) return true;
  return /\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(fileName.trim());
}

/**
 * Thực hiện Simple GET Request tới Google Apps Script Web App URL.
 * TUYỆT ĐỐI KHÔNG gửi custom HTTP headers để tránh CORS Preflight OPTIONS.
 */
export async function fetchGoogleDriveQuestions(syncUrl: string): Promise<DriveSyncResult> {
  const trimmed = syncUrl.trim();
  if (!trimmed) {
    return {
      ok: false,
      folderName: '',
      syncedAt: new Date().toISOString(),
      fileSummaries: [],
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
      driveQuestions: [],
      driveAudioFiles: [],
      driveAssets: [],
      hasAssetsField: false,
      error: 'Đường dẫn phải bắt đầu bằng https://',
    };
  }

  const separator = trimmed.includes('?') ? '&' : '?';
  const cacheBustedUrl = `${trimmed}${separator}t=${Date.now()}`;

  try {
    // Simple GET request: NO custom headers (no Content-Type, no Authorization) -> zero CORS preflight!
    const response = await fetch(cacheBustedUrl, {
      method: 'GET',
      redirect: 'follow',
    });

    if (!response.ok) {
      return {
        ok: false,
        folderName: '',
        syncedAt: new Date().toISOString(),
        fileSummaries: [],
        driveQuestions: [],
        driveAudioFiles: [],
        driveAssets: [],
        hasAssetsField: false,
        error: `Máy chủ trả về mã lỗi HTTP ${response.status}.`,
      };
    }

    const rawText = await response.text();
    let payload: DriveSyncResponse;
    try {
      payload = JSON.parse(rawText) as DriveSyncResponse;
    } catch {
      return {
        ok: false,
        folderName: '',
        syncedAt: new Date().toISOString(),
        fileSummaries: [],
        driveQuestions: [],
        driveAudioFiles: [],
        driveAssets: [],
        hasAssetsField: false,
        error:
          'Phản hồi từ Apps Script không phải JSON hợp lệ (hãy kiểm tra quyền truy cập Web App là "Anyone / Bất kỳ ai").',
      };
    }

    if (!payload || payload.ok === false) {
      return {
        ok: false,
        folderName: payload?.folderName || '',
        syncedAt: payload?.syncedAt || new Date().toISOString(),
        fileSummaries: [],
        driveQuestions: [],
        driveAudioFiles: [],
        driveAssets: [],
        hasAssetsField: false,
        error: payload?.error || 'Google Apps Script báo lỗi khi quét thư mục Drive.',
      };
    }

    const files = Array.isArray(payload.files) ? payload.files : [];
    const usedIds = new Set<string>();
    const allDriveQuestions: QuestionItem[] = [];
    const fileSummaries: DriveSyncedFileSummary[] = [];

    for (const file of files) {
      const qs = parseDriveCsvFile(file, usedIds);
      allDriveQuestions.push(...qs);
      fileSummaries.push({
        fileId: file.fileId,
        fileName: file.fileName,
        sourceType: file.sourceType === 'google_sheet' ? 'google_sheet' : 'csv',
        fallbackClassName: file.fallbackClassName || '',
        fallbackTestName: file.fallbackTestName || '',
        lastUpdated: file.lastUpdated || '',
        questionCount: qs.length,
      });
    }

    const folderName = payload.folderName || 'Google Drive';
    const syncedAt = payload.syncedAt || new Date().toISOString();
    const hasAssetsField = Array.isArray(payload.assets);
    const driveAssets: DriveMediaAsset[] = hasAssetsField
      ? (payload.assets || []).filter(
          (a): a is DriveMediaAsset => Boolean(a && typeof a.fileId === 'string' && typeof a.fileName === 'string')
        )
      : [];

    // Đọc mảng audioFiles từ Apps Script v2 (và tự gộp thêm các file âm thanh nếu có trong assets)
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
    const driveAudioFiles = Array.from(audioByKey.values());

    // Nếu Apps Script trả về danh sách ảnh/âm thanh và không dùng link kho tài nguyên riêng thì cập nhật ngay!
    if (hasAssetsField && !driveAssetStore.getDedicatedAssetsUrl()) {
      driveAssetStore.updateAssets(driveAssets, folderName, syncedAt);
    }

    saveCachedDriveMeta({
      folderName,
      lastSyncedAt: syncedAt,
      files: fileSummaries,
      audioFiles: driveAudioFiles,
    });

    return {
      ok: true,
      folderName,
      syncedAt,
      fileSummaries,
      driveQuestions: allDriveQuestions,
      driveAudioFiles,
      driveAssets,
      hasAssetsField,
    };
  } catch {
    return {
      ok: false,
      folderName: '',
      syncedAt: new Date().toISOString(),
      fileSummaries: [],
      driveQuestions: [],
      driveAudioFiles: [],
      driveAssets: [],
      hasAssetsField: false,
      error: 'Không thể kết nối tới Google Drive (mất mạng hoặc bị chặn).',
    };
  }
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

const DEFAULT_QUESTION_IDS = new Set(DEFAULT_QUESTIONS.map((q) => q.id));

/**
 * Gộp thông minh bộ câu hỏi mới đồng bộ từ Google Drive vào ngân hàng đề:
 * - Gỡ bỏ các câu source === 'google_drive' cũ (tự động cập nhật câu sửa & xóa file đã gỡ khỏi Drive)
 * - Nếu Drive có đề trùng (className + testName) với bộ mẫu mặc định tích hợp sẵn -> ưu tiên dùng 100% câu hỏi thật từ Drive, không trộn lẫn câu mẫu!
 * - Giữ nguyên 100% các câu giáo viên tự nhập / tạo thủ công trên máy tính (source === 'local').
 * - Đặt các đề Drive lên đầu để giáo viên thấy ngay bộ đề mới nhất từ Drive.
 */
export function mergeDriveQuestionsIntoBank(
  existingBank: QuestionItem[],
  driveQuestions: QuestionItem[]
): QuestionItem[] {
  const driveTestKeys = new Set(
    driveQuestions.map((q) => `${q.className}::${q.testName}`)
  );

  const nonDriveQuestions = existingBank.filter((q) => {
    if (q.source === 'google_drive') return false;
    const isBuiltInDefault =
      q.source === 'default' || (!q.source && DEFAULT_QUESTION_IDS.has(q.id));
    if (isBuiltInDefault && driveTestKeys.has(`${q.className}::${q.testName}`)) {
      return false;
    }
    return true;
  });

  return [...driveQuestions, ...nonDriveQuestions];
}
