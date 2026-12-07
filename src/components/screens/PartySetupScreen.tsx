import React, { useState } from 'react';
import { Swords, Users } from 'lucide-react';
import { REGIONS } from '../../data/regions';
import { audioEngine } from '../../services/audioEngine';
import { ActiveTestSelection, PartyConfig, RegionId, SaveData } from '../../types/game';
import { StageBackdrop } from '../art/StageBackdrop';
import { ActiveTestFilterBar } from '../common/ActiveTestSelector';
import { UtilityControls } from '../common/UtilityControls';

interface PartySetupScreenProps {
  save: SaveData;
  progressVersion: number;
  onChangeActiveSelection: (next: ActiveTestSelection) => void;
  onToggleQuestionOrder: () => void;
  onResetProgress: () => void;
  onStartParty: (config: PartyConfig) => void;
  onBack: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
}

const ROUND_OPTIONS: Array<10 | 16 | 24> = [10, 16, 24];

export const PartySetupScreen: React.FC<PartySetupScreenProps> = ({
  save,
  progressVersion,
  onChangeActiveSelection,
  onToggleQuestionOrder,
  onResetProgress,
  onStartParty,
  onBack,
  isFullscreen,
  onToggleFullscreen,
  onToggleMute,
}) => {
  const [team1Name, setTeam1Name] = useState('Tổ 1');
  const [team2Name, setTeam2Name] = useState('Tổ 2');
  const [totalRounds, setTotalRounds] = useState<10 | 16 | 24>(16);
  const [regionMode, setRegionMode] = useState<'all' | RegionId>('all');

  const handleStart = () => {
    audioEngine.playSfx('click');
    onStartParty({
      totalRounds,
      regionMode,
      team1Name: team1Name.trim() || 'Đội Xanh',
      team2Name: team2Name.trim() || 'Đội Đỏ',
    });
  };

  return (
    <div className="h-screen w-screen overflow-hidden">
      <StageBackdrop bgKey="title">
        <div className="tv-safe-zone flex h-full w-full flex-col justify-between gap-4">
          {/* Header */}
          <div className="flex items-center justify-between gap-6">
            <div>
              <h1 className="font-display text-2xl xl:text-3xl font-extrabold text-white">
                Thi Đấu 2 Đội (Chế Độ Lớp Học / Tivi)
              </h1>
              <p className="text-xs xl:text-sm text-slate-300 mt-0.5">
                Chọn Lớp & Bài kiểm tra bên dưới, đặt tên 2 đội và thi đấu luân phiên trên màn hình lớn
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

          {/* Active Class & Test Bar */}
          <ActiveTestFilterBar
            questionBank={save.questionBank}
            selection={save.activeSelection}
            questionOrder={save.teaching.questionOrder}
            progressVersion={progressVersion}
            onChangeSelection={onChangeActiveSelection}
            onToggleQuestionOrder={onToggleQuestionOrder}
            onResetProgress={onResetProgress}
          />

          {/* Setup Card */}
          <div className="grid flex-1 grid-cols-12 items-stretch gap-5 min-h-0">
            {/* Team Names */}
            <div className="col-span-6 anime-glass clip-angled flex flex-col justify-between gap-4 p-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 text-lg font-bold text-white">
                    <Users className="h-5 w-5 text-sky-400" />
                    <span>Tên 2 Đội Thi Đấu</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTeam1Name('Tổ 1');
                        setTeam2Name('Tổ 2');
                      }}
                      className="rounded-md bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      Tổ 1 vs Tổ 2
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTeam1Name('Team Dragon');
                        setTeam2Name('Team Phoenix');
                      }}
                      className="rounded-md bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      Dragon vs Phoenix
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-sky-300 mb-1.5">
                    Tên Đội 1 (Màu Xanh)
                  </label>
                  <input
                    type="text"
                    value={team1Name}
                    maxLength={24}
                    onChange={(e) => setTeam1Name(e.target.value)}
                    className="w-full rounded-lg bg-slate-950/85 border border-sky-400/60 px-4 py-3 text-lg font-bold text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
                    placeholder="Nhập tên Đội 1..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-rose-300 mb-1.5">
                    Tên Đội 2 (Màu Đỏ)
                  </label>
                  <input
                    type="text"
                    value={team2Name}
                    maxLength={24}
                    onChange={(e) => setTeam2Name(e.target.value)}
                    className="w-full rounded-lg bg-slate-950/85 border border-rose-400/60 px-4 py-3 text-lg font-bold text-white focus:outline-none focus:ring-2 focus:ring-rose-400"
                    placeholder="Nhập tên Đội 2..."
                  />
                </div>
              </div>

              <p className="text-sm text-slate-400 leading-relaxed">
                Luật thi đấu: Hai đội luân phiên trả lời câu hỏi từ <strong>Bài kiểm tra đang chọn</strong> để bắt Tinh Linh. Thú Thường = Câu dễ, Thú Hiếm = Câu vừa, Boss Huyền Thoại = Câu khó thưởng điểm cực lớn!
              </p>
            </div>

            {/* Rounds & Map Selection */}
            <div className="col-span-6 anime-glass clip-angled flex flex-col justify-between gap-4 p-6">
              <div className="space-y-4">
                <div>
                  <div className="text-sm font-semibold text-slate-300 mb-2">
                    Số vòng thi đấu (10 / 16 / 24 câu)
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {ROUND_OPTIONS.map((rounds) => {
                      const active = totalRounds === rounds;
                      return (
                        <button
                          key={rounds}
                          type="button"
                          onClick={() => {
                            audioEngine.playSfx('click');
                            setTotalRounds(rounds);
                          }}
                          className={`tv-focusable clip-angled-sm py-3 text-center font-display text-lg font-extrabold transition-all cursor-pointer border ${
                            active
                              ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-lg'
                              : 'bg-slate-900/80 text-slate-200 border-slate-700 hover:border-amber-400/60'
                          }`}
                        >
                          {rounds} Câu
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-sm font-semibold text-slate-300 mb-2">
                    Bản đồ Quái Thú xuất hiện
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        setRegionMode('all');
                      }}
                      className={`tv-focusable col-span-2 clip-angled-sm px-4 py-2.5 text-left font-bold transition-all cursor-pointer border ${
                        regionMode === 'all'
                          ? 'bg-sky-500 text-slate-950 border-sky-200'
                          : 'bg-slate-900/80 text-slate-200 border-slate-700 hover:border-sky-400/60'
                      }`}
                    >
                      Ngẫu nhiên cả 4 Vùng Đất Anime (Gặp đủ 12 loài Tinh Linh)
                    </button>
                    {REGIONS.map((r) => {
                      const active = regionMode === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => {
                            audioEngine.playSfx('click');
                            setRegionMode(r.id);
                          }}
                          className={`tv-focusable clip-angled-sm px-3.5 py-2 text-left transition-all cursor-pointer border ${
                            active
                              ? 'bg-slate-800 text-white border-sky-300'
                              : 'bg-slate-900/75 text-slate-300 border-slate-700/70 hover:bg-slate-800'
                          }`}
                        >
                          <div className="text-sm font-bold truncate">{r.name}</div>
                          <div className="text-xs text-slate-400 truncate">{r.elementLabel}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleStart}
                className="tv-focusable clip-angled-sm flex w-full items-center justify-center gap-3 bg-gradient-to-r from-amber-400 to-orange-500 px-6 py-3.5 text-xl font-black text-slate-950 shadow-xl transition-transform hover:brightness-110 active:scale-[0.99] whitespace-nowrap cursor-pointer"
              >
                <Swords className="h-6 w-6" />
                <span>Bắt Đầu Thi Đấu</span>
              </button>
            </div>
          </div>
        </div>
      </StageBackdrop>
    </div>
  );
};
