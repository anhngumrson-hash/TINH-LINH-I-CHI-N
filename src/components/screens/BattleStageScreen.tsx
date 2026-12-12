import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Coins,
  FileText,
  Flame,
  Heart,
  PauseCircle,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import { getTeamMascot } from '../../config/assetsConfig';
import { getQuestionOptions, getSelectionKey } from '../../data/questions';
import { REGION_MAP } from '../../data/regions';
import { audioEngine } from '../../services/audioEngine';
import { driveAssetStore } from '../../services/driveAssetStore';
import { imagePreloader } from '../../services/imagePreloader';
import {
  listeningAudioService,
  ListeningPlaybackState,
} from '../../services/listeningAudioService';
import { questionDeck } from '../../services/questionDeck';
import { ttsService } from '../../services/ttsService';
import {
  BattlePhase,
  CaptureOrbTier,
  ELEMENT_META,
  ElementType,
  Monster,
  PartyMatchState,
  QuestionItem,
  RARITY_META,
  RegionId,
  SaveData,
  ShopItemId,
} from '../../types/game';
import { CaptureOrbSprite, TrainerAvatarSprite } from '../art/AnimeUiSprites';
import { MonsterArtwork } from '../art/MonsterArtwork';
import { StageBackdrop } from '../art/StageBackdrop';
import { TeamMascotArtwork } from '../art/TeamMascotArtwork';
import {
  BattleVfxLayer,
  CircularEnergyTimer,
  ELEMENT_VFX_PALETTE,
  FloatingRewardItem,
  FloatingScoreBreakdownPopup,
  getElementCounterInfo,
  isElementCounter,
  PRIMARY_COUNTER_ELEMENT,
} from '../battle/BattleVfxLayer';
import {
  buildCompletedCorrectSentence,
  extractGrammarClues,
  FormattedExplanation,
  FormattedQuestion,
  getSmartFontSizes,
} from '../battle/FormattedQuestion';
import {
  ListeningPlayerBar,
  ListeningTranscriptModal,
} from '../battle/ListeningPlayerBar';
import {
  ReadingPassageFullscreenModal,
  ReadingPassagePanel,
} from '../battle/ReadingPassagePanel';
import { ScoreTugOfWarBar } from '../battle/ScoreTugOfWarBar';
import { TopRightActionDock } from '../battle/TopRightActionDock';
import { RollingNumber } from '../common/RollingNumber';
import { UtilityControls } from '../common/UtilityControls';
import {
  calculateCorrectScore,
  calculateWrongPenalty,
  ScoreBreakdown,
} from '../../utils/scoringEngine';

interface BattleStageScreenProps {
  mode: 'solo' | 'party';
  regionId: RegionId | 'all';
  save: SaveData;
  activeQuestionPool: QuestionItem[];
  partyMatch: PartyMatchState | null;
  onUpdatePartyMatch: (next: PartyMatchState) => void;
  onFinishPartyMatch: (finalMatch: PartyMatchState) => void;
  onShowToast?: (type: 'ok' | 'warn', text: string) => void;
  onConsumeOrb: (tier?: CaptureOrbTier) => void;
  onConsumeHeart: () => void;
  onConsumeSupportItem: (item: Exclude<ShopItemId, 'orb' | 'great_orb' | 'master_orb'>) => boolean;
  onRecordCapture: (monster: Monster, goldEarned: number, expEarned: number, newCombo: number) => void;
  onRecordAnswerStat: (correct: boolean, combo: number) => void;
  onQuestionDrawn: () => void;
  onRestartTestFromStart: () => void;
  onGoToShop: () => void;
  onGoToWorldMap: () => void;
  onBack: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
  onToggleAutoRead: () => void;
  registerBattleController: (ctrl: {
    selectAnswer: (idx: 0 | 1 | 2 | 3) => void;
    selectOrbTier: (tier: CaptureOrbTier) => void;
    useItem: (item: Exclude<ShopItemId, 'orb' | 'great_orb' | 'master_orb'>) => void;
    confirmContinue: () => void;
    readQuestion: () => void;
    togglePassageZoom: () => void;
    toggleTranscript: () => void;
    teacherAdjustTeamScore: (teamIndex: 0 | 1, delta: number) => void;
    handleEscape: () => boolean;
  } | null) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const OPTION_3D_STYLES = [
  {
    letter: 'A',
    shape: '◆',
    bgClass:
      'bg-gradient-to-b from-red-500/42 to-red-700/38 hover:from-red-500/56 hover:to-red-700/50 backdrop-blur-md border-red-300/75 text-white',
    badgeClass: 'bg-red-950/75 text-red-100 border border-red-300/75',
    ledge: 'rgba(153, 27, 27, 0.78)',
    glow: 'rgba(239, 68, 68, 0.62)',
  },
  {
    letter: 'B',
    shape: '▲',
    bgClass:
      'bg-gradient-to-b from-blue-500/42 to-blue-700/38 hover:from-blue-500/56 hover:to-blue-700/50 backdrop-blur-md border-blue-300/75 text-white',
    badgeClass: 'bg-blue-950/75 text-blue-100 border border-blue-300/75',
    ledge: 'rgba(30, 64, 175, 0.78)',
    glow: 'rgba(59, 130, 246, 0.62)',
  },
  {
    letter: 'C',
    shape: '●',
    bgClass:
      'bg-gradient-to-b from-amber-500/42 to-amber-700/38 hover:from-amber-500/56 hover:to-amber-700/50 backdrop-blur-md border-amber-200/80 text-white',
    badgeClass: 'bg-amber-950/75 text-amber-100 border border-amber-200/80',
    ledge: 'rgba(180, 83, 9, 0.78)',
    glow: 'rgba(245, 158, 11, 0.62)',
  },
  {
    letter: 'D',
    shape: '★',
    bgClass:
      'bg-gradient-to-b from-emerald-500/42 to-emerald-700/38 hover:from-emerald-500/56 hover:to-emerald-700/50 backdrop-blur-md border-emerald-300/75 text-white',
    badgeClass: 'bg-emerald-950/75 text-emerald-100 border border-emerald-300/75',
    ledge: 'rgba(6, 95, 70, 0.78)',
    glow: 'rgba(16, 185, 129, 0.62)',
  },
] as const;

const MASCOT_ELEMENT_MAP: Record<string, ElementType> = {
  dragon: 'fire',
  phoenix: 'ice',
  tiger: 'electric',
  fox: 'grass',
};

export const BattleStageScreen: React.FC<BattleStageScreenProps> = ({
  mode,
  regionId,
  save,
  activeQuestionPool,
  partyMatch,
  onUpdatePartyMatch,
  onFinishPartyMatch,
  onShowToast,
  onConsumeOrb,
  onConsumeHeart,
  onConsumeSupportItem,
  onRecordCapture,
  onRecordAnswerStat,
  onQuestionDrawn,
  onRestartTestFromStart,
  onGoToShop,
  onGoToWorldMap,
  onBack,
  isFullscreen,
  onToggleFullscreen,
  onToggleMute,
  onToggleAutoRead,
  registerBattleController,
}) => {
  const configuredLimit = save.teaching.timeLimit; // 15 | 25 | 40 | 0 (unlimited)
  const isUnlimitedTime = configuredLimit === 0;
  const activeTestKey = getSelectionKey(save.activeSelection);

  const [monster, setMonster] = useState<Monster>(() => questionDeck.rollMonster(regionId));
  const [question, setQuestion] = useState<QuestionItem>(() => activeQuestionPool[0]);
  const [questionIndexDisplay, setQuestionIndexDisplay] = useState<number>(1);
  const [totalQuestionsInTest, setTotalQuestionsInTest] = useState<number>(
    Math.max(1, activeQuestionPool.length)
  );
  const [phase, setPhase] = useState<BattlePhase>('ENCOUNTER');
  const [shieldsLeft, setShieldsLeft] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(configuredLimit || 25);
  const [maxTime, setMaxTime] = useState<number>(configuredLimit || 25);
  const [frozenUntil, setFrozenUntil] = useState<number>(0);
  const [stasisActive, setStasisActive] = useState<boolean>(false);
  const [activeOrbTier, setActiveOrbTier] = useState<CaptureOrbTier>('basic');
  const [hintLensActive, setHintLensActive] = useState<boolean>(false);
  const [comboShieldArmed, setComboShieldArmed] = useState<boolean>(false);
  const [doubleScoreArmed, setDoubleScoreArmed] = useState<boolean>(false);
  const [partyUsedOrbs, setPartyUsedOrbs] = useState<{ great: boolean; master: boolean }>({
    great: false,
    master: false,
  });
  const [explainOpenedFromCapture, setExplainOpenedFromCapture] = useState<boolean>(false);
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [soloCombo, setSoloCombo] = useState<number>(0);
  const [soloScore, setSoloScore] = useState<number>(0);
  const [lastReward, setLastReward] = useState<{
    gold: number;
    score: number;
    isNew: boolean;
    breakdown?: ScoreBreakdown | null;
  }>({
    gold: 0,
    score: 0,
    isNew: false,
    breakdown: null,
  });
  const [itemCutInText, setItemCutInText] = useState<string | null>(null);
  const [showSlashFx, setShowSlashFx] = useState<boolean>(false);
  const [explainCountdown, setExplainCountdown] = useState<number>(3);
  const [wasTimeout, setWasTimeout] = useState<boolean>(false);
  const [stasisTriggeredNotice, setStasisTriggeredNotice] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  // Disney 12 Principles — Game Juice Animation States
  const [encounterAnimKey, setEncounterAnimKey] = useState<number>(1);
  const [questionAnimKey, setQuestionAnimKey] = useState<number>(1);
  const [bossLandingThud, setBossLandingThud] = useState<boolean>(false);
  const [hoveredOptionIdx, setHoveredOptionIdx] = useState<number | null>(null);
  const [comboPopKey, setComboPopKey] = useState<number>(0);
  const [hitStopKey, setHitStopKey] = useState<number>(0);
  const [comboShake, setComboShake] = useState<boolean>(false);
  const [floatingRewards, setFloatingRewards] = useState<FloatingRewardItem[]>([]);
  const [scoreBreakdownPopup, setScoreBreakdownPopup] =
    useState<FloatingScoreBreakdownPopup | null>(null);
  const scoreBreakdownTimerRef = useRef<number | null>(null);

  // Reading & Listening States
  const [groupMeta, setGroupMeta] = useState<{
    position?: number;
    total?: number;
    kind?: 'reading' | 'listening' | 'mixed';
  }>({});
  const [passageFontSize, setPassageFontSize] = useState<number>(19);
  const [passageZoomOpen, setPassageZoomOpen] = useState<boolean>(false);
  const [isReadingPassageAloud, setIsReadingPassageAloud] = useState<boolean>(false);
  const [readingPrepPaused, setReadingPrepPaused] = useState<boolean>(false);
  const [transcriptOpen, setTranscriptOpen] = useState<boolean>(false);
  const [listeningState, setListeningState] = useState<ListeningPlaybackState>(() =>
    listeningAudioService.getState()
  );

  // Party Mode Team Mascot Turn-Switch Banner & Pop Sequence
  const [turnSwitchSeq, setTurnSwitchSeq] = useState<number>(0);
  const [turnBanner, setTurnBanner] = useState<{
    id: number;
    teamName: string;
    mascotId: 'dragon' | 'phoenix' | 'tiger' | 'fox';
    mascotName: string;
    primaryColor: string;
    glowRgba: string;
    round: number;
  } | null>(null);
  const lastTurnKeyRef = useRef<string>('');

  const timersRef = useRef<number[]>([]);
  const lastUrgentSecRef = useRef<number>(-1);
  const autoPlayedTrackKeyRef = useRef<string>('');
  const lastAutoReadKeyRef = useRef<string>('');
  const partyMatchRef = useRef<PartyMatchState | null>(partyMatch);
  useEffect(() => {
    partyMatchRef.current = partyMatch;
  }, [partyMatch]);

  // Trigger 0.85s Anime Turn-Switch Banner & Mascot Pop whenever active team / round changes in Party Mode
  useEffect(() => {
    if (mode !== 'party' || !partyMatch) return;
    const turnKey = `${partyMatch.currentRound}_${partyMatch.activeTeamIndex}`;
    if (turnKey === lastTurnKeyRef.current) return;
    const isInitialMount = lastTurnKeyRef.current === '';
    lastTurnKeyRef.current = turnKey;

    setTurnSwitchSeq((s) => s + 1);
    if (isInitialMount) return;

    const activeTeam = partyMatch.teams[partyMatch.activeTeamIndex];
    const mascot = getTeamMascot(activeTeam.mascotId);
    const bannerId = Date.now();
    setTurnBanner({
      id: bannerId,
      teamName: activeTeam.name,
      mascotId: mascot.id,
      mascotName: mascot.name,
      primaryColor: mascot.primaryColor,
      glowRgba: mascot.glowRgba,
      round: partyMatch.currentRound,
    });
    const tId = window.setTimeout(() => {
      setTurnBanner((prev) => (prev?.id === bannerId ? null : prev));
    }, 860);
    return () => window.clearTimeout(tId);
  }, [mode, partyMatch]);

  // Subscribe to ListeningAudioService playback state
  useEffect(() => {
    return listeningAudioService.subscribe(setListeningState);
  }, []);

  const clearScheduledTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const pushFloatingRewards = useCallback(
    (items: Array<Omit<FloatingRewardItem, 'id'>>) => {
      const stamp = Date.now();
      const created: FloatingRewardItem[] = items.map((item, i) => ({
        ...item,
        id: `${stamp}_${i}`,
      }));
      setFloatingRewards(created);
      schedule(() => {
        setFloatingRewards((prev) =>
          prev.filter((p) => !created.some((c) => c.id === p.id))
        );
      }, 1400);
    },
    [schedule]
  );

  const triggerHitStopJuice = useCallback(() => {
    setHitStopKey((k) => k + 1);
    setComboShake(true);
    schedule(() => setComboShake(false), 300);
  }, [schedule]);

  const showScoreBreakdown = useCallback(
    (breakdown: ScoreBreakdown, accentColor?: string) => {
      if (scoreBreakdownTimerRef.current) {
        window.clearTimeout(scoreBreakdownTimerRef.current);
      }
      const id = Date.now();
      const targetSide: FloatingScoreBreakdownPopup['targetSide'] =
        mode === 'party' && partyMatchRef.current
          ? partyMatchRef.current.activeTeamIndex === 0
            ? 'team1'
            : 'team2'
          : 'left';
      setScoreBreakdownPopup({
        id,
        breakdown,
        accentColor,
        targetSide,
      });
      scoreBreakdownTimerRef.current = window.setTimeout(() => {
        setScoreBreakdownPopup((prev) => (prev?.id === id ? null : prev));
        scoreBreakdownTimerRef.current = null;
      }, 1850);
    },
    [mode]
  );

  useEffect(() => {
    return () => {
      if (scoreBreakdownTimerRef.current) {
        window.clearTimeout(scoreBreakdownTimerRef.current);
      }
    };
  }, []);

  // Teacher Live +50 / -50 Score Adjustment (hover buttons on Team Cards or F1 / F2 hotkeys)
  const handleTeacherAdjustTeamScore = useCallback(
    (teamIndex: 0 | 1, delta: number) => {
      if (mode !== 'party' || !partyMatchRef.current) return;
      const cur = partyMatchRef.current;
      const teams: PartyMatchState['teams'] = [
        { ...cur.teams[0] },
        { ...cur.teams[1] },
      ];
      const target = teams[teamIndex];
      target.score = Math.max(0, target.score + delta);
      const nextMatch: PartyMatchState = { ...cur, teams };
      partyMatchRef.current = nextMatch;
      onUpdatePartyMatch(nextMatch);

      if (delta > 0) {
        audioEngine.playSfx('buy');
        onShowToast?.('ok', `★ Giáo viên thưởng +${delta} điểm cho ${target.name}!`);
      } else {
        audioEngine.playSfx('click');
        onShowToast?.('warn', `Giáo viên điều chỉnh ${delta} điểm cho ${target.name}.`);
      }
    },
    [mode, onShowToast, onUpdatePartyMatch]
  );

  const activeRegionInfo = REGION_MAP[monster.regionId] ?? REGION_MAP.forest;
  const elMeta = ELEMENT_META[monster.element];
  const rarityMeta = RARITY_META[monster.rarity];
  const options = getQuestionOptions(question);

  const hasPassage = Boolean(question?.passage?.trim());
  const hasListening = Boolean(question?.audioUrl?.trim() || question?.transcript?.trim());
  const hasTranscript = Boolean(question?.transcript?.trim());
  const isListeningPlaying = hasListening && listeningState.status === 'playing';
  const isListeningBusy =
    hasListening &&
    (listeningState.status === 'playing' || listeningState.status === 'loading');
  const isTtsReadingQuestion = phase === 'QUESTION' && isSpeaking;

  const isTimerFrozen =
    Date.now() < frozenUntil || isListeningBusy || isTtsReadingQuestion || readingPrepPaused;
  const timerFreezeLabel = isListeningBusy
    ? 'ĐANG NGHE'
    : isTtsReadingQuestion
      ? 'ĐANG ĐỌC'
      : readingPrepPaused
        ? 'ĐỌC BÀI'
        : 'ĐÓNG BĂNG';
  const isUrgent =
    !isUnlimitedTime &&
    !isTimerFrozen &&
    phase === 'QUESTION' &&
    timeLeft <= 5 &&
    timeLeft > 0;

  // Prepare listening track whenever current question changes
  useEffect(() => {
    if (hasListening) {
      listeningAudioService.prepareTrack(
        question.audioUrl,
        question.transcript,
        save.teaching,
        save.audio.muted
      );
    } else {
      listeningAudioService.stop();
    }
  }, [hasListening, question.audioUrl, question.transcript, save.audio.muted, save.teaching]);

  useEffect(() => {
    listeningAudioService.updateAudioPrefs(save.teaching, save.audio.muted);
  }, [save.audio.muted, save.teaching]);

  // Pronounce completed correct sentence via British English TTS (used on Explanation Board)
  const handleReadCorrectSentence = useCallback(() => {
    setIsReadingPassageAloud(false);
    const correctOption = options[question.correctIndex] ?? '';
    const fullSentence = buildCompletedCorrectSentence(question.question, correctOption);
    ttsService.speak(fullSentence, save.teaching, save.audio.muted, setIsSpeaking);
  }, [options, question.correctIndex, question.question, save.audio.muted, save.teaching]);

  // Pronounce current English question via Web Speech API OR toggle Listening player (or read full correct sentence in EXPLAIN)
  const handleReadQuestion = useCallback(() => {
    if (phase === 'EXPLAIN') {
      handleReadCorrectSentence();
      return;
    }
    if (hasListening) {
      ttsService.stop();
      setIsReadingPassageAloud(false);
      listeningAudioService.togglePlay();
      return;
    }
    setIsReadingPassageAloud(false);
    ttsService.speak(question.question, save.teaching, save.audio.muted, setIsSpeaking);
  }, [handleReadCorrectSentence, hasListening, phase, question.question, save.audio.muted, save.teaching]);

  // Read aloud full Reading passage via TTS
  const handleToggleReadPassage = useCallback(() => {
    if (!question.passage) return;
    if (isReadingPassageAloud) {
      ttsService.stop();
      setIsReadingPassageAloud(false);
      return;
    }
    listeningAudioService.pause();
    ttsService.speak(question.passage, save.teaching, save.audio.muted, (speaking) => {
      setIsReadingPassageAloud(speaking);
      setIsSpeaking(speaking);
    });
  }, [isReadingPassageAloud, question.passage, save.audio.muted, save.teaching]);

  // Stop active TTS cleanly if the user mutes audio mid-question so timer never stays paused
  useEffect(() => {
    if (save.audio.muted) {
      ttsService.stop();
      setIsSpeaking(false);
      setIsReadingPassageAloud(false);
    }
  }, [save.audio.muted]);

  // Auto-read question (TTS) or auto-play new Listening track when entering QUESTION phase
  useEffect(() => {
    if (phase !== 'QUESTION') {
      ttsService.stop();
      setIsReadingPassageAloud(false);
      return;
    }

    if (!hasListening) {
      autoPlayedTrackKeyRef.current = '';
    }

    const autoReadKey = `${questionAnimKey}::${question.id}`;
    if (
      save.teaching.ttsAutoRead &&
      !save.audio.muted &&
      lastAutoReadKeyRef.current !== autoReadKey
    ) {
      lastAutoReadKeyRef.current = autoReadKey;
      if (hasListening) {
        const trackKey = `${(question.audioUrl || '').trim()}::${(question.transcript || '').trim()}`;
        listeningAudioService.prepareTrack(
          question.audioUrl,
          question.transcript,
          save.teaching,
          save.audio.muted
        );
        if (autoPlayedTrackKeyRef.current !== trackKey) {
          autoPlayedTrackKeyRef.current = trackKey;
          void listeningAudioService.play();
        }
      } else {
        setIsReadingPassageAloud(false);
        ttsService.speak(question.question, save.teaching, save.audio.muted, setIsSpeaking);
      }
    }
  }, [
    hasListening,
    phase,
    question.audioUrl,
    question.id,
    question.question,
    question.transcript,
    questionAnimKey,
    save.audio.muted,
    save.teaching,
  ]);

  // Quick 1-click Auto-Read toggle right on the Battle Stage header
  const handleQuickToggleAutoRead = useCallback(() => {
    const nextEnabled = !save.teaching.ttsAutoRead;
    audioEngine.playSfx('click');
    onToggleAutoRead();

    if (!nextEnabled) {
      ttsService.stop();
      setIsSpeaking(false);
      setIsReadingPassageAloud(false);
      if (
        hasListening &&
        (listeningState.status === 'playing' || listeningState.status === 'loading')
      ) {
        listeningAudioService.pause();
      }
      return;
    }

    if (phase === 'QUESTION' && !save.audio.muted) {
      lastAutoReadKeyRef.current = `${questionAnimKey}::${question.id}`;
      if (hasListening) {
        const trackKey = `${(question.audioUrl || '').trim()}::${(question.transcript || '').trim()}`;
        autoPlayedTrackKeyRef.current = trackKey;
        listeningAudioService.prepareTrack(
          question.audioUrl,
          question.transcript,
          save.teaching,
          save.audio.muted
        );
        void listeningAudioService.play();
      } else {
        setIsReadingPassageAloud(false);
        ttsService.speak(question.question, save.teaching, save.audio.muted, setIsSpeaking);
      }
    }
  }, [
    hasListening,
    listeningState.status,
    onToggleAutoRead,
    phase,
    question.audioUrl,
    question.id,
    question.question,
    question.transcript,
    questionAnimKey,
    save.audio.muted,
    save.teaching,
  ]);

  // Stop speech & listening audio + restore BGM when leaving Battle screen
  useEffect(() => {
    return () => {
      ttsService.stop();
      listeningAudioService.stop();
      audioEngine.setBgmDucked(false, 150);
    };
  }, []);

  // Start a brand-new Monster Encounter
  const startEncounter = useCallback((forceRestart = false) => {
    clearScheduledTimers();
    ttsService.stop();
    setIsReadingPassageAloud(false);
    setPassageZoomOpen(false);
    setTranscriptOpen(false);

    const totalOrbsLeft =
      save.inventory.orbs + save.inventory.great_orb + save.inventory.master_orb;
    if (!forceRestart && mode === 'solo' && (totalOrbsLeft <= 0 || save.hearts <= 0)) {
      listeningAudioService.stop();
      setPhase('OUT_OF_RESOURCES');
      return;
    }

    const rolled = questionDeck.rollMonster(regionId);
    const drawn = questionDeck.drawQuestion(
      activeQuestionPool,
      rolled.rarity,
      save.teaching.questionOrder,
      activeTestKey
    );
    const limit = configuredLimit > 0 ? configuredLimit : 25;

    const nextHasPassage = Boolean(drawn.question.passage?.trim());
    const shouldPauseForReading =
      nextHasPassage &&
      configuredLimit > 0 &&
      (!drawn.groupPosition || drawn.groupPosition === 1);

    setMonster(rolled);
    setQuestion(drawn.question);
    setQuestionIndexDisplay(drawn.displayIndex);
    setTotalQuestionsInTest(drawn.totalInTest);
    setGroupMeta({
      position: drawn.groupPosition,
      total: drawn.groupTotal,
      kind: drawn.groupKind,
    });
    setReadingPrepPaused(shouldPauseForReading);
    setEncounterAnimKey((k) => k + 1);
    setQuestionAnimKey((k) => k + 1);
    setHoveredOptionIdx(null);
    setFloatingRewards([]);
    setBossLandingThud(false);
    setHintLensActive(false);
    setExplainOpenedFromCapture(false);
    // Reset Pokeball tier cleanly to basic (or first available orb in solo mode)
    const defaultTier: CaptureOrbTier =
      mode === 'solo' && save.inventory.orbs <= 0
        ? save.inventory.great_orb > 0
          ? 'great'
          : save.inventory.master_orb > 0
            ? 'master'
            : 'basic'
        : 'basic';
    setActiveOrbTier(defaultTier);
    onQuestionDrawn();
    // In Sudden Death mode, every encounter is a decisive 1-hit capture!
    const isSuddenDeath = mode === 'party' && Boolean(partyMatchRef.current?.suddenDeath);
    setShieldsLeft(isSuddenDeath ? 0 : rolled.shieldLayers);
    setTimeLeft(limit);
    setMaxTime(limit);
    setFrozenUntil(0);
    setStasisActive(false);
    setEliminatedIndices([]);
    setSelectedIndex(null);
    setWasTimeout(false);
    setStasisTriggeredNotice(false);
    setPhase('ENCOUNTER');

    audioEngine.playBgm(REGION_MAP[rolled.regionId].bgmTrack);
    audioEngine.playSfx('encounter');

    if (rolled.rarity === 'legendary') {
      // Heavy Boss landing camera thud synced with bossDropIn impact frame
      schedule(() => {
        setBossLandingThud(true);
      }, 280);
      schedule(() => {
        setBossLandingThud(false);
      }, 680);
      schedule(() => {
        setPhase('BOSS_CUTIN');
        audioEngine.playSfx('boss_cutin');
      }, 680);
      schedule(() => {
        setPhase('QUESTION');
      }, 1920);
    } else {
      schedule(() => {
        setPhase('QUESTION');
      }, 800);
    }
  }, [
    activeQuestionPool,
    activeTestKey,
    clearScheduledTimers,
    configuredLimit,
    mode,
    onQuestionDrawn,
    regionId,
    save.hearts,
    save.inventory.great_orb,
    save.inventory.master_orb,
    save.inventory.orbs,
    save.teaching.questionOrder,
    schedule,
  ]);

  // Trigger initial encounter & immediately warm all sprites/cut-in for this battle region
  useEffect(() => {
    imagePreloader.preloadRegion(regionId);
    startEncounter();
    return () => clearScheduledTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Restart current active test immediately from Question 1 (and reset Party match if in 2-team mode)
  const handleRestartFromFirstQuestion = useCallback(() => {
    audioEngine.playSfx('click');
    listeningAudioService.stop();
    autoPlayedTrackKeyRef.current = '';
    lastAutoReadKeyRef.current = '';
    questionDeck.resetHistory(activeTestKey);
    onRestartTestFromStart();
    setSoloCombo(0);
    setSoloScore(0);
    setItemCutInText(null);
    startEncounter(true);
  }, [activeTestKey, onRestartTestFromStart, startEncounter]);

  // Load follow-up question for same monster (after Boss Shield Break or Stasis Net save)
  const loadNextQuestionForSameMonster = useCallback(
    (keepStasis = false) => {
      ttsService.stop();
      setIsReadingPassageAloud(false);
      setPassageZoomOpen(false);
      setTranscriptOpen(false);

      const drawn = questionDeck.drawQuestion(
        activeQuestionPool,
        monster.rarity,
        save.teaching.questionOrder,
        activeTestKey
      );
      const limit = configuredLimit > 0 ? configuredLimit : 25;
      const nextHasPassage = Boolean(drawn.question.passage?.trim());
      const shouldPauseForReading =
        nextHasPassage &&
        configuredLimit > 0 &&
        (!drawn.groupPosition || drawn.groupPosition === 1);

      setQuestion(drawn.question);
      setQuestionIndexDisplay(drawn.displayIndex);
      setTotalQuestionsInTest(drawn.totalInTest);
      setGroupMeta({
        position: drawn.groupPosition,
        total: drawn.groupTotal,
        kind: drawn.groupKind,
      });
      setReadingPrepPaused(shouldPauseForReading);
      setQuestionAnimKey((k) => k + 1);
      setHoveredOptionIdx(null);
      setHintLensActive(false);
      setExplainOpenedFromCapture(false);
      onQuestionDrawn();
      setTimeLeft(limit);
      setMaxTime(limit);
      setFrozenUntil(0);
      if (!keepStasis) setStasisActive(false);
      setEliminatedIndices([]);
      setSelectedIndex(null);
      setWasTimeout(false);
      setStasisTriggeredNotice(false);
      setPhase('QUESTION');
    },
    [
      activeQuestionPool,
      activeTestKey,
      configuredLimit,
      monster.rarity,
      onQuestionDrawn,
      save.teaching.questionOrder,
    ]
  );

  // Advance Party Turn or Next Solo Encounter
  const advanceAfterEncounter = useCallback(() => {
    clearScheduledTimers();
    ttsService.stop();
    if (mode === 'party' && partyMatchRef.current) {
      const current = partyMatchRef.current;
      // Sudden Death Victory immediately ends match!
      if (current.suddenDeath && current.suddenDeathWinnerId) {
        onFinishPartyMatch(current);
        return;
      }
      if (!current.suddenDeath && current.currentRound >= current.config.totalRounds) {
        onFinishPartyMatch(current);
        return;
      }
      const nextMatch: PartyMatchState = {
        ...current,
        currentRound: current.suddenDeath ? current.currentRound : current.currentRound + 1,
        activeTeamIndex: current.activeTeamIndex === 0 ? 1 : 0,
      };
      partyMatchRef.current = nextMatch;
      onUpdatePartyMatch(nextMatch);
      startEncounter();
      return;
    }

    if (stasisTriggeredNotice) {
      loadNextQuestionForSameMonster(false);
      return;
    }

    startEncounter();
  }, [
    clearScheduledTimers,
    loadNextQuestionForSameMonster,
    mode,
    onFinishPartyMatch,
    onUpdatePartyMatch,
    stasisTriggeredNotice,
    startEncounter,
  ]);

  // Wrong Answer / Timeout Fail Sequence
  const triggerFailSequence = useCallback(
    (timedOut: boolean) => {
      clearScheduledTimers();
      ttsService.stop();
      listeningAudioService.pause();
      setIsReadingPassageAloud(false);
      setPassageZoomOpen(false);
      setReadingPrepPaused(false);
      setWasTimeout(timedOut);
      setPhase('ANSWER_WRONG');
      audioEngine.playSfx('fail');

      const penaltyBreakdown = calculateWrongPenalty(save.teaching.wrongAnswerPenalty);
      const penaltyAmount = penaltyBreakdown ? Math.abs(penaltyBreakdown.totalPoints) : 0;
      const protectedCombo = comboShieldArmed;
      if (protectedCombo) {
        setComboShieldArmed(false);
        onShowToast?.('ok', '🛡️ Khiên Bảo Vệ Combo đã giữ nguyên chuỗi Combo của bạn!');
      }

      if (mode === 'solo') {
        if (!protectedCombo) {
          setSoloCombo(0);
        }
        if (penaltyAmount > 0) {
          setSoloScore((prev) => Math.max(0, prev - penaltyAmount));
        }
        onConsumeOrb(activeOrbTier);
        onConsumeHeart();
        onRecordAnswerStat(false, protectedCombo ? soloCombo : 0);
      } else if (partyMatchRef.current) {
        const cur = partyMatchRef.current;
        const teams: PartyMatchState['teams'] = [
          { ...cur.teams[0] },
          { ...cur.teams[1] },
        ];
        const activeTeam = teams[cur.activeTeamIndex];
        if (!protectedCombo) {
          activeTeam.combo = 0;
          activeTeam.streak = 0;
        }
        activeTeam.totalTurns = (activeTeam.totalTurns ?? 0) + 1;
        if (penaltyAmount > 0) {
          activeTeam.score = Math.max(0, activeTeam.score - penaltyAmount);
        }
        const nextMatch: PartyMatchState = { ...cur, teams };
        partyMatchRef.current = nextMatch;
        onUpdatePartyMatch(nextMatch);
      }

      if (penaltyBreakdown) {
        showScoreBreakdown(penaltyBreakdown, '#fb7185');
      }

      const savedByStasis = stasisActive;
      if (savedByStasis) {
        setStasisTriggeredNotice(true);
        setStasisActive(false);
      }

      schedule(() => {
        setPhase('ORB_SHATTER');
      }, 420);

      if (!savedByStasis) {
        schedule(() => {
          setPhase('MONSTER_ESCAPE');
        }, 900);
        schedule(() => {
          setExplainCountdown(3);
          setExplainOpenedFromCapture(false);
          setPhase('EXPLAIN');
        }, 1680);
      } else {
        schedule(() => {
          setExplainCountdown(3);
          setExplainOpenedFromCapture(false);
          setPhase('EXPLAIN');
        }, 950);
      }
    },
    [
      activeOrbTier,
      clearScheduledTimers,
      comboShieldArmed,
      mode,
      onConsumeHeart,
      onConsumeOrb,
      onRecordAnswerStat,
      onShowToast,
      onUpdatePartyMatch,
      save.teaching.wrongAnswerPenalty,
      schedule,
      showScoreBreakdown,
      soloCombo,
      stasisActive,
    ]
  );

  // Countdown Timer Loop during QUESTION phase (pauses during TTS question reading, Listening playback/loading, Reading prep pause, or Time Crystal)
  useEffect(() => {
    if (phase !== 'QUESTION' || isUnlimitedTime) return;
    lastUrgentSecRef.current = -1;

    const interval = window.setInterval(() => {
      if (
        Date.now() < frozenUntil ||
        isListeningBusy ||
        isTtsReadingQuestion ||
        readingPrepPaused
      ) {
        return;
      }
      setTimeLeft((prev) => (prev <= 0 ? 0 : Math.max(0, +(prev - 0.1).toFixed(1))));
    }, 100);

    return () => window.clearInterval(interval);
  }, [
    frozenUntil,
    isListeningBusy,
    isTtsReadingQuestion,
    isUnlimitedTime,
    phase,
    readingPrepPaused,
  ]);

  // Urgent tick SFX & Timeout side-effect handled cleanly outside setState updater
  useEffect(() => {
    if (phase !== 'QUESTION' || isUnlimitedTime) return;
    if (timeLeft <= 0) {
      triggerFailSequence(true);
      return;
    }
    const sec = Math.ceil(timeLeft);
    if (sec <= 5 && sec > 0 && sec !== lastUrgentSecRef.current) {
      lastUrgentSecRef.current = sec;
      audioEngine.playSfx('tick');
    }
  }, [isUnlimitedTime, phase, timeLeft, triggerFailSequence]);

  // Explanation Card Auto-Advance ONLY when Teacher Pause Mode is OFF and not opened manually from Capture Success
  useEffect(() => {
    if (phase !== 'EXPLAIN') return;
    if (save.teaching.teacherPauseMode || explainOpenedFromCapture) return; // Giáo viên bấm Space/Enter thủ công

    const id = window.setInterval(() => {
      setExplainCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [explainOpenedFromCapture, phase, save.teaching.teacherPauseMode]);

  // Advance after EXPLAIN countdown hits 0 cleanly outside setState updater
  useEffect(() => {
    if (phase !== 'EXPLAIN' || save.teaching.teacherPauseMode || explainOpenedFromCapture) return;
    if (explainCountdown <= 0) {
      advanceAfterEncounter();
    }
  }, [
    advanceAfterEncounter,
    explainCountdown,
    explainOpenedFromCapture,
    phase,
    save.teaching.teacherPauseMode,
  ]);

  // Handle Answer Selection
  const handleSelectAnswer = useCallback(
    (idx: 0 | 1 | 2 | 3) => {
      if (phase !== 'QUESTION') return;
      if (eliminatedIndices.includes(idx)) return;

      clearScheduledTimers();
      ttsService.stop();
      listeningAudioService.pause();
      setIsReadingPassageAloud(false);
      setPassageZoomOpen(false);
      setReadingPrepPaused(false);
      setSelectedIndex(idx);
      const isCorrect = idx === question.correctIndex;

      if (!isCorrect) {
        triggerFailSequence(false);
        return;
      }

      // CORRECT ANSWER!
      audioEngine.playSfx('correct');

      const applyScoreModifiers = (
        baseBreakdown: ScoreBreakdown,
        orbBonus: number,
        orbBonusLabel: string | null,
        doubled: boolean
      ): ScoreBreakdown => {
        const chips = [...baseBreakdown.chips];
        let total = baseBreakdown.totalPoints;
        if (orbBonus > 0 && orbBonusLabel) {
          total += orbBonus;
          chips.push({ label: orbBonusLabel, points: orbBonus, tone: 'combo' });
        }
        if (doubled) {
          chips.push({ label: '×2 Bùa Nhân Đôi', points: total, tone: 'combo' });
          total *= 2;
        }
        return { ...baseBreakdown, totalPoints: total, chips };
      };

      const isDoubleScoreActive = doubleScoreArmed;
      if (isDoubleScoreActive) {
        setDoubleScoreArmed(false);
      }

      // Check Boss Energy Shields:
      // - Master Orb shatters ALL shields immediately and jumps straight to Capture!
      // - Great Orb breaks 2 shields at once!
      // - Basic Orb breaks 1 shield!
      const shieldDamage =
        activeOrbTier === 'master' ? shieldsLeft : activeOrbTier === 'great' ? 2 : 1;
      const shieldsAfterHit = Math.max(0, shieldsLeft - shieldDamage);

      if (shieldsLeft > 0 && shieldsAfterHit > 0) {
        setShieldsLeft(shieldsAfterHit);
        setPhase('SHIELD_BREAK');
        audioEngine.playSfx('shield_break');
        setComboPopKey((k) => k + 1);
        triggerHitStopJuice();

        let comboNow = 1;
        let activeAccent = '#fde047';
        let breakdown: ScoreBreakdown;

        if (mode === 'solo') {
          const nextCombo = soloCombo + 1;
          comboNow = nextCombo;
          const raw = calculateCorrectScore({
            rarity: monster.rarity,
            isShieldBreak: true,
            timeLeft,
            maxTime,
            isUnlimitedTime,
            nextStreak: nextCombo,
          });
          breakdown = applyScoreModifiers(
            raw,
            activeOrbTier === 'great' ? 50 : 0,
            activeOrbTier === 'great' ? '+50 Cầu Siêu Cấp' : null,
            isDoubleScoreActive
          );
          setSoloCombo(nextCombo);
          setSoloScore((prev) => prev + breakdown.totalPoints);
          onRecordAnswerStat(true, nextCombo);
        } else if (partyMatchRef.current) {
          const cur = partyMatchRef.current;
          const teams: PartyMatchState['teams'] = [
            { ...cur.teams[0] },
            { ...cur.teams[1] },
          ];
          const t = teams[cur.activeTeamIndex];
          const nextStreak = (t.streak ?? t.combo ?? 0) + 1;
          comboNow = nextStreak;
          const raw = calculateCorrectScore({
            rarity: monster.rarity,
            isShieldBreak: true,
            timeLeft,
            maxTime,
            isUnlimitedTime,
            nextStreak,
          });
          breakdown = applyScoreModifiers(
            raw,
            activeOrbTier === 'great' ? 50 : 0,
            activeOrbTier === 'great' ? '+50 Cầu Siêu Cấp' : null,
            isDoubleScoreActive
          );
          t.combo = nextStreak;
          t.streak = nextStreak;
          t.maxStreak = Math.max(t.maxStreak ?? 0, nextStreak);
          t.correctCount += 1;
          t.totalTurns = (t.totalTurns ?? 0) + 1;
          t.score += breakdown.totalPoints;
          activeAccent = getTeamMascot(t.mascotId).primaryColor;
          const nextMatch: PartyMatchState = { ...cur, teams };
          partyMatchRef.current = nextMatch;
          onUpdatePartyMatch(nextMatch);
        } else {
          breakdown = calculateCorrectScore({
            rarity: monster.rarity,
            isShieldBreak: true,
            timeLeft,
            maxTime,
            isUnlimitedTime,
            nextStreak: 1,
          });
        }

        showScoreBreakdown(breakdown, activeAccent);

        const shieldFloaters: Array<Omit<FloatingRewardItem, 'id'>> = [
          {
            text: activeOrbTier === 'great' ? 'PHÁ 2 KHIÊN!' : 'PHÁ KHIÊN!',
            tone: 'shield',
            offsetX: 0,
            delayMs: 0,
          },
        ];
        if (comboNow >= 2) {
          shieldFloaters.push({
            text: `COMBO x${comboNow}!`,
            tone: 'combo',
            offsetX: 96,
            delayMs: 110,
          });
        }
        pushFloatingRewards(shieldFloaters);

        schedule(() => {
          loadNextQuestionForSameMonster(true);
        }, 720);
        return;
      }

      if (shieldsLeft > 0) {
        setShieldsLeft(0);
        audioEngine.playSfx('shield_break');
      }

      // FINAL CORRECT -> LAUNCH 6-BEAT CAPTURE SEQUENCE!
      const isNewCatch = !save.captured[monster.id];
      let earnedGold = 0;
      let nextComboValue = 1;
      let activeAccent = '#fde047';
      let captureBreakdown: ScoreBreakdown;
      const orbCaptureBonus =
        activeOrbTier === 'master' ? 100 : activeOrbTier === 'great' ? 50 : 0;
      const orbCaptureLabel =
        activeOrbTier === 'master'
          ? '+100 Cầu Huyền Thoại'
          : activeOrbTier === 'great'
            ? '+50 Cầu Siêu Cấp'
            : null;

      if (mode === 'solo') {
        const nextCombo = soloCombo + 1;
        nextComboValue = nextCombo;
        const raw = calculateCorrectScore({
          rarity: monster.rarity,
          isShieldBreak: false,
          timeLeft,
          maxTime,
          isUnlimitedTime,
          nextStreak: nextCombo,
        });
        captureBreakdown = applyScoreModifiers(
          raw,
          orbCaptureBonus,
          orbCaptureLabel,
          isDoubleScoreActive
        );
        setSoloCombo(nextCombo);
        setSoloScore((prev) => prev + captureBreakdown.totalPoints);
        const comboMult = 1 + Math.min(1.5, (nextCombo - 1) * 0.2);
        const rarityMult = monster.rarity === 'rare' ? 2 : 1;
        earnedGold = Math.round(monster.goldReward * rarityMult * comboMult);
        onConsumeOrb(activeOrbTier);
        onRecordCapture(monster, earnedGold, captureBreakdown.totalPoints, nextCombo);
        onRecordAnswerStat(true, nextCombo);
      } else if (partyMatchRef.current) {
        if (activeOrbTier === 'great' || activeOrbTier === 'master') {
          setPartyUsedOrbs((prev) => ({
            ...prev,
            [activeOrbTier]: true,
          }));
        }
        const cur = partyMatchRef.current;
        const teams: PartyMatchState['teams'] = [
          { ...cur.teams[0] },
          { ...cur.teams[1] },
        ];
        const t = teams[cur.activeTeamIndex];
        const nextStreak = (t.streak ?? t.combo ?? 0) + 1;
        nextComboValue = nextStreak;
        const raw = calculateCorrectScore({
          rarity: monster.rarity,
          isShieldBreak: false,
          timeLeft,
          maxTime,
          isUnlimitedTime,
          nextStreak,
        });
        captureBreakdown = applyScoreModifiers(
          raw,
          orbCaptureBonus,
          orbCaptureLabel,
          isDoubleScoreActive
        );
        t.combo = nextStreak;
        t.streak = nextStreak;
        t.maxStreak = Math.max(t.maxStreak ?? 0, nextStreak);
        t.correctCount += 1;
        t.totalTurns = (t.totalTurns ?? 0) + 1;
        t.capturedCount += 1;
        t.capturedMonsters = [...(t.capturedMonsters ?? []), monster.id];
        t.score += captureBreakdown.totalPoints;
        activeAccent = getTeamMascot(t.mascotId).primaryColor;

        const nextMatch: PartyMatchState = {
          ...cur,
          teams,
          ...(cur.suddenDeath
            ? {
                suddenDeathWinnerId: t.id,
                tieBreakReason: `Chiến thắng Câu Hỏi Phụ Quyết Định (Sudden Death)!`,
              }
            : {}),
        };
        partyMatchRef.current = nextMatch;
        onUpdatePartyMatch(nextMatch);
      } else {
        captureBreakdown = calculateCorrectScore({
          rarity: monster.rarity,
          isShieldBreak: false,
          timeLeft,
          maxTime,
          isUnlimitedTime,
          nextStreak: 1,
        });
      }

      const earnedScore = captureBreakdown.totalPoints;
      setComboPopKey((k) => k + 1);
      if (nextComboValue >= 3 || shieldsLeft > 0) {
        triggerHitStopJuice();
      }
      setLastReward({
        gold: earnedGold,
        score: earnedScore,
        isNew: isNewCatch,
        breakdown: captureBreakdown,
      });

      // Immediately launch 1.6s Curved Score Breakdown flying from monster toward Active Team HUD!
      showScoreBreakdown(captureBreakdown, activeAccent);

      // Beat 1: Answer Emerald Glow + Orb 140ms Anticipation Pullback
      setPhase('ANSWER_RIGHT');
      // Beat 2: Parabolic Orb Throw + Motion Trail Ghosts
      schedule(() => {
        setPhase('THROW_ARC');
        audioEngine.playSfx('throw');
      }, 310);
      // Beat 3: ~80ms High-Contrast Impact Frame + Hit-Stop Ring
      schedule(() => {
        setPhase('IMPACT');
        audioEngine.playSfx('impact');
      }, 850);
      // Beat 4: Beam Absorption + Stage Zoom 1.15x
      schedule(() => {
        setPhase('ABSORB_ZOOM');
      }, 945);
      // Beat 5: 3 Dramatic Orb Shakes with Distinct Suspense Pauses (~380ms & ~420ms gaps)
      schedule(() => {
        setPhase('SHAKE_1');
        audioEngine.playSfx('shake', 0);
      }, 1480);
      schedule(() => {
        setPhase('SHAKE_2');
        audioEngine.playSfx('shake', 1);
      }, 2240);
      schedule(() => {
        setPhase('SHAKE_3');
        audioEngine.playSfx('shake', 2);
      }, 3040);
      // Beat 6: Lock Click Joy Pop + Staggered Fireworks + Floating Elastic Rewards + Victory Banner!
      schedule(() => {
        setPhase('CAPTURE_SUCCESS');
        audioEngine.playSfx('capture_success');

        const rewardFloaters: Array<Omit<FloatingRewardItem, 'id'>> =
          mode === 'solo'
            ? [
                { text: `+${earnedGold}G`, tone: 'gold', offsetX: -72, delayMs: 0 },
                { text: `+${earnedScore} ĐIỂM`, tone: 'score', offsetX: 84, delayMs: 90 },
              ]
            : [{ text: `+${earnedScore} ĐIỂM`, tone: 'gold', offsetX: 0, delayMs: 0 }];

        if (nextComboValue >= 2) {
          rewardFloaters.push({
            text: `x${nextComboValue} COMBO!`,
            tone: 'combo',
            offsetX: 0,
            delayMs: 170,
          });
        }
        pushFloatingRewards(rewardFloaters);
      }, 3720);
    },
    [
      activeOrbTier,
      clearScheduledTimers,
      doubleScoreArmed,
      eliminatedIndices,
      isUnlimitedTime,
      loadNextQuestionForSameMonster,
      maxTime,
      mode,
      monster,
      onConsumeOrb,
      onRecordAnswerStat,
      onRecordCapture,
      onUpdatePartyMatch,
      phase,
      pushFloatingRewards,
      question.correctIndex,
      save.captured,
      schedule,
      shieldsLeft,
      showScoreBreakdown,
      soloCombo,
      timeLeft,
      triggerFailSequence,
      triggerHitStopJuice,
    ]
  );

  // Select Active Pokeball Tier [Q] Basic, [W] Great, [E] Master
  const handleSelectOrbTier = useCallback(
    (tier: CaptureOrbTier) => {
      if (phase !== 'QUESTION') return;
      if (tier === 'basic') {
        if (mode === 'solo' && save.inventory.orbs <= 0) {
          audioEngine.playSfx('fail');
          return;
        }
        audioEngine.playSfx('click');
        setActiveOrbTier('basic');
        return;
      }
      if (tier === 'great') {
        if (mode === 'solo' ? save.inventory.great_orb <= 0 : partyUsedOrbs.great) {
          audioEngine.playSfx('fail');
          return;
        }
        audioEngine.playSfx('item_use');
        setActiveOrbTier('great');
        setItemCutInText('CẦU SIÊU CẤP — +50 ĐIỂM & PHÁ 2 LỚP KHIÊN BOSS!');
        schedule(() => setItemCutInText(null), 650);
        return;
      }
      if (tier === 'master') {
        if (mode === 'solo' ? save.inventory.master_orb <= 0 : partyUsedOrbs.master) {
          audioEngine.playSfx('fail');
          return;
        }
        audioEngine.playSfx('item_use');
        setActiveOrbTier('master');
        setItemCutInText('CẦU HUYỀN THOẠI — PHÁ TAN MỌI KHIÊN & BẮT 100%!');
        schedule(() => setItemCutInText(null), 700);
      }
    },
    [
      mode,
      partyUsedOrbs.great,
      partyUsedOrbs.master,
      phase,
      save.inventory.great_orb,
      save.inventory.master_orb,
      save.inventory.orbs,
      schedule,
    ]
  );

  // Tactical Support Items [Z] 50/50, [X] Time Freeze +20s, [G] Hint Lens, [V] Combo Shield, [N] ×2 Score
  const handleUseItem = useCallback(
    (item: Exclude<ShopItemId, 'orb' | 'great_orb' | 'master_orb'>) => {
      if (phase !== 'QUESTION') return;

      if (item === 'fifty_fifty' && eliminatedIndices.length > 0) return;
      if (item === 'time_crystal' && isUnlimitedTime) return;
      if (item === 'hint_lens' && hintLensActive) return;
      if (item === 'combo_shield' && comboShieldArmed) return;
      if (item === 'double_score' && doubleScoreArmed) return;
      if (item === 'stasis_net' && stasisActive) return;

      if (mode === 'solo') {
        const ok = onConsumeSupportItem(item);
        if (!ok) {
          audioEngine.playSfx('fail');
          return;
        }
      }

      audioEngine.playSfx('item_use');

      const labelMap: Record<Exclude<ShopItemId, 'orb' | 'great_orb' | 'master_orb'>, string> = {
        fifty_fifty: 'TRỢ GIÚP 50/50 — CHÉM LOẠI 2 ĐÁP ÁN SAI!',
        time_crystal: 'ĐỒNG HỒ NGƯNG ĐỌNG — +20 GIÂY & ĐÓNG BĂNG 5 GIÂY!',
        hint_lens: 'LĂNG KÍNH GỢI Ý — SOI SÁNG TỪ KHÓA NGỮ PHÁP!',
        combo_shield: 'KHIÊN BẢO VỆ COMBO — KÍCH HOẠT!',
        double_score: 'BÙA NHÂN ĐÔI ĐIỂM (×2) — SẴN SÀNG BÙNG NỔ!',
        stasis_net: 'LƯỚI GIỮ CHÂN — KHÓA NĂNG LƯỢNG TINH LINH!',
      };

      setItemCutInText(labelMap[item]);
      schedule(() => setItemCutInText(null), 620);

      if (item === 'fifty_fifty') {
        const wrongIndices = [0, 1, 2, 3].filter((i) => i !== question.correctIndex);
        const shuffled = wrongIndices.sort(() => Math.random() - 0.5).slice(0, 2);
        setShowSlashFx(true);
        schedule(() => setShowSlashFx(false), 450);
        setEliminatedIndices(shuffled);
      } else if (item === 'time_crystal') {
        setTimeLeft((t) => t + 20);
        setMaxTime((m) => Math.max(m, timeLeft + 20));
        setFrozenUntil(Date.now() + 5000);
      } else if (item === 'hint_lens') {
        setHintLensActive(true);
      } else if (item === 'combo_shield') {
        setComboShieldArmed(true);
      } else if (item === 'double_score') {
        setDoubleScoreArmed(true);
      } else if (item === 'stasis_net') {
        setStasisActive(true);
      }
    },
    [
      comboShieldArmed,
      doubleScoreArmed,
      eliminatedIndices.length,
      hintLensActive,
      isUnlimitedTime,
      mode,
      onConsumeSupportItem,
      phase,
      question.correctIndex,
      schedule,
      stasisActive,
      timeLeft,
    ]
  );

  const handleConfirmContinue = useCallback(() => {
    if (phase === 'QUESTION' && readingPrepPaused) {
      audioEngine.playSfx('click');
      setReadingPrepPaused(false);
      return;
    }
    if (phase === 'CAPTURE_SUCCESS' || phase === 'EXPLAIN') {
      audioEngine.playSfx('click');
      advanceAfterEncounter();
    }
  }, [advanceAfterEncounter, phase, readingPrepPaused]);

  const handleTogglePassageZoom = useCallback(() => {
    if (!hasPassage) return;
    audioEngine.playSfx('click');
    setPassageZoomOpen((v) => !v);
  }, [hasPassage]);

  const handleToggleTranscript = useCallback(() => {
    if (!hasTranscript) return;
    audioEngine.playSfx('click');
    setTranscriptOpen((v) => !v);
  }, [hasTranscript]);

  const handleEscape = useCallback((): boolean => {
    if (passageZoomOpen) {
      setPassageZoomOpen(false);
      return true;
    }
    if (transcriptOpen) {
      setTranscriptOpen(false);
      return true;
    }
    return false;
  }, [passageZoomOpen, transcriptOpen]);

  // Register controls for global Keyboard + Gamepad router
  useEffect(() => {
    registerBattleController({
      selectAnswer: handleSelectAnswer,
      selectOrbTier: handleSelectOrbTier,
      useItem: handleUseItem,
      confirmContinue: handleConfirmContinue,
      readQuestion: handleReadQuestion,
      togglePassageZoom: handleTogglePassageZoom,
      toggleTranscript: handleToggleTranscript,
      teacherAdjustTeamScore: handleTeacherAdjustTeamScore,
      handleEscape,
    });
    return () => registerBattleController(null);
  }, [
    handleConfirmContinue,
    handleEscape,
    handleReadQuestion,
    handleSelectAnswer,
    handleSelectOrbTier,
    handleTeacherAdjustTeamScore,
    handleTogglePassageZoom,
    handleToggleTranscript,
    handleUseItem,
    registerBattleController,
  ]);

  const isStageZoomed =
    phase === 'ABSORB_ZOOM' ||
    phase === 'SHAKE_1' ||
    phase === 'SHAKE_2' ||
    phase === 'SHAKE_3' ||
    phase === 'CAPTURE_SUCCESS';

  const isOrbCentered =
    phase === 'IMPACT' ||
    phase === 'ABSORB_ZOOM' ||
    phase === 'SHAKE_1' ||
    phase === 'SHAKE_2' ||
    phase === 'SHAKE_3' ||
    phase === 'CAPTURE_SUCCESS' ||
    phase === 'ORB_SHATTER';

  const isMonsterHidden =
    phase === 'SHAKE_1' ||
    phase === 'SHAKE_2' ||
    phase === 'SHAKE_3' ||
    phase === 'CAPTURE_SUCCESS' ||
    (phase === 'EXPLAIN' && !stasisTriggeredNotice);

  const currentComboDisplay =
    mode === 'solo'
      ? soloCombo
      : partyMatch
        ? partyMatch.teams[partyMatch.activeTeamIndex].combo
        : 0;

  // Smart Auto-Scale & Adaptive Answer Layout (0% clipping; >= 42 chars or multiline -> 1-column 4 full-width bars!)
  const maxOptionLength = Math.max(...options.map((o) => o.trim().length));
  const { questionClass: smartQuestionFontClass, optionClass: smartOptionFontClass } =
    getSmartFontSizes(question.question, maxOptionLength);
  const isSingleColumnAnswers = options.some(
    (o) => o.trim().length >= 42 || o.includes('\n')
  );
  const isLongQuestionLayout =
    isSingleColumnAnswers ||
    question.question.length > 115 ||
    question.question.includes('=>') ||
    question.question.includes('⇒');

  const monsterHoverTiltDeg =
    phase === 'QUESTION' && hoveredOptionIdx !== null
      ? isSingleColumnAnswers
        ? hoveredOptionIdx < 2
          ? -1.8
          : 1.8
        : hoveredOptionIdx % 2 === 0
          ? -2.2
          : 2.2
      : 0;

  const monsterAnimClass =
    phase === 'ENCOUNTER'
      ? monster.rarity === 'legendary'
        ? 'animate-boss-drop'
        : 'animate-monster-drop'
      : phase === 'SHIELD_BREAK' || phase === 'IMPACT'
        ? 'animate-monster-recoil'
        : phase === 'ABSORB_ZOOM'
          ? 'animate-absorb-beam'
          : phase === 'MONSTER_ESCAPE'
            ? 'animate-monster-escape'
            : monster.rarity === 'legendary'
              ? 'animate-idle-boss'
              : monster.rarity === 'rare'
                ? 'animate-idle-rare'
                : 'animate-idle-common';

  // Floating Monster Nameplate Border by Rarity (Silver Common / Gold Rare / Fiery Crimson-Purple Boss)
  const monsterNameplateClass =
    monster.rarity === 'legendary'
      ? 'border-2 border-fuchsia-400 bg-gradient-to-r from-rose-950/92 via-fuchsia-950/92 to-amber-950/90 shadow-[0_0_26px_rgba(217,70,239,0.55),inset_0_1px_0_rgba(254,240,138,0.45)]'
      : monster.rarity === 'rare'
        ? 'border-2 border-amber-300 bg-gradient-to-r from-slate-950/92 via-amber-950/85 to-slate-950/92 shadow-[0_0_22px_rgba(250,204,21,0.45),inset_0_1px_0_rgba(254,240,138,0.4)]'
        : 'border-2 border-slate-300/80 bg-slate-950/90 shadow-[0_0_16px_rgba(203,213,225,0.28),inset_0_1px_0_rgba(255,255,255,0.3)]';

  const activePartyTeam =
    mode === 'party' && partyMatch
      ? partyMatch.teams[partyMatch.activeTeamIndex]
      : null;
  const activePartyMascot = activePartyTeam
    ? getTeamMascot(activePartyTeam.mascotId)
    : null;
  const monsterCounterElement: ElementType = PRIMARY_COUNTER_ELEMENT[monster.element];
  const partyMascotElement: ElementType | null = activePartyMascot
    ? MASCOT_ELEMENT_MAP[activePartyMascot.id] ?? null
    : null;
  const activeAttackElement: ElementType =
    mode === 'solo'
      ? monsterCounterElement
      : partyMascotElement && isElementCounter(partyMascotElement, monster.element)
        ? partyMascotElement
        : currentComboDisplay >= 2 || phase === 'SHIELD_BREAK'
          ? monsterCounterElement
          : partyMascotElement ?? monsterCounterElement;
  const elementCounterInfo = getElementCounterInfo(activeAttackElement, monster.element);
  const monsterCounterMeta = ELEMENT_META[monsterCounterElement];
  const isLeftPedestalCelebrating =
    phase === 'ANSWER_RIGHT' || phase === 'SHIELD_BREAK' || phase === 'CAPTURE_SUCCESS';
  const isLeftPedestalDazed = phase === 'ANSWER_WRONG' || phase === 'ORB_SHATTER';

  return (
    <div
      className={`h-screen w-screen overflow-hidden ${
        phase === 'ANSWER_WRONG'
          ? 'animate-camera-shake'
          : comboShake
            ? 'animate-combo-shake'
            : bossLandingThud
              ? 'animate-camera-thud'
              : ''
      }`}
    >
      <StageBackdrop bgKey={activeRegionInfo.bgKey}>
        {/* Full-screen 60fps Anime VFX Layer */}
        <BattleVfxLayer
          phase={phase}
          monster={monster}
          attackElement={activeAttackElement}
          isCounterAttack={elementCounterInfo.isCounter}
          counterMatchupLabel={elementCounterInfo.matchupLabel}
          hasPassage={hasPassage}
          urgent={isUrgent}
          itemCutInText={itemCutInText}
          showSlashFx={showSlashFx}
          hitStopKey={hitStopKey}
          floatingRewards={floatingRewards}
          scoreBreakdown={scoreBreakdownPopup}
        />

        {/* 16:9 TV SAFE ZONE (24px margin) — 3-TIER HUD ARCHITECTURE */}
        <div className="tv-safe-zone relative z-20 flex h-full w-full flex-col justify-between gap-2">
          {/* ==================== TIER 1: TOP HUD BAR (~14% HEIGHT) ==================== */}
          <div className="relative z-30 shrink-0 flex items-center justify-between gap-2.5">
            {/* TOP-LEFT: Team Luminous Mascot Scoreboard (Party) OR Solo Trainer HUD */}
            {mode === 'solo' ? (
              <div className="anime-glass clip-angled-sm flex items-center gap-3 px-3.5 py-2 shrink-0">
                <TrainerAvatarSprite className="h-11 w-11 xl:h-12 xl:w-12 shrink-0 rounded-lg border border-sky-400/60" />
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-xs xl:text-sm font-bold text-white">
                    <span>{save.trainerName}</span>
                    <span aria-hidden="true" className="text-slate-500">·</span>
                    <span style={{ color: activeRegionInfo.accentColor }}>
                      {activeRegionInfo.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs xl:text-sm font-bold tabular-nums">
                    <span className="flex items-center gap-1 text-emerald-300" title="Điểm Trận Đấu">
                      <Trophy className="h-4 w-4 text-amber-300" />
                      <RollingNumber
                        value={soloScore}
                        className="font-display text-sm xl:text-base font-black text-white"
                      />
                      <span className="text-[11px] text-slate-300">đ</span>
                    </span>
                    <span className="flex items-center gap-1 text-rose-400" title="Tim / Mạng">
                      <Heart className="h-4 w-4 fill-rose-500 text-rose-400" />
                      <span>
                        {save.hearts}/{save.maxHearts}
                      </span>
                    </span>
                    <span className="flex items-center gap-1 text-amber-300" title="Vàng">
                      <Coins className="h-4 w-4" />
                      <span>{save.gold.toLocaleString('vi-VN')}</span>
                    </span>
                    <span
                      key={comboPopKey}
                      className={`flex items-center gap-1 transition-all ${
                        comboPopKey > 0 && currentComboDisplay > 0 ? 'animate-combo-pop' : ''
                      } ${
                        currentComboDisplay >= 3
                          ? 'text-orange-400 scale-110 drop-shadow-[0_0_12px_rgba(249,115,22,0.9)]'
                          : currentComboDisplay > 0
                            ? 'text-amber-300'
                            : 'text-slate-500'
                      }`}
                    >
                      <Flame
                        className={`h-4 w-4 ${
                          currentComboDisplay > 0 ? 'fill-orange-400' : ''
                        }`}
                      />
                      <span>x{currentComboDisplay}</span>
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              partyMatch && (
                <div className="flex flex-col gap-1 shrink-0">
                  <div className="flex items-center gap-2.5">
                    {partyMatch.teams.map((t, tIdx) => {
                      const teamIdx = tIdx as 0 | 1;
                      const isActiveTurn = partyMatch.activeTeamIndex === tIdx;
                      const mascot = getTeamMascot(t.mascotId);
                      const isCelebrating = isActiveTurn && isLeftPedestalCelebrating;
                      const isDazed = isActiveTurn && isLeftPedestalDazed;

                      return (
                        <div
                          key={t.id}
                          className={`group relative flex items-center gap-2 xl:gap-2.5 rounded-xl px-2.5 py-1.5 xl:px-3 xl:py-1.5 transition-all duration-400 backdrop-blur-md ${
                            isActiveTurn
                              ? `bg-gradient-to-br ${mascot.gradientClass} border-2 scale-100 opacity-100 z-10 ${
                                  isDazed ? 'animate-answer-headshake' : ''
                                }`
                              : 'bg-slate-950/75 border border-slate-700/65 scale-95 opacity-45 grayscale-[30%] hover:opacity-95 hover:grayscale-0'
                          }`}
                          style={
                            isActiveTurn
                              ? {
                                  borderColor: mascot.primaryColor,
                                  boxShadow: `0 0 26px ${mascot.glowRgba.replace('0.85', '0.62')}, inset 0 1px 0 rgba(255,255,255,0.28)`,
                                }
                              : undefined
                          }
                        >
                          {/* Turn-Switch Shockwave Ring on Active Card */}
                          {isActiveTurn && turnSwitchSeq > 0 && (
                            <div
                              key={`ring-${t.id}-${turnSwitchSeq}`}
                              className="animate-mascot-turn-ring pointer-events-none absolute -inset-1 rounded-xl border-2"
                              style={{ borderColor: mascot.primaryColor }}
                            />
                          )}

                          {/* Team Mascot (Active scaled 1.15x with Neon Halo!) */}
                          <div
                            key={isActiveTurn ? `pop-${t.id}-${turnSwitchSeq}` : `idle-${t.id}`}
                            className={`shrink-0 transition-transform duration-300 ${
                              isActiveTurn
                                ? 'animate-mascot-turn-pop scale-[1.15]'
                                : 'scale-95'
                            }`}
                          >
                            <TeamMascotArtwork
                              mascotId={mascot.id}
                              active={isActiveTurn}
                              dimmed={!isActiveTurn}
                              showAura={isActiveTurn}
                              showSparks={isActiveTurn}
                              celebrating={isCelebrating}
                              dazed={isDazed}
                              className="h-11 w-11 xl:h-13 xl:w-13"
                            />
                          </div>

                          {/* Team Status, Name, Rolling Score & Combo */}
                          <div className="min-w-0 space-y-0.5">
                            {isActiveTurn ? (
                              <div
                                className="flex items-center gap-1 text-[10px] xl:text-[11px] font-black uppercase tracking-wider animate-pulse whitespace-nowrap"
                                style={{ color: mascot.primaryColor }}
                              >
                                <Zap className="h-3 w-3 fill-current shrink-0" />
                                <span>LƯỢT {t.name}</span>
                              </div>
                            ) : (
                              <div className="text-[10px] font-semibold text-slate-400 whitespace-nowrap">
                                Đang chờ lượt...
                              </div>
                            )}

                            <div className="flex items-baseline gap-1.5">
                              <span
                                className={`font-display text-xs xl:text-sm font-black truncate max-w-[80px] xl:max-w-[104px] ${
                                  isActiveTurn ? 'text-white' : 'text-slate-300'
                                }`}
                              >
                                {t.name}
                              </span>
                              <RollingNumber
                                value={t.score}
                                className="font-display text-base xl:text-xl font-black text-white"
                              />
                            </div>

                            <div className="flex items-center gap-2 text-[10px] xl:text-[11px] font-bold tabular-nums">
                              <span className={isActiveTurn ? 'text-emerald-300' : 'text-slate-400'}>
                                {t.capturedCount} thú
                              </span>
                              {t.combo >= 2 && (
                                <span
                                  key={isActiveTurn ? comboPopKey : undefined}
                                  className={`flex items-center gap-0.5 text-amber-300 ${
                                    isActiveTurn ? 'animate-combo-pop' : ''
                                  }`}
                                >
                                  <Flame className="h-3 w-3 fill-orange-400 text-orange-400" />
                                  <span>x{t.combo}</span>
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Teacher Live Quick +50 / -50 Score Buttons (hover/focus or F1/F2) */}
                          <div className="absolute -bottom-3 right-1.5 z-30 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
                            <button
                              type="button"
                              onClick={() => handleTeacherAdjustTeamScore(teamIdx, 50)}
                              title={`Thưởng nóng +50 điểm cho ${t.name} (Phím F${t.id})`}
                              className="rounded bg-emerald-500 hover:bg-emerald-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950 shadow-md cursor-pointer border border-emerald-200"
                            >
                              +50
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTeacherAdjustTeamScore(teamIdx, -50)}
                              title={`Trừ 50 điểm cho ${t.name}`}
                              className="rounded bg-rose-500 hover:bg-rose-400 px-1.5 py-0.5 text-[10px] font-black text-white shadow-md cursor-pointer border border-rose-200"
                            >
                              -50
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Compact Live Tug-of-War Progress Strip underneath Team Cards */}
                  <div className="hidden lg:block w-full max-w-[430px]">
                    <ScoreTugOfWarBar
                      team1={partyMatch.teams[0]}
                      team2={partyMatch.teams[1]}
                      suddenDeath={partyMatch.suddenDeath}
                    />
                  </div>
                </div>
              )
            )}

            {/* TOP-CENTER: Region/Test Badge + Question Progress + SVG Countdown Timer */}
            <div className="anime-glass clip-angled-sm flex items-center gap-3 px-4 py-1.5 min-w-0">
              <div className="min-w-0 text-right space-y-0.5">
                <div className="flex items-center justify-end gap-1.5 text-[11px] xl:text-xs font-extrabold tracking-wide">
                  <span style={{ color: activeRegionInfo.accentColor }} className="shrink-0">
                    {activeRegionInfo.name}
                  </span>
                  <span aria-hidden="true" className="text-slate-500">·</span>
                  <span className="text-sky-300 shrink-0">{question.className}</span>
                </div>
                <div className="font-display text-xs xl:text-sm font-black text-white truncate max-w-[180px] xl:max-w-[260px]">
                  {question.testName}
                </div>
                <div className="flex items-center justify-end gap-2 text-[11px] xl:text-xs font-extrabold tabular-nums">
                  {mode === 'party' && partyMatch ? (
                    <span className="text-amber-300">
                      {partyMatch.suddenDeath
                        ? '⚡ VÒNG PHỤ'
                        : `Vòng ${partyMatch.currentRound}/${partyMatch.config.totalRounds}`}
                    </span>
                  ) : (
                    <span className="text-amber-300 truncate max-w-[110px]">{question.section}</span>
                  )}
                  <span aria-hidden="true" className="text-slate-500">·</span>
                  <span className="font-display text-emerald-300">
                    Câu {questionIndexDisplay}/{totalQuestionsInTest}
                  </span>
                </div>
              </div>

              <CircularEnergyTimer
                timeLeft={timeLeft}
                maxTime={maxTime}
                frozen={isTimerFrozen}
                freezeLabel={timerFreezeLabel}
                urgent={isUrgent}
                unlimited={isUnlimitedTime}
              />
            </div>

            {/* TOP-RIGHT: Independent 72x72 Action & Support Dock (1-6 + 7-8) + Utility Controls */}
            <div className="flex items-start gap-2 shrink-0">
              <TopRightActionDock
                mode={mode}
                inventory={save.inventory}
                disabled={phase !== 'QUESTION'}
                compact={hasPassage}
                activeOrbTier={activeOrbTier}
                onSelectOrbTier={handleSelectOrbTier}
                onUseSupportItem={(id) => handleUseItem(id)}
                fiftyUsed={eliminatedIndices.length > 0}
                timeDisabled={isUnlimitedTime}
                hintActive={hintLensActive}
                comboShieldArmed={comboShieldArmed}
                doubleScoreArmed={doubleScoreArmed}
                partyUsedOrbs={partyUsedOrbs}
              />

              <UtilityControls
                muted={save.audio.muted}
                isFullscreen={isFullscreen}
                onToggleMute={onToggleMute}
                onToggleFullscreen={onToggleFullscreen}
                onBack={onBack}
                backLabel="Thoát"
              />
            </div>
          </div>

          {/* ==================== TIER 2: CENTER BATTLE ARENA (~44% HEIGHT) ==================== */}
          <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* 0.85s Anime Turn-Switch Spotlight Banner (Party Mode) */}
            {mode === 'party' && turnBanner && (
              <div
                key={turnBanner.id}
                className="animate-turn-switch-banner pointer-events-none absolute top-2 left-1/2 z-30 -translate-x-1/2"
              >
                <div
                  className="clip-angled-sm flex items-center gap-3 border-2 bg-slate-950/92 px-5 py-2 backdrop-blur-md"
                  style={{
                    borderColor: turnBanner.primaryColor,
                    boxShadow: `0 0 32px ${turnBanner.glowRgba}`,
                  }}
                >
                  <TeamMascotArtwork
                    mascotId={turnBanner.mascotId}
                    active
                    className="h-9 w-9 shrink-0"
                  />
                  <div className="whitespace-nowrap">
                    <div
                      className="font-display text-xs xl:text-sm font-black uppercase tracking-wider"
                      style={{ color: turnBanner.primaryColor }}
                    >
                      ⚡ LƯỢT TIẾP THEO · VÒNG {turnBanner.round}
                    </div>
                    <div className="font-display text-base xl:text-lg font-black text-white">
                      {turnBanner.teamName} ({turnBanner.mascotName})!
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Razor Atomic Elemental Lance from Left Pedestal -> Right Wild Monster on Correct Answer */}
            {(phase === 'ANSWER_RIGHT' || phase === 'SHIELD_BREAK') && (() => {
              const atkPal = ELEMENT_VFX_PALETTE[activeAttackElement];
              const beamColor = atkPal.primary;
              const beamAccent = atkPal.accent;
              const isCounter = elementCounterInfo.isCounter;
              const beamStartX = hasPassage ? 560 : 210;
              const beamEndX = hasPassage ? 790 : 770;
              const span = beamEndX - beamStartX;
              const midX1 = beamStartX + span * 0.32;
              const midX2 = beamStartX + span * 0.68;
              const tipStart = beamEndX - 58;
              return (
                <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
                  <svg
                    viewBox="0 0 1000 400"
                    preserveAspectRatio="none"
                    className="h-full w-full"
                  >
                    <defs>
                      <filter id="mascotBeamGlow">
                        <feGaussianBlur stdDeviation={isCounter ? '8' : '6'} result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>
                    <g
                      className="animate-mascot-beam"
                      style={{ transformOrigin: `${beamStartX}px 230px` }}
                    >
                      {/* Outer High-Energy Plasma Corona */}
                      <line
                        x1={beamStartX}
                        y1="230"
                        x2={beamEndX}
                        y2="206"
                        stroke={beamColor}
                        strokeWidth={isCounter ? '30' : '22'}
                        strokeLinecap="round"
                        opacity="0.58"
                        filter="url(#mascotBeamGlow)"
                      />
                      {/* Jagged Electric Arc OR Twin Helical Atomic Ribbons */}
                      {activeAttackElement === 'electric' ? (
                        <polyline
                          points={`${beamStartX},230 ${beamStartX + span * 0.18},196 ${beamStartX + span * 0.36},244 ${beamStartX + span * 0.56},184 ${beamStartX + span * 0.76},238 ${beamEndX},206`}
                          fill="none"
                          stroke={beamAccent}
                          strokeWidth={isCounter ? '8' : '6'}
                          strokeLinejoin="miter"
                          opacity="0.95"
                          filter="url(#mascotBeamGlow)"
                        />
                      ) : (
                        <>
                          <path
                            d={`M ${beamStartX} 230 Q ${midX1} 172 ${midX2} 252 T ${beamEndX} 206`}
                            fill="none"
                            stroke={beamAccent}
                            strokeWidth={isCounter ? '7' : '5'}
                            strokeLinecap="round"
                            opacity="0.9"
                            filter="url(#mascotBeamGlow)"
                          />
                          <path
                            d={`M ${beamStartX} 230 Q ${midX1} 268 ${midX2} 174 T ${beamEndX} 206`}
                            fill="none"
                            stroke={beamColor}
                            strokeWidth={isCounter ? '6' : '4.5'}
                            strokeLinecap="round"
                            opacity="0.86"
                          />
                        </>
                      )}
                      {/* Razor-Sharp Tapered White-Hot Atomic Spear Core */}
                      <polygon
                        points={`${beamStartX},224 ${tipStart},202 ${beamEndX + 26},206 ${tipStart},215 ${beamStartX},236`}
                        fill="#ffffff"
                        opacity="0.98"
                        filter="url(#mascotBeamGlow)"
                      />
                      {/* Razor Diamond Impact Spearhead */}
                      <polygon
                        points={`${beamEndX},${isCounter ? 156 : 172} ${beamEndX + (isCounter ? 54 : 36)},206 ${beamEndX},${isCounter ? 256 : 240} ${beamEndX - (isCounter ? 44 : 30)},206`}
                        fill={beamColor}
                        opacity="0.82"
                        filter="url(#mascotBeamGlow)"
                      />
                      <polygon
                        points={`${beamEndX},${isCounter ? 182 : 190} ${beamEndX + (isCounter ? 28 : 18)},206 ${beamEndX},${isCounter ? 230 : 222} ${beamEndX - (isCounter ? 22 : 16)},206`}
                        fill="#ffffff"
                        opacity="0.98"
                      />
                    </g>
                  </svg>
                </div>
              );
            })()}

            <div
              className={`relative flex-1 min-h-0 ${
                hasPassage
                  ? 'grid grid-cols-12 items-stretch gap-3 p-2.5'
                  : 'grid grid-cols-12 items-center px-6 py-2'
              }`}
            >
              {/* READING SPLIT-SCREEN LEFT COLUMN (7 cols) OR LEFT DUEL PEDESTAL (5 cols) */}
              {hasPassage && question.passage ? (
                <div className="col-span-7 flex min-h-0 flex-col gap-2 z-20">
                  <div className="flex-1 min-h-0">
                    <ReadingPassagePanel
                      passage={question.passage}
                      accentColor={elMeta.color}
                      glowRgba={elMeta.glow}
                      fontSize={passageFontSize}
                      onChangeFontSize={setPassageFontSize}
                      groupPosition={groupMeta.position}
                      groupTotal={groupMeta.total}
                      isReadingAloud={isReadingPassageAloud}
                      onToggleReadPassage={handleToggleReadPassage}
                      onOpenFullscreen={() => setPassageZoomOpen(true)}
                      readingPrepPaused={readingPrepPaused && phase === 'QUESTION'}
                      onStartAnswering={() => {
                        audioEngine.playSfx('click');
                        setReadingPrepPaused(false);
                      }}
                    />
                  </div>
                  {hasListening && (
                    <ListeningPlayerBar
                      playback={listeningState}
                      hasTranscript={hasTranscript}
                      transcriptOpen={transcriptOpen}
                      groupPosition={groupMeta.position}
                      groupTotal={groupMeta.total}
                      compact
                      onTogglePlay={() => listeningAudioService.togglePlay()}
                      onRestart={() => listeningAudioService.restart()}
                      onSeek={(sec) => listeningAudioService.seek(sec)}
                      onChangeRate={(r) => listeningAudioService.setRate(r)}
                      onToggleTranscript={handleToggleTranscript}
                    />
                  )}
                </div>
              ) : (
                /* LEFT PEDESTAL: Active Team Mascot / Solo Trainer + Energy Ring + Ready Capture Orb */
                <div className="col-span-5 relative flex h-full flex-col items-center justify-end pb-3 z-10">
                  {/* Glowing Elemental Energy Pedestal Ring */}
                  <div className="pointer-events-none absolute bottom-2 flex items-center justify-center">
                    <div
                      className="h-11 w-56 xl:w-68 rounded-full blur-md opacity-70"
                      style={{
                        background: `radial-gradient(ellipse, ${
                          activePartyMascot ? activePartyMascot.glowRgba : 'rgba(56,189,248,0.65)'
                        }, transparent 72%)`,
                      }}
                    />
                    <div
                      className="absolute h-8 w-52 xl:w-64 rounded-full border-2 opacity-75"
                      style={{
                        borderColor: activePartyMascot
                          ? activePartyMascot.primaryColor
                          : '#38bdf8',
                        boxShadow: `0 0 24px ${
                          activePartyMascot ? activePartyMascot.glowRgba : 'rgba(56,189,248,0.55)'
                        }`,
                      }}
                    />
                  </div>

                  {/* Active Team Mascot (Party) OR Solo Trainer Avatar on Left Pedestal */}
                  <div className="relative z-10 flex items-end gap-3 xl:gap-4">
                    {activePartyTeam && activePartyMascot ? (
                      <div className="flex flex-col items-center">
                        <div
                          className="mb-1 rounded-lg border px-3 py-0.5 text-[11px] xl:text-xs font-black tracking-wider bg-slate-950/88 backdrop-blur-md whitespace-nowrap"
                          style={{
                            borderColor: activePartyMascot.primaryColor,
                            color: activePartyMascot.primaryColor,
                            boxShadow: `0 0 14px ${activePartyMascot.glowRgba.replace('0.85', '0.45')}`,
                          }}
                        >
                          LƯỢT {activePartyTeam.name.toUpperCase()} · {activePartyMascot.name}
                        </div>
                        <TeamMascotArtwork
                          mascotId={activePartyMascot.id}
                          active
                          showAura
                          showSparks
                          celebrating={isLeftPedestalCelebrating}
                          dazed={isLeftPedestalDazed}
                          className={
                            isLongQuestionLayout
                              ? 'h-[16vh] w-[16vh] xl:h-[19vh] xl:w-[19vh]'
                              : 'h-[20vh] w-[20vh] xl:h-[23vh] xl:w-[23vh]'
                          }
                        />
                      </div>
                    ) : (
                      <div className="flex flex-col items-center">
                        <div className="mb-1 rounded-lg border border-sky-400/70 bg-slate-950/88 px-3 py-0.5 text-[11px] xl:text-xs font-black tracking-wider text-sky-300 backdrop-blur-md">
                          HUẤN LUYỆN VIÊN · {save.trainerName.toUpperCase()}
                        </div>
                        <div
                          className={`relative rounded-2xl border-2 border-sky-400/70 bg-slate-900/80 p-1.5 shadow-[0_0_26px_rgba(56,189,248,0.4)] ${
                            isLeftPedestalCelebrating
                              ? 'animate-mascot-celebrate'
                              : isLeftPedestalDazed
                                ? 'animate-mascot-daze'
                                : 'animate-float-idle'
                          }`}
                        >
                          <TrainerAvatarSprite
                            className={
                              isLongQuestionLayout
                                ? 'h-[14vh] w-[14vh] rounded-xl'
                                : 'h-[17vh] w-[17vh] xl:h-[19vh] xl:w-[19vh] rounded-xl'
                            }
                          />
                        </div>
                      </div>
                    )}

                    {/* Ready Capture Orb right beside Left Pedestal (Anticipation Pullback before Parabolic Throw!) */}
                    {!isOrbCentered &&
                      phase !== 'THROW_ARC' &&
                      phase !== 'MONSTER_ESCAPE' &&
                      phase !== 'EXPLAIN' && (
                        <div className="flex flex-col items-center pb-2">
                          <div
                            className={
                              phase === 'ANSWER_RIGHT'
                                ? 'animate-orb-anticipation'
                                : 'animate-float-idle'
                            }
                          >
                            <CaptureOrbSprite
                              orbTier={activeOrbTier}
                              glowing={phase === 'ANSWER_RIGHT'}
                              className="h-14 w-14 xl:h-16 xl:w-16"
                            />
                          </div>
                          <span className="mt-1 rounded bg-slate-950/85 border border-slate-700/80 px-2 py-0.5 text-[10px] xl:text-[11px] font-extrabold text-sky-200 whitespace-nowrap">
                            {phase === 'ANSWER_RIGHT'
                              ? 'Đang lấy đà...'
                              : activeOrbTier === 'master'
                                ? 'Cầu Huyền Thoại'
                                : activeOrbTier === 'great'
                                  ? 'Cầu Siêu Cấp'
                                  : 'Cầu Thường'}
                          </span>
                        </div>
                      )}
                  </div>
                </div>
              )}

              {/* OPEN CENTER FLIGHT LANE (2 cols in Duel Mode) */}
              {!hasPassage && <div className="col-span-2 h-full" />}

              {/* RIGHT PEDESTAL: Floating Rarity Nameplate + Wild Monster (max-h-34vh) + Parabolic Capture Target */}
              <div
                className={`relative flex h-full flex-col items-center justify-end pb-3 transition-transform duration-500 ease-out ${
                  hasPassage ? 'col-span-5 min-h-0' : 'col-span-5'
                }`}
                style={{
                  transform: isStageZoomed ? 'scale(1.14)' : 'scale(1)',
                }}
              >
                {/* FLOATING MONSTER NAMEPLATE + ELEMENT + HP/SHIELD BAR ABOVE MONSTER HEAD */}
                {!isMonsterHidden && (
                  <div
                    className={`clip-angled-sm relative z-20 mb-1.5 flex flex-col gap-1 px-4 py-1.5 backdrop-blur-md ${monsterNameplateClass}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-sm xl:text-lg font-black text-white whitespace-nowrap">
                          {monster.name}
                        </span>
                        <span className="flex items-center text-amber-400">
                          {Array.from({ length: monster.stars }).map((_, i) => (
                            <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                          ))}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] xl:text-xs font-extrabold whitespace-nowrap">
                        <span style={{ color: elMeta.color }}>{elMeta.label}</span>
                        <span aria-hidden="true" className="text-slate-500">·</span>
                        <span
                          title={`Khắc chế bằng ${monsterCounterMeta.label}`}
                          style={{ color: monsterCounterMeta.color }}
                        >
                          Khắc: {monsterCounterMeta.label.replace(/^Hệ\s+/i, '')}
                        </span>
                        <span aria-hidden="true" className="text-slate-500">·</span>
                        <span className={rarityMeta.textClass}>{rarityMeta.label}</span>
                      </div>
                    </div>

                    {/* HP / Energy Shield Bar */}
                    {monster.shieldLayers > 0 ? (
                      <div className="flex items-center gap-1.5">
                        <Shield className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                        <span className="text-[11px] font-black text-amber-200 whitespace-nowrap">
                          Khiên {shieldsLeft}/{monster.shieldLayers}
                        </span>
                        <div className="flex flex-1 items-center gap-1">
                          {Array.from({ length: monster.shieldLayers }).map((_, i) => (
                            <span
                              key={i}
                              className={`h-2.5 flex-1 min-w-[26px] rounded-sm transition-all duration-300 ${
                                i < shieldsLeft
                                  ? 'bg-gradient-to-r from-amber-300 via-orange-400 to-rose-400 shadow-[0_0_10px_rgba(251,191,36,0.85)]'
                                  : 'bg-slate-800 border border-slate-700'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black tracking-wider text-emerald-300">
                          HP
                        </span>
                        <div className="h-2 flex-1 min-w-[120px] overflow-hidden rounded-full bg-slate-900 border border-slate-700/80">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: phase === 'ANSWER_RIGHT' ? '25%' : '100%',
                              background:
                                monster.rarity === 'rare'
                                  ? 'linear-gradient(90deg, #f59e0b, #fde047)'
                                  : 'linear-gradient(90deg, #10b981, #34d399)',
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Ground Shadow Pedestal & Shockwave */}
                <div className="pointer-events-none absolute bottom-2 flex items-center justify-center">
                  <div
                    className={`${hasPassage ? 'h-10 w-52' : 'h-12 w-68'} rounded-full blur-md opacity-65`}
                    style={{
                      background: `radial-gradient(ellipse, ${elMeta.glow}, transparent 72%)`,
                    }}
                  />
                  <div
                    className={`${hasPassage ? 'h-6 w-44' : 'h-7 w-56'} absolute rounded-full bg-slate-950/75 blur-sm`}
                  />
                  {phase === 'ENCOUNTER' && (
                    <div
                      className={`animate-shockwave absolute ${hasPassage ? 'h-14 w-52' : 'h-18 w-68'} rounded-full border-4`}
                      style={{ borderColor: elMeta.color }}
                    />
                  )}
                  {stasisActive && (
                    <div
                      className={`absolute ${hasPassage ? 'h-14 w-56' : 'h-18 w-76'} rounded-full border-4 border-dashed border-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.85)] animate-pulse`}
                    />
                  )}
                </div>

                {/* Monster Sprite (max-height: 34vh + realistic drop-shadow + Rarity Timing) */}
                {!isMonsterHidden && (
                  <div
                    className="origin-monster relative z-10 transition-transform duration-200 ease-out"
                    style={{
                      transform: `rotate(${monsterHoverTiltDeg}deg)`,
                      filter: 'drop-shadow(0 16px 20px rgba(2, 6, 23, 0.72))',
                    }}
                  >
                    <div
                      key={
                        phase === 'ENCOUNTER'
                          ? `drop-${encounterAnimKey}`
                          : `pose-${phase === 'SHIELD_BREAK' ? shieldsLeft : 'main'}`
                      }
                      className={`origin-monster relative ${monsterAnimClass}`}
                    >
                      {(monster.rarity === 'rare' || monster.rarity === 'legendary') && (
                        <div
                          className="animate-aura-lag pointer-events-none absolute -inset-3 rounded-full border-2 border-dashed opacity-55"
                          style={{ borderColor: elMeta.color }}
                        />
                      )}

                      {shieldsLeft > 0 && phase !== 'ABSORB_ZOOM' && (
                        <div className="animate-shield-lag pointer-events-none absolute -inset-3 rounded-full border-2 border-amber-300/85 bg-amber-400/10 shadow-[0_0_28px_rgba(250,204,21,0.45)]" />
                      )}

                      {/* Ambient Rising Embers (Hệ Hỏa) & Luminous Bubbles (Hệ Thủy) around Monster */}
                      {(monster.element === 'fire' || monster.element === 'water') && (
                        <div className="pointer-events-none absolute -inset-4 z-20 overflow-visible">
                          {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
                            const leftPct = 10 + ((idx * 13) % 82);
                            const bottomPct = 8 + (idx % 3) * 16;
                            const isFire = monster.element === 'fire';
                            return (
                              <span
                                key={`amb-${idx}`}
                                className={`absolute block ${
                                  isFire
                                    ? 'animate-ambient-ember rounded-full'
                                    : 'animate-ambient-bubble rounded-full border border-cyan-100/80'
                                }`}
                                style={
                                  {
                                    left: `${leftPct}%`,
                                    bottom: `${bottomPct}%`,
                                    width: isFire ? (idx % 2 === 0 ? 7 : 5) : 7 + (idx % 3) * 4,
                                    height: isFire ? (idx % 2 === 0 ? 7 : 5) : 7 + (idx % 3) * 4,
                                    background: isFire
                                      ? idx % 2 === 0
                                        ? '#fde047'
                                        : '#fb923c'
                                      : 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.9), rgba(56,189,248,0.28))',
                                    boxShadow: isFire
                                      ? '0 0 12px rgba(249,115,22,0.95)'
                                      : '0 0 10px rgba(56,189,248,0.75)',
                                    '--drift-x': `${(idx % 2 === 0 ? 1 : -1) * (10 + (idx % 4) * 5)}px`,
                                    '--amb-dur': `${(isFire ? 1.8 : 2.5) + (idx % 4) * 0.38}s`,
                                    '--amb-delay': `${idx * 0.28}s`,
                                  } as React.CSSProperties
                                }
                              />
                            );
                          })}
                        </div>
                      )}

                      <MonsterArtwork
                        monster={monster}
                        evolved={false}
                        className={
                          isLongQuestionLayout
                            ? 'h-[21vh] w-[21vh] max-h-[24vh] max-w-[24vh]'
                            : hasPassage || hasListening
                              ? 'h-[23vh] w-[23vh] max-h-[26vh] max-w-[26vh]'
                              : 'h-[28vh] w-[28vh] xl:h-[31vh] xl:w-[31vh] max-h-[34vh] max-w-[34vh]'
                        }
                      />
                    </div>
                  </div>
                )}

                {/* Ready Orb in Compact Split-Screen Mode */}
                {hasPassage &&
                  !isOrbCentered &&
                  phase !== 'THROW_ARC' &&
                  phase !== 'MONSTER_ESCAPE' &&
                  phase !== 'EXPLAIN' && (
                    <div className="absolute bottom-2 left-2 z-10 flex items-center gap-2">
                      <div
                        className={
                          phase === 'ANSWER_RIGHT'
                            ? 'animate-orb-anticipation'
                            : 'animate-float-idle'
                        }
                      >
                        <CaptureOrbSprite
                          orbTier={activeOrbTier}
                          glowing={phase === 'ANSWER_RIGHT'}
                          className="h-11 w-11 xl:h-13 xl:w-13"
                        />
                      </div>
                    </div>
                  )}

                {/* Beat 2: Parabolic Flying Capture Orb + Elemental Motion-Trail Afterimages */}
                {phase === 'THROW_ARC' && (
                  <>
                    {[28, 56, 84, 112].map((delayMs, idx) => (
                      <div
                        key={delayMs}
                        className="animate-orb-trail pointer-events-none absolute bottom-[12vh] z-10"
                        style={
                          {
                            '--trail-delay': `${delayMs}ms`,
                            filter: `blur(${idx + 1}px)`,
                          } as React.CSSProperties
                        }
                      >
                        <div
                          className={`h-14 w-14 rounded-full bg-gradient-to-tr ${
                            activeAttackElement === 'fire'
                              ? 'from-red-500/85 via-orange-400/80 to-yellow-200/85'
                              : activeAttackElement === 'water'
                                ? 'from-sky-600/85 via-cyan-300/80 to-white/85'
                                : activeAttackElement === 'electric'
                                  ? 'from-purple-600/85 via-yellow-300/85 to-white/90'
                                  : activeAttackElement === 'grass'
                                    ? 'from-emerald-600/85 via-emerald-300/85 to-white/85'
                                    : activeAttackElement === 'ice'
                                      ? 'from-sky-500/85 via-cyan-200/85 to-white/90'
                                      : 'from-fuchsia-600/85 via-purple-300/85 to-white/90'
                          }`}
                        />
                      </div>
                    ))}
                    <div className="animate-orb-throw absolute bottom-[12vh] z-20">
                      <div className="relative">
                        <div
                          className="pointer-events-none absolute -inset-3 rounded-full blur-lg"
                          style={{
                            backgroundColor: ELEMENT_VFX_PALETTE[activeAttackElement].glow,
                          }}
                        />
                        <CaptureOrbSprite orbTier={activeOrbTier} glowing className="h-20 w-20" />
                      </div>
                    </div>
                  </>
                )}

                {/* Beats 3–6 & Fail: Centered Capture Orb on Right Monster Pedestal */}
                {isOrbCentered && (
                  <div
                    key={phase}
                    className={`origin-orb relative z-20 mb-6 ${
                      phase === 'SHAKE_1'
                        ? 'animate-orb-shake-left'
                        : phase === 'SHAKE_2'
                          ? 'animate-orb-shake-right'
                          : phase === 'SHAKE_3'
                            ? 'animate-orb-shake-final'
                            : phase === 'CAPTURE_SUCCESS'
                              ? 'animate-orb-lock-pop'
                              : phase === 'ORB_SHATTER'
                                ? 'animate-orb-crack'
                                : ''
                    }`}
                  >
                    <CaptureOrbSprite
                      orbTier={activeOrbTier}
                      glowing={
                        phase === 'SHAKE_1' ||
                        phase === 'SHAKE_2' ||
                        phase === 'SHAKE_3' ||
                        phase === 'ABSORB_ZOOM'
                      }
                      locked={phase === 'CAPTURE_SUCCESS'}
                      cracked={phase === 'ORB_SHATTER'}
                      className="h-24 w-24 xl:h-28 xl:w-28"
                    />
                    {(phase === 'SHAKE_1' || phase === 'SHAKE_2' || phase === 'SHAKE_3') && (
                      <div className="mt-2 flex items-center justify-center gap-2">
                        {[1, 2, 3].map((step) => {
                          const active =
                            (phase === 'SHAKE_1' && step === 1) ||
                            (phase === 'SHAKE_2' && step <= 2) ||
                            phase === 'SHAKE_3';
                          return (
                            <span
                              key={step}
                              className={`h-2.5 w-2.5 rounded-full transition-all duration-200 ${
                                active
                                  ? 'bg-amber-300 shadow-[0_0_12px_#fde047] scale-125'
                                  : 'bg-slate-700'
                              }`}
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* LISTENING PLAYER BAR (Docked cleanly at bottom of Arena when Listening without Passage) */}
            {hasListening && !hasPassage && (
              <div className="relative z-20 px-3.5 pb-2 shrink-0">
                <ListeningPlayerBar
                  playback={listeningState}
                  hasTranscript={hasTranscript}
                  transcriptOpen={transcriptOpen}
                  groupPosition={groupMeta.position}
                  groupTotal={groupMeta.total}
                  onTogglePlay={() => listeningAudioService.togglePlay()}
                  onRestart={() => listeningAudioService.restart()}
                  onSeek={(sec) => listeningAudioService.seek(sec)}
                  onChangeRate={(r) => listeningAudioService.setRate(r)}
                  onToggleTranscript={handleToggleTranscript}
                />
              </div>
            )}

            {/* Beat 6: CAPTURE SUCCESS BANNER */}
            {phase === 'CAPTURE_SUCCESS' && (
              <div className="animate-victory-banner absolute inset-x-0 bottom-3 z-30 flex justify-center px-6">
                <div className="jrpg-panel-gold clip-angled flex items-center justify-between gap-6 border-emerald-400/90 px-7 py-3.5 shadow-[0_0_45px_rgba(16,185,129,0.5)] max-w-3xl w-full">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-emerald-300 font-display text-xs xl:text-sm font-black tracking-widest">
                      <Sparkles className="h-4 w-4" />
                      <span>THU PHỤC THÀNH CÔNG!</span>
                      {lastReward.isNew && mode === 'solo' && (
                        <span className="text-amber-300">· TINH LINH MỚI</span>
                      )}
                    </div>
                    <div className="text-lg xl:text-2xl font-black text-white">
                      Đã thu phục {monster.name}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs xl:text-sm font-bold text-slate-200 tabular-nums">
                      {mode === 'solo' ? (
                        <>
                          <span className="text-amber-300">+{lastReward.gold} Vàng</span>
                          <span aria-hidden="true" className="text-slate-500">·</span>
                          <span className="text-sky-300">+{lastReward.score} Điểm</span>
                        </>
                      ) : (
                        <span className="flex items-center gap-2 text-amber-300">
                          {partyMatch && (
                            <TeamMascotArtwork
                              mascotId={partyMatch.teams[partyMatch.activeTeamIndex].mascotId}
                              active
                              className="h-6 w-6"
                            />
                          )}
                          <span>
                            +{lastReward.score} Điểm cho{' '}
                            {partyMatch
                              ? partyMatch.teams[partyMatch.activeTeamIndex].name
                              : 'đội'}
                          </span>
                        </span>
                      )}
                      {lastReward.breakdown && lastReward.breakdown.chips.length > 0 && (
                        <span className="text-[11px] text-slate-300">
                          ({lastReward.breakdown.chips.map((c) => c.label).join(' • ')})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        setExplainOpenedFromCapture(true);
                        setPhase('EXPLAIN');
                      }}
                      className="tv-focusable btn-3d-cta clip-angled-sm flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 border border-sky-400/70 px-4 py-2.5 text-sm xl:text-base font-extrabold text-sky-200 whitespace-nowrap cursor-pointer"
                      style={{ '--cta-ledge': '#0f172a' } as React.CSSProperties}
                    >
                      <BookOpen className="h-4 w-4 text-sky-300" />
                      <span>Giải Thích</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleConfirmContinue}
                      className="tv-focusable btn-3d-cta clip-angled-sm bg-emerald-400 hover:bg-emerald-300 px-6 py-2.5 text-base xl:text-lg font-black text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
                      style={{ '--cta-ledge': '#047857' } as React.CSSProperties}
                    >
                      {mode === 'party' && partyMatch?.suddenDeathWinnerId
                        ? 'Xem Bục Vinh Quang ➔'
                        : 'Câu Tiếp Theo ➔ (Enter)'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* OUT OF ORBS / HEARTS MODAL */}
            {phase === 'OUT_OF_RESOURCES' && (
              <div className="animate-banner-in absolute inset-0 z-30 flex items-center justify-center bg-slate-950/80 px-6">
                <div className="jrpg-panel-gold clip-angled max-w-xl w-full p-7 text-center space-y-5">
                  <h2 className="font-display text-2xl xl:text-3xl font-black text-amber-300">
                    Đã Hết Cầu Thu Phục Hoặc Tim!
                  </h2>
                  <p className="text-base text-slate-200 leading-relaxed">
                    Bạn có thể ghé <strong>Cửa Hàng</strong> mua thêm Cầu Thu Phục bằng Vàng, hoặc quay lại <strong>Bản Đồ Săn Thú</strong> để tự động nạp lại 5 Cầu & hồi đầy Tim miễn phí!
                  </p>
                  <div className="flex items-center justify-center gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        onGoToShop();
                      }}
                      className="tv-focusable btn-3d-cta clip-angled-sm bg-amber-400 hover:bg-amber-300 px-6 py-3 text-base font-black text-slate-950 whitespace-nowrap cursor-pointer"
                      style={{ '--cta-ledge': '#b45309' } as React.CSSProperties}
                    >
                      Đến Cửa Hàng
                    </button>
                    <button
                      type="button"
                      onClick={handleRestartFromFirstQuestion}
                      className="tv-focusable btn-3d-cta clip-angled-sm bg-emerald-400 hover:bg-emerald-300 px-6 py-3 text-base font-black text-slate-950 whitespace-nowrap cursor-pointer"
                      style={{ '--cta-ledge': '#047857' } as React.CSSProperties}
                    >
                      Chơi Lại Từ Câu 1
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        onGoToWorldMap();
                      }}
                      className="tv-focusable btn-3d-cta clip-angled-sm bg-sky-500 hover:bg-sky-400 px-6 py-3 text-base font-black text-slate-950 whitespace-nowrap cursor-pointer"
                      style={{ '--cta-ledge': '#0369a1' } as React.CSSProperties}
                    >
                      Về Bản Đồ (Nạp 5 Cầu)
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ==================== TIER 3: FRAMELESS FLOATING QUESTION & 40% FROSTED GLASS ANSWERS (~42% HEIGHT) ==================== */}
          <div
            className={`shrink-0 max-h-[54vh] overflow-y-auto flex flex-col gap-2.5 pr-0.5 pb-1.5 ${
              phase === 'ANSWER_WRONG' ? 'animate-question-wobble' : ''
            }`}
          >
            {/* Floating 40% Frosted Glass Question Card (No enclosing outer dark frame) */}
            <div
              className={`shrink-0 flex flex-col gap-2 rounded-2xl border bg-slate-950/38 backdrop-blur-md backdrop-saturate-150 px-4 py-2.5 xl:px-5 xl:py-3 shadow-[0_8px_24px_rgba(2,6,23,0.34),inset_0_1px_0_rgba(255,255,255,0.24)] transition-colors ${
                phase === 'ANSWER_WRONG'
                  ? 'border-rose-400/90 shadow-[0_0_32px_rgba(244,63,94,0.6)]'
                  : 'border-white/25'
              }`}
            >
              {/* Clean Top Question Header Strip */}
              <div className="shrink-0 flex items-center justify-between gap-3 border-b border-white/20 pb-1.5">
                <div className="flex items-center gap-2 text-xs xl:text-sm font-bold min-w-0 [text-shadow:0_2px_6px_rgba(2,6,23,0.92)]">
                  <span className="text-amber-300 shrink-0">{question.section}</span>
                  <span aria-hidden="true" className="text-slate-300/70">·</span>
                  <span className="font-display text-emerald-300 tabular-nums shrink-0">
                    Câu {questionIndexDisplay} / {totalQuestionsInTest}
                  </span>
                  <span aria-hidden="true" className="text-slate-300/70 hidden xl:inline">·</span>
                  <span className="hidden xl:inline text-slate-200/90 text-xs whitespace-nowrap">
                    Phím A/B/C/D chọn đáp án · 1–6 dùng vật phẩm
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleRestartFromFirstQuestion}
                    title="Đặt lại bài kiểm tra hiện tại về Câu 1 và bắt đầu lại ngay"
                    className="tv-focusable flex items-center gap-1.5 rounded-md border border-amber-300/60 bg-slate-950/40 backdrop-blur-md hover:bg-amber-400 hover:text-slate-950 px-2.5 py-1 text-xs xl:text-sm font-bold text-amber-200 transition-colors shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Chơi lại từ câu 1</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleQuickToggleAutoRead}
                    aria-pressed={save.teaching.ttsAutoRead}
                    title={
                      save.teaching.ttsAutoRead
                        ? 'Đang BẬT tự động đọc câu hỏi & tự phát file Nghe — bấm để tắt nhanh'
                        : 'Đang TẮT tự động đọc câu hỏi — bấm để bật lại ngay'
                    }
                    className={`tv-focusable flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs xl:text-sm font-extrabold backdrop-blur-md transition-all shrink-0 cursor-pointer whitespace-nowrap ${
                      save.teaching.ttsAutoRead
                        ? 'bg-emerald-500/35 border-emerald-300/80 text-emerald-100 hover:bg-emerald-400 hover:text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                        : 'bg-slate-950/40 border-white/25 text-slate-200 hover:border-white/50 hover:text-white'
                    }`}
                  >
                    {save.teaching.ttsAutoRead ? (
                      <Volume2 className="h-3.5 w-3.5 text-emerald-200" />
                    ) : (
                      <VolumeX className="h-3.5 w-3.5 text-slate-300" />
                    )}
                    <span>Tự đọc: {save.teaching.ttsAutoRead ? 'BẬT' : 'TẮT'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReadQuestion}
                    title="Đọc phát âm Tiếng Anh / Phát băng nghe (Phím R)"
                    className={`tv-focusable flex items-center gap-1.5 rounded-md border px-3 py-1 text-xs xl:text-sm font-bold backdrop-blur-md transition-all shrink-0 cursor-pointer ${
                      isSpeaking || isListeningPlaying
                        ? 'bg-sky-400 border-sky-200 text-slate-950 shadow-[0_0_16px_rgba(56,189,248,0.8)]'
                        : 'bg-slate-950/40 border-sky-300/60 text-sky-200 hover:bg-slate-900/65'
                    }`}
                  >
                    <Volume2 className={`h-4 w-4 ${isSpeaking || isListeningPlaying ? 'animate-pulse' : ''}`} />
                    <span>{isSpeaking ? 'Đang đọc [R]' : 'Phát âm [R]'}</span>
                  </button>
                </div>
              </div>

              {/* Hint Lens Active Banner */}
              {hintLensActive && (
                <div className="shrink-0 flex items-center gap-2 rounded-lg bg-amber-500/30 backdrop-blur-md border border-amber-300/70 px-3 py-1 text-xs xl:text-sm font-bold text-amber-100 [text-shadow:0_1px_4px_rgba(2,6,23,0.9)]">
                  <Sparkles className="h-4 w-4 text-amber-200 shrink-0" />
                  <span>
                    Lăng Kính Gợi Ý:{' '}
                    {(() => {
                      const clues = extractGrammarClues(question.question);
                      return clues.length > 0
                        ? `Chú ý từ khóa dấu hiệu đã tô vàng (${clues.join(', ')})!`
                        : 'Đọc kỹ thì của động từ, chủ ngữ và cấu trúc liền trước chỗ trống!';
                    })()}
                  </span>
                </div>
              )}

              {/* Formatted English Question Prompt (Zero Clipping + Strong Contrast Shadow over 40% Glass) */}
              <div
                key={`q-${questionAnimKey}`}
                className="animate-question-in shrink-0 flex items-start gap-3 py-0.5 [text-shadow:0_2px_10px_rgba(2,6,23,0.96)]"
              >
                {question.imageUrl && (
                  <img
                    src={driveAssetStore.resolveQuestionImageUrl(question.imageUrl)}
                    alt="Minh họa câu hỏi"
                    referrerPolicy="no-referrer"
                    className="h-14 w-20 rounded-lg object-cover border border-white/30 shrink-0 shadow-md"
                  />
                )}
                <div className="min-w-0 flex-1 whitespace-normal break-words">
                  <FormattedQuestion
                    text={question.question}
                    sizeClassName={smartQuestionFontClass}
                    highlightKeywords={hintLensActive}
                  />
                </div>
              </div>
            </div>

            {/* 4 Independent Floating Tactile 3D Frosted Glass Answer Buttons directly over Battle Background */}
            <div
              className={`w-full grid ${
                isSingleColumnAnswers
                  ? 'grid-cols-1 gap-2'
                  : 'grid-cols-2 gap-3 xl:gap-3.5'
              }`}
            >
                {options.map((opt, idx) => {
                  const palette = OPTION_3D_STYLES[idx];
                  const isEliminated = eliminatedIndices.includes(idx);
                  const isSelected = selectedIndex === idx;
                  const isRightReveal =
                    (phase === 'ANSWER_RIGHT' ||
                      phase === 'SHIELD_BREAK' ||
                      phase === 'THROW_ARC' ||
                      phase === 'IMPACT' ||
                      phase === 'CAPTURE_SUCCESS') &&
                    idx === question.correctIndex;
                  const isWrongReveal =
                    (phase === 'ANSWER_WRONG' || phase === 'ORB_SHATTER' || phase === 'MONSTER_ESCAPE') &&
                    isSelected &&
                    idx !== question.correctIndex;

                  let buttonVisualClass: string = palette.bgClass;
                  let ledgeColor: string = palette.ledge;
                  let glowColor: string = palette.glow;

                  if (isEliminated) {
                    buttonVisualClass =
                      'bg-slate-950/32 backdrop-blur-sm border-slate-500/45 text-slate-400 line-through opacity-40 cursor-not-allowed';
                    ledgeColor = 'rgba(15, 23, 42, 0.5)';
                    glowColor = 'transparent';
                  } else if (isRightReveal) {
                    buttonVisualClass =
                      'bg-gradient-to-b from-emerald-400/72 to-emerald-600/68 backdrop-blur-md border-white text-white ring-2 ring-emerald-200 scale-[1.015]';
                    ledgeColor = 'rgba(6, 95, 70, 0.85)';
                    glowColor = 'rgba(52, 211, 153, 0.9)';
                  } else if (isWrongReveal) {
                    buttonVisualClass =
                      'animate-answer-headshake bg-gradient-to-b from-rose-600/68 to-rose-800/64 backdrop-blur-md border-rose-200 text-white ring-2 ring-rose-300';
                    ledgeColor = 'rgba(136, 19, 55, 0.85)';
                    glowColor = 'rgba(244, 63, 94, 0.85)';
                  }

                  return (
                    <button
                      key={`${questionAnimKey}-${idx}`}
                      type="button"
                      disabled={phase !== 'QUESTION' || isEliminated}
                      onClick={() => handleSelectAnswer(idx as 0 | 1 | 2 | 3)}
                      onMouseEnter={() => setHoveredOptionIdx(idx)}
                      onMouseLeave={() => setHoveredOptionIdx(null)}
                      style={
                        {
                          '--stagger-delay': `${idx * 45}ms`,
                          '--btn-ledge': ledgeColor,
                          '--btn-glow': glowColor,
                        } as React.CSSProperties
                      }
                      className={`tv-focusable btn-3d-answer ${
                        !isWrongReveal ? 'animate-option-stagger' : ''
                      } rounded-xl border-2 h-auto min-h-[54px] flex items-center justify-between gap-3 px-4 py-2.5 text-left cursor-pointer ${buttonVisualClass}`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span
                          className={`font-display flex h-10 min-w-[54px] shrink-0 items-center justify-center gap-1 rounded-lg px-2 text-base xl:text-lg font-black shadow-inner backdrop-blur-sm ${
                            isEliminated
                              ? 'bg-slate-900/60 text-slate-400 border border-slate-600/60'
                              : isRightReveal
                                ? 'bg-slate-950/85 text-emerald-300 border border-emerald-200'
                                : palette.badgeClass
                          }`}
                        >
                          <span aria-hidden="true" className="text-sm leading-none">
                            {palette.shape}
                          </span>
                          <span>{palette.letter}</span>
                        </span>

                        <span
                          className={`font-bold whitespace-normal break-words min-w-0 flex-1 [text-shadow:0_2px_7px_rgba(2,6,23,0.95)] ${smartOptionFontClass}`}
                        >
                          {opt}
                        </span>
                      </div>

                      <span className="flex items-center gap-1 shrink-0">
                        {isRightReveal && <CheckCircle2 className="h-6 w-6 text-white drop-shadow" />}
                        {isWrongReveal && <XCircle className="h-6 w-6 text-rose-100 drop-shadow" />}
                      </span>
                    </button>
                  );
              })}
            </div>
          </div>

          {/* ==================== EXPLANATION SPOTLIGHT MODAL (88vw, max-w-[1280px]) ==================== */}
          {phase === 'EXPLAIN' && (() => {
            const explanationText =
              question.explanation?.trim() ||
              'Hãy ghi nhớ cấu trúc ngữ pháp của đáp án đúng để làm thật nhanh ở lượt sau nhé!';
            const wrongSelectedText =
              !explainOpenedFromCapture &&
              selectedIndex !== null &&
              selectedIndex !== question.correctIndex
                ? `${OPTION_LETTERS[selectedIndex]}. ${options[selectedIndex]}`
                : null;
            const activePartyTeamName =
              mode === 'party' && partyMatch
                ? partyMatch.teams[partyMatch.activeTeamIndex].name
                : null;

            return (
              <div className="animate-banner-in absolute inset-0 z-40 flex items-center justify-center bg-slate-950/85 px-6 py-4 backdrop-blur-md">
                <div
                  className={`jrpg-panel-gold clip-angled w-[88vw] max-w-[1280px] max-h-[88vh] overflow-y-auto p-6 xl:p-8 space-y-5 ${
                    explainOpenedFromCapture
                      ? '!border-emerald-400/90 shadow-[0_0_60px_rgba(16,185,129,0.38)]'
                      : '!border-rose-400/85 shadow-[0_0_60px_rgba(244,63,94,0.35)]'
                  }`}
                >
                  {/* Top Spotlight Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/80 pb-3.5">
                    <div
                      className={`flex items-center gap-3 font-display text-xl xl:text-[26px] font-black ${
                        explainOpenedFromCapture ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {explainOpenedFromCapture ? (
                        <CheckCircle2 className="h-8 w-8 shrink-0" />
                      ) : (
                        <XCircle className="h-8 w-8 shrink-0" />
                      )}
                      <span className="whitespace-normal break-words">
                        {explainOpenedFromCapture
                          ? 'CHÍNH XÁC TUYỆT ĐỐI — ÔN NHANH NGỮ PHÁP'
                          : wasTimeout
                            ? 'HẾT THỜI GIAN — BẢNG GIẢI THÍCH NGỮ PHÁP'
                            : 'CHƯA CHÍNH XÁC — BẢNG GIẢI THÍCH NGỮ PHÁP'}
                        {activePartyTeamName ? ` · ${activePartyTeamName}` : ''}
                      </span>
                    </div>

                    {save.teaching.teacherPauseMode || explainOpenedFromCapture ? (
                      <span className="flex items-center gap-1.5 rounded-lg bg-amber-400/15 border border-amber-400/55 px-3.5 py-1.5 text-xs xl:text-sm font-extrabold text-amber-300 shrink-0">
                        <PauseCircle className="h-4 w-4" />
                        <span>TẠM DỪNG GIẢNG BÀI</span>
                      </span>
                    ) : (
                      <span className="font-display text-sm xl:text-base font-bold text-slate-300 tabular-nums shrink-0">
                        Tự chuyển sau {explainCountdown}s
                      </span>
                    )}
                  </div>

                  {/* 1. Completed Original Sentence with Emerald #34D399 Correct Fill */}
                  <div className="rounded-xl bg-slate-900/92 border border-slate-700/85 px-6 py-4 space-y-2">
                    <div className="text-xs xl:text-sm font-extrabold uppercase tracking-wider text-sky-300">
                      1. CÂU GỐC HOÀN CHỈNH · {question.section}
                    </div>
                    <div className="whitespace-normal break-words">
                      <FormattedQuestion
                        text={question.question}
                        filledAnswer={options[question.correctIndex]}
                        sizeClassName="text-[22px] xl:text-[26px] leading-[1.5]"
                        highlightKeywords
                      />
                    </div>
                  </div>

                  {/* 2. Verbatim Correct Answer (26px bold) + Direct Wrong Answer Comparison */}
                  <div className="rounded-xl bg-emerald-950/80 border-2 border-[#34D399]/85 px-6 py-4 space-y-2 shadow-[0_0_26px_rgba(52,211,153,0.22)]">
                    <div className="flex items-center gap-2 text-xs xl:text-sm font-black uppercase tracking-wider text-[#34D399]">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>2. ĐÁP ÁN ĐÚNG NGUYÊN VĂN</span>
                    </div>
                    <div className="text-[24px] xl:text-[26px] font-black text-white leading-snug whitespace-normal break-words">
                      {OPTION_LETTERS[question.correctIndex]}. {options[question.correctIndex]}
                    </div>
                    {wrongSelectedText && (
                      <div className="pt-1.5 border-t border-emerald-500/30 text-base xl:text-lg font-bold text-rose-300/90 line-through whitespace-normal break-words">
                        Đáp án vừa chọn: {wrongSelectedText}
                      </div>
                    )}
                  </div>

                  {/* 3. Vietnamese Grammar Explanation / Translation / Formula (22px-24px, line-height 1.6, framed keywords) */}
                  <div className="rounded-xl bg-slate-900/90 border border-amber-400/55 px-6 py-4 space-y-2">
                    <div className="text-xs xl:text-sm font-black uppercase tracking-wider text-amber-300">
                      3. GIẢI THÍCH TIẾNG VIỆT · DỊCH NGHĨA &amp; CÔNG THỨC NGỮ PHÁP
                    </div>
                    <FormattedExplanation
                      text={explanationText}
                      className="text-[22px] xl:text-[24px] leading-[1.6]"
                    />
                  </div>

                  {/* 4. Bottom Action Bar with Tactile 3D Next Question CTA */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleReadCorrectSentence}
                        className={`tv-focusable btn-3d-cta flex items-center gap-2 rounded-xl border-2 px-5 py-3 text-base xl:text-lg font-extrabold cursor-pointer whitespace-nowrap ${
                          isSpeaking
                            ? 'bg-sky-400 border-sky-200 text-slate-950'
                            : 'bg-slate-800 hover:bg-slate-700 border-sky-400/70 text-sky-100'
                        }`}
                        style={{ '--cta-ledge': '#0f172a' } as React.CSSProperties}
                      >
                        <Volume2 className={`h-5 w-5 ${isSpeaking ? 'animate-pulse' : ''}`} />
                        <span>Đọc Lại Câu Đúng [R]</span>
                      </button>

                      {hasListening && (
                        <button
                          type="button"
                          onClick={() => listeningAudioService.togglePlay()}
                          className="btn-juice flex items-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 px-4 py-3 text-sm xl:text-base font-bold text-cyan-200 cursor-pointer whitespace-nowrap"
                        >
                          <Volume2 className="h-4 w-4" />
                          <span>Nghe lại băng</span>
                        </button>
                      )}

                      {hasTranscript && (
                        <button
                          type="button"
                          onClick={handleToggleTranscript}
                          className="btn-juice flex items-center gap-1.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-500 hover:text-slate-950 border border-emerald-400/60 px-4 py-3 text-sm xl:text-base font-bold text-emerald-300 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <FileText className="h-4 w-4" />
                          <span>Xem Transcript [T]</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleConfirmContinue}
                      className="tv-focusable btn-3d-cta clip-angled-sm bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-300 px-8 py-3.5 text-lg xl:text-xl font-black text-slate-950 whitespace-nowrap cursor-pointer"
                      style={{ '--cta-ledge': '#0369a1' } as React.CSSProperties}
                    >
                      {stasisTriggeredNotice
                        ? 'Trả Lời Câu Mới ➔ (Space / Enter)'
                        : 'Câu Tiếp Theo ➔ (Space / Enter)'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* FULLSCREEN READING PASSAGE OVERLAY (90% TV Screen — Tab / Esc to close) */}
          {passageZoomOpen && hasPassage && question.passage && (
            <ReadingPassageFullscreenModal
              passage={question.passage}
              accentColor={elMeta.color}
              fontSize={passageFontSize}
              onChangeFontSize={setPassageFontSize}
              groupPosition={groupMeta.position}
              groupTotal={groupMeta.total}
              isReadingAloud={isReadingPassageAloud}
              onToggleReadPassage={handleToggleReadPassage}
              onClose={() => setPassageZoomOpen(false)}
            />
          )}

          {/* LISTENING TRANSCRIPT OVERLAY (T / Esc to close) */}
          {transcriptOpen && hasTranscript && question.transcript && (
            <ListeningTranscriptModal
              transcript={question.transcript}
              activeLineIndex={listeningState.activeLineIndex}
              isPlaying={isListeningPlaying}
              onClose={() => setTranscriptOpen(false)}
            />
          )}
        </div>
      </StageBackdrop>
    </div>
  );
};
