import {
  DEFAULT_ACTIVE_SELECTION,
  DEFAULT_QUESTIONS,
  isLegacyDemoQuestion,
  normalizeRawQuestionObject,
} from '../data/questions';
import {
  ActiveTestSelection,
  QuestionItem,
  SaveData,
  ShopItemId,
  TeachingSettings,
} from '../types/game';

export const PROGRESS_STORAGE_KEY = 'TINHLINH_PROGRESS_V1';
export const PREFS_STORAGE_KEY = 'TINHLINH_PREFS_V1';
const LEGACY_STORAGE_KEY = 'tinh_linh_quiz_catcher_save_v1';

export interface ShopCatalogItem {
  id: ShopItemId;
  name: string;
  shortHotkey?: string;
  roleTip: string;
  price: number;
  description: string;
  npcLine: string;
}

export const SHOP_CATALOG: ShopCatalogItem[] = [
  {
    id: 'orb',
    name: 'Cầu Thường',
    shortHotkey: 'Q',
    roleTip: 'Cơ bản · Tự mua khi hết',
    price: 45,
    description: 'Quả cầu tiêu chuẩn dùng thu phục Tinh Linh sau khi trả lời đúng câu hỏi.',
    npcLine: 'Cầu Thường mới đánh bóng sáng loáng! Hành trang không thể thiếu cho mọi Huấn luyện viên!',
  },
  {
    id: 'great_orb',
    name: 'Cầu Siêu Cấp',
    shortHotkey: 'W',
    roleTip: 'Chuyên phá 2 khiên Boss',
    price: 95,
    description: 'Tăng +50 điểm thưởng khi bắt thú và phá liền 2 lớp Khiên Boss chỉ trong 1 cú ném!',
    npcLine: 'Cầu Siêu Cấp cực hợp để săn Tinh Linh Hiếm và phá vỡ lớp giáp Boss cực nhanh đó nha!',
  },
  {
    id: 'master_orb',
    name: 'Cầu Huyền Thoại',
    shortHotkey: 'O',
    roleTip: 'Bắt chắc 100% Boss',
    price: 180,
    description: 'Đập tan toàn bộ Khiên Boss và thu phục chắc chắn 100% chỉ với 1 lần ném duy nhất!',
    npcLine: 'Báu vật tối thượng của cửa tiệm! Gặp Boss Huyền Thoại 3 khiên là bắt gọn trong nháy mắt!',
  },
  {
    id: 'fifty_fifty',
    name: 'Trợ Giúp 50/50',
    shortHotkey: 'Z',
    roleTip: 'Gỡ rối câu khó',
    price: 75,
    description: 'Chém sáng loại bỏ ngay 2 đáp án sai để dễ dàng tìm ra câu trả lời chính xác.',
    npcLine: 'Trợ giúp 50/50 cực kỳ lợi hại cho những câu ngữ pháp khó nhằn đấy!',
  },
  {
    id: 'time_crystal',
    name: 'Đồng Hồ Ngưng Đọng',
    shortHotkey: 'X',
    roleTip: 'Lý tưởng cho bài Đọc hiểu',
    price: 80,
    description: 'Cộng thêm 20 giây suy nghĩ và đóng băng đồng hồ đếm ngược trong 5 giây.',
    npcLine: 'Đồng Hồ Ngưng Đọng từ Đỉnh Tuyết! Đủ thời gian để đọc thật kỹ cả câu dài lẫn bài Đọc hiểu!',
  },
  {
    id: 'hint_lens',
    name: 'Lăng Kính Gợi Ý',
    shortHotkey: 'G',
    roleTip: 'Soi từ khóa ngữ pháp',
    price: 85,
    description: 'Soi sáng và bôi nổi bật ngay từ khóa dấu hiệu ngữ pháp quan trọng trong câu hỏi.',
    npcLine: 'Lăng Kính Gợi Ý sẽ làm bừng sáng manh mối thì, giới từ và cấu trúc ẩn giấu trong câu!',
  },
  {
    id: 'combo_shield',
    name: 'Khiên Bảo Vệ Combo',
    shortHotkey: 'V',
    roleTip: 'Giữ chuỗi điểm cao',
    price: 110,
    description: 'Bảo vệ chuỗi Combo hiện tại không bị mất về 0 nếu lỡ chọn nhầm đáp án sai.',
    npcLine: 'Đang giữ chuỗi Combo rực lửa thì nhất định phải trang bị Khiên Bảo Vệ nha!',
  },
  {
    id: 'double_score',
    name: 'Bùa Nhân Đôi Điểm',
    shortHotkey: 'N',
    roleTip: 'Bứt phá điểm ×2',
    price: 130,
    description: 'Nhân đôi (×2) toàn bộ điểm số đạt được ở lượt trả lời đúng tiếp theo!',
    npcLine: 'Bật Bùa Nhân Đôi ngay trước khi hạ Boss để tạo cú lội ngược dòng ngoạn mục nhé!',
  },
  {
    id: 'evolution_stone',
    name: 'Đá Tiến Hóa',
    shortHotkey: 'U',
    roleTip: 'Tiến hóa trực tiếp +200đ',
    price: 140,
    description: 'Kích hoạt tiến hóa trực tiếp Tinh Linh vừa bắt ngay trên sân khấu và thưởng +200 điểm!',
    npcLine: 'Viên Đá Tiến Hóa phát sáng rực rỡ! Dùng ngay trong trận để đánh thức hình thái tối thượng nhé!',
  },
];

export const DEFAULT_TEACHING_SETTINGS: TeachingSettings = {
  teacherPauseMode: true,
  questionOrder: 'random',
  timeLimit: 25,
  ttsVolume: 0.92,
  ttsRate: 0.8,
  ttsVoiceName: '',
  ttsAutoRead: true,
  autoSyncDriveOnStartup: true,
  wrongAnswerPenalty: false,
  largeTvFont: false,
};

export const DEFAULT_SAVE_DATA: SaveData = {
  version: 6,
  trainerName: 'Huấn Luyện Viên',
  gold: 240,
  exp: 0,
  hearts: 5,
  maxHearts: 5,
  inventory: {
    orbs: 6,
    great_orb: 2,
    master_orb: 1,
    fifty_fifty: 2,
    time_crystal: 2,
    hint_lens: 2,
    combo_shield: 1,
    double_score: 1,
    evolution_stone: 1,
    stasis_net: 2,
  },
  captured: {},
  stageProgress: {},
  audio: {
    bgmVolume: 0.4,
    sfxVolume: 0.78,
    muted: false,
  },
  teaching: { ...DEFAULT_TEACHING_SETTINGS },
  partyPrefs: {},
  questionBank: structuredClone(DEFAULT_QUESTIONS),
  extraClasses: [],
  extraTests: {},
  activeSelection: { ...DEFAULT_ACTIVE_SELECTION },
  stats: {
    totalCorrect: 0,
    totalAnswered: 0,
    bestCombo: 0,
    bossesDefeated: 0,
  },
};

export function loadSaveData(): SaveData {
  try {
    const rawProgress = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    const rawPrefs = window.localStorage.getItem(PREFS_STORAGE_KEY);

    if (rawProgress || rawPrefs) {
      const progressObj = rawProgress ? JSON.parse(rawProgress) : {};
      const prefsObj = rawPrefs ? JSON.parse(rawPrefs) : {};
      return normalizeSaveData({
        ...prefsObj,
        ...progressObj,
      });
    }

    // Seamless one-time migration from legacy single-key save
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!legacyRaw) return structuredClone(DEFAULT_SAVE_DATA);
    const migrated = normalizeSaveData(JSON.parse(legacyRaw));
    persistSaveData(migrated);
    return migrated;
  } catch {
    return structuredClone(DEFAULT_SAVE_DATA);
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    const progressPayload = {
      version: data.version,
      gold: data.gold,
      exp: data.exp,
      hearts: data.hearts,
      maxHearts: data.maxHearts,
      inventory: data.inventory,
      captured: data.captured,
      stageProgress: data.stageProgress,
      stats: data.stats,
    };

    const prefsPayload = {
      version: data.version,
      trainerName: data.trainerName,
      audio: data.audio,
      teaching: data.teaching,
      partyPrefs: data.partyPrefs ?? {},
      questionBank: data.questionBank,
      extraClasses: data.extraClasses,
      extraTests: data.extraTests,
      activeSelection: data.activeSelection,
    };

    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progressPayload));
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefsPayload));
  } catch {
    // Storage quota or private mode fallback
  }
}

/**
 * Reset Tiến Độ Lớp Học (chỉ xóa TINHLINH_PROGRESS_V1 — giữ nguyên 100% cài đặt âm lượng, tốc độ, đội & kho đề ở TINHLINH_PREFS_V1).
 */
export function resetClassroomProgress(current: SaveData): SaveData {
  try {
    window.localStorage.removeItem(PROGRESS_STORAGE_KEY);
  } catch {
    // ignore
  }
  const next: SaveData = {
    ...current,
    gold: DEFAULT_SAVE_DATA.gold,
    exp: DEFAULT_SAVE_DATA.exp,
    hearts: DEFAULT_SAVE_DATA.maxHearts,
    maxHearts: DEFAULT_SAVE_DATA.maxHearts,
    inventory: { ...DEFAULT_SAVE_DATA.inventory },
    captured: {},
    stageProgress: {},
    stats: { ...DEFAULT_SAVE_DATA.stats },
  };
  persistSaveData(next);
  return next;
}

function validateSelection(
  bank: QuestionItem[],
  candidate?: Partial<ActiveTestSelection> & { testNames?: string[] }
): ActiveTestSelection {
  const classes = Array.from(new Set(bank.map((q) => q.className)));
  if (classes.length === 0) {
    return { ...DEFAULT_ACTIVE_SELECTION };
  }
  const className =
    candidate?.className && classes.includes(candidate.className)
      ? candidate.className
      : classes[0];

  const testsInClass = Array.from(
    new Set(bank.filter((q) => q.className === className).map((q) => q.testName))
  );

  // Backward compatible: migrate old testNames[0] -> testName
  const rawTestName =
    typeof candidate?.testName === 'string' && candidate.testName.trim()
      ? candidate.testName
      : Array.isArray(candidate?.testNames) && typeof candidate.testNames[0] === 'string'
        ? candidate.testNames[0]
        : '';

  const testName = testsInClass.includes(rawTestName)
    ? rawTestName
    : testsInClass[0] || DEFAULT_ACTIVE_SELECTION.testName;

  return { className, testName };
}

/**
 * Di chuyển an toàn dữ liệu cũ (v1/v2) lên v3 mà không làm mất Vàng, Monster Dex hay gây lỗi trắng màn hình.
 */
export function normalizeSaveData(input: unknown): SaveData {
  if (!input || typeof input !== 'object') {
    return structuredClone(DEFAULT_SAVE_DATA);
  }
  const obj = input as Partial<SaveData> & {
    customQuestions?: unknown[] | null;
    activeSelection?: Partial<ActiveTestSelection> & { testNames?: string[] };
  };

  // Migrate or normalize questionBank (tự động loại bỏ toàn bộ đề demo cũ đã xóa)
  let questionBank: QuestionItem[] = [];
  if (Array.isArray(obj.questionBank) && obj.questionBank.length > 0) {
    obj.questionBank.forEach((raw, idx) => {
      const normalized = normalizeRawQuestionObject(raw as unknown as Record<string, unknown>, idx);
      if (normalized && !isLegacyDemoQuestion(normalized)) {
        questionBank.push(normalized);
      }
    });
  }

  // If upgrading from v1 with customQuestions, preserve them under "Bộ Đề Tùy Chỉnh (Bản Cũ)"
  if (questionBank.length === 0 && Array.isArray(obj.customQuestions) && obj.customQuestions.length > 0) {
    const legacyMigrated: QuestionItem[] = [];
    obj.customQuestions.forEach((raw, idx) => {
      const normalized = normalizeRawQuestionObject(
        {
          ...(raw as Record<string, unknown>),
          className: 'Bộ Đề Tùy Chỉnh (Bản Cũ)',
          testName: 'Câu Hỏi Đã Nhập',
          source: 'local',
        },
        idx
      );
      if (normalized && !isLegacyDemoQuestion(normalized)) {
        legacyMigrated.push(normalized);
      }
    });
    if (legacyMigrated.length > 0) {
      questionBank = legacyMigrated;
    }
  }

  const rawTimeLimit = obj.teaching?.timeLimit;
  const validTimeLimit: 15 | 25 | 40 | 0 =
    rawTimeLimit === 15 || rawTimeLimit === 25 || rawTimeLimit === 40 || rawTimeLimit === 0
      ? rawTimeLimit
      : DEFAULT_TEACHING_SETTINGS.timeLimit;

  const rawRate = obj.teaching?.ttsRate;
  const isLegacyPreV4 = typeof obj.version !== 'number' || obj.version < 4;
  const isLegacyPreV5 = typeof obj.version !== 'number' || obj.version < 5;
  // Migrate old v3 default (1.0) once to the new student-friendly 0.8x British English cadence
  const validRate: 0.75 | 0.8 | 0.9 | 1.0 =
    isLegacyPreV4 && rawRate === 1.0
      ? 0.8
      : rawRate === 0.75 || rawRate === 0.8 || rawRate === 0.9 || rawRate === 1.0
        ? rawRate
        : 0.8;

  const validOrder =
    obj.teaching?.questionOrder === 'sequential' ? 'sequential' : 'random';

  return {
    version: 6,
    trainerName:
      typeof obj.trainerName === 'string' && obj.trainerName.trim()
        ? obj.trainerName
        : DEFAULT_SAVE_DATA.trainerName,
    gold: typeof obj.gold === 'number' && obj.gold >= 0 ? Math.floor(obj.gold) : DEFAULT_SAVE_DATA.gold,
    exp: typeof obj.exp === 'number' && obj.exp >= 0 ? Math.floor(obj.exp) : 0,
    hearts: typeof obj.hearts === 'number' ? Math.max(0, Math.min(5, Math.floor(obj.hearts))) : 5,
    maxHearts: 5,
    inventory: {
      orbs: typeof obj.inventory?.orbs === 'number' ? Math.max(0, Math.floor(obj.inventory.orbs)) : 6,
      great_orb:
        typeof obj.inventory?.great_orb === 'number' ? Math.max(0, Math.floor(obj.inventory.great_orb)) : 2,
      master_orb:
        typeof obj.inventory?.master_orb === 'number' ? Math.max(0, Math.floor(obj.inventory.master_orb)) : 1,
      fifty_fifty:
        typeof obj.inventory?.fifty_fifty === 'number' ? Math.max(0, Math.floor(obj.inventory.fifty_fifty)) : 2,
      time_crystal:
        typeof obj.inventory?.time_crystal === 'number' ? Math.max(0, Math.floor(obj.inventory.time_crystal)) : 2,
      hint_lens:
        typeof obj.inventory?.hint_lens === 'number' ? Math.max(0, Math.floor(obj.inventory.hint_lens)) : 2,
      combo_shield:
        typeof obj.inventory?.combo_shield === 'number' ? Math.max(0, Math.floor(obj.inventory.combo_shield)) : 1,
      double_score:
        typeof obj.inventory?.double_score === 'number' ? Math.max(0, Math.floor(obj.inventory.double_score)) : 1,
      evolution_stone:
        typeof obj.inventory?.evolution_stone === 'number'
          ? Math.max(0, Math.floor(obj.inventory.evolution_stone))
          : 1,
      stasis_net:
        typeof obj.inventory?.stasis_net === 'number' ? Math.max(0, Math.floor(obj.inventory.stasis_net)) : 2,
    },
    captured: obj.captured && typeof obj.captured === 'object' ? obj.captured : {},
    stageProgress:
      obj.stageProgress && typeof obj.stageProgress === 'object' ? obj.stageProgress : {},
    audio: {
      bgmVolume:
        typeof obj.audio?.bgmVolume === 'number'
          ? Math.max(0, Math.min(1, obj.audio.bgmVolume))
          : DEFAULT_SAVE_DATA.audio.bgmVolume,
      sfxVolume:
        typeof obj.audio?.sfxVolume === 'number'
          ? Math.max(0, Math.min(1, obj.audio.sfxVolume))
          : DEFAULT_SAVE_DATA.audio.sfxVolume,
      muted: typeof obj.audio?.muted === 'boolean' ? obj.audio.muted : false,
    },
    teaching: {
      teacherPauseMode:
        typeof obj.teaching?.teacherPauseMode === 'boolean'
          ? obj.teaching.teacherPauseMode
          : DEFAULT_TEACHING_SETTINGS.teacherPauseMode,
      questionOrder: validOrder,
      timeLimit: validTimeLimit,
      ttsVolume:
        typeof obj.teaching?.ttsVolume === 'number'
          ? Math.max(0, Math.min(1, obj.teaching.ttsVolume))
          : DEFAULT_TEACHING_SETTINGS.ttsVolume,
      ttsRate: validRate,
      ttsVoiceName:
        typeof obj.teaching?.ttsVoiceName === 'string' ? obj.teaching.ttsVoiceName : '',
      ttsAutoRead: isLegacyPreV5
        ? true
        : typeof obj.teaching?.ttsAutoRead === 'boolean'
          ? obj.teaching.ttsAutoRead
          : DEFAULT_TEACHING_SETTINGS.ttsAutoRead,
      autoSyncDriveOnStartup:
        typeof obj.teaching?.autoSyncDriveOnStartup === 'boolean'
          ? obj.teaching.autoSyncDriveOnStartup
          : DEFAULT_TEACHING_SETTINGS.autoSyncDriveOnStartup,
      wrongAnswerPenalty:
        typeof obj.teaching?.wrongAnswerPenalty === 'boolean'
          ? obj.teaching.wrongAnswerPenalty
          : DEFAULT_TEACHING_SETTINGS.wrongAnswerPenalty,
      largeTvFont:
        typeof obj.teaching?.largeTvFont === 'boolean'
          ? obj.teaching.largeTvFont
          : Boolean(DEFAULT_TEACHING_SETTINGS.largeTvFont),
    },
    partyPrefs:
      obj.partyPrefs && typeof obj.partyPrefs === 'object' ? obj.partyPrefs : {},
    questionBank,
    extraClasses: Array.isArray(obj.extraClasses)
      ? obj.extraClasses.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
      : [],
    extraTests:
      obj.extraTests && typeof obj.extraTests === 'object' ? obj.extraTests : {},
    activeSelection: validateSelection(questionBank, obj.activeSelection),
    stats: {
      totalCorrect: typeof obj.stats?.totalCorrect === 'number' ? obj.stats.totalCorrect : 0,
      totalAnswered: typeof obj.stats?.totalAnswered === 'number' ? obj.stats.totalAnswered : 0,
      bestCombo: typeof obj.stats?.bestCombo === 'number' ? obj.stats.bestCombo : 0,
      bossesDefeated: typeof obj.stats?.bossesDefeated === 'number' ? obj.stats.bossesDefeated : 0,
    },
  };
}

export function parseSaveFromJson(raw: string): { data: SaveData | null; error?: string } {
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.gold !== 'number') {
      return { data: null, error: 'File Save không đúng định dạng của Tinh Linh Đại Chiến.' };
    }
    return { data: normalizeSaveData(parsed) };
  } catch {
    return { data: null, error: 'Không thể giải mã file Save JSON.' };
  }
}

export function triggerFileDownload(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
