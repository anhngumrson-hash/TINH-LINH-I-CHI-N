import React, { useMemo } from 'react';
import { getTeamMascot, TeamMascot, TeamMascotId } from '../../config/assetsConfig';
import {
  driveAssetStore,
  SpecialAssetKey,
  useDriveAssetsVersion,
} from '../../services/driveAssetStore';
import { useTransparentSprite } from '../../services/transparentSpriteCache';

interface TeamMascotArtworkProps {
  mascotId: TeamMascotId;
  className?: string;
  active?: boolean;
  dimmed?: boolean;
  showAura?: boolean;
  showSparks?: boolean;
  celebrating?: boolean;
  dazed?: boolean;
}

/**
 * Hiển thị Linh Vật đại diện cho Đội thi đấu:
 * - Tự động nạp ảnh PNG tách nền từ Google Drive (mascot_dragon.png...) hoặc /assets/ui/mascot_*.png
 * - Nếu chưa có ảnh PNG, tự động hiển thị Anime Vector SVG sắc nét tương ứng với từng linh vật
 * - Hỗ trợ hiệu ứng phát sáng hào quang neon, vòng xoay năng lượng và hạt nguyên tố bay lên khi tới lượt
 */
export const TeamMascotArtwork: React.FC<TeamMascotArtworkProps> = ({
  mascotId,
  className = 'h-16 w-16',
  active = false,
  dimmed = false,
  showAura = false,
  showSparks = false,
  celebrating = false,
  dazed = false,
}) => {
  const mascot = getTeamMascot(mascotId);
  const version = useDriveAssetsVersion();
  const isCompactHud = /\bh-(10|12|14|16|20)\b/.test(className);

  const candidates = useMemo(() => {
    void version;
    const specialKey = `mascot_${mascot.id}` as SpecialAssetKey;
    return [
      ...driveAssetStore.getSpecialCandidates(specialKey, isCompactHud ? 'icon' : 'sprite'),
      mascot.image,
    ];
  }, [isCompactHud, mascot.id, mascot.image, version]);

  const { src, status, handleError } = useTransparentSprite(candidates, {
    removeInteriorPureWhite: false,
    autoTrim: true,
  });

  const motionClass = celebrating
    ? 'animate-mascot-celebrate'
    : dazed
      ? 'animate-mascot-daze'
      : active
        ? 'animate-mascot-active-float'
        : '';

  const filterStyle: React.CSSProperties = active
    ? {
        ['--mascot-glow' as string]: mascot.glowRgba,
        filter: `brightness(1.12) saturate(1.25) drop-shadow(0 0 12px ${mascot.glowRgba}) drop-shadow(0 0 24px ${mascot.glowRgba})`,
      }
    : dimmed
      ? {
          filter: 'grayscale(70%) brightness(0.72)',
        }
      : {
          filter: `drop-shadow(0 0 8px ${mascot.glowRgba})`,
        };

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ ['--mascot-glow' as string]: mascot.glowRgba } as React.CSSProperties}
    >
      {/* Rotating Luminous Aura Ring behind Active Mascot */}
      {showAura && active && (
        <>
          <div
            className="pointer-events-none absolute -inset-2 rounded-full blur-md opacity-70"
            style={{
              background: `radial-gradient(circle, ${mascot.glowRgba} 0%, transparent 72%)`,
            }}
          />
          <div
            className="animate-mascot-aura-spin pointer-events-none absolute -inset-1.5 rounded-full border-2 border-dashed opacity-90"
            style={{
              borderColor: mascot.primaryColor,
              boxShadow: `0 0 16px ${mascot.glowRgba}`,
            }}
          />
        </>
      )}

      {/* Rising Elemental Light Sparks */}
      {showSparks && active && (
        <div className="pointer-events-none absolute inset-0 overflow-visible">
          {[
            { left: '14%', delay: '0s', size: 5 },
            { left: '38%', delay: '0.45s', size: 6 },
            { left: '66%', delay: '0.9s', size: 5 },
            { left: '84%', delay: '1.3s', size: 4 },
          ].map((spark, i) => (
            <span
              key={i}
              className="animate-mascot-spark absolute bottom-1 rounded-full"
              style={{
                left: spark.left,
                width: `${spark.size}px`,
                height: `${spark.size}px`,
                backgroundColor: mascot.primaryColor,
                boxShadow: `0 0 8px ${mascot.glowRgba}`,
                ['--spark-delay' as string]: spark.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* Main Mascot Visual (Drive/Local PNG, Smooth Loading Aura, or Bespoke Anime Vector SVG) */}
      <div
        className={`relative z-10 h-full w-full transition-all duration-500 ${motionClass}`}
        style={filterStyle}
      >
        {status === 'ready' && src ? (
          <img
            src={src}
            alt={mascot.name}
            referrerPolicy="no-referrer"
            decoding="async"
            onError={handleError}
            className="h-full w-full object-contain"
          />
        ) : status === 'loading' ? (
          <div className="flex h-full w-full items-center justify-center">
            <div
              className="h-[62%] w-[62%] rounded-full border-2 border-dashed opacity-75 animate-spin"
              style={{
                borderColor: mascot.primaryColor,
                boxShadow: `0 0 14px ${mascot.glowRgba}`,
                animationDuration: '3s',
              }}
            />
          </div>
        ) : (
          <MascotVectorSvg mascot={mascot} />
        )}
      </div>
    </div>
  );
};

const MascotVectorSvg: React.FC<{ mascot: TeamMascot }> = ({ mascot }) => {
  if (mascot.id === 'dragon') {
    return (
      <svg viewBox="0 0 160 160" className="h-full w-full" aria-label={mascot.name}>
        <defs>
          <linearGradient id="drgBody" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fb7185" />
            <stop offset="52%" stopColor="#e11d48" />
            <stop offset="100%" stopColor="#7f1d1d" />
          </linearGradient>
          <linearGradient id="drgFlame" x1="50%" y1="100%" x2="50%" y2="0%">
            <stop offset="0%" stopColor="#f97316" />
            <stop offset="60%" stopColor="#facc15" />
            <stop offset="100%" stopColor="#fef9c3" />
          </linearGradient>
          <linearGradient id="drgGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>
        </defs>
        {/* Fiery Wing Aura */}
        <path d="M18 86 Q8 44 48 48 L64 76 Z" fill="url(#drgFlame)" opacity="0.88" stroke="#7c2d12" strokeWidth="3" />
        <path d="M142 86 Q152 44 112 48 L96 76 Z" fill="url(#drgFlame)" opacity="0.88" stroke="#7c2d12" strokeWidth="3" />
        {/* Dragon Horns */}
        <path d="M52 46 L34 14 L68 36 Z" fill="url(#drgGold)" stroke="#451a03" strokeWidth="3" strokeLinejoin="round" />
        <path d="M108 46 L126 14 L92 36 Z" fill="url(#drgGold)" stroke="#451a03" strokeWidth="3" strokeLinejoin="round" />
        {/* Flame Crest */}
        <path d="M80 12 L90 36 L80 28 L70 36 Z" fill="url(#drgFlame)" />
        {/* Dragon Head & Jaw */}
        <path
          d="M42 68 Q44 36 80 34 Q116 36 118 68 L126 92 L106 118 Q80 132 54 118 L34 92 Z"
          fill="url(#drgBody)"
          stroke="#1e1b4b"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Armored Gold Cheek Plates */}
        <path d="M40 82 L56 96 L48 112 L34 96 Z" fill="url(#drgGold)" stroke="#451a03" strokeWidth="2.5" />
        <path d="M120 82 L104 96 L112 112 L126 96 Z" fill="url(#drgGold)" stroke="#451a03" strokeWidth="2.5" />
        {/* Snout Scale Ridge */}
        <path d="M68 88 L80 74 L92 88 L80 104 Z" fill="#fda4af" opacity="0.7" />
        {/* Fierce Anime Dragon Eyes */}
        <path d="M48 68 L72 76 L64 86 L46 78 Z" fill="#0f172a" />
        <path d="M112 68 L88 76 L96 86 L114 78 Z" fill="#0f172a" />
        <path d="M52 71 L69 77 L63 83 L50 77 Z" fill="#fde047" />
        <path d="M108 71 L91 77 L97 83 L110 77 Z" fill="#fde047" />
        <circle cx="62" cy="77" r="2.6" fill="#ffffff" />
        <circle cx="98" cy="77" r="2.6" fill="#ffffff" />
        {/* Lower Chest Flame Gem */}
        <path d="M56 122 L80 148 L104 122 L80 132 Z" fill="url(#drgFlame)" stroke="#7c2d12" strokeWidth="3" />
        <polygon points="80,108 88,120 80,132 72,120" fill="#fef08a" stroke="#b45309" strokeWidth="2" />
      </svg>
    );
  }

  if (mascot.id === 'phoenix') {
    return (
      <svg viewBox="0 0 160 160" className="h-full w-full" aria-label={mascot.name}>
        <defs>
          <linearGradient id="phxWing" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="45%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
          <linearGradient id="phxBody" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#7dd3fc" />
            <stop offset="60%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="phxCrystal" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="50%" stopColor="#67e8f9" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
        {/* Spread Crystal Wings */}
        <path d="M74 90 L14 42 L26 78 L12 96 L52 106 Z" fill="url(#phxWing)" stroke="#0c4a6e" strokeWidth="3" strokeLinejoin="round" />
        <path d="M86 90 L146 42 L134 78 L148 96 L108 106 Z" fill="url(#phxWing)" stroke="#0c4a6e" strokeWidth="3" strokeLinejoin="round" />
        {/* Royal Ice Crown Plumes */}
        <path d="M80 10 L90 42 L80 34 L70 42 Z" fill="url(#phxCrystal)" stroke="#0369a1" strokeWidth="2.5" />
        <path d="M56 20 L68 48 L52 44 Z" fill="url(#phxWing)" stroke="#0369a1" strokeWidth="2.5" />
        <path d="M104 20 L92 48 L108 44 Z" fill="url(#phxWing)" stroke="#0369a1" strokeWidth="2.5" />
        {/* Phoenix Head & Torso */}
        <path
          d="M52 68 Q54 38 80 36 Q106 38 108 68 L112 104 Q80 138 48 104 Z"
          fill="url(#phxBody)"
          stroke="#082f49"
          strokeWidth="4"
        />
        {/* Luminous Face Mask */}
        <path d="M56 64 Q80 54 104 64 L96 86 L80 98 L64 86 Z" fill="#e0f2fe" opacity="0.92" />
        {/* Sharp Anime Eyes */}
        <path d="M58 68 L74 74 L68 82 L56 76 Z" fill="#0f172a" />
        <path d="M102 68 L86 74 L92 82 L104 76 Z" fill="#0f172a" />
        <path d="M61 71 L72 75 L67 79 L60 76 Z" fill="#22d3ee" />
        <path d="M99 71 L88 75 L93 79 L100 76 Z" fill="#22d3ee" />
        <circle cx="67" cy="74" r="2.2" fill="#ffffff" />
        <circle cx="93" cy="74" r="2.2" fill="#ffffff" />
        {/* Golden Beak */}
        <polygon points="80,78 88,92 80,104 72,92" fill="#fde047" stroke="#a16207" strokeWidth="2.5" />
        {/* Tail Plume Crystal */}
        <path d="M62 118 L80 150 L98 118 L80 128 Z" fill="url(#phxCrystal)" stroke="#0369a1" strokeWidth="3" />
      </svg>
    );
  }

  if (mascot.id === 'tiger') {
    return (
      <svg viewBox="0 0 160 160" className="h-full w-full" aria-label={mascot.name}>
        <defs>
          <linearGradient id="tgrFur" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="60%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#94a3b8" />
          </linearGradient>
          <linearGradient id="tgrBolt" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="55%" stopColor="#facc15" />
            <stop offset="100%" stopColor="#eab308" />
          </linearGradient>
          <linearGradient id="tgrAura" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#4c1d95" />
          </linearGradient>
        </defs>
        {/* Electric Lightning Mane */}
        <polygon points="24,62 42,46 32,80 14,90 38,104 28,124 54,114" fill="url(#tgrBolt)" stroke="#713f12" strokeWidth="2.5" />
        <polygon points="136,62 118,46 128,80 146,90 122,104 132,124 106,114" fill="url(#tgrBolt)" stroke="#713f12" strokeWidth="2.5" />
        {/* Tiger Ears */}
        <polygon points="44,54 34,20 66,38" fill="url(#tgrFur)" stroke="#1e293b" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="116,54 126,20 94,38" fill="url(#tgrFur)" stroke="#1e293b" strokeWidth="3.5" strokeLinejoin="round" />
        <polygon points="46,48 42,28 60,40" fill="url(#tgrAura)" />
        <polygon points="114,48 118,28 100,40" fill="url(#tgrAura)" />
        {/* Tiger Head */}
        <path
          d="M36 74 Q38 36 80 34 Q122 36 124 74 L118 112 Q80 136 42 112 Z"
          fill="url(#tgrFur)"
          stroke="#0f172a"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        {/* Royal Lightning Forehead Mark ("王" style bolt) */}
        <path d="M68 42 L92 42 M72 52 L88 52 M80 42 L80 62" stroke="#7c3aed" strokeWidth="5" strokeLinecap="round" />
        {/* Tiger Stripes */}
        <path d="M38 72 L56 76 L40 84 Z" fill="#312e81" />
        <path d="M122 72 L104 76 L120 84 Z" fill="#312e81" />
        <path d="M42 94 L58 96 L46 104 Z" fill="#312e81" />
        <path d="M118 94 L102 96 L114 104 Z" fill="#312e81" />
        {/* Intense Golden Thunder Eyes */}
        <path d="M48 70 L73 78 L66 87 L48 81 Z" fill="#0f172a" />
        <path d="M112 70 L87 78 L94 87 L112 81 Z" fill="#0f172a" />
        <path d="M52 73 L70 79 L65 84 L52 79 Z" fill="#facc15" />
        <path d="M108 73 L90 79 L95 84 L108 79 Z" fill="#facc15" />
        <circle cx="62" cy="78" r="2.5" fill="#ffffff" />
        <circle cx="98" cy="78" r="2.5" fill="#ffffff" />
        {/* Muzzle & Fangs */}
        <polygon points="73,94 87,94 80,104" fill="#4c1d95" />
        <path d="M62 110 Q80 100 98 110" fill="none" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
        <polygon points="66,110 71,122 75,110" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
        <polygon points="94,110 89,122 85,110" fill="#ffffff" stroke="#0f172a" strokeWidth="1.5" />
        {/* Thunder Scarf Gem */}
        <polygon points="80,124 94,136 80,150 66,136" fill="url(#tgrBolt)" stroke="#713f12" strokeWidth="3" />
      </svg>
    );
  }

  // Default: Ngọc Diệp Hồ ('fox')
  return (
    <svg viewBox="0 0 160 160" className="h-full w-full" aria-label={mascot.name}>
      <defs>
        <linearGradient id="foxFur" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6ee7b7" />
          <stop offset="50%" stopColor="#10b981" />
          <stop offset="100%" stopColor="#065f46" />
        </linearGradient>
        <linearGradient id="foxLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#d9f99d" />
          <stop offset="60%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      {/* Mystic Twin Spirit Tails */}
      <path d="M40 120 Q8 102 22 68 Q40 80 54 108 Z" fill="url(#foxLeaf)" stroke="#064e3b" strokeWidth="3" />
      <path d="M120 120 Q152 102 138 68 Q120 80 106 108 Z" fill="url(#foxLeaf)" stroke="#064e3b" strokeWidth="3" />
      {/* Tall Anime Fox Ears */}
      <path d="M48 64 L24 14 L72 44 Z" fill="url(#foxFur)" stroke="#022c22" strokeWidth="4" strokeLinejoin="round" />
      <path d="M112 64 L136 14 L88 44 Z" fill="url(#foxFur)" stroke="#022c22" strokeWidth="4" strokeLinejoin="round" />
      <path d="M48 56 L34 26 L64 46 Z" fill="#fef3c7" />
      <path d="M112 56 L126 26 L96 46 Z" fill="#fef3c7" />
      {/* Jade Leaf Crown */}
      <path d="M80 18 Q92 34 80 48 Q68 34 80 18 Z" fill="url(#foxLeaf)" stroke="#064e3b" strokeWidth="2.5" />
      {/* Fox Head */}
      <path
        d="M36 74 Q42 42 80 42 Q118 42 124 74 L106 112 Q80 132 54 112 Z"
        fill="url(#foxFur)"
        stroke="#022c22"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      {/* Creamy Cheek Fluff */}
      <path d="M36 82 L60 94 L54 114 L80 124 L106 114 L100 94 L124 82 L114 112 L80 128 L46 112 Z" fill="#ecfdf5" opacity="0.92" />
      {/* Bright Emerald Anime Eyes */}
      <ellipse cx="62" cy="80" rx="10" ry="11" fill="#0f172a" />
      <ellipse cx="98" cy="80" rx="10" ry="11" fill="#0f172a" />
      <ellipse cx="62" cy="81" rx="7" ry="8" fill="#34d399" />
      <ellipse cx="98" cy="81" rx="7" ry="8" fill="#34d399" />
      <circle cx="65" cy="76" r="3" fill="#ffffff" />
      <circle cx="101" cy="76" r="3" fill="#ffffff" />
      <circle cx="59" cy="84" r="1.6" fill="#fef08a" />
      <circle cx="95" cy="84" r="1.6" fill="#fef08a" />
      {/* Cute Nose & Smile */}
      <polygon points="76,94 84,94 80,99" fill="#064e3b" />
      <path d="M72 104 Q80 110 88 104" fill="none" stroke="#064e3b" strokeWidth="3" strokeLinecap="round" />
      {/* Emerald Spirit Gem */}
      <polygon points="80,122 92,135 80,148 68,135" fill="#a7f3d0" stroke="#047857" strokeWidth="3" />
    </svg>
  );
};
