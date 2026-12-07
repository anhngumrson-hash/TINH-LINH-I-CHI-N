import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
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
  Volume2,
  XCircle,
} from 'lucide-react';
import { getQuestionOptions, getSelectionKey } from '../../data/questions';
import { REGION_MAP } from '../../data/regions';
import { audioEngine } from '../../services/audioEngine';
import { driveAssetStore } from '../../services/driveAssetStore';
import {
  listeningAudioService,
  ListeningPlaybackState,
} from '../../services/listeningAudioService';
import { questionDeck } from '../../services/questionDeck';
import { ttsService } from '../../services/ttsService';
import {
  BattlePhase,
  ELEMENT_META,
  Monster,
  PartyMatchState,
  QuestionItem,
  RARITY_META,
  RegionId,
  SaveData,
  ShopItemId,
} from '../../types/game';
import { CaptureOrbSprite, ItemSprite, TrainerAvatarSprite } from '../art/AnimeUiSprites';
import { MonsterArtwork } from '../art/MonsterArtwork';
import { StageBackdrop } from '../art/StageBackdrop';
import {
  BattleVfxLayer,
  CircularEnergyTimer,
  FloatingRewardItem,
} from '../battle/BattleVfxLayer';
import { FormattedQuestion } from '../battle/FormattedQuestion';
import {
  ListeningPlayerBar,
  ListeningTranscriptModal,
} from '../battle/ListeningPlayerBar';
import {
  ReadingPassageFullscreenModal,
  ReadingPassagePanel,
} from '../battle/ReadingPassagePanel';
import { UtilityControls } from '../common/UtilityControls';

interface BattleStageScreenProps {
  mode: 'solo' | 'party';
  regionId: RegionId | 'all';
  save: SaveData;
  activeQuestionPool: QuestionItem[];
  partyMatch: PartyMatchState | null;
  onUpdatePartyMatch: (next: PartyMatchState) => void;
  onFinishPartyMatch: (finalMatch: PartyMatchState) => void;
  onConsumeOrb: () => void;
  onConsumeHeart: () => void;
  onConsumeSupportItem: (item: Exclude<ShopItemId, 'orb'>) => boolean;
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
  registerBattleController: (ctrl: {
    selectAnswer: (idx: 0 | 1 | 2 | 3) => void;
    useItem: (item: Exclude<ShopItemId, 'orb'>) => void;
    confirmContinue: () => void;
    readQuestion: () => void;
    togglePassageZoom: () => void;
    toggleTranscript: () => void;
    handleEscape: () => boolean;
  } | null) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const BattleStageScreen: React.FC<BattleStageScreenProps> = ({
  mode,
  regionId,
  save,
  activeQuestionPool,
  partyMatch,
  onUpdatePartyMatch,
  onFinishPartyMatch,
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
  const [eliminatedIndices, setEliminatedIndices] = useState<number[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [soloCombo, setSoloCombo] = useState<number>(0);
  const [lastReward, setLastReward] = useState<{ gold: number; score: number; isNew: boolean }>({
    gold: 0,
    score: 0,
    isNew: false,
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
  const [floatingRewards, setFloatingRewards] = useState<FloatingRewardItem[]>([]);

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

  const timersRef = useRef<number[]>([]);
  const lastUrgentSecRef = useRef<number>(-1);
  const partyMatchRef = useRef<PartyMatchState | null>(partyMatch);
  useEffect(() => {
    partyMatchRef.current = partyMatch;
  }, [partyMatch]);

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

  const activeRegionInfo = REGION_MAP[monster.regionId] ?? REGION_MAP.forest;
  const elMeta = ELEMENT_META[monster.element];
  const rarityMeta = RARITY_META[monster.rarity];
  const options = getQuestionOptions(question);

  const hasPassage = Boolean(question?.passage?.trim());
  const hasListening = Boolean(question?.audioUrl?.trim() || question?.transcript?.trim());
  const hasTranscript = Boolean(question?.transcript?.trim());
  const isListeningPlaying = hasListening && listeningState.status === 'playing';

  const isTimerFrozen = Date.now() < frozenUntil || isListeningPlaying || readingPrepPaused;
  const timerFreezeLabel = isListeningPlaying
    ? 'ĐANG NGHE'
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

  // Pronounce current English question via Web Speech API OR toggle Listening player if Listening question
  const handleReadQuestion = useCallback(() => {
    if (hasListening) {
      ttsService.stop();
      setIsReadingPassageAloud(false);
      listeningAudioService.togglePlay();
      return;
    }
    setIsReadingPassageAloud(false);
    ttsService.speak(question.question, save.teaching, save.audio.muted, setIsSpeaking);
  }, [hasListening, question.question, save.audio.muted, save.teaching]);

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

  // Auto-read question when entering QUESTION phase if enabled (skip when Listening track is present)
  useEffect(() => {
    if (phase === 'QUESTION' && save.teaching.ttsAutoRead && !hasListening) {
      ttsService.speak(question.question, save.teaching, save.audio.muted, setIsSpeaking);
    }
    return () => {
      if (phase !== 'QUESTION') {
        ttsService.stop();
        setIsReadingPassageAloud(false);
      }
    };
  }, [hasListening, phase, question.id, question.question, save.audio.muted, save.teaching]);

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

    if (!forceRestart && mode === 'solo' && (save.inventory.orbs <= 0 || save.hearts <= 0)) {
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
    onQuestionDrawn();
    setShieldsLeft(rolled.shieldLayers);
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
    save.inventory.orbs,
    save.teaching.questionOrder,
    schedule,
  ]);

  // Trigger initial encounter on mount
  useEffect(() => {
    startEncounter();
    return () => clearScheduledTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Restart current active test immediately from Question 1 (and reset Party match if in 2-team mode)
  const handleRestartFromFirstQuestion = useCallback(() => {
    audioEngine.playSfx('click');
    listeningAudioService.stop();
    questionDeck.resetHistory(activeTestKey);
    onRestartTestFromStart();
    setSoloCombo(0);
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
      if (current.currentRound >= current.config.totalRounds) {
        onFinishPartyMatch(current);
        return;
      }
      const nextMatch: PartyMatchState = {
        ...current,
        currentRound: current.currentRound + 1,
        activeTeamIndex: current.activeTeamIndex === 0 ? 1 : 0,
      };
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

      if (mode === 'solo') {
        setSoloCombo(0);
        onConsumeOrb();
        onConsumeHeart();
        onRecordAnswerStat(false, 0);
      } else if (partyMatchRef.current) {
        const cur = partyMatchRef.current;
        const teams: PartyMatchState['teams'] = [
          { ...cur.teams[0] },
          { ...cur.teams[1] },
        ];
        teams[cur.activeTeamIndex].combo = 0;
        onUpdatePartyMatch({ ...cur, teams });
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
          setPhase('EXPLAIN');
        }, 1680);
      } else {
        schedule(() => {
          setExplainCountdown(3);
          setPhase('EXPLAIN');
        }, 950);
      }
    },
    [
      clearScheduledTimers,
      mode,
      onConsumeHeart,
      onConsumeOrb,
      onRecordAnswerStat,
      onUpdatePartyMatch,
      schedule,
      stasisActive,
    ]
  );

  // Countdown Timer Loop during QUESTION phase (freezes automatically during Listening playback, Reading prep pause, or Time Crystal)
  useEffect(() => {
    if (phase !== 'QUESTION' || isUnlimitedTime) return;
    lastUrgentSecRef.current = -1;

    const interval = window.setInterval(() => {
      if (Date.now() < frozenUntil || isListeningPlaying || readingPrepPaused) return;
      setTimeLeft((prev) => {
        const next = Math.max(0, +(prev - 0.1).toFixed(1));
        const sec = Math.ceil(next);
        if (sec <= 5 && sec > 0 && sec !== lastUrgentSecRef.current) {
          lastUrgentSecRef.current = sec;
          audioEngine.playSfx('tick');
        }
        if (next <= 0) {
          window.clearInterval(interval);
          triggerFailSequence(true);
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [frozenUntil, isListeningPlaying, isUnlimitedTime, phase, readingPrepPaused, triggerFailSequence]);

  // Explanation Card Auto-Advance ONLY when Teacher Pause Mode is OFF
  useEffect(() => {
    if (phase !== 'EXPLAIN') return;
    if (save.teaching.teacherPauseMode) return; // Giáo viên bấm Space/Enter thủ công

    const id = window.setInterval(() => {
      setExplainCountdown((c) => {
        if (c <= 1) {
          window.clearInterval(id);
          advanceAfterEncounter();
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [advanceAfterEncounter, phase, save.teaching.teacherPauseMode]);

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

      // Check Boss Energy Shields first
      if (shieldsLeft > 0) {
        const remaining = shieldsLeft - 1;
        setShieldsLeft(remaining);
        setPhase('SHIELD_BREAK');
        audioEngine.playSfx('shield_break');
        setComboPopKey((k) => k + 1);

        let comboNow = 1;
        if (mode === 'solo') {
          const nextCombo = soloCombo + 1;
          comboNow = nextCombo;
          setSoloCombo(nextCombo);
          onRecordAnswerStat(true, nextCombo);
        } else if (partyMatchRef.current) {
          const cur = partyMatchRef.current;
          const teams: PartyMatchState['teams'] = [
            { ...cur.teams[0] },
            { ...cur.teams[1] },
          ];
          const t = teams[cur.activeTeamIndex];
          t.combo += 1;
          comboNow = t.combo;
          t.correctCount += 1;
          t.score += 75;
          onUpdatePartyMatch({ ...cur, teams });
        }

        const shieldFloaters: Array<Omit<FloatingRewardItem, 'id'>> = [
          { text: 'PHÁ KHIÊN!', tone: 'shield', offsetX: 0, delayMs: 0 },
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

      // FINAL CORRECT -> LAUNCH 6-BEAT CAPTURE SEQUENCE!
      const isNewCatch = !save.captured[monster.id];
      let earnedGold = 0;
      let earnedScore = monster.scoreReward;
      let nextComboValue = 1;

      if (mode === 'solo') {
        const nextCombo = soloCombo + 1;
        nextComboValue = nextCombo;
        setSoloCombo(nextCombo);
        const comboMult = 1 + Math.min(1.5, (nextCombo - 1) * 0.2);
        const rarityMult = monster.rarity === 'rare' ? 2 : 1;
        earnedGold = Math.round(monster.goldReward * rarityMult * comboMult);
        onConsumeOrb();
        onRecordCapture(monster, earnedGold, monster.scoreReward, nextCombo);
        onRecordAnswerStat(true, nextCombo);
      } else if (partyMatchRef.current) {
        const cur = partyMatchRef.current;
        const teams: PartyMatchState['teams'] = [
          { ...cur.teams[0] },
          { ...cur.teams[1] },
        ];
        const t = teams[cur.activeTeamIndex];
        t.combo += 1;
        nextComboValue = t.combo;
        t.correctCount += 1;
        t.capturedCount += 1;
        const comboBonus = Math.min(150, (t.combo - 1) * 30);
        earnedScore = monster.scoreReward + comboBonus;
        t.score += earnedScore;
        onUpdatePartyMatch({ ...cur, teams });
      }

      setComboPopKey((k) => k + 1);
      setLastReward({ gold: earnedGold, score: earnedScore, isNew: isNewCatch });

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
                { text: `+${monster.scoreReward} EXP`, tone: 'score', offsetX: 78, delayMs: 90 },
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
      clearScheduledTimers,
      eliminatedIndices,
      loadNextQuestionForSameMonster,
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
      soloCombo,
      triggerFailSequence,
    ]
  );

  // Support Items [Q] 50/50, [W] Time Crystal +10s & Freeze 3s, [E] Stasis Net
  const handleUseItem = useCallback(
    (item: Exclude<ShopItemId, 'orb'>) => {
      if (phase !== 'QUESTION') return;

      if (item === 'fifty_fifty' && eliminatedIndices.length > 0) return;
      if (item === 'stasis_net' && stasisActive) return;

      if (mode === 'solo') {
        const ok = onConsumeSupportItem(item);
        if (!ok) {
          audioEngine.playSfx('fail');
          return;
        }
      }

      audioEngine.playSfx('item_use');

      const labelMap: Record<Exclude<ShopItemId, 'orb'>, string> = {
        fifty_fifty: 'CẦU 50/50 — CHÉM LOẠI 2 ĐÁP ÁN SAI!',
        time_crystal: 'TINH THỂ THỜI GIAN — +10 GIÂY & ĐÓNG BĂNG!',
        stasis_net: 'LƯỚI GIỮ CHÂN — KHÓA NĂNG LƯỢNG TINH LINH!',
      };

      setItemCutInText(labelMap[item]);
      schedule(() => setItemCutInText(null), 550);

      if (item === 'fifty_fifty') {
        const wrongIndices = [0, 1, 2, 3].filter((i) => i !== question.correctIndex);
        const shuffled = wrongIndices.sort(() => Math.random() - 0.5).slice(0, 2);
        setShowSlashFx(true);
        schedule(() => setShowSlashFx(false), 450);
        setEliminatedIndices(shuffled);
      } else if (item === 'time_crystal') {
        setTimeLeft((t) => t + 10);
        setMaxTime((m) => Math.max(m, timeLeft + 10));
        setFrozenUntil(Date.now() + 3000);
      } else if (item === 'stasis_net') {
        setStasisActive(true);
      }
    },
    [
      eliminatedIndices.length,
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
      useItem: handleUseItem,
      confirmContinue: handleConfirmContinue,
      readQuestion: handleReadQuestion,
      togglePassageZoom: handleTogglePassageZoom,
      toggleTranscript: handleToggleTranscript,
      handleEscape,
    });
    return () => registerBattleController(null);
  }, [
    handleConfirmContinue,
    handleEscape,
    handleReadQuestion,
    handleSelectAnswer,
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

  // Smart Auto-Scale for Answer Text (handles long Sentence Transformation answers gracefully without clipping!)
  const maxOptionLength = Math.max(...options.map((o) => o.length));
  const optionFontClass =
    maxOptionLength > 52
      ? 'text-sm xl:text-[17px] leading-snug'
      : maxOptionLength > 34
        ? 'text-base xl:text-[19px] leading-snug'
        : 'text-lg xl:text-[22px] leading-tight';

  const monsterHoverTiltDeg =
    phase === 'QUESTION' && hoveredOptionIdx !== null
      ? hoveredOptionIdx % 2 === 0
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

  return (
    <div
      className={`h-screen w-screen overflow-hidden ${
        phase === 'ANSWER_WRONG'
          ? 'animate-camera-shake'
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
          urgent={isUrgent}
          itemCutInText={itemCutInText}
          showSlashFx={showSlashFx}
          floatingRewards={floatingRewards}
        />

        <div className="tv-safe-zone relative z-20 flex h-full w-full flex-col gap-2.5">
          {/* ==================== TOP STAGE AREA (58% HEIGHT) ==================== */}
          <div className="relative flex-[58] min-h-0 flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-700/40 bg-slate-950/20">
            {/* TOP HUD ROW */}
            <div className="relative z-20 flex items-start justify-between gap-4 p-3 xl:p-3.5">
              {/* TOP-LEFT HUD */}
              {mode === 'solo' ? (
                <div className="anime-glass clip-angled-sm flex items-center gap-3.5 px-4 py-2">
                  <TrainerAvatarSprite className="h-11 w-11 shrink-0 rounded-lg border border-sky-400/50" />
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2.5 text-sm font-bold text-white">
                      <span>{save.trainerName}</span>
                      <span aria-hidden="true" className="text-slate-500">·</span>
                      <span style={{ color: activeRegionInfo.accentColor }}>
                        {activeRegionInfo.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3.5 text-sm font-bold tabular-nums">
                      <span className="flex items-center gap-1.5 text-sky-300" title="Cầu Thu Phục">
                        <CaptureOrbSprite className="h-5 w-5" />
                        <span>{save.inventory.orbs}</span>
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
                            ? 'text-orange-400 scale-110 drop-shadow-[0_0_10px_rgba(249,115,22,0.8)]'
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
                        <span>Combo {currentComboDisplay}x</span>
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                partyMatch && (
                  <div className="anime-glass clip-angled-sm flex items-center gap-4 px-4 py-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-amber-300">
                        <span className="font-display">
                          VÒNG {partyMatch.currentRound}/{partyMatch.config.totalRounds}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          LƯỢT CỦA:{' '}
                          <strong className="text-white">
                            {partyMatch.teams[partyMatch.activeTeamIndex].name}
                          </strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        {partyMatch.teams.map((t, tIdx) => {
                          const active = partyMatch.activeTeamIndex === tIdx;
                          return (
                            <div
                              key={t.id}
                              className={`flex items-center gap-2 rounded-lg px-3 py-1 border transition-all ${
                                active
                                  ? t.id === 1
                                    ? 'bg-sky-500/25 border-sky-300 text-white'
                                    : 'bg-rose-500/25 border-rose-300 text-white'
                                  : 'bg-slate-900/60 border-slate-700/60 text-slate-400'
                              }`}
                            >
                              <span
                                className={`text-sm font-extrabold ${
                                  t.id === 1 ? 'text-sky-300' : 'text-rose-300'
                                }`}
                              >
                                {t.name}
                              </span>
                              <span className="font-display text-base font-black tabular-nums text-white">
                                {t.score}
                              </span>
                              <span className="text-xs text-slate-300 tabular-nums">
                                ({t.capturedCount} thú)
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )
              )}

              {/* TOP-RIGHT HUD: Monster Info + Shields + Circular Timer + TTS/Audio/Fullscreen */}
              <div className="flex items-start gap-2.5">
                <div className="anime-glass clip-angled-sm flex items-center gap-3.5 px-4 py-2">
                  <div className="text-right space-y-0.5">
                    <div className="flex items-center justify-end gap-2">
                      <span className="text-xs font-bold" style={{ color: elMeta.color }}>
                        {elMeta.label}
                      </span>
                      <span aria-hidden="true" className="text-slate-500">·</span>
                      <span className={`text-xs font-bold ${rarityMeta.textClass}`}>
                        {rarityMeta.label}
                      </span>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <span className="font-display text-base xl:text-lg font-black text-white">
                        {monster.name}
                      </span>
                      <span className="flex items-center text-amber-400">
                        {Array.from({ length: monster.stars }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                        ))}
                      </span>
                    </div>
                    {monster.shieldLayers > 0 && (
                      <div className="flex items-center justify-end gap-1.5 pt-0.5">
                        <Shield className="h-3.5 w-3.5 text-amber-300" />
                        <span className="text-xs font-bold text-amber-200 mr-1">
                          Khiên {shieldsLeft}/{monster.shieldLayers}
                        </span>
                        {Array.from({ length: monster.shieldLayers }).map((_, i) => (
                          <span
                            key={i}
                            className={`h-2 w-7 rounded-sm transition-all duration-300 ${
                              i < shieldsLeft
                                ? 'bg-gradient-to-r from-amber-300 to-orange-400 shadow-[0_0_10px_rgba(251,191,36,0.8)]'
                                : 'bg-slate-800 border border-slate-700'
                            }`}
                          />
                        ))}
                      </div>
                    )}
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

            {/* CENTER ARENA STAGE (Auto Split-Screen when Reading Passage exists!) */}
            <div className="relative flex flex-1 min-h-0 flex-col">
              <div
                className={`relative flex-1 min-h-0 ${
                  hasPassage
                    ? 'grid grid-cols-12 items-stretch gap-3 px-3 pb-2.5'
                    : 'flex items-center justify-center'
                }`}
              >
                {/* LEFT COLUMN (~58%): ANIME READING PASSAGE CARD (Split-Screen Mode) */}
                {hasPassage && question.passage && (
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
                )}

                {/* MONSTER ARENA (Full Center in Normal/Listening Mode | Right ~42% Column in Reading Split-Screen) */}
                <div
                  className={`relative flex items-center justify-center transition-transform duration-500 ease-out ${
                    hasPassage ? 'col-span-5 h-full min-h-0' : 'h-full w-full'
                  }`}
                  style={{
                    transform: isStageZoomed ? 'scale(1.15)' : 'scale(1)',
                  }}
                >
                  {/* Ground Pedestal & Shockwave */}
                  <div className="pointer-events-none absolute bottom-3 flex items-center justify-center">
                    <div
                      className={`${hasPassage ? 'h-10 w-52' : 'h-12 w-68'} rounded-full blur-md opacity-60`}
                      style={{
                        background: `radial-gradient(ellipse, ${elMeta.glow}, transparent 72%)`,
                      }}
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

                  {/* Monster Sprite (Solid Drawing: transform-origin bottom center + Rarity Timing + Hover Appeal) */}
                  {!isMonsterHidden && (
                    <div
                      className="origin-monster relative z-10 transition-transform duration-200 ease-out"
                      style={{
                        transform: `rotate(${monsterHoverTiltDeg}deg)`,
                      }}
                    >
                      <div
                        key={phase === 'ENCOUNTER' ? `drop-${encounterAnimKey}` : `pose-${phase === 'SHIELD_BREAK' ? shieldsLeft : 'main'}`}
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

                        <MonsterArtwork
                          monster={monster}
                          evolved={false}
                          className={
                            hasPassage
                              ? 'h-32 w-32 xl:h-44 xl:w-44'
                              : hasListening
                                ? 'h-32 w-32 xl:h-44 xl:w-44'
                                : 'h-44 w-44 xl:h-56 xl:w-56'
                          }
                        />
                      </div>
                    </div>
                  )}

                  {/* Ready Capture Orb at Bottom-Left (Plays 140ms Anticipation Pullback during ANSWER_RIGHT) */}
                  {!isOrbCentered &&
                    phase !== 'THROW_ARC' &&
                    phase !== 'MONSTER_ESCAPE' &&
                    phase !== 'EXPLAIN' && (
                      <div
                        className={`absolute z-10 flex items-center gap-2.5 ${
                          hasPassage
                            ? 'bottom-2 left-2'
                            : hasListening
                              ? 'bottom-2 left-8 xl:left-14'
                              : 'bottom-4 left-10 xl:left-16'
                        }`}
                      >
                        <div
                          className={
                            phase === 'ANSWER_RIGHT'
                              ? 'animate-orb-anticipation'
                              : 'animate-float-idle'
                          }
                        >
                          <CaptureOrbSprite
                            glowing={phase === 'ANSWER_RIGHT'}
                            className={hasPassage ? 'h-11 w-11 xl:h-14 xl:w-14' : 'h-14 w-14 xl:h-18 xl:w-18'}
                          />
                        </div>
                        <div className="text-xs font-semibold text-slate-300">
                          <div>{phase === 'ANSWER_RIGHT' ? 'Đang lấy đà...' : 'Cầu sẵn sàng'}</div>
                          <div className="text-sky-300">Giải đúng để thu phục!</div>
                        </div>
                      </div>
                    )}

                  {/* Beat 2: Parabolic Flying Capture Orb + 4 Motion-Trail Afterimages */}
                  {phase === 'THROW_ARC' && (
                    <>
                      {[28, 56, 84, 112].map((delayMs, idx) => (
                        <div
                          key={delayMs}
                          className="animate-orb-trail pointer-events-none absolute z-10"
                          style={
                            {
                              '--trail-delay': `${delayMs}ms`,
                              filter: `blur(${idx + 1}px)`,
                            } as React.CSSProperties
                          }
                        >
                          <div className="h-14 w-14 rounded-full bg-gradient-to-tr from-sky-400/75 via-cyan-200/70 to-amber-200/60" />
                        </div>
                      ))}
                      <div className="animate-orb-throw absolute z-20">
                        <div className="relative">
                          <div className="pointer-events-none absolute -inset-3 rounded-full bg-sky-400/55 blur-lg" />
                          <CaptureOrbSprite glowing className="h-20 w-20" />
                        </div>
                      </div>
                    </>
                  )}

                  {/* Beats 3–6 & Fail: Centered Capture Orb (Solid Drawing: transform-origin bottom center) */}
                  {isOrbCentered && (
                    <div
                      key={phase}
                      className={`origin-orb relative z-20 ${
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

              {/* LISTENING PLAYER BAR (Docked cleanly at bottom of Stage when Listening without Passage) */}
              {hasListening && !hasPassage && (
                <div className="relative z-20 px-3.5 pb-2.5 shrink-0">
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

              {/* Beat 6: CAPTURE SUCCESS BANNER (Joy & Delight Overshoot Bounce) */}
              {phase === 'CAPTURE_SUCCESS' && (
                <div className="animate-victory-banner absolute inset-x-0 bottom-3 z-30 flex justify-center px-6">
                  <div className="anime-glass clip-angled flex items-center justify-between gap-8 border-emerald-400/80 px-7 py-3.5 shadow-[0_0_45px_rgba(16,185,129,0.5)] max-w-3xl w-full">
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
                      <div className="flex items-center gap-3 text-sm font-bold text-slate-200 tabular-nums">
                        {mode === 'solo' ? (
                          <>
                            <span className="text-amber-300">+{lastReward.gold} Vàng</span>
                            <span aria-hidden="true" className="text-slate-500">·</span>
                            <span className="text-sky-300">+{monster.scoreReward} EXP</span>
                          </>
                        ) : (
                          <span className="text-amber-300">+{lastReward.score} Điểm cho đội</span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleConfirmContinue}
                      className="tv-focusable clip-angled-sm bg-emerald-400 hover:bg-emerald-300 px-6 py-3 text-base xl:text-lg font-black text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Tiếp Tục [Enter]
                    </button>
                  </div>
                </div>
              )}

              {/* EXPLANATION CARD OVERLAY (Supports Teacher Pause Mode!) */}
              {phase === 'EXPLAIN' && (
                <div className="animate-banner-in absolute inset-0 z-30 flex items-center justify-center bg-slate-950/72 px-6">
                  <div className="anime-glass clip-angled max-w-3xl w-full border-rose-400/70 p-5 xl:p-6 space-y-3.5 shadow-2xl">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2 text-rose-300 font-display text-base xl:text-lg font-black">
                        <XCircle className="h-5 w-5 shrink-0" />
                        <span>
                          {wasTimeout ? 'HẾT THỜI GIAN!' : 'CHƯA CHÍNH XÁC!'}
                          {stasisTriggeredNotice
                            ? ' · Lưới Giữ Chân đã giữ Tinh Linh ở lại!'
                            : ` · ${monster.name} đã thoát đi`}
                        </span>
                      </div>

                      {save.teaching.teacherPauseMode ? (
                        <span className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300 shrink-0">
                          <PauseCircle className="h-4 w-4" />
                          <span>CHẾ ĐỘ GIÁO VIÊN · TẠM DỪNG GIẢNG BÀI</span>
                        </span>
                      ) : (
                        <span className="font-display text-sm font-bold text-slate-300 tabular-nums shrink-0">
                          Tự chuyển sau {explainCountdown}s
                        </span>
                      )}
                    </div>

                    <div className="rounded-xl bg-emerald-950/60 border border-emerald-400/55 px-4 py-3">
                      <div className="text-xs font-bold tracking-wider text-emerald-300">
                        ĐÁP ÁN ĐÚNG
                      </div>
                      <div className="text-lg xl:text-xl font-extrabold text-white mt-0.5 leading-snug">
                        {OPTION_LETTERS[question.correctIndex]}. {options[question.correctIndex]}
                      </div>
                    </div>

                    <p className="text-base xl:text-lg leading-relaxed text-slate-100">
                      {question.explanation}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleReadQuestion}
                          className="flex items-center gap-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 px-3.5 py-2 text-sm font-bold text-sky-300 cursor-pointer whitespace-nowrap"
                        >
                          <Volume2 className="h-4 w-4" />
                          <span>{hasListening ? 'Nghe lại băng [R]' : 'Nghe lại câu hỏi [R]'}</span>
                        </button>

                        {hasTranscript && (
                          <button
                            type="button"
                            onClick={handleToggleTranscript}
                            className="flex items-center gap-1.5 rounded-lg bg-emerald-950/80 hover:bg-emerald-500 hover:text-slate-950 border border-emerald-400/60 px-3.5 py-2 text-sm font-bold text-emerald-300 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <FileText className="h-4 w-4" />
                            <span>Xem Transcript [T]</span>
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleConfirmContinue}
                        className="tv-focusable clip-angled-sm bg-sky-400 hover:bg-sky-300 px-7 py-3 text-base xl:text-lg font-black text-slate-950 whitespace-nowrap cursor-pointer"
                      >
                        {stasisTriggeredNotice ? 'Trả Lời Câu Mới [Space / Enter]' : 'Tiếp Tục [Space / Enter]'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* OUT OF ORBS / HEARTS MODAL */}
              {phase === 'OUT_OF_RESOURCES' && (
                <div className="animate-banner-in absolute inset-0 z-30 flex items-center justify-center bg-slate-950/80 px-6">
                  <div className="anime-glass clip-angled max-w-xl w-full border-amber-400/70 p-7 text-center space-y-5">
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
                        className="tv-focusable clip-angled-sm bg-amber-400 hover:bg-amber-300 px-6 py-3.5 text-base font-black text-slate-950 whitespace-nowrap cursor-pointer"
                      >
                        Đến Cửa Hàng
                      </button>
                      <button
                        type="button"
                        onClick={handleRestartFromFirstQuestion}
                        className="tv-focusable clip-angled-sm bg-emerald-400 hover:bg-emerald-300 px-6 py-3.5 text-base font-black text-slate-950 whitespace-nowrap cursor-pointer"
                      >
                        Chơi Lại Từ Câu 1
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          audioEngine.playSfx('click');
                          onGoToWorldMap();
                        }}
                        className="tv-focusable clip-angled-sm bg-sky-500 hover:bg-sky-400 px-6 py-3.5 text-base font-black text-slate-950 whitespace-nowrap cursor-pointer"
                      >
                        Về Bản Đồ (Nạp 5 Cầu)
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ==================== BOTTOM JRPG QUESTION PANEL (42% HEIGHT) ==================== */}
          <div className="flex-[42] min-h-0 anime-glass clip-angled flex flex-col justify-between gap-2 p-3.5 xl:p-4">
            {/* Compact Top Metadata Strip: [Tên Bài Kiểm Tra] • [Nhãn dạng bài section] • [Câu X / Tổng số câu] + Chơi lại + Nút Loa [R] */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-700/60 pb-1.5">
              <div className="flex items-center gap-2 text-xs xl:text-sm font-bold min-w-0">
                <span className="text-sky-300 shrink-0">{question.className}</span>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-white truncate">{question.testName}</span>
                <span aria-hidden="true" className="text-slate-500">•</span>
                <span className="text-amber-300 shrink-0">{question.section}</span>
                <span aria-hidden="true" className="text-slate-500">•</span>
                <span className="font-display text-emerald-300 tabular-nums shrink-0">
                  Câu {questionIndexDisplay} / {totalQuestionsInTest}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleRestartFromFirstQuestion}
                  title="Đặt lại bài kiểm tra hiện tại về Câu 1 và bắt đầu lại ngay"
                  className="tv-focusable flex items-center gap-1.5 rounded-md border border-amber-400/50 bg-slate-900/90 hover:bg-amber-400 hover:text-slate-950 px-2.5 py-1 text-xs xl:text-sm font-bold text-amber-200 transition-colors shrink-0 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Chơi lại từ câu 1</span>
                </button>

                <button
                  type="button"
                  onClick={handleReadQuestion}
                  title="Đọc phát âm Tiếng Anh (Phím R)"
                  className={`tv-focusable flex items-center gap-1.5 rounded-md border px-3 py-1 text-xs xl:text-sm font-bold transition-all shrink-0 cursor-pointer ${
                    isSpeaking
                      ? 'bg-sky-400 border-sky-200 text-slate-950 shadow-[0_0_16px_rgba(56,189,248,0.8)]'
                      : 'bg-slate-900/90 border-sky-400/50 text-sky-300 hover:bg-slate-800'
                  }`}
                >
                  <Volume2 className={`h-4 w-4 ${isSpeaking ? 'animate-pulse' : ''}`} />
                  <span>Phát âm</span>
                  <span className="font-display text-[11px] opacity-80">[R]</span>
                </button>
              </div>
            </div>

            {/* Smart Formatted English Question Prompt (Stagger Step 0: Slides up first) */}
            <div
              key={`q-${questionAnimKey}`}
              className="animate-question-in flex items-center gap-3 min-h-[54px] py-0.5"
            >
              {question.imageUrl && (
                <img
                  src={driveAssetStore.resolveQuestionImageUrl(question.imageUrl)}
                  alt="Minh họa câu hỏi"
                  referrerPolicy="no-referrer"
                  className="h-14 w-20 rounded-lg object-cover border border-slate-600 shrink-0"
                />
              )}
              <div className="min-w-0 flex-1">
                <FormattedQuestion text={question.question} />
              </div>
            </div>

            {/* 2x2 Answers Grid (Left 9 cols, 45ms Staggered Entrance + Tactile Squash + Wrong Head-Shake) */}
            <div className="grid flex-1 grid-cols-12 gap-2.5 min-h-0">
              <div className="col-span-9 grid grid-cols-2 grid-rows-2 gap-2 min-h-0">
                {options.map((opt, idx) => {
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

                  let stateStyle =
                    'bg-slate-900/85 border-slate-700/70 text-slate-100 hover:bg-slate-800/95 hover:border-sky-400 hover:shadow-[0_6px_22px_rgba(56,189,248,0.28)]';

                  if (isEliminated) {
                    stateStyle = 'bg-slate-950/50 border-slate-800 text-slate-600 line-through opacity-40 cursor-not-allowed';
                  } else if (isRightReveal) {
                    stateStyle =
                      'bg-emerald-500/30 border-emerald-300 text-white shadow-[0_0_28px_rgba(16,185,129,0.72)] scale-[1.02]';
                  } else if (isWrongReveal) {
                    stateStyle =
                      'animate-answer-headshake bg-rose-500/30 border-rose-400 text-white shadow-[0_0_26px_rgba(244,63,94,0.65)]';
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
                          '--stagger-delay': `${(idx + 1) * 45}ms`,
                        } as React.CSSProperties
                      }
                      className={`tv-focusable btn-juice ${
                        !isWrongReveal ? 'animate-option-stagger' : ''
                      } clip-angled-sm flex items-center justify-between gap-2.5 border px-3.5 py-2 text-left cursor-pointer min-h-0 ${stateStyle}`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span
                          className={`juice-badge font-display flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sm font-black ${
                            isRightReveal
                              ? 'bg-emerald-400 text-slate-950'
                              : isWrongReveal
                                ? 'bg-rose-500 text-white'
                                : 'bg-slate-800 text-sky-300 border border-slate-600'
                          }`}
                        >
                          {OPTION_LETTERS[idx]}
                        </span>
                        <span className={`font-bold line-clamp-2 ${optionFontClass}`}>
                          {opt}
                        </span>
                      </div>
                      <span className="flex items-center gap-1 shrink-0">
                        {isRightReveal && <CheckCircle2 className="h-5 w-5 text-emerald-300" />}
                        {isWrongReveal && <XCircle className="h-5 w-5 text-rose-300" />}
                        <span className="juice-badge font-display text-xs font-bold text-slate-400">
                          [{idx + 1}]
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 3 Support Items Column [Q] [W] [E] */}
              <div className="col-span-3 flex flex-col justify-between gap-1.5 min-h-0">
                {(
                  [
                    {
                      id: 'fifty_fifty',
                      key: 'Q',
                      label: 'Cầu 50/50',
                      count: save.inventory.fifty_fifty,
                      used: eliminatedIndices.length > 0,
                      accent: 'hover:border-amber-400',
                    },
                    {
                      id: 'time_crystal',
                      key: 'W',
                      label: 'Tinh Thể +10s',
                      count: save.inventory.time_crystal,
                      used: isUnlimitedTime,
                      accent: 'hover:border-cyan-400',
                    },
                    {
                      id: 'stasis_net',
                      key: 'E',
                      label: 'Lưới Giữ Chân',
                      count: save.inventory.stasis_net,
                      used: stasisActive,
                      accent: 'hover:border-emerald-400',
                    },
                  ] as const
                ).map((item) => {
                  const available = mode === 'party' ? !item.used : item.count > 0 && !item.used;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={phase !== 'QUESTION' || !available}
                      onClick={() => handleUseItem(item.id)}
                      className={`tv-focusable btn-juice clip-angled-sm flex flex-1 items-center justify-between gap-2 border px-3 py-1 text-left cursor-pointer ${
                        available && phase === 'QUESTION'
                          ? `bg-slate-900/90 border-slate-700/80 text-slate-100 ${item.accent}`
                          : 'bg-slate-950/60 border-slate-800 text-slate-500 opacity-55 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <ItemSprite itemId={item.id} className="juice-badge h-6 w-6 shrink-0" />
                        <span className="text-xs xl:text-sm font-bold truncate">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 font-display text-xs font-extrabold tabular-nums">
                        <span className="text-amber-300">
                          {mode === 'party' ? (item.used ? 'ĐÃ DÙNG' : 'SẴN') : `×${item.count}`}
                        </span>
                        <span className="juice-badge text-slate-400">[{item.key}]</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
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
