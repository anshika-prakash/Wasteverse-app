import { NavLink } from 'react-router-dom';
import { Recycle } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useT } from '../data/i18n';
import type { Language } from '../types/contracts';

export function NavBar() {
  const { profile, language, setLanguage, offlineQueue } = useAppStore();
  const t = useT(language);
  const lvl = Math.floor(profile.xp / 100) + 1;

  return (
    <nav className="nav">
      <div className="logo"><Recycle size={22} /> {t.brand}</div>
      <div className="links">
        <NavLink to="/" end>{t.nav.home}</NavLink>
        <NavLink to="/play">{t.nav.play}</NavLink>
        <NavLink to="/scan">{t.nav.scan}</NavLink>
        <NavLink to="/forest">{t.nav.forest}</NavLink>
        <NavLink to="/journey">{t.nav.journey}</NavLink>
        <NavLink to="/leaderboard">{t.nav.board}</NavLink>
        <NavLink to="/dashboard">{t.nav.dash}</NavLink>
        <NavLink to="/about">{t.nav.about}</NavLink>
      </div>
      <div className="nav-right">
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
          {offlineQueue.length > 0 && <span className="badge-warn"> • {offlineQueue.length} queued</span>}
        </span>
      </div>
    </nav>
  );
}