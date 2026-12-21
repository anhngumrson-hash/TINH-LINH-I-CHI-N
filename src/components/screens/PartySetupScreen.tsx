import React, { useState } from 'react';
import { ArrowLeftRight, Map, Sparkles, Swords } from 'lucide-react';
import {
  getTeamMascot,
  TEAM_MASCOTS,
  TeamMascotId,
} from '../../config/assetsConfig';
import { REGIONS } from '../../data/regions';
import { audioEngine } from '../../services/audioEngine';
import { ActiveTestSelection, DriveSyncStatus, PartyConfig, RegionId, SaveData } from '../../types/game';
import { StageBackdrop } from '../art/StageBackdrop';
import { TeamMascotArtwork } from '../art/TeamMascotArtwork';
import { ActiveTestFilterBar } from '../common/ActiveTestSelector';
import { UtilityControls } from '../common/UtilityControls';

interface PartySetupScreenProps {
  save: SaveData;
  driveStatus?: DriveSyncStatus;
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

const ROUND_OPTIONS: Array<8 | 12 | 16 | 24> = [8, 12, 16, 24];

export const PartySetupScreen: React.FC<PartySetupScreenProps> = ({
  save,
  driveStatus,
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
  const [team1MascotId, setTeam1MascotId] = useState<TeamMascotId>('dragon');
  const [team2MascotId, setTeam2MascotId] = useState<TeamMascotId>('phoenix');
  const [totalRounds, setTotalRounds] = useState<8 | 12 | 16 | 24>(16);
  const [regionMode, setRegionMode] = useState<'all' | RegionId>('all');

  const mascot1 = getTeamMascot(team1MascotId);
  const mascot2 = getTeamMascot(team2MascotId);

  const handleSelectTeam1Mascot = (nextId: TeamMascotId) => {
    if (nextId === team1MascotId) return;
    audioEngine.playSfx('click');
    if (nextId === team2MascotId) {
      // Auto-swap so the 2 teams never collide on the same mascot
      setTeam2MascotId(team1MascotId);
    }
    setTeam1MascotId(nextId);
  };

  const handleSelectTeam2Mascot = (nextId: TeamMascotId) => {
    if (nextId === team2MascotId) return;
    audioEngine.playSfx('click');
    if (nextId === team1MascotId) {
      // Auto-swap so the 2 teams never collide on the same mascot
      setTeam1MascotId(team2MascotId);
    }
    setTeam2MascotId(nextId);
  };

  const handleSwapMascots = () => {
    audioEngine.playSfx('click');
    setTeam1MascotId(team2MascotId);
    setTeam2MascotId(team1MascotId);
  };

  const handleStart = () => {
    audioEngine.playSfx('click');
    onStartParty({
      totalRounds,
      regionMode,
      team1Name: team1Name.trim() || 'Tổ 1',
      team2Name: team2Name.trim() || 'Tổ 2',
      team1MascotId,
      team2MascotId,
    });
  };

  const renderTeamColumn = (
    teamNumber: 1 | 2,
    teamName: string,
    setTeamName: (v: string) => void,
    selectedMascotId: TeamMascotId,
    opponentMascotId: TeamMascotId,
    onSelectMascot: (id: TeamMascotId) => void
  ) => {
    const activeMascot = getTeamMascot(selectedMascotId);
    return (
      <div
        className={`relative flex flex-col justify-between gap-3 rounded-2xl border-2 bg-gradient-to-br ${activeMascot.gradientClass} p-4 xl:p-5 backdrop-blur-md transition-all duration-300 min-h-0`}
        style={{
          borderColor: activeMascot.primaryColor,
          boxShadow: `0 0 28px ${activeMascot.glowRgba.replace('0.85', '0.28')}, inset 0 1px 0 rgba(255,255,255,0.14)`,
        }}
      >
        {/* Top Row: Team Label + Name Input */}
        <div className="flex items-center gap-3">
          <div
            className="clip-angled-sm shrink-0 px-3 py-1.5 font-display text-xs xl:text-sm font-black text-slate-950"
            style={{ backgroundColor: activeMascot.primaryColor }}
          >
            ĐỘI {teamNumber}
          </div>
          <input
            type="text"
            value={teamName}
            maxLength={22}
            onChange={(e) => setTeamName(e.target.value)}
            className="min-w-0 flex-1 rounded-lg bg-slate-950/85 border border-slate-600/80 px-3.5 py-2 text-base xl:text-lg font-extrabold text-white focus:outline-none focus:ring-2"
            style={{ ['--tw-ring-color' as string]: activeMascot.primaryColor }}
            placeholder={`Nhập tên Đội ${teamNumber}...`}
          />
          {teamNumber === 1 ? (
            <button
              type="button"
              onClick={() => {
                audioEngine.playSfx('click');
                setTeam1Name('Tổ 1');
                setTeam2Name('Tổ 2');
              }}
              className="shrink-0 rounded-md bg-slate-900/90 hover:bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs font-bold text-slate-200 cursor-pointer whitespace-nowrap"
            >
              Tổ 1 / Tổ 2
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                audioEngine.playSfx('click');
                setTeam1Name('Team Red');
                setTeam2Name('Team Blue');
              }}
              className="shrink-0 rounded-md bg-slate-900/90 hover:bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs font-bold text-slate-200 cursor-pointer whitespace-nowrap"
            >
              Red / Blue
            </button>
          )}
        </div>

        {/* Center: Hero Mascot Showcase */}
        <div className="flex flex-1 min-h-0 items-center justify-center gap-5 px-2 py-1">
          <TeamMascotArtwork
            mascotId={activeMascot.id}
            active
            showAura
            showSparks
            className="h-24 w-24 xl:h-32 xl:w-32 shrink-0"
          />
          <div className="min-w-0 space-y-1">
            <div
              className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider"
              style={{ color: activeMascot.primaryColor }}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>Hệ {activeMascot.element} · {activeMascot.title}</span>
            </div>
            <div className="font-display text-xl xl:text-2xl font-black text-white leading-tight">
              {activeMascot.name}
            </div>
            <p className="text-xs text-slate-300 leading-snug">
              Phát sáng rực rỡ trên Tivi mỗi khi tới lượt của{' '}
              <strong className="text-white">{teamName.trim() || `Đội ${teamNumber}`}</strong>
            </p>
          </div>
        </div>

        {/* Bottom: 4-Mascot Quick Picker */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-300">
            <span>Chọn Linh Vật đại diện</span>
            <span className="text-slate-400">Tự động hoán đổi nếu trùng đội kia</span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {TEAM_MASCOTS.map((m) => {
              const isSelected = m.id === selectedMascotId;
              const isTakenByOther = m.id === opponentMascotId;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectMascot(m.id)}
                  className={`tv-focusable btn-juice relative flex flex-col items-center gap-1 rounded-xl border p-1.5 xl:p-2 text-center cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-slate-900/95 text-white scale-[1.03]'
                      : isTakenByOther
                        ? 'bg-slate-950/60 border-slate-700/60 text-slate-400 opacity-75 hover:opacity-100'
                        : 'bg-slate-950/75 border-slate-700/70 text-slate-200 hover:bg-slate-900'
                  }`}
                  style={
                    isSelected
                      ? {
                          borderColor: m.primaryColor,
                          boxShadow: `0 0 14px ${m.glowRgba.replace('0.85', '0.5')}`,
                        }
                      : undefined
                  }
                >
                  {isTakenByOther && (
                    <span className="absolute top-1 right-1 rounded bg-slate-800/95 px-1 py-0.5 text-[9px] font-extrabold text-amber-300">
                      Đội {teamNumber === 1 ? 2 : 1}
                    </span>
                  )}
                  <TeamMascotArtwork
                    mascotId={m.id}
                    active={isSelected}
                    dimmed={isTakenByOther}
                    className="h-10 w-10 xl:h-12 xl:w-12"
                  />
                  <span
                    className="text-[11px] xl:text-xs font-extrabold leading-tight line-clamp-1"
                    style={isSelected ? { color: m.primaryColor } : undefined}
                  >
                    {m.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="h-screen w-screen overflow-hidden">
      <StageBackdrop bgKey="title">
        <div className="tv-safe-zone flex h-full w-full flex-col justify-between gap-3">
          {/* Header */}
          <div className="flex items-center justify-between gap-4 shrink-0">
            <div>
              <h1 className="font-display text-2xl xl:text-3xl font-extrabold text-white">
                Thi Đấu 2 Đội · Linh Vật Đại Diện (Tivi 16:9)
              </h1>
              <p className="text-xs xl:text-sm text-slate-300 mt-0.5">
                Chọn Linh Vật Anime cho từng đội — hệ thống tự động thắp sáng hào quang theo lượt chơi trên màn hình lớn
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
          <div className="shrink-0">
            <ActiveTestFilterBar
              questionBank={save.questionBank}
              selection={save.activeSelection}
              questionOrder={save.teaching.questionOrder}
              progressVersion={progressVersion}
              driveCatalog={driveStatus?.catalog}
              loadingExamId={driveStatus?.loadingExamId}
              onChangeSelection={onChangeActiveSelection}
              onToggleQuestionOrder={onToggleQuestionOrder}
              onResetProgress={onResetProgress}
            />
          </div>

          {/* 2 Visual Team Mascot Columns + Center VS Swap Button */}
          <div className="relative grid flex-1 min-h-0 grid-cols-12 items-stretch gap-4">
            <div className="col-span-6 flex min-h-0 flex-col">
              {renderTeamColumn(
                1,
                team1Name,
                setTeam1Name,
                team1MascotId,
                team2MascotId,
                handleSelectTeam1Mascot
              )}
            </div>

            {/* Center Floating VS + Swap Emblem */}
            <div className="pointer-events-none absolute inset-y-0 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center justify-center gap-2">
              <div
                className="flex h-12 w-12 xl:h-14 xl:w-14 items-center justify-center rounded-full border-2 border-amber-300 bg-slate-950/95 font-display text-lg xl:text-xl font-black text-amber-300 shadow-[0_0_24px_rgba(250,204,21,0.55)]"
              >
                VS
              </div>
              <button
                type="button"
                onClick={handleSwapMascots}
                title="Đổi Linh Vật giữa 2 đội"
                className="pointer-events-auto btn-juice flex items-center gap-1 rounded-full border border-slate-600 bg-slate-900/95 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:border-amber-300 hover:text-amber-200 cursor-pointer shadow-lg"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                <span>Đổi</span>
              </button>
            </div>

            <div className="col-span-6 flex min-h-0 flex-col">
              {renderTeamColumn(
                2,
                team2Name,
                setTeam2Name,
                team2MascotId,
                team1MascotId,
                handleSelectTeam2Mascot
              )}
            </div>
          </div>

          {/* Bottom Control Strip: Rounds (8 / 12 / 16 / 24) + Region Map + Start CTA */}
          <div className="anime-glass clip-angled-sm shrink-0 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
            {/* Rounds */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 whitespace-nowrap">
                Số câu:
              </span>
              <div className="flex items-center gap-1.5">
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
                      className={`tv-focusable clip-angled-sm px-3 py-1.5 font-display text-sm font-black transition-all cursor-pointer border whitespace-nowrap ${
                        active
                          ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-[0_0_14px_rgba(250,204,21,0.45)]'
                          : 'bg-slate-900/85 text-slate-200 border-slate-700 hover:border-amber-400/60'
                      }`}
                    >
                      {rounds} câu
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Region Selector */}
            <div className="flex items-center gap-1 min-w-0">
              <Map className="h-4 w-4 text-sky-400 shrink-0" />
              <button
                type="button"
                onClick={() => {
                  audioEngine.playSfx('click');
                  setRegionMode('all');
                }}
                className={`rounded-md border px-2 py-1.5 text-[11px] xl:text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  regionMode === 'all'
                    ? 'bg-sky-500 text-slate-950 border-sky-200'
                    : 'bg-slate-900/80 text-slate-300 border-slate-700 hover:border-sky-400/60'
                }`}
              >
                Cả 6 Vùng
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
                    className={`rounded-md border px-2 py-1.5 text-[11px] xl:text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-slate-800 text-white border-sky-300'
                        : 'bg-slate-900/75 text-slate-300 border-slate-700/70 hover:bg-slate-800'
                    }`}
                  >
                    {r.elementLabel.replace('Hệ ', '')}
                  </button>
                );
              })}
            </div>

            {/* Start Match CTA */}
            <button
              type="button"
              onClick={handleStart}
              className="tv-focusable btn-juice clip-angled-sm flex items-center gap-2.5 bg-gradient-to-r from-amber-400 via-orange-400 to-rose-500 px-6 py-2.5 text-base xl:text-lg font-black text-slate-950 shadow-[0_0_24px_rgba(251,146,60,0.45)] hover:brightness-110 whitespace-nowrap cursor-pointer"
              title={`${mascot1.name} vs ${mascot2.name}`}
            >
              <Swords className="h-5 w-5" />
              <span>Bắt Đầu Thi Đấu!</span>
            </button>
          </div>
        </div>
      </StageBackdrop>
    </div>
  );
};
