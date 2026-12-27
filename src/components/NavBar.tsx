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
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useT } from '../data/i18n';
import type { Language } from '../types/contracts';

export function NavBar() {
  const { profile, language, setLanguage, theme, toggleTheme, soundOn, toggleSound, offlineQueue } = useAppStore();
  const t = useT(language);
  const lvl = Math.floor(profile.xp / 100) + 1;

  return (
    <>
      <nav className="nav">
        <NavLink to="/" className="logo" end>
          <span className="logo-mark"><Recycle size={19} /></span>
          <span>{t.brand}</span>
        </NavLink>

        <div className="links desktop-links">
          <NavLink to="/" end>{t.nav.home}</NavLink>
          <NavLink to="/play">{t.nav.play}</NavLink>
          <NavLink to="/search">{t.nav.search}</NavLink>
          <NavLink to="/scan">{t.nav.scan}</NavLink>
          <NavLink to="/forest">{t.nav.forest}</NavLink>
          <NavLink to="/journey">{t.nav.journey}</NavLink>
          <NavLink to="/leaderboard">{t.nav.board}</NavLink>
          <NavLink to="/dashboard">{t.nav.dash}</NavLink>
          <NavLink to="/about">{t.nav.about}</NavLink>
        </div>

        <div className="nav-right">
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
          <span className="pillstat">
            Lv <b>{lvl}</b> • <b>{profile.xp}</b> XP • <b>{profile.coins}</b> 🪙
            {offlineQueue.length > 0 && <span className="badge-warn"> • {offlineQueue.length}</span>}
          </span>
        </div>
      </nav>

      {/* Native-app style bottom tab bar on mobile screens */}
      <nav className="bottom-nav" aria-label="Mobile navigation">
        <NavLink to="/" end><HomeIcon size={19} /><span>{t.nav.home}</span></NavLink>
        <NavLink to="/play"><Gamepad2 size={19} /><span>{t.nav.play}</span></NavLink>
        <NavLink to="/scan" className="scan-fab"><ScanLine size={21} /><span>{t.nav.scan}</span></NavLink>
        <NavLink to="/search"><SearchIcon size={19} /><span>{t.nav.search}</span></NavLink>
        <NavLink to="/forest"><Trees size={19} /><span>{t.nav.forest}</span></NavLink>
        <NavLink to="/dashboard"><BarChart3 size={19} /><span>{t.nav.dash}</span></NavLink>
      </nav>
    </>
  );
}
