import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  Cloud,
  HardDrive,
  Layers,
  ListOrdered,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import {
  filterQuestionsBySelection,
  formatExamDateLabel,
  getExamDateTimestamp,
  getSelectionKey,
} from '../../data/questions';
import { audioEngine } from '../../services/audioEngine';
import { resolveExamClassAndTest } from '../../services/googleDriveSync';
import { questionDeck } from '../../services/questionDeck';
import {
  ActiveTestSelection,
  DriveExamListItem,
  QuestionItem,
  QuestionOrderMode,
} from '../../types/game';

interface ActiveTestFilterBarProps {
  questionBank: QuestionItem[];
  selection: ActiveTestSelection;
  questionOrder: QuestionOrderMode;
  progressVersion?: number;
  driveCatalog?: DriveExamListItem[];
  loadingExamId?: string | null;
  onChangeSelection: (next: ActiveTestSelection) => void;
  onToggleQuestionOrder: () => void;
  onResetProgress?: () => void;
}

/**
 * Thanh chọn đề 1 chạm siêu gọn (Lớp -> Bài kiểm tra trọn gói):
 * Hiển thị rõ tổng số đề (gồm cả danh mục Drive chưa tải), chế độ Trộn/Thứ tự, tiến độ Đã làm và nút "Chơi lại từ câu 1".
 */
export const ActiveTestFilterBar: React.FC<ActiveTestFilterBarProps> = ({
  questionBank,
  selection,
  questionOrder,
  progressVersion = 0,
  driveCatalog = [],
  loadingExamId = null,
  onChangeSelection,
  onToggleQuestionOrder,
  onResetProgress,
}) => {
  const catalogEntries = useMemo(
    () =>
      driveCatalog.map((exam) => ({
        exam,
        ...resolveExamClassAndTest(exam),
      })),
    [driveCatalog]
  );

  // Gom & xếp thứ tự theo ngày tạo mới nhất trước, chia theo lớp
  const sortedExamsByClass = useMemo(() => {
    const classMap = new Map<
      string,
      Map<
        string,
        {
          testName: string;
          sortTs: number;
          createdAt?: string;
          updatedAt?: string;
        }
      >
    >();

    const upsert = (
      cls: string,
      test: string,
      createdAt?: string,
      updatedAt?: string
    ) => {
      if (!cls || !test) return;
      const ts = getExamDateTimestamp(createdAt, updatedAt);
      let testsMap = classMap.get(cls);
      if (!testsMap) {
        testsMap = new Map();
        classMap.set(cls, testsMap);
      }
      const existing = testsMap.get(test);
      if (!existing || ts > existing.sortTs) {
        testsMap.set(test, {
          testName: test,
          sortTs: ts,
          createdAt: createdAt || existing?.createdAt,
          updatedAt: updatedAt || existing?.updatedAt,
        });
      }
    };

    for (const item of catalogEntries) {
      upsert(item.className, item.testName, item.exam.meta?.createdAt, item.exam.updatedAt);
    }
    for (const q of questionBank) {
      upsert(q.className, q.testName, q.createdAt, undefined);
    }

    const result = new Map<
      string,
      Array<{ testName: string; sortTs: number; createdAt?: string; updatedAt?: string }>
    >();
    const classOrder: Array<{ cls: string; newestTs: number }> = [];

    classMap.forEach((testsMap, cls) => {
      const sortedTests = Array.from(testsMap.values()).sort(
        (a, b) => b.sortTs - a.sortTs || a.testName.localeCompare(b.testName, 'vi')
      );
      result.set(cls, sortedTests);
      classOrder.push({ cls, newestTs: sortedTests[0]?.sortTs ?? 0 });
    });

    classOrder.sort((a, b) => b.newestTs - a.newestTs || a.cls.localeCompare(b.cls, 'vi'));

    return {
      classes: classOrder.map((c) => c.cls),
      testsByClass: result,
    };
  }, [catalogEntries, questionBank]);

  const classes = sortedExamsByClass.classes;
  const testsInClass = useMemo(
    () => sortedExamsByClass.testsByClass.get(selection.className) || [],
    [sortedExamsByClass, selection.className]
  );

  const activePool = useMemo(
    () => filterQuestionsBySelection(questionBank, selection),
    [questionBank, selection]
  );

  const progress = useMemo(() => {
    void progressVersion;
    return questionDeck.getProgress(activePool, getSelectionKey(selection));
  }, [activePool, progressVersion, selection]);

  const handleClassChange = (nextClass: string) => {
    audioEngine.playSfx('click');
    const nextTests = sortedExamsByClass.testsByClass.get(nextClass) || [];
    onChangeSelection({
      className: nextClass,
      testName: nextTests[0]?.testName || '',
    });
  };

  const handleTestChange = (nextTest: string) => {
    audioEngine.playSfx('click');
    onChangeSelection({
      className: selection.className,
      testName: nextTest,
    });
  };

  return (
    <div className="anime-glass clip-angled-sm relative z-30 flex items-center justify-between gap-3 px-4 py-2.5 border-sky-400/40">
      <div className="flex flex-1 items-center gap-3 min-w-0">
        {/* 1. Dropdown Chọn Lớp */}
        <div className="flex items-center gap-2 shrink-0">
          <BookOpen className="h-4 w-4 text-sky-400 shrink-0" />
          <label className="text-xs font-bold text-slate-400 whitespace-nowrap">
            Lớp ({classes.length}):
          </label>
          <select
            value={selection.className}
            disabled={classes.length === 0}
            onChange={(e) => handleClassChange(e.target.value)}
            className="rounded-lg bg-slate-950/90 border border-slate-600/80 px-3 py-1.5 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-sky-400 cursor-pointer max-w-[190px] disabled:opacity-60"
          >
            {classes.length === 0 ? (
              <option value="" className="bg-slate-950 text-slate-400">
                Chưa có đề Drive
              </option>
            ) : (
              classes.map((cls) => (
                <option key={cls} value={cls} className="bg-slate-950 text-white">
                  {cls}
                </option>
              ))
            )}
          </select>
        </div>

        {/* 2. Dropdown Chọn Bài Kiểm Tra Trọn Gói (Mới nhất trước) */}
        <div className="flex flex-1 items-center gap-2 min-w-0 max-w-[440px]">
          {loadingExamId ? (
            <Loader2 className="h-4 w-4 text-emerald-400 animate-spin shrink-0" />
          ) : (
            <Layers className="h-4 w-4 text-amber-400 shrink-0" />
          )}
          <label className="text-xs font-bold text-slate-400 whitespace-nowrap">
            Đề ({testsInClass.length}):
          </label>
          <select
            value={selection.testName}
            disabled={testsInClass.length === 0}
            onChange={(e) => handleTestChange(e.target.value)}
            className="flex-1 min-w-0 rounded-lg bg-slate-950/90 border border-slate-600/80 px-3 py-1.5 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer truncate disabled:opacity-60"
          >
            {testsInClass.length === 0 ? (
              <option value="" className="bg-slate-950 text-slate-400">
                Đang chờ tải đề từ Google Drive...
              </option>
            ) : (
              testsInClass.map((tItem) => {
                const tName = tItem.testName;
                const loadedCount = questionBank.filter(
                  (q) => q.className === selection.className && q.testName === tName
                ).length;
                const catalogMatch = catalogEntries.find(
                  (c) => c.className === selection.className && c.testName === tName
                );
                const metaCount = catalogMatch?.exam.meta?.questionCount;
                const dateLabel = formatExamDateLabel(tItem.createdAt, tItem.updatedAt);
                const countText =
                  loadedCount > 0
                    ? `${loadedCount} câu`
                    : metaCount
                      ? `${metaCount} câu · Drive`
                      : 'Drive';
                const suffix = dateLabel ? `${dateLabel} · ${countText}` : countText;
                return (
                  <option key={tName} value={tName} className="bg-slate-950 text-white">
                    {tName} ({suffix})
                  </option>
                );
              })
            )}
          </select>
        </div>

        {/* 3. Nút chuyển nhanh Trộn ngẫu nhiên / Theo thứ tự đề */}
        <button
          type="button"
          onClick={() => {
            audioEngine.playSfx('click');
            onToggleQuestionOrder();
          }}
          title="Chuyển đổi giữa Trộn ngẫu nhiên toàn đề và Chạy lần lượt theo thứ tự phiếu bài tập"
          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-extrabold transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
            questionOrder === 'random'
              ? 'bg-sky-500/20 border-sky-400/60 text-sky-200 hover:bg-sky-500/30'
              : 'bg-amber-500/20 border-amber-400/60 text-amber-200 hover:bg-amber-500/30'
          }`}
        >
          {questionOrder === 'random' ? (
            <>
              <Shuffle className="h-3.5 w-3.5 text-sky-300" />
              <span>Trộn đề</span>
            </>
          ) : (
            <>
              <ListOrdered className="h-3.5 w-3.5 text-amber-300" />
              <span>Theo thứ tự</span>
            </>
          )}
        </button>
      </div>

      {/* Bộ đếm tiến độ + Nút Chơi lại từ câu 1 luôn rõ ràng */}
      <div className="flex items-center gap-2.5 shrink-0 pl-3 border-l border-slate-700/70">
        <span className="font-display text-xs xl:text-sm font-black text-amber-300 tabular-nums whitespace-nowrap">
          {loadingExamId
            ? 'Đang tải đề...'
            : `Đã làm: ${progress.completedCount}/${progress.totalCount}`}
        </span>
        {onResetProgress && (
          <button
            type="button"
            title="Đặt lại tiến độ bài kiểm tra đang chọn về Câu 1"
            onClick={() => {
              audioEngine.playSfx('click');
              onResetProgress();
            }}
            className="flex items-center gap-1.5 rounded-lg bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-amber-400/50 px-2.5 py-1.5 text-xs font-extrabold text-amber-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Chơi lại từ câu 1</span>
          </button>
        )}
      </div>
    </div>
  );
};

interface QuickTestPickerModalProps {
  questionBank: QuestionItem[];
  selection: ActiveTestSelection;
  questionOrder: QuestionOrderMode;
  progressVersion?: number;
  driveCatalog?: DriveExamListItem[];
  driveSyncing?: boolean;
  loadingExamId?: string | null;
  onSyncDriveNow?: () => void;
  onSelectTest: (next: ActiveTestSelection) => void;
  onResetSpecificTest?: (target: ActiveTestSelection) => void;
  onToggleQuestionOrder: () => void;
  onOpenManager: () => void;
  onClose: () => void;
}

interface TestEntry {
  className: string;
  testName: string;
  total: number;
  completed: number;
  sectionsCount: number;
  sourceKind: 'drive' | 'local';
  format?: 'json' | 'csv';
  loaded: boolean;
  examId?: string;
  createdAt?: string;
  updatedAt?: string;
  sortTs: number;
}

/**
 * Bảng chọn nhanh khi có nhiều đề khác nhau (Mở từ Màn hình Tiêu đề):
 * - Tự động gom nhóm cả đề đã tải lẫn danh mục đề mới trên Google Drive (`?action=list`, JSON & CSV).
 * - Khi giáo viên chọn đề chưa tải, tự động gọi `?action=get&id=...` để nạp tức thì.
 */
export const QuickTestPickerModal: React.FC<QuickTestPickerModalProps> = ({
  questionBank,
  selection,
  questionOrder,
  progressVersion = 0,
  driveCatalog = [],
  driveSyncing = false,
  loadingExamId = null,
  onSyncDriveNow,
  onSelectTest,
  onResetSpecificTest,
  onToggleQuestionOrder,
  onOpenManager,
  onClose,
}) => {
  const [browsingClass, setBrowsingClass] = useState<string>('ALL');
  const [searchText, setSearchText] = useState<string>('');

  const allTestEntries = useMemo<TestEntry[]>(() => {
    void progressVersion;
    const grouped = new Map<string, QuestionItem[]>();
    for (const q of questionBank) {
      const key = `${q.className}::${q.testName}`;
      const list = grouped.get(key);
      if (list) list.push(q);
      else grouped.set(key, [q]);
    }

    const catalogByKey = new Map<string, DriveExamListItem>();
    for (const exam of driveCatalog) {
      const { className, testName } = resolveExamClassAndTest(exam);
      catalogByKey.set(`${className}::${testName}`, exam);
    }

    const entries: TestEntry[] = [];
    const seenKeys = new Set<string>();

    // 1. Đề từ danh mục Google Drive (?action=list)
    for (const exam of driveCatalog) {
      const { className, testName } = resolveExamClassAndTest(exam);
      const key = `${className}::${testName}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      const loadedById = questionBank.filter(
        (q) => q.source === 'google_drive' && q.sourceFileId === exam.id
      );
      const loadedPool = loadedById.length > 0 ? loadedById : grouped.get(key) || [];
      const createdAt = exam.meta?.createdAt || loadedPool[0]?.createdAt;
      const updatedAt = exam.updatedAt;
      const sortTs = getExamDateTimestamp(createdAt, updatedAt);

      if (loadedPool.length > 0) {
        const actualClass = loadedPool[0].className;
        const actualTest = loadedPool[0].testName;
        const actualKey = `${actualClass}::${actualTest}`;
        seenKeys.add(actualKey);
        const prog = questionDeck.getProgress(
          loadedPool,
          getSelectionKey({ className: actualClass, testName: actualTest })
        );
        entries.push({
          className: actualClass,
          testName: actualTest,
          total: loadedPool.length,
          completed: prog.completedCount,
          sectionsCount: new Set(loadedPool.map((q) => q.section)).size,
          sourceKind: 'drive',
          format: exam.format,
          loaded: true,
          examId: exam.id,
          createdAt,
          updatedAt,
          sortTs,
        });
      } else {
        entries.push({
          className,
          testName,
          total: exam.meta?.questionCount ?? 0,
          completed: 0,
          sectionsCount: 0,
          sourceKind: 'drive',
          format: exam.format,
          loaded: false,
          examId: exam.id,
          createdAt,
          updatedAt,
          sortTs,
        });
      }
    }

    // 2. Các đề còn lại trong questionBank (Drive đã cache offline hoặc đề nhập từ máy tính)
    grouped.forEach((pool, key) => {
      if (seenKeys.has(key)) return;
      seenKeys.add(key);
      const first = pool[0];
      const selKey = getSelectionKey({ className: first.className, testName: first.testName });
      const prog = questionDeck.getProgress(pool, selKey);
      const hasDrive = pool.some((q) => q.source === 'google_drive');
      const catalogItem = catalogByKey.get(key);
      const createdAt = catalogItem?.meta?.createdAt || first.createdAt;
      const updatedAt = catalogItem?.updatedAt;

      entries.push({
        className: first.className,
        testName: first.testName,
        total: pool.length,
        completed: prog.completedCount,
        sectionsCount: new Set(pool.map((q) => q.section)).size,
        sourceKind: hasDrive ? 'drive' : 'local',
        format: catalogItem?.format,
        loaded: true,
        examId: catalogItem?.id,
        createdAt,
        updatedAt,
        sortTs: getExamDateTimestamp(createdAt, updatedAt),
      });
    });

    // Sắp xếp toàn bộ đề theo ngày tạo mới nhất hiển thị trước
    entries.sort(
      (a, b) => b.sortTs - a.sortTs || a.testName.localeCompare(b.testName, 'vi')
    );

    return entries;
  }, [driveCatalog, progressVersion, questionBank]);

  // Danh sách lớp sắp xếp theo lớp có đề mới nhất đứng trước
  const classes = useMemo(() => {
    const newestByClass = new Map<string, number>();
    for (const t of allTestEntries) {
      const prev = newestByClass.get(t.className) ?? -1;
      if (t.sortTs > prev) newestByClass.set(t.className, t.sortTs);
    }
    return Array.from(newestByClass.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi'))
      .map(([cls]) => cls);
  }, [allTestEntries]);

  const visibleTests = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return allTestEntries.filter((t) => {
      if (browsingClass !== 'ALL' && t.className !== browsingClass) return false;
      if (!q) return true;
      return (
        t.testName.toLowerCase().includes(q) || t.className.toLowerCase().includes(q)
      );
    });
  }, [allTestEntries, browsingClass, searchText]);

  // Chia rõ theo từng lớp (mỗi lớp xếp đề mới nhất trước)
  const groupedVisibleTests = useMemo(() => {
    const map = new Map<string, TestEntry[]>();
    for (const t of visibleTests) {
      const list = map.get(t.className);
      if (list) list.push(t);
      else map.set(t.className, [t]);
    }
    return Array.from(map.entries()).map(([className, tests]) => ({
      className,
      tests,
    }));
  }, [visibleTests]);

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/80 px-8 backdrop-blur-sm">
      <div className="anime-glass clip-angled flex max-h-[84vh] w-full max-w-5xl flex-col border-sky-400/70 p-6 gap-4 shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-700/70 pb-3">
          <div>
            <h2 className="font-display text-2xl font-black text-white">
              Chọn Bài Kiểm Tra ({allTestEntries.length} đề hiện có)
            </h2>
            <p className="text-sm text-slate-300">
              Bấm trực tiếp vào bất kỳ đề nào để nạp ngay từ Google Drive (JSON / CSV) hoặc máy tính
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {onSyncDriveNow && (
              <button
                type="button"
                disabled={driveSyncing}
                onClick={() => {
                  audioEngine.playSfx('click');
                  onSyncDriveNow();
                }}
                title="Quét lại danh sách đề mới nhất từ Google Drive"
                className="flex items-center gap-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-400 hover:text-slate-950 border border-emerald-400/60 px-3 py-2 text-xs font-black text-emerald-200 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${driveSyncing ? 'animate-spin' : ''}`} />
                <span>{driveSyncing ? 'Đang quét...' : 'Làm mới kho đề'}</span>
              </button>
            )}
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Tìm tên đề hoặc lớp..."
                className="w-52 rounded-lg bg-slate-950/90 border border-slate-600 pl-9 pr-3 py-2 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-slate-800 hover:bg-slate-700 p-2 text-slate-200 cursor-pointer"
              aria-label="Đóng"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 2-Column Picker Body */}
        <div className="grid flex-1 grid-cols-12 gap-4 min-h-0">
          {/* Left: ALL + Classes */}
          <div className="col-span-4 flex flex-col gap-1.5 overflow-y-auto pr-1 min-h-0">
            <div className="text-xs font-bold tracking-wider text-slate-400 mb-1">
              LỌC THEO LỚP HỌC ({classes.length} LỚP)
            </div>

            <button
              type="button"
              onClick={() => {
                audioEngine.playSfx('click');
                setBrowsingClass('ALL');
              }}
              className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                browsingClass === 'ALL'
                  ? 'bg-sky-500/25 border-sky-400 text-white'
                  : 'bg-slate-900/75 border-slate-700/60 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <div className="min-w-0">
                <div className="text-sm font-black truncate">Tất cả các lớp</div>
                <div className="text-xs text-slate-300 tabular-nums">
                  Hiển thị toàn bộ {allTestEntries.length} đề
                </div>
              </div>
              <Sparkles className="h-4 w-4 text-amber-300 shrink-0" />
            </button>

            {classes.map((cls) => {
              const clsEntries = allTestEntries.filter((t) => t.className === cls);
              const clsTestsCount = clsEntries.length;
              const clsQuestionsCount = clsEntries.reduce((sum, item) => sum + item.total, 0);
              const isSelected = browsingClass === cls;
              const isActiveCls = selection.className === cls;
              return (
                <button
                  key={cls}
                  type="button"
                  onClick={() => {
                    audioEngine.playSfx('click');
                    setBrowsingClass(cls);
                  }}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-sky-500/20 border-sky-400 text-white'
                      : 'bg-slate-900/75 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold truncate">{cls}</div>
                    <div className="text-xs text-slate-400 tabular-nums">
                      {clsTestsCount} đề{clsQuestionsCount > 0 ? ` · ${clsQuestionsCount} câu` : ''}
                    </div>
                  </div>
                  {isActiveCls && (
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_8px_#34d399]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right: Clickable Test Cards grouped by Class & sorted newest-first */}
          <div className="col-span-8 flex flex-col gap-3 overflow-y-auto pr-1 min-h-0">
            <div className="flex items-center justify-between gap-2 text-xs font-bold tracking-wider text-slate-400">
              <span>DANH SÁCH BÀI KIỂM TRA ({visibleTests.length} ĐỀ)</span>
              <span className="text-[11px] font-semibold text-emerald-300 normal-case tracking-normal">
                Sắp xếp: Mới nhất trước · Chia theo lớp
              </span>
            </div>

            {visibleTests.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-slate-700/70 bg-slate-950/70 p-8 text-center gap-3">
                <Cloud className="h-9 w-9 text-sky-400" />
                <div className="text-base font-black text-white">
                  {allTestEntries.length === 0
                    ? 'Kho đề đang trống — chưa có đề nào được nạp'
                    : 'Không tìm thấy đề phù hợp với từ khóa'}
                </div>
                <p className="text-xs text-slate-300 max-w-md">
                  Bấm <strong>Làm mới kho đề</strong> để đồng bộ đề từ Google Drive hoặc nhập file{' '}
                  <code className="text-emerald-300">.json</code> / <code className="text-amber-300">.csv</code> trong Quản lý đề.
                </p>
                {onSyncDriveNow && allTestEntries.length === 0 && (
                  <button
                    type="button"
                    disabled={driveSyncing}
                    onClick={() => {
                      audioEngine.playSfx('click');
                      onSyncDriveNow();
                    }}
                    className="clip-angled-sm flex items-center gap-2 bg-emerald-400 hover:bg-emerald-300 px-4 py-2 text-xs font-black text-slate-950 cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${driveSyncing ? 'animate-spin' : ''}`} />
                    <span>{driveSyncing ? 'Đang quét Drive...' : 'Quét Kho Đề Google Drive Ngay'}</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {groupedVisibleTests.map((group) => (
                  <div key={group.className} className="space-y-2">
                    <div className="flex items-center justify-between gap-2 border-b border-sky-400/25 pb-1">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
                        <span className="font-display text-sm font-black text-sky-200">
                          {group.className}
                        </span>
                      </div>
                      <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                        {group.tests.length} đề
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      {group.tests.map((t) => {
                        const isActive =
                          selection.className === t.className &&
                          selection.testName === t.testName;
                        const isLoadingThis = Boolean(loadingExamId && t.examId === loadingExamId);
                        const dateLabel = formatExamDateLabel(t.createdAt, t.updatedAt);
                        return (
                          <div
                            key={`${t.className}::${t.testName}::${t.examId || ''}`}
                            className={`clip-angled-sm group flex items-center justify-between gap-3 border px-4 py-3 transition-all ${
                              isActive
                                ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-[0_0_24px_rgba(16,185,129,0.2)]'
                                : 'bg-slate-900/80 border-slate-700/70 text-slate-100 hover:border-sky-400 hover:bg-slate-800/90'
                            }`}
                          >
                            <button
                              type="button"
                              disabled={isLoadingThis}
                              onClick={() => {
                                audioEngine.playSfx('correct');
                                onSelectTest({ className: t.className, testName: t.testName });
                                onClose();
                              }}
                              className="min-w-0 flex-1 text-left space-y-1 cursor-pointer disabled:opacity-60"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-base font-black truncate">
                                  {t.testName}
                                </span>
                                {t.sourceKind === 'drive' ? (
                                  <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 border border-emerald-400/50 px-1.5 py-0.5 text-[10px] font-black text-emerald-300 shrink-0">
                                    <Cloud className="h-2.5 w-2.5" />
                                    Drive {t.format ? `· ${t.format.toUpperCase()}` : ''}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded bg-slate-800 border border-slate-600 px-1.5 py-0.5 text-[10px] font-bold text-slate-300 shrink-0">
                                    <HardDrive className="h-2.5 w-2.5" />
                                    Máy tính
                                  </span>
                                )}
                                {dateLabel && (
                                  <span className="inline-flex items-center gap-1 rounded bg-slate-800/90 border border-slate-600/80 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 tabular-nums shrink-0">
                                    <Calendar className="h-2.5 w-2.5 text-amber-300" />
                                    {dateLabel}
                                  </span>
                                )}
                                {isActive && (
                                  <span className="inline-flex items-center gap-1 rounded bg-emerald-400 px-2 py-0.5 text-[11px] font-black text-slate-950 shrink-0">
                                    <Check className="h-3 w-3 stroke-[3]" />
                                    Đang chọn
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2.5 text-xs text-slate-300 tabular-nums">
                                {t.loaded ? (
                                  <>
                                    <span className="text-amber-300 font-bold">{t.total} câu hỏi</span>
                                    <span aria-hidden="true" className="text-slate-600">·</span>
                                    <span>{t.sectionsCount} dạng bài xuyên suốt</span>
                                    <span aria-hidden="true" className="text-slate-600">·</span>
                                    <span>
                                      Đã làm: {t.completed}/{t.total}
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    {t.total > 0 && (
                                      <>
                                        <span className="text-amber-300 font-bold">{t.total} câu hỏi</span>
                                        <span aria-hidden="true" className="text-slate-600">·</span>
                                      </>
                                    )}
                                    <span className="text-cyan-300 font-semibold">
                                      Bấm để tải nhanh từ Google Drive
                                    </span>
                                  </>
                                )}
                              </div>
                            </button>

                            <div className="flex items-center gap-2 shrink-0">
                              {t.loaded && t.completed > 0 && onResetSpecificTest && (
                                <button
                                  type="button"
                                  title="Đặt lại tiến độ bài này về Câu 1"
                                  onClick={() => {
                                    audioEngine.playSfx('click');
                                    onResetSpecificTest({
                                      className: t.className,
                                      testName: t.testName,
                                    });
                                  }}
                                  className="flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-amber-400 hover:text-slate-950 border border-amber-400/50 px-2.5 py-1.5 text-xs font-extrabold text-amber-200 cursor-pointer whitespace-nowrap"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                  <span>Làm lại</span>
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={isLoadingThis}
                                onClick={() => {
                                  audioEngine.playSfx('correct');
                                  onSelectTest({ className: t.className, testName: t.testName });
                                  onClose();
                                }}
                                className="flex items-center gap-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-400 hover:text-slate-950 border border-sky-400/50 px-3 py-1.5 text-xs font-black text-sky-200 whitespace-nowrap cursor-pointer transition-colors disabled:opacity-60"
                              >
                                {isLoadingThis && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                                <span>
                                  {isLoadingThis
                                    ? 'Đang tải...'
                                    : isActive
                                      ? 'Đang Chọn'
                                      : t.loaded
                                        ? 'Chọn Đề Này →'
                                        : 'Tải & Chọn →'}
                                </span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-4 border-t border-slate-700/70 pt-3">
          <button
            type="button"
            onClick={() => {
              audioEngine.playSfx('click');
              onToggleQuestionOrder();
            }}
            className="flex items-center gap-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-600 px-3.5 py-2 text-xs font-bold text-slate-200 cursor-pointer"
          >
            {questionOrder === 'random' ? (
              <>
                <Shuffle className="h-4 w-4 text-sky-400" />
                <span>Chế độ: Trộn ngẫu nhiên toàn đề (Bấm để đổi)</span>
              </>
            ) : (
              <>
                <ListOrdered className="h-4 w-4 text-amber-400" />
                <span>Chế độ: Theo thứ tự phiếu bài tập (Bấm để đổi)</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenManager();
            }}
            className="text-sm font-bold text-sky-300 hover:text-sky-200 underline underline-offset-4 cursor-pointer"
          >
            Mở Quản Lý Lớp & Google Drive →
          </button>
        </div>
      </div>
    </div>
  );
};
