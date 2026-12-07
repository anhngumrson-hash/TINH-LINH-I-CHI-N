/**
 * Cấu hình tập trung toàn bộ đường dẫn tài nguyên (/assets/...).
 * Giữ nguyên 100% đường dẫn monsters/backgrounds/ui/audio hiện có và bổ sung data CSV/JSON.
 */

export const DEFAULT_GOOGLE_DRIVE_SYNC_URL =
  'https://script.google.com/macros/s/AKfycbzfQxLtn7EDUnERFDyQMPVdkI1NL9gS9bUX3UFppzleo3RR-sGy9wvvYmVFhANF4xCqnw/exec';

export const DEFAULT_GOOGLE_DRIVE_ASSETS_URL =
  'https://script.google.com/macros/s/AKfycbw64QHf_IPpnNmzVWOFh-YAMFZO2fhNw0PKC0jCQcctpy9uP6sf-spney3QAoT4vZE/exec';

export const ASSETS_CONFIG = {
  monsters: {
    getSprite: (id: string, evolved = false): string =>
      evolved ? `/assets/monsters/${id}_evo.png` : `/assets/monsters/${id}.png`,
  },
  backgrounds: {
    title: '/assets/backgrounds/title_bg.jpg',
    world_map: '/assets/backgrounds/world_map.jpg',
    forest: '/assets/backgrounds/bg_forest.jpg',
    cyber: '/assets/backgrounds/bg_cyber.jpg',
    glacier: '/assets/backgrounds/bg_glacier.jpg',
    temple: '/assets/backgrounds/bg_temple.jpg',
    shop: '/assets/backgrounds/bg_shop.jpg',
    dex: '/assets/backgrounds/bg_dex.jpg',
  },
  ui: {
    trainerAvatar: '/assets/ui/trainer_avatar.png',
    shopNpc: '/assets/ui/shop_npc.png',
    captureOrb: '/assets/ui/item_orb.png',
    itemFiftyFifty: '/assets/ui/item_fifty_fifty.png',
    itemTimeCrystal: '/assets/ui/item_time_crystal.png',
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
