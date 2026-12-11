import { getMonstersByRegion, MONSTERS } from '../data/monsters';
import { REGIONS } from '../data/regions';
import { RegionId } from '../types/game';
import {
  BackgroundAssetKey,
  driveAssetStore,
  SpecialAssetKey,
  UiAssetKey,
} from './driveAssetStore';
import {
  getTransparentSpriteUrl,
  isRawImageLoaded,
  isSpriteCachedInRam,
  preloadRawImage,
  WhiteBgRemovalOptions,
} from './transparentSpriteCache';

type Priority = 1 | 2 | 3;

interface PreloadJob {
  id: string;
  priority: Priority;
  run: () => Promise<void>;
}

const MAX_CONCURRENT_HIGH = 5;
const MAX_CONCURRENT_IDLE = 3;

class ImagePreloader {
  private queue: PreloadJob[] = [];
  private scheduledIds = new Set<string>();
  private activeCount = 0;
  private lastBootVersion = -1;

  private enqueue(job: PreloadJob) {
    if (this.scheduledIds.has(job.id)) return;
    this.scheduledIds.add(job.id);

    // Insert sorted by priority (1 = highest, 3 = idle background)
    let inserted = false;
    for (let i = 0; i < this.queue.length; i++) {
      if (job.priority < this.queue[i].priority) {
        this.queue.splice(i, 0, job);
        inserted = true;
        break;
      }
    }
    if (!inserted) this.queue.push(job);
    this.pump();
  }

  private pump() {
    while (this.queue.length > 0) {
      const next = this.queue[0];
      const limit = next.priority <= 2 ? MAX_CONCURRENT_HIGH : MAX_CONCURRENT_IDLE;
      if (this.activeCount >= limit) break;

      this.queue.shift();
      this.activeCount += 1;

      const execute = () => {
        next
          .run()
          .catch(() => undefined)
          .finally(() => {
            this.activeCount -= 1;
            if (next.priority === 3) {
              // Yield briefly between idle background items to keep 60 FPS animations silky smooth
              window.setTimeout(() => this.pump(), 35);
            } else {
              this.pump();
            }
          });
      };

      if (next.priority === 3 && typeof window !== 'undefined' && 'requestIdleCallback' in window) {
        (window as Window & { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback(
          execute,
          { timeout: 600 }
        );
      } else {
        execute();
      }
    }
  }

  public resetSchedule() {
    this.scheduledIds.clear();
    this.queue = [];
    this.lastBootVersion = -1;
  }

  private enqueueSpriteCandidates(
    id: string,
    candidates: string[],
    priority: Priority,
    opts: WhiteBgRemovalOptions = { removeInteriorPureWhite: false, autoTrim: true }
  ) {
    const first = candidates[0];
    if (!first) return;
    if (isSpriteCachedInRam(first, opts)) return;

    this.enqueue({
      id: `sprite:${id}:${first}`,
      priority,
      run: async () => {
        for (const url of candidates) {
          const ok = await getTransparentSpriteUrl(url, opts);
          if (ok) return;
        }
      },
    });
  }

  private enqueueRawCandidates(id: string, candidates: string[], priority: Priority) {
    const first = candidates[0];
    if (!first) return;
    if (isRawImageLoaded(first)) return;

    this.enqueue({
      id: `raw:${id}:${first}`,
      priority,
      run: async () => {
        for (const url of candidates) {
          const ok = await preloadRawImage(url);
          if (ok) return;
        }
      },
    });
  }

  /**
   * Mức 1 (Ngay khi khởi động / sau khi đồng bộ Drive):
   * Logo, 4 Linh vật đội, toàn bộ icon HUD/Cửa hàng, 6 ảnh Bản đồ vùng + nền Title/WorldMap + Tinh linh đại diện Title.
   */
  public preloadCoreUiAndMaps(driveVersion: number) {
    if (typeof window === 'undefined') return;
    if (this.lastBootVersion === driveVersion) return;
    this.lastBootVersion = driveVersion;

    // 1. Logo Game & Hero Monster on Title Screen
    this.enqueueSpriteCandidates(
      'logo_game',
      driveAssetStore.getSpecialCandidates('logo_game', 'banner'),
      1,
      { removeInteriorPureWhite: true, autoTrim: true }
    );

    const heroMonster = MONSTERS[11];
    if (heroMonster) {
      this.enqueueSpriteCandidates(
        `monster:${heroMonster.id}:base`,
        driveAssetStore.getMonsterCandidates(heroMonster.id, false, 'sprite'),
        1
      );
      this.enqueueSpriteCandidates(
        `monster:${heroMonster.id}:evo`,
        driveAssetStore.getMonsterCandidates(heroMonster.id, true, 'sprite'),
        2
      );
    }

    // 2. 4 Team Mascots (both HUD icon size & stage sprite size)
    const mascotKeys: SpecialAssetKey[] = [
      'mascot_dragon',
      'mascot_phoenix',
      'mascot_tiger',
      'mascot_fox',
    ];
    for (const mk of mascotKeys) {
      this.enqueueSpriteCandidates(
        `mascot_icon:${mk}`,
        driveAssetStore.getSpecialCandidates(mk, 'icon'),
        1
      );
      this.enqueueSpriteCandidates(
        `mascot_stage:${mk}`,
        driveAssetStore.getSpecialCandidates(mk, 'sprite'),
        2
      );
    }

    // 3. HUD Items & Orbs (lightweight w320!)
    const hudUiKeys: UiAssetKey[] = [
      'pokeballBasic',
      'pokeballGreat',
      'pokeballMaster',
      'captureOrb',
      'itemFiftyFifty',
      'itemTimeFreeze',
      'itemTimeCrystal',
      'itemHintLens',
      'itemComboShield',
      'itemDoubleScore',
      'itemStasisNet',
      'trainerAvatar',
    ];
    for (const uk of hudUiKeys) {
      this.enqueueSpriteCandidates(`ui:${uk}`, driveAssetStore.getUiCandidates(uk, 'icon'), 1);
    }
    this.enqueueSpriteCandidates(
      'special:orb_ultra',
      driveAssetStore.getSpecialCandidates('orb_ultra', 'icon'),
      1
    );
    this.enqueueSpriteCandidates(
      'ui:shopNpc',
      driveAssetStore.getUiCandidates('shopNpc', 'portrait'),
      2
    );

    // 4. Core Backgrounds & 6 Region Map Cards
    const coreBgs: BackgroundAssetKey[] = ['title', 'world_map'];
    for (const bg of coreBgs) {
      this.enqueueRawCandidates(`bg_full:${bg}`, driveAssetStore.getBackgroundCandidates(bg, 'full'), 1);
    }
    for (const region of REGIONS) {
      this.enqueueRawCandidates(
        `bg_card:${region.bgKey}`,
        driveAssetStore.getBackgroundCandidates(region.bgKey, 'card'),
        1
      );
      this.enqueueRawCandidates(
        `bg_full:${region.bgKey}`,
        driveAssetStore.getBackgroundCandidates(region.bgKey, 'full'),
        2
      );
    }

    // 5. Tier 3: Idle background warm-up for all Drive-present monsters so Monster Dex & battles are instant!
    for (const m of MONSTERS) {
      if (driveAssetStore.hasMonsterOnDrive(m.id, false)) {
        this.enqueueSpriteCandidates(
          `monster_thumb:${m.id}:base`,
          driveAssetStore.getMonsterCandidates(m.id, false, 'thumb'),
          3
        );
      }
    }
  }

  /**
   * Mức 2 (Ưu tiên cao khi chọn hoặc di chuột vào 1 vùng đất / vào trận chiến):
   * Nạp ngay nền 16:9, Boss Cut-In và toàn bộ 9 Tinh Linh (cả dạng gốc & tiến hóa nếu có trên Drive) của vùng đó.
   */
  public preloadRegion(regionId: RegionId | 'all') {
    if (typeof window === 'undefined') return;
    const regionsToWarm: RegionId[] =
      regionId === 'all' ? REGIONS.map((r) => r.id) : [regionId];

    for (const rId of regionsToWarm) {
      const region = REGIONS.find((r) => r.id === rId);
      if (region) {
        this.enqueueRawCandidates(
          `bg_full:${region.bgKey}`,
          driveAssetStore.getBackgroundCandidates(region.bgKey, 'full'),
          1
        );
      }
      this.enqueueRawCandidates(
        `cutin:${rId}`,
        driveAssetStore.getBossCutInCandidates(rId),
        2
      );

      const regionMonsters = getMonstersByRegion(rId);
      for (const m of regionMonsters) {
        if (driveAssetStore.hasMonsterOnDrive(m.id, false)) {
          this.enqueueSpriteCandidates(
            `monster_stage:${m.id}:base`,
            driveAssetStore.getMonsterCandidates(m.id, false, 'sprite'),
            2
          );
          this.enqueueSpriteCandidates(
            `monster_thumb:${m.id}:base`,
            driveAssetStore.getMonsterCandidates(m.id, false, 'thumb'),
            2
          );
        }
        if (driveAssetStore.hasMonsterOnDrive(m.id, true)) {
          this.enqueueSpriteCandidates(
            `monster_stage:${m.id}:evo`,
            driveAssetStore.getMonsterCandidates(m.id, true, 'sprite'),
            3
          );
        }
      }
    }
  }

  /**
   * Nạp khẩn cấp 1 Tinh Linh cụ thể (ví dụ tinh linh sắp xuất hiện kế tiếp hoặc sắp tiến hóa).
   */
  public preloadMonster(monsterId: string, includeEvolved = true) {
    if (typeof window === 'undefined') return;
    if (driveAssetStore.hasMonsterOnDrive(monsterId, false)) {
      this.enqueueSpriteCandidates(
        `monster_stage:${monsterId}:base`,
        driveAssetStore.getMonsterCandidates(monsterId, false, 'sprite'),
        1
      );
    }
    if (includeEvolved && driveAssetStore.hasMonsterOnDrive(monsterId, true)) {
      this.enqueueSpriteCandidates(
        `monster_stage:${monsterId}:evo`,
        driveAssetStore.getMonsterCandidates(monsterId, true, 'sprite'),
        1
      );
    }
  }
}

export const imagePreloader = new ImagePreloader();
