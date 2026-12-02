import { Link } from 'react-router-dom';
import { HiArrowLeft } from 'react-icons/hi2';
import SEOHead from '../shared/SEOHead.jsx';
import ThemeToggle from '../shared/ThemeToggle.jsx';
import useTheme from '../../hooks/useTheme.js';

/**
 * AdminAuthShell — Shared layout shell for admin authentication pages
 * (Login, Forgot Password, Reset Password, Change Password).
 */
export default function AdminAuthShell({ title, heading, subtitle, children }) {
  const { isDark } = useTheme();

  return (
    <>
      <SEOHead title={title} noindex />

      <div className="admin-login-page">
        <div className="admin-login-top-bar">
          <Link to="/" className="admin-login-back-link">
            <HiArrowLeft /> Back to Website
          </Link>
          <ThemeToggle />
        </div>

        <div className="admin-login-brand">
          <img
            src={isDark ? '/assets/logo.png' : '/assets/logo-light.png'}
            alt="Sentron Asia International"
            className="admin-login-logo"
          />
          <span className="admin-login-brand-name">Sentron Asia International CMS</span>
        </div>

        <div className="admin-login-card glass-card-light">
          <div className="admin-login-header">
            <h1 className="admin-login-title">{heading}</h1>
            {subtitle && <p className="admin-login-subtitle">{subtitle}</p>}
          </div>

          {children}
        </div>
      </div>
    </>
  );
}
