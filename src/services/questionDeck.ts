import { getMonstersByRegion, MONSTERS } from '../data/monsters';
import { DEFAULT_QUESTIONS } from '../data/questions';
import { Monster, QuestionItem, QuestionOrderMode, Rarity, RegionId } from '../types/game';

export interface DrawnQuestionResult {
  question: QuestionItem;
  /** Vị trí hiển thị hiện tại (1..totalInTest):
   * - Ở chế độ Theo thứ tự đề: số thứ tự thật của câu trong đề
   * - Ở chế độ Trộn ngẫu nhiên: số câu đã bốc trong lượt chạy hiện tại (1..totalInTest)
   */
  displayIndex: number;
  totalInTest: number;
  completedCount: number;
  /** Thông tin nhóm Đọc hiểu / Nghe hiểu (nếu câu thuộc groupId) */
  groupPosition?: number;
  groupTotal?: number;
  groupKind?: 'reading' | 'listening' | 'mixed';
}

interface QuestionGroupUnit {
  groupId: string | null;
  items: QuestionItem[];
}

/**
 * Bộ bốc câu hỏi liền mạch chống lặp cho từng Bài kiểm tra:
 * - Tự động ghi nhớ các câu đã hỏi theo từng `testKey` (className::testName)
 *   để không bao giờ lặp lại câu cũ cho đến khi đi hết 100% bài kiểm tra.
 * - Bảo toàn tuyệt đối nhóm `groupId`: dù đang ở chế độ Trộn ngẫu nhiên (`random`)
 *   hay Theo thứ tự đề (`sequential`), mọi câu có cùng `groupId` LUÔN xuất hiện
 *   liên tiếp nhau theo đúng thứ tự gốc trong đề (không bao giờ bị trộn tách rời).
 */
class SmartQuestionDeck {
  private seenByTest = new Map<string, Set<string>>();
  private lastQuestionByTest = new Map<string, string>();
  private activeGroupByTest = new Map<string, string | null>();
  private encounterCount = 0;

  private getSeenSet(testKey: string): Set<string> {
    let set = this.seenByTest.get(testKey);
    if (!set) {
      set = new Set<string>();
      this.seenByTest.set(testKey, set);
    }
    return set;
  }

  public resetHistory(testKey?: string) {
    if (testKey) {
      this.seenByTest.delete(testKey);
      this.lastQuestionByTest.delete(testKey);
      this.activeGroupByTest.delete(testKey);
    } else {
      this.seenByTest.clear();
      this.lastQuestionByTest.clear();
      this.activeGroupByTest.clear();
    }
  }

  public getProgress(
    activePool: QuestionItem[],
    testKey: string
  ): { completedCount: number; totalCount: number } {
    const pool = activePool.length > 0 ? activePool : DEFAULT_QUESTIONS;
    const seen = this.seenByTest.get(testKey);
    if (!seen) return { completedCount: 0, totalCount: pool.length };
    let count = 0;
    for (const q of pool) {
      if (seen.has(q.id)) count++;
    }
    return { completedCount: count, totalCount: pool.length };
  }

  /**
   * Gom các câu hỏi cùng groupId thành từng khối thống nhất giữ nguyên thứ tự gốc.
   */
  private buildOrderedUnits(pool: QuestionItem[]): QuestionGroupUnit[] {
    const units: QuestionGroupUnit[] = [];
    const groupUnitMap = new Map<string, QuestionGroupUnit>();

    for (const q of pool) {
      const gid = q.groupId?.trim() || null;
      if (!gid) {
        units.push({ groupId: null, items: [q] });
      } else {
        let unit = groupUnitMap.get(gid);
        if (!unit) {
          unit = { groupId: gid, items: [] };
          groupUnitMap.set(gid, unit);
          units.push(unit);
        }
        unit.items.push(q);
      }
    }
    return units;
  }

  private getGroupMetadata(
    pool: QuestionItem[],
    picked: QuestionItem
  ): Pick<DrawnQuestionResult, 'groupPosition' | 'groupTotal' | 'groupKind'> {
    const gid = picked.groupId?.trim();
    if (!gid) {
      const hasPassage = Boolean(picked.passage?.trim());
      const hasListening = Boolean(picked.audioUrl?.trim() || picked.transcript?.trim());
      if (hasPassage || hasListening) {
        return {
          groupPosition: 1,
          groupTotal: 1,
          groupKind: hasPassage && hasListening ? 'mixed' : hasPassage ? 'reading' : 'listening',
        };
      }
      return {};
    }

    const siblings = pool.filter((q) => q.groupId?.trim() === gid);
    const pos = Math.max(1, siblings.findIndex((q) => q.id === picked.id) + 1);
    const hasPassage = siblings.some((q) => Boolean(q.passage?.trim()));
    const hasListening = siblings.some((q) => Boolean(q.audioUrl?.trim() || q.transcript?.trim()));
    const groupKind: 'reading' | 'listening' | 'mixed' =
      hasPassage && hasListening ? 'mixed' : hasPassage ? 'reading' : 'listening';

    return {
      groupPosition: pos,
      groupTotal: siblings.length,
      groupKind,
    };
  }

  public drawQuestion(
    activePool: QuestionItem[],
    rarity: Rarity,
    orderMode: QuestionOrderMode = 'random',
    testKey = 'default'
  ): DrawnQuestionResult {
    const pool = activePool.length > 0 ? activePool : DEFAULT_QUESTIONS;
    const seen = this.getSeenSet(testKey);
    const lastId = this.lastQuestionByTest.get(testKey) ?? null;

    // Prune stale IDs if pool changed
    const poolIds = new Set(pool.map((q) => q.id));
    for (const id of Array.from(seen)) {
      if (!poolIds.has(id)) seen.delete(id);
    }

    // If all questions in this test have been covered, start a fresh full pass
    if (seen.size >= pool.length) {
      seen.clear();
      this.activeGroupByTest.delete(testKey);
    }

    const units = this.buildOrderedUnits(pool);
    let picked: QuestionItem | undefined;

    // 1. Nếu đang làm dở 1 nhóm groupId (Reading / Listening), LUÔN đi tiếp câu kế tiếp của nhóm đó!
    const ongoingGroupId = this.activeGroupByTest.get(testKey) ?? null;
    if (ongoingGroupId) {
      const ongoingUnit = units.find((u) => u.groupId === ongoingGroupId);
      if (ongoingUnit) {
        const nextInGroup = ongoingUnit.items.find((q) => !seen.has(q.id));
        if (nextInGroup) {
          picked = nextInGroup;
        }
      }
    }

    // 2. Nếu chưa nằm trong nhóm dở dang, chọn khối mới theo chế độ sequential / random
    if (!picked) {
      const unseenUnits = units.filter((u) => u.items.some((q) => !seen.has(q.id)));

      if (orderMode === 'sequential') {
        const firstUnit = unseenUnits[0] ?? units[0];
        picked = firstUnit.items.find((q) => !seen.has(q.id)) ?? firstUnit.items[0];
      } else {
        const targetDifficulty: 1 | 2 | 3 =
          rarity === 'common' ? 1 : rarity === 'rare' ? 2 : 3;

        const firstUnseenOf = (u: QuestionGroupUnit) =>
          u.items.find((q) => !seen.has(q.id)) ?? u.items[0];

        // Ưu tiên khối có câu mở đầu khớp độ khó và không trùng ngay câu vừa hỏi
        let candidateUnits = unseenUnits.filter((u) => {
          const head = firstUnseenOf(u);
          return head.difficulty === targetDifficulty && head.id !== lastId;
        });

        if (candidateUnits.length === 0) {
          candidateUnits = unseenUnits.filter((u) => firstUnseenOf(u).id !== lastId);
        }

        if (candidateUnits.length === 0) {
          candidateUnits = unseenUnits.length > 0 ? unseenUnits : units;
        }

        const chosenUnit = candidateUnits[Math.floor(Math.random() * candidateUnits.length)];
        // Luôn bắt đầu từ câu chưa làm đầu tiên của nhóm theo đúng thứ tự gốc
        picked = firstUnseenOf(chosenUnit);
      }
    }

    seen.add(picked.id);
    this.lastQuestionByTest.set(testKey, picked.id);

    // Cập nhật nhóm đang chạy: nếu nhóm vẫn còn câu chưa làm thì giữ khóa, xong hết thì mở khóa
    const pickedGroupId = picked.groupId?.trim() || null;
    if (pickedGroupId) {
      const groupUnit = units.find((u) => u.groupId === pickedGroupId);
      const stillHasMore = Boolean(groupUnit?.items.some((q) => !seen.has(q.id)));
      this.activeGroupByTest.set(testKey, stillHasMore ? pickedGroupId : null);
    } else {
      this.activeGroupByTest.set(testKey, null);
    }

    const worksheetIndex = Math.max(1, pool.findIndex((q) => q.id === picked.id) + 1);
    const completedCount = seen.size;
    const displayIndex = orderMode === 'sequential' ? worksheetIndex : completedCount;
    const groupMeta = this.getGroupMetadata(pool, picked);

    return {
      question: picked,
      displayIndex,
      totalInTest: pool.length,
      completedCount,
      ...groupMeta,
    };
  }

  public rollMonster(regionId: RegionId | 'all', forceBoss = false): Monster {
    this.encounterCount++;
    const pool = regionId === 'all' ? MONSTERS : getMonstersByRegion(regionId);
    const commons = pool.filter((m) => m.rarity === 'common');
    const rares = pool.filter((m) => m.rarity === 'rare');
    const legendaries = pool.filter((m) => m.rarity === 'legendary');

    if (forceBoss && legendaries.length > 0) {
      return legendaries[Math.floor(Math.random() * legendaries.length)];
    }

    let targetPool: Monster[];
    const roll = Math.random();
    if (this.encounterCount % 5 === 0 && legendaries.length > 0) {
      targetPool = legendaries;
    } else if (roll < 0.52 && commons.length > 0) {
      targetPool = commons;
    } else if (roll < 0.84 && rares.length > 0) {
      targetPool = rares;
    } else if (legendaries.length > 0) {
      targetPool = legendaries;
    } else {
      targetPool = pool;
    }

    return targetPool[Math.floor(Math.random() * targetPool.length)];
  }

  public rollRareOrBossMonster(regionId: RegionId | 'all'): Monster {
    const pool = regionId === 'all' ? MONSTERS : getMonstersByRegion(regionId);
    const elite = pool.filter((m) => m.rarity === 'rare' || m.rarity === 'legendary');
    const target = elite.length > 0 ? elite : pool;
    return target[Math.floor(Math.random() * target.length)];
  }
}

export const questionDeck = new SmartQuestionDeck();
