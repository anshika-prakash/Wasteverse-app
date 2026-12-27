import { Link } from 'react-router-dom';
import { Gamepad2, ScanLine, Trees, Flame, ShieldCheck } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useT } from '../data/i18n';
import { api } from '../services/api';

export function Home() {
  const { profile, language, quizRoundsDone, quizPerfectCount, missedItemIds, setDemoRole } = useAppStore();
  const t = useT(language);
  const lvl = Math.floor(profile.xp / 100) + 1;
  const xpInLvl = profile.xp % 100;

  return (
    <section>
      <div className="hero">
        <div className="hero-text">
          <div className="mode-pill">
            {api.mode === 'mock' ? 'DEMO MODE (Mock Backend • Real QR & Barcode)' : 'LIVE API CONNECTED'}
          </div>
          <h1>{t.heroTitle} <span>{t.heroAccent}</span></h1>
          <p>{t.heroSub}</p>
          <div className="btn-row" style={{ justifyContent: 'flex-start' }}>
            <Link className="btn lime" to="/play">{t.startPlaying} →</Link>
            <Link className="btn ghost" to="/scan">{t.scanNow}</Link>
          </div>
        </div>
        <div className="hero-art">
          <svg viewBox="0 0 180 180" width="160" height="160" aria-hidden="true">
            <circle cx="90" cy="90" r="70" fill="rgba(184,240,74,0.18)" />
            <circle cx="90" cy="90" r="52" fill="#2e9e4f" stroke="#b8f04a" strokeWidth="4" />
            <path d="M58 84c12-18 32-24 44-8 8 10 22 4 28-6M60 112c16 14 44 16 62-4" fill="none" stroke="#b8f04a" strokeWidth="6" strokeLinecap="round" />
            <circle cx="72" cy="70" r="8" fill="#d9f99d" />
            <circle cx="112" cy="108" r="10" fill="#86efac" />
          </svg>
        </div>
      </div>

      <div className="stats4">
        <div className="stat"><b>{lvl}</b><small>Level</small></div>
        <div className="stat"><b>{profile.xp}</b><small>Total XP</small></div>
        <div className="stat"><b>{profile.coins}</b><small>EcoCoins</small></div>
        <div className="stat"><b><Flame size={22} style={{ verticalAlign: 'middle', color: '#ef6c00' }} /> {profile.streak}</b><small>Day streak ({profile.streakFreezes} freeze)</small></div>
      </div>

      <div className="grid">
        <Link className="box card-link" to="/play"><div className="ico"><Gamepad2 /></div><h3>1. Play</h3><p className="mut">India SWM-aligned mini-game with explanations & spaced repetition ({missedItemIds.length} items queued for review).</p></Link>
        <Link className="box card-link" to="/scan"><div className="ico"><ScanLine /></div><h3>2. Scan</h3><p className="mut">Real webcam Bin QR + Product Barcode lookup + backend-ready AI Item Scanner.</p></Link>
        <Link className="box card-link" to="/forest"><div className="ico"><Trees /></div><h3>3. Grow</h3><p className="mut">Spend EcoCoins on your SVG Eco-Biome: trees, clean river, solar panels & compost pit.</p></Link>
      </div>

      <div className="two">
        <div className="box">
          <h3>Level {lvl} progress</h3>
          <p className="mut">{xpInLvl} / 100 XP to next level</p>
          <div className="bar"><div style={{ width: `${xpInLvl}%` }} /></div>
          <p className="mut" style={{ marginTop: 12 }}>Verified real disposals: <b>{profile.verifiedCount}</b></p>
        </div>
        <div className="box">
          <h3>Dynamic Challenges</h3>
          <p className="chal-row"><b>Complete 3 Quiz Rounds:</b> {Math.min(quizRoundsDone, 3)} / 3</p>
          <div className="bar"><div style={{ width: `${Math.min(100, (quizRoundsDone / 3) * 100)}%` }} /></div>
          <p className="chal-row"><b>Score 100% Once:</b> {Math.min(quizPerfectCount, 1)} / 1</p>
          <div className="bar"><div style={{ width: `${quizPerfectCount >= 1 ? 100 : 0}%` }} /></div>
          <p className="chal-row"><b>Verify 5 Disposals:</b> {Math.min(profile.verifiedCount, 5)} / 5</p>
          <div className="bar"><div style={{ width: `${Math.min(100, (profile.verifiedCount / 5) * 100)}%` }} /></div>
        </div>
      </div>

      {api.mode === 'mock' && (
        <div className="box role-strip">
          <ShieldCheck size={18} />
          <span>Demo role preview (switch anytime):</span>
          {(['student', 'captain', 'teacher'] as const).map((r) => (
            <button key={r} className={`chip ${profile.role === r ? 'on' : ''}`} onClick={() => setDemoRole(r)}>
              {r}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}