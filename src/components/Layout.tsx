import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpenCheck,
  CheckCircle2,
  ChevronsUpDown,
  FileAudio,
  History,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Mic,
  Settings,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from './BrandLogo';
import { Modal } from './Modal';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export function DashboardLayout({
  children,
  pageTitle,
  pageSubtitle: _pageSubtitle,
  unreadNotifications = 0,
}: {
  children: React.ReactNode;
  pageTitle: string;
  pageSubtitle?: string;
  unreadNotifications?: number;
}) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const desktopMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  const isAdmin = user?.role === 'admin';

  const studentNav: NavItem[] = [
    { to: '/student/dashboard', label: 'Pangunahing Panel', icon: LayoutDashboard },
    { to: '/student/speak', label: 'Simulan ang Pagsasalita', icon: Mic },
    { to: '/student/questions', label: 'Mga Tanong Ko', icon: MessageSquareQuote },
    { to: '/student/responses', label: 'Mga Tugon Ko', icon: FileAudio },
    { to: '/student/history', label: 'Kasaysayan ng Gawain', icon: History },
    { to: '/student/requests', label: 'Mensahe / Kahilingan', icon: Inbox },
  ];

  const adminNav: NavItem[] = [
    { to: '/admin/dashboard', label: 'Pangunahing Panel', icon: LayoutDashboard },
    { to: '/admin/students', label: 'Mga Account ng Mag-aaral', icon: Users },
    { to: '/admin/questions', label: 'Pamamahala ng Tanong', icon: BookOpenCheck },
    { to: '/admin/responses', label: 'Mga Tugon ng Mag-aaral', icon: FileAudio },
    { to: '/admin/evaluations', label: 'Pagsusuri ng Tugon', icon: CheckCircle2 },
    { to: '/admin/reports', label: 'Mga Ulat at Pagsusuri', icon: BarChart3 },
    { to: '/admin/requests', label: 'Mensahe / Kahilingan', icon: Inbox },
    {
      to: '/admin/notifications',
      label: 'Mga Abiso',
      icon: Bell,
      badge: unreadNotifications,
    },
    { to: '/admin/logs', label: 'Talaan ng Gawain', icon: Activity },
  ];

  const navItems = isAdmin ? adminNav : studentNav;

  useEffect(() => {
    setProfileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!profileMenuOpen) return;

    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      const insideDesktop = desktopMenuRef.current?.contains(target);
      const insideMobile = mobileMenuRef.current?.contains(target);
      if (!insideDesktop && !insideMobile) {
        setProfileMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [profileMenuOpen]);

  const requestLogout = () => {
    setProfileMenuOpen(false);
    setConfirmLogoutOpen(true);
  };

  const confirmLogout = async () => {
    setLoggingOut(true);
    try {
      setProfileMenuOpen(false);
      setMobileOpen(false);
      setConfirmLogoutOpen(false);
      navigate('/', { replace: true });
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  const isActive = (path: string) =>
    location.pathname === path || location.pathname.startsWith(path + '/');

  const initials =
    user?.fullName
      ?.split(' ')
      .map((w) => w[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'BD';

  const sectionOrLevel = isAdmin
    ? 'Tagapangasiwa ng Sistema'
    : user?.section
      ? user.gradeLevel
        ? `${user.gradeLevel} • Sek. ${user.section}`
        : `Seksyon ${user.section}`
      : user?.gradeLevel
        ? `${user.gradeLevel}${user.studentIdNumber ? ` • ${user.studentIdNumber}` : ''}`
        : user?.studentIdNumber || 'Mag-aaral';

  const renderSidebarContent = (menuRef: React.RefObject<HTMLDivElement | null>) => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <Link to={isAdmin ? '/admin/dashboard' : '/student/dashboard'}>
          <BrandLogo size="sm" />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          aria-label="Isara ang menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
          {isAdmin ? 'Pamamahala' : 'Menu ng Mag-aaral'}
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={`group flex items-center justify-between px-3 py-2 rounded-xl text-[13px] font-medium transition-all ${
                active
                  ? 'bg-brand-gradient text-white shadow-sm shadow-blue-600/20'
                  : 'text-slate-600 hover:bg-blue-50/70 hover:text-blue-700'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-white' : 'text-slate-400 group-hover:text-blue-600'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`ml-2 px-2 py-0.5 text-[10.5px] font-bold rounded-full ${
                    active ? 'bg-white text-blue-700' : 'bg-blue-600 text-white'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Name & Section Card -> Clickable menu for Profile Settings & Log Out */}
      <div
        ref={menuRef}
        className="mt-auto p-3 border-t border-slate-100 bg-slate-50/60 relative"
      >
        {profileMenuOpen && (
          <div
            role="menu"
            aria-label="Menu ng Account"
            className="absolute bottom-full left-3 right-3 mb-2 rounded-2xl bg-white border border-slate-200 shadow-xl shadow-slate-900/10 p-1.5 z-40 animate-fade-up"
          >
            <div className="px-3 py-2 border-b border-slate-100 mb-1">
              <div className="text-[12px] font-bold text-slate-900 truncate">
                {user?.fullName || 'Mag-aaral'}
              </div>
              <div className="text-[10.5px] text-slate-500 truncate">{user?.email || '—'}</div>
            </div>

            <Link
              to={isAdmin ? '/admin/settings' : '/student/profile'}
              role="menuitem"
              onClick={() => {
                setProfileMenuOpen(false);
                setMobileOpen(false);
              }}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12.5px] font-medium transition ${
                isActive(isAdmin ? '/admin/settings' : '/student/profile')
                  ? 'bg-blue-50 text-blue-700 font-semibold'
                  : 'text-slate-700 hover:bg-blue-50/70 hover:text-blue-700'
              }`}
            >
              {isAdmin ? (
                <Settings className="w-4 h-4 text-blue-600 shrink-0" />
              ) : (
                <UserCog className="w-4 h-4 text-blue-600 shrink-0" />
              )}
              <span>{isAdmin ? 'Mga Setting ng Sistema' : 'Profile at Mga Setting'}</span>
            </Link>

            <div className="my-1 border-t border-slate-100" />

            <button
              type="button"
              role="menuitem"
              onClick={requestLogout}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12.5px] font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Mag-logout</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setProfileMenuOpen((prev) => !prev)}
          aria-expanded={profileMenuOpen}
          aria-haspopup="menu"
          data-testid="sidebar-user-menu-trigger"
          className={`w-full rounded-xl p-2.5 flex items-center gap-2.5 text-left border transition cursor-pointer ${
            profileMenuOpen
              ? 'bg-blue-50/90 border-blue-200 shadow-xs'
              : 'bg-white border-slate-200/80 hover:border-blue-200 hover:bg-blue-50/40'
          }`}
        >
          <div className="w-9 h-9 rounded-full bg-brand-gradient text-white font-bold flex items-center justify-center text-[12px] shrink-0 shadow-xs">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[12.5px] font-bold text-slate-900 truncate leading-tight">
              {user?.fullName || 'Mag-aaral'}
            </div>
            <div className="text-[10.5px] text-blue-700 font-medium truncate mt-0.5">
              {sectionOrLevel}
            </div>
          </div>
          <ChevronsUpDown className="w-4 h-4 text-slate-400 shrink-0" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-[13px]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen self-start">
        {renderSidebarContent(desktopMenuRef)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            {renderSidebarContent(mobileMenuRef)}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="lg:hidden sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100"
                aria-label="Buksan ang menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <span className="font-display text-[16px] font-bold text-slate-900 truncate">
                {pageTitle}
              </span>
            </div>

            {isAdmin && (
              <Link
                to="/admin/notifications"
                className="relative p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-700 transition shrink-0"
                title="Mga Abiso"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 w-4.5 h-4.5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadNotifications > 99 ? '99+' : unreadNotifications}
                  </span>
                )}
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-7 py-5 lg:py-6">
          <div className="max-w-7xl mx-auto animate-fade-up">{children}</div>
        </main>
      </div>

      {/* Logout Confirmation Modal */}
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
            onClick={() => void confirmLogout()}
            className="px-5 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
          >
            {loggingOut ? 'Nagla-logout...' : 'Oo, Mag-logout'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
