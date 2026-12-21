import type { TeamMascotId } from '../config/assetsConfig';

export type ElementType = 'grass' | 'electric' | 'ice' | 'fire' | 'cosmic' | 'water';

export type RegionId = 'forest' | 'cyber' | 'glacier' | 'temple' | 'volcano' | 'ocean';

export type Rarity = 'common' | 'rare' | 'legendary';

export type ScreenId =
  | 'title'
  | 'world_map'
  | 'battle'
  | 'party_setup'
  | 'party_victory'
  | 'dex'
  | 'shop'
  | 'questions'
  | 'settings';

export type ShopItemId =
  | 'orb'
  | 'great_orb'
  | 'master_orb'
  | 'fifty_fifty'
  | 'time_crystal'
  | 'hint_lens'
  | 'combo_shield'
  | 'double_score'
  | 'evolution_stone'
  | 'stasis_net';

export type CaptureOrbTier = 'basic' | 'great' | 'master';

export type PartyTurnMode = 'rotate' | 'all_team';

export interface StageProgressRecord {
  stageKey: string;
  completed: boolean;
  bestScore: number;
  accuracy: number;
  completedAt: string;
}

export interface MissedQuestionRecord {
  question: QuestionItem;
  monsterId: string;
}

export type SectionAccuracyMap = Record<string, { correct: number; total: number }>;

export interface BattleStageLaunch {
  regionId: RegionId | 'all';
  mode?: 'stage' | 'quick15' | 'full' | 'redemption';
  stageId: string;
  stageKey?: string;
  stageLabel: string;
  customQuestions?: QuestionItem[];
  customMonsterIds?: string[];
  isBossStage?: boolean;
  isRedemption?: boolean;
  stageIndex?: number;
  totalStages?: number;
}

export interface RegionInfo {
  id: RegionId;
  name: string;
  subtitle: string;
  element: ElementType;
  elementLabel: string;
  description: string;
  accentColor: string;
  secondaryColor: string;
  glowRgba: string;
  bgKey: 'forest' | 'cyber' | 'glacier' | 'temple' | 'volcano' | 'ocean';
  bgmTrack:
    | 'battle_forest'
    | 'battle_cyber'
    | 'battle_glacier'
    | 'battle_temple'
    | 'battle_volcano'
    | 'battle_ocean';
}

export interface Monster {
  id: string;
  regionId: RegionId;
  name: string;
  evolvedName: string;
  title: string;
  evolvedTitle: string;
  element: ElementType;
  rarity: Rarity;
  stars: number;
  shieldLayers: number; // 0 for common/rare, 2 or 3 for legendary bosses
  goldReward: number;
  scoreReward: number;
  evolutionCost: number;
  lore: string;
  evolvedLore: string;
  primaryColor: string;
  secondaryColor: string;
  eyeColor: string;
}

/**
 * Cấu trúc ngân hàng đề chơi liền mạch:
 * Cấp 1: Lớp học (className) -> Cấp 2: Bài kiểm tra trọn gói (testName)
 * Trường section chỉ làm nhãn hiển thị loại bài trên thẻ câu hỏi trong trận đấu.
 */
export type QuestionSource = 'google_drive' | 'local' | 'default';

export interface QuestionItem {
  id: string;
  className: string;
  testName: string;
  section: string;
  skill?: string;      // Kỹ năng câu hỏi trong chuẩn mrson-exam-v1 (reading, listening, grammar, ...)
  questionType?: string; // Dạng câu hỏi: 'mcq' | 'rewrite' | 'fill_blank' | 'word_form' | 'word_bank' | 'short_answer' | 'written' ...
  difficulty: 1 | 2 | 3;
  question: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctIndex: 0 | 1 | 2 | 3;
  acceptedAnswers?: string[]; // Danh sách đáp án mẫu cho câu tự luận / viết lại câu / điền từ
  explanation: string;
  evidence?: string;   // Dẫn chứng trích từ passage / transcript (hiển thị khi chốt đáp án)
  groupId?: string;    // Cột 13: Mã nhóm gom các câu hỏi chung 1 đoạn văn / 1 bài nghe đi liền nhau
  passage?: string;    // Cột 14: Đoạn văn Đọc hiểu (hỗ trợ \n xuống dòng và highlight chỗ trống (1) ___)
  wordBank?: string[]; // Ngân hàng từ (Word Bank) đi kèm đoạn văn điền từ của nhóm groupId
  audioUrl?: string;   // Cột 15: Tên file .mp3 trên Google Drive (VD: "u7_track1.mp3"), URL mp3 trực tiếp, hoặc "TTS"
  transcript?: string; // Cột 16: Bản chữ lời thoại Listening (dùng cho nút Hiện Transcript & làm nguồn đọc TTS)
  imageUrl?: string;
  source?: QuestionSource;
  sourceFileId?: string;
  createdAt?: string;
}

export interface DriveExamMetaSummary {
  id?: string;
  schema?: string;
  className?: string;
  testName?: string;
  title?: string;
  questionCount?: number;
  createdAt?: string;
}

export interface DriveExamListItem {
  id: string;
  name: string;
  title: string;
  format: 'json' | 'csv';
  size?: number;
  updatedAt?: string;
  meta?: DriveExamMetaSummary;
  parseWarning?: string;
}

export interface DriveSyncFile {
  fileId: string;
  fileName: string;
  sourceType: 'json' | 'csv' | 'google_sheet';
  fallbackClassName: string;
  fallbackTestName: string;
  lastUpdated: string;
  csvContent: string;
}

export interface DriveMediaAsset {
  fileId: string;
  fileName: string;
  folderPath?: string;
  mimeType: string;
  directUrl?: string;
  lastUpdated?: string;
}

export interface DriveAudioFile {
  fileId: string;
  fileName: string;
  mimeType?: string;
  folderPath?: string;
  directUrl?: string;
  size?: number;
  lastUpdated?: string;
}

export interface DriveSyncResponse {
  ok: boolean;
  folderName?: string;
  syncedAt?: string;
  total?: number;
  fileCount?: number;
  files?: DriveSyncFile[];
  exams?: unknown[];
  audioCount?: number;
  audioFiles?: DriveAudioFile[];
  assetCount?: number;
  assets?: DriveMediaAsset[];
  error?: string;
}

export interface DriveSyncedFileSummary {
  fileId: string;
  fileName: string;
  sourceType: 'json' | 'csv' | 'google_sheet';
  format?: 'json' | 'csv';
  title?: string;
  size?: number;
  fallbackClassName: string;
  fallbackTestName: string;
  createdAt?: string;
  lastUpdated: string;
  questionCount: number;
  loaded?: boolean;
  parseWarning?: string;
}

export interface DriveSyncStatus {
  syncUrl: string;
  syncing: boolean;
  status: 'idle' | 'synced' | 'offline' | 'error';
  folderName: string;
  lastSyncedAt: string | null;
  files: DriveSyncedFileSummary[];
  catalog?: DriveExamListItem[];
  loadingExamId?: string | null;
  audioFiles: DriveAudioFile[];
  totalDriveQuestions: number;
  totalDriveAssets?: number;
  errorMessage?: string;
}

export type QuestionOrderMode = 'random' | 'sequential';

export interface ActiveTestSelection {
  className: string;
  testName: string; // Chọn 1 Bài kiểm tra trọn gói để chơi xuyên suốt toàn bộ đề
}

export interface CapturedMonsterRecord {
  monsterId: string;
  capturedCount: number;
  firstCapturedAt: string;
  evolved: boolean;
}

export interface AudioSettings {
  bgmVolume: number; // 0..1
  sfxVolume: number; // 0..1
  muted: boolean;
}

export interface TeachingSettings {
  teacherPauseMode: boolean; // Tạm dừng ở bảng giải thích chờ giáo viên bấm Space/Enter
  questionOrder: QuestionOrderMode; // 'random' (mặc định) hoặc 'sequential' (theo thứ tự đề)
  timeLimit: 15 | 25 | 40 | 0; // 0 = Không giới hạn (tắt đồng hồ)
  ttsVolume: number; // 0..1
  ttsRate: 0.75 | 0.8 | 0.9 | 1.0; // Tốc độ đọc (mặc định 0.8x chậm rõ cho học sinh)
  ttsVoiceName?: string; // Tên giọng hệ thống (trống = tự chọn giọng Anh-Anh tự nhiên nhất)
  ttsAutoRead: boolean; // Tự động đọc câu hỏi khi quái thú xuất hiện
  autoSyncDriveOnStartup: boolean; // Tự động đồng bộ Google Drive mỗi khi mở game (Mặc định: Bật)
  wrongAnswerPenalty: boolean; // Phạt trừ 50 điểm khi trả lời sai (Mặc định: Tắt)
  largeTvFont?: boolean; // Cỡ chữ lớn ưu tiên cho Tivi / phòng học rộng
}

export interface Inventory {
  orbs: number;
  great_orb: number;
  master_orb: number;
  fifty_fifty: number;
  time_crystal: number;
  hint_lens: number;
  combo_shield: number;
  double_score: number;
  evolution_stone: number;
  stasis_net: number;
}

export interface SaveData {
  version: number;
  trainerName: string;
  gold: number;
  exp: number;
  hearts: number;
  maxHearts: number;
  inventory: Inventory;
  captured: Record<string, CapturedMonsterRecord>;
  stageProgress: Record<string, StageProgressRecord>;
  audio: AudioSettings;
  teaching: TeachingSettings;
  partyPrefs?: Partial<PartyConfig>;
  questionBank: QuestionItem[];
  extraClasses: string[]; // Lưu các lớp mới tạo chưa có câu hỏi
  extraTests: Record<string, string[]>; // Lưu các bài kiểm tra mới tạo trong lớp
  activeSelection: ActiveTestSelection;
  stats: {
    totalCorrect: number;
    totalAnswered: number;
    bestCombo: number;
    bossesDefeated: number;
  };
}

export interface PartyTeam {
  id: 1 | 2;
  name: string;
  color: string;
  mascotId: TeamMascotId;
  score: number;
  capturedCount: number;
  combo: number;
  streak: number;
  maxStreak: number;
  correctCount: number;
  totalTurns: number;
  capturedMonsters: string[];
}

export interface PartyConfig {
  totalRounds: 8 | 12 | 16 | 24;
  regionMode: 'all' | RegionId;
  team1Name: string;
  team2Name: string;
  team1MascotId: TeamMascotId;
  team2MascotId: TeamMascotId;
}

export interface PartyMatchState {
  config: PartyConfig;
  currentRound: number; // 1..totalRounds
  activeTeamIndex: 0 | 1;
  teams: [PartyTeam, PartyTeam];
  turnMode?: PartyTurnMode;
  suddenDeath?: boolean;
  suddenDeathWinnerId?: 1 | 2;
  tieBreakReason?: string;
  missedItems?: MissedQuestionRecord[];
  sectionStats?: SectionAccuracyMap;
  isRedemption?: boolean;
  stageLabel?: string;
}

export type BattlePhase =
  | 'ENCOUNTER'
  | 'BOSS_CUTIN'
  | 'QUESTION'
  | 'ITEM_CUTIN'
  | 'SHIELD_BREAK'
  | 'ANSWER_RIGHT'
  | 'THROW_ARC'
  | 'IMPACT'
  | 'ABSORB_ZOOM'
  | 'SHAKE_1'
  | 'SHAKE_2'
  | 'SHAKE_3'
  | 'CAPTURE_SUCCESS'
  | 'ANSWER_WRONG'
  | 'ORB_SHATTER'
  | 'MONSTER_ESCAPE'
  | 'EXPLAIN'
  | 'STAGE_COMPLETE'
  | 'OUT_OF_RESOURCES';

export const ELEMENT_META: Record<
  ElementType,
  { label: string; color: string; glow: string; border: string; text: string }
> = {
  grass: {
    label: 'Hệ Thảo',
    color: '#22C55E',
    glow: 'rgba(34, 197, 94, 0.45)',
    border: 'border-emerald-400/60',
    text: 'text-emerald-300',
  },
  electric: {
    label: 'Hệ Lôi',
    color: '#EAB308',
    glow: 'rgba(234, 179, 8, 0.45)',
    border: 'border-amber-300/60',
    text: 'text-amber-300',
  },
  ice: {
    label: 'Hệ Băng',
    color: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.45)',
    border: 'border-sky-400/60',
    text: 'text-sky-300',
  },
  fire: {
    label: 'Hệ Hỏa',
    color: '#F97316',
    glow: 'rgba(249, 115, 22, 0.5)',
    border: 'border-orange-400/60',
    text: 'text-orange-300',
  },
  cosmic: {
    label: 'Hệ Tinh Không',
    color: '#A855F7',
    glow: 'rgba(168, 85, 247, 0.5)',
    border: 'border-violet-400/60',
    text: 'text-violet-300',
  },
  water: {
    label: 'Hệ Thủy',
    color: '#0EA5E9',
    glow: 'rgba(14, 165, 233, 0.5)',
    border: 'border-sky-400/60',
    text: 'text-sky-300',
  },
};

export const RARITY_META: Record<
  Rarity,
  { label: string; color: string; timeLimit: number; textClass: string }
> = {
  common: {
    label: 'Thường',
    color: '#94A3B8',
    timeLimit: 15,
    textClass: 'text-slate-200',
  },
  rare: {
    label: 'Hiếm',
    color: '#38BDF8',
    timeLimit: 18,
    textClass: 'text-sky-300',
  },
  legendary: {
    label: 'Huyền Thoại · Boss',
    color: '#F59E0B',
    timeLimit: 18,
    textClass: 'text-amber-300',
  },
};
