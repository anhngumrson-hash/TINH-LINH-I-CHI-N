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
    default:
      return (
        <g>
          {/* Radiant Solar Cosmic Wings */}
          <path
            d="M104 124 L12 34 L34 94 L10 124 L42 146 L26 178 L98 156 Z"
            fill="url(#accent_solaris_omega_base)"
            stroke="#7c2d12"
            strokeWidth="3.5"
            style={{ fill: evolved ? '#fde047' : '#f97316' }}
          />
          <path
            d="M136 124 L228 34 L206 94 L230 124 L198 146 L214 178 L142 156 Z"
            stroke="#581c87"
            strokeWidth="3.5"
            style={{ fill: evolved ? '#c084fc' : '#a855f7' }}
          />
          {/* Phoenix Tail Plumes */}
          <path d="M104 174 L84 228 L120 200 L156 228 L136 174 Z" fill="#f97316" stroke="#431407" strokeWidth="3" />
          {/* Body */}
          <ellipse cx="120" cy="144" rx="34" ry="44" fill={fillBody} stroke="#3b0764" strokeWidth="3.5" />
          {/* Solar Core */}
          <circle cx="120" cy="144" r="16" fill="#fef08a" filter={`url(#glow_${uid})`} />
          {/* Phoenix Crown & Head */}
          <polygon points="120,16 134,58 120,48 106,58" fill="#fde047" filter={`url(#glow_${uid})`} />
          <polygon points="94,58 76,26 108,54" fill="#f97316" />
          <polygon points="146,58 164,26 132,54" fill="#a855f7" />
          <circle cx="120" cy="88" r="34" fill={fillBody} stroke="#3b0764" strokeWidth="3.5" />
          {renderAnimeEyes(105, 135, 86, uid, m.eyeColor, true)}
          <polygon points="113,98 127,98 120,114" fill="#fde047" stroke="#431407" strokeWidth="2.5" />
        </g>
      );
  }
}
