import { Link, useNavigate } from 'react-router-dom';
import { Lock, ArrowRight } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { UserRole } from '../types/contracts';

interface Props {
  allowed: UserRole[];
  portalName: string;
  children: React.ReactNode;
}

export function RoleGuard({ allowed, portalName, children }: Props) {
  const { profile, switchPortalRole } = useAppStore();
  const navigate = useNavigate();

  if (allowed.includes(profile.role)) {
    return <>{children}</>;
  }

  const requiredLabel = allowed.join(' / ');

  return (
    <section>
      <div className="box locked-portal">
        <div className="lock-circle"><Lock size={28} /></div>
        <h2>Access Restricted</h2>
        <p className="mut">
          You are currently signed in as <b>{profile.role.toUpperCase()}</b> ({profile.displayName}).<br />
          The <b>{portalName}</b> requires <b>{requiredLabel.toUpperCase()}</b> permissions.
        </p>
        <p className="mut" style={{ fontSize: 12 }}>
          In production, this route is enforced by backend JWT / Firebase Auth claims. For testing the website now, you can switch demo portals below:
        </p>
        <div className="btn-row" style={{ marginTop: 14 }}>
          <button
            className="btn"
            onClick={() => {
              switchPortalRole(allowed[0]);
              navigate(allowed[0] === 'captain' ? '/captain' : allowed[0] === 'teacher' ? '/dashboard' : '/');
            }}
          >
            Switch to {allowed[0].toUpperCase()} Demo Portal <ArrowRight size={15} />
          </button>
          <Link className="btn secondary" to="/portal">Open Role Switcher</Link>
          <Link className="btn secondary" to="/">Back Home</Link>
        </div>
      </div>
    </section>
  );
}
