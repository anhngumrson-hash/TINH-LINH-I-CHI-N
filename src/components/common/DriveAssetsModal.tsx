import React, { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Image as ImageIcon,
  Music,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { MONSTERS } from '../../data/monsters';
import { audioEngine } from '../../services/audioEngine';
import {
  APPS_SCRIPT_ALL_IN_ONE_TEMPLATE,
  buildDriveImageUrls,
  driveAssetStore,
  useDriveAssetsVersion,
} from '../../services/driveAssetStore';
import { fetchGoogleDriveAssets } from '../../services/googleDriveSync';
import { useTransparentSprite } from '../../services/transparentSpriteCache';
import { DriveMediaAsset } from '../../types/game';

interface DriveAssetsModalProps {
  defaultDriveSyncUrl: string;
  onSyncCompleteToast?: (type: 'ok' | 'warn', text: string) => void;
  onClose: () => void;
}

const DriveThumb: React.FC<{ asset: DriveMediaAsset; cutout: boolean }> = ({ asset, cutout }) => {
  const urls = useMemo(
    () => buildDriveImageUrls(asset.fileId, asset.directUrl),
    [asset.fileId, asset.directUrl]
  );
  const [rawIdx, setRawIdx] = useState(0);
  const isLogo = asset.fileName.toLowerCase().includes('logo');
  const transparent = useTransparentSprite(cutout ? urls : [], {
    removeInteriorPureWhite: isLogo,
    autoTrim: true,
  });

  const src = cutout ? transparent.src : urls[rawIdx];
  const onError = cutout ? transparent.handleError : () => setRawIdx((i) => i + 1);

  if (!src) {
    return (
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-900 border border-slate-700 text-slate-500 shrink-0">
        <ImageIcon className="h-5 w-5" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={asset.fileName}
      referrerPolicy="no-referrer"
      onError={onError}
      className="h-12 w-12 rounded-lg bg-slate-900/90 border border-slate-700 object-contain p-1 shrink-0"
    />
  );
};

export const DriveAssetsModal: React.FC<DriveAssetsModalProps> = ({
  defaultDriveSyncUrl,
  onSyncCompleteToast,
  onClose,
}) => {
  const version = useDriveAssetsVersion();
  const [tab, setTab] = useState<'status' | 'guide'>('status');
  const [dedicatedUrl, setDedicatedUrl] = useState<string>(() =>
    driveAssetStore.getDedicatedAssetsUrl()
  );
  const [syncing, setSyncing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const stats = useMemo(() => {
    void version;
    return driveAssetStore.getStats();
  }, [version]);

  const allAssets = useMemo(() => {
    void version;
    return driveAssetStore.getAllAssets();
  }, [version]);

  const effectiveUrl = dedicatedUrl.trim() || defaultDriveSyncUrl.trim();

  const handleScanDriveAssets = async () => {
    audioEngine.playSfx('click');
    driveAssetStore.saveDedicatedAssetsUrl(dedicatedUrl);
    if (!effectiveUrl) {
      setFeedback({
        type: 'warn',
        text: 'Chưa có đường dẫn Google Apps Script (/exec). Vui lòng dán link hoặc xem tab Hướng dẫn.',
      });
      return;
    }

    setSyncing(true);
    setFeedback(null);
    const res = await fetchGoogleDriveAssets(effectiveUrl);
    setSyncing(false);

    if (!res.ok) {
      audioEngine.playSfx('fail');
      const msg = res.error || 'Không thể kết nối Google Drive.';
      setFeedback({ type: 'warn', text: msg });
      onSyncCompleteToast?.('warn', msg);
      return;
    }

    if (res.missingAssetsField) {
      audioEngine.playSfx('fail');
      const msg =
        'Link Apps Script hiện tại là bản cũ (chỉ quét đề CSV, chưa có mục quét Ảnh/Âm thanh). Hãy mở tab "Mã Apps Script & Tên file" để dán mã bản mới!';
      setFeedback({ type: 'warn', text: msg });
      onSyncCompleteToast?.('warn', msg);
      return;
    }

    audioEngine.playSfx('capture_success');
    const latest = driveAssetStore.getStats();
    const msg =
      latest.total > 0
        ? `Đã đồng bộ ${latest.total} tài nguyên từ Drive (${res.folderName}): ${latest.monsters} Quái thú · ${latest.backgrounds} Nền · ${latest.ui} Giao diện · ${latest.audio} Âm thanh!`
        : `Đã kết nối thư mục "${res.folderName}" nhưng chưa thấy file ảnh (.png/.jpg/.webp) hoặc nhạc (.mp3) nào.`;
    setFeedback({ type: latest.total > 0 ? 'ok' : 'warn', text: msg });
    onSyncCompleteToast?.(latest.total > 0 ? 'ok' : 'warn', msg);
  };

  const handleCopyScript = async () => {
    audioEngine.playSfx('click');
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_ALL_IN_ONE_TEMPLATE);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setFeedback({
        type: 'warn',
        text: 'Không tự sao chép được, bạn hãy bôi đen đoạn mã và nhấn Ctrl+C.',
      });
    }
  };

  const categoryLabel = (cat: ReturnType<typeof driveAssetStore.getMatchedCategory>) => {
    switch (cat) {
      case 'monster':
        return { text: 'Quái thú', cls: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200' };
      case 'background':
        return { text: 'Ảnh nền', cls: 'bg-sky-500/20 border-sky-400/60 text-sky-200' };
      case 'ui':
        return { text: 'Giao diện', cls: 'bg-violet-500/20 border-violet-400/60 text-violet-200' };
      case 'audio':
        return { text: 'Âm thanh', cls: 'bg-amber-500/20 border-amber-400/60 text-amber-200' };
      case 'other_image':
        return { text: 'Ảnh câu hỏi', cls: 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200' };
      default:
        return { text: 'Chưa khớp tên', cls: 'bg-slate-800 border-slate-600 text-slate-400' };
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-5">
      <div className="anime-glass clip-angled flex h-[86vh] w-full max-w-5xl flex-col border-sky-400/70 p-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-700/70 pb-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/20 border border-sky-400/60 text-sky-300 shrink-0">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-lg xl:text-xl font-black text-white truncate">
                Kho Ảnh & Âm Thanh Từ Google Drive (Dùng Chung Mọi Máy)
              </h3>
              <p className="text-xs text-slate-400 truncate">
                Tải ảnh Tinh Linh, Ảnh nền, Giao diện hoặc nhạc lên Google Drive — mọi máy tính & Tivi tự động lấy về hiển thị ngay!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                audioEngine.playSfx('click');
                setTab('status');
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-extrabold cursor-pointer border transition-colors ${
                tab === 'status'
                  ? 'bg-sky-400 text-slate-950 border-sky-200'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-sky-400/60'
              }`}
            >
              Trạng Thái & Quét Ảnh ({stats.total})
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playSfx('click');
                setTab('guide');
              }}
              className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-extrabold cursor-pointer border transition-colors ${
                tab === 'guide'
                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                  : 'bg-slate-900 text-amber-200 border-amber-400/50 hover:border-amber-300'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Mã Apps Script & Tên File</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              aria-label="Đóng"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* TAB 1: SYNC STATUS & LIVE GALLERY */}
        {tab === 'status' ? (
          <div className="flex flex-1 flex-col gap-3 pt-3 min-h-0">
            {/* URL Bar + Scan Button */}
            <div className="rounded-xl bg-slate-950/75 border border-slate-700/80 p-3.5 space-y-2 shrink-0">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-200">
                  Link Apps Script Kho Ảnh/Âm Thanh (Để trống = tự dùng chung link Drive Kho Đề hiện tại)
                </span>
                {stats.total > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      driveAssetStore.clearAssets();
                      setFeedback({ type: 'ok', text: 'Đã xóa bộ nhớ đệm ảnh Drive (quay về đồ họa mặc định).' });
                    }}
                    className="flex items-center gap-1 text-rose-300 hover:text-rose-200 font-bold cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Xóa đệm ảnh</span>
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  value={dedicatedUrl}
                  onChange={(e) => setDedicatedUrl(e.target.value)}
                  placeholder={`Đang dùng chung: ${defaultDriveSyncUrl || 'https://script.google.com/macros/s/.../exec'}`}
                  className="flex-1 min-w-0 rounded-lg bg-slate-900 border border-slate-600 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
                <button
                  type="button"
                  disabled={syncing}
                  onClick={handleScanDriveAssets}
                  className="clip-angled-sm flex items-center gap-2 bg-emerald-400 hover:bg-emerald-300 px-4 py-2 text-xs xl:text-sm font-black text-slate-950 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} />
                  <span>{syncing ? 'Đang quét Drive...' : 'Lưu & Quét Ảnh Ngay'}</span>
                </button>
              </div>
              {feedback && (
                <div
                  className={`rounded-lg border px-3 py-2 text-xs font-bold ${
                    feedback.type === 'ok'
                      ? 'bg-emerald-950/70 border-emerald-400/60 text-emerald-200'
                      : 'bg-amber-950/70 border-amber-400/60 text-amber-200'
                  }`}
                >
                  {feedback.text}
                </div>
              )}
            </div>

            {/* 4 Counters */}
            <div className="grid grid-cols-4 gap-3 shrink-0">
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/40 px-4 py-2.5">
                <div className="text-[11px] font-bold text-emerald-300">Ảnh Quái Thú (12 + 12 Evo)</div>
                <div className="font-display text-2xl font-black text-white tabular-nums">
                  {stats.monsters} <span className="text-sm text-slate-400">/ 24</span>
                </div>
              </div>
              <div className="rounded-xl bg-sky-500/10 border border-sky-400/40 px-4 py-2.5">
                <div className="text-[11px] font-bold text-sky-300">Ảnh Nền Màn Chơi</div>
                <div className="font-display text-2xl font-black text-white tabular-nums">
                  {stats.backgrounds} <span className="text-sm text-slate-400">/ 8</span>
                </div>
              </div>
              <div className="rounded-xl bg-violet-500/10 border border-violet-400/40 px-4 py-2.5">
                <div className="text-[11px] font-bold text-violet-300">Giao Diện, Logo & Cut-In</div>
                <div className="font-display text-2xl font-black text-white tabular-nums">
                  {stats.ui} <span className="text-sm text-slate-400">/ 12</span>
                </div>
              </div>
              <div className="rounded-xl bg-amber-500/10 border border-amber-400/40 px-4 py-2.5">
                <div className="text-[11px] font-bold text-amber-300">Nhạc Nền & Hiệu Ứng</div>
                <div className="font-display text-2xl font-black text-white tabular-nums">
                  {stats.audio} <span className="text-sm text-slate-400">/ 22</span>
                </div>
              </div>
            </div>

            {/* Detected Files Grid */}
            <div className="flex-1 min-h-0 overflow-y-auto rounded-xl bg-slate-950/60 border border-slate-800 p-3">
              {allAssets.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center gap-3 px-6">
                  <ImageIcon className="h-10 w-10 text-slate-600" />
                  <div className="space-y-1 max-w-xl">
                    <p className="text-sm font-bold text-slate-200">
                      Chưa phát hiện ảnh hoặc âm thanh nào từ Google Drive.
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Bước 1: Mở tab <strong className="text-amber-300">"Mã Apps Script & Tên File"</strong> để sao chép đoạn mã Apps Script bản mới (quét cả CSV + Ảnh + Nhạc) dán vào Google Apps Script của bạn rồi Triển khai phiên bản mới.<br />
                      Bước 2: Bật chia sẻ thư mục Drive ở chế độ <strong className="text-emerald-300">"Bất kỳ ai có đường liên kết → Người xem"</strong> và thả ảnh vào Drive, sau đó bấm <strong>Lưu & Quét Ảnh Ngay</strong>!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.playSfx('click');
                      setTab('guide');
                    }}
                    className="clip-angled-sm bg-amber-400 hover:bg-amber-300 px-4 py-2 text-xs font-black text-slate-950 cursor-pointer"
                  >
                    Mở Hướng Dẫn & Lấy Mã Apps Script Ngay
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  {allAssets.map((asset) => {
                    const cat = driveAssetStore.getMatchedCategory(asset);
                    const meta = categoryLabel(cat);
                    const isAudio = cat === 'audio' || (asset.mimeType || '').startsWith('audio/');
                    const shouldCutout =
                      (cat === 'monster' || cat === 'ui') &&
                      !asset.fileName.toLowerCase().startsWith('cutin_');
                    return (
                      <div
                        key={asset.fileId || asset.fileName}
                        className="flex items-center gap-3 rounded-lg bg-slate-900/90 border border-slate-700/70 p-2.5"
                      >
                        {isAudio ? (
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 shrink-0">
                            <Music className="h-5 w-5" />
                          </div>
                        ) : (
                          <DriveThumb asset={asset} cutout={shouldCutout} />
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-xs font-extrabold text-white truncate" title={asset.fileName}>
                            {asset.fileName}
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${meta.cls}`}>
                              {meta.text}
                            </span>
                            {asset.folderPath && (
                              <span className="text-[10px] text-slate-400 truncate">/{asset.folderPath}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* TAB 2: NAMING CHEATSHEET + 1-CLICK APPS SCRIPT v2 */
          <div className="grid flex-1 grid-cols-12 gap-4 pt-3 min-h-0">
            {/* Left 5 cols: Exact Filenames Cheat Sheet */}
            <div className="col-span-5 flex flex-col gap-2.5 min-h-0 overflow-y-auto rounded-xl bg-slate-950/75 border border-slate-800 p-3.5">
              <div className="text-xs font-extrabold text-sky-300 uppercase tracking-wider">
                Quy ước đặt tên file trên Google Drive
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Hỗ trợ mọi đuôi <strong className="text-slate-200">.png, .jpg, .webp</strong> (không phân biệt chữ hoa/thường). Có thể thả thẳng vào thư mục Drive hoặc chia thành thư mục con <code className="text-sky-300">monsters/</code>, <code className="text-sky-300">backgrounds/</code>, <code className="text-sky-300">ui/</code>, <code className="text-sky-300">audio/</code>.
              </p>

              <div className="space-y-1.5">
                <div className="text-xs font-bold text-emerald-300">1. Ảnh 12 Tinh Linh (+ bản Tiến hóa thêm _evo)</div>
                <div className="grid grid-cols-2 gap-1 text-[11px] font-mono text-slate-200">
                  {MONSTERS.map((m) => (
                    <div key={m.id} className="rounded bg-slate-900/90 border border-slate-800 px-2 py-1 truncate">
                      <span className="text-emerald-300">{m.id}</span>.png
                      <span className="text-slate-500"> / _evo</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs font-bold text-sky-300">2. Ảnh Nền (8 cảnh)</div>
                <div className="rounded bg-slate-900/90 border border-slate-800 p-2 text-[11px] font-mono text-slate-300 leading-relaxed">
                  title_bg.jpg · world_map.jpg · bg_forest.jpg · bg_cyber.jpg · bg_glacier.jpg · bg_temple.jpg · bg_shop.jpg · bg_dex.jpg
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs font-bold text-violet-300">3. Ảnh Giao Diện & Vật Phẩm (6 ảnh)</div>
                <div className="rounded bg-slate-900/90 border border-slate-800 p-2 text-[11px] font-mono text-slate-300 leading-relaxed">
                  trainer_avatar.png · shop_npc.png · item_orb.png · item_fifty_fifty.png · item_time_crystal.png · item_stasis_net.png
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs font-bold text-amber-300">4. Nhạc nền & Hiệu ứng (.mp3)</div>
                <div className="rounded bg-slate-900/90 border border-slate-800 p-2 text-[11px] font-mono text-slate-300 leading-relaxed">
                  BGM: title, world_map, battle_forest, battle_cyber, battle_glacier, battle_temple, shop<br />
                  SFX: click, correct, throw, impact, shake, capture_success, fail, evolve, buy...
                </div>
              </div>
            </div>

            {/* Right 7 cols: 3 Steps + Copyable Apps Script v2 */}
            <div className="col-span-7 flex flex-col gap-2.5 min-h-0">
              <div className="rounded-xl bg-amber-500/10 border border-amber-400/50 p-3 text-xs text-amber-100 space-y-1 shrink-0">
                <div className="font-extrabold text-amber-300">3 Bước Bật Tự Động Lấy Ảnh Từ Google Drive:</div>
                <div>
                  <strong>1.</strong> Chuột phải vào thư mục Google Drive của bạn → <strong>Chia sẻ</strong> → chọn{' '}
                  <strong className="text-emerald-300">"Bất kỳ ai có đường liên kết" (Người xem)</strong>.
                </div>
                <div>
                  <strong>2.</strong> Mở dự án Apps Script hiện tại → bấm <strong>Sao chép mã bên dưới</strong> dán thay thế toàn bộ → bấm{' '}
                  <strong>Triển khai → Quản lý các bản triển khai → Biểu tượng bút sửa → Phiên bản mới → Triển khai</strong>.
                </div>
                <div>
                  <strong>3.</strong> Tải ảnh vào thư mục Drive rồi quay lại tab <strong>Trạng Thái & Quét Ảnh</strong> bấm <strong>Lưu & Quét Ảnh Ngay</strong>!
                </div>
              </div>

              <div className="flex items-center justify-between shrink-0">
                <span className="text-xs font-bold text-slate-300">
                  Mã Google Apps Script v2 (Quét cả Đề CSV + Ảnh + Âm thanh)
                </span>
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black cursor-pointer transition-colors ${
                    copied
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                  }`}
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Đã Sao Chép Mã!' : 'Sao Chép Mã Apps Script'}</span>
                </button>
              </div>

              <pre className="flex-1 min-h-0 overflow-auto rounded-xl bg-slate-950 border border-slate-700 p-3 text-[11px] font-mono text-emerald-200 leading-relaxed select-all">
                {APPS_SCRIPT_ALL_IN_ONE_TEMPLATE}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
