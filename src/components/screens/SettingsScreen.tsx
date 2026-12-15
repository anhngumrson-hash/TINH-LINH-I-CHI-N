import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Cloud,
  Download,
  GraduationCap,
  Image as ImageIcon,
  ListOrdered,
  Music,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Upload,
  Volume2,
  XCircle,
} from 'lucide-react';
import { audioEngine } from '../../services/audioEngine';
import { driveAssetStore, useDriveAssetsVersion } from '../../services/driveAssetStore';
import { parseSaveFromJson, triggerFileDownload } from '../../services/saveStore';
import { ttsService } from '../../services/ttsService';
import { AudioSettings, DriveSyncStatus, SaveData, TeachingSettings } from '../../types/game';
import { StageBackdrop } from '../art/StageBackdrop';
import { DriveAssetsModal } from '../common/DriveAssetsModal';
import { UtilityControls } from '../common/UtilityControls';

interface SettingsScreenProps {
  save: SaveData;
  driveStatus: DriveSyncStatus;
  onUpdateAudio: (next: AudioSettings) => void;
  onUpdateTeaching: (next: TeachingSettings) => void;
  onSaveAndSyncDrive: (url: string) => void;
  onShowToast?: (type: 'ok' | 'warn', text: string) => void;
  onUpdateTrainerName: (name: string) => void;
  onImportSave: (data: SaveData) => void;
  onResetClassProgress: () => void;
  onResetAllProgress: () => void;
  onBack: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
}

const TIME_OPTIONS: Array<{ value: 15 | 25 | 40 | 0; label: string }> = [
  { value: 15, label: '15 giây' },
  { value: 25, label: '25 giây' },
  { value: 40, label: '40 giây' },
  { value: 0, label: 'Không giới hạn' },
];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  save,
  driveStatus,
  onUpdateAudio,
  onUpdateTeaching,
  onSaveAndSyncDrive,
  onShowToast,
  onUpdateTrainerName,
  onImportSave,
  onResetClassProgress,
  onResetAllProgress,
  onBack,
  isFullscreen,
  onToggleFullscreen,
  onToggleMute,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [driveUrlInput, setDriveUrlInput] = useState(driveStatus.syncUrl);
  const [assetsModalOpen, setAssetsModalOpen] = useState(false);
  const [voicesTick, setVoicesTick] = useState(0);
  const assetsVersion = useDriveAssetsVersion();
  const assetStats = React.useMemo(() => {
    void assetsVersion;
    return driveAssetStore.getStats();
  }, [assetsVersion]);

  useEffect(() => {
    return ttsService.onVoicesUpdated(() => setVoicesTick((t) => t + 1));
  }, []);

  const availableVoices = React.useMemo(() => {
    void voicesTick;
    return ttsService.getAvailableEnglishVoices();
  }, [voicesTick]);

  const activeVoiceInfo = React.useMemo(() => {
    void voicesTick;
    return ttsService.getActiveVoiceInfo(save.teaching.ttsVoiceName);
  }, [save.teaching.ttsVoiceName, voicesTick]);

  useEffect(() => {
    setDriveUrlInput(driveStatus.syncUrl);
  }, [driveStatus.syncUrl]);

  const handleImportSave = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const raw = await file.text();
      const parsed = parseSaveFromJson(raw);
      if (!parsed.data) {
        audioEngine.playSfx('fail');
        setNotice({ type: 'err', text: parsed.error || 'File Save không hợp lệ.' });
        return;
      }
      audioEngine.playSfx('capture_success');
      onImportSave(parsed.data);
      setNotice({ type: 'ok', text: 'Đã khôi phục toàn bộ tiến trình và kho đề từ file Save!' });
    } catch {
      audioEngine.playSfx('fail');
      setNotice({ type: 'err', text: 'Không thể đọc file Save JSON.' });
    }
  };

  const handleTestTts = () => {
    ttsService.speak(
      'Good morning, class! Ha Long Bay is one of the most ______ natural wonders in Viet Nam. Are you ready to answer?',
      save.teaching,
      false
    );
  };

  return (
    <div className="h-screen w-screen overflow-hidden">
      <StageBackdrop bgKey="title">
        <div className="tv-safe-zone flex h-full w-full flex-col gap-4">
          {/* Header */}
          <div className="flex items-center justify-between gap-6">
            <div>
              <h1 className="font-display text-2xl xl:text-3xl font-extrabold text-white">
                Cài Đặt Dạy Học & Dữ Liệu Lưu Trữ
              </h1>
              <p className="text-xs xl:text-sm text-slate-300 mt-0.5">
                Tùy chỉnh Chế độ Giáo viên, Thời gian trả lời, Giọng đọc phát âm Tiếng Anh (TTS) và sao lưu tiến trình
              </p>
            </div>
            <UtilityControls
              muted={save.audio.muted}
              isFullscreen={isFullscreen}
              onToggleMute={onToggleMute}
              onToggleFullscreen={onToggleFullscreen}
              onBack={onBack}
            />
          </div>

          <div className="grid flex-1 grid-cols-12 gap-5 min-h-0">
            {/* LEFT 6 COLS: Classroom Teaching Controls (Teacher Pause, Timer, English TTS) */}
            <div className="col-span-6 anime-glass clip-angled flex flex-col justify-between p-5 xl:p-6 gap-4">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-lg font-extrabold text-sky-300 font-display">
                  <GraduationCap className="h-5 w-5" />
                  <span>Tùy Chọn Giảng Dạy Trên Lớp & Tivi</span>
                </div>

                {/* 1. Teacher Pause Mode & Wrong-Answer Penalty Toggles */}
                <div className="grid grid-cols-1 gap-2">
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-950/75 border border-slate-700/70 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <div className="text-xs xl:text-sm font-bold text-white">
                        Chế độ Giáo viên (Tạm dừng khi xem giải thích)
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Khi sai, giữ bảng giải thích ngữ pháp đến khi bấm Space / Enter.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        onUpdateTeaching({
                          ...save.teaching,
                          teacherPauseMode: !save.teaching.teacherPauseMode,
                        });
                      }}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-black whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        save.teaching.teacherPauseMode
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300 border border-slate-600'
                      }`}
                    >
                      {save.teaching.teacherPauseMode ? 'ĐANG BẬT' : 'ĐANG TẮT'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-950/75 border border-slate-700/70 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <div className="text-xs xl:text-sm font-bold text-white">
                        Phạt trừ 50 điểm khi trả lời sai (Mặc định: Tắt)
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Tắt để giữ tâm lý hào hứng trên lớp; bật để tăng độ kịch tính khi thi đấu.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        onUpdateTeaching({
                          ...save.teaching,
                          wrongAnswerPenalty: !save.teaching.wrongAnswerPenalty,
                        });
                      }}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-black whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        save.teaching.wrongAnswerPenalty
                          ? 'bg-rose-500 text-white shadow-[0_0_12px_rgba(244,63,94,0.45)]'
                          : 'bg-slate-800 text-slate-300 border border-slate-600'
                      }`}
                    >
                      {save.teaching.wrongAnswerPenalty ? 'BẬT (-50đ)' : 'TẮT (0đ)'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-950/75 border border-slate-700/70 px-3.5 py-2.5">
                    <div className="min-w-0">
                      <div className="text-xs xl:text-sm font-bold text-white">
                        Cỡ chữ Phòng Học Lớn (Tivi 16:9 / Cuối lớp)
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Tăng kích thước câu hỏi, đáp án A–D và bảng giải thích thêm ~20% cho phòng rộng.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        onUpdateTeaching({
                          ...save.teaching,
                          largeTvFont: !save.teaching.largeTvFont,
                        });
                      }}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-black whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        save.teaching.largeTvFont
                          ? 'bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.45)]'
                          : 'bg-slate-800 text-slate-300 border border-slate-600'
                      }`}
                    >
                      {save.teaching.largeTvFont ? 'CỠ LỚN (TV)' : 'TIÊU CHUẨN'}
                    </button>
                  </div>
                </div>

                {/* 2. Question Order Mode (Random vs Sequential Worksheet) */}
                <div className="space-y-1.5">
                  <div className="text-xs xl:text-sm font-bold text-slate-200">
                    Thứ tự câu hỏi trong Bài kiểm tra
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        onUpdateTeaching({ ...save.teaching, questionOrder: 'random' });
                      }}
                      className={`flex items-center justify-center gap-2 rounded-lg py-2 px-3 text-xs font-extrabold transition-all cursor-pointer border whitespace-nowrap ${
                        save.teaching.questionOrder === 'random'
                          ? 'bg-sky-400 text-slate-950 border-sky-200'
                          : 'bg-slate-900/85 text-slate-200 border-slate-700 hover:border-sky-400/60'
                      }`}
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      <span>Trộn ngẫu nhiên toàn đề</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        onUpdateTeaching({ ...save.teaching, questionOrder: 'sequential' });
                      }}
                      className={`flex items-center justify-center gap-2 rounded-lg py-2 px-3 text-xs font-extrabold transition-all cursor-pointer border whitespace-nowrap ${
                        save.teaching.questionOrder === 'sequential'
                          ? 'bg-amber-400 text-slate-950 border-amber-200'
                          : 'bg-slate-900/85 text-slate-200 border-slate-700 hover:border-amber-400/60'
                      }`}
                    >
                      <ListOrdered className="h-3.5 w-3.5" />
                      <span>Lần lượt theo phiếu bài tập</span>
                    </button>
                  </div>
                </div>

                {/* 3. Answer Timer Options */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-200">
                    <Clock className="h-4 w-4 text-amber-300" />
                    <span>Thời gian trả lời mỗi câu hỏi</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {TIME_OPTIONS.map((opt) => {
                      const active = save.teaching.timeLimit === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            audioEngine.playSfx('click');
                            onUpdateTeaching({ ...save.teaching, timeLimit: opt.value });
                          }}
                          className={`rounded-lg py-2.5 text-xs xl:text-sm font-extrabold transition-all cursor-pointer border whitespace-nowrap ${
                            active
                              ? 'bg-amber-400 text-slate-950 border-amber-200'
                              : 'bg-slate-900/85 text-slate-200 border-slate-700 hover:border-amber-400/60'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. English TTS Pronunciation Settings (British English en-GB Natural) */}
                <div className="rounded-xl bg-slate-950/75 border border-slate-700/70 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-bold text-sky-300">
                      <Volume2 className="h-4 w-4 shrink-0" />
                      <span>Giọng Đọc Anh-Anh Tự Nhiên (en-GB)</span>
                    </span>
                    <button
                      type="button"
                      onClick={handleTestTts}
                      className="rounded-md bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/60 px-3 py-1 text-xs font-bold text-sky-200 cursor-pointer shrink-0"
                    >
                      Nghe Thử
                    </button>
                  </div>

                  {/* British System Voice Selector */}
                  <div className="flex items-center gap-2">
                    <select
                      value={save.teaching.ttsVoiceName || ''}
                      onChange={(e) => {
                        const nextName = e.target.value;
                        onUpdateTeaching({ ...save.teaching, ttsVoiceName: nextName });
                      }}
                      className="flex-1 min-w-0 rounded-lg bg-slate-900 border border-slate-600 px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-sky-400 cursor-pointer truncate"
                      title="Chọn giọng đọc Tiếng Anh trên hệ thống (ưu tiên giọng Anh-Anh tự nhiên nhất)"
                    >
                      <option value="" className="bg-slate-950 text-white">
                        Tự động Anh-Anh tốt nhất: {activeVoiceInfo.name} ({activeVoiceInfo.lang})
                      </option>
                      {availableVoices.map((v) => (
                        <option key={`${v.name}_${v.lang}`} value={v.name} className="bg-slate-950 text-white">
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* TTS Volume */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-300">
                      <span>Âm lượng giọng đọc</span>
                      <span className="font-display tabular-nums text-white">
                        {Math.round(save.teaching.ttsVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(save.teaching.ttsVolume * 100)}
                      onChange={(e) =>
                        onUpdateTeaching({
                          ...save.teaching,
                          ttsVolume: Number(e.target.value) / 100,
                        })
                      }
                      className="w-full accent-sky-400 h-2 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* TTS Speed + Auto-read */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-xs font-semibold text-slate-400 mr-0.5">Tốc độ:</span>
                      {([0.75, 0.8, 0.9, 1.0] as const).map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => {
                            audioEngine.playSfx('click');
                            onUpdateTeaching({ ...save.teaching, ttsRate: rate });
                          }}
                          className={`rounded-md px-2 py-1 text-xs font-extrabold cursor-pointer border ${
                            save.teaching.ttsRate === rate
                              ? 'bg-sky-400 text-slate-950 border-sky-200'
                              : 'bg-slate-900 text-slate-300 border-slate-700'
                          }`}
                        >
                          {rate === 0.8 ? '0.8x Chậm' : `${rate}x`}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        onUpdateTeaching({
                          ...save.teaching,
                          ttsAutoRead: !save.teaching.ttsAutoRead,
                        });
                      }}
                      title="Mặc định BẬT: tự động đọc câu hỏi & tự phát file Nghe khi câu hỏi xuất hiện (tạm dừng đồng hồ đến khi đọc xong)"
                      className={`rounded-md px-2.5 py-1 text-xs font-extrabold cursor-pointer border shrink-0 whitespace-nowrap ${
                        save.teaching.ttsAutoRead
                          ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                          : 'bg-slate-900 text-slate-300 border-slate-700'
                      }`}
                    >
                      Tự đọc câu hỏi: {save.teaching.ttsAutoRead ? 'BẬT' : 'TẮT'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-400">
                Phím tắt giáo viên: <strong className="text-slate-200">1–4 / A–D</strong> đáp án ·{' '}
                <strong className="text-slate-200">E</strong> giải thích ·{' '}
                <strong className="text-slate-200">Space/Enter/PgDn</strong> câu tiếp ·{' '}
                <strong className="text-slate-200">R</strong> nghe lại ·{' '}
                <strong className="text-slate-200">B</strong> màn che tập trung
              </div>
            </div>

            {/* RIGHT 6 COLS: Game Audio (BGM / SFX), Trainer Profile & Save Backup */}
            <div className="col-span-6 anime-glass clip-angled flex flex-col justify-between p-5 xl:p-6 gap-4">
              <div className="space-y-4">
                <h2 className="font-display text-lg font-extrabold text-white">
                  Âm Thanh Game & Sao Lưu Tiến Trình
                </h2>

                {/* BGM & SFX Sliders side-by-side */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="flex items-center gap-1.5 text-sky-300">
                        <Music className="h-3.5 w-3.5" />
                        <span>Nhạc Nền (BGM)</span>
                      </span>
                      <span className="font-display tabular-nums text-white">
                        {Math.round(save.audio.bgmVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(save.audio.bgmVolume * 100)}
                      onChange={(e) =>
                        onUpdateAudio({
                          ...save.audio,
                          bgmVolume: Number(e.target.value) / 100,
                          muted: false,
                        })
                      }
                      className="w-full accent-sky-400 h-2 rounded-lg cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="flex items-center gap-1.5 text-amber-300">
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Hiệu Ứng (SFX)</span>
                      </span>
                      <span className="font-display tabular-nums text-white">
                        {Math.round(save.audio.sfxVolume * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(save.audio.sfxVolume * 100)}
                      onChange={(e) =>
                        onUpdateAudio({
                          ...save.audio,
                          sfxVolume: Number(e.target.value) / 100,
                          muted: false,
                        })
                      }
                      onMouseUp={() => audioEngine.playSfx('click')}
                      className="w-full accent-amber-400 h-2 rounded-lg cursor-pointer"
                    />
                  </div>
                </div>

                {/* Google Drive Auto-Sync Settings */}
                <div className="rounded-xl bg-slate-950/75 border border-emerald-400/40 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Cloud className="h-4 w-4 text-emerald-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs xl:text-sm font-bold text-white truncate">
                          Tự động đồng bộ Google Drive mỗi khi mở game
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {driveStatus.status === 'synced'
                            ? `Đã đồng bộ ${driveStatus.files.length} file (${driveStatus.totalDriveQuestions} câu)`
                            : 'Lưu đệm Offline tự động khi mất Wi-Fi'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        onUpdateTeaching({
                          ...save.teaching,
                          autoSyncDriveOnStartup: !save.teaching.autoSyncDriveOnStartup,
                        });
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-black whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        save.teaching.autoSyncDriveOnStartup
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300 border border-slate-600'
                      }`}
                    >
                      {save.teaching.autoSyncDriveOnStartup ? 'BẬT' : 'TẮT'}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="url"
                      value={driveUrlInput}
                      onChange={(e) => setDriveUrlInput(e.target.value)}
                      placeholder="https://script.google.com/macros/s/.../exec"
                      className="flex-1 min-w-0 rounded-lg bg-slate-900 border border-slate-600 px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                    />
                    <button
                      type="button"
                      disabled={driveStatus.syncing}
                      onClick={() => {
                        audioEngine.playSfx('click');
                        onSaveAndSyncDrive(driveUrlInput);
                      }}
                      className="flex items-center gap-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 px-3 py-1.5 text-xs font-black text-slate-950 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${driveStatus.syncing ? 'animate-spin' : ''}`} />
                      <span>Lưu & Đồng bộ</span>
                    </button>
                  </div>

                  {/* Quick trigger for Google Drive Images & Audio Assets */}
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
                    <span className="text-[11px] text-slate-300 truncate">
                      Kho Ảnh & Nhạc Drive:{' '}
                      <strong className={assetStats.total > 0 ? 'text-sky-300' : 'text-amber-300'}>
                        {assetStats.total > 0
                          ? `${assetStats.monsters} Quái thú · ${assetStats.backgrounds} Nền · ${assetStats.ui} UI · ${assetStats.audio} Nhạc`
                          : 'Chưa quét ảnh từ Drive (đang dùng đồ họa sẵn)'}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        setAssetsModalOpen(true);
                      }}
                      className="flex items-center gap-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-400 hover:text-slate-950 border border-sky-400/60 px-2.5 py-1 text-xs font-extrabold text-sky-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                    >
                      <ImageIcon className="h-3.5 w-3.5" />
                      <span>Tải Ảnh Từ Drive</span>
                    </button>
                  </div>
                </div>

                {/* Trainer Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Tên Huấn Luyện Viên / Giáo Viên
                  </label>
                  <input
                    type="text"
                    maxLength={24}
                    value={save.trainerName}
                    onChange={(e) => onUpdateTrainerName(e.target.value)}
                    className="w-full rounded-lg bg-slate-950/85 border border-slate-600 px-3.5 py-1.5 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
                  />
                </div>

                {/* Player Stats Summary */}
                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-2.5">
                    <div className="text-[11px] text-slate-400">Trả lời đúng</div>
                    <div className="font-display text-xl font-black text-emerald-300 tabular-nums">
                      {save.stats.totalCorrect}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-2.5">
                    <div className="text-[11px] text-slate-400">Combo cao nhất</div>
                    <div className="font-display text-xl font-black text-orange-300 tabular-nums">
                      {save.stats.bestCombo}x
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-2.5">
                    <div className="text-[11px] text-slate-400">Tổng kho câu hỏi</div>
                    <div className="font-display text-xl font-black text-sky-300 tabular-nums">
                      {save.questionBank.length}
                    </div>
                  </div>
                </div>

                {/* Export & Import Save */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleImportSave}
                  className="hidden"
                />

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      triggerFileDownload(
                        'tinh_linh_quiz_catcher_save.json',
                        JSON.stringify(save, null, 2),
                        'application/json'
                      );
                      setNotice({ type: 'ok', text: 'Đã xuất file Save (.json) về máy tính!' });
                    }}
                    className="tv-focusable clip-angled-sm flex items-center justify-center gap-2 bg-sky-500 hover:bg-sky-400 px-4 py-3 text-sm font-black text-slate-950 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="h-4 w-4" />
                    <span>Xuất File Save (.JSON)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      fileInputRef.current?.click();
                    }}
                    className="tv-focusable clip-angled-sm flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 px-4 py-3 text-sm font-bold text-white cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="h-4 w-4 text-emerald-400" />
                    <span>Nhập File Save (.JSON)</span>
                  </button>
                </div>

                {notice && (
                  <div
                    className={`flex items-start gap-2 rounded-xl border p-3 text-xs xl:text-sm font-semibold ${
                      notice.type === 'ok'
                        ? 'bg-emerald-950/60 border-emerald-400/60 text-emerald-200'
                        : 'bg-rose-950/60 border-rose-400/60 text-rose-200'
                    }`}
                  >
                    {notice.type === 'ok' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                    )}
                    <span>{notice.text}</span>
                  </div>
                )}
              </div>

              {/* Safe Inline 2-Step Reset: Reset Tiến Độ Lớp Học (keeps TINHLINH_PREFS_V1) */}
              <div className="pt-2 border-t border-slate-800 space-y-2">
                {!confirmReset ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        setConfirmReset(true);
                      }}
                      className="tv-focusable clip-angled-sm flex items-center justify-center gap-2 bg-amber-500/15 hover:bg-amber-500/30 border border-amber-400/55 px-3 py-2.5 text-xs xl:text-sm font-extrabold text-amber-200 cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="h-4 w-4 shrink-0" />
                      <span>Reset Tiến Độ Lớp Học</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('fail');
                        onResetAllProgress();
                        setNotice({ type: 'ok', text: 'Đã khôi phục toàn bộ hệ thống về mặc định.' });
                      }}
                      className="tv-focusable clip-angled-sm flex items-center justify-center gap-2 bg-slate-900/90 hover:bg-rose-950/70 border border-rose-500/40 px-3 py-2.5 text-xs font-bold text-rose-300 cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                      <span>Khôi phục gốc toàn bộ</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-xl bg-amber-950/70 border border-amber-400/70 p-2.5">
                    <span className="text-xs font-bold text-amber-100">
                      Xóa tiến độ chặng &amp; Tinh Linh đã bắt? (Giữ nguyên âm lượng, tốc độ &amp; kho đề!)
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playSfx('click');
                          onResetClassProgress();
                          setConfirmReset(false);
                          setNotice({
                            type: 'ok',
                            text: 'Đã Reset Tiến Độ Lớp Học (giữ nguyên 100% cài đặt âm lượng, tốc độ & cấu hình đội)!',
                          });
                        }}
                        className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-950 cursor-pointer"
                      >
                        Đồng Ý Reset
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {assetsModalOpen && (
          <DriveAssetsModal
            defaultDriveSyncUrl={driveStatus.syncUrl}
            onSyncCompleteToast={onShowToast}
            onClose={() => setAssetsModalOpen(false)}
          />
        )}
      </StageBackdrop>
    </div>
  );
};
