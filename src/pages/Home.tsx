import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Gamepad2,
  ScanLine,
  Trees,
  Flame,
  ShieldCheck,
  Search as SearchIcon,
  Award,
  Home as HomeIcon,
  School,
  Droplets,
  Leaf,
  PackageCheck,
  CheckSquare,
  Square,
} from 'lucide-react';
import { useAppStore, CLASS_OPTIONS, HOUSEHOLD_TASKS, todayIST } from '../store/useAppStore';
import { useT } from '../data/i18n';
import { api } from '../services/api';
import { playSuccess } from '../utils/sound';
import type { ClassStanding } from '../types/contracts';

export function Home() {
  const {
    profile,
    language,
    soundOn,
    usageMode,
    setUsageMode,
    kioskClassId,
    setKioskClassId,
    householdDoneDate,
    householdDoneIds,
    toggleHouseholdTask,
    quizRoundsDone,
    quizPerfectCount,
    correctItemsCount,
    trickyCorrectCount,
    missedItemIds,
  } = useAppStore();
  const t = useT(language);
  const [standings, setStandings] = useState<ClassStanding[]>([]);

  useEffect(() => {
    api.getLeaderboard().then(setStandings);
  }, [profile.verifiedCount, kioskClassId]);

  const lvl = Math.floor(profile.xp / 100) + 1;
  const xpInLvl = profile.xp % 100;
  const estKgDiverted = Math.round(profile.verifiedCount * 0.14 * 10) / 10;
  const estCo2Kg = Math.round(profile.verifiedCount * 0.28 * 10) / 10;
  const todayDone = householdDoneDate === todayIST() ? householdDoneIds : [];
  const activeClassStanding = standings.find((s) => s.classId === kioskClassId);
  const activeClassRank =
    [...standings].sort((a, b) => b.totalPoints - a.totalPoints).findIndex((s) => s.classId === kioskClassId) + 1;

  const badges = [
    { id: 'first', label: 'First Sort', desc: 'Sort 1 item right', unlocked: correctItemsCount >= 1 },
    { id: 'tricky', label: 'Myth Buster', desc: 'Ace 3 tricky items', unlocked: trickyCorrectCount >= 3 },
    { id: 'perfect', label: 'Zero Mistake', desc: 'Score 100% once', unlocked: quizPerfectCount >= 1 },
    { id: 'town', label: 'Town Builder', desc: 'Plant 5 trees', unlocked: profile.trees >= 5 },
    { id: 'river', label: 'River Saver', desc: 'Clean river 3/3', unlocked: profile.riverLevel >= 3 },
    { id: 'verify', label: 'Bin Pro', desc: '5 verified scans', unlocked: profile.verifiedCount >= 5 },
  ];

  return (
    <section>
      <div className="hero">
        <div className="hero-text">
          <div className="mode-pill">
            {api.mode === 'mock' ? 'REAL IN-BROWSER AI • LIVE BARCODE & QR • 3 ROLE PORTALS' : 'LIVE API CONNECTED'}
          </div>
          <h1>{t.heroTitle} <span>{t.heroAccent}</span></h1>
          <p>{t.heroSub}</p>
          <div className="hero-actions">
            <Link className="btn lime" to="/play">{t.startPlaying} →</Link>
            <Link className="btn ghost" to="/scan">{t.scanNow}</Link>
            <Link className="btn ghost" to="/search"><SearchIcon size={15} /> {t.quickSearch}</Link>
          </div>
        </div>
        <div className="hero-art">
          <svg viewBox="0 0 180 180" width="168" height="168" aria-hidden="true" className="float-slow">
            <circle cx="90" cy="90" r="78" fill="rgba(184,240,74,0.12)" />
            <circle cx="90" cy="90" r="64" fill="rgba(184,240,74,0.18)" />
            <circle cx="90" cy="90" r="50" fill="#1e8242" stroke="#b8f04a" strokeWidth="4" />
            <path d="M56 84c14-18 32-24 44-8 8 10 22 4 28-6M60 112c16 14 44 16 62-4" fill="none" stroke="#b8f04a" strokeWidth="6" strokeLinecap="round" />
            <circle cx="72" cy="70" r="8" fill="#d9f99d" />
            <path d="M126 42c16-4 28 8 24 24-16 4-28-8-24-24z" fill="#b8f04a" />
          </svg>
        </div>
      </div>

      {/* Real Deployment Mode Switch (genuinely alters Home & Scan!) */}
      <div className="box usage-strip">
        <div>
          <b>Deployment Mode</b>
          <p className="mut" style={{ margin: '2px 0 0', fontSize: 12 }}>
            {usageMode === 'home'
              ? 'Home Mode: daily family segregation check-in + household bin QRs inside Scan.'
              : 'School Kiosk Mode: shared corridor tablet with class tagging + campus bin QRs inside Scan.'}
          </p>
        </div>
        <div className="tabs" style={{ margin: 0 }}>
          <button className={usageMode === 'home' ? 'on' : ''} onClick={() => setUsageMode('home')}>
            <HomeIcon size={14} /> {t.homeMode}
          </button>
          <button className={usageMode === 'kiosk' ? 'on' : ''} onClick={() => setUsageMode('kiosk')}>
            <School size={14} /> {t.captainMode}
          </button>
        </div>
      </div>

      {/* Mode-Specific Interactive Panel! */}
      {usageMode === 'home' ? (
        <div className="box mode-panel">
          <div className="section-head" style={{ marginBottom: 8 }}>
            <div>
              <h3 style={{ margin: 0 }}>Today’s Family Segregation Check-In</h3>
              <small className="mut">Completed {todayDone.length} / {HOUSEHOLD_TASKS.length} habits today • Updates streak & EcoCoins!</small>
            </div>
            <Link className="chip on" to="/scan">Open Home Bin QR →</Link>
          </div>
          <div className="task-grid">
            {HOUSEHOLD_TASKS.map((task) => {
              const checked = todayDone.includes(task.id);
              return (
                <button
                  key={task.id}
                  className={`task-item ${checked ? 'checked' : ''}`}
                  disabled={checked}
                  onClick={() => {
                    toggleHouseholdTask(task.id);
                    playSuccess(soundOn);
                  }}
                >
                  {checked ? <CheckSquare size={18} color="#2e9e4f" /> : <Square size={18} />}
                  <span style={{ flex: 1, textAlign: 'left' }}>{task.label}</span>
                  <small className="task-reward">{checked ? 'Done' : `+${task.xp} XP`}</small>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="box mode-panel kiosk-panel">
          <div className="section-head" style={{ marginBottom: 8 }}>
            <div>
              <h3 style={{ margin: 0 }}>Shared School Corridor Kiosk</h3>
              <small className="mut">No student phone needed! Select your class below — every scan awards points to that class.</small>
            </div>
            <select className="inline-select" value={kioskClassId} onChange={(e) => setKioskClassId(e.target.value)}>
              {CLASS_OPTIONS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="stats4" style={{ margin: '10px 0 6px' }}>
            <div className="stat"><b>#{activeClassRank || '—'}</b><small>League Rank</small></div>
            <div className="stat"><b>{activeClassStanding?.totalPoints ?? '—'}</b><small>Class Points</small></div>
            <div className="stat"><b>{activeClassStanding?.verifiedCount ?? '—'}</b><small>Verified Scans</small></div>
            <div className="stat"><b>{activeClassStanding?.contaminationRate ?? '—'}%</b><small>Contamination</small></div>
          </div>
          <div className="btn-row" style={{ justifyContent: 'flex-start', marginTop: 10 }}>
            <Link className="btn" to="/scan"><ScanLine size={15} /> Log Disposal for {activeClassStanding?.className ?? kioskClassId}</Link>
            <Link className="btn secondary" to="/leaderboard">View Eco-League</Link>
          </div>
        </div>
      )}

      <div className="stats4">
        <div className="stat"><b>{lvl}</b><small>Level</small></div>
        <div className="stat"><b>{profile.xp}</b><small>Total XP</small></div>
        <div className="stat"><b>{profile.coins}</b><small>EcoCoins</small></div>
        <div className="stat">
          <b><Flame size={20} style={{ verticalAlign: 'middle', color: '#ef6c00' }} /> {profile.streak}</b>
          <small>Day streak ({profile.streakFreezes} freeze)</small>
        </div>
      </div>

      <div className="grid">
        <Link className="box card-link" to="/play">
          <div className="ico"><Gamepad2 /></div>
          <h3>1. Play & Learn</h3>
          <p className="mut">100 SWM-aligned items with tricky traps, sound feedback & spaced repetition ({missedItemIds.length} queued).</p>
        </Link>
        <Link className="box card-link" to="/scan">
          <div className="ico"><ScanLine /></div>
          <h3>2. Scan & Verify</h3>
          <p className="mut">Real on-device AI photo recognition + live Open Food Facts barcode lookup + signed Bin QR check.</p>
        </Link>
        <Link className="box card-link" to="/forest">
          <div className="ico"><Trees /></div>
          <h3>3. Grow Eco-Biome</h3>
          <p className="mut">Plant animated trees, clean the river, add solar panels, compost pit & wind turbine.</p>
        </Link>
      </div>

      <div className="two">
        <div className="box">
          <h3>Level {lvl} Progress</h3>
          <p className="mut">{xpInLvl} / 100 XP to Level {lvl + 1}</p>
          <div className="bar"><div style={{ width: `${xpInLvl}%` }} /></div>
          <div className="impact-mini">
            <div><PackageCheck size={16} /> <b>{profile.verifiedCount}</b><span>Verified</span></div>
            <div><Leaf size={16} /> <b>{estKgDiverted} kg</b><span>Est. diverted*</span></div>
            <div><Droplets size={16} /> <b>{estCo2Kg} kg</b><span>Est. CO₂e*</span></div>
          </div>
          <small className="mut" style={{ display: 'block', marginTop: 8 }}>*Illustrative estimate (0.14 kg waste, 0.28 kg CO₂e per verified scan).</small>
        </div>

        <div className="box">
          <h3>Dynamic Challenges</h3>
          <p className="chal-row"><b>Complete 3 Quiz Rounds:</b> {Math.min(quizRoundsDone, 3)} / 3</p>
          <div className="bar"><div style={{ width: `${Math.min(100, (quizRoundsDone / 3) * 100)}%` }} /></div>
          <p className="chal-row"><b>Score 100% Once:</b> {Math.min(quizPerfectCount, 1)} / 1</p>
          <div className="bar"><div style={{ width: `${quizPerfectCount >= 1 ? 100 : 0}%` }} /></div>
          <p className="chal-row"><b>Verify 5 Real Disposals:</b> {Math.min(profile.verifiedCount, 5)} / 5</p>
          <div className="bar"><div style={{ width: `${Math.min(100, (profile.verifiedCount / 5) * 100)}%` }} /></div>
        </div>
      </div>

      <div className="box">
        <h3><Award size={18} style={{ verticalAlign: 'middle', marginRight: 6, color: 'var(--g)' }} />Achievements</h3>
        <div className="badge-grid">
          {badges.map((b) => (
            <div className={`ach-badge ${b.unlocked ? 'unlocked' : ''}`} key={b.id}>
              <Award size={18} />
              <div>
                <b>{b.label}</b>
                <small>{b.desc}</small>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="box role-strip" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldCheck size={18} />
          <span>Current portal: <b>{profile.role.toUpperCase()}</b> ({profile.displayName}). Eco-Captain & Teacher portals are access-guarded.</span>
        </div>
        <Link className="btn secondary" to="/portal">Switch Portal / Role →</Link>
      </div>
    </section>
  );
}
