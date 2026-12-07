import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Cloud,
  HardDrive,
  Layers,
  ListOrdered,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DEFAULT_QUESTIONS,
  filterQuestionsBySelection,
  getSelectionKey,
} from '../../data/questions';
import { audioEngine } from '../../services/audioEngine';
import { questionDeck } from '../../services/questionDeck';
import {
  ActiveTestSelection,
  QuestionItem,
  QuestionOrderMode,
} from '../../types/game';

const DEFAULT_ID_SET = new Set(DEFAULT_QUESTIONS.map((q) => q.id));

interface ActiveTestFilterBarProps {
  questionBank: QuestionItem[];
  selection: ActiveTestSelection;
  questionOrder: QuestionOrderMode;
  progressVersion?: number;
  onChangeSelection: (next: ActiveTestSelection) => void;
  onToggleQuestionOrder: () => void;
  onResetProgress?: () => void;
}

/**
 * Thanh chọn đề 1 chạm siêu gọn (Lớp -> Bài kiểm tra trọn gói):
 * Hiển thị rõ tổng số đề, chế độ Trộn/Thứ tự, tiến độ Đã làm và nút "Chơi lại từ câu 1".
 */
export const ActiveTestFilterBar: React.FC<ActiveTestFilterBarProps> = ({
  questionBank,
  selection,
  questionOrder,
  progressVersion = 0,
  onChangeSelection,
  onToggleQuestionOrder,
  onResetProgress,
}) => {
  const classes = useMemo(
    () => Array.from(new Set(questionBank.map((q) => q.className))),
    [questionBank]
  );

  const testsInClass = useMemo(
    () =>
      Array.from(
        new Set(
          questionBank
            .filter((q) => q.className === selection.className)
            .map((q) => q.testName)
        )
      ),
    [questionBank, selection.className]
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
    const nextTests = Array.from(
      new Set(
        questionBank.filter((q) => q.className === nextClass).map((q) => q.testName)
      )
    );
    onChangeSelection({
      className: nextClass,
      testName: nextTests[0] || '',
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
            onChange={(e) => handleClassChange(e.target.value)}
            className="rounded-lg bg-slate-950/90 border border-slate-600/80 px-3 py-1.5 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-sky-400 cursor-pointer max-w-[190px]"
          >
            {classes.map((cls) => (
              <option key={cls} value={cls} className="bg-slate-950 text-white">
                {cls}
              </option>
            ))}
          </select>
        </div>

        {/* 2. Dropdown Chọn Bài Kiểm Tra Trọn Gói */}
        <div className="flex flex-1 items-center gap-2 min-w-0 max-w-[420px]">
          <Layers className="h-4 w-4 text-amber-400 shrink-0" />
          <label className="text-xs font-bold text-slate-400 whitespace-nowrap">
            Đề ({testsInClass.length}):
          </label>
          <select
            value={selection.testName}
            onChange={(e) => handleTestChange(e.target.value)}
            className="flex-1 min-w-0 rounded-lg bg-slate-950/90 border border-slate-600/80 px-3 py-1.5 text-sm font-bold text-white focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer truncate"
          >
            {testsInClass.map((tName) => {
              const count = questionBank.filter(
                (q) => q.className === selection.className && q.testName === tName
              ).length;
              return (
                <option key={tName} value={tName} className="bg-slate-950 text-white">
                  {tName} ({count} câu)
                </option>
              );
            })}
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
          Đã làm: {progress.completedCount}/{progress.totalCount}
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
  sourceKind: 'drive' | 'local' | 'default';
}

/**
 * Bảng chọn nhanh khi có nhiều đề khác nhau (Mở từ Màn hình Tiêu đề):
 * - Mặc định hiển thị mục "Tất cả các lớp" để giáo viên nhìn thấy mọi bài kiểm tra ngay lập tức!
 * - Có tìm kiếm nhanh, phân biệt nguồn Drive / Máy tính / Mẫu sẵn, và nút Chơi lại từ câu 1 cho từng đề.
 */
export const QuickTestPickerModal: React.FC<QuickTestPickerModalProps> = ({
  questionBank,
  selection,
  questionOrder,
  progressVersion = 0,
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

    const entries: TestEntry[] = [];
    grouped.forEach((pool) => {
      const first = pool[0];
      const key = getSelectionKey({ className: first.className, testName: first.testName });
      const prog = questionDeck.getProgress(pool, key);
      const hasDrive = pool.some((q) => q.source === 'google_drive');
      const hasLocal = pool.some((q) => q.source === 'local');
      const allDefault = pool.every(
        (q) => q.source === 'default' || (!q.source && DEFAULT_ID_SET.has(q.id))
      );

      entries.push({
        className: first.className,
        testName: first.testName,
        total: pool.length,
        completed: prog.completedCount,
        sectionsCount: new Set(pool.map((q) => q.section)).size,
        sourceKind: hasDrive ? 'drive' : hasLocal || !allDefault ? 'local' : 'default',
      });
    });

    return entries;
  }, [progressVersion, questionBank]);

  const classes = useMemo(
    () => Array.from(new Set(allTestEntries.map((t) => t.className))),
    [allTestEntries]
  );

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
              Bấm trực tiếp vào bất kỳ thẻ Bài kiểm tra nào bên phải để kích hoạt chơi xuyên suốt ngay lập tức
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Tìm tên đề hoặc lớp..."
                className="w-56 rounded-lg bg-slate-950/90 border border-slate-600 pl-9 pr-3 py-2 text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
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
              const clsTestsCount = allTestEntries.filter((t) => t.className === cls).length;
              const clsQuestionsCount = questionBank.filter((q) => q.className === cls).length;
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
                      {clsTestsCount} đề · {clsQuestionsCount} câu
                    </div>
                  </div>
                  {isActiveCls && (
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_8px_#34d399]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right: Clickable Test Cards */}
          <div className="col-span-8 flex flex-col gap-2 overflow-y-auto pr-1 min-h-0">
            <div className="text-xs font-bold tracking-wider text-slate-400 mb-1">
              DANH SÁCH BÀI KIỂM TRA ({visibleTests.length} ĐỀ)
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              {visibleTests.map((t) => {
                const isActive =
                  selection.className === t.className &&
                  selection.testName === t.testName;
                return (
                  <div
                    key={`${t.className}::${t.testName}`}
                    className={`clip-angled-sm group flex items-center justify-between gap-3 border px-4 py-3 transition-all ${
                      isActive
                        ? 'bg-emerald-500/20 border-emerald-400 text-white shadow-[0_0_24px_rgba(16,185,129,0.2)]'
                        : 'bg-slate-900/80 border-slate-700/70 text-slate-100 hover:border-sky-400 hover:bg-slate-800/90'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('correct');
                        onSelectTest({ className: t.className, testName: t.testName });
                        onClose();
                      }}
                      className="min-w-0 flex-1 text-left space-y-1 cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-sky-500/20 border border-sky-400/40 px-2 py-0.5 text-[11px] font-black text-sky-200 shrink-0">
                          {t.className}
                        </span>
                        <span className="text-base font-black truncate">
                          {t.testName}
                        </span>
                        {t.sourceKind === 'drive' ? (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 border border-emerald-400/50 px-1.5 py-0.5 text-[10px] font-black text-emerald-300 shrink-0">
                            <Cloud className="h-2.5 w-2.5" />
                            Drive
                          </span>
                        ) : t.sourceKind === 'local' ? (
                          <span className="inline-flex items-center gap-1 rounded bg-slate-800 border border-slate-600 px-1.5 py-0.5 text-[10px] font-bold text-slate-300 shrink-0">
                            <HardDrive className="h-2.5 w-2.5" />
                            Máy tính
                          </span>
                        ) : (
                          <span className="rounded bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-400 shrink-0">
                            Mẫu sẵn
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
                        <span className="text-amber-300 font-bold">{t.total} câu hỏi</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span>{t.sectionsCount} dạng bài xuyên suốt</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span>
                          Đã làm: {t.completed}/{t.total}
                        </span>
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      {t.completed > 0 && onResetSpecificTest && (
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
                        onClick={() => {
                          audioEngine.playSfx('correct');
                          onSelectTest({ className: t.className, testName: t.testName });
                          onClose();
                        }}
                        className="rounded-lg bg-sky-500/20 hover:bg-sky-400 hover:text-slate-950 border border-sky-400/50 px-3 py-1.5 text-xs font-black text-sky-200 whitespace-nowrap cursor-pointer transition-colors"
                      >
                        {isActive ? 'Đang Chọn' : 'Chọn Đề Này →'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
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
