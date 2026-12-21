import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cloud,
  Download,
  Edit3,
  FileSpreadsheet,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Headphones,
  HelpCircle,
  Loader2,
  Music,
  PenLine,
  Play,
  Plus,
  RefreshCw,
  Search,
  Square,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  exportQuestionsToCsv,
  formatExamDateLabel,
  generateSampleCsvTemplate,
  getExamDateTimestamp,
  getModelAnswers,
  getQuestionOptions,
  isWrittenQuestion,
  mergeQuestionsSkipDuplicates,
  parseQuestionsFromCsv,
  parseQuestionsFromJson,
} from '../../data/questions';
import { audioEngine } from '../../services/audioEngine';
import { resolveExamClassAndTest } from '../../services/googleDriveSync';
import { listeningAudioService } from '../../services/listeningAudioService';
import { triggerFileDownload } from '../../services/saveStore';
import {
  ActiveTestSelection,
  DriveExamListItem,
  DriveSyncStatus,
  QuestionItem,
  SaveData,
} from '../../types/game';
import { StageBackdrop } from '../art/StageBackdrop';
import { FormattedOptionText } from '../battle/FormattedQuestion';
import { UtilityControls } from '../common/UtilityControls';

interface QuestionManagerScreenProps {
  save: SaveData;
  driveStatus: DriveSyncStatus;
  onUpdateBank: (
    nextBank: QuestionItem[],
    nextExtraClasses?: string[],
    nextExtraTests?: Record<string, string[]>,
    nextSelection?: ActiveTestSelection
  ) => void;
  onPlayTestNow: (selection: ActiveTestSelection) => void;
  onSaveAndSyncDrive: (url: string) => void;
  onLoadDriveExam?: (exam: DriveExamListItem) => Promise<boolean> | void;
  onSyncAllDriveExams?: (url: string) => void;
  onBack: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
}

const DEFAULT_SECTIONS = [
  'Unit 7 • Trắc nghiệm',
  'Unit 7 • Viết lại câu',
  'Unit 7 • Tìm lỗi sai',
  'Unit 7 • Word Form',
  'Unit 8 • Trắc nghiệm',
  'Unit 8 • Viết lại câu',
  'Unit 8 • Tìm lỗi sai',
  'Unit 8 • Word Form',
  'Phrasal Verbs',
];

export const QuestionManagerScreen: React.FC<QuestionManagerScreenProps> = ({
  save,
  driveStatus,
  onUpdateBank,
  onPlayTestNow,
  onSaveAndSyncDrive,
  onLoadDriveExam,
  onSyncAllDriveExams,
  onBack,
  isFullscreen,
  onToggleFullscreen,
  onToggleMute,
}) => {
  const bank = save.questionBank;
  const extraClasses = save.extraClasses || [];
  const extraTests = save.extraTests || {};

  // Tree navigation state
  const [selectedClass, setSelectedClass] = useState<string>(save.activeSelection.className);
  const [selectedTest, setSelectedTest] = useState<string>(save.activeSelection.testName || '');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Google Drive sync bar & modals
  const [driveUrlInput, setDriveUrlInput] = useState<string>(driveStatus.syncUrl);
  const [showDriveFilesModal, setShowDriveFilesModal] = useState<boolean>(false);
  const [driveModalTab, setDriveModalTab] = useState<'csv' | 'audio'>('csv');
  const [previewingAudioId, setPreviewingAudioId] = useState<string | null>(null);
  const [previewStatus, setPreviewStatus] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle');
  const [previewErrorText, setPreviewErrorText] = useState<string | null>(null);
  const [showDriveGuideModal, setShowDriveGuideModal] = useState<boolean>(false);

  useEffect(() => {
    setDriveUrlInput(driveStatus.syncUrl);
  }, [driveStatus.syncUrl]);

  // Subscribe to listeningAudioService while previewing Drive audio files
  useEffect(() => {
    const unsub = listeningAudioService.subscribe((state) => {
      if (state.status === 'idle' || state.status === 'ended' || state.status === 'paused') {
        setPreviewStatus('idle');
        setPreviewingAudioId(null);
      } else if (state.status === 'loading') {
        setPreviewStatus('loading');
      } else if (state.status === 'playing') {
        setPreviewStatus('playing');
        setPreviewErrorText(null);
      } else if (state.status === 'error') {
        setPreviewStatus('error');
        setPreviewErrorText(state.errorNote || 'Không thể phát file âm thanh này.');
        setPreviewingAudioId(null);
      }
    });
    return () => {
      unsub();
      listeningAudioService.stop();
    };
  }, []);

  useEffect(() => {
    if (!showDriveFilesModal && previewingAudioId) {
      listeningAudioService.stop();
      setPreviewingAudioId(null);
      setPreviewStatus('idle');
      setPreviewErrorText(null);
    }
  }, [showDriveFilesModal, previewingAudioId]);

  // Status banner
  const [status, setStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Import file refs & mode
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');

  // Inline create / rename modal state
  const [treeModal, setTreeModal] = useState<
    | null
    | { kind: 'new_class' }
    | { kind: 'new_test'; className: string }
    | { kind: 'rename_class'; oldName: string }
    | { kind: 'rename_test'; className: string; oldName: string }
  >(null);
  const [treeModalValue, setTreeModalValue] = useState('');

  // Add / Edit Question Modal
  const [editingQuestion, setEditingQuestion] = useState<QuestionItem | null>(null);
  const [isNewQuestionModal, setIsNewQuestionModal] = useState(false);
  const [showMediaOptions, setShowMediaOptions] = useState(false);

  // Map danh mục đề thi từ Drive (?action=list) theo cặp className::testName
  const catalogByKey = useMemo(() => {
    const map = new Map<string, DriveExamListItem>();
    for (const exam of driveStatus.catalog || []) {
      const { className, testName } = resolveExamClassAndTest(exam);
      const key = `${className}::${testName}`;
      if (!map.has(key)) {
        map.set(key, exam);
      }
    }
    return map;
  }, [driveStatus.catalog]);

  // Build hierarchical tree: Class -> Tests, xếp thứ tự ngày tạo mới nhất trước & chia theo lớp
  const { allClasses, testsByClass, testMetaByKey } = useMemo(() => {
    const metaMap = new Map<
      string,
      { sortTs: number; createdAt?: string; updatedAt?: string }
    >();

    const recordMeta = (
      cls: string,
      test: string,
      createdAt?: string,
      updatedAt?: string
    ) => {
      if (!cls || !test) return;
      const key = `${cls}::${test}`;
      const ts = getExamDateTimestamp(createdAt, updatedAt);
      const prev = metaMap.get(key);
      if (!prev || ts > prev.sortTs) {
        metaMap.set(key, {
          sortTs: ts,
          createdAt: createdAt || prev?.createdAt,
          updatedAt: updatedAt || prev?.updatedAt,
        });
      }
    };

    const classSet = new Set<string>([...extraClasses]);
    for (const q of bank) {
      if (q.className) classSet.add(q.className);
      recordMeta(q.className, q.testName, q.createdAt, undefined);
    }
    for (const exam of driveStatus.catalog || []) {
      const { className, testName } = resolveExamClassAndTest(exam);
      if (className) classSet.add(className);
      recordMeta(className, testName, exam.meta?.createdAt, exam.updatedAt);
    }

    const byClass: Record<string, string[]> = {};
    const classOrder: Array<{ cls: string; newestTs: number }> = [];

    classSet.forEach((cls) => {
      const testSet = new Set<string>(extraTests[cls] || []);
      bank.filter((q) => q.className === cls).forEach((q) => testSet.add(q.testName));
      for (const exam of driveStatus.catalog || []) {
        const resolved = resolveExamClassAndTest(exam);
        if (resolved.className === cls && resolved.testName) {
          testSet.add(resolved.testName);
        }
      }
      const sortedTests = Array.from(testSet).sort((a, b) => {
        const tsA = metaMap.get(`${cls}::${a}`)?.sortTs ?? 0;
        const tsB = metaMap.get(`${cls}::${b}`)?.sortTs ?? 0;
        return tsB - tsA || a.localeCompare(b, 'vi');
      });
      byClass[cls] = sortedTests;
      const newestTs = sortedTests.reduce(
        (max, t) => Math.max(max, metaMap.get(`${cls}::${t}`)?.sortTs ?? 0),
        0
      );
      classOrder.push({ cls, newestTs });
    });

    classOrder.sort((a, b) => b.newestTs - a.newestTs || a.cls.localeCompare(b.cls, 'vi'));

    return {
      allClasses: classOrder.map((c) => c.cls),
      testsByClass: byClass,
      testMetaByKey: metaMap,
    };
  }, [bank, driveStatus.catalog, extraClasses, extraTests]);

  const effectiveClass = allClasses.includes(selectedClass)
    ? selectedClass
    : allClasses[0] || '';
  const currentTests = effectiveClass ? testsByClass[effectiveClass] || [] : [];
  const effectiveTest = currentTests.includes(selectedTest)
    ? selectedTest
    : currentTests[0] || '';

  const selectedCatalogExam = useMemo(
    () => (effectiveTest ? catalogByKey.get(`${effectiveClass}::${effectiveTest}`) : undefined),
    [catalogByKey, effectiveClass, effectiveTest]
  );

  const questionsInSelectedTest = useMemo(
    () =>
      bank.filter(
        (q) => q.className === effectiveClass && (!effectiveTest || q.testName === effectiveTest)
      ),
    [bank, effectiveClass, effectiveTest]
  );

  const visibleQuestions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return questionsInSelectedTest;
    return questionsInSelectedTest.filter(
      (q) =>
        q.question.toLowerCase().includes(query) ||
        q.section.toLowerCase().includes(query) ||
        q.optionA.toLowerCase().includes(query) ||
        q.optionB.toLowerCase().includes(query) ||
        q.optionC.toLowerCase().includes(query) ||
        q.optionD.toLowerCase().includes(query) ||
        q.explanation.toLowerCase().includes(query) ||
        (q.groupId && q.groupId.toLowerCase().includes(query)) ||
        (q.passage && q.passage.toLowerCase().includes(query)) ||
        (q.audioUrl && q.audioUrl.toLowerCase().includes(query)) ||
        (q.transcript && q.transcript.toLowerCase().includes(query))
    );
  }, [questionsInSelectedTest, searchQuery]);

  // ==================== TREE CRUD HANDLERS ====================
  const handleConfirmTreeModal = () => {
    const val = treeModalValue.trim();
    if (!val || !treeModal) return;

    audioEngine.playSfx('click');

    if (treeModal.kind === 'new_class') {
      const nextExtra = Array.from(new Set([...extraClasses, val]));
      const nextTests = { ...extraTests, [val]: extraTests[val] || ['Bài kiểm tra số 1'] };
      onUpdateBank(bank, nextExtra, nextTests);
      setSelectedClass(val);
      setSelectedTest(nextTests[val][0]);
      setStatus({ type: 'ok', text: `Đã tạo lớp mới "${val}".` });
    } else if (treeModal.kind === 'new_test') {
      const existingList = testsByClass[treeModal.className] || [];
      const nextTests = {
        ...extraTests,
        [treeModal.className]: Array.from(new Set([...existingList, val])),
      };
      onUpdateBank(bank, extraClasses, nextTests);
      setSelectedClass(treeModal.className);
      setSelectedTest(val);
      setStatus({ type: 'ok', text: `Đã thêm bài kiểm tra "${val}" vào ${treeModal.className}.` });
    } else if (treeModal.kind === 'rename_class') {
      const nextBank = bank.map((q) =>
        q.className === treeModal.oldName ? { ...q, className: val } : q
      );
      const nextExtra = extraClasses.map((c) => (c === treeModal.oldName ? val : c));
      const nextTests = { ...extraTests };
      if (nextTests[treeModal.oldName]) {
        nextTests[val] = Array.from(new Set([...(nextTests[val] || []), ...nextTests[treeModal.oldName]]));
        delete nextTests[treeModal.oldName];
      }
      const nextSel =
        save.activeSelection.className === treeModal.oldName
          ? { ...save.activeSelection, className: val }
          : undefined;
      onUpdateBank(nextBank, nextExtra, nextTests, nextSel);
      setSelectedClass(val);
      setStatus({ type: 'ok', text: `Đã đổi tên lớp thành "${val}".` });
    } else if (treeModal.kind === 'rename_test') {
      const nextBank = bank.map((q) =>
        q.className === treeModal.className && q.testName === treeModal.oldName
          ? { ...q, testName: val }
          : q
      );
      const list = (extraTests[treeModal.className] || []).map((t) =>
        t === treeModal.oldName ? val : t
      );
      const nextTests = { ...extraTests, [treeModal.className]: list };
      const nextSel =
        save.activeSelection.className === treeModal.className &&
        save.activeSelection.testName === treeModal.oldName
          ? {
              ...save.activeSelection,
              testName: val,
            }
          : undefined;
      onUpdateBank(nextBank, extraClasses, nextTests, nextSel);
      setSelectedTest(val);
      setStatus({ type: 'ok', text: `Đã đổi tên bài kiểm tra thành "${val}".` });
    }

    setTreeModal(null);
    setTreeModalValue('');
  };

  const handleDeleteClass = (clsName: string) => {
    const remainingBank = bank.filter((q) => q.className !== clsName);
    const nextExtra = extraClasses.filter((c) => c !== clsName);
    const nextTests = { ...extraTests };
    delete nextTests[clsName];
    if (remainingBank.length === 0 && nextExtra.length === 0) {
      audioEngine.playSfx('fail');
      setStatus({ type: 'err', text: 'Cần giữ lại ít nhất 1 lớp học trong hệ thống.' });
      return;
    }
    audioEngine.playSfx('click');
    onUpdateBank(remainingBank, nextExtra, nextTests);
    setStatus({ type: 'ok', text: `Đã xóa lớp "${clsName}".` });
  };

  const handleDeleteTest = (clsName: string, testName: string) => {
    const nextBank = bank.filter(
      (q) => !(q.className === clsName && q.testName === testName)
    );
    const nextTests = {
      ...extraTests,
      [clsName]: (extraTests[clsName] || []).filter((t) => t !== testName),
    };
    audioEngine.playSfx('click');
    onUpdateBank(nextBank, extraClasses, nextTests);
    setStatus({ type: 'ok', text: `Đã xóa bài kiểm tra "${testName}".` });
  };

  // ==================== QUESTION CRUD HANDLERS ====================
  const openAddQuestionModal = () => {
    audioEngine.playSfx('click');
    setIsNewQuestionModal(true);
    setShowMediaOptions(false);
    setEditingQuestion({
      id: `q_${Date.now()}`,
      className: effectiveClass,
      testName: effectiveTest || 'Bài kiểm tra mới',
      section: 'Trắc nghiệm',
      questionType: 'mcq',
      difficulty: 1,
      question: '',
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      correctIndex: 0,
      acceptedAnswers: [],
      explanation: '',
      groupId: '',
      passage: '',
      audioUrl: '',
      transcript: '',
    });
  };

  const openEditQuestionModal = (q: QuestionItem) => {
    audioEngine.playSfx('click');
    setIsNewQuestionModal(false);
    setShowMediaOptions(Boolean(q.groupId || q.passage || q.audioUrl || q.transcript));
    setEditingQuestion({
      ...q,
      questionType: q.questionType || (isWrittenQuestion(q) ? 'rewrite' : 'mcq'),
      acceptedAnswers: q.acceptedAnswers ? [...q.acceptedAnswers] : [],
      groupId: q.groupId || '',
      passage: q.passage || '',
      audioUrl: q.audioUrl || '',
      transcript: q.transcript || '',
    });
  };

  const handleSaveQuestionModal = () => {
    if (!editingQuestion) return;
    const isWritten =
      editingQuestion.questionType !== undefined &&
      editingQuestion.questionType !== 'mcq' &&
      editingQuestion.questionType !== 'multiple_choice';
    const cleanedAccepted = (editingQuestion.acceptedAnswers || [])
      .map((s) => s.trim())
      .filter(Boolean);

    if (!editingQuestion.question.trim()) {
      audioEngine.playSfx('fail');
      setStatus({ type: 'err', text: 'Vui lòng nhập nội dung câu hỏi.' });
      return;
    }

    if (isWritten) {
      if (cleanedAccepted.length === 0 && !editingQuestion.optionA.trim()) {
        audioEngine.playSfx('fail');
        setStatus({
          type: 'err',
          text: 'Vui lòng nhập ít nhất 1 Đáp án mẫu cho câu tự luận / ghi đáp án.',
        });
        return;
      }
    } else if (
      !editingQuestion.optionA.trim() ||
      !editingQuestion.optionB.trim() ||
      !editingQuestion.optionC.trim() ||
      !editingQuestion.optionD.trim()
    ) {
      audioEngine.playSfx('fail');
      setStatus({ type: 'err', text: 'Vui lòng nhập đầy đủ cả 4 đáp án A, B, C, D.' });
      return;
    }

    const groupIdClean = editingQuestion.groupId?.trim() || undefined;
    const passageClean = editingQuestion.passage?.trim() || undefined;
    const audioUrlClean = editingQuestion.audioUrl?.trim() || undefined;
    const transcriptClean = editingQuestion.transcript?.trim() || undefined;

    const finalOptionA = editingQuestion.optionA.trim() || (cleanedAccepted[0] ?? '');
    const primaryAnswer =
      (isWritten && cleanedAccepted[0]) ||
      getQuestionOptions({ ...editingQuestion, optionA: finalOptionA })[editingQuestion.correctIndex] ||
      finalOptionA;

    const cleaned: QuestionItem = {
      ...editingQuestion,
      className: editingQuestion.className.trim() || effectiveClass,
      testName: editingQuestion.testName.trim() || effectiveTest || 'Bài kiểm tra mới',
      section: editingQuestion.section.trim() || (isWritten ? 'Viết lại câu' : 'Trắc nghiệm'),
      questionType: isWritten ? editingQuestion.questionType || 'rewrite' : 'mcq',
      question: editingQuestion.question.trim(),
      optionA: finalOptionA,
      optionB: editingQuestion.optionB.trim(),
      optionC: editingQuestion.optionC.trim(),
      optionD: editingQuestion.optionD.trim(),
      acceptedAnswers: isWritten && cleanedAccepted.length > 0 ? cleanedAccepted : undefined,
      explanation:
        editingQuestion.explanation.trim() ||
        `Đáp án đúng là: ${primaryAnswer}.`,
      groupId: groupIdClean,
      passage: passageClean,
      audioUrl: audioUrlClean,
      transcript: transcriptClean,
      source: editingQuestion.source || 'local',
      createdAt: editingQuestion.createdAt || new Date().toISOString(),
    };

    const nextBank = isNewQuestionModal
      ? [cleaned, ...bank]
      : bank.map((q) => (q.id === cleaned.id ? cleaned : q));

    audioEngine.playSfx('correct');
    onUpdateBank(nextBank, extraClasses, extraTests);
    setSelectedClass(cleaned.className);
    setSelectedTest(cleaned.testName);
    setEditingQuestion(null);
    setStatus({
      type: 'ok',
      text: isNewQuestionModal ? 'Đã thêm câu hỏi mới vào bài kiểm tra!' : 'Đã cập nhật câu hỏi!',
    });
  };

  const handleDeleteQuestion = (id: string) => {
    audioEngine.playSfx('click');
    const nextBank = bank.filter((q) => q.id !== id);
    onUpdateBank(nextBank, extraClasses, extraTests);
  };

  // ==================== CSV / JSON IMPORT & EXPORT ====================
  const triggerImport = (mode: 'append' | 'replace') => {
    audioEngine.playSfx('click');
    setImportMode(mode);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const lower = file.name.toLowerCase();
      const baseFileName = file.name.replace(/\.(json|csv)$/i, '').trim() || 'Đề nhập từ máy';
      const result = lower.endsWith('.csv')
        ? parseQuestionsFromCsv(text)
        : parseQuestionsFromJson(text, {
            fallbackTestName: baseFileName,
            source: 'local',
          });

      if (result.error || result.questions.length === 0) {
        audioEngine.playSfx('fail');
        setStatus({ type: 'err', text: result.error || 'File không có câu hỏi hợp lệ.' });
        return;
      }

      const importTimestamp = new Date().toISOString();
      const localTaggedQuestions: QuestionItem[] = result.questions.map((q) => ({
        ...q,
        source: 'local',
        createdAt: q.createdAt || importTimestamp,
      }));

      if (importMode === 'append') {
        const { merged, addedCount, skippedCount } = mergeQuestionsSkipDuplicates(
          bank,
          localTaggedQuestions
        );
        const first = localTaggedQuestions[0];
        audioEngine.playSfx('capture_success');
        onUpdateBank(merged, extraClasses, extraTests, {
          className: first.className,
          testName: first.testName,
        });
        setSelectedClass(first.className);
        setSelectedTest(first.testName);
        setStatus({
          type: 'ok',
          text: `Đã bổ sung ${addedCount} câu hỏi mới (bỏ qua ${skippedCount} câu trùng ID) từ "${file.name}".`,
        });
      } else {
        const first = localTaggedQuestions[0];
        audioEngine.playSfx('capture_success');
        onUpdateBank(localTaggedQuestions, [], {}, {
          className: first.className,
          testName: first.testName,
        });
        setSelectedClass(first.className);
        setSelectedTest(first.testName);
        setStatus({
          type: 'ok',
          text: `Đã thay thế toàn bộ kho đề bằng ${localTaggedQuestions.length} câu hỏi từ "${file.name}".`,
        });
      }
    } catch {
      audioEngine.playSfx('fail');
      setStatus({ type: 'err', text: 'Không thể đọc tệp từ máy tính.' });
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden">
      <StageBackdrop bgKey="dex">
        <div className="tv-safe-zone relative flex h-full w-full flex-col gap-3.5">
          {/* Header */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl xl:text-3xl font-extrabold text-white">
                Quản Lý Lớp Học & Bài Kiểm Tra
              </h1>
              <p className="text-xs xl:text-sm text-slate-300 mt-0.5">
                Hỗ trợ đề chuẩn JSON <span className="text-emerald-300 font-bold">mrson-exam-v1</span> &amp; tương thích ngược CSV 12/16 cột · Tải nhanh từ Google Drive theo từng đề hoặc nhập file từ máy tính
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

          {/* Compact Top Bar: Google Drive Folder Auto-Sync */}
          <div className="anime-glass clip-angled-sm flex items-center justify-between gap-2.5 border-emerald-400/45 px-3.5 py-2">
            <div className="flex items-center gap-2 shrink-0">
              <Cloud className="h-4 w-4 text-emerald-400 shrink-0" />
              <span className="font-display text-xs xl:text-sm font-extrabold text-emerald-300 whitespace-nowrap">
                Kết nối Thư mục Google Drive
              </span>
            </div>

            <input
              type="url"
              value={driveUrlInput}
              onChange={(e) => setDriveUrlInput(e.target.value)}
              placeholder="Dán link Google Apps Script Web App (https://script.google.com/macros/s/.../exec)"
              className="flex-1 min-w-0 rounded-lg bg-slate-950/90 border border-slate-600/90 px-3 py-1.5 text-xs font-mono text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={driveStatus.syncing}
                onClick={() => {
                  audioEngine.playSfx('click');
                  onSaveAndSyncDrive(driveUrlInput);
                }}
                className="clip-angled-sm flex items-center gap-1.5 bg-emerald-400 hover:bg-emerald-300 px-3 py-1.5 text-xs font-black text-slate-950 cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${driveStatus.syncing ? 'animate-spin' : ''}`}
                />
                <span>{driveStatus.syncing ? 'Đang quét...' : 'Lưu & Đồng bộ ngay'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playSfx('click');
                  setDriveModalTab('csv');
                  setShowDriveFilesModal(true);
                }}
                className="flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-sky-400/50 px-2.5 py-1.5 text-xs font-bold text-sky-200 cursor-pointer whitespace-nowrap"
              >
                <FolderOpen className="h-3.5 w-3.5 text-sky-400" />
                <span>
                  File Drive ({driveStatus.files.length} đề
                  {driveStatus.audioFiles.length > 0
                    ? ` · ${driveStatus.audioFiles.length} audio`
                    : ''}
                  )
                </span>
              </button>

              <button
                type="button"
                title="Hướng dẫn nhanh 3 bước kết nối Google Drive"
                onClick={() => {
                  audioEngine.playSfx('click');
                  setShowDriveGuideModal(true);
                }}
                className="flex items-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-600 px-2.5 py-1.5 text-xs font-bold text-slate-200 cursor-pointer whitespace-nowrap"
              >
                <HelpCircle className="h-3.5 w-3.5 text-amber-300" />
                <span>Hướng dẫn (?)</span>
              </button>
            </div>
          </div>

          {/* Status Notification Bar */}
          {status && (
            <div
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2 text-sm font-semibold ${
                status.type === 'ok'
                  ? 'bg-emerald-950/75 border-emerald-400/60 text-emerald-200'
                  : 'bg-rose-950/75 border-rose-400/60 text-rose-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {status.type === 'ok' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-400 shrink-0" />
                )}
                <span>{status.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setStatus(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
                aria-label="Đóng thông báo"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* 2-Column Workspace */}
          <div className="grid flex-1 grid-cols-12 gap-4 min-h-0">
            {/* LEFT 4 COLS: Hierarchical Class -> Tests Tree */}
            <div className="col-span-4 anime-glass clip-angled flex flex-col justify-between p-4 gap-3 min-h-0">
              <div className="flex items-center justify-between gap-2 border-b border-slate-700/60 pb-2.5">
                <span className="font-display text-sm font-extrabold text-sky-300">
                  CÂY LỚP HỌC ({allClasses.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playSfx('click');
                    setTreeModal({ kind: 'new_class' });
                    setTreeModalValue('');
                  }}
                  className="flex items-center gap-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 px-3 py-1.5 text-xs font-black text-slate-950 cursor-pointer whitespace-nowrap"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                  <span>+ Tạo Lớp</span>
                </button>
              </div>

              {/* Internally Scrollable Tree */}
              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 min-h-0">
                {allClasses.map((cls) => {
                  const clsTests = testsByClass[cls] || [];
                  const clsCount = bank.filter((q) => q.className === cls).length;

                  return (
                    <div
                      key={cls}
                      className="rounded-xl bg-slate-950/70 border border-slate-700/60 p-2.5 space-y-2"
                    >
                      {/* Class Row */}
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedClass(cls);
                            setSelectedTest(clsTests[0] || '');
                          }}
                          className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <span className="font-display text-sm font-black text-white truncate">
                            {cls}
                          </span>
                          <span className="text-xs font-bold text-slate-400 tabular-nums shrink-0">
                            ({clsCount} câu)
                          </span>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            title="Thêm bài kiểm tra vào lớp này"
                            onClick={() => {
                              setTreeModal({ kind: 'new_test', className: cls });
                              setTreeModalValue('');
                            }}
                            className="rounded p-1 text-emerald-400 hover:bg-slate-800 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Đổi tên lớp"
                            onClick={() => {
                              setTreeModal({ kind: 'rename_class', oldName: cls });
                              setTreeModalValue(cls);
                            }}
                            className="rounded p-1 text-slate-300 hover:bg-slate-800 cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Xóa lớp"
                            onClick={() => handleDeleteClass(cls)}
                            className="rounded p-1 text-rose-400 hover:bg-slate-800 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Nested Tests */}
                      <div className="space-y-1 pl-2 border-l border-slate-700/80">
                        {clsTests.map((tName) => {
                          const testQuestions = bank.filter(
                            (q) => q.className === cls && q.testName === tName
                          );
                          const tCount = testQuestions.length;
                          const catalogItem = catalogByKey.get(`${cls}::${tName}`);
                          const isFromDrive =
                            testQuestions.some((q) => q.source === 'google_drive') ||
                            Boolean(catalogItem);
                          const isUnloadedDrive = Boolean(catalogItem) && tCount === 0;
                          const isLoadingThis =
                            Boolean(catalogItem) && driveStatus.loadingExamId === catalogItem?.id;
                          const isViewing = effectiveClass === cls && effectiveTest === tName;
                          const isActiveGameTest =
                            save.activeSelection.className === cls &&
                            save.activeSelection.testName === tName;

                          return (
                            <div
                              key={tName}
                              className={`group flex items-center justify-between gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors border ${
                                isViewing
                                  ? 'bg-sky-500/20 border-sky-400/70 text-white'
                                  : 'bg-slate-900/60 border-transparent text-slate-300 hover:bg-slate-800/80'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  audioEngine.playSfx('click');
                                  setSelectedClass(cls);
                                  setSelectedTest(tName);
                                  if (isUnloadedDrive && catalogItem && onLoadDriveExam) {
                                    void onLoadDriveExam(catalogItem);
                                  }
                                }}
                                className="min-w-0 flex-1 text-left cursor-pointer"
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="text-xs xl:text-sm font-bold truncate">
                                    {tName}
                                  </span>
                                  {isFromDrive ? (
                                    <span className="inline-flex items-center gap-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 px-1.5 py-0.5 text-[10px] font-black text-emerald-300 shrink-0 uppercase">
                                      {isLoadingThis ? (
                                        <Loader2 className="h-2.5 w-2.5 animate-spin" />
                                      ) : (
                                        <Cloud className="h-2.5 w-2.5" />
                                      )}
                                      {catalogItem ? catalogItem.format.toUpperCase() : 'Drive'}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-0.5 rounded bg-slate-800 border border-slate-600/70 px-1.5 py-0.5 text-[10px] font-bold text-slate-300 shrink-0">
                                      <HardDrive className="h-2.5 w-2.5" />
                                      Máy tính
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-400 tabular-nums">
                                  {isLoadingThis
                                    ? 'Đang tải đề từ Drive...'
                                    : isUnloadedDrive
                                      ? `${
                                          catalogItem?.meta?.questionCount
                                            ? `${catalogItem.meta.questionCount} câu · `
                                            : ''
                                        }Bấm để tải từ Drive`
                                      : `${tCount} câu`}
                                  {(() => {
                                    const meta = testMetaByKey.get(`${cls}::${tName}`);
                                    const dateText = formatExamDateLabel(
                                      meta?.createdAt,
                                      meta?.updatedAt
                                    );
                                    return dateText ? ` · ${dateText}` : '';
                                  })()}
                                  {isActiveGameTest ? ' · Đang chọn' : ''}
                                </div>
                              </button>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  title="Chọn làm đề đang chơi và chuyển thẳng ra Bản đồ săn thú"
                                  onClick={() => {
                                    audioEngine.playSfx('correct');
                                    onPlayTestNow({
                                      className: cls,
                                      testName: tName,
                                    });
                                  }}
                                  className={`rounded px-2 py-1 text-[11px] font-black cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                                    isActiveGameTest
                                      ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                                      : 'bg-sky-500/20 border border-sky-400/50 text-sky-200 hover:bg-sky-400 hover:text-slate-950'
                                  }`}
                                >
                                  {isActiveGameTest ? (
                                    <Check className="h-3 w-3" />
                                  ) : (
                                    <Play className="h-3 w-3" />
                                  )}
                                  <span>Chơi ngay</span>
                                </button>
                                <button
                                  type="button"
                                  title="Đổi tên bài kiểm tra"
                                  onClick={() => {
                                    setTreeModal({
                                      kind: 'rename_test',
                                      className: cls,
                                      oldName: tName,
                                    });
                                    setTreeModalValue(tName);
                                  }}
                                  className="rounded p-1 text-slate-400 hover:text-white hover:bg-slate-700 cursor-pointer"
                                >
                                  <Edit3 className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  title="Xóa bài kiểm tra"
                                  onClick={() => handleDeleteTest(cls, tName)}
                                  className="rounded p-1 text-rose-400 hover:bg-slate-700 cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Refresh Drive Bank Button */}
              <button
                type="button"
                disabled={driveStatus.syncing}
                onClick={() => {
                  audioEngine.playSfx('click');
                  onSaveAndSyncDrive(driveUrlInput);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-emerald-400/50 py-2 text-xs font-bold text-emerald-300 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${driveStatus.syncing ? 'animate-spin' : ''}`} />
                <span>
                  {driveStatus.syncing
                    ? 'Đang đồng bộ kho đề Google Drive...'
                    : 'Làm Mới Kho Đề Từ Google Drive'}
                </span>
              </button>
            </div>

            {/* RIGHT 8 COLS: Question List + Search + Import/Export */}
            <div className="col-span-8 anime-glass clip-angled flex flex-col justify-between p-4 gap-3 min-h-0">
              {/* Top Search & Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-700/60 pb-2.5">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-sky-300 truncate">
                    {effectiveClass} · {questionsInSelectedTest.length} câu hỏi trọn gói
                  </div>
                  <div className="font-display text-base xl:text-lg font-black text-white truncate">
                    {effectiveTest || 'Chưa chọn bài kiểm tra'}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm nhanh câu hỏi..."
                      className="w-48 xl:w-56 rounded-lg bg-slate-950/90 border border-slate-600 pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
                    />
                  </div>

                  {effectiveTest && (
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('correct');
                        onPlayTestNow({
                          className: effectiveClass,
                          testName: effectiveTest,
                        });
                      }}
                      className="flex items-center gap-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 px-3.5 py-1.5 text-xs font-black text-slate-950 cursor-pointer whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Chơi Ngay Bài Này</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={openAddQuestionModal}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 px-3.5 py-1.5 text-xs font-black text-slate-950 cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4" />
                    <span>+ Thêm Câu Hỏi</span>
                  </button>
                </div>
              </div>

              {/* Internally Scrollable Questions List */}
              <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-0">
                {visibleQuestions.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center text-slate-400 gap-3 py-8">
                    {selectedCatalogExam && questionsInSelectedTest.length === 0 ? (
                      driveStatus.loadingExamId === selectedCatalogExam.id ? (
                        <>
                          <Loader2 className="h-7 w-7 animate-spin text-emerald-400" />
                          <p className="text-sm font-bold text-emerald-200">
                            Đang tải chi tiết đề &ldquo;{effectiveTest}&rdquo; từ Google Drive...
                          </p>
                        </>
                      ) : (
                        <>
                          <Cloud className="h-7 w-7 text-emerald-400" />
                          <p className="text-sm font-bold text-white">
                            Đề &ldquo;{effectiveTest}&rdquo; ({selectedCatalogExam.format.toUpperCase()}) nằm trên Google Drive và chưa tải chi tiết về máy.
                          </p>
                          {onLoadDriveExam && (
                            <button
                              type="button"
                              onClick={() => {
                                audioEngine.playSfx('click');
                                void onLoadDriveExam(selectedCatalogExam);
                              }}
                              className="clip-angled-sm flex items-center gap-2 bg-emerald-400 hover:bg-emerald-300 px-4 py-2 text-xs font-black text-slate-950 cursor-pointer"
                            >
                              <Download className="h-3.5 w-3.5" />
                              <span>Tải Chi Tiết Đề Này Ngay</span>
                            </button>
                          )}
                        </>
                      )
                    ) : (
                      <>
                        <p className="text-sm font-semibold">
                          Chưa có câu hỏi nào trong bộ lọc này.
                        </p>
                        <p className="text-xs">
                          Bấm <strong>+ Thêm Câu Hỏi</strong> hoặc <strong>Nhập File .JSON (mrson-exam-v1) / .CSV</strong> bên dưới.
                        </p>
                      </>
                    )}
                  </div>
                ) : (
                  visibleQuestions.map((q, idx) => {
                    const opts = getQuestionOptions(q);
                    const isWritten = isWrittenQuestion(q);
                    const models = isWritten ? getModelAnswers(q) : [];
                    return (
                      <div
                        key={q.id}
                        className="flex items-start justify-between gap-3 rounded-xl bg-slate-950/75 border border-slate-800 hover:border-slate-600 px-3.5 py-2.5 transition-colors"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold">
                            <span className="font-display text-slate-400">#{idx + 1}</span>
                            <span className="text-amber-300">{q.section}</span>
                            {isWritten && (
                              <>
                                <span aria-hidden="true" className="text-slate-600">·</span>
                                <span className="inline-flex items-center gap-1 rounded bg-cyan-500/20 border border-cyan-400/50 px-1.5 py-0.5 text-[10px] font-extrabold text-cyan-200">
                                  <PenLine className="h-2.5 w-2.5" />
                                  Ghi đáp án
                                </span>
                              </>
                            )}
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="text-sky-300">
                              Độ khó {q.difficulty} (
                              {q.difficulty === 1 ? 'Thường' : q.difficulty === 2 ? 'Hiếm' : 'Boss'})
                            </span>
                            {q.passage && (
                              <>
                                <span aria-hidden="true" className="text-slate-600">·</span>
                                <span className="inline-flex items-center gap-1 text-cyan-300">
                                  <BookOpen className="h-3 w-3" />
                                  Bài đọc
                                </span>
                              </>
                            )}
                            {q.wordBank && q.wordBank.length > 0 && (
                              <>
                                <span aria-hidden="true" className="text-slate-600">·</span>
                                <span className="text-amber-200">
                                  Word Bank ({q.wordBank.length})
                                </span>
                              </>
                            )}
                            {(q.audioUrl || q.transcript) && (
                              <>
                                <span aria-hidden="true" className="text-slate-600">·</span>
                                <span className="inline-flex items-center gap-1 text-fuchsia-300">
                                  <Headphones className="h-3 w-3" />
                                  {q.audioUrl && q.audioUrl.toUpperCase() !== 'TTS'
                                    ? `Audio: ${q.audioUrl}`
                                    : 'Nghe (TTS)'}
                                </span>
                              </>
                            )}
                            {q.groupId && (
                              <>
                                <span aria-hidden="true" className="text-slate-600">·</span>
                                <span className="text-emerald-300 font-mono text-[10px]">
                                  Nhóm: {q.groupId}
                                </span>
                              </>
                            )}
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span className="text-slate-500 font-mono text-[10px]">{q.id}</span>
                          </div>
                          <div className="text-sm font-bold text-white leading-snug whitespace-normal break-words">
                            <FormattedOptionText text={q.question} />
                          </div>
                          {isWritten && models.length > 0 && (
                            <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/35 px-2.5 py-1.5 text-xs space-y-0.5">
                              <div className="text-[10px] font-black uppercase tracking-wider text-emerald-300">
                                Đáp án mẫu ({models.length}):
                              </div>
                              {models.map((ans, aIdx) => (
                                <div key={aIdx} className="font-bold text-emerald-100 whitespace-normal break-words">
                                  ✓ {ans}
                                </div>
                              ))}
                            </div>
                          )}
                          {opts.some((o) => o.trim().length > 0) && (
                          <div className="grid grid-cols-1 xl:grid-cols-2 gap-x-4 gap-y-1 pt-0.5 text-xs">
                            {opts.map((optText, oIdx) => {
                              if (!optText.trim()) return null;
                              const isRight = oIdx === q.correctIndex;
                              return (
                                <div
                                  key={oIdx}
                                  className={`whitespace-normal break-words leading-snug ${
                                    isRight
                                      ? 'text-emerald-300 font-bold'
                                      : 'text-slate-300 font-medium'
                                  }`}
                                >
                                  <span className="font-display mr-1">
                                    {['A', 'B', 'C', 'D'][oIdx]}.
                                  </span>
                                  <FormattedOptionText text={optText} />
                                </div>
                              );
                            })}
                          </div>
                          )}
                          {q.explanation && (
                            <div className="text-[11px] text-slate-400 leading-snug whitespace-normal break-words pt-0.5">
                              Giải thích: {q.explanation}
                            </div>
                          )}
                          {q.evidence && (
                            <div className="text-[11px] text-emerald-300/90 leading-snug whitespace-normal break-words">
                              Dẫn chứng: &ldquo;{q.evidence}&rdquo;
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0 pt-1">
                          <button
                            type="button"
                            onClick={() => openEditQuestionModal(q)}
                            className="rounded-lg bg-slate-800 hover:bg-sky-500 hover:text-slate-950 p-1.5 text-slate-200 cursor-pointer"
                            title="Sửa câu hỏi"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="rounded-lg bg-slate-800 hover:bg-rose-500 hover:text-white p-1.5 text-rose-400 cursor-pointer"
                            title="Xóa câu hỏi"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Bottom Flexible CSV / JSON Import & Export Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700/60 pt-2.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.json"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => triggerImport('append')}
                    className="clip-angled-sm flex items-center gap-1.5 bg-sky-500 hover:bg-sky-400 px-3.5 py-2 text-xs font-black text-slate-950 cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Nhập .JSON (mrson-exam-v1) / .CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerImport('replace')}
                    className="clip-angled-sm flex items-center gap-1.5 bg-slate-800 hover:bg-rose-500/90 hover:text-white border border-slate-600 px-3 py-2 text-xs font-bold text-slate-200 cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Nhập Thay Thế Toàn Bộ</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      triggerFileDownload(
                        'mau_de_tieng_anh_16_cot.csv',
                        generateSampleCsvTemplate(),
                        'text/csv;charset=utf-8'
                      );
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-600 px-3 py-2 text-xs font-bold text-slate-200 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5 text-amber-300" />
                    <span>Mẫu CSV 16 Cột</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      const list =
                        questionsInSelectedTest.length > 0 ? questionsInSelectedTest : bank;
                      triggerFileDownload(
                        `de_${effectiveClass.replace(/\s+/g, '_')}.csv`,
                        exportQuestionsToCsv(list),
                        'text/csv;charset=utf-8'
                      );
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-emerald-500/50 px-3 py-2 text-xs font-bold text-emerald-300 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Xuất Đề .CSV</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      triggerFileDownload(
                        'toan_bo_ngan_hang_de.json',
                        JSON.stringify(bank, null, 2),
                        'application/json'
                      );
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-sky-500/50 px-3 py-2 text-xs font-bold text-sky-300 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Xuất Toàn Bộ .JSON</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Google Drive Detected Files & Audio Modal */}
          {showDriveFilesModal && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-6 backdrop-blur-sm">
              <div className="anime-glass clip-angled flex max-h-[82vh] w-full max-w-2xl flex-col border-emerald-400/70 p-6 gap-3.5 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-700/70 pb-3">
                  <div>
                    <h2 className="font-display text-xl font-black text-white flex items-center gap-2">
                      <Cloud className="h-5 w-5 text-emerald-400" />
                      <span>Tài Nguyên Trong Thư Mục Google Drive</span>
                    </h2>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {driveStatus.folderName
                        ? `Thư mục: ${driveStatus.folderName}`
                        : 'Chưa có thông tin thư mục'}
                      {driveStatus.lastSyncedAt
                        ? ` · Đồng bộ gần nhất: ${new Date(driveStatus.lastSyncedAt).toLocaleString('vi-VN')}`
                        : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      listeningAudioService.stop();
                      setShowDriveFilesModal(false);
                    }}
                    className="rounded-lg bg-slate-800 hover:bg-slate-700 p-1.5 text-slate-200 cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Segmented Tabs: CSV/Sheets vs Listening Audio */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      setDriveModalTab('csv');
                    }}
                    className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-black transition-colors cursor-pointer whitespace-nowrap ${
                      driveModalTab === 'csv'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-slate-900 border border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    <span>File Đề JSON / CSV ({driveStatus.files.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      setDriveModalTab('audio');
                    }}
                    className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-black transition-colors cursor-pointer whitespace-nowrap ${
                      driveModalTab === 'audio'
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-slate-900 border border-slate-700 text-slate-300 hover:text-white'
                    }`}
                  >
                    <Music className="h-3.5 w-3.5" />
                    <span>File Âm Thanh Listening ({driveStatus.audioFiles.length})</span>
                  </button>
                </div>

                {previewErrorText && driveModalTab === 'audio' && (
                  <div className="rounded-lg bg-rose-950/70 border border-rose-400/50 px-3 py-2 text-xs font-semibold text-rose-200">
                    {previewErrorText}
                  </div>
                )}

                <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-0">
                  {driveModalTab === 'csv' ? (
                    driveStatus.files.length === 0 ? (
                      <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-6 text-center text-sm text-slate-400">
                        Chưa phát hiện file đề JSON / CSV nào từ Google Drive. Hãy bấm{' '}
                        <strong className="text-emerald-300">Lưu &amp; Đồng bộ ngay</strong> để quét thư mục.
                      </div>
                    ) : (
                      driveStatus.files.map((f) => {
                        const catalogMatch = (driveStatus.catalog || []).find(
                          (item) => item.id === f.fileId
                        );
                        const isLoadingThis = driveStatus.loadingExamId === f.fileId;
                        const isJson = f.format === 'json' || f.sourceType === 'json';
                        return (
                          <div
                            key={f.fileId}
                            className="flex items-center justify-between gap-3 rounded-xl bg-slate-950/80 border border-slate-700/70 px-4 py-3"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2">
                                <FileSpreadsheet
                                  className={`h-4 w-4 shrink-0 ${
                                    isJson ? 'text-emerald-400' : 'text-sky-400'
                                  }`}
                                />
                                <span className="text-sm font-extrabold text-white truncate">
                                  {f.title || f.fileName}
                                </span>
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase shrink-0 ${
                                    isJson
                                      ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
                                      : 'bg-slate-800 text-sky-300'
                                  }`}
                                >
                                  {f.sourceType === 'google_sheet'
                                    ? 'Google Sheet'
                                    : isJson
                                      ? 'JSON'
                                      : 'CSV'}
                                </span>
                                {f.loaded && (
                                  <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-300 shrink-0">
                                    Đã tải
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-slate-400 truncate">
                                {f.fallbackClassName ? `Lớp: ${f.fallbackClassName} · ` : ''}
                                {f.fileName}
                                {(() => {
                                  const dateText = formatExamDateLabel(f.createdAt, f.lastUpdated);
                                  return dateText ? ` · Ngày tạo: ${dateText}` : '';
                                })()}
                              </div>
                              {f.parseWarning && (
                                <div className="text-[11px] text-amber-300 truncate">
                                  Cảnh báo: {f.parseWarning}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <div className="font-display text-sm font-black text-amber-300 tabular-nums">
                                {f.questionCount > 0 ? `${f.questionCount} câu` : 'Chưa tải'}
                              </div>
                              {catalogMatch && onLoadDriveExam && (
                                <button
                                  type="button"
                                  disabled={isLoadingThis}
                                  onClick={() => {
                                    audioEngine.playSfx('click');
                                    void onLoadDriveExam(catalogMatch);
                                  }}
                                  className="flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-emerald-400 hover:text-slate-950 border border-slate-600 px-2.5 py-1.5 text-[11px] font-black text-slate-200 cursor-pointer disabled:opacity-60"
                                >
                                  {isLoadingThis ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Download className="h-3 w-3" />
                                  )}
                                  <span>{f.loaded ? 'Tải lại' : 'Tải đề'}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )
                  ) : driveStatus.audioFiles.length === 0 ? (
                    <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-6 text-center text-sm text-slate-400 space-y-1.5">
                      <p>Chưa phát hiện file âm thanh (.mp3 / .wav / .m4a) nào trong thư mục Google Drive.</p>
                      <p className="text-xs text-slate-500">
                        Hãy tải file băng nghe vào thư mục Drive (với Apps Script v2 trả về trường{' '}
                        <code className="text-sky-300">audioFiles</code>) rồi bấm Quét Lại Ngay. Bạn vẫn có thể dùng chế độ đọc hội thoại AI bằng cách điền{' '}
                        <code className="text-amber-300">TTS</code> vào cột audioUrl.
                      </p>
                    </div>
                  ) : (
                    driveStatus.audioFiles.map((af) => {
                      const isThisActive = previewingAudioId === af.fileId;
                      const isThisLoading = isThisActive && previewStatus === 'loading';
                      const isThisPlaying = isThisActive && previewStatus === 'playing';
                      return (
                        <div
                          key={af.fileId}
                          className="flex items-center justify-between gap-3 rounded-xl bg-slate-950/80 border border-slate-700/70 px-4 py-3"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2">
                              <Headphones className="h-4 w-4 text-sky-400 shrink-0" />
                              <span className="text-sm font-extrabold text-white truncate">
                                {af.fileName}
                              </span>
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold uppercase text-fuchsia-300 shrink-0">
                                {af.mimeType?.split('/')[1] || 'AUDIO'}
                              </span>
                            </div>
                            <div className="text-xs text-slate-400 truncate">
                              Điền vào cột audioUrl:{' '}
                              <code className="text-emerald-300 font-mono">{af.fileName}</code>
                              {af.folderPath ? ` · Thư mục: ${af.folderPath}` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (isThisActive) {
                                listeningAudioService.stop();
                                setPreviewingAudioId(null);
                                setPreviewStatus('idle');
                              } else {
                                setPreviewErrorText(null);
                                setPreviewingAudioId(af.fileId);
                                setPreviewStatus('loading');
                                void listeningAudioService.previewDriveFile(af);
                              }
                            }}
                            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                              isThisPlaying
                                ? 'bg-rose-500 hover:bg-rose-400 text-white'
                                : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                            }`}
                          >
                            {isThisLoading ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                <span>Đang tải...</span>
                              </>
                            ) : isThisPlaying ? (
                              <>
                                <Square className="h-3 w-3 fill-current" />
                                <span>Dừng</span>
                              </>
                            ) : (
                              <>
                                <Play className="h-3.5 w-3.5 fill-current" />
                                <span>Nghe thử</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-slate-700/70 pt-3">
                  <span className="text-xs font-bold text-slate-300">
                    Tổng cộng: {driveStatus.files.length} file đề ({driveStatus.totalDriveQuestions} câu) ·{' '}
                    {driveStatus.audioFiles.length} file âm thanh
                  </span>
                  <div className="flex items-center gap-2">
                    {onSyncAllDriveExams && (
                      <button
                        type="button"
                        disabled={driveStatus.syncing}
                        onClick={() => {
                          audioEngine.playSfx('click');
                          onSyncAllDriveExams(driveUrlInput);
                        }}
                        className="flex items-center gap-1.5 rounded-lg bg-sky-400 hover:bg-sky-300 px-3.5 py-2 text-xs font-black text-slate-950 cursor-pointer disabled:opacity-60"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Tải Tất Cả Đề (Offline)</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={driveStatus.syncing}
                      onClick={() => {
                        audioEngine.playSfx('click');
                        onSaveAndSyncDrive(driveUrlInput);
                      }}
                      className="flex items-center gap-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 px-4 py-2 text-xs font-black text-slate-950 cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${driveStatus.syncing ? 'animate-spin' : ''}`} />
                      <span>Quét Lại Danh Sách</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        listeningAudioService.stop();
                        setShowDriveFilesModal(false);
                      }}
                      className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      Đóng
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Quick 3-Step Google Drive Guide Modal */}
          {showDriveGuideModal && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-6 backdrop-blur-sm">
              <div className="anime-glass clip-angled w-full max-w-xl border-amber-400/70 p-6 space-y-4 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-700/70 pb-3">
                  <h2 className="font-display text-xl font-black text-amber-300 flex items-center gap-2">
                    <HelpCircle className="h-5 w-5" />
                    <span>Hướng Dẫn Nhanh Kết Nối Google Drive (3 Bước)</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowDriveGuideModal(false)}
                    className="rounded-lg bg-slate-800 hover:bg-slate-700 p-1.5 text-slate-200 cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <ol className="space-y-3 text-sm text-slate-200">
                  <li className="rounded-xl bg-slate-950/75 border border-slate-800 p-3">
                    <strong className="text-sky-300">Bước 1 · Bỏ file đề &amp; âm thanh vào thư mục Drive:</strong> Tải các file đề{' '}
                    <code className="text-emerald-300">.json (mrson-exam-v1)</code> hoặc{' '}
                    <code className="text-amber-300">.csv</code> (chuẩn 12/16 cột UTF-8) và file băng nghe{' '}
                    <code className="text-fuchsia-300">.mp3 / .wav</code> vào thư mục Drive dùng chung.
                  </li>
                  <li className="rounded-xl bg-slate-950/75 border border-slate-800 p-3">
                    <strong className="text-sky-300">Bước 2 · Triển khai Apps Script Web App:</strong> Trong Google Apps Script hỗ trợ{' '}
                    <code className="text-sky-300">?action=list</code>, <code className="text-sky-300">?action=get&amp;id=...</code>,{' '}
                    <code className="text-sky-300">?action=all</code>, đặt quyền truy cập là{' '}
                    <strong className="text-emerald-300">Anyone (Bất kỳ ai)</strong> rồi sao chép đường dẫn kết thúc bằng{' '}
                    <code className="text-amber-300">/exec</code>.
                  </li>
                  <li className="rounded-xl bg-slate-950/75 border border-slate-800 p-3">
                    <strong className="text-sky-300">Bước 3 · Dán link &amp; Đồng bộ tự động:</strong> Dán URL vào thanh{' '}
                    <em>Kết nối Thư mục Google Drive</em> rồi bấm <strong className="text-emerald-300">Lưu &amp; Đồng bộ ngay</strong>. Game tự quét danh sách lớp/đề tức thì và tải chi tiết từng đề khi bấm chọn!
                  </li>
                </ol>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => setShowDriveGuideModal(false)}
                    className="rounded-lg bg-sky-400 hover:bg-sky-300 px-5 py-2 text-sm font-black text-slate-950 cursor-pointer"
                  >
                    Đã Hiểu
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Inline Create / Rename Class or Test Modal */}
          {treeModal && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/75 px-6 backdrop-blur-sm">
              <div className="anime-glass clip-angled w-full max-w-md border-sky-400/70 p-6 space-y-4 shadow-2xl">
                <h2 className="font-display text-xl font-black text-white">
                  {treeModal.kind === 'new_class'
                    ? 'Tạo Lớp Học Mới'
                    : treeModal.kind === 'new_test'
                      ? `Tạo Bài Kiểm Tra Mới (${treeModal.className})`
                      : treeModal.kind === 'rename_class'
                        ? 'Đổi Tên Lớp Học'
                        : 'Đổi Tên Bài Kiểm Tra'}
                </h2>
                <input
                  type="text"
                  autoFocus
                  value={treeModalValue}
                  onChange={(e) => setTreeModalValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleConfirmTreeModal();
                  }}
                  placeholder={
                    treeModal.kind === 'new_class' || treeModal.kind === 'rename_class'
                      ? 'VD: Lớp 9SE1, Lớp 8A...'
                      : 'VD: Unit 9: World Englishes...'
                  }
                  className="w-full rounded-lg bg-slate-950 border border-slate-600 px-4 py-3 text-base font-bold text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTreeModal(null)}
                    className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-bold text-slate-300 cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmTreeModal}
                    className="rounded-lg bg-sky-400 px-5 py-2 text-sm font-black text-slate-950 cursor-pointer"
                  >
                    Xác Nhận
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Add / Edit Question Form Modal */}
          {editingQuestion && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-6 py-4 backdrop-blur-sm">
              <div className="anime-glass clip-angled flex max-h-[90vh] w-full max-w-3xl flex-col border-sky-400/70 p-5 gap-3 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-700/70 pb-2 shrink-0">
                  <h2 className="font-display text-xl font-black text-white">
                    {isNewQuestionModal ? 'Thêm Câu Hỏi Tiếng Anh Mới' : 'Chỉnh Sửa Câu Hỏi'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setEditingQuestion(null)}
                    className="rounded p-1 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-1 min-h-0">
                  <div className="grid grid-cols-4 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Lớp học</label>
                      <input
                        type="text"
                        value={editingQuestion.className}
                        onChange={(e) =>
                          setEditingQuestion({ ...editingQuestion, className: e.target.value })
                        }
                        className="w-full rounded-lg bg-slate-950 border border-slate-600 px-3 py-1.5 text-sm font-bold text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Bài kiểm tra</label>
                      <input
                        type="text"
                        value={editingQuestion.testName}
                        onChange={(e) =>
                          setEditingQuestion({ ...editingQuestion, testName: e.target.value })
                        }
                        className="w-full rounded-lg bg-slate-950 border border-slate-600 px-3 py-1.5 text-sm font-bold text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Phần bài tập</label>
                      <input
                        type="text"
                        list="section-suggestions"
                        value={editingQuestion.section}
                        onChange={(e) =>
                          setEditingQuestion({ ...editingQuestion, section: e.target.value })
                        }
                        className="w-full rounded-lg bg-slate-950 border border-slate-600 px-3 py-1.5 text-sm font-bold text-white"
                      />
                      <datalist id="section-suggestions">
                        {DEFAULT_SECTIONS.map((s) => (
                          <option key={s} value={s} />
                        ))}
                      </datalist>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">Độ khó (1–3)</label>
                      <select
                        value={editingQuestion.difficulty}
                        onChange={(e) =>
                          setEditingQuestion({
                            ...editingQuestion,
                            difficulty: Number(e.target.value) as 1 | 2 | 3,
                          })
                        }
                        className="w-full rounded-lg bg-slate-950 border border-slate-600 px-3 py-1.5 text-sm font-bold text-white"
                      >
                        <option value={1}>1 · Thú Thường</option>
                        <option value={2}>2 · Thú Hiếm</option>
                        <option value={3}>3 · Boss Huyền Thoại</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-950/60 p-2.5">
                    <span className="text-xs font-extrabold text-slate-300 mr-1">Hình thức trả lời:</span>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingQuestion({ ...editingQuestion, questionType: 'mcq' })
                      }
                      className={`rounded-lg px-3 py-1.5 text-xs font-extrabold cursor-pointer transition-colors ${
                        !editingQuestion.questionType ||
                        editingQuestion.questionType === 'mcq' ||
                        editingQuestion.questionType === 'multiple_choice'
                          ? 'bg-sky-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      Trắc nghiệm (A / B / C / D)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingQuestion({ ...editingQuestion, questionType: 'rewrite' })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold cursor-pointer transition-colors ${
                        editingQuestion.questionType &&
                        editingQuestion.questionType !== 'mcq' &&
                        editingQuestion.questionType !== 'multiple_choice'
                          ? 'bg-cyan-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      <PenLine className="h-3.5 w-3.5" />
                      <span>Tự luận · Ghi đáp án &amp; So sánh mẫu</span>
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Câu hỏi Tiếng Anh (Hỗ trợ [A]..[D] tìm lỗi sai, (WORD) Word Form, =&gt; viết lại câu)
                    </label>
                    <textarea
                      rows={2}
                      value={editingQuestion.question}
                      onChange={(e) =>
                        setEditingQuestion({ ...editingQuestion, question: e.target.value })
                      }
                      className="w-full rounded-lg bg-slate-950 border border-slate-600 px-3 py-2 text-sm font-semibold text-white"
                      placeholder='VD: "Are you free tomorrow?" he asked. => He asked me ______.'
                    />
                  </div>

                  {editingQuestion.questionType &&
                    editingQuestion.questionType !== 'mcq' &&
                    editingQuestion.questionType !== 'multiple_choice' && (
                      <div className="rounded-xl border border-cyan-400/45 bg-cyan-950/25 p-3 space-y-1.5">
                        <label className="block text-xs font-extrabold text-cyan-200">
                          Đáp án mẫu chấp nhận (Mỗi dòng 1 cách viết đúng — tự động bỏ qua lỗi viết hoa đầu câu &amp; dấu câu cuối câu)
                        </label>
                        <textarea
                          rows={2}
                          value={(editingQuestion.acceptedAnswers || []).join('\n')}
                          onChange={(e) =>
                            setEditingQuestion({
                              ...editingQuestion,
                              acceptedAnswers: e.target.value.split('\n'),
                            })
                          }
                          placeholder="VD: He asked me if I was free the next day."
                          className="w-full rounded-lg bg-slate-950 border border-cyan-500/60 px-3 py-2 text-sm font-semibold text-white"
                        />
                      </div>
                    )}

                  <div className="space-y-1">
                    {editingQuestion.questionType &&
                      editingQuestion.questionType !== 'mcq' &&
                      editingQuestion.questionType !== 'multiple_choice' && (
                        <div className="text-[11px] font-bold text-slate-400">
                          4 phương án A–D (Không bắt buộc — điền nếu muốn có thêm nút đổi sang trắc nghiệm):
                        </div>
                      )}
                  <div className="grid grid-cols-2 gap-2.5">
                    {(['optionA', 'optionB', 'optionC', 'optionD'] as const).map((field, idx) => (
                      <div key={field} className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingQuestion({
                              ...editingQuestion,
                              correctIndex: idx as 0 | 1 | 2 | 3,
                            })
                          }
                          title="Bấm để chọn làm đáp án đúng"
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md font-display text-xs font-black cursor-pointer ${
                            editingQuestion.correctIndex === idx
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-slate-800 text-slate-300 border border-slate-600'
                          }`}
                        >
                          {['A', 'B', 'C', 'D'][idx]}
                        </button>
                        <input
                          type="text"
                          value={editingQuestion[field]}
                          onChange={(e) =>
                            setEditingQuestion({ ...editingQuestion, [field]: e.target.value })
                          }
                          placeholder={`Đáp án ${['A', 'B', 'C', 'D'][idx]}`}
                          className="w-full rounded-lg bg-slate-950 border border-slate-600 px-3 py-1.5 text-sm text-white"
                        />
                      </div>
                    ))}
                  </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Giải thích ngữ pháp (Tiếng Việt)
                    </label>
                    <input
                      type="text"
                      value={editingQuestion.explanation}
                      onChange={(e) =>
                        setEditingQuestion({ ...editingQuestion, explanation: e.target.value })
                      }
                      placeholder="Giải thích ngắn gọn lý do chọn đáp án đúng..."
                      className="w-full rounded-lg bg-slate-950 border border-slate-600 px-3 py-1.5 text-sm text-white"
                    />
                  </div>

                  {/* Collapsible Reading / Listening Options */}
                  <div className="rounded-xl border border-slate-700/80 bg-slate-950/60 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        setShowMediaOptions((prev) => !prev);
                      }}
                      className="flex w-full items-center justify-between px-3.5 py-2.5 text-left hover:bg-slate-900/70 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2 text-xs font-extrabold text-cyan-300">
                        <BookOpen className="h-3.5 w-3.5" />
                        <Headphones className="h-3.5 w-3.5 text-fuchsia-300" />
                        <span>Tùy chọn Reading / Listening (Không bắt buộc)</span>
                        {(editingQuestion.groupId ||
                          editingQuestion.passage ||
                          editingQuestion.audioUrl ||
                          editingQuestion.transcript) && (
                          <span className="text-[10px] text-emerald-300 font-bold">· Đang cấu hình</span>
                        )}
                      </div>
                      {showMediaOptions ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </button>

                    {showMediaOptions && (
                      <div className="border-t border-slate-800 p-3.5 space-y-3">
                        <div className="grid grid-cols-12 gap-2.5">
                          <div className="col-span-4">
                            <label className="block text-[11px] font-bold text-slate-400 mb-1">
                              Mã nhóm (groupId)
                            </label>
                            <input
                              type="text"
                              value={editingQuestion.groupId || ''}
                              onChange={(e) =>
                                setEditingQuestion({ ...editingQuestion, groupId: e.target.value })
                              }
                              placeholder="VD: read_01, listen_01"
                              className="w-full rounded-lg bg-slate-950 border border-slate-600 px-3 py-1.5 text-xs font-mono text-white"
                            />
                          </div>

                          <div className="col-span-8">
                            <label className="block text-[11px] font-bold text-slate-400 mb-1">
                              Âm thanh Listening (audioUrl: tên file .mp3 Drive, URL, hoặc &quot;TTS&quot;)
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={editingQuestion.audioUrl || ''}
                                onChange={(e) =>
                                  setEditingQuestion({ ...editingQuestion, audioUrl: e.target.value })
                                }
                                placeholder='VD: u7_track1.mp3 hoặc TTS'
                                className="flex-1 min-w-0 rounded-lg bg-slate-950 border border-slate-600 px-3 py-1.5 text-xs font-mono text-white"
                              />
                              <select
                                value=""
                                onChange={(e) => {
                                  if (!e.target.value) return;
                                  setEditingQuestion({
                                    ...editingQuestion,
                                    audioUrl: e.target.value,
                                  });
                                }}
                                className="w-44 shrink-0 rounded-lg bg-slate-900 border border-sky-500/50 px-2 py-1.5 text-xs font-bold text-sky-200 cursor-pointer"
                                title="Chọn nhanh nguồn âm thanh từ Drive hoặc AI TTS"
                              >
                                <option value="">Chọn nhanh...</option>
                                <option value="TTS">TTS (Đọc hội thoại AI)</option>
                                {driveStatus.audioFiles.map((af) => (
                                  <option key={af.fileId} value={af.fileName}>
                                    Drive: {af.fileName}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-400 mb-1">
                            Đoạn văn Đọc hiểu (passage — hỗ trợ xuống dòng và mốc chỗ trống dạng (1) ___, [1])
                          </label>
                          <textarea
                            rows={3}
                            value={editingQuestion.passage || ''}
                            onChange={(e) =>
                              setEditingQuestion({ ...editingQuestion, passage: e.target.value })
                            }
                            placeholder="Dán đoạn văn Reading / Cloze Test tại đây..."
                            className="w-full rounded-lg bg-slate-950 border border-slate-600 px-3 py-2 text-xs leading-relaxed text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-400 mb-1">
                            Lời thoại Listening (transcript — dùng cho nút Xem Transcript &amp; tự động đọc 2 giọng Nam/Nữ)
                          </label>
                          <textarea
                            rows={3}
                            value={editingQuestion.transcript || ''}
                            onChange={(e) =>
                              setEditingQuestion({ ...editingQuestion, transcript: e.target.value })
                            }
                            placeholder={'Nam: Where did you go last summer?\nLan: I visited Da Nang with my family.'}
                            className="w-full rounded-lg bg-slate-950 border border-slate-600 px-3 py-2 text-xs leading-relaxed text-white"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-700/60 pt-2.5 shrink-0">
                  <span className="text-xs text-emerald-300 font-semibold">
                    Bấm vào chữ A / B / C / D bên trái để đánh dấu đáp án đúng (màu xanh lá).
                  </span>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setEditingQuestion(null)}
                      className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-bold text-slate-300 cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveQuestionModal}
                      className="clip-angled-sm bg-emerald-400 hover:bg-emerald-300 px-6 py-2 text-sm font-black text-slate-950 cursor-pointer"
                    >
                      Lưu Câu Hỏi
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </StageBackdrop>
    </div>
  );
};
