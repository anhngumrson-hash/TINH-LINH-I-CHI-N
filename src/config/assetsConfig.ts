/**
 * Cấu hình tập trung toàn bộ đường dẫn tài nguyên (/assets/...).
 * Giữ nguyên 100% đường dẫn monsters/backgrounds/ui/audio hiện có và bổ sung data CSV/JSON.
 */

import mapForestAnime from '../assets/images/map_forest_anime_1796866055411.jpg';
import mapCityAnime from '../assets/images/map_city_anime_1796866052780.jpg';
import mapSnowAnime from '../assets/images/map_snow_anime_1796866054084.jpg';
import mapCosmosAnime from '../assets/images/map_cosmos_anime_1796866054198.jpg';
import mapVolcanoAnime from '../assets/images/map_volcano_anime_1796866055479.jpg';
import mapOceanAnime from '../assets/images/map_ocean_anime_1796866060064.jpg';

export const DEFAULT_GOOGLE_DRIVE_SYNC_URL =
  'https://script.google.com/macros/s/AKfycbzfQxLtn7EDUnERFDyQMPVdkI1NL9gS9bUX3UFppzleo3RR-sGy9wvvYmVFhANF4xCqnw/exec';

export const DEFAULT_GOOGLE_DRIVE_ASSETS_URL =
  'https://script.google.com/macros/s/AKfycbw64QHf_IPpnNmzVWOFh-YAMFZO2fhNw0PKC0jCQcctpy9uP6sf-spney3QAoT4vZE/exec';

export const ASSETS_CONFIG = {
  monsters: {
    getSprite: (id: string, evolved = false): string =>
      evolved ? `/assets/monsters/${id}_evo.png` : `/assets/monsters/${id}.png`,
  },
  maps: {
    forest: '/assets/maps/map_forest.png',
    cyber: '/assets/maps/map_city.png',
    glacier: '/assets/maps/map_snow.png',
    temple: '/assets/maps/map_cosmos.png',
    volcano: '/assets/maps/map_volcano.png',
    ocean: '/assets/maps/map_ocean.png',
  },
  defaultMapImages: {
    forest: mapForestAnime,
    cyber: mapCityAnime,
    glacier: mapSnowAnime,
    temple: mapCosmosAnime,
    volcano: mapVolcanoAnime,
    ocean: mapOceanAnime,
  },
  backgrounds: {
    title: '/assets/backgrounds/title_bg.jpg',
    world_map: '/assets/backgrounds/world_map.jpg',
    forest: '/assets/backgrounds/bg_forest.jpg',
    cyber: '/assets/backgrounds/bg_cyber.jpg',
    glacier: '/assets/backgrounds/bg_glacier.jpg',
    temple: '/assets/backgrounds/bg_temple.jpg',
    volcano: '/assets/backgrounds/bg_volcano.jpg',
    ocean: '/assets/backgrounds/bg_ocean.jpg',
    shop: '/assets/backgrounds/bg_shop.jpg',
    dex: '/assets/backgrounds/bg_dex.jpg',
  },
  ui: {
    trainerAvatar: '/assets/ui/trainer_avatar.png',
    shopNpc: '/assets/ui/shop_npc.png',
    captureOrb: '/assets/ui/item_orb.png',
    pokeballBasic: '/assets/ui/item_pokeball_basic.png',
    pokeballGreat: '/assets/ui/item_pokeball_great.png',
    pokeballMaster: '/assets/ui/item_pokeball_master.png',
    itemFiftyFifty: '/assets/ui/item_fifty_fifty.png',
    itemTimeCrystal: '/assets/ui/item_time_crystal.png',
    itemTimeFreeze: '/assets/ui/item_time_freeze.png',
    itemHintLens: '/assets/ui/item_hint_lens.png',
    itemComboShield: '/assets/ui/item_combo_shield.png',
    itemDoubleScore: '/assets/ui/item_double_score.png',
    itemStasisNet: '/assets/ui/item_stasis_net.png',
  },
  audio: {
    bgm: {
      title: '/assets/audio/bgm/title.mp3',
      world_map: '/assets/audio/bgm/world_map.mp3',
      battle_forest: '/assets/audio/bgm/battle_forest.mp3',
      battle_cyber: '/assets/audio/bgm/battle_cyber.mp3',
      battle_glacier: '/assets/audio/bgm/battle_glacier.mp3',
      battle_temple: '/assets/audio/bgm/battle_temple.mp3',
      battle_volcano: '/assets/audio/bgm/battle_volcano.mp3',
      battle_ocean: '/assets/audio/bgm/battle_ocean.mp3',
      shop: '/assets/audio/bgm/shop.mp3',
    },
    sfx: {
      click: '/assets/audio/sfx/click.mp3',
      hover: '/assets/audio/sfx/hover.mp3',
      encounter: '/assets/audio/sfx/encounter.mp3',
      boss_cutin: '/assets/audio/sfx/boss_cutin.mp3',
      item_use: '/assets/audio/sfx/item_use.mp3',
      correct: '/assets/audio/sfx/correct.mp3',
      throw: '/assets/audio/sfx/throw.mp3',
      impact: '/assets/audio/sfx/impact.mp3',
      shake: '/assets/audio/sfx/shake.mp3',
      capture_success: '/assets/audio/sfx/capture_success.mp3',
      shield_break: '/assets/audio/sfx/shield_break.mp3',
      fail: '/assets/audio/sfx/fail.mp3',
      evolve: '/assets/audio/sfx/evolve.mp3',
      buy: '/assets/audio/sfx/buy.mp3',
      tick: '/assets/audio/sfx/tick.mp3',
    },
  },
  data: {
    questionsCsv: '/assets/data/questions.csv',
    monstersJson: '/assets/data/monsters.json',
  },
} as const;

export type BgmTrackKey = keyof typeof ASSETS_CONFIG.audio.bgm;
export type SfxKey = keyof typeof ASSETS_CONFIG.audio.sfx;

export type TeamMascotId = 'dragon' | 'phoenix' | 'tiger' | 'fox';

export interface TeamMascot {
  id: TeamMascotId;
  name: string;
  title: string;
  element: string;
  primaryColor: string;   // Màu phát sáng chính
  glowRgba: string;       // Màu hào quang neon
  gradientClass: string;  // Gradient khung thẻ đội
  image: string;          // Đường dẫn file PNG tách nền
}

export const TEAM_MASCOTS: TeamMascot[] = [
  {
    id: 'dragon',
    name: 'Hỏa Long Vương',
    title: 'Linh Vật Lửa Đỏ',
    element: 'Hỏa',
    primaryColor: '#fb7185',
    glowRgba: 'rgba(244, 63, 94, 0.85)',
    gradientClass: 'from-rose-600/40 via-orange-500/25 to-slate-900/90',
    image: '/assets/ui/mascot_dragon.png',
  },
  {
    id: 'phoenix',
    name: 'Lam Phượng Hoàng',
    title: 'Linh Vật Băng Quang',
    element: 'Băng',
    primaryColor: '#38bdf8',
    glowRgba: 'rgba(56, 189, 248, 0.85)',
    gradientClass: 'from-sky-500/40 via-cyan-500/25 to-slate-900/90',
    image: '/assets/ui/mascot_phoenix.png',
  },
  {
    id: 'tiger',
    name: 'Lôi Bạch Hổ',
    title: 'Linh Vật Sấm Sét',
    element: 'Lôi',
    primaryColor: '#facc15',
    glowRgba: 'rgba(250, 204, 21, 0.85)',
    gradientClass: 'from-amber-500/40 via-purple-500/25 to-slate-900/90',
    image: '/assets/ui/mascot_tiger.png',
  },
  {
    id: 'fox',
    name: 'Ngọc Diệp Hồ',
    title: 'Linh Vật Rừng Xanh',
    element: 'Thảo',
    primaryColor: '#34d399',
    glowRgba: 'rgba(16, 185, 129, 0.85)',
    gradientClass: 'from-emerald-500/40 via-teal-500/25 to-slate-900/90',
    image: '/assets/ui/mascot_fox.png',
  },
];

export function getTeamMascot(id?: TeamMascotId): TeamMascot {
  return TEAM_MASCOTS.find((m) => m.id === id) ?? TEAM_MASCOTS[0];
}

