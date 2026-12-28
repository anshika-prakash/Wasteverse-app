import { useNavigate } from 'react-router-dom';
import { GraduationCap, ShieldCheck, ClipboardCheck, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { useT } from '../data/i18n';
import type { UserRole } from '../types/contracts';

const PORTALS: {
  role: UserRole;
  title: string;
  user: string;
  targetRoute: string;
  icon: typeof GraduationCap;
  accent: string;
  summary: string;
  can: string[];
  cannot: string[];
}[] = [
  {
    role: 'student',
    title: 'Student / Family Portal',
    user: 'Aarav (Class 8C)',
    targetRoute: '/',
    icon: GraduationCap,
    accent: '#2e9e4f',
    summary: 'Daily habit-building interface for students at home (with parents) or via shared school kiosk tablets.',
    can: ['Play SWM 2016 quiz & Tricky Mode', 'Use 100-item Waste Search', 'Scan items with live AI, Barcode & Bin QR', 'Grow personal Eco-Biome & badges', 'View Class Eco-League standings'],
    cannot: ['Cannot approve/reject flagged scans', 'Cannot modify bin registry or QR codes', 'Cannot submit contamination audits'],
  },
  {
    role: 'captain',
    title: 'Eco-Captain Portal',
    user: 'Riya (Floor / Class Monitor)',
    targetRoute: '/captain',
    icon: ShieldCheck,
    accent: '#1565c0',
    summary: 'Trained student monitor (1–2 per class or floor) who solves India’s school phone ban by managing audits & quick class logging from 1 shared tablet/phone.',
    can: ['Log verified class disposals without personal student phones', 'Submit Bin Contamination Audits (updates real League %!)', 'Review & spot-check flagged scans for their floor', 'View Campus Bins & live leaderboard'],
    cannot: ['Cannot create/delete bins or rotate QR secrets', 'Cannot export full school admin CSV reports'],
  },
  {
    role: 'teacher',
    title: 'Teacher / Admin Portal',
    user: 'Prof. Deshmukh (Eco-Club Coordinator)',
    targetRoute: '/dashboard',
    icon: ClipboardCheck,
    accent: '#6a1b9a',
    summary: 'Institutional command center for principals, teachers, or housing society committees overseeing campus compliance.',
    can: ['Full Analytics (7-day trend, bin share, contamination)', 'Final Approve/Reject queue on flagged scans', 'Add new bins, deactivate bins & rotate QR signatures', 'Print laminated A4 Bin QR posters', 'Export full school CSV compliance report'],
    cannot: ['(Top institutional role — full access)'],
  },
];

export function Portal() {
  const { profile, language, switchPortalRole } = useAppStore();
  const t = useT(language);
  const navigate = useNavigate();

  function enterPortal(role: UserRole, route: string) {
    switchPortalRole(role);
    navigate(route);
  }

  return (
    <section>
      <h2>{t.titles.portal}</h2>
      <p className="mut">
        WasteVerse uses <b>3 strictly separated portals</b> with route guards and different navigation bars. (Demo auth switches instantly in-browser; the backend teammate will later swap this screen for Firebase Auth / JWT login.)
      </p>

      <div className="grid portal-grid">
        {PORTALS.map((p) => {
          const Icon = p.icon;
          const active = profile.role === p.role;
          return (
            <div
              key={p.role}
              className={`box portal-card ${active ? 'portal-active' : ''}`}
              style={{ borderTop: `6px solid ${p.accent}` }}
            >
              <div className="portal-head">
                <div className="ico" style={{ color: p.accent, background: 'var(--soft)', margin: 0 }}>
                  <Icon size={22} />
                </div>
                <div>
                  <h3 style={{ margin: 0 }}>{p.title}</h3>
                  <small className="mut">{p.user}</small>
                </div>
                {active && <span className="st verified">Active</span>}
              </div>

              <p className="mut" style={{ fontSize: 13 }}>{p.summary}</p>

              <div className="perm-block">
                <b style={{ fontSize: 12 }}>Allowed:</b>
                <ul>
                  {p.can.map((c) => (
                    <li key={c}><CheckCircle2 size={12} style={{ color: '#2e9e4f', flexShrink: 0 }} /> {c}</li>
                  ))}
                </ul>
              </div>

              <div className="perm-block mut" style={{ marginBottom: 14 }}>
                <b style={{ fontSize: 12 }}>Restricted:</b>
                <ul>
                  {p.cannot.map((c) => (
                    <li key={c}>• {c}</li>
                  ))}
                </ul>
              </div>

              <button
                className={`btn ${active ? 'secondary' : ''}`}
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => enterPortal(p.role, p.targetRoute)}
              >
                {active ? `Open ${p.role.toUpperCase()} Workspace` : `Enter as ${p.role.toUpperCase()}`} <ArrowRight size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
