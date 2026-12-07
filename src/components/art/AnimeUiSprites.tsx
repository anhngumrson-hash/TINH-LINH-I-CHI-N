import React, { useMemo } from 'react';
import { driveAssetStore, UiAssetKey, useDriveAssetsVersion } from '../../services/driveAssetStore';
import { useTransparentSprite } from '../../services/transparentSpriteCache';
import { ShopItemId } from '../../types/game';

function useUiAssetSrc(uiKey: UiAssetKey) {
  const version = useDriveAssetsVersion();
  const candidates = useMemo(() => {
    void version;
    return driveAssetStore.getUiCandidates(uiKey);
  }, [uiKey, version]);

  const { src, handleError } = useTransparentSprite(candidates, {
    removeInteriorPureWhite: false,
    autoTrim: true,
  });

  return { src, onError: handleError };
}

interface CaptureOrbProps {
  className?: string;
  glowing?: boolean;
  cracked?: boolean;
  locked?: boolean;
}

export const CaptureOrbSprite: React.FC<CaptureOrbProps> = ({
  className = 'w-20 h-20',
  glowing = false,
  cracked = false,
  locked = false,
}) => {
  const version = useDriveAssetsVersion();
  const preferUltra = glowing || locked;
  const candidates = useMemo(() => {
    void version;
    return preferUltra
      ? [
          ...driveAssetStore.getSpecialCandidates('orb_ultra'),
          ...driveAssetStore.getUiCandidates('captureOrb'),
        ]
      : driveAssetStore.getUiCandidates('captureOrb');
  }, [preferUltra, version]);

  const { src, handleError } = useTransparentSprite(candidates, {
    removeInteriorPureWhite: false,
    autoTrim: true,
  });

  if (src && !cracked) {
    return (
      <img
        src={src}
        alt="Cầu Thu Phục"
        referrerPolicy="no-referrer"
        onError={handleError}
        className={`${className} object-contain ${
          locked
            ? 'drop-shadow-[0_0_20px_rgba(52,211,153,0.95)]'
            : glowing
              ? 'drop-shadow-[0_0_16px_rgba(56,189,248,0.85)]'
              : ''
        }`}
      />
    );
  }

  return (
    <svg viewBox="0 0 120 120" className={className} aria-label="Cầu Thu Phục">
      <defs>
        <radialGradient id="orbTop" cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor={locked ? '#6ee7b7' : '#38bdf8'} />
          <stop offset="60%" stopColor={locked ? '#059669' : '#1d4ed8'} />
          <stop offset="100%" stopColor="#0f172a" />
        </radialGradient>
        <radialGradient id="orbBottom" cx="50%" cy="75%" r="65%">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="75%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </radialGradient>
        <filter id="orbGlow">
          <feGaussianBlur stdDeviation="3.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Outer Halo */}
      {(glowing || locked) && (
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="none"
          stroke={locked ? '#34d399' : '#38bdf8'}
          strokeWidth="4"
          opacity="0.7"
          filter="url(#orbGlow)"
        />
      )}

      {/* Top Hemisphere */}
      <path d="M12 60 A48 48 0 0 1 108 60 Z" fill="url(#orbTop)" stroke="#090d1a" strokeWidth="4" />
      {/* Bottom Hemisphere */}
      <path d="M12 60 A48 48 0 0 0 108 60 Z" fill="url(#orbBottom)" stroke="#090d1a" strokeWidth="4" />
      {/* Specular highlight */}
      <ellipse cx="42" cy="36" rx="14" ry="8" fill="#ffffff" opacity="0.45" transform="rotate(-24 42 36)" />
      {/* Energy Band */}
      <rect x="11" y="54" width="98" height="12" fill="#0f172a" />
      <line x1="16" y1="60" x2="104" y2="60" stroke={locked ? '#34d399' : '#38bdf8'} strokeWidth="2.5" opacity="0.85" />
      {/* Center Button */}
      <circle cx="60" cy="60" r="16" fill="#0f172a" stroke="#e2e8f0" strokeWidth="3" />
      <circle
        cx="60"
        cy="60"
        r="9"
        fill={cracked ? '#ef4444' : locked ? '#34d399' : glowing ? '#fde047' : '#38bdf8'}
        filter={glowing || cracked || locked ? 'url(#orbGlow)' : undefined}
      />

      {/* Glowing Cracks on Fail */}
      {cracked && (
        <g stroke="#fb7185" strokeWidth="3.5" fill="none" strokeLinecap="round" filter="url(#orbGlow)">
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
  const { src, onError } = useUiAssetSrc('trainerAvatar');

  if (src) {
    return (
      <img
        src={src}
        alt="Huấn luyện viên"
        referrerPolicy="no-referrer"
        onError={onError}
        className={`${className} rounded-lg object-contain`}
      />
    );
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
  const { src, onError } = useUiAssetSrc('shopNpc');

  if (src) {
    return (
      <img
        src={src}
        alt="Chủ tiệm Tinh Linh Hana"
        referrerPolicy="no-referrer"
        onError={onError}
        className={`${className} object-contain`}
      />
    );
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
  const keyMap: Record<ShopItemId, UiAssetKey> = {
    orb: 'captureOrb',
    fifty_fifty: 'itemFiftyFifty',
    time_crystal: 'itemTimeCrystal',
    stasis_net: 'itemStasisNet',
  };
  const { src, onError } = useUiAssetSrc(keyMap[itemId]);

  if (src) {
    return (
      <img
        src={src}
        alt={itemId}
        referrerPolicy="no-referrer"
        onError={onError}
        className={`${className} object-contain`}
      />
    );
  }

  if (itemId === 'orb') {
    return <CaptureOrbSprite className={className} />;
  }

  if (itemId === 'fifty_fifty') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-label="Cầu 50/50">
        <circle cx="32" cy="32" r="24" fill="#1e1b4b" stroke="#f59e0b" strokeWidth="3" />
        <path d="M12 52 L52 12" stroke="#fde047" strokeWidth="5" strokeLinecap="round" />
        <text x="19" y="29" fill="#fde047" fontSize="13" fontWeight="800" fontFamily="Montserrat, sans-serif">
          50
        </text>
        <text x="33" y="47" fill="#38bdf8" fontSize="13" fontWeight="800" fontFamily="Montserrat, sans-serif">
          50
        </text>
      </svg>
    );
  }

  if (itemId === 'time_crystal') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-label="Tinh Thể Thời Gian">
        <polygon points="32,6 52,24 44,56 20,56 12,24" fill="#0284c7" stroke="#bae6fd" strokeWidth="3" />
        <polygon points="32,12 44,26 32,50 20,26" fill="#38bdf8" opacity="0.85" />
        <path d="M32 22 V34 L40 38" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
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
