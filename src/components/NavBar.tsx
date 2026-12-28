import { NavLink } from 'react-router-dom';
import {
  Recycle,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Home as HomeIcon,
  Gamepad2,
  Search as SearchIcon,
  ScanLine,
  Trees,
  BarChart3,
  ShieldCheck,
  UserCircle2,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useT } from '../data/i18n';
import type { Language } from '../types/contracts';

export function NavBar() {
  const { profile, language, setLanguage, theme, toggleTheme, soundOn, toggleSound, offlineQueue } = useAppStore();
  const t = useT(language);
  const lvl = Math.floor(profile.xp / 100) + 1;

  const isCaptain = profile.role === 'captain';
  const isTeacher = profile.role === 'teacher' || profile.role === 'admin';

  return (
    <>
      <nav className="nav">
        <NavLink to={isCaptain ? '/captain' : isTeacher ? '/dashboard' : '/'} className="logo" end>
          <span className="logo-mark"><Recycle size={19} /></span>
          <span>{t.brand}</span>
        </NavLink>

        {/* Role-scoped desktop navigation! */}
        <div className="links desktop-links">
          {isTeacher ? (
            <>
              <NavLink to="/dashboard">{t.nav.dash}</NavLink>
              <NavLink to="/leaderboard">{t.nav.board}</NavLink>
              <NavLink to="/search">{t.nav.search}</NavLink>
              <NavLink to="/journey">{t.nav.journey}</NavLink>
              <NavLink to="/scan">{t.nav.scan}</NavLink>
              <NavLink to="/about">{t.nav.about}</NavLink>
            </>
          ) : isCaptain ? (
            <>
              <NavLink to="/captain">{t.nav.captain}</NavLink>
              <NavLink to="/scan">{t.nav.scan}</NavLink>
              <NavLink to="/search">{t.nav.search}</NavLink>
              <NavLink to="/leaderboard">{t.nav.board}</NavLink>
              <NavLink to="/journey">{t.nav.journey}</NavLink>
              <NavLink to="/about">{t.nav.about}</NavLink>
            </>
          ) : (
            <>
              <NavLink to="/" end>{t.nav.home}</NavLink>
              <NavLink to="/play">{t.nav.play}</NavLink>
              <NavLink to="/search">{t.nav.search}</NavLink>
              <NavLink to="/scan">{t.nav.scan}</NavLink>
              <NavLink to="/forest">{t.nav.forest}</NavLink>
              <NavLink to="/journey">{t.nav.journey}</NavLink>
              <NavLink to="/leaderboard">{t.nav.board}</NavLink>
              <NavLink to="/about">{t.nav.about}</NavLink>
            </>
          )}
        </div>

        <div className="nav-right">
          <NavLink to="/portal" className="role-pill" title="Switch portal role (demo auth)">
            <UserCircle2 size={14} />
            <span>{profile.role.toUpperCase()}</span>
          </NavLink>
          <button
            className="icon-btn"
            onClick={toggleSound}
            title={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
            aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
          >
            {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          <button
            className="icon-btn"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <select
            className="lang-select"
            aria-label="Language"
            value={language}
            onChange={(e) => setLanguage(e.target.value as Language)}
          >
            <option value="en">EN</option>
            <option value="mr">मर</option>
            <option value="hi">हिं</option>
          </select>
          {!isTeacher && !isCaptain && (
            <span className="pillstat">
              Lv <b>{lvl}</b> • <b>{profile.xp}</b> XP • <b>{profile.coins}</b> 🪙
              {offlineQueue.length > 0 && <span className="badge-warn"> • {offlineQueue.length}</span>}
            </span>
          )}
        </div>
      </nav>

      {/* Role-scoped mobile bottom tab bar */}
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {isTeacher ? (
          <>
            <NavLink to="/dashboard"><BarChart3 size={19} /><span>{t.nav.dash}</span></NavLink>
            <NavLink to="/search"><SearchIcon size={19} /><span>{t.nav.search}</span></NavLink>
            <NavLink to="/scan" className="scan-fab"><ScanLine size={21} /><span>{t.nav.scan}</span></NavLink>
            <NavLink to="/leaderboard"><ShieldCheck size={19} /><span>{t.nav.board}</span></NavLink>
            <NavLink to="/portal"><UserCircle2 size={19} /><span>{t.nav.portal}</span></NavLink>
          </>
        ) : isCaptain ? (
          <>
            <NavLink to="/captain"><ShieldCheck size={19} /><span>{t.nav.captain}</span></NavLink>
            <NavLink to="/search"><SearchIcon size={19} /><span>{t.nav.search}</span></NavLink>
            <NavLink to="/scan" className="scan-fab"><ScanLine size={21} /><span>{t.nav.scan}</span></NavLink>
            <NavLink to="/leaderboard"><BarChart3 size={19} /><span>{t.nav.board}</span></NavLink>
            <NavLink to="/portal"><UserCircle2 size={19} /><span>{t.nav.portal}</span></NavLink>
          </>
        ) : (
          <>
            <NavLink to="/" end><HomeIcon size={19} /><span>{t.nav.home}</span></NavLink>
            <NavLink to="/play"><Gamepad2 size={19} /><span>{t.nav.play}</span></NavLink>
            <NavLink to="/scan" className="scan-fab"><ScanLine size={21} /><span>{t.nav.scan}</span></NavLink>
            <NavLink to="/search"><SearchIcon size={19} /><span>{t.nav.search}</span></NavLink>
            <NavLink to="/forest"><Trees size={19} /><span>{t.nav.forest}</span></NavLink>
            <NavLink to="/portal"><UserCircle2 size={19} /><span>{t.nav.portal}</span></NavLink>
          </>
        )}
      </nav>
    </>
  );
}
