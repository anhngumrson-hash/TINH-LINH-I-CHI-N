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
    'Chào mừng Huấn Luyện Viên đến Quầy Trang Bị Tinh Linh! Hôm nay bạn muốn chuẩn bị Cầu Thu Phục hay Bùa Trợ Giúp nào?'
  );
  const [npcMood, setNpcMood] = useState<'idle' | 'happy' | 'poor'>('idle');
  const [hopKey, setHopKey] = useState(0);
  const [lastBought, setLastBought] = useState<{ id: ShopItemId; key: number } | null>(null);

  const getOwnedCount = (id: ShopItemId): number => {
    if (id === 'orb') return save.inventory.orbs;
    return save.inventory[id] ?? 0;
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
        <div className="tv-safe-zone flex h-full w-full flex-col gap-4">
          {/* Header */}
          <div className="flex items-center justify-between gap-6 shrink-0">
            <div>
              <h1 className="font-display text-2xl xl:text-3xl font-extrabold text-white">
                Cửa Hàng Trang Bị Tinh Linh
              </h1>
              <p className="text-sm xl:text-base text-slate-300 mt-0.5">
                Nâng cấp 3 cấp Cầu Thu Phục &amp; 5 Vật Phẩm Trợ Giúp chiến thuật cho mọi trận đấu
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

          {/* JRPG Counter Split: Left 3 Cols NPC Hana, Right 9 Cols 4x2 Zero-Scroll Shelf */}
          <div className="grid flex-1 grid-cols-12 gap-4 min-h-0">
            {/* Left 3 Cols: Anime Shopkeeper NPC */}
            <div className="col-span-3 anime-glass clip-angled flex flex-col items-center justify-between p-4 xl:p-5 min-h-0">
              <div className="w-full text-center">
                <span className="font-display text-[11px] font-extrabold tracking-widest text-pink-300">
                  CHỦ TIỆM TINH LINH
                </span>
                <h2 className="font-display text-xl xl:text-2xl font-black text-white mt-0.5">Hana</h2>
              </div>

              <div
                key={hopKey}
                className={`${hopKey > 0 ? 'animate-npc-hop' : 'animate-breathe-ground'} flex items-center justify-center my-1 min-h-0 flex-1`}
              >
                <ShopNpcPortrait mood={npcMood} className="max-h-full h-44 w-40 xl:h-56 xl:w-48" />
              </div>

              {/* JRPG Interactive Speech Dialogue Box */}
              <div className="w-full rounded-xl bg-slate-950/85 border border-violet-400/50 p-3.5 shrink-0">
                <p className="text-xs xl:text-sm leading-relaxed text-slate-100">
                  “{npcDialogue}”
                </p>
              </div>
            </div>

            {/* Right 9 Cols: 4x2 Item Counter (8 Items, Zero Scroll) */}
            <div className="col-span-9 grid grid-cols-4 grid-rows-2 gap-3 min-h-0">
              {SHOP_CATALOG.map((item) => {
                const owned = getOwnedCount(item.id);
                const canAfford = save.gold >= item.price;

                return (
                  <div
                    key={item.id}
                    className="anime-glass clip-angled relative flex flex-col justify-between p-3.5 xl:p-4 border border-slate-700/70 min-h-0"
                  >
                    {lastBought && lastBought.id === item.id && (
                      <span
                        key={lastBought.key}
                        className="animate-floating-reward pointer-events-none absolute right-3 top-2 font-display text-sm font-black text-emerald-300 drop-shadow-[0_2px_12px_rgba(16,185,129,0.9)]"
                      >
                        +1!
                      </span>
                    )}

                    <div className="flex flex-col items-center text-center gap-2 min-h-0">
                      <div className="relative flex h-14 w-14 xl:h-16 xl:w-16 shrink-0 items-center justify-center rounded-xl bg-slate-950/85 border border-slate-700/80 shadow-inner">
                        <ItemSprite itemId={item.id} className="h-11 w-11 xl:h-12 xl:w-12" />
                        <span className="absolute -right-2 -top-2 rounded-md bg-slate-900 border border-slate-600 px-1.5 py-0.5 font-display text-[10px] font-black text-sky-300 tabular-nums">
                          ×{owned}
                        </span>
                      </div>

                      <div className="w-full">
                        <div className="flex items-center justify-center gap-1.5">
                          <h3 className="font-display text-sm xl:text-base font-extrabold text-white leading-tight">
                            {item.name}
                          </h3>
                          {item.shortHotkey && (
                            <span className="font-display text-[11px] font-black text-amber-300">
                              [{item.shortHotkey}]
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-[11px] xl:text-xs text-slate-300 leading-snug">
                        {item.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleBuy(item.id, item.price, item.npcLine)}
                      className={`tv-focusable btn-juice clip-angled-sm mt-2 flex w-full items-center justify-between px-3 py-2 text-xs xl:text-sm font-black cursor-pointer whitespace-nowrap shrink-0 ${
                        canAfford
                          ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 hover:brightness-110'
                          : 'bg-slate-800/80 text-slate-400 border border-slate-700'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <ShoppingBag className="juice-badge h-3.5 w-3.5" />
                        <span>Mua</span>
                      </span>
                      <span className="flex items-center gap-1 font-display tabular-nums">
                        <Coins className="h-3.5 w-3.5" />
                        <span>{item.price}</span>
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
