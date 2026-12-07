import React, { useState } from 'react';
import { Coins, ShoppingBag } from 'lucide-react';
import { audioEngine } from '../../services/audioEngine';
import { SHOP_CATALOG } from '../../services/saveStore';
import { SaveData, ShopItemId } from '../../types/game';
import { ItemSprite, ShopNpcPortrait } from '../art/AnimeUiSprites';
import { StageBackdrop } from '../art/StageBackdrop';
import { UtilityControls } from '../common/UtilityControls';

interface ShopScreenProps {
  save: SaveData;
  onBuyItem: (itemId: ShopItemId, price: number) => boolean;
  onBack: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
}

export const ShopScreen: React.FC<ShopScreenProps> = ({
  save,
  onBuyItem,
  onBack,
  isFullscreen,
  onToggleFullscreen,
  onToggleMute,
}) => {
  const [npcDialogue, setNpcDialogue] = useState(
    'Chào mừng Huấn Luyện Viên đến Quầy Trang Bị Tinh Linh! Hôm nay bạn muốn chuẩn bị vật phẩm nào cho chuyến đi săn?'
  );
  const [npcMood, setNpcMood] = useState<'idle' | 'happy' | 'poor'>('idle');
  const [hopKey, setHopKey] = useState(0);
  const [lastBought, setLastBought] = useState<{ id: ShopItemId; key: number } | null>(null);

  const getOwnedCount = (id: ShopItemId): number => {
    if (id === 'orb') return save.inventory.orbs;
    return save.inventory[id];
  };

  const handleBuy = (id: ShopItemId, price: number, npcLine: string) => {
    if (save.gold < price) {
      audioEngine.playSfx('fail');
      setNpcMood('poor');
      setNpcDialogue(
        'Ôi, túi Vàng của bạn chưa đủ rồi! Hãy chinh phục thêm vài câu hỏi Tiếng Anh để kiếm thật nhiều Vàng nhé!'
      );
      return;
    }
    const ok = onBuyItem(id, price);
    if (ok) {
      audioEngine.playSfx('buy');
      setNpcMood('happy');
      setNpcDialogue(npcLine);
      setHopKey((k) => k + 1);
      setLastBought({ id, key: Date.now() });
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden">
      <StageBackdrop bgKey="shop">
        <div className="tv-safe-zone flex h-full w-full flex-col gap-5">
          {/* Header */}
          <div className="flex items-center justify-between gap-6">
            <div>
              <h1 className="font-display text-2xl xl:text-3xl font-extrabold text-white">
                Cửa Hàng Trang Bị Tinh Linh
              </h1>
              <p className="text-sm xl:text-base text-slate-300 mt-0.5">
                Dùng Vàng thu được từ các trận bắt thú để nâng cấp túi vật phẩm hỗ trợ
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="anime-glass clip-angled-sm flex items-center gap-2.5 border-amber-400/60 px-5 py-2.5">
                <Coins className="h-5 w-5 text-amber-400" />
                <span className="font-display text-xl font-black text-amber-300 tabular-nums">
                  {save.gold.toLocaleString('vi-VN')}
                </span>
                <span className="text-sm font-semibold text-slate-300">Vàng</span>
              </div>
              <UtilityControls
                muted={save.audio.muted}
                isFullscreen={isFullscreen}
                onToggleMute={onToggleMute}
                onToggleFullscreen={onToggleFullscreen}
                onBack={onBack}
              />
            </div>
          </div>

          {/* JRPG Counter Split: Left NPC + Speech Box, Right 2x2 Shop Shelves */}
          <div className="grid flex-1 grid-cols-12 gap-6 min-h-0">
            {/* Left 4 Cols: Anime Shopkeeper NPC */}
            <div className="col-span-4 anime-glass clip-angled flex flex-col items-center justify-between p-6 min-h-0">
              <div className="w-full text-center">
                <span className="font-display text-xs font-extrabold tracking-widest text-pink-300">
                  CHỦ TIỆM TINH LINH
                </span>
                <h2 className="font-display text-2xl font-black text-white mt-0.5">Hana</h2>
              </div>

              <div
                key={hopKey}
                className={`${hopKey > 0 ? 'animate-npc-hop' : 'animate-breathe-ground'} flex items-center justify-center my-1`}
              >
                <ShopNpcPortrait mood={npcMood} className="h-56 w-48 xl:h-64 xl:w-56" />
              </div>

              {/* JRPG Interactive Speech Dialogue Box */}
              <div className="w-full rounded-xl bg-slate-950/85 border border-violet-400/50 p-4">
                <p className="text-sm xl:text-base leading-relaxed text-slate-100">
                  “{npcDialogue}”
                </p>
              </div>
            </div>

            {/* Right 8 Cols: 2x2 Item Counter */}
            <div className="col-span-8 grid grid-cols-2 grid-rows-2 gap-4 min-h-0">
              {SHOP_CATALOG.map((item) => {
                const owned = getOwnedCount(item.id);
                const canAfford = save.gold >= item.price;

                return (
                  <div
                    key={item.id}
                    className="anime-glass clip-angled relative flex flex-col justify-between p-5 xl:p-6 border border-slate-700/60"
                  >
                    {lastBought && lastBought.id === item.id && (
                      <span
                        key={lastBought.key}
                        className="animate-floating-reward pointer-events-none absolute right-6 top-4 font-display text-lg font-black text-emerald-300 drop-shadow-[0_2px_12px_rgba(16,185,129,0.9)]"
                      >
                        +1 Vật phẩm!
                      </span>
                    )}
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-slate-950/80 border border-slate-700">
                          <ItemSprite itemId={item.id} className="h-12 w-12" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-display text-lg xl:text-xl font-extrabold text-white">
                              {item.name}
                            </h3>
                            {item.shortHotkey && (
                              <span className="font-display text-xs font-bold text-sky-300">
                                [{item.shortHotkey}]
                              </span>
                            )}
                          </div>
                          <div className="text-sm font-semibold text-slate-300 tabular-nums mt-0.5">
                            Đang có trong túi: <strong className="text-white">{owned}</strong>
                          </div>
                        </div>
                      </div>
                    </div>

                    <p className="text-sm xl:text-base text-slate-300 leading-relaxed my-2">
                      {item.description}
                    </p>

                    <button
                      type="button"
                      onClick={() => handleBuy(item.id, item.price, item.npcLine)}
                      className={`tv-focusable btn-juice clip-angled-sm flex w-full items-center justify-between px-5 py-3.5 text-base font-black cursor-pointer whitespace-nowrap ${
                        canAfford
                          ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 hover:brightness-110'
                          : 'bg-slate-800/80 text-slate-400 border border-slate-700'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <ShoppingBag className="juice-badge h-4 w-4" />
                        <span>Mua Ngay</span>
                      </span>
                      <span className="flex items-center gap-1.5 font-display tabular-nums">
                        <Coins className="h-4 w-4" />
                        <span>{item.price} Vàng</span>
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </StageBackdrop>
    </div>
  );
};
