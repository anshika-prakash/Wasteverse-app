import { useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { NavBar } from './components/NavBar';
import { FeedbackLayer } from './components/FeedbackLayer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Home } from './pages/Home';
import { Play } from './pages/Play';
import { Search } from './pages/Search';
import { Scan } from './pages/Scan';
import { Forest } from './pages/Forest';
import { Journey } from './pages/Journey';
import { Leaderboard } from './pages/Leaderboard';
import { Dashboard } from './pages/Dashboard';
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
            <Route path="/play" element={<Play />} />
            <Route path="/search" element={<Search />} />
            <Route path="/scan" element={<Scan />} />
            <Route path="/forest" element={<Forest />} />
            <Route path="/journey" element={<Journey />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/dashboard" element={<Dashboard />} />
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
