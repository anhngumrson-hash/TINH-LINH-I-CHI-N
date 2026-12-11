import { useSyncExternalStore } from 'react';
import {
  ASSETS_CONFIG,
  BgmTrackKey,
  DEFAULT_GOOGLE_DRIVE_ASSETS_URL,
  SfxKey,
} from '../config/assetsConfig';
import { MONSTERS } from '../data/monsters';
import { DriveMediaAsset, RegionId } from '../types/game';
import { clearAllSpriteCaches, resetFailedImageCache } from './transparentSpriteCache';

export type UiAssetKey = keyof typeof ASSETS_CONFIG.ui;
export type BackgroundAssetKey = keyof typeof ASSETS_CONFIG.backgrounds;
export type SpecialAssetKey =
  | 'logo_game'
  | 'orb_ultra'
  | 'cutin_boss_forest'
  | 'cutin_boss_tech'
  | 'cutin_boss_ice'
  | 'cutin_boss_cosmos'
  | 'cutin_boss_volcano'
  | 'cutin_boss_ocean'
  | 'mascot_dragon'
  | 'mascot_phoenix'
  | 'mascot_tiger'
  | 'mascot_fox';

const DRIVE_ASSETS_CACHE_KEY = 'anime_quiz_drive_media_assets_v2';
const DRIVE_ASSETS_URL_KEY = 'anime_quiz_drive_assets_url_v1';

export type MissingImageCategory = 'monsters' | 'backgrounds' | 'mascots' | 'ui';

export interface MissingImageItem {
  category: MissingImageCategory;
  fileName: string;
  label: string;
  regionId?: RegionId;
  isEvolved?: boolean;
  hasBuiltInDefault?: boolean;
}

export interface MissingImageAudit {
  totalExpected: number;
  totalPresent: number;
  totalMissing: number;
  items: MissingImageItem[];
  byCategory: Record<MissingImageCategory, MissingImageItem[]>;
}

export interface DriveAssetStats {
  total: number;
  monsters: number;
  backgrounds: number;
  ui: number;
  audio: number;
  otherImages: number;
  expectedMonsters: number;
  expectedBackgrounds: number;
  expectedUi: number;
  expectedAudio: number;
  syncedAt: string | null;
  folderName: string;
}

interface StoredDriveAssetsPayload {
  folderName: string;
  syncedAt: string | null;
  assets: DriveMediaAsset[];
}

/**
 * Tạo chuỗi URL dự phòng cho ảnh lưu trên Google Drive (thư mục chia sẻ công khai):
 * 1. Direct lh3.googleusercontent.com CDN định cỡ thông minh theo ngữ cảnh hiển thị (=w320 / =w768 / =w1600)
 * 2. Google Drive Thumbnail API cùng kích thước (dự phòng chắc chắn)
 */
export function buildDriveImageUrls(
  fileId: string,
  directUrl?: string,
  maxWidth = 800
): string[] {
  const urls: string[] = [];
  const safeW = Math.max(128, Math.min(1920, Math.round(maxWidth)));
  const cleanDirect = directUrl?.trim();
  if (cleanDirect) {
    if (cleanDirect.includes('lh3.googleusercontent.com/d/')) {
      const stripped = cleanDirect.replace(/=[a-zA-Z0-9_-]+$/, '');
      urls.push(`${stripped}=w${safeW}`);
    } else {
      urls.push(cleanDirect);
    }
  }
  const cleanId = fileId.trim();
  if (cleanId) {
    const cdn = `https://lh3.googleusercontent.com/d/${cleanId}=w${safeW}`;
    if (!urls.includes(cdn)) urls.push(cdn);
    const thumb = `https://drive.google.com/thumbnail?id=${cleanId}&sz=w${safeW}`;
    if (!urls.includes(thumb)) urls.push(thumb);
  }
  return urls;
}

export function buildDriveAudioUrl(fileId: string, directUrl?: string): string {
  if (directUrl && /^https?:\/\//i.test(directUrl) && !directUrl.includes('lh3.googleusercontent.com')) {
    return directUrl;
  }
  return `https://docs.google.com/uc?export=open&id=${encodeURIComponent(fileId.trim())}`;
}

/**
 * Trích xuất Google Drive File ID từ link chia sẻ hoặc link lh3.googleusercontent.com/d/FILE_ID
 */
export function extractGoogleDriveFileId(input: string): string | null {
  const trimmed = input.trim();
  const byLh3 = trimmed.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,})/);
  if (byLh3?.[1]) return byLh3[1];
  const byPath = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
  if (byPath?.[1]) return byPath[1];
  const byParam = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (byParam?.[1]) return byParam[1];
  return null;
}

function stripExtension(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '').trim().toLowerCase();
}

function normalizeKey(raw: string): string {
  return stripExtension(raw).replace(/[\s-]+/g, '_');
}

// Map CẢ tên mã vùng (forest_01..cosmos_03 + _evo) LẪN tên ID quái thú (sproutix..solaris_omega + _evo)
const MONSTER_ALIASES: Record<string, string> = {
  // Forest (Đảo Rừng Nguyên Sinh)
  forest_01: 'sproutix',
  forest_01_evo: 'sproutix_evo',
  forest_02: 'florawing',
  forest_02_evo: 'florawing_evo',
  forest_03: 'sylvanos',
  forest_03_evo: 'sylvanos_evo',
  // Tech / Cyber (Thành Phố Tân Kỹ Thuật)
  tech_01: 'voltpup',
  tech_01_evo: 'voltpup_evo',
  tech_02: 'mechavolt',
  tech_02_evo: 'mechavolt_evo',
  tech_03: 'raijinx',
  tech_03_evo: 'raijinx_evo',
  // Ice / Glacier (Đỉnh Tuyết Vĩnh Cửu)
  ice_01: 'frostkit',
  ice_01_evo: 'frostkit_evo',
  ice_02: 'glaciowl',
  ice_02_evo: 'glaciowl_evo',
  ice_03: 'cryodrake',
  ice_03_evo: 'cryodrake_evo',
  // Cosmos / Temple (Đền Cổ Tinh Không)
  cosmos_01: 'emberkit',
  cosmos_01_evo: 'emberkit_evo',
  cosmos_02: 'astralynx',
  cosmos_02_evo: 'astralynx_evo',
  cosmos_03: 'solaris_omega',
  cosmos_03_evo: 'solaris_omega_evo',
};

for (const m of MONSTERS) {
  const id = m.id.toLowerCase();
  MONSTER_ALIASES[id] = id;
  MONSTER_ALIASES[`${id}_evo`] = `${id}_evo`;
}

const BACKGROUND_ALIASES: Record<string, BackgroundAssetKey> = {
  title_bg: 'title',
  bg_title: 'title',
  title: 'title',
  world_map: 'world_map',
  bg_worldmap: 'world_map',
  bg_world_map: 'world_map',
  worldmap: 'world_map',
  map: 'world_map',
  bg_forest: 'forest',
  region_forest: 'forest',
  map_forest: 'forest',
  forest: 'forest',
  bg_cyber: 'cyber',
  bg_tech: 'cyber',
  bg_city: 'cyber',
  region_cyber: 'cyber',
  region_tech: 'cyber',
  region_city: 'cyber',
  map_cyber: 'cyber',
  map_tech: 'cyber',
  map_city: 'cyber',
  cyber: 'cyber',
  tech: 'cyber',
  city: 'cyber',
  bg_glacier: 'glacier',
  bg_ice: 'glacier',
  bg_snow: 'glacier',
  region_glacier: 'glacier',
  region_ice: 'glacier',
  region_snow: 'glacier',
  map_glacier: 'glacier',
  map_ice: 'glacier',
  map_snow: 'glacier',
  glacier: 'glacier',
  ice: 'glacier',
  snow: 'glacier',
  bg_temple: 'temple',
  bg_cosmos: 'temple',
  region_temple: 'temple',
  region_cosmos: 'temple',
  map_temple: 'temple',
  map_cosmos: 'temple',
  temple: 'temple',
  cosmos: 'temple',
  bg_volcano: 'volcano',
  bg_fire: 'volcano',
  region_volcano: 'volcano',
  map_volcano: 'volcano',
  volcano: 'volcano',
  bg_ocean: 'ocean',
  bg_water: 'ocean',
  region_ocean: 'ocean',
  map_ocean: 'ocean',
  ocean: 'ocean',
  bg_shop: 'shop',
  shop: 'shop',
  bg_dex: 'dex',
  dex: 'dex',
};

const UI_ALIASES: Record<string, UiAssetKey> = {
  trainer_avatar: 'trainerAvatar',
  trainer: 'trainerAvatar',
  shop_npc: 'shopNpc',
  npc_shopkeeper: 'shopNpc',
  shopkeeper: 'shopNpc',
  hana: 'shopNpc',
  item_orb: 'captureOrb',
  orb_normal: 'captureOrb',
  orb: 'captureOrb',
  capture_orb: 'captureOrb',
  item_pokeball_basic: 'pokeballBasic',
  pokeball_basic: 'pokeballBasic',
  item_pokeball_great: 'pokeballGreat',
  pokeball_great: 'pokeballGreat',
  great_ball: 'pokeballGreat',
  item_pokeball_master: 'pokeballMaster',
  pokeball_master: 'pokeballMaster',
  master_ball: 'pokeballMaster',
  item_fifty_fifty: 'itemFiftyFifty',
  item_5050: 'itemFiftyFifty',
  fifty_fifty: 'itemFiftyFifty',
  '50_50': 'itemFiftyFifty',
  item_time_crystal: 'itemTimeCrystal',
  item_time: 'itemTimeCrystal',
  time_crystal: 'itemTimeCrystal',
  item_time_freeze: 'itemTimeFreeze',
  time_freeze: 'itemTimeFreeze',
  item_hint_lens: 'itemHintLens',
  hint_lens: 'itemHintLens',
  item_combo_shield: 'itemComboShield',
  combo_shield: 'itemComboShield',
  item_double_score: 'itemDoubleScore',
  double_score: 'itemDoubleScore',
  item_stasis_net: 'itemStasisNet',
  item_trap: 'itemStasisNet',
  stasis_net: 'itemStasisNet',
};

const SPECIAL_ALIASES: Record<string, SpecialAssetKey> = {
  logo_game: 'logo_game',
  game_logo: 'logo_game',
  orb_ultra: 'orb_ultra',
  ultra_orb: 'orb_ultra',
  cutin_boss_forest: 'cutin_boss_forest',
  cutin_boss_tech: 'cutin_boss_tech',
  cutin_boss_cyber: 'cutin_boss_tech',
  cutin_boss_ice: 'cutin_boss_ice',
  cutin_boss_glacier: 'cutin_boss_ice',
  cutin_boss_cosmos: 'cutin_boss_cosmos',
  cutin_boss_temple: 'cutin_boss_cosmos',
  cutin_boss_volcano: 'cutin_boss_volcano',
  cutin_boss_fire: 'cutin_boss_volcano',
  cutin_boss_ocean: 'cutin_boss_ocean',
  cutin_boss_water: 'cutin_boss_ocean',
  mascot_dragon: 'mascot_dragon',
  dragon_mascot: 'mascot_dragon',
  mascot_phoenix: 'mascot_phoenix',
  phoenix_mascot: 'mascot_phoenix',
  mascot_tiger: 'mascot_tiger',
  tiger_mascot: 'mascot_tiger',
  mascot_fox: 'mascot_fox',
  fox_mascot: 'mascot_fox',
};

const REGION_TO_CUTIN: Record<RegionId, SpecialAssetKey> = {
  forest: 'cutin_boss_forest',
  cyber: 'cutin_boss_tech',
  glacier: 'cutin_boss_ice',
  temple: 'cutin_boss_cosmos',
  volcano: 'cutin_boss_volcano',
  ocean: 'cutin_boss_ocean',
};

const BGM_KEYS = new Set<string>(Object.keys(ASSETS_CONFIG.audio.bgm));
const SFX_KEYS = new Set<string>(Object.keys(ASSETS_CONFIG.audio.sfx));

const EXPECTED_BACKGROUND_SLOTS: Array<{
  key: BackgroundAssetKey;
  fileName: string;
  label: string;
}> = [
  { key: 'forest', fileName: 'map_forest.png', label: 'Bản đồ & Nền Đảo Rừng Nguyên Sinh' },
  { key: 'cyber', fileName: 'map_city.png', label: 'Bản đồ & Nền Thành Phố Tân Kỹ Thuật' },
  { key: 'glacier', fileName: 'map_snow.png', label: 'Bản đồ & Nền Đỉnh Tuyết Vĩnh Cửu' },
  { key: 'temple', fileName: 'map_cosmos.png', label: 'Bản đồ & Nền Đền Cổ Tinh Không' },
  { key: 'volcano', fileName: 'map_volcano.png', label: 'Bản đồ & Nền Thung Lũng Hỏa Sơn' },
  { key: 'ocean', fileName: 'map_ocean.png', label: 'Bản đồ & Nền Vương Quốc Đại Dương' },
  { key: 'title', fileName: 'title_bg.jpg', label: 'Ảnh nền Màn hình Chính' },
  { key: 'world_map', fileName: 'world_map.jpg', label: 'Ảnh nền Bản đồ Thế Giới' },
  { key: 'shop', fileName: 'bg_shop.jpg', label: 'Ảnh nền Cửa Hàng Vật Phẩm' },
  { key: 'dex', fileName: 'bg_dex.jpg', label: 'Ảnh nền Sổ Tay Tinh Linh' },
];

const EXPECTED_MASCOT_SLOTS: Array<{
  key: SpecialAssetKey;
  fileName: string;
  label: string;
}> = [
  { key: 'mascot_dragon', fileName: 'mascot_dragon.png', label: 'Linh vật Hỏa Long Vương' },
  { key: 'mascot_phoenix', fileName: 'mascot_phoenix.png', label: 'Linh vật Lam Phượng Hoàng' },
  { key: 'mascot_tiger', fileName: 'mascot_tiger.png', label: 'Linh vật Lôi Bạch Hổ' },
  { key: 'mascot_fox', fileName: 'mascot_fox.png', label: 'Linh vật Ngọc Diệp Hồ' },
];

const EXPECTED_UI_SLOTS: Array<{
  key: UiAssetKey;
  fileName: string;
  label: string;
}> = [
  { key: 'trainerAvatar', fileName: 'trainer_avatar.png', label: 'Avatar Huấn Luyện Viên' },
  { key: 'shopNpc', fileName: 'shop_npc.png', label: 'Chủ Cửa Hàng Hana' },
  { key: 'captureOrb', fileName: 'item_orb.png', label: 'Cầu Tinh Linh (Cơ bản)' },
  { key: 'pokeballBasic', fileName: 'item_pokeball_basic.png', label: 'Cầu Thường' },
  { key: 'pokeballGreat', fileName: 'item_pokeball_great.png', label: 'Cầu Siêu Cấp' },
  { key: 'pokeballMaster', fileName: 'item_pokeball_master.png', label: 'Cầu Huyền Thoại' },
  { key: 'itemFiftyFifty', fileName: 'item_fifty_fifty.png', label: 'Trợ giúp 50/50' },
  { key: 'itemTimeCrystal', fileName: 'item_time_crystal.png', label: 'Tinh Thể Thời Gian' },
  { key: 'itemTimeFreeze', fileName: 'item_time_freeze.png', label: 'Đóng Băng Thời Gian' },
  { key: 'itemHintLens', fileName: 'item_hint_lens.png', label: 'Lăng Kính Gợi Ý' },
  { key: 'itemComboShield', fileName: 'item_combo_shield.png', label: 'Khiên Bảo Vệ Combo' },
  { key: 'itemDoubleScore', fileName: 'item_double_score.png', label: 'Nhân Đôi Điểm Số' },
  { key: 'itemStasisNet', fileName: 'item_stasis_net.png', label: 'Lưới Khóa Tinh Linh' },
];

const EXPECTED_SPECIAL_UI_SLOTS: Array<{
  key: SpecialAssetKey;
  fileName: string;
  label: string;
}> = [
  { key: 'logo_game', fileName: 'logo_game.png', label: 'Logo Trò Chơi' },
  { key: 'orb_ultra', fileName: 'orb_ultra.png', label: 'Cầu Siêu Cấp Ultra' },
  { key: 'cutin_boss_forest', fileName: 'cutin_boss_forest.png', label: 'Boss Cut-In Đảo Rừng' },
  { key: 'cutin_boss_tech', fileName: 'cutin_boss_tech.png', label: 'Boss Cut-In Tân Kỹ Thuật' },
  { key: 'cutin_boss_ice', fileName: 'cutin_boss_ice.png', label: 'Boss Cut-In Đỉnh Tuyết' },
  { key: 'cutin_boss_cosmos', fileName: 'cutin_boss_cosmos.png', label: 'Boss Cut-In Tinh Không' },
  { key: 'cutin_boss_volcano', fileName: 'cutin_boss_volcano.png', label: 'Boss Cut-In Hỏa Sơn' },
  { key: 'cutin_boss_ocean', fileName: 'cutin_boss_ocean.png', label: 'Boss Cut-In Đại Dương' },
];

function isImageAsset(asset: DriveMediaAsset): boolean {
  const mime = (asset.mimeType || '').toLowerCase();
  if (mime.startsWith('image/')) return true;
  return /\.(png|jpe?g|webp|gif|svg)$/i.test(asset.fileName);
}

function isAudioAsset(asset: DriveMediaAsset): boolean {
  const mime = (asset.mimeType || '').toLowerCase();
  if (mime.startsWith('audio/')) return true;
  return /\.(mp3|wav|ogg|m4a|aac)$/i.test(asset.fileName);
}

class DriveAssetStore {
  private version = 0;
  private listeners = new Set<() => void>();
  private rawAssets: DriveMediaAsset[] = [];
  private folderName = '';
  private syncedAt: string | null = null;

  private monsterMap = new Map<string, DriveMediaAsset>();
  private backgroundMap = new Map<BackgroundAssetKey, DriveMediaAsset>();
  private uiMap = new Map<UiAssetKey, DriveMediaAsset>();
  private specialMap = new Map<SpecialAssetKey, DriveMediaAsset>();
  private bgmMap = new Map<BgmTrackKey, DriveMediaAsset>();
  private sfxMap = new Map<SfxKey, DriveMediaAsset>();
  private imageByName = new Map<string, DriveMediaAsset>();

  constructor() {
    this.hydrateFromCache();
  }

  private emit() {
    this.version += 1;
    this.listeners.forEach((fn) => fn());
  }

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): number => this.version;

  public getDedicatedAssetsUrl(): string {
    try {
      const saved = window.localStorage.getItem(DRIVE_ASSETS_URL_KEY)?.trim();
      if (saved && saved.length > 0) return saved;
    } catch {
      // ignore storage errors
    }
    return DEFAULT_GOOGLE_DRIVE_ASSETS_URL;
  }

  public saveDedicatedAssetsUrl(url: string): string {
    const cleaned = url.trim();
    try {
      if (cleaned) {
        window.localStorage.setItem(DRIVE_ASSETS_URL_KEY, cleaned);
      } else {
        window.localStorage.removeItem(DRIVE_ASSETS_URL_KEY);
      }
    } catch {
      // ignore storage errors
    }
    this.emit();
    return cleaned || DEFAULT_GOOGLE_DRIVE_ASSETS_URL;
  }

  private hydrateFromCache() {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(DRIVE_ASSETS_CACHE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<StoredDriveAssetsPayload>;
      if (Array.isArray(parsed.assets)) {
        this.rebuildIndex(
          parsed.assets,
          typeof parsed.folderName === 'string' ? parsed.folderName : '',
          typeof parsed.syncedAt === 'string' ? parsed.syncedAt : null
        );
      }
    } catch {
      // ignore corrupted cache
    }
  }

  public updateAssets(assets: DriveMediaAsset[], folderName: string, syncedAt: string) {
    resetFailedImageCache();
    this.rebuildIndex(assets, folderName, syncedAt);
    try {
      const payload: StoredDriveAssetsPayload = {
        folderName,
        syncedAt,
        assets,
      };
      window.localStorage.setItem(DRIVE_ASSETS_CACHE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
    this.emit();
  }

  public clearAssets() {
    void clearAllSpriteCaches();
    this.rebuildIndex([], '', null);
    try {
      window.localStorage.removeItem(DRIVE_ASSETS_CACHE_KEY);
    } catch {
      // ignore
    }
    this.emit();
  }

  private rebuildIndex(assets: DriveMediaAsset[], folderName: string, syncedAt: string | null) {
    this.rawAssets = assets;
    this.folderName = folderName;
    this.syncedAt = syncedAt;

    this.monsterMap.clear();
    this.backgroundMap.clear();
    this.uiMap.clear();
    this.specialMap.clear();
    this.bgmMap.clear();
    this.sfxMap.clear();
    this.imageByName.clear();

    for (const asset of assets) {
      if ((!asset.fileId && !asset.directUrl) || !asset.fileName) continue;
      const key = normalizeKey(asset.fileName);
      const folder = (asset.folderPath || '').toLowerCase();

      if (isImageAsset(asset)) {
        this.imageByName.set(asset.fileName.trim().toLowerCase(), asset);
        this.imageByName.set(key, asset);

        const monsterCanonical = MONSTER_ALIASES[key];
        if (monsterCanonical) {
          this.monsterMap.set(monsterCanonical, asset);
          continue;
        }

        const specialKey = SPECIAL_ALIASES[key];
        if (specialKey) {
          this.specialMap.set(specialKey, asset);
          continue;
        }

        const uiKey = UI_ALIASES[key];
        if (uiKey) {
          this.uiMap.set(uiKey, asset);
          continue;
        }

        const bgKey = BACKGROUND_ALIASES[key];
        if (bgKey) {
          if (key === 'title' && folder.includes('audio')) continue;
          this.backgroundMap.set(bgKey, asset);
          continue;
        }
      } else if (isAudioAsset(asset)) {
        if (BGM_KEYS.has(key) && !folder.includes('sfx')) {
          this.bgmMap.set(key as BgmTrackKey, asset);
          continue;
        }
        if (SFX_KEYS.has(key)) {
          this.sfxMap.set(key as SfxKey, asset);
          continue;
        }
        if (BGM_KEYS.has(key)) {
          this.bgmMap.set(key as BgmTrackKey, asset);
        }
      }
    }
  }

  public getMonsterCandidates(
    id: string,
    evolved = false,
    size: 'thumb' | 'sprite' = 'sprite'
  ): string[] {
    const localUrl = ASSETS_CONFIG.monsters.getSprite(id, evolved);
    const lookupKey = evolved ? `${id.toLowerCase()}_evo` : id.toLowerCase();
    const asset = this.monsterMap.get(lookupKey);
    if (!asset) return [localUrl];
    const maxWidth = size === 'thumb' ? 320 : 768;
    return [...buildDriveImageUrls(asset.fileId, asset.directUrl, maxWidth), localUrl];
  }

  public hasMonsterOnDrive(id: string, evolved = false): boolean {
    const lookupKey = evolved ? `${id.toLowerCase()}_evo` : id.toLowerCase();
    return this.monsterMap.has(lookupKey);
  }

  public getBundledDefaultBackground(bgKey: BackgroundAssetKey): string | undefined {
    return (
      ASSETS_CONFIG.defaultMapImages as Partial<Record<BackgroundAssetKey, string>>
    )[bgKey];
  }

  public getBackgroundCandidates(
    bgKey: BackgroundAssetKey,
    size: 'card' | 'full' = 'full'
  ): string[] {
    const urls: string[] = [];
    const asset = this.backgroundMap.get(bgKey);
    const maxWidth = size === 'card' ? 800 : 1600;
    if (asset) {
      urls.push(...buildDriveImageUrls(asset.fileId, asset.directUrl, maxWidth));
    }
    const bundledDefault = this.getBundledDefaultBackground(bgKey);
    if (bundledDefault) {
      // Ưu tiên ảnh Anime tích hợp sẵn ngay sau Drive để tránh gọi 404 vô ích qua đường dẫn tĩnh
      if (!urls.includes(bundledDefault)) urls.push(bundledDefault);
      return urls;
    }
    const mapPath = (ASSETS_CONFIG.maps as Partial<Record<BackgroundAssetKey, string>>)[bgKey];
    if (mapPath && !urls.includes(mapPath)) {
      urls.push(mapPath);
    }
    const legacyLocalUrl = ASSETS_CONFIG.backgrounds[bgKey];
    if (legacyLocalUrl && !urls.includes(legacyLocalUrl)) {
      urls.push(legacyLocalUrl);
    }
    return urls;
  }

  public getUiCandidates(
    uiKey: UiAssetKey,
    size: 'icon' | 'portrait' = 'icon'
  ): string[] {
    const localUrl = ASSETS_CONFIG.ui[uiKey];
    const asset = this.uiMap.get(uiKey);
    if (!asset) return [localUrl];
    const maxWidth = size === 'portrait' ? 768 : 320;
    return [...buildDriveImageUrls(asset.fileId, asset.directUrl, maxWidth), localUrl];
  }

  public getSpecialCandidates(
    specialKey: SpecialAssetKey,
    size: 'icon' | 'sprite' | 'banner' = 'sprite'
  ): string[] {
    const asset = this.specialMap.get(specialKey);
    if (!asset) return [];
    const maxWidth = size === 'icon' ? 320 : size === 'banner' ? 1024 : 768;
    return buildDriveImageUrls(asset.fileId, asset.directUrl, maxWidth);
  }

  public getBossCutInCandidates(regionId: RegionId): string[] {
    return this.getSpecialCandidates(REGION_TO_CUTIN[regionId], 'banner');
  }

  public getBgmUrl(track: BgmTrackKey): { url: string; isExternal: boolean } {
    const asset = this.bgmMap.get(track);
    if (asset) {
      return { url: buildDriveAudioUrl(asset.fileId, asset.directUrl), isExternal: true };
    }
    return { url: ASSETS_CONFIG.audio.bgm[track], isExternal: false };
  }

  public getSfxUrl(key: SfxKey): { url: string; isExternal: boolean } {
    const asset = this.sfxMap.get(key);
    if (asset) {
      return { url: buildDriveAudioUrl(asset.fileId, asset.directUrl), isExternal: true };
    }
    return { url: ASSETS_CONFIG.audio.sfx[key], isExternal: false };
  }

  /**
   * Tự động chuẩn hóa cột imageUrl trong câu hỏi CSV:
   * - Nếu giáo viên ghi tên file đã tải lên Drive (VD: "halong.jpg") -> trỏ thẳng sang ảnh Drive!
   * - Nếu giáo viên dán link Google Drive -> chuyển sang CDN hiển thị mượt!
   */
  public resolveQuestionImageUrl(rawUrl?: string): string | undefined {
    const trimmed = rawUrl?.trim();
    if (!trimmed) return undefined;

    const extractedId = extractGoogleDriveFileId(trimmed);
    if (extractedId) {
      return buildDriveImageUrls(extractedId)[0];
    }

    if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/') || trimmed.startsWith('data:')) {
      return trimmed;
    }

    const byFull = this.imageByName.get(trimmed.toLowerCase());
    if (byFull) return buildDriveImageUrls(byFull.fileId, byFull.directUrl)[0];

    const byNorm = this.imageByName.get(normalizeKey(trimmed));
    if (byNorm) return buildDriveImageUrls(byNorm.fileId, byNorm.directUrl)[0];

    return trimmed;
  }

  public getAllAssets(): DriveMediaAsset[] {
    return this.rawAssets;
  }

  public getMatchedCategory(
    asset: DriveMediaAsset
  ): 'monster' | 'background' | 'ui' | 'audio' | 'other_image' | 'other' {
    const key = normalizeKey(asset.fileName);
    if (isImageAsset(asset)) {
      if (MONSTER_ALIASES[key]) return 'monster';
      if (UI_ALIASES[key] || SPECIAL_ALIASES[key]) return 'ui';
      if (BACKGROUND_ALIASES[key]) return 'background';
      return 'other_image';
    }
    if (isAudioAsset(asset)) {
      if (BGM_KEYS.has(key) || SFX_KEYS.has(key)) return 'audio';
    }
    return 'other';
  }

  public getStats(): DriveAssetStats {
    const matchedImageKeys = new Set<string>([
      ...Array.from(this.monsterMap.values()).map((a) => a.fileId || a.fileName),
      ...Array.from(this.backgroundMap.values()).map((a) => a.fileId || a.fileName),
      ...Array.from(this.uiMap.values()).map((a) => a.fileId || a.fileName),
      ...Array.from(this.specialMap.values()).map((a) => a.fileId || a.fileName),
    ]);
    const otherImages = this.rawAssets.filter(
      (a) => isImageAsset(a) && !matchedImageKeys.has(a.fileId || a.fileName)
    ).length;

    return {
      total: this.rawAssets.length,
      monsters: this.monsterMap.size,
      backgrounds: this.backgroundMap.size,
      ui: this.uiMap.size + this.specialMap.size,
      audio: this.bgmMap.size + this.sfxMap.size,
      otherImages,
      expectedMonsters: MONSTERS.length * 2,
      expectedBackgrounds: EXPECTED_BACKGROUND_SLOTS.length,
      expectedUi:
        EXPECTED_UI_SLOTS.length + EXPECTED_SPECIAL_UI_SLOTS.length + EXPECTED_MASCOT_SLOTS.length,
      expectedAudio: BGM_KEYS.size + SFX_KEYS.size,
      syncedAt: this.syncedAt,
      folderName: this.folderName,
    };
  }

  public getMissingImageAudit(): MissingImageAudit {
    const byCategory: Record<MissingImageCategory, MissingImageItem[]> = {
      monsters: [],
      backgrounds: [],
      mascots: [],
      ui: [],
    };

    for (const monster of MONSTERS) {
      const baseKey = monster.id.toLowerCase();
      if (!this.monsterMap.has(baseKey)) {
        byCategory.monsters.push({
          category: 'monsters',
          fileName: `${monster.id}.png`,
          label: monster.name,
          regionId: monster.regionId,
          isEvolved: false,
        });
      }
      const evoKey = `${baseKey}_evo`;
      if (!this.monsterMap.has(evoKey)) {
        byCategory.monsters.push({
          category: 'monsters',
          fileName: `${monster.id}_evo.png`,
          label: `${monster.evolvedName} (Tiến hóa)`,
          regionId: monster.regionId,
          isEvolved: true,
        });
      }
    }

    const defaultMaps = ASSETS_CONFIG.defaultMapImages as Partial<Record<BackgroundAssetKey, string>>;
    for (const slot of EXPECTED_BACKGROUND_SLOTS) {
      if (!this.backgroundMap.has(slot.key)) {
        byCategory.backgrounds.push({
          category: 'backgrounds',
          fileName: slot.fileName,
          label: slot.label,
          hasBuiltInDefault: Boolean(defaultMaps[slot.key]),
        });
      }
    }

    for (const slot of EXPECTED_MASCOT_SLOTS) {
      if (!this.specialMap.has(slot.key)) {
        byCategory.mascots.push({
          category: 'mascots',
          fileName: slot.fileName,
          label: slot.label,
        });
      }
    }

    for (const slot of EXPECTED_UI_SLOTS) {
      if (!this.uiMap.has(slot.key)) {
        byCategory.ui.push({
          category: 'ui',
          fileName: slot.fileName,
          label: slot.label,
        });
      }
    }

    for (const slot of EXPECTED_SPECIAL_UI_SLOTS) {
      if (!this.specialMap.has(slot.key)) {
        byCategory.ui.push({
          category: 'ui',
          fileName: slot.fileName,
          label: slot.label,
        });
      }
    }

    const items: MissingImageItem[] = [
      ...byCategory.monsters,
      ...byCategory.backgrounds,
      ...byCategory.mascots,
      ...byCategory.ui,
    ];

    const totalExpected =
      MONSTERS.length * 2 +
      EXPECTED_BACKGROUND_SLOTS.length +
      EXPECTED_MASCOT_SLOTS.length +
      EXPECTED_UI_SLOTS.length +
      EXPECTED_SPECIAL_UI_SLOTS.length;

    const totalMissing = items.length;
    const totalPresent = Math.max(0, totalExpected - totalMissing);

    return {
      totalExpected,
      totalPresent,
      totalMissing,
      items,
      byCategory,
    };
  }
}

export const driveAssetStore = new DriveAssetStore();

/** Hook đăng ký lắng nghe mỗi khi kho Ảnh / Âm Thanh Google Drive được cập nhật nóng */
export function useDriveAssetsVersion(): number {
  return useSyncExternalStore(driveAssetStore.subscribe, driveAssetStore.getSnapshot);
}

/**
 * Mã Google Apps Script All-in-One (v2) — Quét CẢ file Đề (.csv / Google Sheets) LẪN Ảnh (.png/.jpg/.webp) & Âm thanh (.mp3/.wav)
 */
export const APPS_SCRIPT_ALL_IN_ONE_TEMPLATE = `// DÁN MÃ NÀY VÀO GOOGLE APPS SCRIPT (https://script.google.com)
// Hỗ trợ tự động đọc CẢ: Đề kiểm tra (.csv / Google Sheets) + Ảnh (.png/.jpg/.webp) + Âm thanh (.mp3/.wav)
// LƯU Ý QUAN TRỌNG: Nhớ bật chia sẻ thư mục Google Drive ở chế độ "Bất kỳ ai có đường liên kết -> Người xem" để ảnh hiện trên mọi máy!

const FOLDER_ID = '1N2_Y-9GHi4ml38J7F_oM7dC3SfU0P9vy'; // Đổi thành ID thư mục Google Drive của bạn nếu dùng thư mục khác

function doGet() {
  try {
    const rootFolder = DriveApp.getFolderById(FOLDER_ID);
    const files = [];
    const assets = [];

    scanFolder_(rootFolder, '', files, assets);

    const payload = {
      ok: true,
      folderName: rootFolder.getName(),
      syncedAt: new Date().toISOString(),
      fileCount: files.length,
      files: files,
      assetCount: assets.length,
      assets: assets,
    };

    return ContentService
      .createTextOutput(JSON.stringify(payload))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({
        ok: false,
        error: 'Không đọc được thư mục Google Drive: ' + err.message,
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function scanFolder_(folder, relativePath, filesOut, assetsOut) {
  const fileIter = folder.getFiles();
  while (fileIter.hasNext()) {
    const file = fileIter.next();
    if (file.isTrashed()) continue;

    const name = file.getName();
    const mime = (file.getMimeType() || '').toLowerCase();
    const lower = name.toLowerCase();

    if (lower.endsWith('.csv') || mime === 'text/csv') {
      filesOut.push({
        fileId: file.getId(),
        fileName: name,
        sourceType: 'csv',
        fallbackClassName: relativePath ? relativePath.split('/')[0] : '',
        fallbackTestName: name.replace(/\\.csv$/i, ''),
        lastUpdated: file.getLastUpdated().toISOString(),
        csvContent: file.getBlob().getDataAsString('UTF-8'),
      });
      continue;
    }

    if (mime === MimeType.GOOGLE_SHEETS.toLowerCase()) {
      const csvContent = exportSheetAsCsv_(file.getId());
      if (csvContent) {
        filesOut.push({
          fileId: file.getId(),
          fileName: name,
          sourceType: 'google_sheet',
          fallbackClassName: relativePath ? relativePath.split('/')[0] : '',
          fallbackTestName: name,
          lastUpdated: file.getLastUpdated().toISOString(),
          csvContent: csvContent,
        });
      }
      continue;
    }

    const isImg = mime.indexOf('image/') === 0 || /\\.(png|jpe?g|webp|gif|svg)$/i.test(lower);
    const isAudio = mime.indexOf('audio/') === 0 || /\\.(mp3|wav|ogg|m4a)$/i.test(lower);

    if (isImg || isAudio) {
      assetsOut.push({
        fileId: file.getId(),
        fileName: name,
        folderPath: relativePath,
        mimeType: mime,
        lastUpdated: file.getLastUpdated().toISOString(),
      });
    }
  }

  const subIter = folder.getFolders();
  while (subIter.hasNext()) {
    const sub = subIter.next();
    if (sub.isTrashed()) continue;
    const nextPath = relativePath ? relativePath + '/' + sub.getName() : sub.getName();
    scanFolder_(sub, nextPath, filesOut, assetsOut);
  }
}

function exportSheetAsCsv_(fileId) {
  try {
    const ss = SpreadsheetApp.openById(fileId);
    const sheet = ss.getSheets()[0];
    const data = sheet.getDataRange().getDisplayValues();
    return data.map(function (row) {
      return row.map(function (cell) {
        const s = String(cell === null || cell === undefined ? '' : cell);
        return /[",\\r\\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(',');
    }).join('\\n');
  } catch (e) {
    return '';
  }
}
`;
