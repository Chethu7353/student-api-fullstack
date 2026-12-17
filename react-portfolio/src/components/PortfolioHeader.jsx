import vacLogo from '../assets/vac-logo.jpg';
import './PortfolioHeader.css';

export function PortfolioHeader({ apiHealthy, user, onOpenAuth, onLogout }) {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <div className="brand-block">
          <img
            src={vacLogo}
            alt="VAC Technologies"
            className="brand-logo"
            decoding="async"
          />
          <span className="brand-divider" aria-hidden="true" />
          <div className="brand-text">
            <h1 className="brand-title">ISE Department · Academic Portal</h1>
            <p className="brand-subtitle">
              Student Records Service · Express &amp; MongoDB
            </p>
          </div>
        </div>

        <div className="header-actions">
          <span
            className={`health-pill ${
              apiHealthy === true ? 'is-ok' : apiHealthy === false ? 'is-down' : ''
            }`}
            aria-live="polite"
          >
            <span className="health-dot" aria-hidden="true" />
            {apiHealthy === true
              ? 'API /health: OK'
              : apiHealthy === false
                ? 'API Offline'
                : 'Checking API...'}
          </span>

          {user ? (
            <>
              <span className="user-badge">Signed in: {user.name}</span>
              <button type="button" className="btn btn-secondary" onClick={onLogout}>
                Sign out
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-secondary" onClick={onOpenAuth}>
              Log in / Register
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
