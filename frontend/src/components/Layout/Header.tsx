import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="header">
      <Link to="/" className="header-logo">
        NestPlan
      </Link>

      <nav className="header-nav">
        {user && (
          <>
            <Link to="/">Dashboard</Link>
            <Link to="/settings">Settings</Link>
            <span className="text-muted">|</span>
            <span className="text-muted">{user.username}</span>
            <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </>
        )}
      </nav>
    </header>
  );
}
