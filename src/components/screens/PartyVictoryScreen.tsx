import React from 'react';
import { Home, RotateCcw, Trophy } from 'lucide-react';
import { audioEngine } from '../../services/audioEngine';
import { PartyMatchState, SaveData } from '../../types/game';
import { StageBackdrop } from '../art/StageBackdrop';
import { UtilityControls } from '../common/UtilityControls';

interface PartyVictoryScreenProps {
  save: SaveData;
  match: PartyMatchState;
  onPlayAgain: () => void;
  onGoHome: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
}

export const PartyVictoryScreen: React.FC<PartyVictoryScreenProps> = ({
  save,
  match,
  onPlayAgain,
  onGoHome,
  isFullscreen,
  onToggleFullscreen,
  onToggleMute,
}) => {
  const [t1, t2] = match.teams;
  const isDraw = t1.score === t2.score && t1.capturedCount === t2.capturedCount;
  const winner =
    t1.score > t2.score || (t1.score === t2.score && t1.capturedCount > t2.capturedCount)
      ? t1
      : t2;

  return (
    <div className="h-screen w-screen overflow-hidden">
      <StageBackdrop bgKey="temple">
        <div className="tv-safe-zone flex h-full w-full flex-col justify-between gap-6">
          {/* Top Bar */}
          <div className="flex items-center justify-between">
            <span className="font-display text-lg font-extrabold text-amber-300 tracking-wide">
              VINH DANH CHIẾN THẮNG · CHẾ ĐỘ 2 ĐỘI ({match.config.totalRounds} VÒNG)
            </span>
            <UtilityControls
              muted={save.audio.muted}
              isFullscreen={isFullscreen}
              onToggleMute={onToggleMute}
              onToggleFullscreen={onToggleFullscreen}
            />
          </div>

          {/* Winner Showcase */}
          <div className="flex flex-1 flex-col items-center justify-center gap-6 min-h-0">
            <div className="text-center space-y-2 animate-banner-in">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 to-orange-500 text-slate-950 shadow-[0_0_40px_rgba(250,204,21,0.55)]">
                <Trophy className="h-11 w-11" />
              </div>
              <p className="text-base font-semibold tracking-wider text-amber-300">
                {isDraw ? 'TRẬN ĐẤU NGANG TÀI NGANG SỨC' : 'ĐỘI CHIẾN THẮNG CHUNG CUỘC'}
              </p>
              <h1 className="font-display text-4xl xl:text-6xl font-black text-white">
                {isDraw ? 'HÒA NHAU NGOẠN MỤC!' : winner.name}
              </h1>
            </div>

            {/* Side-by-side Scoreboard */}
            <div className="grid w-full max-w-4xl grid-cols-2 gap-6">
              {[t1, t2].map((team) => {
                const isWin = !isDraw && winner.id === team.id;
                const borderColor = team.id === 1 ? 'border-sky-400/70' : 'border-rose-400/70';
                const accentText = team.id === 1 ? 'text-sky-300' : 'text-rose-300';
                return (
                  <div
                    key={team.id}
                    className={`anime-glass clip-angled p-6 transition-transform ${borderColor} ${
                      isWin ? 'ring-2 ring-amber-300 scale-[1.03]' : 'opacity-90'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h2 className={`font-display text-2xl xl:text-3xl font-black ${accentText}`}>
                        {team.name}
                      </h2>
                      {isWin && (
                        <span className="font-display text-sm font-extrabold text-amber-300">
                          VÔ ĐỊCH
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-3 text-center">
                      <div className="rounded-lg bg-slate-950/75 p-3">
                        <div className="text-xs text-slate-400">Tổng điểm</div>
                        <div className="font-display text-2xl xl:text-3xl font-black text-white tabular-nums mt-1">
                          {team.score.toLocaleString('vi-VN')}
                        </div>
                      </div>
                      <div className="rounded-lg bg-slate-950/75 p-3">
                        <div className="text-xs text-slate-400">Tinh Linh bắt</div>
                        <div className="font-display text-2xl xl:text-3xl font-black text-emerald-300 tabular-nums mt-1">
                          {team.capturedCount}
                        </div>
                      </div>
                      <div className="rounded-lg bg-slate-950/75 p-3">
                        <div className="text-xs text-slate-400">Câu đúng</div>
                        <div className="font-display text-2xl xl:text-3xl font-black text-amber-300 tabular-nums mt-1">
                          {team.correctCount}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Actions */}
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => {
                audioEngine.playSfx('click');
                onPlayAgain();
              }}
              className="tv-focusable clip-angled-sm flex items-center gap-2.5 bg-gradient-to-r from-amber-400 to-orange-500 px-8 py-4 text-lg font-extrabold text-slate-950 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-5 w-5" />
              <span>Đấu Lại Ngay</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playSfx('click');
                onGoHome();
              }}
              className="tv-focusable clip-angled-sm flex items-center gap-2.5 bg-slate-900/90 border border-slate-600 px-8 py-4 text-lg font-bold text-slate-100 hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Home className="h-5 w-5 text-sky-400" />
              <span>Về Màn Hình Chính</span>
            </button>
          </div>
        </div>
      </StageBackdrop>
    </div>
  );
};
