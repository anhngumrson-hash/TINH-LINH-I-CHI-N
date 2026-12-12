import React, { useEffect, useMemo, useState } from 'react';
import { ASSETS_CONFIG } from '../../config/assetsConfig';
import { driveAssetStore, useDriveAssetsVersion } from '../../services/driveAssetStore';
import { isRawImageLoaded } from '../../services/transparentSpriteCache';

export type BackdropKey = keyof typeof ASSETS_CONFIG.backgrounds;

interface StageBackdropProps {
  bgKey: BackdropKey;
  parallax?: { x: number; y: number };
  children?: React.ReactNode;
}

const BACKDROP_PALETTES: Record<
  BackdropKey,
  { sky: string; glow1: string; glow2: string; floor: string; particle: string }
> = {
  title: {
    sky: 'radial-gradient(ellipse at 25% 20%, #1e1b4b 0%, #090e20 52%, #05070f 100%)',
    glow1: 'rgba(56, 189, 248, 0.24)',
    glow2: 'rgba(168, 85, 247, 0.26)',
    floor: 'rgba(14, 23, 46, 0.85)',
    particle: '#7dd3fc',
  },
  world_map: {
    sky: 'radial-gradient(ellipse at 50% 15%, #122142 0%, #080d1d 60%, #040710 100%)',
    glow1: 'rgba(56, 189, 248, 0.2)',
    glow2: 'rgba(16, 185, 129, 0.16)',
    floor: 'rgba(9, 14, 28, 0.9)',
    particle: '#bae6fd',
  },
  forest: {
    sky: 'linear-gradient(180deg, #062825 0%, #0a3d33 45%, #07191a 100%)',
    glow1: 'rgba(16, 185, 129, 0.3)',
    glow2: 'rgba(110, 231, 183, 0.2)',
    floor: 'rgba(6, 36, 30, 0.88)',
    particle: '#6ee7b7',
  },
  cyber: {
    sky: 'linear-gradient(180deg, #160c36 0%, #1d154d 48%, #0a091e 100%)',
    glow1: 'rgba(250, 204, 21, 0.22)',
    glow2: 'rgba(168, 85, 247, 0.34)',
    floor: 'rgba(16, 11, 38, 0.9)',
    particle: '#fde047',
  },
  glacier: {
    sky: 'linear-gradient(180deg, #092242 0%, #0e3866 46%, #071429 100%)',
    glow1: 'rgba(56, 189, 248, 0.32)',
    glow2: 'rgba(129, 140, 248, 0.26)',
    floor: 'rgba(9, 26, 52, 0.88)',
    particle: '#bae6fd',
  },
  temple: {
    sky: 'linear-gradient(180deg, #240b2e 0%, #3b1332 42%, #0c0717 100%)',
    glow1: 'rgba(168, 85, 247, 0.32)',
    glow2: 'rgba(249, 115, 22, 0.24)',
    floor: 'rgba(24, 10, 32, 0.9)',
    particle: '#d8b4fe',
  },
  volcano: {
    sky: 'linear-gradient(180deg, #2b0a07 0%, #5c190c 46%, #140706 100%)',
    glow1: 'rgba(249, 115, 22, 0.34)',
    glow2: 'rgba(239, 68, 68, 0.28)',
    floor: 'rgba(28, 10, 8, 0.92)',
    particle: '#fdba74',
  },
  ocean: {
    sky: 'linear-gradient(180deg, #062545 0%, #0b4a78 46%, #05152b 100%)',
    glow1: 'rgba(14, 165, 233, 0.34)',
    glow2: 'rgba(56, 189, 248, 0.28)',
    floor: 'rgba(6, 24, 48, 0.9)',
    particle: '#7dd3fc',
  },
  shop: {
    sky: 'radial-gradient(ellipse at 30% 25%, #24193d 0%, #0d1326 60%, #060913 100%)',
    glow1: 'rgba(250, 204, 21, 0.2)',
    glow2: 'rgba(244, 114, 182, 0.2)',
    floor: 'rgba(15, 23, 42, 0.9)',
    particle: '#fde68a',
  },
  dex: {
    sky: 'radial-gradient(ellipse at 70% 20%, #102442 0%, #091124 58%, #050812 100%)',
    glow1: 'rgba(56, 189, 248, 0.22)',
    glow2: 'rgba(99, 102, 241, 0.22)',
    floor: 'rgba(10, 17, 34, 0.92)',
    particle: '#93c5fd',
  },
};

const PARTICLES = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 19 + 7) % 94}%`,
  top: `${(i * 23 + 12) % 82}%`,
  size: (i % 3) * 2 + 3,
  duration: `${4.5 + (i % 5) * 1.1}s`,
  delay: `${(i % 6) * 0.65}s`,
}));

export const StageBackdrop: React.FC<StageBackdropProps> = ({
  bgKey,
  parallax = { x: 0, y: 0 },
  children,
}) => {
  const driveAssetsVersion = useDriveAssetsVersion();
  const candidates = useMemo(() => {
    void driveAssetsVersion;
    return driveAssetStore.getBackgroundCandidates(bgKey, 'full');
  }, [bgKey, driveAssetsVersion]);
  const bundledDefault = driveAssetStore.getBundledDefaultBackground(bgKey);
  const candidatesKey = `${driveAssetsVersion}:${candidates.join('|')}`;
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(() => {
    const first = candidates[0];
    return first && isRawImageLoaded(first) ? first : null;
  });

  useEffect(() => {
    setCandidateIdx(0);
    const first = candidates[0];
    setLoadedUrl(first && isRawImageLoaded(first) ? first : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidatesKey]);

  const activeSrc = candidates[candidateIdx];
  const imgFailed = !activeSrc;
  const isActiveLoaded =
    Boolean(activeSrc) &&
    (loadedUrl === activeSrc || activeSrc === bundledDefault || isRawImageLoaded(activeSrc));
  const pal = BACKDROP_PALETTES[bgKey];

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: pal.sky }}>
      {/* Instant 0ms bundled Anime region base layer while higher-priority Drive background fades in */}
      {bundledDefault && activeSrc !== bundledDefault && (
        <img
          src={bundledDefault}
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-80 transition-transform duration-300"
          style={{
            transform: `scale(1.06) translate(${parallax.x * -12}px, ${parallax.y * -8}px)`,
          }}
        />
      )}

      {/* Primary Google Drive / Local / Bundled Anime Background Image with smooth zero-flash fade-in */}
      {!imgFailed && (
        <img
          src={activeSrc}
          alt=""
          referrerPolicy="no-referrer"
          decoding="async"
          onLoad={() => setLoadedUrl(activeSrc)}
          onError={() => setCandidateIdx((i) => i + 1)}
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-all duration-300 ${
            isActiveLoaded ? 'opacity-80' : 'opacity-0'
          }`}
          style={{
            transform: `scale(1.06) translate(${parallax.x * -12}px, ${parallax.y * -8}px)`,
          }}
        />
      )}

      {/* Layered Anime Atmospheric Orbs */}
      <div
        className="pointer-events-none absolute -top-24 -left-16 h-[55vh] w-[55vw] rounded-full blur-[110px]"
        style={{
          background: pal.glow1,
          transform: `translate(${parallax.x * 16}px, ${parallax.y * 12}px)`,
        }}
      />
      <div
        className="pointer-events-none absolute -right-24 top-1/4 h-[50vh] w-[50vw] rounded-full blur-[120px]"
        style={{
          background: pal.glow2,
          transform: `translate(${parallax.x * -18}px, ${parallax.y * 10}px)`,
        }}
      />

      {/* Fallback Scenic Anime Silhouette Layer */}
      {imgFailed && (
        <svg
          viewBox="0 0 1600 900"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
          style={{
            transform: `scale(1.04) translate(${parallax.x * -10}px, ${parallax.y * -6}px)`,
            transition: 'transform 220ms ease-out',
          }}
        >
          {/* Starfield */}
          {[120, 280, 460, 690, 880, 1080, 1290, 1460].map((x, idx) => (
            <circle
              key={x}
              cx={x}
              cy={80 + ((idx * 57) % 210)}
              r={idx % 2 === 0 ? 2.2 : 1.4}
              fill="#e2e8f0"
              opacity="0.7"
            />
          ))}

          {bgKey === 'forest' && (
            <g>
              <path d="M0 660 Q280 510 560 620 T1180 580 T1600 640 L1600 900 L0 900 Z" fill="#06332c" />
              <path d="M0 720 Q420 620 840 700 T1600 690 L1600 900 L0 900 Z" fill="#04221e" />
              {/* Ancient Glowing Trees */}
              <path d="M130 700 L155 430 L185 700 Z" fill="#064e3b" />
              <circle cx="155" cy="410" r="95" fill="#10b981" opacity="0.22" />
              <path d="M1390 700 L1420 390 L1455 700 Z" fill="#064e3b" />
              <circle cx="1420" cy="370" r="110" fill="#34d399" opacity="0.22" />
            </g>
          )}

          {bgKey === 'cyber' && (
            <g>
              {/* Futuristic Skyline */}
              <rect x="60" y="340" width="90" height="420" fill="#1e1b4b" />
              <rect x="170" y="260" width="110" height="500" fill="#2e1065" />
              <rect x="310" y="390" width="85" height="370" fill="#1e1b4b" />
              <rect x="1180" y="290" width="110" height="470" fill="#2e1065" />
              <rect x="1320" y="210" width="120" height="550" fill="#1e1b4b" />
              <rect x="1460" y="360" width="95" height="400" fill="#312e81" />
              {/* Neon Grid Horizon */}
              <line x1="0" y1="680" x2="1600" y2="680" stroke="#a855f7" strokeWidth="2" opacity="0.55" />
              <line x1="0" y1="740" x2="1600" y2="740" stroke="#facc15" strokeWidth="1.5" opacity="0.35" />
              <line x1="0" y1="810" x2="1600" y2="810" stroke="#a855f7" strokeWidth="1.5" opacity="0.35" />
            </g>
          )}

          {bgKey === 'glacier' && (
            <g>
              {/* Aurora ribbons */}
              <path
                d="M0 240 Q420 120 820 220 T1600 170 L1600 310 Q1180 230 780 310 T0 330 Z"
                fill="#38bdf8"
                opacity="0.16"
              />
              {/* Sharp Snow Peaks */}
              <polygon points="0,720 260,360 520,720" fill="#0c2d57" />
              <polygon points="260,360 330,460 190,460" fill="#bae6fd" opacity="0.35" />
              <polygon points="980,720 1280,310 1600,720" fill="#0c2d57" />
              <polygon points="1280,310 1360,430 1200,430" fill="#e0f2fe" opacity="0.35" />
              <path d="M0 700 Q800 640 1600 700 L1600 900 L0 900 Z" fill="#081c38" />
            </g>
          )}

          {bgKey === 'temple' && (
            <g>
              {/* Cosmic Solar Ring */}
              <circle cx="800" cy="310" r="210" fill="none" stroke="#f97316" strokeWidth="2.5" opacity="0.32" />
              <circle cx="800" cy="310" r="260" fill="none" stroke="#a855f7" strokeWidth="1.5" strokeDasharray="16 14" opacity="0.4" />
              {/* Floating Temple Pillars */}
              <rect x="180" y="340" width="54" height="360" fill="#2b1236" />
              <rect x="166" y="324" width="82" height="24" fill="#4c1d52" />
              <rect x="1366" y="340" width="54" height="360" fill="#2b1236" />
              <rect x="1352" y="324" width="82" height="24" fill="#4c1d52" />
              <path d="M0 710 L1600 710 L1600 900 L0 900 Z" fill="#180a22" />
            </g>
          )}

          {bgKey === 'volcano' && (
            <g>
              {/* Volcanic Peaks & Glowing Lava Rivers */}
              <polygon points="80,740 360,260 660,740" fill="#290d0a" />
              <polygon points="315,335 360,260 410,340 375,380 340,365" fill="#f97316" opacity="0.65" />
              <polygon points="940,740 1240,220 1560,740" fill="#240b08" />
              <path d="M1235 230 Q1200 420 1120 690" fill="none" stroke="#fb923c" strokeWidth="18" opacity="0.55" />
              <path d="M0 710 Q420 660 840 710 T1600 690 L1600 900 L0 900 Z" fill="#1a0806" />
              <path d="M240 760 Q640 720 1120 790" fill="none" stroke="#f97316" strokeWidth="14" opacity="0.5" />
            </g>
          )}

          {bgKey === 'ocean' && (
            <g>
              {/* Sunlight Caustic Beams */}
              <polygon points="380,0 560,0 740,760 440,760" fill="#38bdf8" opacity="0.12" />
              <polygon points="860,0 1060,0 1260,760 940,760" fill="#67e8f9" opacity="0.12" />
              {/* Underwater Coral Palace Arches */}
              <path d="M520 710 L520 420 Q800 220 1080 420 L1080 710" fill="none" stroke="#38bdf8" strokeWidth="20" opacity="0.32" />
              <path d="M0 720 Q360 640 780 710 T1600 690 L1600 900 L0 900 Z" fill="#061f3b" />
              <circle cx="240" cy="480" r="14" fill="#bae6fd" opacity="0.28" />
              <circle cx="1340" cy="390" r="18" fill="#bae6fd" opacity="0.24" />
            </g>
          )}

          {(bgKey === 'title' || bgKey === 'world_map' || bgKey === 'shop' || bgKey === 'dex') && (
            <g>
              <circle cx="800" cy="450" r="340" fill="none" stroke="#38bdf8" strokeWidth="1" opacity="0.14" />
              <circle cx="800" cy="450" r="480" fill="none" stroke="#a855f7" strokeWidth="1" strokeDasharray="10 18" opacity="0.16" />
              <path d="M0 760 L1600 680 L1600 900 L0 900 Z" fill={pal.floor} />
            </g>
          )}
        </svg>
      )}

      {/* Drifting Floating Anime Light Particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {PARTICLES.map((p) => (
          <span
            key={p.id}
            className="absolute rounded-full"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              backgroundColor: pal.particle,
              boxShadow: `0 0 ${p.size * 3}px ${pal.particle}`,
              animation: `particleDrift ${p.duration} ease-in-out ${p.delay} infinite`,
            }}
          />
        ))}
      </div>

      {/* Measured Light Contrast Scrim so map artwork shines vibrantly behind 40% frosted glass Q&A cards */}
      <div className="pointer-events-none absolute inset-0 bg-slate-950/20" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/32 via-transparent to-slate-950/35" />

      {/* Foreground Content */}
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  );
};
