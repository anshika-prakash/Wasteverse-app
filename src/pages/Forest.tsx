import { useAppStore } from '../store/useAppStore';

const RIVER_COLORS = ['#8d6e63', '#607d8b', '#29b6f6', '#0288d1'];

export function Forest() {
  const { profile, spendForBiome } = useAppStore();
  const unlockedTown = profile.trees >= 5;

  return (
    <section>
      <h2>My Eco-Biome</h2>
      <p className="mut">
        {unlockedTown
          ? 'Eco-Town unlocked! Add solar panels and a compost pit to achieve Zero-Waste Campus.'
          : `Plant 5 trees to unlock the Eco-Town (${profile.trees}/5).`}
      </p>

      <div className="box" style={{ padding: 0, overflow: 'hidden' }}>
        <svg viewBox="0 0 800 320" width="100%" style={{ display: 'block' }} role="img" aria-label="Eco-Biome">
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#64b5f6" />
              <stop offset="100%" stopColor="#e3f2fd" />
            </linearGradient>
          </defs>
          <rect width="800" height="320" fill="url(#sky)" />
          <circle cx="85" cy="65" r="34" fill="#fdd835" />
          <g fill="rgba(255,255,255,0.85)">
            <ellipse cx="260" cy="68" rx="46" ry="18" />
            <ellipse cx="290" cy="62" rx="28" ry="16" />
            <ellipse cx="590" cy="54" rx="52" ry="18" />
          </g>
          <path d="M0 210 Q200 130 420 205 T800 190 L800 320 L0 320Z" fill="#66bb6a" />
          <path d="M0 215 Q260 195 450 220 T800 210 L800 245 Q500 258 300 232 T0 245Z" fill={RIVER_COLORS[profile.riverLevel]} />
          <path d="M0 242 Q380 226 800 242 L800 320 L0 320Z" fill="#43a047" />
          {unlockedTown && (
            <g transform="translate(520,136)">
              <rect x="0" y="34" width="44" height="40" fill="#fff8e1" rx="2" />
              <polygon points="-4,34 22,12 48,34" fill="#14633a" />
              <rect x="52" y="20" width="48" height="54" fill="#e8f5e9" rx="2" />
              <polygon points="48,20 76,0 104,20" fill="#2e9e4f" />
              <rect x="108" y="40" width="42" height="34" fill="#f1f8e9" rx="2" />
              <polygon points="104,40 129,22 154,40" fill="#ef6c00" />
            </g>
          )}
          {profile.compostPit && (
            <g transform="translate(690,248)">
              <rect x="0" y="8" width="58" height="28" rx="4" fill="#5d4037" />
              <rect x="6" y="4" width="46" height="8" rx="3" fill="#7cb342" />
              <text x="29" y="50" textAnchor="middle" fontSize="11" fill="#fff" fontWeight="600">Compost</text>
            </g>
          )}
          {Array.from({ length: profile.solarPanels }).map((_, i) => (
            <g key={i} transform={`translate(${40 + i * 54}, 256)`}>
              <rect x="0" y="0" width="38" height="20" fill="#1565c0" stroke="#e3f2fd" strokeWidth="2" transform="skewX(-12)" />
              <line x1="16" y1="20" x2="16" y2="34" stroke="#37474f" strokeWidth="4" />
            </g>
          ))}
          {Array.from({ length: profile.trees }).map((_, i) => {
            const x = 60 + (i % 9) * 72 + (i >= 9 ? 28 : 0);
            const y = i >= 9 ? 278 : 226;
            return (
              <g key={i} transform={`translate(${x},${y})`}>
                <rect x="-4" y="-12" width="8" height="18" fill="#5d4037" />
                <circle cx="0" cy="-24" r="16" fill={i % 2 ? '#1b5e20' : '#2e7d32'} />
                <circle cx="-5" cy="-28" r="6" fill="#66bb6a" />
              </g>
            );
          })}
        </svg>
      </div>

      <div className="btn-row" style={{ marginTop: 16 }}>
        <button className="btn" disabled={profile.coins < 10 || profile.trees >= 18} onClick={() => spendForBiome('tree')}>
          Plant Tree (10 🪙) [{profile.trees}/18]
        </button>
        <button className="btn" disabled={profile.coins < 25 || profile.riverLevel >= 3} onClick={() => spendForBiome('river')}>
          Clean River (25 🪙) [{profile.riverLevel}/3]
        </button>
        <button className="btn" disabled={profile.coins < 30 || profile.solarPanels >= 4} onClick={() => spendForBiome('solar')}>
          Add Solar Panel (30 🪙) [{profile.solarPanels}/4]
        </button>
        <button className="btn" disabled={profile.coins < 40 || profile.compostPit} onClick={() => spendForBiome('compost')}>
          Build Compost Pit (40 🪙) [{profile.compostPit ? 'Done' : '0/1'}]
        </button>
      </div>
    </section>
  );
}