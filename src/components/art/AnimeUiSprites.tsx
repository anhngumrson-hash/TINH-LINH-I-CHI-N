import React, { useMemo } from 'react';
import { driveAssetStore, UiAssetKey, useDriveAssetsVersion } from '../../services/driveAssetStore';
import { useTransparentSprite } from '../../services/transparentSpriteCache';
import { ShopItemId } from '../../types/game';

function useUiAssetSrc(uiKey: UiAssetKey, size: 'icon' | 'portrait' = 'icon') {
  const version = useDriveAssetsVersion();
  const candidates = useMemo(() => {
    void version;
    return driveAssetStore.getUiCandidates(uiKey, size);
  }, [size, uiKey, version]);

  const { src, status, handleError } = useTransparentSprite(candidates, {
    removeInteriorPureWhite: false,
    autoTrim: true,
  });

  return { src, status, onError: handleError };
}

const UiLoadingAura: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-10 h-10',
  color = '#38bdf8',
}) => (
  <div className={`relative inline-flex items-center justify-center ${className}`} aria-hidden="true">
    <div
      className="h-[64%] w-[64%] rounded-full border-2 border-dashed opacity-70 animate-spin"
      style={{ borderColor: color, animationDuration: '2.8s' }}
    />
    <div
      className="absolute h-[26%] w-[26%] rounded-full opacity-80 animate-pulse"
      style={{ backgroundColor: color, boxShadow: `0 0 12px ${color}` }}
    />
  </div>
);

interface CaptureOrbProps {
  className?: string;
  glowing?: boolean;
  cracked?: boolean;
  locked?: boolean;
  orbTier?: 'basic' | 'great' | 'master';
}

export const CaptureOrbSprite: React.FC<CaptureOrbProps> = ({
  className = 'w-20 h-20',
  glowing = false,
  cracked = false,
  locked = false,
  orbTier = 'basic',
}) => {
  const version = useDriveAssetsVersion();
  const preferUltra = glowing || locked;
  const candidates = useMemo(() => {
    void version;
    if (orbTier === 'master') {
      return [
        ...driveAssetStore.getUiCandidates('pokeballMaster', 'icon'),
        ...driveAssetStore.getSpecialCandidates('orb_ultra', 'icon'),
        ...driveAssetStore.getUiCandidates('captureOrb', 'icon'),
      ];
    }
    if (orbTier === 'great') {
      return [
        ...driveAssetStore.getUiCandidates('pokeballGreat', 'icon'),
        ...driveAssetStore.getUiCandidates('captureOrb', 'icon'),
      ];
    }
    return preferUltra
      ? [
          ...driveAssetStore.getSpecialCandidates('orb_ultra', 'icon'),
          ...driveAssetStore.getUiCandidates('pokeballBasic', 'icon'),
          ...driveAssetStore.getUiCandidates('captureOrb', 'icon'),
        ]
      : [
          ...driveAssetStore.getUiCandidates('pokeballBasic', 'icon'),
          ...driveAssetStore.getUiCandidates('captureOrb', 'icon'),
        ];
  }, [orbTier, preferUltra, version]);

  const { src, status, handleError } = useTransparentSprite(candidates, {
    removeInteriorPureWhite: false,
    autoTrim: true,
  });

  if (!cracked && status === 'ready' && src) {
    return (
      <img
        src={src}
        alt={orbTier === 'master' ? 'Cầu Huyền Thoại' : orbTier === 'great' ? 'Cầu Siêu Cấp' : 'Cầu Thu Phục'}
        referrerPolicy="no-referrer"
        decoding="async"
        onError={handleError}
        className={`${className} object-contain ${
          locked
            ? 'drop-shadow-[0_0_20px_rgba(52,211,153,0.95)]'
            : orbTier === 'master'
              ? 'drop-shadow-[0_0_18px_rgba(192,132,252,0.95)]'
              : orbTier === 'great'
                ? 'drop-shadow-[0_0_16px_rgba(250,204,21,0.9)]'
                : glowing
                  ? 'drop-shadow-[0_0_16px_rgba(56,189,248,0.85)]'
                  : ''
        }`}
      />
    );
  }

  if (!cracked && status === 'loading') {
    const auraColor =
      locked ? '#34d399' : orbTier === 'master' ? '#c084fc' : orbTier === 'great' ? '#facc15' : '#38bdf8';
    return <UiLoadingAura className={className} color={auraColor} />;
  }

  const gradId = `orbTop_${orbTier}_${locked ? 'locked' : 'std'}`;
  const topLight =
    locked ? '#6ee7b7' : orbTier === 'master' ? '#e879f9' : orbTier === 'great' ? '#fde047' : '#38bdf8';
  const topMid =
    locked ? '#059669' : orbTier === 'master' ? '#7c3aed' : orbTier === 'great' ? '#ea580c' : '#1d4ed8';
  const bandAccent =
    locked ? '#34d399' : orbTier === 'master' ? '#f0abfc' : orbTier === 'great' ? '#facc15' : '#38bdf8';

  return (
    <svg viewBox="0 0 120 120" className={className} aria-label="Cầu Thu Phục">
      <defs>
        <radialGradient id={gradId} cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor={topLight} />
          <stop offset="60%" stopColor={topMid} />
          <stop offset="100%" stopColor="#0f172a" />
        </radialGradient>
        <radialGradient id={`orbBottom_${orbTier}`} cx="50%" cy="75%" r="65%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="75%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </radialGradient>
        <filter id={`orbGlow_${orbTier}`}>
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {(glowing || locked || orbTier !== 'basic') && (
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke={bandAccent}
          strokeWidth="4"
          opacity="0.72"
          filter={`url(#orbGlow_${orbTier})`}
        />
      )}

      <path d="M12 60 A48 48 0 0 1 108 60 Z" fill={`url(#${gradId})`} stroke="#090d1a" strokeWidth="4" />
      <path d="M12 60 A48 48 0 0 0 108 60 Z" fill={`url(#orbBottom_${orbTier})`} stroke="#090d1a" strokeWidth="4" />
      {/* Great Orb Wing Stripes */}
      {orbTier === 'great' && (
        <>
          <path d="M24 34 L44 48 L36 54 L18 44 Z" fill="#fef08a" stroke="#7c2d12" strokeWidth="1.8" />
          <path d="M96 34 L76 48 L84 54 L102 44 Z" fill="#fef08a" stroke="#7c2d12" strokeWidth="1.8" />
        </>
      )}
      {/* Master Orb Imperial M Crest & Gems */}
      {orbTier === 'master' && (
        <>
          <circle cx="32" cy="36" r="8" fill="#f472b6" stroke="#fdf4ff" strokeWidth="2" />
          <circle cx="88" cy="36" r="8" fill="#f472b6" stroke="#fdf4ff" strokeWidth="2" />
          <path d="M46 42 L52 24 L60 36 L68 24 L74 42" fill="none" stroke="#fde047" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      <ellipse cx="42" cy="36" rx="14" ry="8" fill="#ffffff" opacity="0.4" transform="rotate(-24 42 36)" />
      <rect x="11" y="54" width="98" height="12" fill="#0f172a" />
      <line x1="16" y1="60" x2="104" y2="60" stroke={bandAccent} strokeWidth="2.8" opacity="0.9" />
      <circle cx="60" cy="60" r="16" fill="#0f172a" stroke="#e2e8f0" strokeWidth="3" />
      <circle
        cx="60"
        cy="60"
        r="9"
        fill={cracked ? '#ef4444' : locked ? '#34d399' : orbTier === 'master' ? '#fde047' : orbTier === 'great' ? '#facc15' : glowing ? '#fde047' : '#38bdf8'}
        filter={glowing || cracked || locked || orbTier !== 'basic' ? `url(#orbGlow_${orbTier})` : undefined}
      />

      {cracked && (
        <g stroke="#fb7185" strokeWidth="3.5" fill="none" strokeLinecap="round" filter={`url(#orbGlow_${orbTier})`}>
          <path d="M48 48 L34 28 L22 36" />
          <path d="M72 48 L88 26 L98 38" />
          <path d="M52 72 L38 92 L26 84" />
          <path d="M68 72 L84 94" />
        </g>
      )}
    </svg>
  );
};

export const TrainerAvatarSprite: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => {
  const { src, status, onError } = useUiAssetSrc('trainerAvatar', 'icon');

  if (status === 'ready' && src) {
    return (
      <img
        src={src}
        alt="Huấn luyện viên"
        referrerPolicy="no-referrer"
        decoding="async"
        onError={onError}
        className={`${className} rounded-lg object-contain`}
      />
    );
  }

  if (status === 'loading') {
    return <UiLoadingAura className={className} color="#38bdf8" />;
  }

  return (
    <svg viewBox="0 0 96 96" className={className} aria-label="Huấn luyện viên">
      <defs>
        <linearGradient id="trBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e3a8a" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
      </defs>
      <rect width="96" height="96" rx="14" fill="url(#trBg)" />
      {/* Jacket Shoulders */}
      <path d="M16 96 Q20 68 48 68 Q76 68 80 96 Z" fill="#0ea5e9" />
      <path d="M36 68 L48 86 L60 68 Z" fill="#0f172a" />
      {/* Face */}
      <circle cx="48" cy="46" r="20" fill="#fde6d2" />
      {/* Anime Hair */}
      <path d="M26 42 Q28 18 50 18 Q72 18 72 44 L64 34 L54 40 L46 32 L34 40 Z" fill="#0f172a" />
      {/* Visor Cap */}
      <path d="M24 32 Q48 16 74 30 L78 36 Q48 28 24 36 Z" fill="#f97316" />
      {/* Eyes */}
      <ellipse cx="40" cy="48" rx="3.2" ry="4" fill="#0f172a" />
      <ellipse cx="56" cy="48" rx="3.2" ry="4" fill="#0f172a" />
      <circle cx="39" cy="46.5" r="1.2" fill="#ffffff" />
      <circle cx="55" cy="46.5" r="1.2" fill="#ffffff" />
      {/* Smile */}
      <path d="M43 57 Q48 61 53 57" fill="none" stroke="#9a3412" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
};

export const ShopNpcPortrait: React.FC<{ mood: 'idle' | 'happy' | 'poor'; className?: string }> = ({
  mood,
  className = 'w-56 h-72',
}) => {
  const { src, status, onError } = useUiAssetSrc('shopNpc', 'portrait');

  if (status === 'ready' && src) {
    return (
      <img
        src={src}
        alt="Chủ tiệm Tinh Linh Hana"
        referrerPolicy="no-referrer"
        decoding="async"
        onError={onError}
        className={`${className} object-contain`}
      />
    );
  }

  if (status === 'loading') {
    return <UiLoadingAura className={className} color="#c084fc" />;
  }

  return (
    <svg viewBox="0 0 240 300" className={className} aria-label="Chủ tiệm Tinh Linh Hana">
      <defs>
        <linearGradient id="npcCoat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>
        <linearGradient id="npcHair" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f472b6" />
          <stop offset="100%" stopColor="#9333ea" />
        </linearGradient>
      </defs>
      {/* Back Hair */}
      <path d="M56 120 Q50 220 34 280 L206 280 Q190 220 184 120 Z" fill="url(#npcHair)" />
      {/* Outfit / Alchemy Apron */}
      <path d="M46 300 Q54 206 120 198 Q186 206 194 300 Z" fill="url(#npcCoat)" stroke="#1e1b4b" strokeWidth="4" />
      <polygon points="94,202 120,254 146,202" fill="#f8fafc" />
      <polygon points="120,224 132,238 120,252 108,238" fill="#facc15" />
      {/* Neck & Face */}
      <rect x="108" y="176" width="24" height="28" rx="8" fill="#fde4cf" />
      <path d="M72 114 Q72 64 120 64 Q168 64 168 114 Q168 176 120 184 Q72 176 72 114 Z" fill="#fde4cf" stroke="#7c2d12" strokeWidth="2.5" />
      {/* Bangs */}
      <path
        d="M64 118 Q64 48 120 46 Q176 48 176 118 L158 84 L142 108 L124 80 L102 110 L84 86 Z"
        fill="url(#npcHair)"
        stroke="#4c1d95"
        strokeWidth="3"
      />
      {/* Star Hairpin */}
      <polygon points="156,74 160,84 170,84 162,90 165,100 156,94 147,100 150,90 142,84 152,84" fill="#fde047" />
      {/* Anime Eyes */}
      {mood === 'happy' ? (
        <g stroke="#3b0764" strokeWidth="4" fill="none" strokeLinecap="round">
          <path d="M88 128 Q98 116 108 128" />
          <path d="M132 128 Q142 116 152 128" />
        </g>
      ) : (
        <g>
          <ellipse cx="98" cy="128" rx="10" ry="12" fill="#1e1b4b" />
          <ellipse cx="98" cy="130" rx="7" ry="8" fill="#38bdf8" />
          <circle cx="95" cy="124" r="3" fill="#ffffff" />
          <ellipse cx="142" cy="128" rx="10" ry="12" fill="#1e1b4b" />
          <ellipse cx="142" cy="130" rx="7" ry="8" fill="#38bdf8" />
          <circle cx="139" cy="124" r="3" fill="#ffffff" />
        </g>
      )}
      {/* Blush */}
      <ellipse cx="84" cy="144" rx="8" ry="4" fill="#fb7185" opacity="0.45" />
      <ellipse cx="156" cy="144" rx="8" ry="4" fill="#fb7185" opacity="0.45" />
      {/* Mouth */}
      {mood === 'poor' ? (
        <circle cx="120" cy="156" r="5" fill="#9a3412" />
      ) : (
        <path
          d={mood === 'happy' ? 'M108 152 Q120 166 132 152' : 'M112 154 Q120 160 128 154'}
          fill="none"
          stroke="#9a3412"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
};

export const ItemSprite: React.FC<{ itemId: ShopItemId; className?: string }> = ({
  itemId,
  className = 'w-10 h-10',
}) => {
  const version = useDriveAssetsVersion();
  const candidates = useMemo(() => {
    void version;
    switch (itemId) {
      case 'orb':
        return [
          ...driveAssetStore.getUiCandidates('pokeballBasic', 'icon'),
          ...driveAssetStore.getUiCandidates('captureOrb', 'icon'),
        ];
      case 'great_orb':
        return driveAssetStore.getUiCandidates('pokeballGreat', 'icon');
      case 'master_orb':
        return [
          ...driveAssetStore.getUiCandidates('pokeballMaster', 'icon'),
          ...driveAssetStore.getSpecialCandidates('orb_ultra', 'icon'),
        ];
      case 'fifty_fifty':
        return driveAssetStore.getUiCandidates('itemFiftyFifty', 'icon');
      case 'time_crystal':
        return [
          ...driveAssetStore.getUiCandidates('itemTimeFreeze', 'icon'),
          ...driveAssetStore.getUiCandidates('itemTimeCrystal', 'icon'),
        ];
      case 'hint_lens':
        return driveAssetStore.getUiCandidates('itemHintLens', 'icon');
      case 'combo_shield':
        return driveAssetStore.getUiCandidates('itemComboShield', 'icon');
      case 'double_score':
        return driveAssetStore.getUiCandidates('itemDoubleScore', 'icon');
      case 'evolution_stone':
        return [];
      case 'stasis_net':
      default:
        return driveAssetStore.getUiCandidates('itemStasisNet', 'icon');
    }
  }, [itemId, version]);

  const { src, status, handleError } = useTransparentSprite(candidates, {
    removeInteriorPureWhite: false,
    autoTrim: true,
  });

  if (status === 'ready' && src) {
    return (
      <img
        src={src}
        alt={itemId}
        referrerPolicy="no-referrer"
        decoding="async"
        onError={handleError}
        className={`${className} object-contain`}
      />
    );
  }

  if (status === 'loading') {
    const auraColor =
      itemId === 'master_orb'
        ? '#c084fc'
        : itemId === 'great_orb' || itemId === 'fifty_fifty' || itemId === 'double_score'
          ? '#facc15'
          : itemId === 'combo_shield' || itemId === 'stasis_net'
            ? '#34d399'
            : '#38bdf8';
    return <UiLoadingAura className={className} color={auraColor} />;
  }

  if (itemId === 'orb') {
    return <CaptureOrbSprite className={className} orbTier="basic" />;
  }
  if (itemId === 'great_orb') {
    return <CaptureOrbSprite className={className} orbTier="great" />;
  }
  if (itemId === 'master_orb') {
    return <CaptureOrbSprite className={className} orbTier="master" />;
  }

  if (itemId === 'fifty_fifty') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-label="Trợ Giúp 50/50">
        <circle cx="32" cy="32" r="24" fill="#1e1b4b" stroke="#f59e0b" strokeWidth="3.5" />
        <path d="M12 52 L52 12" stroke="#fde047" strokeWidth="5" strokeLinecap="round" />
        <text x="16" y="29" fill="#fde047" fontSize="13" fontWeight="900" fontFamily="Montserrat, sans-serif">
          50
        </text>
        <text x="33" y="47" fill="#38bdf8" fontSize="13" fontWeight="900" fontFamily="Montserrat, sans-serif">
          50
        </text>
      </svg>
    );
  }

  if (itemId === 'time_crystal') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-label="Đồng Hồ Ngưng Đọng">
        <circle cx="32" cy="34" r="22" fill="#0c4a6e" stroke="#7dd3fc" strokeWidth="3.5" />
        <rect x="26" y="6" width="12" height="6" rx="2" fill="#bae6fd" />
        <line x1="32" y1="12" x2="32" y2="16" stroke="#bae6fd" strokeWidth="3" />
        <circle cx="32" cy="34" r="15" fill="#0284c7" opacity="0.85" />
        <path d="M32 23 V34 L41 39" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="48" cy="18" r="5" fill="#e0f2fe" />
      </svg>
    );
  }

  if (itemId === 'hint_lens') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-label="Lăng Kính Gợi Ý">
        <circle cx="28" cy="28" r="18" fill="#312e81" stroke="#fde047" strokeWidth="4" />
        <circle cx="28" cy="28" r="12" fill="#38bdf8" opacity="0.45" />
        <path d="M22 23 Q26 18 32 20" fill="none" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" />
        <line x1="41" y1="41" x2="56" y2="56" stroke="#f59e0b" strokeWidth="6" strokeLinecap="round" />
        <polygon points="28,17 30,24 37,26 30,28 28,35 26,28 19,26 26,24" fill="#fef08a" />
      </svg>
    );
  }

  if (itemId === 'combo_shield') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-label="Khiên Bảo Vệ Combo">
        <path
          d="M32 7 L54 16 V32 C54 45 44 54 32 58 C20 54 10 45 10 32 V16 Z"
          fill="#065f46"
          stroke="#34d399"
          strokeWidth="3.5"
        />
        <path
          d="M32 14 L47 20 V31 C47 41 40 47 32 51 C24 47 17 41 17 31 V20 Z"
          fill="#10b981"
          opacity="0.7"
        />
        <path d="M34 20 L24 34 H32 L30 45 L41 30 H33 Z" fill="#fef08a" />
      </svg>
    );
  }

  if (itemId === 'double_score') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-label="Bùa Nhân Đôi Điểm">
        <polygon
          points="32,5 56,22 47,56 17,56 8,22"
          fill="#7c2d12"
          stroke="#facc15"
          strokeWidth="3.5"
        />
        <polygon points="32,12 49,25 42,50 22,50 15,25" fill="#ea580c" opacity="0.85" />
        <text
          x="32"
          y="41"
          textAnchor="middle"
          fill="#fef08a"
          fontSize="20"
          fontWeight="900"
          fontFamily="Montserrat, sans-serif"
        >
          ×2
        </text>
      </svg>
    );
  }

  if (itemId === 'evolution_stone') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-label="Đá Tiến Hóa">
        <defs>
          <linearGradient id="evoStoneBody" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="45%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#c026d3" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="25" fill="#4a044e" opacity="0.55" />
        <polygon
          points="32,5 52,22 45,56 19,56 12,22"
          fill="url(#evoStoneBody)"
          stroke="#fef9c3"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <polygon points="32,12 44,24 32,48 20,24" fill="#ffffff" opacity="0.35" />
        <polygon points="32,18 35,28 45,31 35,34 32,44 29,34 19,31 29,28" fill="#ffffff" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" className={className} aria-label="Lưới Giữ Chân">
      <circle cx="32" cy="32" r="24" fill="#064e3b" stroke="#34d399" strokeWidth="3" strokeDasharray="8 4" />
      <path d="M16 32 H48 M32 16 V48 M20 20 L44 44 M44 20 L20 44" stroke="#6ee7b7" strokeWidth="2.5" opacity="0.9" />
      <circle cx="32" cy="32" r="8" fill="#10b981" stroke="#ffffff" strokeWidth="2.5" />
    </svg>
  );
};
