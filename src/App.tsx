import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { NavBar } from './components/NavBar';
import { FeedbackLayer } from './components/FeedbackLayer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { RoleGuard } from './components/RoleGuard';
import { Home } from './pages/Home';
import { Play } from './pages/Play';
import { Search } from './pages/Search';
import { Scan } from './pages/Scan';
import { Forest } from './pages/Forest';
import { Journey } from './pages/Journey';
import { Leaderboard } from './pages/Leaderboard';
import { CaptainPortal } from './pages/CaptainPortal';
import { Dashboard } from './pages/Dashboard';
import { Portal } from './pages/Portal';
import { About } from './pages/About';
import { useAppStore } from './store/useAppStore';

export default function App() {
  const theme = useAppStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <ErrorBoundary>
      <HashRouter>
        <NavBar />
        <FeedbackLayer />
        <main className="wrap">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/portal" element={<Portal />} />
            <Route path="/play" element={<Play />} />
            <Route path="/search" element={<Search />} />
            <Route path="/scan" element={<Scan />} />
            <Route path="/forest" element={<Forest />} />
            <Route path="/journey" element={<Journey />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route
              path="/captain"
              element={
                <RoleGuard allowed={['captain']} portalName="Eco-Captain Portal">
                  <CaptainPortal />
                </RoleGuard>
              }
            />
            <Route
              path="/dashboard"
              element={
                <RoleGuard allowed={['teacher', 'admin']} portalName="Teacher & Admin Portal">
                  <Dashboard />
                </RoleGuard>
              }
            />
            <Route path="/about" element={<About />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <footer className="footer">
          WasteVerse v2 • Team GreenCode • VIT Pune • Aligned with India SWM Rules 2016
        </footer>
      </HashRouter>
    </ErrorBoundary>
  );
}
