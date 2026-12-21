import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Cloud, WifiOff } from 'lucide-react';
import { ClassroomBlackoutOverlay } from './components/common/ClassroomFloatingDock';
import { BattleStageScreen } from './components/screens/BattleStageScreen';
import { MonsterDexScreen } from './components/screens/MonsterDexScreen';
import { PartySetupScreen } from './components/screens/PartySetupScreen';
import { PartyVictoryScreen } from './components/screens/PartyVictoryScreen';
import { QuestionManagerScreen } from './components/screens/QuestionManagerScreen';
import { SettingsScreen } from './components/screens/SettingsScreen';
import { ShopScreen } from './components/screens/ShopScreen';
import { TITLE_MENU_ITEMS, TitleScreen } from './components/screens/TitleScreen';
import { WorldMapScreen } from './components/screens/WorldMapScreen';
import { buildRegionStages } from './components/world/StageSelectModal';
import { getTeamMascot } from './config/assetsConfig';
import {
  DEFAULT_ACTIVE_SELECTION,
  filterQuestionsBySelection,
  getSelectionKey,
} from './data/questions';
import { REGIONS } from './data/regions';
import { GameControlAction, useGameControls } from './hooks/useGameControls';
import { audioEngine } from './services/audioEngine';
import { driveAssetStore, useDriveAssetsVersion } from './services/driveAssetStore';
import {
  createInitialDriveStatus,
  fetchDriveExamById,
  fetchDriveExamCatalog,
  fetchGoogleDriveAssets,
  fetchGoogleDriveQuestions,
  getStoredDriveSyncUrl,
  mergeDriveQuestionsIntoBank,
  mergeSingleDriveExamIntoBank,
  pruneRemovedDriveExamsFromBank,
  resolveExamClassAndTest,
  saveCachedDriveMeta,
  saveDriveSyncUrl,
} from './services/googleDriveSync';
import { imagePreloader } from './services/imagePreloader';
import { listeningAudioService } from './services/listeningAudioService';
import { questionDeck } from './services/questionDeck';
import {
  DEFAULT_SAVE_DATA,
  loadSaveData,
  persistSaveData,
  resetClassroomProgress,
  SHOP_CATALOG,
} from './services/saveStore';
import {
  ActiveTestSelection,
  AudioSettings,
  BattleStageLaunch,
  CaptureOrbTier,
  DriveExamListItem,
  DriveSyncedFileSummary,
  DriveSyncStatus,
  MissedQuestionRecord,
  Monster,
  PartyConfig,
  PartyMatchState,
  QuestionItem,
  RegionId,
  SaveData,
  ScreenId,
  SectionAccuracyMap,
  ShopItemId,
  TeachingSettings,
} from './types/game';
import { resolveTieBySubstats } from './utils/scoringEngine';

interface AnimeToastState {
  id: number;
  type: 'ok' | 'warn';
  text: string;
}

const BASIC_ORB_UNIT_PRICE =
  SHOP_CATALOG.find((item) => item.id === 'orb')?.price ?? 45;
const AUTO_BUY_ORB_PACK_SIZE = 5;

export default function App() {
  const driveAssetsVersion = useDriveAssetsVersion();
  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const saveRef = useRef<SaveData>(save);
  saveRef.current = save;
  const [screen, setScreen] = useState<ScreenId>('title');
  const [titleFocusIndex, setTitleFocusIndex] = useState<number>(0);
  const [mapFocusIndex, setMapFocusIndex] = useState<number>(0);
  const [battleMode, setBattleMode] = useState<'solo' | 'party'>('solo');
  const [activeBattleRegion, setActiveBattleRegion] = useState<RegionId | 'all'>('forest');
  const [activeStageLaunch, setActiveStageLaunch] = useState<BattleStageLaunch | null>(null);
  const [partyMatch, setPartyMatch] = useState<PartyMatchState | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [blackout, setBlackout] = useState<boolean>(false);
  const [progressVersion, setProgressVersion] = useState<number>(0);
  const [driveStatus, setDriveStatus] = useState<DriveSyncStatus>(() =>
    createInitialDriveStatus(save.questionBank)
  );
  const driveStatusRef = useRef<DriveSyncStatus>(driveStatus);
  driveStatusRef.current = driveStatus;
  const [toast, setToast] = useState<AnimeToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const battleControllerRef = useRef<{
    selectAnswer: (idx: 0 | 1 | 2 | 3) => void;
    selectOrbTier: (tier: CaptureOrbTier) => void;
    useItem: (item: Exclude<ShopItemId, 'orb' | 'great_orb' | 'master_orb'>) => void;
    confirmContinue: () => void;
    readQuestion: () => void;
    toggleExplain: () => void;
    togglePassageZoom: () => void;
    toggleTranscript: () => void;
    teacherAdjustTeamScore: (teamIndex: 0 | 1, delta: number) => void;
    handleEscape: () => boolean;
  } | null>(null);

  const activeQuestionPool = useMemo(
    () => filterQuestionsBySelection(save.questionBank, save.activeSelection),
    [save.questionBank, save.activeSelection]
  );

  const showAnimeToast = useCallback((type: 'ok' | 'warn', text: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), type, text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Tải chi tiết 1 đề thi theo nhu cầu qua ?action=get&id=<encodeURIComponent(exam.id)>
  const loadDriveExamByCatalogItem = useCallback(
    async (
      exam: DriveExamListItem,
      options?: {
        activate?: boolean;
        navigateToMap?: boolean;
        overrideUrl?: string;
        silent?: boolean;
      }
    ): Promise<boolean> => {
      const effectiveUrl =
        options?.overrideUrl || driveStatusRef.current.syncUrl || getStoredDriveSyncUrl();
      if (!effectiveUrl) {
        if (!options?.silent) {
          showAnimeToast('warn', 'Chưa cấu hình đường dẫn Google Apps Script để tải đề.');
        }
        return false;
      }

      setDriveStatus((prev) => ({
        ...prev,
        loadingExamId: exam.id,
        errorMessage: undefined,
      }));

      const res = await fetchDriveExamById(effectiveUrl, exam);
      if (!res.ok || res.questions.length === 0) {
        setDriveStatus((prev) => ({
          ...prev,
          loadingExamId: prev.loadingExamId === exam.id ? null : prev.loadingExamId,
          errorMessage: res.error,
        }));
        if (!options?.silent) {
          audioEngine.playSfx('fail');
          showAnimeToast(
            'warn',
            res.error || `Không thể tải đề "${exam.title || exam.name}" từ Google Drive.`
          );
        }
        return false;
      }

      const mergedBank = mergeSingleDriveExamIntoBank(
        saveRef.current.questionBank,
        exam.id,
        res.questions
      );
      const nextSelection: ActiveTestSelection = options?.activate
        ? { className: res.className, testName: res.testName }
        : saveRef.current.activeSelection;

      const nextSave: SaveData = {
        ...saveRef.current,
        questionBank: mergedBank,
        activeSelection: nextSelection,
      };
      saveRef.current = nextSave;
      setSave(nextSave);
      setProgressVersion((v) => v + 1);

      const totalDriveQuestions = mergedBank.filter((q) => q.source === 'google_drive').length;
      const prevStatus = driveStatusRef.current;
      const updatedFiles: DriveSyncedFileSummary[] = prevStatus.files.some(
        (f) => f.fileId === exam.id
      )
        ? prevStatus.files.map((f) =>
            f.fileId === exam.id
              ? {
                  ...f,
                  ...(res.fileSummary || {}),
                  fallbackClassName: res.className,
                  fallbackTestName: res.testName,
                  questionCount: res.questions.length,
                  loaded: true,
                }
              : f
          )
        : res.fileSummary
          ? [res.fileSummary, ...prevStatus.files]
          : prevStatus.files;

      const updatedCatalog: DriveExamListItem[] = (prevStatus.catalog || []).map((item) =>
        item.id === exam.id
          ? {
              ...item,
              format: res.format,
              meta: {
                ...(item.meta || {}),
                className: res.className,
                testName: res.testName,
                questionCount: res.questions.length,
              },
            }
          : item
      );

      saveCachedDriveMeta({
        folderName: prevStatus.folderName,
        lastSyncedAt: prevStatus.lastSyncedAt,
        files: updatedFiles,
        catalog: updatedCatalog,
        audioFiles: prevStatus.audioFiles,
      });

      setDriveStatus((prev) => ({
        ...prev,
        files: updatedFiles,
        catalog: updatedCatalog,
        loadingExamId: prev.loadingExamId === exam.id ? null : prev.loadingExamId,
        totalDriveQuestions,
      }));

      if (!options?.silent) {
        audioEngine.playSfx('correct');
        showAnimeToast(
          'ok',
          `Đã tải đề "${res.testName}" (${res.format.toUpperCase()} · ${res.questions.length} câu)!`
        );
      }

      if (options?.navigateToMap) {
        setScreen('world_map');
      }
      return true;
    },
    [showAnimeToast]
  );

  // Core Google Drive Folder Sync handler (ưu tiên ?action=list mở trang nhanh + tải chi tiết đề đang chọn qua ?action=get)
  const syncGoogleDrive = useCallback(
    async (overrideUrl?: string, isStartup = false) => {
      const effectiveUrl =
        overrideUrl !== undefined
          ? saveDriveSyncUrl(overrideUrl)
          : getStoredDriveSyncUrl();

      if (!effectiveUrl) {
        setDriveStatus((prev) => ({
          ...prev,
          syncUrl: '',
          syncing: false,
          status: 'idle',
        }));
        if (!isStartup) {
          showAnimeToast(
            'warn',
            'Vui lòng dán đường dẫn Google Apps Script Web App (/exec) trước khi đồng bộ.'
          );
        }
        return;
      }

      setDriveStatus((prev) => ({
        ...prev,
        syncUrl: effectiveUrl,
        syncing: true,
        errorMessage: undefined,
      }));

      const dedicatedAssetsUrl = driveAssetStore.getDedicatedAssetsUrl();
      const shouldFetchDedicatedAssets = Boolean(
        dedicatedAssetsUrl && dedicatedAssetsUrl !== effectiveUrl
      );

      const [catalogResult, assetsRes] = await Promise.all([
        fetchDriveExamCatalog(effectiveUrl),
        shouldFetchDedicatedAssets
          ? fetchGoogleDriveAssets(dedicatedAssetsUrl)
          : Promise.resolve(null),
      ]);

      if (!catalogResult.ok) {
        const isNetworkError =
          !catalogResult.error ||
          catalogResult.error.includes('Không thể kết nối tới Google Drive');
        setDriveStatus((prev) => ({
          ...prev,
          syncUrl: effectiveUrl,
          syncing: false,
          status:
            isNetworkError && (prev.files.length > 0 || (prev.catalog?.length ?? 0) > 0)
              ? 'offline'
              : 'error',
          totalDriveAssets: driveAssetStore.getStats().total,
          errorMessage: catalogResult.error,
        }));
        if (!isStartup) {
          audioEngine.playSfx('fail');
        }
        showAnimeToast(
          'warn',
          isNetworkError
            ? 'Đang dùng dữ liệu đề đã lưu offline (Không kết nối được Google Drive).'
            : `Lỗi Google Drive: ${catalogResult.error}`
        );
        return;
      }

      // Nhánh tương thích ngược: Apps Script cũ trả trực tiếp `{ ok, files }`
      if (catalogResult.mode === 'legacy_full') {
        const legacyQuestions = catalogResult.legacyDriveQuestions || [];
        setSave((prev) => {
          const hadDriveBefore = prev.questionBank.some((q) => q.source === 'google_drive');
          const mergedBank = mergeDriveQuestionsIntoBank(prev.questionBank, legacyQuestions);
          const stillExists = mergedBank.some(
            (q) =>
              q.className === prev.activeSelection.className &&
              q.testName === prev.activeSelection.testName
          );
          let nextSelection = prev.activeSelection;
          const isStillDefault =
            prev.activeSelection.className === DEFAULT_ACTIVE_SELECTION.className &&
            prev.activeSelection.testName === DEFAULT_ACTIVE_SELECTION.testName;

          if (legacyQuestions.length > 0 && (!stillExists || (!hadDriveBefore && isStillDefault))) {
            nextSelection = {
              className: legacyQuestions[0].className,
              testName: legacyQuestions[0].testName,
            };
          } else if (!stillExists && mergedBank.length > 0) {
            nextSelection = {
              className: mergedBank[0].className,
              testName: mergedBank[0].testName,
            };
          }
          return { ...prev, questionBank: mergedBank, activeSelection: nextSelection };
        });

        setProgressVersion((v) => v + 1);
        listeningAudioService.setDriveAudioFiles(catalogResult.driveAudioFiles);
        const syncedAssetCount = driveAssetStore.getStats().total;
        setDriveStatus({
          syncUrl: effectiveUrl,
          syncing: false,
          status: 'synced',
          folderName: catalogResult.folderName,
          lastSyncedAt: catalogResult.syncedAt,
          files: catalogResult.fileSummaries,
          catalog: catalogResult.catalog,
          loadingExamId: null,
          audioFiles: catalogResult.driveAudioFiles,
          totalDriveQuestions: legacyQuestions.length,
          totalDriveAssets: syncedAssetCount,
        });
        if (!isStartup) audioEngine.playSfx('capture_success');
        showAnimeToast(
          'ok',
          `Đã đồng bộ Google Drive (${catalogResult.folderName}): ${catalogResult.fileSummaries.length} file đề • ${legacyQuestions.length} câu hỏi!`
        );
        return;
      }

      // Nhánh API mới (?action=list): giữ gọn danh mục & tự động tải chi tiết đề đang chọn (hoặc đề đầu tiên) qua ?action=get
      const validIds = new Set(catalogResult.catalog.map((c) => c.id));
      let workingBank = pruneRemovedDriveExamsFromBank(saveRef.current.questionBank, validIds);
      const currentSelection = saveRef.current.activeSelection;
      const hadDriveBefore = saveRef.current.questionBank.some((q) => q.source === 'google_drive');
      const isStillDefault =
        currentSelection.className === DEFAULT_ACTIVE_SELECTION.className &&
        currentSelection.testName === DEFAULT_ACTIVE_SELECTION.testName;

      const hasSelection = Boolean(currentSelection.className && currentSelection.testName);
      // Xác định đề cần tải chi tiết ngay để sẵn sàng vào trận (ưu tiên đề đang chọn, nếu trống chọn đề mới nhất catalog[0])
      let examToPreload: DriveExamListItem | undefined = hasSelection
        ? catalogResult.catalog.find((item) => {
            const { className, testName } = resolveExamClassAndTest(item);
            return (
              className === currentSelection.className && testName === currentSelection.testName
            );
          })
        : undefined;

      const selectionExistsInBank =
        hasSelection &&
        workingBank.some(
          (q) =>
            q.className === currentSelection.className &&
            q.testName === currentSelection.testName
        );

      if (!examToPreload && catalogResult.catalog.length > 0) {
        if (!selectionExistsInBank || (!hadDriveBefore && isStillDefault)) {
          examToPreload = catalogResult.catalog[0];
        }
      }

      // Kiểm tra nếu đề mục tiêu chưa có câu hỏi nào trong bộ nhớ (hoặc người dùng bấm đồng bộ thủ công để cập nhật đề đang xem)
      let preloadedResult: Awaited<ReturnType<typeof fetchDriveExamById>> | null = null;
      if (examToPreload) {
        const alreadyInBank = workingBank.some((q) => q.sourceFileId === examToPreload!.id);
        if (!alreadyInBank || !isStartup) {
          setDriveStatus((prev) => ({
            ...prev,
            catalog: catalogResult.catalog,
            loadingExamId: examToPreload!.id,
          }));
          preloadedResult = await fetchDriveExamById(effectiveUrl, examToPreload);
          if (preloadedResult.ok && preloadedResult.questions.length > 0) {
            workingBank = mergeSingleDriveExamIntoBank(
              workingBank,
              examToPreload.id,
              preloadedResult.questions
            );
          }
        }
      }

      // Tính toán lại activeSelection
      let nextSelection = currentSelection;
      if (preloadedResult?.ok && preloadedResult.questions.length > 0) {
        if (!selectionExistsInBank || (!hadDriveBefore && isStillDefault)) {
          nextSelection = {
            className: preloadedResult.className,
            testName: preloadedResult.testName,
          };
        }
      } else {
        const stillInWorkingBank = workingBank.some(
          (q) =>
            q.className === currentSelection.className &&
            q.testName === currentSelection.testName
        );
        if (!stillInWorkingBank && workingBank.length > 0) {
          nextSelection = {
            className: workingBank[0].className,
            testName: workingBank[0].testName,
          };
        }
      }

      const nextSave: SaveData = {
        ...saveRef.current,
        questionBank: workingBank,
        activeSelection: nextSelection,
      };
      saveRef.current = nextSave;
      setSave(nextSave);

      // Đồng bộ trạng thái đã tải cho từng file trong danh mục
      const countByFileId = new Map<string, number>();
      const classByFileId = new Map<string, string>();
      const testByFileId = new Map<string, string>();
      for (const q of workingBank) {
        if (q.source === 'google_drive' && q.sourceFileId) {
          countByFileId.set(q.sourceFileId, (countByFileId.get(q.sourceFileId) || 0) + 1);
          if (!classByFileId.has(q.sourceFileId)) classByFileId.set(q.sourceFileId, q.className);
          if (!testByFileId.has(q.sourceFileId)) testByFileId.set(q.sourceFileId, q.testName);
        }
      }

      const updatedCatalog: DriveExamListItem[] = catalogResult.catalog.map((item) => {
        const loadedCount = countByFileId.get(item.id);
        if (!loadedCount) return item;
        return {
          ...item,
          meta: {
            ...(item.meta || {}),
            className: classByFileId.get(item.id) || item.meta?.className,
            testName: testByFileId.get(item.id) || item.meta?.testName,
            questionCount: loadedCount,
          },
        };
      });

      const updatedFiles: DriveSyncedFileSummary[] = catalogResult.fileSummaries.map((f) => {
        const loadedCount = countByFileId.get(f.fileId);
        if (!loadedCount) return f;
        return {
          ...f,
          fallbackClassName: classByFileId.get(f.fileId) || f.fallbackClassName,
          fallbackTestName: testByFileId.get(f.fileId) || f.fallbackTestName,
          questionCount: loadedCount,
          loaded: true,
        };
      });

      const totalDriveQuestions = workingBank.filter((q) => q.source === 'google_drive').length;
      const syncedAssetCount = driveAssetStore.getStats().total;
      const assetCountFromSync =
        assetsRes?.ok ? assetsRes.assets.length : catalogResult.driveAssets.length;

      saveCachedDriveMeta({
        folderName: catalogResult.folderName,
        lastSyncedAt: catalogResult.syncedAt,
        files: updatedFiles,
        catalog: updatedCatalog,
        audioFiles: catalogResult.driveAudioFiles,
      });

      setProgressVersion((v) => v + 1);
      listeningAudioService.setDriveAudioFiles(catalogResult.driveAudioFiles);
      setDriveStatus({
        syncUrl: effectiveUrl,
        syncing: false,
        status: 'synced',
        folderName: catalogResult.folderName,
        lastSyncedAt: catalogResult.syncedAt,
        files: updatedFiles,
        catalog: updatedCatalog,
        loadingExamId: null,
        audioFiles: catalogResult.driveAudioFiles,
        totalDriveQuestions,
        totalDriveAssets: syncedAssetCount,
      });

      if (!isStartup) {
        audioEngine.playSfx('capture_success');
      }

      const jsonCount = updatedCatalog.filter((c) => c.format === 'json').length;
      const csvCount = updatedCatalog.length - jsonCount;
      const formatHint =
        jsonCount > 0 && csvCount > 0
          ? `${jsonCount} JSON · ${csvCount} CSV`
          : jsonCount > 0
            ? `${jsonCount} JSON`
            : `${csvCount} CSV`;
      const assetSuffix =
        assetCountFromSync > 0
          ? ` • ${assetCountFromSync} ảnh/nhạc`
          : syncedAssetCount > 0
            ? ` • ${syncedAssetCount} ảnh/nhạc`
            : '';
      showAnimeToast(
        'ok',
        `Đã quét kho đề Drive (${catalogResult.folderName}): ${updatedCatalog.length} đề (${formatHint})${assetSuffix}!`
      );
    },
    [showAnimeToast]
  );

  // Tải trọn gói toàn bộ kho đề 1 lần qua ?action=all (bỏ qua mục ok === false) để dùng offline
  const syncAllDriveExams = useCallback(
    async (overrideUrl?: string) => {
      const effectiveUrl =
        overrideUrl !== undefined
          ? saveDriveSyncUrl(overrideUrl)
          : getStoredDriveSyncUrl();

      if (!effectiveUrl) {
        showAnimeToast('warn', 'Chưa cấu hình đường dẫn Google Apps Script.');
        return;
      }

      setDriveStatus((prev) => ({
        ...prev,
        syncUrl: effectiveUrl,
        syncing: true,
        errorMessage: undefined,
      }));

      const result = await fetchGoogleDriveQuestions(effectiveUrl);
      if (result.ok) {
        setSave((prev) => {
          const mergedBank = mergeDriveQuestionsIntoBank(
            prev.questionBank,
            result.driveQuestions
          );
          const stillExists = mergedBank.some(
            (q) =>
              q.className === prev.activeSelection.className &&
              q.testName === prev.activeSelection.testName
          );
          const nextSelection =
            !stillExists && result.driveQuestions.length > 0
              ? {
                  className: result.driveQuestions[0].className,
                  testName: result.driveQuestions[0].testName,
                }
              : prev.activeSelection;
          return {
            ...prev,
            questionBank: mergedBank,
            activeSelection: nextSelection,
          };
        });

        setProgressVersion((v) => v + 1);
        listeningAudioService.setDriveAudioFiles(result.driveAudioFiles);
        setDriveStatus({
          syncUrl: effectiveUrl,
          syncing: false,
          status: 'synced',
          folderName: result.folderName,
          lastSyncedAt: result.syncedAt,
          files: result.fileSummaries,
          catalog: result.catalog,
          loadingExamId: null,
          audioFiles: result.driveAudioFiles,
          totalDriveQuestions: result.driveQuestions.length,
          totalDriveAssets: driveAssetStore.getStats().total,
        });
        audioEngine.playSfx('capture_success');
        showAnimeToast(
          'ok',
          `Đã tải toàn bộ ${result.fileSummaries.length} đề (${result.driveQuestions.length} câu) để dùng offline!`
        );
      } else {
        setDriveStatus((prev) => ({
          ...prev,
          syncing: false,
          status: 'error',
          errorMessage: result.error,
        }));
        audioEngine.playSfx('fail');
        showAnimeToast('warn', `Lỗi tải toàn bộ đề: ${result.error}`);
      }
    },
    [showAnimeToast]
  );

  // Auto-sync Google Drive silently on startup if enabled & syncUrl is configured
  useEffect(() => {
    if (!save.teaching.autoSyncDriveOnStartup) return;
    if (getStoredDriveSyncUrl()) {
      syncGoogleDrive(undefined, true);
      return;
    }
    const dedicatedAssetsUrl = driveAssetStore.getDedicatedAssetsUrl();
    if (dedicatedAssetsUrl) {
      fetchGoogleDriveAssets(dedicatedAssetsUrl).then((res) => {
        if (res.ok && res.assets.length > 0) {
          setDriveStatus((prev) => ({
            ...prev,
            totalDriveAssets: driveAssetStore.getStats().total,
          }));
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Priority Tier 1 -> 3 Image Preloader: warms up Logo, Mascots, HUD icons, 6 Maps & IndexedDB sprites
  useEffect(() => {
    imagePreloader.preloadCoreUiAndMaps(driveAssetsVersion);
  }, [driveAssetsVersion]);

  // Sync save to localStorage & audio engine
  useEffect(() => {
    persistSaveData(save);
    audioEngine.updateSettings(save.audio);
  }, [save]);

  // Switch BGM based on screen
  useEffect(() => {
    if (screen === 'title' || screen === 'party_setup' || screen === 'settings') {
      audioEngine.playBgm('title');
    } else if (screen === 'world_map' || screen === 'dex' || screen === 'questions') {
      audioEngine.playBgm('world_map');
    } else if (screen === 'shop') {
      audioEngine.playBgm('shop');
    } else if (screen === 'party_victory') {
      audioEngine.playBgm('title');
    }
  }, [screen]);

  // Track Fullscreen changes
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    setSave((prev) => ({
      ...prev,
      audio: { ...prev.audio, muted: !prev.audio.muted },
    }));
  }, []);

  const handleUpdateAudio = useCallback((next: AudioSettings) => {
    setSave((prev) => ({ ...prev, audio: next }));
  }, []);

  const handleUpdateTeaching = useCallback((next: TeachingSettings) => {
    setSave((prev) => ({ ...prev, teaching: next }));
  }, []);

  const handleToggleAutoRead = useCallback(() => {
    setSave((prev) => ({
      ...prev,
      teaching: {
        ...prev.teaching,
        ttsAutoRead: !prev.teaching.ttsAutoRead,
      },
    }));
  }, []);

  const handleToggleQuestionOrder = useCallback(() => {
    setSave((prev) => ({
      ...prev,
      teaching: {
        ...prev.teaching,
        questionOrder:
          prev.teaching.questionOrder === 'random' ? 'sequential' : 'random',
      },
    }));
  }, []);

  const findCatalogExamForSelection = useCallback(
    (target: ActiveTestSelection): DriveExamListItem | undefined => {
      const catalog = driveStatusRef.current.catalog || [];
      return catalog.find((item) => {
        const resolved = resolveExamClassAndTest(item);
        return resolved.className === target.className && resolved.testName === target.testName;
      });
    },
    []
  );

  const handleChangeActiveSelection = useCallback(
    (next: ActiveTestSelection) => {
      setSave((prev) => ({ ...prev, activeSelection: next }));
      setProgressVersion((v) => v + 1);

      const hasLoadedQuestions = saveRef.current.questionBank.some(
        (q) => q.className === next.className && q.testName === next.testName
      );
      if (!hasLoadedQuestions) {
        const matchedExam = findCatalogExamForSelection(next);
        if (matchedExam) {
          void loadDriveExamByCatalogItem(matchedExam, { activate: true });
        }
      }
    },
    [findCatalogExamForSelection, loadDriveExamByCatalogItem]
  );

  const handleResetActiveTestProgress = useCallback(() => {
    questionDeck.resetHistory(getSelectionKey(save.activeSelection));
    setProgressVersion((v) => v + 1);
    showAnimeToast(
      'ok',
      `Đã đặt lại "${save.activeSelection.className} • ${save.activeSelection.testName}" về Câu 1!`
    );
  }, [save.activeSelection, showAnimeToast]);

  const handleResetSpecificTest = useCallback(
    (target: ActiveTestSelection) => {
      questionDeck.resetHistory(getSelectionKey(target));
      setProgressVersion((v) => v + 1);
      showAnimeToast('ok', `Đã đặt lại "${target.className} • ${target.testName}" về Câu 1!`);
    },
    [showAnimeToast]
  );

  const handleResetSessionKeepTests = useCallback(() => {
    questionDeck.resetHistory();
    setProgressVersion((v) => v + 1);
    setSave((prev) => resetClassroomProgress(prev));
    showAnimeToast(
      'ok',
      'Đã reset Tiến Độ Lớp Học (chặng, tinh linh, vàng) — giữ nguyên 100% cài đặt hệ thống & kho đề!'
    );
  }, [showAnimeToast]);

  const handleRestartBattleFromStart = useCallback(() => {
    questionDeck.resetHistory(getSelectionKey(save.activeSelection));
    setProgressVersion((v) => v + 1);
    if (battleMode === 'solo') {
      setSave((prev) => ({
        ...prev,
        hearts: prev.maxHearts,
        inventory: {
          ...prev.inventory,
          orbs: Math.max(5, prev.inventory.orbs),
        },
      }));
    } else if (battleMode === 'party') {
      setPartyMatch((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          currentRound: 1,
          activeTeamIndex: 0,
          suddenDeath: false,
          suddenDeathWinnerId: undefined,
          tieBreakReason: undefined,
          teams: [
            {
              ...prev.teams[0],
              score: 0,
              capturedCount: 0,
              combo: 0,
              streak: 0,
              maxStreak: 0,
              correctCount: 0,
              totalTurns: 0,
              capturedMonsters: [],
            },
            {
              ...prev.teams[1],
              score: 0,
              capturedCount: 0,
              combo: 0,
              streak: 0,
              maxStreak: 0,
              correctCount: 0,
              totalTurns: 0,
              capturedMonsters: [],
            },
          ],
        };
      });
    }
    showAnimeToast('ok', 'Đã bắt đầu lại bài kiểm tra từ Câu 1!');
  }, [battleMode, save.activeSelection, showAnimeToast]);

  const handlePlayTestNow = useCallback(
    (next: ActiveTestSelection) => {
      const hasLoadedQuestions = saveRef.current.questionBank.some(
        (q) => q.className === next.className && q.testName === next.testName
      );
      if (!hasLoadedQuestions) {
        const matchedExam = findCatalogExamForSelection(next);
        if (matchedExam) {
          void loadDriveExamByCatalogItem(matchedExam, {
            activate: true,
            navigateToMap: true,
          });
          return;
        }
      }
      setSave((prev) => ({ ...prev, activeSelection: next }));
      setProgressVersion((v) => v + 1);
      setScreen('world_map');
    },
    [findCatalogExamForSelection, loadDriveExamByCatalogItem]
  );

  const handleQuestionDrawn = useCallback(() => {
    setProgressVersion((v) => v + 1);
  }, []);

  const handleUpdateBank = useCallback(
    (
      nextBank: QuestionItem[],
      nextExtraClasses?: string[],
      nextExtraTests?: Record<string, string[]>,
      nextSelection?: ActiveTestSelection
    ) => {
      questionDeck.resetHistory();
      setProgressVersion((v) => v + 1);
      setSave((prev) => ({
        ...prev,
        questionBank: nextBank,
        extraClasses: nextExtraClasses !== undefined ? nextExtraClasses : prev.extraClasses,
        extraTests: nextExtraTests !== undefined ? nextExtraTests : prev.extraTests,
        activeSelection: nextSelection ?? prev.activeSelection,
      }));
    },
    []
  );

  // Launch a specific Stage / Quick 15 / Full Test / Solo Redemption from WorldMap Stage Select
  const handleLaunchStage = useCallback(
    (launch: BattleStageLaunch) => {
      const hasQuestions =
        (launch.customQuestions && launch.customQuestions.length > 0) ||
        activeQuestionPool.length > 0;
      if (!hasQuestions) {
        audioEngine.playSfx('fail');
        showAnimeToast(
          'warn',
          'Chưa có câu hỏi nào! Hãy chọn đề từ Google Drive hoặc nhập file đề trong Quản Lý Đề.'
        );
        return;
      }
      const baseKey = getSelectionKey(saveRef.current.activeSelection);
      questionDeck.resetHistory(`${baseKey}::${launch.stageId}`);
      setSave((prev) => ({
        ...prev,
        hearts: prev.maxHearts,
        inventory: {
          ...prev.inventory,
          orbs: Math.max(5, prev.inventory.orbs),
        },
      }));
      setBattleMode('solo');
      setActiveBattleRegion(launch.regionId);
      setActiveStageLaunch(launch);
      setPartyMatch(null);
      setScreen('battle');
    },
    [activeQuestionPool.length, showAnimeToast]
  );

  // Enter Solo Region directly (e.g., Quick Play from Title Screen opens full region or Stage 1)
  const enterSoloRegion = useCallback(
    (regionId: RegionId) => {
      if (activeQuestionPool.length === 0) {
        audioEngine.playSfx('fail');
        showAnimeToast(
          'warn',
          'Chưa có đề nào sẵn sàng! Hãy bấm Đổi Đề để tải đề từ Google Drive.'
        );
        return;
      }
      setSave((prev) => ({
        ...prev,
        hearts: prev.maxHearts,
        inventory: {
          ...prev.inventory,
          orbs: Math.max(5, prev.inventory.orbs),
        },
      }));
      setBattleMode('solo');
      setActiveBattleRegion(regionId);
      setActiveStageLaunch(null);
      setPartyMatch(null);
      setScreen('battle');
    },
    [activeQuestionPool.length, showAnimeToast]
  );

  const handleQuickSoloPlay = useCallback(() => {
    enterSoloRegion(REGIONS[mapFocusIndex]?.id ?? 'forest');
  }, [enterSoloRegion, mapFocusIndex]);

  // Record completed Solo Stage in TINHLINH_PROGRESS_V1
  const handleRecordStageComplete = useCallback(
    (stageKey: string, score: number, accuracy: number) => {
      const now = new Date().toLocaleDateString('vi-VN');
      setSave((prev) => {
        const existing = prev.stageProgress?.[stageKey];
        return {
          ...prev,
          stageProgress: {
            ...(prev.stageProgress ?? {}),
            [stageKey]: {
              stageKey,
              completed: true,
              bestScore: Math.max(existing?.bestScore ?? 0, score),
              accuracy: Math.max(existing?.accuracy ?? 0, accuracy),
              completedAt: now,
            },
          },
        };
      });
    },
    []
  );

  // Advance directly to next 12-question Stage in the same region
  const handleLaunchNextStage = useCallback(() => {
    if (!activeStageLaunch || activeStageLaunch.stageIndex === undefined) return;
    const baseKey = getSelectionKey(saveRef.current.activeSelection);
    const targetRegion: RegionId =
      activeStageLaunch.regionId === 'all' ? 'forest' : activeStageLaunch.regionId;
    const stages = buildRegionStages(activeQuestionPool, targetRegion, baseKey);
    const nextStage = stages[activeStageLaunch.stageIndex + 1];
    if (!nextStage) {
      setScreen('world_map');
      return;
    }
    handleLaunchStage({
      regionId: targetRegion,
      mode: 'stage',
      stageId: nextStage.stageId,
      stageKey: nextStage.stageKey,
      stageLabel: `${nextStage.title} · ${nextStage.subtitle}`,
      stageIndex: nextStage.index,
      totalStages: stages.length,
      isBossStage: nextStage.isBossStage,
      customQuestions: nextStage.questions,
    });
  }, [activeQuestionPool, activeStageLaunch, handleLaunchStage]);

  // Launch Solo Redemption Round (Vòng Phục Thù) for missed questions
  const handleStartSoloRedemption = useCallback(
    (
      missed: MissedQuestionRecord[],
      _sectionStats: SectionAccuracyMap,
      _score: number
    ) => {
      if (missed.length === 0) return;
      const targetRegion: RegionId =
        activeBattleRegion === 'all' ? 'forest' : activeBattleRegion;
      handleLaunchStage({
        regionId: targetRegion,
        mode: 'redemption',
        stageId: `redemption_${Date.now()}`,
        stageLabel: `Vòng Phục Thù (${missed.length} Tinh Linh)`,
        isRedemption: true,
        customQuestions: missed.map((m) => m.question),
        customMonsterIds: missed.map((m) => m.monsterId),
      });
      showAnimeToast(
        'ok',
        `⚔️ Bắt đầu Vòng Phục Thù — giải cứu ${missed.length} Tinh Linh vừa trượt (+100 điểm/con)!`
      );
    },
    [activeBattleRegion, handleLaunchStage, showAnimeToast]
  );

  // Launch Party Redemption Round from Victory Podium
  const handleStartPartyRedemption = useCallback(() => {
    if (!partyMatch || !partyMatch.missedItems || partyMatch.missedItems.length === 0) return;
    const missed = partyMatch.missedItems;
    const targetRegion: RegionId =
      partyMatch.config.regionMode === 'all' ? 'forest' : partyMatch.config.regionMode;

    const launch: BattleStageLaunch = {
      regionId: targetRegion,
      mode: 'redemption',
      stageId: `party_redemption_${Date.now()}`,
      stageLabel: `Vòng Phục Thù (${missed.length} Tinh Linh)`,
      isRedemption: true,
      customQuestions: missed.map((m) => m.question),
      customMonsterIds: missed.map((m) => m.monsterId),
    };
    setActiveStageLaunch(launch);
    setPartyMatch((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        isRedemption: true,
        missedItems: [],
        suddenDeath: false,
        suddenDeathWinnerId: undefined,
        tieBreakReason: undefined,
      };
    });
    setBattleMode('party');
    setScreen('battle');
    showAnimeToast(
      'ok',
      `⚔️ VÒNG PHỤC THÙ 2 ĐỘI! Trả lời đúng các câu vừa sai để giải cứu ${missed.length} Tinh Linh (+100đ giải cứu)!`
    );
  }, [partyMatch, showAnimeToast]);

  // Start Party 2-Team Match (saves team config in TINHLINH_PREFS_V1)
  const handleStartPartyMatch = useCallback(
    (config: PartyConfig) => {
      if (activeQuestionPool.length === 0) {
        audioEngine.playSfx('fail');
        showAnimeToast(
          'warn',
          'Chưa có câu hỏi nào trong đề đang chọn! Hãy tải đề từ Google Drive trước khi đấu đội.'
        );
        return;
      }
      setSave((prev) => ({
        ...prev,
        partyPrefs: config,
      }));
      const mascot1 = getTeamMascot(config.team1MascotId);
      const mascot2 = getTeamMascot(config.team2MascotId);
      const initialMatch: PartyMatchState = {
        config,
        currentRound: 1,
        activeTeamIndex: 0,
        turnMode: 'rotate',
        missedItems: [],
        sectionStats: {},
        isRedemption: false,
        suddenDeath: false,
        suddenDeathWinnerId: undefined,
        tieBreakReason: undefined,
        teams: [
          {
            id: 1,
            name: config.team1Name,
            color: mascot1.primaryColor,
            mascotId: mascot1.id,
            score: 0,
            capturedCount: 0,
            combo: 0,
            streak: 0,
            maxStreak: 0,
            correctCount: 0,
            totalTurns: 0,
            capturedMonsters: [],
          },
          {
            id: 2,
            name: config.team2Name,
            color: mascot2.primaryColor,
            mascotId: mascot2.id,
            score: 0,
            capturedCount: 0,
            combo: 0,
            streak: 0,
            maxStreak: 0,
            correctCount: 0,
            totalTurns: 0,
            capturedMonsters: [],
          },
        ],
      };
      setBattleMode('party');
      setActiveBattleRegion(config.regionMode);
      setActiveStageLaunch(null);
      setPartyMatch(initialMatch);
      setScreen('battle');
    },
    [activeQuestionPool.length, showAnimeToast]
  );

  // Sudden Death Tie-Breaker: 1 decisive question — first team to answer right wins immediately!
  const handleStartSuddenDeath = useCallback(() => {
    setActiveStageLaunch(null);
    setPartyMatch((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        isRedemption: false,
        suddenDeath: true,
        suddenDeathWinnerId: undefined,
        tieBreakReason: undefined,
        activeTeamIndex: prev.activeTeamIndex === 0 ? 1 : 0,
      };
    });
    setBattleMode('party');
    setScreen('battle');
    showAnimeToast(
      'ok',
      '⚡ VÒNG PHỤ SUDDEN DEATH! Đội trả lời đúng câu hỏi quyết định sẽ Vô Địch ngay lập tức!'
    );
  }, [showAnimeToast]);

  // Resolve Tie by Substats (Bosses -> Total Monsters -> Correct Count -> Max Streak)
  const handleResolveTieBySubstats = useCallback(() => {
    setPartyMatch((prev) => {
      if (!prev) return prev;
      const { winner, reason } = resolveTieBySubstats(prev.teams[0], prev.teams[1]);
      return {
        ...prev,
        suddenDeath: false,
        suddenDeathWinnerId: winner?.id,
        tieBreakReason: reason,
      };
    });
    audioEngine.playSfx('capture_success');
  }, []);

  // Solo Battle Resource & Progression Callbacks (keep saveRef synced for same-tick auto-buy checks)
  const handleConsumeOrb = useCallback((tier: CaptureOrbTier = 'basic') => {
    const prev = saveRef.current;
    let next: SaveData;
    if (tier === 'master' && prev.inventory.master_orb > 0) {
      next = {
        ...prev,
        inventory: { ...prev.inventory, master_orb: Math.max(0, prev.inventory.master_orb - 1) },
      };
    } else if (tier === 'great' && prev.inventory.great_orb > 0) {
      next = {
        ...prev,
        inventory: { ...prev.inventory, great_orb: Math.max(0, prev.inventory.great_orb - 1) },
      };
    } else {
      next = {
        ...prev,
        inventory: { ...prev.inventory, orbs: Math.max(0, prev.inventory.orbs - 1) },
      };
    }
    saveRef.current = next;
    setSave(next);
  }, []);

  const handleConsumeHeart = useCallback(() => {
    const prev = saveRef.current;
    const next: SaveData = {
      ...prev,
      hearts: Math.max(0, prev.hearts - 1),
    };
    saveRef.current = next;
    setSave(next);
  }, []);

  const handleAutoBuyBasicOrbs = useCallback((): {
    bought: number;
    totalCost: number;
    remainingGold: number;
  } => {
    const current = saveRef.current;
    const totalOrbs =
      current.inventory.orbs +
      current.inventory.great_orb +
      current.inventory.master_orb;
    if (totalOrbs > 0 || current.hearts <= 0 || current.gold < BASIC_ORB_UNIT_PRICE) {
      return { bought: 0, totalCost: 0, remainingGold: current.gold };
    }
    const affordable = Math.min(
      AUTO_BUY_ORB_PACK_SIZE,
      Math.floor(current.gold / BASIC_ORB_UNIT_PRICE)
    );
    if (affordable <= 0) {
      return { bought: 0, totalCost: 0, remainingGold: current.gold };
    }
    const totalCost = affordable * BASIC_ORB_UNIT_PRICE;
    const next: SaveData = {
      ...current,
      gold: current.gold - totalCost,
      inventory: {
        ...current.inventory,
        orbs: current.inventory.orbs + affordable,
      },
    };
    saveRef.current = next;
    setSave(next);
    return { bought: affordable, totalCost, remainingGold: next.gold };
  }, []);

  const handleConsumeSupportItem = useCallback(
    (item: Exclude<ShopItemId, 'orb' | 'great_orb' | 'master_orb'>): boolean => {
      if (saveRef.current.inventory[item] <= 0) return false;
      const prev = saveRef.current;
      const next: SaveData = {
        ...prev,
        inventory: { ...prev.inventory, [item]: Math.max(0, prev.inventory[item] - 1) },
      };
      saveRef.current = next;
      setSave(next);
      return true;
    },
    []
  );

  const handleRecordCapture = useCallback(
    (monster: Monster, goldEarned: number, expEarned: number, newCombo: number) => {
      const today = new Date().toLocaleDateString('vi-VN');
      const prev = saveRef.current;
      const existing = prev.captured[monster.id];
      const next: SaveData = {
        ...prev,
        gold: prev.gold + goldEarned,
        exp: prev.exp + expEarned,
        captured: {
          ...prev.captured,
          [monster.id]: {
            monsterId: monster.id,
            capturedCount: (existing?.capturedCount ?? 0) + 1,
            firstCapturedAt: existing?.firstCapturedAt ?? today,
            evolved: existing?.evolved ?? false,
          },
        },
        stats: {
          ...prev.stats,
          bestCombo: Math.max(prev.stats.bestCombo, newCombo),
          bossesDefeated:
            prev.stats.bossesDefeated + (monster.rarity === 'legendary' ? 1 : 0),
        },
      };
      saveRef.current = next;
      setSave(next);
    },
    []
  );

  const handleRecordAnswerStat = useCallback((correct: boolean, combo: number) => {
    setSave((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        totalAnswered: prev.stats.totalAnswered + 1,
        totalCorrect: prev.stats.totalCorrect + (correct ? 1 : 0),
        bestCombo: Math.max(prev.stats.bestCombo, combo),
      },
    }));
  }, []);

  // In-Battle Evolution Unlock (marks evolved: true in Dex & awards bonus EXP)
  const handleRecordInBattleEvolution = useCallback(
    (monster: Monster, bonusScore: number) => {
      const today = new Date().toLocaleDateString('vi-VN');
      const prev = saveRef.current;
      const existing = prev.captured[monster.id];
      const next: SaveData = {
        ...prev,
        exp: prev.exp + bonusScore,
        captured: {
          ...prev.captured,
          [monster.id]: {
            monsterId: monster.id,
            capturedCount: Math.max(1, existing?.capturedCount ?? 1),
            firstCapturedAt: existing?.firstCapturedAt ?? today,
            evolved: true,
          },
        },
      };
      saveRef.current = next;
      setSave(next);
    },
    []
  );

  // Dex Evolution
  const handleEvolveMonster = useCallback(
    (monster: Monster): boolean => {
      if (save.gold < monster.evolutionCost) return false;
      const rec = save.captured[monster.id];
      if (!rec || rec.evolved) return false;
      setSave((prev) => ({
        ...prev,
        gold: prev.gold - monster.evolutionCost,
        captured: {
          ...prev.captured,
          [monster.id]: { ...prev.captured[monster.id], evolved: true },
        },
      }));
      return true;
    },
    [save.captured, save.gold]
  );

  // Shop Purchase
  const handleBuyItem = useCallback(
    (itemId: ShopItemId, price: number): boolean => {
      if (save.gold < price) return false;
      setSave((prev) => ({
        ...prev,
        gold: prev.gold - price,
        inventory:
          itemId === 'orb'
            ? { ...prev.inventory, orbs: prev.inventory.orbs + 1 }
            : { ...prev.inventory, [itemId]: prev.inventory[itemId] + 1 },
      }));
      return true;
    },
    [save.gold]
  );

  // Unified Keyboard + Gamepad Action Router
  const handleGlobalControl = useCallback(
    (action: GameControlAction) => {
      if (action === 'toggle_blackout') {
        audioEngine.playSfx('click');
        setBlackout((v) => !v);
        return;
      }
      if (blackout) {
        if (action === 'cancel') {
          audioEngine.playSfx('click');
          setBlackout(false);
        }
        return;
      }
      if (action === 'fullscreen') {
        handleToggleFullscreen();
        return;
      }
      if (action === 'mute') {
        handleToggleMute();
        return;
      }

      if (screen === 'title') {
        if (action === 'up') {
          audioEngine.playSfx('hover');
          setTitleFocusIndex((i) => (i - 1 + TITLE_MENU_ITEMS.length) % TITLE_MENU_ITEMS.length);
        } else if (action === 'down') {
          audioEngine.playSfx('hover');
          setTitleFocusIndex((i) => (i + 1) % TITLE_MENU_ITEMS.length);
        } else if (action === 'confirm') {
          const item = TITLE_MENU_ITEMS[titleFocusIndex];
          if (item) {
            audioEngine.playSfx('click');
            if (item.id === 'solo') handleQuickSoloPlay();
            else if (item.id === 'party') setScreen('party_setup');
            else setScreen(item.id as ScreenId);
          }
        }
        return;
      }

      if (screen === 'world_map') {
        if (action === 'cancel') {
          audioEngine.playSfx('click');
          setScreen('title');
        } else if (action === 'left') {
          audioEngine.playSfx('hover');
          setMapFocusIndex((i) => {
            const rowStart = Math.floor(i / 3) * 3;
            const nextCol = (i % 3 + 2) % 3;
            return Math.min(REGIONS.length - 1, rowStart + nextCol);
          });
        } else if (action === 'right') {
          audioEngine.playSfx('hover');
          setMapFocusIndex((i) => {
            const rowStart = Math.floor(i / 3) * 3;
            const nextCol = (i % 3 + 1) % 3;
            return Math.min(REGIONS.length - 1, rowStart + nextCol);
          });
        } else if (action === 'up' || action === 'down') {
          audioEngine.playSfx('hover');
          setMapFocusIndex((i) => (i + 3) % REGIONS.length);
        } else if (action === 'confirm') {
          audioEngine.playSfx('click');
          const target = REGIONS[mapFocusIndex] ?? REGIONS[0];
          enterSoloRegion(target.id);
        }
        return;
      }

      if (screen === 'battle') {
        const ctrl = battleControllerRef.current;
        if (action === 'cancel') {
          if (ctrl?.handleEscape()) return;
          audioEngine.playSfx('click');
          setScreen(battleMode === 'party' ? 'party_setup' : 'world_map');
          return;
        }
        if (!ctrl) return;
        if (action === 'read_tts') ctrl.readQuestion();
        else if (action === 'toggle_explain') ctrl.toggleExplain();
        else if (action === 'toggle_passage_zoom') ctrl.togglePassageZoom();
        else if (action === 'toggle_transcript') ctrl.toggleTranscript();
        else if (action === 'teacher_bonus_t1') ctrl.teacherAdjustTeamScore(0, 50);
        else if (action === 'teacher_bonus_t2') ctrl.teacherAdjustTeamScore(1, 50);
        else if (action === 'ans_0') ctrl.selectAnswer(0);
        else if (action === 'ans_1') ctrl.selectAnswer(1);
        else if (action === 'ans_2') ctrl.selectAnswer(2);
        else if (action === 'ans_3') ctrl.selectAnswer(3);
        else if (action === 'item_q') ctrl.selectOrbTier('basic');
        else if (action === 'item_w') ctrl.selectOrbTier('great');
        else if (action === 'item_e') ctrl.selectOrbTier('master');
        else if (action === 'item_fifty') ctrl.useItem('fifty_fifty');
        else if (action === 'item_time') ctrl.useItem('time_crystal');
        else if (action === 'item_hint') ctrl.useItem('hint_lens');
        else if (action === 'item_combo_shield') ctrl.useItem('combo_shield');
        else if (action === 'item_double_score') ctrl.useItem('double_score');
        else if (action === 'item_evolution_stone') ctrl.useItem('evolution_stone');
        else if (action === 'confirm') ctrl.confirmContinue();
        return;
      }

      if (action === 'cancel') {
        audioEngine.playSfx('click');
        setScreen('title');
      }
    },
    [
      battleMode,
      blackout,
      enterSoloRegion,
      handleQuickSoloPlay,
      handleToggleFullscreen,
      handleToggleMute,
      mapFocusIndex,
      screen,
      titleFocusIndex,
    ]
  );

  useGameControls({
    isBattleAnswerMode: screen === 'battle',
    onAction: handleGlobalControl,
  });

  const renderScreen = () => {
    if (screen === 'title') {
      return (
        <TitleScreen
          save={save}
          driveStatus={driveStatus}
          progressVersion={progressVersion}
          focusedIndex={titleFocusIndex}
          onFocusChange={setTitleFocusIndex}
          onNavigate={setScreen}
          onQuickSoloPlay={handleQuickSoloPlay}
          onChangeActiveSelection={handleChangeActiveSelection}
          onToggleQuestionOrder={handleToggleQuestionOrder}
          onSyncDriveNow={() => syncGoogleDrive(undefined, false)}
          onResetActiveTest={handleResetActiveTestProgress}
          onResetSpecificTest={handleResetSpecificTest}
          onResetSessionKeepTests={handleResetSessionKeepTests}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleMute={handleToggleMute}
        />
      );
    }

    if (screen === 'world_map') {
      return (
        <WorldMapScreen
          save={save}
          driveStatus={driveStatus}
          progressVersion={progressVersion}
          focusedRegionIndex={mapFocusIndex}
          onFocusRegionChange={setMapFocusIndex}
          onLaunchStage={handleLaunchStage}
          onChangeActiveSelection={handleChangeActiveSelection}
          onToggleQuestionOrder={handleToggleQuestionOrder}
          onResetProgress={handleResetActiveTestProgress}
          onBack={() => setScreen('title')}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleMute={handleToggleMute}
        />
      );
    }

    if (screen === 'party_setup') {
      return (
        <PartySetupScreen
          save={save}
          driveStatus={driveStatus}
          progressVersion={progressVersion}
          onChangeActiveSelection={handleChangeActiveSelection}
          onToggleQuestionOrder={handleToggleQuestionOrder}
          onResetProgress={handleResetActiveTestProgress}
          onStartParty={handleStartPartyMatch}
          onBack={() => setScreen('title')}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleMute={handleToggleMute}
        />
      );
    }

    if (screen === 'party_victory' && partyMatch) {
      return (
        <PartyVictoryScreen
          save={save}
          match={partyMatch}
          onPlayAgain={() => handleStartPartyMatch(partyMatch.config)}
          onStartRedemption={handleStartPartyRedemption}
          onStartSuddenDeath={handleStartSuddenDeath}
          onResolveTieBySubstats={handleResolveTieBySubstats}
          onChangeSetup={() => setScreen('party_setup')}
          onGoHome={() => setScreen('title')}
          onShowToast={showAnimeToast}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleMute={handleToggleMute}
        />
      );
    }

    if (screen === 'battle') {
      return (
        <BattleStageScreen
          key={`${battleMode}_${activeBattleRegion}_${activeStageLaunch?.stageId ?? 'free'}_${save.activeSelection.className}_${save.activeSelection.testName}_${partyMatch?.suddenDeath ? 'sd' : 'reg'}_${partyMatch?.isRedemption ? 'red' : 'std'}`}
          mode={battleMode}
          regionId={activeBattleRegion}
          save={save}
          activeQuestionPool={activeQuestionPool}
          stageLaunch={activeStageLaunch}
          partyMatch={partyMatch}
          onUpdatePartyMatch={setPartyMatch}
          onFinishPartyMatch={(finalMatch) => {
            setPartyMatch(finalMatch);
            setScreen('party_victory');
          }}
          onCompleteStage={handleRecordStageComplete}
          onLaunchNextStage={handleLaunchNextStage}
          onStartSoloRedemption={handleStartSoloRedemption}
          onRecordEvolution={handleRecordInBattleEvolution}
          onShowToast={showAnimeToast}
          onConsumeOrb={handleConsumeOrb}
          onAutoBuyBasicOrbs={handleAutoBuyBasicOrbs}
          onConsumeHeart={handleConsumeHeart}
          onConsumeSupportItem={handleConsumeSupportItem}
          onRecordCapture={handleRecordCapture}
          onRecordAnswerStat={handleRecordAnswerStat}
          onQuestionDrawn={handleQuestionDrawn}
          onRestartTestFromStart={handleRestartBattleFromStart}
          onGoToShop={() => setScreen('shop')}
          onGoToWorldMap={() => setScreen('world_map')}
          onBack={() => setScreen(battleMode === 'party' ? 'party_setup' : 'world_map')}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleMute={handleToggleMute}
          onToggleAutoRead={handleToggleAutoRead}
          registerBattleController={(ctrl) => {
            battleControllerRef.current = ctrl;
          }}
        />
      );
    }

    if (screen === 'dex') {
      return (
        <MonsterDexScreen
          save={save}
          onEvolveMonster={handleEvolveMonster}
          onBack={() => setScreen('title')}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleMute={handleToggleMute}
        />
      );
    }

    if (screen === 'shop') {
      return (
        <ShopScreen
          save={save}
          onBuyItem={handleBuyItem}
          onBack={() => setScreen('title')}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleMute={handleToggleMute}
        />
      );
    }

    if (screen === 'questions') {
      return (
        <QuestionManagerScreen
          save={save}
          driveStatus={driveStatus}
          onUpdateBank={handleUpdateBank}
          onPlayTestNow={handlePlayTestNow}
          onSaveAndSyncDrive={(url) => syncGoogleDrive(url, false)}
          onLoadDriveExam={(exam) => loadDriveExamByCatalogItem(exam)}
          onSyncAllDriveExams={(url) => syncAllDriveExams(url)}
          onBack={() => setScreen('title')}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleMute={handleToggleMute}
        />
      );
    }

    return (
      <SettingsScreen
        save={save}
        driveStatus={driveStatus}
        onUpdateAudio={handleUpdateAudio}
        onUpdateTeaching={handleUpdateTeaching}
        onSaveAndSyncDrive={(url) => syncGoogleDrive(url, false)}
        onShowToast={showAnimeToast}
        onUpdateTrainerName={(name) => setSave((prev) => ({ ...prev, trainerName: name }))}
        onImportSave={(data) => {
          questionDeck.resetHistory();
          setProgressVersion((v) => v + 1);
          setSave(data);
        }}
        onResetClassProgress={handleResetSessionKeepTests}
        onResetAllProgress={() => {
          questionDeck.resetHistory();
          setProgressVersion((v) => v + 1);
          setSave(structuredClone(DEFAULT_SAVE_DATA));
        }}
        onBack={() => setScreen('title')}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onToggleMute={handleToggleMute}
      />
    );
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden">
      {renderScreen()}

      {/* Classroom Focus Blackout Screen ([B] or Presenter Clicker [.]) */}
      {blackout && <ClassroomBlackoutOverlay onDismiss={() => setBlackout(false)} />}

      {/* 4-Second Anime Floating Toast Notification */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="animate-banner-in pointer-events-none fixed top-4 left-1/2 z-[100] -translate-x-1/2 px-4"
        >
          <div
            className={`anime-glass clip-angled-sm flex items-center gap-3 border px-5 py-2.5 shadow-2xl ${
              toast.type === 'ok'
                ? 'border-emerald-400/80 text-emerald-100 shadow-[0_0_28px_rgba(16,185,129,0.45)]'
                : 'border-amber-400/80 text-amber-100 shadow-[0_0_28px_rgba(251,191,36,0.35)]'
            }`}
          >
            {toast.type === 'ok' ? (
              <Cloud className="h-5 w-5 text-emerald-400 shrink-0" />
            ) : (
              <WifiOff className="h-5 w-5 text-amber-400 shrink-0" />
            )}
            <span className="text-sm font-extrabold tracking-tight whitespace-nowrap">
              {toast.text}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
