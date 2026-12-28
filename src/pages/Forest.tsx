import { useAppStore } from '../store/useAppStore';
import { useT } from '../data/i18n';
import { playFanfare, playSuccess } from '../utils/sound';

const RIVER_COLORS = ['#8d6e63', '#607d8b', '#29b6f6', '#0288d1'];

export function Forest() {
  const { profile, language, soundOn, spendForBiome } = useAppStore();
  const t = useT(language);
  const unlockedTown = profile.trees >= 5;

  const progressScore =
    profile.trees +
    profile.riverLevel * 3 +
    profile.solarPanels * 2 +
    (profile.compostPit ? 4 : 0) +
    (profile.windmill ? 5 : 0);
  const maxScore = 18 + 9 + 8 + 4 + 5;
  const pct = Math.min(100, Math.round((progressScore / maxScore) * 100));

  function buy(key: 'tree' | 'river' | 'solar' | 'compost' | 'windmill') {
    const ok = spendForBiome(key);
    if (!ok) return;
    if (key === 'compost' || key === 'windmill') playFanfare(soundOn);
    else playSuccess(soundOn);
  }

  return (
    <section>
      <div className="section-head">
        <div>
          <h2>{t.titles.forest}</h2>
          <p className="mut" style={{ margin: 0 }}>
            {unlockedTown
              ? `Eco-Town unlocked! Campus health: ${pct}% — add Solar, Compost & Wind to reach Zero-Waste.`
              : `Plant 5 trees to unlock the Eco-Town (${profile.trees}/5).`}
          </p>
        </div>
        <div className="biome-score">
          <b>{pct}%</b>
          <small>Campus Green</small>
        </div>
      </div>

      <div className="box" style={{ padding: 0, overflow: 'hidden' }}>
        <svg viewBox="0 0 800 340" width="100%" className="biome-svg" role="img" aria-label="Living Eco-Biome">
          <defs>
            <linearGradient id="biomeSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={profile.riverLevel >= 2 ? '#4fc3f7' : '#78909c'} />
              <stop offset="100%" stopColor="#e8f5e9" />
            </linearGradient>
            <linearGradient id="hillBack" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#81c784" />
              <stop offset="100%" stopColor="#43a047" />
            </linearGradient>
            <linearGradient id="groundFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4caf50" />
              <stop offset="100%" stopColor="#2e7d32" />
            </linearGradient>
          </defs>

          <rect width="800" height="340" fill="url(#biomeSky)" />

          {/* Glowing Sun */}
          <g transform="translate(88,68)">
            <circle r="44" fill="rgba(253,216,53,0.22)" className="sun-pulse" />
            <circle r="29" fill="#fdd835" />
          </g>

          {/* Drifting Clouds */}
          <g className="cloud-drift-1" fill="rgba(255,255,255,0.88)">
            <ellipse cx="140" cy="64" rx="40" ry="15" />
            <ellipse cx="166" cy="56" rx="26" ry="14" />
            <ellipse cx="118" cy="60" rx="22" ry="12" />
          </g>
          <g className="cloud-drift-2" fill="rgba(255,255,255,0.78)">
            <ellipse cx="520" cy="48" rx="46" ry="14" />
            <ellipse cx="548" cy="40" rx="28" ry="13" />
          </g>

          {/* Soaring Birds */}
          <g className="bird-glide" fill="none" stroke="#263238" strokeWidth="2.2" strokeLinecap="round">
            <path d="M290 76 q6-7 12 0 q6-7 12 0" />
            <path d="M322 92 q5-5 10 0 q5-5 10 0" />
          </g>

          {/* Distant hills */}
          <path d="M0 218 Q180 128 380 202 T800 185 L800 340 L0 340Z" fill="url(#hillBack)" />

          {/* Wind Turbine */}
          {profile.windmill && (
            <g transform="translate(178,108)">
              <rect x="-4" y="20" width="8" height="82" fill="#eceff1" rx="3" />
              <g transform="translate(0,22)">
                <g className="windmill-spin">
                  <path d="M0 0 L-5-46 L4-44 Z" fill="#fff" stroke="#cfd8dc" strokeWidth="1" />
                  <path d="M0 0 L42 22 L38 30 Z" fill="#fff" stroke="#cfd8dc" strokeWidth="1" />
                  <path d="M0 0 L-38 24 L-42 16 Z" fill="#fff" stroke="#cfd8dc" strokeWidth="1" />
                  <circle r="6" fill="#14633a" />
                </g>
              </g>
            </g>
          )}

          {/* River */}
          <path d="M0 218 Q250 198 460 226 T800 212 L800 256 Q500 272 280 242 T0 256Z" fill={RIVER_COLORS[profile.riverLevel]} />
          <g stroke="rgba(255,255,255,0.45)" strokeWidth="2.5" strokeLinecap="round" className="river-shimmer">
            <path d="M70 234 h46" />
            <path d="M240 228 h54" />
            <path d="M440 242 h50" />
            <path d="M620 230 h56" />
          </g>

          {/* Foreground meadow */}
          <path d="M0 252 Q380 232 800 252 L800 340 L0 340Z" fill="url(#groundFront)" />

          {/* Eco-Town (unlocks at 5 trees) */}
          {unlockedTown && (
            <g transform="translate(515,134)">
              <rect x="0" y="34" width="46" height="44" fill="#fff8e1" rx="2" />
              <polygon points="-5,34 23,10 51,34" fill="#14633a" />
              <rect x="10" y="46" width="10" height="10" fill="#fdd835" />
              <rect x="26" y="46" width="10" height="10" fill="#fdd835" />
              <rect x="18" y="62" width="10" height="16" fill="#5d4037" />

              <rect x="54" y="18" width="52" height="60" fill="#e8f5e9" rx="2" />
              <polygon points="49,18 80,-4 111,18" fill="#2e9e4f" />
              <rect x="64" y="30" width="11" height="12" fill="#81d4fa" />
              <rect x="85" y="30" width="11" height="12" fill="#81d4fa" />
              <rect x="64" y="48" width="11" height="12" fill="#fdd835" />
              <rect x="85" y="48" width="11" height="12" fill="#fdd835" />

              <rect x="114" y="40" width="44" height="38" fill="#f1f8e9" rx="2" />
              <polygon points="109,40 136,20 163,40" fill="#ef6c00" />
              <rect x="128" y="52" width="14" height="12" fill="#81d4fa" />
            </g>
          )}

          {/* Compost Pit */}
          {profile.compostPit && (
            <g transform="translate(684,264)">
              <rect x="0" y="10" width="66" height="30" rx="5" fill="#5d4037" />
              <rect x="6" y="4" width="54" height="10" rx="4" fill="#8bc34a" />
              <text x="33" y="54" textAnchor="middle" fontSize="11" fill="#e8f5e9" fontWeight="700">Compost Pit</text>
            </g>
          )}

          {/* Solar Panels */}
          {Array.from({ length: profile.solarPanels }).map((_, i) => (
            <g key={i} transform={`translate(${42 + i * 56}, 272)`}>
              <rect x="0" y="0" width="40" height="22" fill="#1565c0" stroke="#e3f2fd" strokeWidth="2" transform="skewX(-12)" />
              <line x1="14" y1="0" x2="10" y2="22" stroke="#bbdefb" strokeWidth="1.2" />
              <line x1="27" y1="0" x2="23" y2="22" stroke="#bbdefb" strokeWidth="1.2" />
              <line x1="16" y1="22" x2="16" y2="36" stroke="#37474f" strokeWidth="4" />
            </g>
          ))}

          {/* Swaying Trees */}
          {Array.from({ length: profile.trees }).map((_, i) => {
            const x = 58 + (i % 9) * 74 + (i >= 9 ? 28 : 0);
            const y = i >= 9 ? 292 : 232;
            const scale = i >= 9 ? 1.12 : 0.92;
            return (
              <g key={i} transform={`translate(${x},${y}) scale(${scale})`}>
                <g className="tree-sway" style={{ animationDelay: `${(i % 5) * 0.4}s` }}>
                  <rect x="-4" y="-14" width="8" height="20" fill="#5d4037" rx="2" />
                  <circle cx="0" cy="-26" r="18" fill={i % 2 ? '#1b5e20' : '#2e7d32'} />
                  <circle cx="-6" cy="-31" r="8" fill="#66bb6a" />
                  <circle cx="8" cy="-22" r="6" fill="#43a047" />
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="btn-row" style={{ marginTop: 16 }}>
        <button className="btn" disabled={profile.coins < 10 || profile.trees >= 18} onClick={() => buy('tree')}>
          Plant Tree (10 🪙) [{profile.trees}/18]
        </button>
        <button className="btn" disabled={profile.coins < 25 || profile.riverLevel >= 3} onClick={() => buy('river')}>
          Clean River (25 🪙) [{profile.riverLevel}/3]
        </button>
        <button className="btn" disabled={profile.coins < 30 || profile.solarPanels >= 4} onClick={() => buy('solar')}>
          Solar Panel (30 🪙) [{profile.solarPanels}/4]
        </button>
        <button className="btn" disabled={profile.coins < 40 || profile.compostPit} onClick={() => buy('compost')}>
          Compost Pit (40 🪙) [{profile.compostPit ? 'Done' : '0/1'}]
        </button>
        <button className="btn lime" disabled={profile.coins < 45 || profile.windmill} onClick={() => buy('windmill')}>
          Wind Turbine (45 🪙) [{profile.windmill ? 'Done' : '0/1'}]
        </button>
      </div>
    </section>
  );
}
