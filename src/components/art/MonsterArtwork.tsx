import React, { useMemo } from 'react';
import { driveAssetStore, useDriveAssetsVersion } from '../../services/driveAssetStore';
import { useTransparentSprite } from '../../services/transparentSpriteCache';
import { ELEMENT_META, Monster } from '../../types/game';

interface MonsterArtworkProps {
  monster: Monster;
  evolved?: boolean;
  silhouette?: boolean;
  className?: string;
  showAura?: boolean;
}

export const MonsterArtwork: React.FC<MonsterArtworkProps> = ({
  monster,
  evolved = false,
  silhouette = false,
  className = 'w-64 h-64',
  showAura = true,
}) => {
  const driveAssetsVersion = useDriveAssetsVersion();
  const candidates = useMemo(() => {
    void driveAssetsVersion;
    return driveAssetStore.getMonsterCandidates(monster.id, evolved);
  }, [driveAssetsVersion, evolved, monster.id]);

  const { src: activeSrc, handleError } = useTransparentSprite(candidates, {
    removeInteriorPureWhite: false,
    autoTrim: true,
  });

  const elMeta = ELEMENT_META[monster.element];
  const uid = `${monster.id}_${evolved ? 'evo' : 'base'}`;

  if (activeSrc) {
    return (
      <div className={`relative flex items-center justify-center ${className}`}>
        {showAura && !silhouette && (
          <div
            className="pointer-events-none absolute inset-4 rounded-full blur-2xl opacity-50"
            style={{ background: `radial-gradient(circle, ${elMeta.glow}, transparent 72%)` }}
          />
        )}
        <img
          src={activeSrc}
          alt={silhouette ? 'Tinh linh chưa khám phá' : evolved ? monster.evolvedName : monster.name}
          referrerPolicy="no-referrer"
          onError={handleError}
          className={`relative z-10 h-full w-full object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)] ${
            silhouette ? 'brightness-0 opacity-75' : ''
          }`}
        />
        {silhouette && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute z-20 font-display text-3xl xl:text-4xl font-black text-slate-300/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
          >
            ?
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {showAura && !silhouette && (
        <div
          className="pointer-events-none absolute inset-2 rounded-full blur-2xl transition-opacity duration-300"
          style={{
            background: `radial-gradient(circle, ${elMeta.glow} 0%, transparent 70%)`,
            opacity: evolved ? 0.85 : monster.rarity === 'legendary' ? 0.72 : 0.45,
          }}
        />
      )}
      <svg
        viewBox="0 0 240 240"
        className={`relative z-10 h-full w-full drop-shadow-[0_12px_22px_rgba(0,0,0,0.7)] ${
          silhouette ? 'brightness-0 opacity-75' : ''
        }`}
        aria-label={silhouette ? 'Tinh linh chưa khám phá' : evolved ? monster.evolvedName : monster.name}
      >
        <defs>
          <linearGradient id={`body_${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={monster.secondaryColor} />
            <stop offset="55%" stopColor={monster.primaryColor} />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id={`accent_${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={monster.primaryColor} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.9" />
          </linearGradient>
          <radialGradient id={`eye_${uid}`} cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="45%" stopColor={monster.eyeColor} />
            <stop offset="100%" stopColor={monster.primaryColor} />
          </radialGradient>
          <filter id={`glow_${uid}`}>
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Evolved Halo Ring behind Monster */}
        {evolved && !silhouette && (
          <g filter={`url(#glow_${uid})`} opacity="0.9">
            <circle
              cx="120"
              cy="120"
              r="96"
              fill="none"
              stroke={monster.secondaryColor}
              strokeWidth="2.5"
              strokeDasharray="16 10"
            />
            <polygon
              points="120,14 128,32 112,32"
              fill={monster.eyeColor}
            />
            <polygon
              points="226,120 208,128 208,112"
              fill={monster.eyeColor}
            />
            <polygon
              points="14,120 32,128 32,112"
              fill={monster.eyeColor}
            />
          </g>
        )}

        {/* Legendary Back Crest */}
        {monster.rarity === 'legendary' && !silhouette && (
          <g opacity="0.55" filter={`url(#glow_${uid})`}>
            <circle cx="120" cy="116" r="80" fill="none" stroke={monster.primaryColor} strokeWidth="3" />
            <path d="M40 116 L24 106 L32 122 Z M200 116 L216 106 L208 122 Z" fill={monster.secondaryColor} />
          </g>
        )}

        {/* Unique Silhouette per Monster ID */}
        {renderMonsterBody(monster, evolved, uid)}

        {/* Silhouette Question Mark */}
        {silhouette && (
          <text
            x="120"
            y="142"
            textAnchor="middle"
            fill="#94a3b8"
            fontSize="68"
            fontWeight="900"
            fontFamily="Montserrat, sans-serif"
          >
            ?
          </text>
        )}
      </svg>
    </div>
  );
};

function renderAnimeEyes(
  cx1: number,
  cx2: number,
  cy: number,
  uid: string,
  eyeColor: string,
  fierce = false
) {
  return (
    <g filter={`url(#glow_${uid})`}>
      {/* Left Eye */}
      <path
        d={
          fierce
            ? `M${cx1 - 14} ${cy - 6} L${cx1 + 10} ${cy - 1} L${cx1 + 8} ${cy + 9} Q${cx1 - 4} ${cy + 12} ${cx1 - 14} ${cy + 4} Z`
            : `M${cx1 - 12} ${cy - 7} Q${cx1} ${cy - 13} ${cx1 + 11} ${cy - 4} Q${cx1 + 11} ${cy + 10} ${cx1 - 1} ${cy + 11} Q${cx1 - 13} ${cy + 9} ${cx1 - 12} ${cy - 7} Z`
        }
        fill="#090d1a"
      />
      <ellipse cx={cx1} cy={cy + 2} rx="7.5" ry="7" fill={`url(#eye_${uid})`} />
      <circle cx={cx1 - 2} cy={cy - 1} r="2.8" fill="#ffffff" />
      <circle cx={cx1 + 3} cy={cy + 5} r="1.4" fill={eyeColor} />

      {/* Right Eye */}
      <path
        d={
          fierce
            ? `M${cx2 + 14} ${cy - 6} L${cx2 - 10} ${cy - 1} L${cx2 - 8} ${cy + 9} Q${cx2 + 4} ${cy + 12} ${cx2 + 14} ${cy + 4} Z`
            : `M${cx2 + 12} ${cy - 7} Q${cx2} ${cy - 13} ${cx2 - 11} ${cy - 4} Q${cx2 - 11} ${cy + 10} ${cx2 + 1} ${cy + 11} Q${cx2 + 13} ${cy + 9} ${cx2 + 12} ${cy - 7} Z`
        }
        fill="#090d1a"
      />
      <ellipse cx={cx2} cy={cy + 2} rx="7.5" ry="7" fill={`url(#eye_${uid})`} />
      <circle cx={cx2 - 2} cy={cy - 1} r="2.8" fill="#ffffff" />
      <circle cx={cx2 + 3} cy={cy + 5} r="1.4" fill={eyeColor} />
    </g>
  );
}

function renderMonsterBody(m: Monster, evolved: boolean, uid: string) {
  const fillBody = `url(#body_${uid})`;
  const fillAccent = `url(#accent_${uid})`;

  switch (m.id) {
    // 1. Mộc Nha Miêu (Grass Cat Spirit)
    case 'sproutix':
      return (
        <g>
          {/* Tail leaf */}
          <path
            d="M158 176 Q208 164 202 114 Q176 130 162 156 Z"
            fill={m.secondaryColor}
            stroke="#064e3b"
            strokeWidth="3"
          />
          {evolved && (
            <path
              d="M80 176 Q32 152 40 104 Q66 124 82 154 Z"
              fill={m.secondaryColor}
              stroke="#064e3b"
              strokeWidth="3"
            />
          )}
          {/* Body */}
          <ellipse cx="120" cy="166" rx="46" ry="38" fill={fillBody} stroke="#064e3b" strokeWidth="3.5" />
          {/* Head */}
          <path
            d="M66 102 Q66 56 120 56 Q174 56 174 102 Q174 146 120 148 Q66 146 66 102 Z"
            fill={fillBody}
            stroke="#064e3b"
            strokeWidth="3.5"
          />
          {/* Cat Ears */}
          <polygon points="74,78 58,28 104,58" fill={m.primaryColor} stroke="#064e3b" strokeWidth="3.5" />
          <polygon points="166,78 182,28 136,58" fill={m.primaryColor} stroke="#064e3b" strokeWidth="3.5" />
          <polygon points="76,72 67,42 96,60" fill={m.secondaryColor} />
          <polygon points="164,72 173,42 144,60" fill={m.secondaryColor} />
          {/* Sprout / Emerald Crown */}
          {evolved ? (
            <polygon points="120,20 136,50 120,44 104,50" fill={m.eyeColor} stroke="#064e3b" strokeWidth="2.5" />
          ) : (
            <path d="M120 58 Q126 24 148 26 Q134 52 120 58 Z" fill="#34d399" stroke="#064e3b" strokeWidth="2.5" />
          )}
          {/* Collar petals */}
          <path d="M84 140 L102 156 L120 144 L138 156 L156 140 L120 166 Z" fill={m.secondaryColor} />
          {renderAnimeEyes(98, 142, 102, uid, m.eyeColor, evolved)}
          <path d="M114 118 Q120 124 126 118" fill="none" stroke="#064e3b" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    // 2. Phong Diệp Điệp (Grass Fairy Butterfly)
    case 'florawing':
      return (
        <g>
          {/* Upper Wings */}
          <path
            d="M116 112 Q42 30 24 88 Q20 132 112 130 Z"
            fill={fillAccent}
            stroke="#064e3b"
            strokeWidth="3"
          />
          <path
            d="M124 112 Q198 30 216 88 Q220 132 128 130 Z"
            fill={fillAccent}
            stroke="#064e3b"
            strokeWidth="3"
          />
          {/* Lower Wings */}
          <path d="M114 134 Q48 148 56 196 Q98 194 118 148 Z" fill={m.secondaryColor} stroke="#064e3b" strokeWidth="3" />
          <path d="M126 134 Q192 148 184 196 Q142 194 122 148 Z" fill={m.secondaryColor} stroke="#064e3b" strokeWidth="3" />
          {evolved && (
            <>
              <circle cx="58" cy="92" r="14" fill={m.eyeColor} opacity="0.85" />
              <circle cx="182" cy="92" r="14" fill={m.eyeColor} opacity="0.85" />
            </>
          )}
          {/* Core body */}
          <ellipse cx="120" cy="144" rx="22" ry="38" fill={fillBody} stroke="#064e3b" strokeWidth="3" />
          <circle cx="120" cy="96" r="34" fill={fillBody} stroke="#064e3b" strokeWidth="3.5" />
          {/* Antennae */}
          <path d="M106 64 Q94 34 78 38" fill="none" stroke={m.secondaryColor} strokeWidth="4" strokeLinecap="round" />
          <path d="M134 64 Q146 34 162 38" fill="none" stroke={m.secondaryColor} strokeWidth="4" strokeLinecap="round" />
          <circle cx="78" cy="38" r="6" fill={m.eyeColor} />
          <circle cx="162" cy="38" r="6" fill={m.eyeColor} />
          {renderAnimeEyes(106, 134, 96, uid, m.eyeColor, false)}
        </g>
      );

    // 3. Cổ Mộc Long Vương (Legendary Forest Dragon Boss)
    case 'sylvanos':
      return (
        <g>
          {/* Massive Leaf Wings */}
          <path d="M96 118 L18 52 L34 114 L18 146 L94 148 Z" fill={m.secondaryColor} stroke="#022c22" strokeWidth="3.5" />
          <path d="M144 118 L222 52 L206 114 L222 146 L146 148 Z" fill={m.secondaryColor} stroke="#022c22" strokeWidth="3.5" />
          {/* Dragon Torso */}
          <path d="M76 130 Q120 112 164 130 L156 206 Q120 220 84 206 Z" fill={fillBody} stroke="#022c22" strokeWidth="4" />
          {/* Chest Rune Crystal */}
          <polygon points="120,142 134,164 120,186 106,164" fill={m.eyeColor} filter={`url(#glow_${uid})`} />
          {/* Dragon Head & Antler Horns */}
          <path d="M88 62 L58 20 L84 40 L74 16 L104 54 Z" fill={evolved ? '#fde047' : '#34d399'} stroke="#022c22" strokeWidth="3" />
          <path d="M152 62 L182 20 L156 40 L166 16 L136 54 Z" fill={evolved ? '#fde047' : '#34d399'} stroke="#022c22" strokeWidth="3" />
          <polygon
            points="72,90 92,52 148,52 168,90 148,130 92,130"
            fill={fillBody}
            stroke="#022c22"
            strokeWidth="4"
          />
          {renderAnimeEyes(100, 140, 88, uid, m.eyeColor, true)}
          <polygon points="108,112 120,122 132,112" fill={m.secondaryColor} />
        </g>
      );

    // 4. Điện Hồ Ly (Electric Cyber Fox)
    case 'voltpup':
      return (
        <g>
          {/* Lightning Tail(s) */}
          <polygon points="150,174 214,132 184,126 220,76 154,134 176,140" fill="#facc15" stroke="#422006" strokeWidth="3" />
          {evolved && (
            <polygon points="90,174 26,132 56,126 20,76 86,134 64,140" fill="#c084fc" stroke="#3b0764" strokeWidth="3" />
          )}
          {/* Body */}
          <ellipse cx="120" cy="168" rx="42" ry="34" fill={fillBody} stroke="#1e1b4b" strokeWidth="3.5" />
          {/* Fluffy Electric Ruff */}
          <polygon points="74,138 96,158 112,142 120,164 128,142 144,158 166,138 120,126" fill="#fef08a" />
          {/* Fox Head */}
          <polygon points="68,100 92,58 148,58 172,100 144,138 96,138" fill={fillBody} stroke="#1e1b4b" strokeWidth="3.5" />
          {/* Tall Fox Ears */}
          <polygon points="74,82 48,22 106,58" fill={m.primaryColor} stroke="#1e1b4b" strokeWidth="3.5" />
          <polygon points="166,82 192,22 134,58" fill={m.primaryColor} stroke="#1e1b4b" strokeWidth="3.5" />
          <polygon points="76,74 59,36 96,58" fill={m.secondaryColor} />
          <polygon points="164,74 181,36 144,58" fill={m.secondaryColor} />
          {renderAnimeEyes(100, 140, 98, uid, m.eyeColor, evolved)}
          <polygon points="116,112 124,112 120,118" fill="#1e1b4b" />
        </g>
      );

    // 5. Lôi Giáp Ưng (Mecha Electric Hawk)
    case 'mechavolt':
      return (
        <g>
          {/* Blade Wings */}
          <polygon points="92,118 14,56 36,104 16,126 50,144 96,144" fill={m.secondaryColor} stroke="#1e1b4b" strokeWidth="3" />
          <polygon points="148,118 226,56 204,104 224,126 190,144 144,144" fill={m.secondaryColor} stroke="#1e1b4b" strokeWidth="3" />
          <polygon points="88,124 34,82 54,124" fill="#fde047" />
          <polygon points="152,124 206,82 186,124" fill="#fde047" />
          {/* Armored Body */}
          <polygon points="84,120 156,120 142,196 120,214 98,196" fill={fillBody} stroke="#1e1b4b" strokeWidth="3.5" />
          {/* Core Reactor */}
          <circle cx="120" cy="154" r={evolved ? 17 : 12} fill="#38bdf8" stroke="#ffffff" strokeWidth="3" filter={`url(#glow_${uid})`} />
          {/* Visor Head */}
          <polygon points="82,88 102,48 138,48 158,88 120,126" fill={fillBody} stroke="#1e1b4b" strokeWidth="3.5" />
          <polygon points="120,22 134,54 106,54" fill="#facc15" stroke="#1e1b4b" strokeWidth="2.5" />
          {renderAnimeEyes(103, 137, 86, uid, m.eyeColor, true)}
          {/* Beak */}
          <polygon points="112,102 128,102 120,122" fill="#facc15" stroke="#1e1b4b" strokeWidth="2.5" />
        </g>
      );

    // 6. Lôi Đế Kỵ Sĩ (Legendary Thunder Knight Boss)
    case 'raijinx':
      return (
        <g>
          {/* Raijin Drum Halo */}
          <circle cx="120" cy="108" r="82" fill="none" stroke="#facc15" strokeWidth="4" strokeDasharray="18 14" />
          {[0, 60, 120, 180, 240, 300].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const cx = 120 + Math.cos(rad) * 82;
            const cy = 108 + Math.sin(rad) * 82;
            return <circle key={deg} cx={cx} cy={cy} r="9" fill="#a855f7" stroke="#facc15" strokeWidth="2.5" />;
          })}
          {/* Shoulder Pauldrons */}
          <polygon points="50,128 84,104 94,146 60,162" fill={m.secondaryColor} stroke="#0f172a" strokeWidth="3.5" />
          <polygon points="190,128 156,104 146,146 180,162" fill={m.secondaryColor} stroke="#0f172a" strokeWidth="3.5" />
          {/* Armor Torso */}
          <polygon points="82,118 158,118 146,204 120,218 94,204" fill={fillBody} stroke="#0f172a" strokeWidth="4" />
          {/* Helmet + V-Fin Crest */}
          <polygon points="84,74 120,38 156,74 146,122 94,122" fill={fillBody} stroke="#0f172a" strokeWidth="4" />
          <polygon points="120,58 64,22 100,66" fill="#fde047" stroke="#0f172a" strokeWidth="3" />
          <polygon points="120,58 176,22 140,66" fill="#fde047" stroke="#0f172a" strokeWidth="3" />
          {evolved && <polygon points="120,12 132,54 108,54" fill="#38bdf8" filter={`url(#glow_${uid})`} />}
          {renderAnimeEyes(103, 137, 92, uid, m.eyeColor, true)}
        </g>
      );

    // 7. Băng Tuyết Thố (Ice Crystal Rabbit)
    case 'frostkit':
      return (
        <g>
          {/* Long Crystal Ears */}
          <path d="M96 68 Q62 12 88 18 Q106 38 110 68 Z" fill={m.secondaryColor} stroke="#0c4a6e" strokeWidth="3" />
          <path d="M144 68 Q178 12 152 18 Q134 38 130 68 Z" fill={m.secondaryColor} stroke="#0c4a6e" strokeWidth="3" />
          {/* Frost Cape */}
          <path d="M62 154 Q120 130 178 154 L168 206 Q120 216 72 206 Z" fill={fillAccent} stroke="#0c4a6e" strokeWidth="3" />
          {/* Body */}
          <ellipse cx="120" cy="166" rx="40" ry="34" fill={fillBody} stroke="#0c4a6e" strokeWidth="3.5" />
          {/* Head */}
          <circle cx="120" cy="102" r="42" fill={fillBody} stroke="#0c4a6e" strokeWidth="3.5" />
          {/* Snowflake gem */}
          <polygon
            points="120,66 127,76 120,86 113,76"
            fill={evolved ? '#fde047' : '#e0f2fe'}
            filter={`url(#glow_${uid})`}
          />
          {renderAnimeEyes(102, 138, 104, uid, m.eyeColor, false)}
          <path d="M115 118 Q120 123 125 118" fill="none" stroke="#0c4a6e" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );

    // 8. Hàn Tinh Cú Vương (Crystal Ice Owl)
    case 'glaciowl':
      return (
        <g>
          {/* Spread Feathered Ice Wings */}
          <path d="M84 122 L20 74 L32 138 L66 172 L90 162 Z" fill={m.secondaryColor} stroke="#0c4a6e" strokeWidth="3.5" />
          <path d="M156 122 L220 74 L208 138 L174 172 L150 162 Z" fill={m.secondaryColor} stroke="#0c4a6e" strokeWidth="3.5" />
          {/* Oval Wise Body */}
          <ellipse cx="120" cy="146" rx="46" ry="56" fill={fillBody} stroke="#0c4a6e" strokeWidth="3.5" />
          {/* Belly Crest */}
          <path d="M92 146 Q120 128 148 146 Q142 192 120 198 Q98 192 92 146 Z" fill="#e0f2fe" opacity="0.85" />
          {/* Owl Ear Tufts / Crown */}
          <polygon points="80,84 58,36 108,66" fill={m.primaryColor} stroke="#0c4a6e" strokeWidth="3.5" />
          <polygon points="160,84 182,36 132,66" fill={m.primaryColor} stroke="#0c4a6e" strokeWidth="3.5" />
          {evolved && <polygon points="120,24 136,60 120,52 104,60" fill="#fde047" filter={`url(#glow_${uid})`} />}
          <circle cx="120" cy="96" r="40" fill={fillBody} stroke="#0c4a6e" strokeWidth="3.5" />
          {renderAnimeEyes(102, 138, 96, uid, m.eyeColor, true)}
          <polygon points="113,108 127,108 120,124" fill="#facc15" stroke="#0c4a6e" strokeWidth="2.5" />
        </g>
      );

    // 9. Băng Hà Cự Long (Legendary Glacial Dragon Boss)
    case 'cryodrake':
      return (
        <g>
          {/* Crystalline Jagged Wings */}
          <polygon points="94,116 12,38 38,108 18,154 88,156" fill="#7dd3fc" stroke="#1e3a8a" strokeWidth="3.5" />
          <polygon points="146,116 228,38 202,108 222,154 152,156" fill="#7dd3fc" stroke="#1e3a8a" strokeWidth="3.5" />
          {/* Ice Spikes Back */}
          <polygon points="120,18 134,58 106,58" fill="#e0f2fe" stroke="#1e3a8a" strokeWidth="3" />
          <polygon points="78,44 62,16 96,48" fill="#a5f3fc" stroke="#1e3a8a" strokeWidth="3" />
          <polygon points="162,44 178,16 144,48" fill="#a5f3fc" stroke="#1e3a8a" strokeWidth="3" />
          {/* Body */}
          <polygon points="78,124 162,124 152,208 120,224 88,208" fill={fillBody} stroke="#1e3a8a" strokeWidth="4" />
          {/* Glacial Core */}
          <polygon points="120,140 138,164 120,188 102,164" fill="#e0f2fe" filter={`url(#glow_${uid})`} />
          {/* Sharp Dragon Head */}
          <polygon points="74,88 98,52 142,52 166,88 142,130 98,130" fill={fillBody} stroke="#1e3a8a" strokeWidth="4" />
          {renderAnimeEyes(100, 140, 88, uid, m.eyeColor, true)}
        </g>
      );

    // 10. Hỏa Tinh Sư (Flame Lion)
    case 'emberkit':
      return (
        <g>
          {/* Fiery Mane */}
          <path
            d="M120 26 L138 54 L172 40 L166 76 L202 88 L178 118 L194 150 L158 152 L144 182 L120 164 L96 182 L82 152 L46 150 L62 118 L38 88 L74 76 L68 40 L102 54 Z"
            fill={evolved ? '#fde047' : '#f97316'}
            stroke="#7c2d12"
            strokeWidth="3.5"
            filter={`url(#glow_${uid})`}
          />
          {/* Lion Body */}
          <ellipse cx="120" cy="176" rx="40" ry="30" fill={fillBody} stroke="#7c2d12" strokeWidth="3.5" />
          {/* Lion Face */}
          <circle cx="120" cy="106" r="40" fill={fillBody} stroke="#7c2d12" strokeWidth="3.5" />
          {/* Forehead Sun Mark */}
          <polygon points="120,70 128,84 120,92 112,84" fill="#fef08a" />
          {renderAnimeEyes(102, 138, 106, uid, m.eyeColor, true)}
          <polygon points="113,120 127,120 120,128" fill="#7c2d12" />
        </g>
      );

    // 11. Ngân Hà Linh Miêu (Cosmic Star Lynx)
    case 'astralynx':
      return (
        <g>
          {/* Planetary Orbit Ring */}
          <ellipse
            cx="120"
            cy="144"
            rx="88"
            ry="24"
            fill="none"
            stroke="#f472b6"
            strokeWidth={evolved ? '5' : '3.5'}
            transform="rotate(-14 120 144)"
            filter={`url(#glow_${uid})`}
          />
          {/* Body */}
          <ellipse cx="120" cy="166" rx="42" ry="34" fill={fillBody} stroke="#2e1065" strokeWidth="3.5" />
          {/* Head */}
          <polygon points="70,104 94,60 146,60 170,104 144,142 96,142" fill={fillBody} stroke="#2e1065" strokeWidth="3.5" />
          {/* Lynx Tufted Ears */}
          <polygon points="74,84 54,24 106,60" fill={m.primaryColor} stroke="#2e1065" strokeWidth="3.5" />
          <polygon points="166,84 186,24 134,60" fill={m.primaryColor} stroke="#2e1065" strokeWidth="3.5" />
          <circle cx="54" cy="24" r="7" fill="#fef08a" filter={`url(#glow_${uid})`} />
          <circle cx="186" cy="24" r="7" fill="#fef08a" filter={`url(#glow_${uid})`} />
          {/* Star Crest */}
          <polygon points="120,66 125,78 138,78 128,86 132,98 120,90 108,98 112,86 102,78 115,78" fill="#fef08a" />
          {renderAnimeEyes(100, 140, 104, uid, m.eyeColor, true)}
        </g>
      );

    // 12. Tinh Không Phượng Hoàng (Ultimate Cosmic Solar Phoenix Boss)
    case 'solaris_omega':
      return (
        <g>
          <path
            d="M104 124 L12 34 L34 94 L10 124 L42 146 L26 178 L98 156 Z"
            stroke="#7c2d12"
            strokeWidth="3.5"
            fill={evolved ? '#fde047' : '#f97316'}
          />
          <path
            d="M136 124 L228 34 L206 94 L230 124 L198 146 L214 178 L142 156 Z"
            stroke="#581c87"
            strokeWidth="3.5"
            fill={evolved ? '#c084fc' : '#a855f7'}
          />
          <path d="M104 174 L84 228 L120 200 L156 228 L136 174 Z" fill="#f97316" stroke="#431407" strokeWidth="3" />
          <ellipse cx="120" cy="144" rx="34" ry="44" fill={fillBody} stroke="#3b0764" strokeWidth="3.5" />
          <circle cx="120" cy="144" r="16" fill="#fef08a" filter={`url(#glow_${uid})`} />
          <polygon points="120,16 134,58 120,48 106,58" fill="#fde047" filter={`url(#glow_${uid})`} />
          <polygon points="94,58 76,26 108,54" fill="#f97316" />
          <polygon points="146,58 164,26 132,54" fill="#a855f7" />
          <circle cx="120" cy="88" r="34" fill={fillBody} stroke="#3b0764" strokeWidth="3.5" />
          {renderAnimeEyes(105, 135, 86, uid, m.eyeColor, true)}
          <polygon points="113,98 127,98 120,114" fill="#fde047" stroke="#431407" strokeWidth="2.5" />
        </g>
      );

    // 13. Lá Xanh Rùa Nhỏ (Forest Turtle)
    case 'forest_04':
      return (
        <g>
          {/* Mossy Shell */}
          <path d="M46 154 Q46 74 120 74 Q194 74 194 154 Z" fill={fillBody} stroke="#052e16" strokeWidth="4" />
          <path d="M62 152 Q120 118 178 152" fill="none" stroke="#86efac" strokeWidth="3" />
          {/* Sprout / Mini Tree on Shell */}
          <rect x="114" y={evolved ? 34 : 52} width="12" height={evolved ? 42 : 24} rx="5" fill="#78350f" />
          <circle cx="120" cy={evolved ? 34 : 48} r={evolved ? 26 : 16} fill="#22c55e" stroke="#052e16" strokeWidth="3" />
          {evolved && <circle cx="96" cy="48" r="16" fill="#4ade80" stroke="#052e16" strokeWidth="2.5" />}
          {evolved && <circle cx="144" cy="48" r="16" fill="#4ade80" stroke="#052e16" strokeWidth="2.5" />}
          {/* Cute Turtle Head & Feet */}
          <ellipse cx="78" cy="186" rx="18" ry="12" fill={m.secondaryColor} stroke="#052e16" strokeWidth="3" />
          <ellipse cx="162" cy="186" rx="18" ry="12" fill={m.secondaryColor} stroke="#052e16" strokeWidth="3" />
          <circle cx="120" cy="144" r="36" fill={m.secondaryColor} stroke="#052e16" strokeWidth="3.5" />
          {renderAnimeEyes(104, 136, 142, uid, m.eyeColor, false)}
          <path d="M113 158 Q120 164 127 158" fill="none" stroke="#052e16" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    // 14. Sói Dây Leo (Vine Wolf)
    case 'forest_05':
      return (
        <g>
          {/* Vine Tail */}
          <path d="M156 178 Q216 146 206 94 Q174 114 166 154 Z" fill="#2dd4bf" stroke="#042f2e" strokeWidth="3" />
          <ellipse cx="120" cy="168" rx="46" ry="34" fill={fillBody} stroke="#042f2e" strokeWidth="3.5" />
          {/* Spiky Leaf Mane */}
          <polygon points="62,126 88,158 106,138 120,164 134,138 152,158 178,126 120,114" fill={m.secondaryColor} stroke="#042f2e" strokeWidth="3" />
          {/* Wolf Head & Pointed Ears */}
          <polygon points="74,78 52,20 106,56" fill={m.primaryColor} stroke="#042f2e" strokeWidth="3.5" />
          <polygon points="166,78 188,20 134,56" fill={m.primaryColor} stroke="#042f2e" strokeWidth="3.5" />
          <polygon points="68,96 96,54 144,54 172,96 140,136 100,136" fill={fillBody} stroke="#042f2e" strokeWidth="3.5" />
          {evolved && <polygon points="120,30 130,58 110,58" fill="#fde047" filter={`url(#glow_${uid})`} />}
          {renderAnimeEyes(100, 140, 96, uid, m.eyeColor, true)}
          <polygon points="114,112 126,112 120,120" fill="#042f2e" />
        </g>
      );

    // 15. Thần Hươu Nguyệt Thảo (Moon Forest Stag Boss)
    case 'forest_06':
    // 17. Lộc Nhung Linh Thú -> Kỳ Lân Sừng Hoa
    case 'forest_08': {
      const isFlowerStag = m.id === 'forest_08';
      return (
        <g>
          {/* Regal Antlers */}
          <path d="M96 68 L62 24 M76 42 L48 44 M84 52 L80 20" stroke={isFlowerStag ? '#f472b6' : '#a7f3d0'} strokeWidth="6" strokeLinecap="round" />
          <path d="M144 68 L178 24 M164 42 L192 44 M156 52 L160 20" stroke={isFlowerStag ? '#f472b6' : '#a7f3d0'} strokeWidth="6" strokeLinecap="round" />
          {isFlowerStag ? (
            <>
              <circle cx="62" cy="24" r="9" fill="#f9a8d4" stroke="#831843" strokeWidth="2" />
              <circle cx="178" cy="24" r="9" fill="#f9a8d4" stroke="#831843" strokeWidth="2" />
              {evolved && <polygon points="120,14 128,58 112,58" fill="#fde047" filter={`url(#glow_${uid})`} />}
            </>
          ) : (
            <circle cx="120" cy="34" r="14" fill="#fef08a" filter={`url(#glow_${uid})`} />
          )}
          {/* Graceful Neck & Body */}
          <path d="M84 134 Q120 120 156 134 L164 206 Q120 218 76 206 Z" fill={fillBody} stroke="#064e3b" strokeWidth="3.5" />
          <path d="M92 146 L120 176 L148 146 Z" fill={m.secondaryColor} />
          {/* Stag Face */}
          <path d="M78 96 Q78 58 120 58 Q162 58 162 96 Q152 142 120 144 Q88 142 78 96 Z" fill={fillBody} stroke="#064e3b" strokeWidth="3.5" />
          {renderAnimeEyes(102, 138, 98, uid, m.eyeColor, evolved)}
          <ellipse cx="120" cy="120" rx="8" ry="5" fill="#064e3b" />
        </g>
      );
    }

    // 16. Mầm Nấm Phát Sáng -> Nấm Rừng Cổ Thụ (Glowing Mushroom Spirit)
    case 'forest_07':
      return (
        <g>
          {/* Glowing Mushroom Cap */}
          <path
            d={evolved ? 'M26 116 Q36 22 120 22 Q204 22 214 116 Q120 132 26 116 Z' : 'M38 114 Q50 32 120 32 Q190 32 202 114 Q120 128 38 114 Z'}
            fill={fillBody}
            stroke="#042f2e"
            strokeWidth="4"
          />
          {/* Bioluminescent Cap Spots */}
          <circle cx="80" cy="68" r="14" fill="#fef08a" filter={`url(#glow_${uid})`} opacity="0.92" />
          <circle cx="152" cy="64" r="16" fill="#99f6e4" filter={`url(#glow_${uid})`} opacity="0.92" />
          <circle cx="118" cy="46" r="10" fill="#fef08a" opacity="0.9" />
          <circle cx="176" cy="96" r="8" fill="#fef08a" opacity="0.85" />
          {/* Cute Mushroom Stem Body */}
          <path d="M78 116 Q72 198 120 206 Q168 198 162 116 Z" fill="#ecfeff" stroke="#042f2e" strokeWidth="3.5" />
          {/* Leaf Scarf */}
          <path d="M76 168 L104 184 L120 170 L136 184 L164 168 L120 192 Z" fill="#14b8a6" />
          {renderAnimeEyes(102, 140, 144, uid, m.eyeColor, false)}
          <path d="M113 158 Q120 165 127 158" fill="none" stroke="#042f2e" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    // 18. Mộc Long Thần Rừng -> Thái Cổ Thụ Long Vương
    case 'forest_09':
      return (
        <g>
          {/* Ancient Canopy Wings */}
          <path d="M90 122 L14 40 L44 108 L18 158 L92 156 Z" fill="#4ade80" stroke="#052e16" strokeWidth="4" />
          <path d="M150 122 L226 40 L196 108 L222 158 L148 156 Z" fill="#4ade80" stroke="#052e16" strokeWidth="4" />
          {/* Bark Armored Torso */}
          <polygon points="74,124 166,124 154,212 120,224 86,212" fill={fillBody} stroke="#052e16" strokeWidth="4" />
          <circle cx="120" cy="162" r="18" fill="#fde047" filter={`url(#glow_${uid})`} />
          {/* Crown Branches */}
          <path d="M88 58 L54 16 L86 38 L106 18 L120 50 L134 18 L154 38 L186 16 L152 58 Z" fill={evolved ? '#facc15' : '#22c55e'} stroke="#052e16" strokeWidth="3" />
          {/* Noble Dragon Head */}
          <polygon points="70,92 94,52 146,52 170,92 146,132 94,132" fill={fillBody} stroke="#052e16" strokeWidth="4" />
          {renderAnimeEyes(100, 140, 90, uid, m.eyeColor, true)}
          <polygon points="108,114 120,124 132,114" fill="#86efac" />
        </g>
      );

    // 19. Rô-bốt Mèo Neon
    case 'tech_04':
      return (
        <g>
          {/* Antennae */}
          <line x1="84" y1="62" x2="64" y2="24" stroke="#facc15" strokeWidth="4" strokeLinecap="round" />
          <line x1="156" y1="62" x2="176" y2="24" stroke="#facc15" strokeWidth="4" strokeLinecap="round" />
          <circle cx="64" cy="24" r="8" fill="#38bdf8" filter={`url(#glow_${uid})`} />
          <circle cx="176" cy="24" r="8" fill="#38bdf8" filter={`url(#glow_${uid})`} />
          {/* Cyber Cat Body */}
          <rect x="76" y="138" width="88" height="68" rx="22" fill={fillBody} stroke="#0f172a" strokeWidth="3.5" />
          <rect x="96" y="156" width="48" height="28" rx="8" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
          <path d="M104 170 L114 162 L124 176 L136 166" fill="none" stroke="#facc15" strokeWidth="3" strokeLinecap="round" />
          {/* Visor Head */}
          <rect x="64" y="58" width="112" height="84" rx="28" fill={fillBody} stroke="#0f172a" strokeWidth="4" />
          <rect x="76" y="76" width="88" height="46" rx="16" fill="#090d1a" stroke="#38bdf8" strokeWidth="2.5" />
          {renderAnimeEyes(100, 140, 98, uid, m.eyeColor, evolved)}
        </g>
      );

    // 20. Báo Điện Plasma
    case 'tech_05':
      return (
        <g>
          {/* Electric Tail Bolts */}
          <polygon points="154,174 220,126 188,120 222,74 156,136" fill="#38bdf8" stroke="#1e1b4b" strokeWidth="3" />
          <ellipse cx="120" cy="170" rx="46" ry="34" fill={fillBody} stroke="#1e1b4b" strokeWidth="3.5" />
          {/* Sleek Panther Ears & Head */}
          <polygon points="74,80 56,28 104,58" fill={m.primaryColor} stroke="#1e1b4b" strokeWidth="3.5" />
          <polygon points="166,80 184,28 136,58" fill={m.primaryColor} stroke="#1e1b4b" strokeWidth="3.5" />
          <polygon points="68,96 94,54 146,54 172,96 144,136 96,136" fill={fillBody} stroke="#1e1b4b" strokeWidth="3.5" />
          {/* Forehead Bolt */}
          <polygon points="122,58 110,78 122,78 116,94 134,72 122,72" fill="#facc15" filter={`url(#glow_${uid})`} />
          {renderAnimeEyes(99, 141, 98, uid, m.eyeColor, true)}
        </g>
      );

    // 21. Long Cơ Lôi Thần
    case 'tech_06':
      return (
        <g>
          {/* Mecha Plasma Wings */}
          <polygon points="94,116 14,42 42,102 14,142 94,152" fill="#6366f1" stroke="#0f172a" strokeWidth="3.5" />
          <polygon points="146,116 226,42 198,102 226,142 146,152" fill="#6366f1" stroke="#0f172a" strokeWidth="3.5" />
          <polygon points="88,122 36,80 54,126" fill="#facc15" />
          <polygon points="152,122 204,80 186,126" fill="#facc15" />
          <polygon points="78,122 162,122 150,208 120,222 90,208" fill={fillBody} stroke="#0f172a" strokeWidth="4" />
          <circle cx="120" cy="158" r="18" fill="#38bdf8" stroke="#ffffff" strokeWidth="3" filter={`url(#glow_${uid})`} />
          <polygon points="74,88 96,46 144,46 166,88 144,128 96,128" fill={fillBody} stroke="#0f172a" strokeWidth="4" />
          <polygon points="120,16 134,54 106,54" fill="#facc15" filter={`url(#glow_${uid})`} />
          {renderAnimeEyes(100, 140, 88, uid, m.eyeColor, true)}
        </g>
      );

    // 22. Pin Sóc Tia Chớp -> Sóc Bay Siêu Tụ Điện
    case 'tech_07':
      return (
        <g>
          {/* Glider Capacitor Membranes */}
          {evolved && (
            <>
              <path d="M84 126 Q24 100 32 164 Q64 176 88 168 Z" fill="#38bdf8" stroke="#1e1b4b" strokeWidth="3" />
              <path d="M156 126 Q216 100 208 164 Q176 176 152 168 Z" fill="#38bdf8" stroke="#1e1b4b" strokeWidth="3" />
            </>
          )}
          {/* Huge Fluffy Lightning Squirrel Tail */}
          <path d="M152 174 Q224 160 212 88 Q186 58 158 92 Q186 112 160 144 Z" fill="#facc15" stroke="#422006" strokeWidth="3.5" />
          <ellipse cx="116" cy="166" rx="40" ry="34" fill={fillBody} stroke="#422006" strokeWidth="3.5" />
          {/* Round Squirrel Head & Ears */}
          <circle cx="84" cy="64" r="18" fill={m.primaryColor} stroke="#422006" strokeWidth="3.5" />
          <circle cx="148" cy="64" r="18" fill={m.primaryColor} stroke="#422006" strokeWidth="3.5" />
          <circle cx="116" cy="102" r="42" fill={fillBody} stroke="#422006" strokeWidth="3.5" />
          {/* Electric Cheeks */}
          <circle cx="84" cy="116" r="10" fill="#fde047" filter={`url(#glow_${uid})`} />
          <circle cx="148" cy="116" r="10" fill="#fde047" filter={`url(#glow_${uid})`} />
          {renderAnimeEyes(100, 132, 98, uid, m.eyeColor, false)}
          <path d="M110 116 Q116 122 122 116" fill="none" stroke="#422006" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    // 23. Ưng Máy Radar -> Thần Ưng Vệ Tinh Quang
    case 'tech_08':
      return (
        <g>
          {/* Solar Satellite Wings */}
          <polygon points="88,118 12,68 24,126 68,154 92,146" fill="#2563eb" stroke="#0f172a" strokeWidth="3.5" />
          <polygon points="152,118 228,68 216,126 172,154 148,146" fill="#2563eb" stroke="#0f172a" strokeWidth="3.5" />
          <line x1="36" y1="88" x2="72" y2="140" stroke="#facc15" strokeWidth="2.5" />
          <line x1="204" y1="88" x2="168" y2="140" stroke="#facc15" strokeWidth="2.5" />
          {/* Armored Torso */}
          <polygon points="86,118 154,118 142,200 120,214 98,200" fill={fillBody} stroke="#0f172a" strokeWidth="3.5" />
          <polygon points="120,136 138,156 120,176 102,156" fill="#67e8f9" filter={`url(#glow_${uid})`} />
          {/* Radar Dish Crest & Hawk Head */}
          <circle cx="120" cy="40" r="18" fill="none" stroke="#facc15" strokeWidth="3" strokeDasharray="8 6" />
          <polygon points="82,86 102,48 138,48 158,86 120,126" fill={fillBody} stroke="#0f172a" strokeWidth="3.5" />
          {/* Radar Visor Band */}
          <rect x="86" y="76" width="68" height="22" rx="8" fill="#090d1a" stroke="#67e8f9" strokeWidth="2.5" />
          {renderAnimeEyes(103, 137, 87, uid, m.eyeColor, true)}
          <polygon points="112,102 128,102 120,122" fill="#facc15" stroke="#0f172a" strokeWidth="2.5" />
        </g>
      );

    // 24. Kỳ Lân Quang Tử -> Thiên Mã Lượng Tử Đế
    case 'tech_09':
      return (
        <g>
          {/* Quantum Energy Wings */}
          <path d="M96 124 L14 48 L36 104 L16 144 L92 152 Z" fill="#38bdf8" stroke="#1e1b4b" strokeWidth="3.5" filter={`url(#glow_${uid})`} />
          <path d="M144 124 L226 48 L204 104 L224 144 L148 152 Z" fill="#38bdf8" stroke="#1e1b4b" strokeWidth="3.5" filter={`url(#glow_${uid})`} />
          {/* Majestic Body */}
          <path d="M84 130 Q120 116 156 130 L162 208 Q120 220 78 208 Z" fill={fillBody} stroke="#1e1b4b" strokeWidth="4" />
          {/* Unicorn Mane & Horn */}
          <polygon points="120,12 132,62 108,62" fill="#fde047" stroke="#1e1b4b" strokeWidth="3" filter={`url(#glow_${uid})`} />
          <polygon points="78,76 62,36 102,60" fill={m.secondaryColor} stroke="#1e1b4b" strokeWidth="3" />
          <polygon points="162,76 178,36 138,60" fill={m.secondaryColor} stroke="#1e1b4b" strokeWidth="3" />
          <path d="M78 96 Q78 58 120 58 Q162 58 162 96 Q150 140 120 144 Q90 140 78 96 Z" fill={fillBody} stroke="#1e1b4b" strokeWidth="4" />
          {renderAnimeEyes(102, 138, 96, uid, m.eyeColor, true)}
        </g>
      );

    // 25. Chim Cánh Cụt Pha Lê
    case 'ice_04':
      return (
        <g>
          {/* Flippers */}
          <ellipse cx="64" cy="150" rx="18" ry="38" fill={fillBody} stroke="#0c4a6e" strokeWidth="3.5" transform="rotate(20 64 150)" />
          <ellipse cx="176" cy="150" rx="18" ry="38" fill={fillBody} stroke="#0c4a6e" strokeWidth="3.5" transform="rotate(-20 176 150)" />
          {/* Plump Penguin Body */}
          <ellipse cx="120" cy="148" rx="52" ry="60" fill={fillBody} stroke="#0c4a6e" strokeWidth="3.5" />
          <ellipse cx="120" cy="156" rx="34" ry="44" fill="#f0f9ff" />
          {/* Ice Scarf */}
          <rect x="76" y="114" width="88" height="16" rx="8" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="2.5" />
          {/* Crystal Crown */}
          <polygon points="96,62 108,34 120,52 132,34 144,62" fill={evolved ? '#fde047' : '#bae6fd'} stroke="#0c4a6e" strokeWidth="2.5" />
          <circle cx="120" cy="88" r="38" fill={fillBody} stroke="#0c4a6e" strokeWidth="3.5" />
          {renderAnimeEyes(104, 136, 86, uid, m.eyeColor, false)}
          <polygon points="112,96 128,96 120,110" fill="#facc15" stroke="#0c4a6e" strokeWidth="2.5" />
        </g>
      );

    // 26. Gấu Băng Cực Quang
    case 'ice_05':
      return (
        <g>
          {/* Ice Shoulder Armor */}
          <polygon points="48,136 86,112 96,158 58,172" fill="#7dd3fc" stroke="#0c4a6e" strokeWidth="3.5" />
          <polygon points="192,136 154,112 144,158 182,172" fill="#7dd3fc" stroke="#0c4a6e" strokeWidth="3.5" />
          {/* Bear Torso */}
          <ellipse cx="120" cy="166" rx="54" ry="44" fill={fillBody} stroke="#0c4a6e" strokeWidth="4" />
          <polygon points="120,142 136,162 120,182 104,162" fill="#e0f2fe" filter={`url(#glow_${uid})`} />
          {/* Round Bear Ears & Head */}
          <circle cx="80" cy="64" r="18" fill={m.secondaryColor} stroke="#0c4a6e" strokeWidth="3.5" />
          <circle cx="160" cy="64" r="18" fill={m.secondaryColor} stroke="#0c4a6e" strokeWidth="3.5" />
          <circle cx="120" cy="96" r="44" fill={fillBody} stroke="#0c4a6e" strokeWidth="4" />
          <ellipse cx="120" cy="116" rx="20" ry="14" fill="#e0f2fe" />
          <ellipse cx="120" cy="112" rx="8" ry="5" fill="#0c4a6e" />
          {renderAnimeEyes(100, 140, 92, uid, m.eyeColor, true)}
        </g>
      );

    // 27. Băng Kỵ Sĩ Tuyết Sương
    case 'ice_06':
      return (
        <g>
          {/* Frost Cape */}
          <path d="M56 124 L30 210 L120 198 L210 210 L184 124 Z" fill="#a5f3fc" stroke="#1e3a8a" strokeWidth="3.5" />
          <polygon points="82,120 158,120 146,208 120,220 94,208" fill={fillBody} stroke="#1e3a8a" strokeWidth="4" />
          {/* Ice Helm & Crest */}
          <polygon points="82,74 120,34 158,74 146,124 94,124" fill={fillBody} stroke="#1e3a8a" strokeWidth="4" />
          <polygon points="120,14 134,54 106,54" fill="#e0f2fe" filter={`url(#glow_${uid})`} />
          <polygon points="86,62 52,32 78,80" fill="#7dd3fc" stroke="#1e3a8a" strokeWidth="3" />
          <polygon points="154,62 188,32 162,80" fill="#7dd3fc" stroke="#1e3a8a" strokeWidth="3" />
          {renderAnimeEyes(102, 138, 92, uid, m.eyeColor, true)}
        </g>
      );

    // 28. Hải Cẩu Bông Tuyết -> Hải Sư Vương Băng Giá
    case 'ice_07':
      return (
        <g>
          {/* Snow Tail Fin */}
          <path d="M156 178 Q210 170 214 124 Q188 134 176 154 Q194 114 166 116 Q162 146 146 164 Z" fill={m.secondaryColor} stroke="#0c4a6e" strokeWidth="3.5" />
          {/* Seal Body */}
          <ellipse cx="116" cy="166" rx="50" ry="38" fill={fillBody} stroke="#0c4a6e" strokeWidth="3.5" />
          {/* Snowy Ruff */}
          <polygon points="72,132 94,154 116,138 138,154 160,132 116,120" fill="#f0f9ff" stroke="#7dd3fc" strokeWidth="2.5" />
          {/* Cute Seal Head */}
          <circle cx="116" cy="96" r="42" fill={fillBody} stroke="#0c4a6e" strokeWidth="3.5" />
          {/* Ice Crown on Evo */}
          {evolved && <polygon points="94,58 106,26 116,46 126,26 138,58" fill="#fde047" stroke="#0c4a6e" strokeWidth="2.5" />}
          {/* Snowball Gem */}
          <circle cx="116" cy="64" r="9" fill="#e0f2fe" filter={`url(#glow_${uid})`} />
          {renderAnimeEyes(98, 134, 96, uid, m.eyeColor, false)}
          <ellipse cx="116" cy="112" rx="7" ry="4.5" fill="#0c4a6e" />
          <path d="M106 118 Q116 124 126 118" fill="none" stroke="#0c4a6e" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );

    // 29. Tuyết Hồ Đuôi Pha Lê -> Cửu Vĩ Băng Tuyết Hồ
    case 'ice_08':
      return (
        <g>
          {/* Crystal Nine-Tails Fan */}
          {(evolved ? [-55, -32, -10, 14, 38, 58] : [-24, 24]).map((angle) => (
            <path
              key={angle}
              d="M120 170 Q100 104 120 42 Q140 104 120 170 Z"
              fill={m.secondaryColor}
              stroke="#0c4a6e"
              strokeWidth="2.5"
              opacity="0.9"
              transform={`rotate(${angle} 120 170)`}
            />
          ))}
          <ellipse cx="120" cy="170" rx="40" ry="32" fill={fillBody} stroke="#0c4a6e" strokeWidth="3.5" />
          {/* Fox Ears & Graceful Head */}
          <polygon points="74,84 48,22 106,58" fill={m.primaryColor} stroke="#0c4a6e" strokeWidth="3.5" />
          <polygon points="166,84 192,22 134,58" fill={m.primaryColor} stroke="#0c4a6e" strokeWidth="3.5" />
          <polygon points="70,100 96,58 144,58 170,100 142,138 98,138" fill={fillBody} stroke="#0c4a6e" strokeWidth="3.5" />
          <polygon points="120,66 128,78 120,90 112,78" fill="#e0f2fe" filter={`url(#glow_${uid})`} />
          {renderAnimeEyes(100, 140, 100, uid, m.eyeColor, evolved)}
          <polygon points="116,114 124,114 120,120" fill="#0c4a6e" />
        </g>
      );

    // 30. Băng Phượng Hoàng Cổ -> Thần Điểu Hàn Băng Cực
    case 'ice_09':
      return (
        <g>
          {/* Massive Glacial Phoenix Wings */}
          <path d="M102 122 L10 34 L34 94 L10 128 L44 150 L28 182 L98 158 Z" fill="#67e8f9" stroke="#0c4a6e" strokeWidth="3.5" />
          <path d="M138 122 L230 34 L206 94 L230 128 L196 150 L212 182 L142 158 Z" fill="#67e8f9" stroke="#0c4a6e" strokeWidth="3.5" />
          {/* Crystal Tail Plumes */}
          <path d="M102 174 L80 228 L120 198 L160 228 L138 174 Z" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="3" />
          <ellipse cx="120" cy="144" rx="34" ry="44" fill={fillBody} stroke="#0c4a6e" strokeWidth="3.5" />
          <polygon points="120,124 136,144 120,164 104,144" fill="#e0f2fe" filter={`url(#glow_${uid})`} />
          {/* Ice Crest Crown */}
          <polygon points="120,14 134,56 120,46 106,56" fill="#e0f2fe" filter={`url(#glow_${uid})`} />
          <circle cx="120" cy="88" r="34" fill={fillBody} stroke="#0c4a6e" strokeWidth="3.5" />
          {renderAnimeEyes(104, 136, 86, uid, m.eyeColor, true)}
          <polygon points="113,98 127,98 120,114" fill="#bae6fd" stroke="#0c4a6e" strokeWidth="2.5" />
        </g>
      );

    // 31. Cáo Lửa Sao Băng
    case 'cosmos_04':
      return (
        <g>
          {/* Comet Fire Tail */}
          <path d="M150 176 Q220 148 212 78 Q186 104 166 134 Z" fill="#facc15" stroke="#7c2d12" strokeWidth="3.5" filter={`url(#glow_${uid})`} />
          <ellipse cx="120" cy="168" rx="42" ry="34" fill={fillBody} stroke="#7c2d12" strokeWidth="3.5" />
          <polygon points="74,84 50,24 106,58" fill={m.primaryColor} stroke="#7c2d12" strokeWidth="3.5" />
          <polygon points="166,84 190,24 134,58" fill={m.primaryColor} stroke="#7c2d12" strokeWidth="3.5" />
          <polygon points="68,100 94,58 146,58 172,100 144,138 96,138" fill={fillBody} stroke="#7c2d12" strokeWidth="3.5" />
          <polygon points="120,66 126,78 138,78 128,86 132,96 120,89 108,96 112,86 102,78 114,78" fill="#fde047" />
          {renderAnimeEyes(100, 140, 100, uid, m.eyeColor, evolved)}
        </g>
      );

    // 32. Hiệp Sĩ Tinh Vân
    case 'cosmos_05':
      return (
        <g>
          {/* Starry Nebula Cloak */}
          <path d="M52 122 L28 214 L120 202 L212 214 L188 122 Z" fill="#3b0764" stroke="#a855f7" strokeWidth="3" />
          <circle cx="62" cy="176" r="4" fill="#fde047" />
          <circle cx="178" cy="184" r="4" fill="#38bdf8" />
          <polygon points="82,120 158,120 146,204 120,218 94,204" fill={fillBody} stroke="#1e1b4b" strokeWidth="4" />
          <polygon points="82,74 120,36 158,74 146,124 94,124" fill={fillBody} stroke="#1e1b4b" strokeWidth="4" />
          <ellipse cx="120" cy="48" rx="44" ry="12" fill="none" stroke="#38bdf8" strokeWidth="3" filter={`url(#glow_${uid})`} />
          {renderAnimeEyes(102, 138, 92, uid, m.eyeColor, true)}
        </g>
      );

    // 33. Thần Sư Mặt Trời
    case 'cosmos_06':
      return (
        <g>
          {/* Solar Eclipse Crown Mane */}
          <path
            d="M120 18 L142 50 L180 34 L172 74 L212 88 L184 122 L202 156 L160 156 L146 188 L120 168 L94 188 L80 156 L38 156 L56 122 L28 88 L68 74 L60 34 L98 50 Z"
            fill="#facc15"
            stroke="#991b1b"
            strokeWidth="3.5"
            filter={`url(#glow_${uid})`}
          />
          <ellipse cx="120" cy="178" rx="44" ry="30" fill={fillBody} stroke="#7f1d1d" strokeWidth="3.5" />
          <circle cx="120" cy="106" r="42" fill={fillBody} stroke="#7f1d1d" strokeWidth="4" />
          <circle cx="120" cy="76" r="10" fill="#fef08a" filter={`url(#glow_${uid})`} />
          {renderAnimeEyes(100, 140, 106, uid, m.eyeColor, true)}
          <polygon points="112,122 128,122 120,132" fill="#7f1d1d" />
        </g>
      );

    // 34. Tinh Cầu Cú Nhỏ -> Hiền Triết Cú Thiên Hà
    case 'cosmos_07':
      return (
        <g>
          {/* Galaxy Cape Wings */}
          <path d="M84 126 L22 86 L34 156 L76 180 Z" fill="#5b21b6" stroke="#1e1b4b" strokeWidth="3.5" />
          <path d="M156 126 L218 86 L206 156 L164 180 Z" fill="#5b21b6" stroke="#1e1b4b" strokeWidth="3.5" />
          <ellipse cx="120" cy="150" rx="46" ry="52" fill={fillBody} stroke="#1e1b4b" strokeWidth="3.5" />
          {/* Starry Belly */}
          <ellipse cx="120" cy="160" rx="28" ry="32" fill="#1e1b4b" />
          <circle cx="110" cy="154" r="3" fill="#fde047" />
          <circle cx="130" cy="164" r="3.5" fill="#67e8f9" />
          <circle cx="120" cy="176" r="2.5" fill="#f472b6" />
          {/* Wizard Star Hat */}
          <path d="M64 76 Q120 62 176 76 L120 14 Z" fill="#4c1d95" stroke="#fde047" strokeWidth="3" />
          <circle cx="120" cy="48" r="7" fill="#fde047" filter={`url(#glow_${uid})`} />
          <circle cx="120" cy="100" r="38" fill={fillBody} stroke="#1e1b4b" strokeWidth="3.5" />
          {renderAnimeEyes(102, 138, 100, uid, m.eyeColor, false)}
          <polygon points="113,110 127,110 120,124" fill="#facc15" stroke="#1e1b4b" strokeWidth="2.5" />
        </g>
      );

    // 35. Mèo Đen Ngân Hà -> Miêu Thần Chiêm Tinh
    case 'cosmos_08':
      return (
        <g>
          {/* Astrology Compass Halo */}
          <circle cx="120" cy="112" r="82" fill="none" stroke="#fde047" strokeWidth={evolved ? '4' : '2.5'} strokeDasharray="12 8" opacity="0.85" />
          {/* Curled Galaxy Tail */}
          <path d="M158 178 Q214 166 208 112 Q186 122 174 152" fill="none" stroke="#4c1d95" strokeWidth="14" strokeLinecap="round" />
          <circle cx="208" cy="112" r="8" fill="#fde047" filter={`url(#glow_${uid})`} />
          {/* Sleek Black Cat Body & Head */}
          <ellipse cx="120" cy="168" rx="40" ry="34" fill="#1e1b4b" stroke="#a855f7" strokeWidth="3" />
          <polygon points="74,80 56,22 104,58" fill="#1e1b4b" stroke="#a855f7" strokeWidth="3.5" />
          <polygon points="166,80 184,22 136,58" fill="#1e1b4b" stroke="#a855f7" strokeWidth="3.5" />
          <circle cx="120" cy="102" r="42" fill="#1e1b4b" stroke="#a855f7" strokeWidth="3.5" />
          {/* Crescent Moon on Forehead */}
          <path d="M114 70 A10 10 0 1 0 128 80 A8 8 0 1 1 114 70 Z" fill="#fde047" filter={`url(#glow_${uid})`} />
          {renderAnimeEyes(100, 140, 104, uid, m.eyeColor, true)}
          <path d="M115 118 Q120 123 125 118" fill="none" stroke="#f472b6" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );

    // 36. Thiên Long Chòm Sao -> Vũ Trụ Chân Long Đế
    default:
      return (
        <g>
          {/* Constellation Lines & Stars */}
          <g stroke="#fde047" strokeWidth="2.5" opacity="0.85" filter={`url(#glow_${uid})`}>
            <line x1="34" y1="68" x2="72" y2="42" />
            <line x1="206" y1="68" x2="168" y2="42" />
            <line x1="28" y1="154" x2="76" y2="178" />
            <line x1="212" y1="154" x2="164" y2="178" />
            <circle cx="34" cy="68" r="5" fill="#fde047" />
            <circle cx="206" cy="68" r="5" fill="#fde047" />
            <circle cx="28" cy="154" r="5" fill="#67e8f9" />
            <circle cx="212" cy="154" r="5" fill="#67e8f9" />
          </g>
          {/* Cosmic Dragon Wings */}
          <path d="M92 120 L16 44 L42 108 L18 152 L92 156 Z" fill="#f59e0b" stroke="#1e1b4b" strokeWidth="3.5" />
          <path d="M148 120 L224 44 L198 108 L222 152 L148 156 Z" fill="#f59e0b" stroke="#1e1b4b" strokeWidth="3.5" />
          {/* Serpentine Celestial Body */}
          <path d="M74 128 Q120 112 166 128 L156 212 Q120 226 84 212 Z" fill={fillBody} stroke="#1e1b4b" strokeWidth="4" />
          <circle cx="120" cy="160" r="18" fill="#67e8f9" filter={`url(#glow_${uid})`} />
          {/* Imperial Star Dragon Horns & Head */}
          <path d="M88 58 L54 16 L84 42 L100 18 L108 54 Z" fill="#fde047" stroke="#1e1b4b" strokeWidth="3" />
          <path d="M152 58 L186 16 L156 42 L140 18 L132 54 Z" fill="#fde047" stroke="#1e1b4b" strokeWidth="3" />
          <polygon points="70,90 94,52 146,52 170,90 146,130 94,130" fill={fillBody} stroke="#1e1b4b" strokeWidth="4" />
          {renderAnimeEyes(100, 140, 88, uid, m.eyeColor, true)}
          <polygon points="108,112 120,122 132,112" fill="#fde047" />
        </g>
      );
  }
}
