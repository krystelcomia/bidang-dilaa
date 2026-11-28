import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, LogIn, Menu, UserPlus, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';
import { Modal } from './Modal';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      setConfirmLogoutOpen(false);
      setMobileMenuOpen(false);
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  const isHome = location.pathname === '/';
  const isLogin = location.pathname === '/login';
  const isRegister = location.pathname === '/register';

  const navLinkHref = (hash: string) => (isHome ? hash : `/${hash}`);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Shared Top Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="w-full px-4 sm:px-6 h-18 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <BrandLogo size="sm" showTagline />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <Link
              to="/"
              className={`hover:text-blue-700 transition ${isHome ? 'text-blue-700' : ''}`}
            >
              Home
            </Link>
            <a href={navLinkHref('#samples')} className="hover:text-blue-700 transition">
              Halimbawang Tanong
            </a>
            <a href={navLinkHref('#features')} className="hover:text-blue-700 transition">
              Mga Tampok
            </a>
            <a href={navLinkHref('#how-it-works')} className="hover:text-blue-700 transition">
              Paano Gumagana
            </a>
          </nav>

          {/* Header Auth Actions */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    navigate(user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard')
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-gradient text-white text-sm font-semibold shadow-sm hover:opacity-95 transition cursor-pointer"
                >
                  <span>Pumunta sa Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmLogoutOpen(true)}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  Log Out
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border text-sm font-semibold transition ${
                    isLogin
                      ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-xs'
                      : 'border-blue-200 bg-white text-blue-700 hover:bg-blue-50'
                  }`}
                >
                  <LogIn className="w-4 h-4" />
                  <span>Log In</span>
                </Link>
                <Link
                  to="/register"
                  className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-sm font-semibold transition ${
                    isRegister
                      ? 'bg-blue-800 text-white shadow-sm'
                      : 'bg-brand-gradient text-white shadow-sm shadow-blue-600/20 hover:opacity-95'
                  }`}
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Sign Up</span>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Isara ang menu' : 'Buksan ang menu'}
            className="md:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-100 bg-white px-4 py-4 space-y-3 animate-fade-up">
            <div className="flex flex-col space-y-2 text-sm font-semibold text-slate-700">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-blue-700"
              >
                Home
              </Link>
              <a
                href={navLinkHref('#samples')}
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-blue-700"
              >
                Halimbawang Tanong
              </a>
              <a
                href={navLinkHref('#features')}
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-blue-700"
              >
                Mga Tampok
              </a>
              <a
                href={navLinkHref('#how-it-works')}
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-blue-700"
              >
                Paano Gumagana
              </a>
            </div>
            <div className="pt-3 border-t border-slate-100 flex gap-2.5">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate(user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard');
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold cursor-pointer"
                  >
                    Pumunta sa Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmLogoutOpen(true)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-semibold cursor-pointer"
                  >
                    Log Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 py-2.5 rounded-xl border border-blue-200 text-blue-700 text-sm font-semibold text-center"
                  >
                    Log In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex-1 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold text-center"
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">{children}</main>

      {/* Shared Footer */}
      <footer className="bg-white text-slate-700 py-6 sm:py-7 border-t border-slate-200/80">
        <div className="w-full px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <BrandLogo size="sm" showTagline />
          </Link>
          <div className="text-xs text-slate-500 text-center sm:text-right">
            <div>© {new Date().getFullYear()} BIDANG-DILA • Filipino Speaking Assessment Platform</div>
            <div className="mt-1">Husay sa Pagsasalita, Lakas sa Pagpapahayag.</div>
          </div>
        </div>
      </footer>

      <Modal
        open={confirmLogoutOpen}
        onClose={() => !loggingOut && setConfirmLogoutOpen(false)}
        title="Kumpirmahin ang Pag-logout"
      >
        <p className="text-sm text-slate-600 mb-5">
          Sigurado ka bang nais mong mag-logout sa iyong Bidang-Dila account?
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={loggingOut}
            onClick={() => setConfirmLogoutOpen(false)}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold cursor-pointer"
          >
            Kanselahin
          </button>
          <button
            type="button"
            disabled={loggingOut}
            onClick={() => void handleConfirmLogout()}
            className="px-5 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
          >
            {loggingOut ? 'Nagla-logout...' : 'Oo, Mag-logout'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
