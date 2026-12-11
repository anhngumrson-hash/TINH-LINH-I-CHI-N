import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Image as ImageIcon,
  Music,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { MONSTERS } from '../../data/monsters';
import { REGIONS } from '../../data/regions';
import { audioEngine } from '../../services/audioEngine';
import {
  APPS_SCRIPT_ALL_IN_ONE_TEMPLATE,
  buildDriveImageUrls,
  driveAssetStore,
  MissingImageCategory,
  MissingImageItem,
  useDriveAssetsVersion,
} from '../../services/driveAssetStore';
import { fetchGoogleDriveAssets } from '../../services/googleDriveSync';
import { imagePreloader } from '../../services/imagePreloader';
import { useTransparentSprite } from '../../services/transparentSpriteCache';
import { DriveMediaAsset } from '../../types/game';

interface DriveAssetsModalProps {
  defaultDriveSyncUrl: string;
  onSyncCompleteToast?: (type: 'ok' | 'warn', text: string) => void;
  onClose: () => void;
}

const DriveThumb: React.FC<{ asset: DriveMediaAsset; cutout: boolean }> = ({ asset, cutout }) => {
  const urls = useMemo(
    () => buildDriveImageUrls(asset.fileId, asset.directUrl, 256),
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
  const [tab, setTab] = useState<'status' | 'missing' | 'guide'>('status');
  const [missingFilter, setMissingFilter] = useState<'all' | MissingImageCategory>('all');
  const [dedicatedUrl, setDedicatedUrl] = useState<string>(() =>
    driveAssetStore.getDedicatedAssetsUrl()
  );
  const [syncing, setSyncing] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'warn'; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedMissingCount, setCopiedMissingCount] = useState<number | null>(null);

  const stats = useMemo(() => {
    void version;
    return driveAssetStore.getStats();
  }, [version]);

  const allAssets = useMemo(() => {
    void version;
    return driveAssetStore.getAllAssets();
  }, [version]);

  const missingAudit = useMemo(() => {
    void version;
    return driveAssetStore.getMissingImageAudit();
  }, [version]);

  const visibleMissingItems = useMemo<MissingImageItem[]>(() => {
    if (missingFilter === 'all') return missingAudit.items;
    return missingAudit.byCategory[missingFilter];
  }, [missingAudit, missingFilter]);

  const missingMonstersByRegion = useMemo(() => {
    return REGIONS.map((region) => ({
      region,
      items: missingAudit.byCategory.monsters.filter((item) => item.regionId === region.id),
    })).filter((group) => group.items.length > 0);
  }, [missingAudit]);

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

  const handleCopyMissingList = async () => {
    if (visibleMissingItems.length === 0) return;
    audioEngine.playSfx('click');
    const content = visibleMissingItems.map((item) => item.fileName).join('\n');
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMissingCount(visibleMissingItems.length);
      window.setTimeout(() => setCopiedMissingCount(null), 2200);
    } catch {
      setFeedback({
        type: 'warn',
        text: 'Không tự sao chép được danh sách file thiếu. Hãy kiểm tra quyền clipboard của trình duyệt.',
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
              className={`rounded-lg px-3 py-2 text-xs font-extrabold whitespace-nowrap cursor-pointer border transition-colors tabular-nums ${
                tab === 'status'
                  ? 'bg-sky-400 text-slate-950 border-sky-200'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-sky-400/60'
              }`}
            >
              Trạng Thái ({stats.total})
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playSfx('click');
                setTab('missing');
              }}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold whitespace-nowrap cursor-pointer border transition-colors tabular-nums ${
                tab === 'missing'
                  ? missingAudit.totalMissing === 0
                    ? 'bg-emerald-400 text-slate-950 border-emerald-200'
                    : 'bg-amber-400 text-slate-950 border-amber-200'
                  : missingAudit.totalMissing === 0
                    ? 'bg-slate-900 text-emerald-300 border-emerald-500/50 hover:border-emerald-300'
                    : 'bg-slate-900 text-amber-200 border-amber-400/50 hover:border-amber-300'
              }`}
            >
              {missingAudit.totalMissing === 0 ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>Ảnh Còn Thiếu ({missingAudit.totalMissing})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playSfx('click');
                setTab('guide');
              }}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold whitespace-nowrap cursor-pointer border transition-colors ${
                tab === 'guide'
                  ? 'bg-violet-400 text-slate-950 border-violet-200'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-violet-400/60'
              }`}
            >
              <Code2 className="h-3.5 w-3.5 shrink-0" />
              <span>Apps Script & Tên File</span>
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
                      imagePreloader.resetSchedule();
                      driveAssetStore.clearAssets();
                      setFeedback({
                        type: 'ok',
                        text: 'Đã xóa bộ nhớ đệm ảnh Drive & IndexedDB (quay về đồ họa mặc định).',
                      });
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
                <div className="text-[11px] font-bold text-emerald-300">
                  Ảnh Tinh Linh ({MONSTERS.length} loài × 2)
                </div>
                <div className="font-display text-2xl font-black text-white tabular-nums">
                  {stats.monsters}{' '}
                  <span className="text-sm text-slate-400">/ {stats.expectedMonsters}</span>
                </div>
              </div>
              <div className="rounded-xl bg-sky-500/10 border border-sky-400/40 px-4 py-2.5">
                <div className="text-[11px] font-bold text-sky-300">Ảnh Bản Đồ & Nền</div>
                <div className="font-display text-2xl font-black text-white tabular-nums">
                  {stats.backgrounds}{' '}
                  <span className="text-sm text-slate-400">/ {stats.expectedBackgrounds}</span>
                </div>
              </div>
              <div className="rounded-xl bg-violet-500/10 border border-violet-400/40 px-4 py-2.5">
                <div className="text-[11px] font-bold text-violet-300">
                  Giao Diện, Linh Vật & Cut-In
                </div>
                <div className="font-display text-2xl font-black text-white tabular-nums">
                  {stats.ui} <span className="text-sm text-slate-400">/ {stats.expectedUi}</span>
                </div>
              </div>
              <div className="rounded-xl bg-amber-500/10 border border-amber-400/40 px-4 py-2.5">
                <div className="text-[11px] font-bold text-amber-300">Nhạc Nền & Hiệu Ứng</div>
                <div className="font-display text-2xl font-black text-white tabular-nums">
                  {stats.audio}{' '}
                  <span className="text-sm text-slate-400">/ {stats.expectedAudio}</span>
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
        ) : tab === 'missing' ? (
          /* TAB 2: MISSING IMAGES QUICK AUDIT */
          <div className="flex flex-1 flex-col gap-3 pt-3 min-h-0">
            {/* Single-row Filter + Action Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-950/75 border border-slate-700/80 px-3.5 py-2.5 shrink-0">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Tất cả', count: missingAudit.totalMissing },
                    {
                      id: 'monsters',
                      label: 'Tinh Linh',
                      count: missingAudit.byCategory.monsters.length,
                    },
                    {
                      id: 'backgrounds',
                      label: 'Bản Đồ & Nền',
                      count: missingAudit.byCategory.backgrounds.length,
                    },
                    {
                      id: 'mascots',
                      label: 'Linh Vật',
                      count: missingAudit.byCategory.mascots.length,
                    },
                    {
                      id: 'ui',
                      label: 'UI & Cut-In',
                      count: missingAudit.byCategory.ui.length,
                    },
                  ] as Array<{
                    id: 'all' | MissingImageCategory;
                    label: string;
                    count: number;
                  }>
                ).map((filterItem) => {
                  const active = missingFilter === filterItem.id;
                  return (
                    <button
                      key={filterItem.id}
                      type="button"
                      onClick={() => {
                        audioEngine.playSfx('click');
                        setMissingFilter(filterItem.id);
                      }}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer border transition-colors tabular-nums ${
                        active
                          ? 'bg-amber-400 text-slate-950 border-amber-200'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-amber-400/50'
                      }`}
                    >
                      {filterItem.label} ({filterItem.count})
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={visibleMissingItems.length === 0}
                  onClick={handleCopyMissingList}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black whitespace-nowrap cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed tabular-nums ${
                    copiedMissingCount !== null
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                  }`}
                >
                  {copiedMissingCount !== null ? (
                    <Check className="h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 shrink-0" />
                  )}
                  <span>
                    {copiedMissingCount !== null
                      ? `Đã sao chép (${copiedMissingCount})`
                      : 'Sao chép danh sách thiếu'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={syncing}
                  onClick={handleScanDriveAssets}
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 px-3 py-1.5 text-xs font-black text-slate-950 whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 shrink-0 ${syncing ? 'animate-spin' : ''}`} />
                  <span>{syncing ? 'Đang quét...' : 'Quét lại Drive'}</span>
                </button>
              </div>
            </div>

            {feedback && (
              <div
                className={`rounded-lg border px-3.5 py-2 text-xs font-bold shrink-0 ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-950/70 border-emerald-400/60 text-emerald-200'
                    : 'bg-amber-950/70 border-amber-400/60 text-amber-200'
                }`}
              >
                {feedback.text}
              </div>
            )}

            {allAssets.length === 0 && !feedback && (
              <div className="flex items-center justify-between gap-3 rounded-lg bg-amber-950/50 border border-amber-400/40 px-3.5 py-2 text-xs text-amber-200 shrink-0">
                <span>
                  Chưa có dữ liệu quét từ Google Drive — danh sách bên dưới hiển thị toàn bộ{' '}
                  <strong className="tabular-nums">{missingAudit.totalExpected}</strong> file chuẩn. Bấm{' '}
                  <strong>Quét lại Drive</strong> để đối chiếu thư mục thực tế.
                </span>
              </div>
            )}

            {/* Missing Filenames Scroll Container */}
            <div className="flex-1 min-h-0 overflow-y-auto rounded-xl bg-slate-950/65 border border-slate-800 p-3.5 space-y-4">
              {visibleMissingItems.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center gap-3 px-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 border border-emerald-400/50 text-emerald-300">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div className="space-y-1 max-w-md">
                    <p className="font-display text-base font-black text-emerald-200">
                      {missingAudit.totalMissing === 0
                        ? 'Kho Google Drive đã đủ 100% ảnh!'
                        : 'Nhóm này đã đủ 100% ảnh trên Google Drive!'}
                    </p>
                    <p className="text-xs text-slate-400 tabular-nums">
                      Đã khớp {missingAudit.totalPresent} / {missingAudit.totalExpected} file ảnh chuẩn.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {/* 1. Missing Monsters grouped by 6 Regions */}
                  {(missingFilter === 'all' || missingFilter === 'monsters') &&
                    missingMonstersByRegion.length > 0 && (
                      <section className="space-y-3">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                          <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-300 tabular-nums">
                            1. Tinh Linh Còn Thiếu ({missingAudit.byCategory.monsters.length} file)
                          </h4>
                          <span className="text-[11px] text-slate-400">
                            Hỗ trợ .png / .jpg / .webp · 12 loài cũ khớp cả mã vùng (forest_01...)
                          </span>
                        </div>

                        <div className="space-y-3">
                          {missingMonstersByRegion.map(({ region, items }) => (
                            <div key={region.id} className="space-y-1.5">
                              <div className="flex items-center justify-between text-xs">
                                <span
                                  className="font-extrabold"
                                  style={{ color: region.secondaryColor }}
                                >
                                  {region.name} ({region.elementLabel})
                                </span>
                                <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                                  Thiếu {items.length} file
                                </span>
                              </div>
                              <div className="grid grid-cols-2 lg:grid-cols-3 gap-1.5">
                                {items.map((item) => (
                                  <div
                                    key={item.fileName}
                                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 min-w-0"
                                  >
                                    <code className="text-xs font-mono font-bold text-amber-200 truncate">
                                      {item.fileName}
                                    </code>
                                    <span
                                      className="text-[11px] text-slate-400 truncate text-right"
                                      title={item.label}
                                    >
                                      {item.label}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                  {/* 2. Missing Backgrounds & Region Maps */}
                  {(missingFilter === 'all' || missingFilter === 'backgrounds') &&
                    missingAudit.byCategory.backgrounds.length > 0 && (
                      <section className="space-y-2">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                          <h4 className="text-xs font-extrabold uppercase tracking-wider text-sky-300 tabular-nums">
                            2. Ảnh Bản Đồ & Nền Sân Khấu ({missingAudit.byCategory.backgrounds.length}{' '}
                            file)
                          </h4>
                          <span className="text-[11px] text-slate-400">
                            6 vùng đất đã tích hợp ảnh Anime mặc định trong ứng dụng
                          </span>
                        </div>
                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-1.5">
                          {missingAudit.byCategory.backgrounds.map((item) => (
                            <div
                              key={item.fileName}
                              className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 min-w-0"
                            >
                              <div className="min-w-0">
                                <code className="block text-xs font-mono font-bold text-sky-200 truncate">
                                  {item.fileName}
                                </code>
                                <span className="block text-[11px] text-slate-400 truncate">
                                  {item.label}
                                </span>
                              </div>
                              {item.hasBuiltInDefault && (
                                <span className="text-[10px] font-bold text-emerald-400 whitespace-nowrap shrink-0">
                                  Có ảnh sẵn
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                  {/* 3. Missing Team Mascots */}
                  {(missingFilter === 'all' || missingFilter === 'mascots') &&
                    missingAudit.byCategory.mascots.length > 0 && (
                      <section className="space-y-2">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                          <h4 className="text-xs font-extrabold uppercase tracking-wider text-rose-300 tabular-nums">
                            3. Linh Vật Chia Đội ({missingAudit.byCategory.mascots.length} file)
                          </h4>
                        </div>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-1.5">
                          {missingAudit.byCategory.mascots.map((item) => (
                            <div
                              key={item.fileName}
                              className="rounded-lg bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 min-w-0"
                            >
                              <code className="block text-xs font-mono font-bold text-rose-200 truncate">
                                {item.fileName}
                              </code>
                              <span className="block text-[11px] text-slate-400 truncate">
                                {item.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}

                  {/* 4. Missing UI, Items & Boss Cut-In */}
                  {(missingFilter === 'all' || missingFilter === 'ui') &&
                    missingAudit.byCategory.ui.length > 0 && (
                      <section className="space-y-2">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                          <h4 className="text-xs font-extrabold uppercase tracking-wider text-violet-300 tabular-nums">
                            4. Giao Diện, Vật Phẩm & Boss Cut-In ({missingAudit.byCategory.ui.length}{' '}
                            file)
                          </h4>
                        </div>
                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-1.5">
                          {missingAudit.byCategory.ui.map((item) => (
                            <div
                              key={item.fileName}
                              className="flex items-center justify-between gap-2 rounded-lg bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 min-w-0"
                            >
                              <code className="text-xs font-mono font-bold text-violet-200 truncate">
                                {item.fileName}
                              </code>
                              <span
                                className="text-[11px] text-slate-400 truncate text-right"
                                title={item.label}
                              >
                                {item.label}
                              </span>
                            </div>
                          ))}
                        </div>
                      </section>
                    )}
                </>
              )}
            </div>
          </div>
        ) : (
          /* TAB 3: NAMING CHEATSHEET + 1-CLICK APPS SCRIPT v2 */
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
                <div className="text-xs font-bold text-emerald-300">
                  1. Ảnh {MONSTERS.length} Tinh Linh (+ bản Tiến hóa thêm _evo)
                </div>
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
                <div className="text-xs font-bold text-sky-300">2. Ảnh 6 Bản Đồ & Nền Sân Khấu</div>
                <div className="rounded bg-slate-900/90 border border-slate-800 p-2 text-[11px] font-mono text-slate-300 leading-relaxed">
                  map_forest.png · map_city.png · map_snow.png · map_cosmos.png · map_volcano.png · map_ocean.png · title_bg.jpg · world_map.jpg · bg_shop.jpg · bg_dex.jpg
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs font-bold text-violet-300">
                  3. Linh Vật Đội, Vật Phẩm & Boss Cut-In
                </div>
                <div className="rounded bg-slate-900/90 border border-slate-800 p-2 text-[11px] font-mono text-slate-300 leading-relaxed">
                  mascot_dragon.png · mascot_phoenix.png · mascot_tiger.png · mascot_fox.png · trainer_avatar.png · shop_npc.png · logo_game.png · orb_ultra.png · item_orb.png · item_pokeball_basic.png · item_pokeball_great.png · item_pokeball_master.png · item_fifty_fifty.png · item_time_crystal.png · item_time_freeze.png · item_hint_lens.png · item_combo_shield.png · item_double_score.png · item_stasis_net.png · cutin_boss_forest.png · cutin_boss_tech.png · cutin_boss_ice.png · cutin_boss_cosmos.png · cutin_boss_volcano.png · cutin_boss_ocean.png
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-xs font-bold text-amber-300">4. Nhạc nền & Hiệu ứng (.mp3)</div>
                <div className="rounded bg-slate-900/90 border border-slate-800 p-2 text-[11px] font-mono text-slate-300 leading-relaxed">
                  BGM: title, world_map, battle_forest, battle_cyber, battle_glacier, battle_temple, battle_volcano, battle_ocean, shop<br />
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
