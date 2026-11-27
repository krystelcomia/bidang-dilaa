import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/api';

export type AuthModalMode = 'login' | 'signup' | null;

export function AuthModals({
  mode,
  onClose,
  onSwitchMode,
}: {
  mode: AuthModalMode;
  onClose: () => void;
  onSwitchMode: (next: 'login' | 'signup') => void;
}) {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  // Login State
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Signup State
  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');
  const [section, setSection] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);
  const [regSubmitting, setRegSubmitting] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);

  const strength = useMemo(() => {
    let score = 0;
    if (regPassword.length >= 8) score++;
    if (/[A-Z]/.test(regPassword)) score++;
    if (/[a-z]/.test(regPassword)) score++;
    if (/[0-9]/.test(regPassword)) score++;
    if (/[^A-Za-z0-9]/.test(regPassword)) score++;
    return score;
  }, [regPassword]);

  const strengthLabel =
    strength <= 1
      ? 'Mahina'
      : strength <= 3
        ? 'Katamtaman'
        : strength === 4
          ? 'Malakas'
          : 'Napakalakas';

  const strengthColor =
    strength <= 1
      ? 'bg-rose-500'
      : strength <= 3
        ? 'bg-amber-500'
        : 'bg-emerald-500';

  if (!mode) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!identifier.trim() || !loginPassword) {
      setLoginError('Pakilagay ang iyong email o username at password.');
      return;
    }

    setLoginSubmitting(true);
    try {
      const loggedUser = await login(identifier.trim(), loginPassword, rememberMe);
      onClose();
      navigate(loggedUser.role === 'admin' ? '/admin/dashboard' : '/student/dashboard', {
        replace: true,
      });
    } catch (err) {
      setLoginError(
        err instanceof ApiError ? err.message : 'Hindi matagumpay ang pag-login. Pakisubukan muli.'
      );
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    if (
      !fullName.trim() ||
      !studentId.trim() ||
      !email.trim() ||
      !username.trim() ||
      !regPassword ||
      !confirmPassword
    ) {
      setRegError('Pakipunan ang lahat ng kinakailangang field (*).');
      return;
    }
    if (
      regPassword.length < 8 ||
      !/[A-Z]/.test(regPassword) ||
      !/[a-z]/.test(regPassword) ||
      !/[0-9]/.test(regPassword)
    ) {
      setRegError(
        'Ang password ay dapat may 8+ karakter at may malaking titik, maliit na titik, at numero.'
      );
      return;
    }
    if (regPassword !== confirmPassword) {
      setRegError('Hindi magkatugma ang Password at Confirm Password.');
      return;
    }

    setRegSubmitting(true);
    try {
      await register({
        fullName: fullName.trim(),
        studentId: studentId.trim(),
        email: email.trim(),
        username: username.trim(),
        password: regPassword,
        confirmPassword,
        gradeLevel: gradeLevel.trim(),
        section: section.trim(),
      });
      onClose();
      navigate('/student/dashboard', { replace: true });
    } catch (err) {
      setRegError(
        err instanceof ApiError
          ? err.message
          : 'Hindi matagumpay ang pagrehistro. Pakisubukan muli.'
      );
    } finally {
      setRegSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {mode === 'login' ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="login-modal-title"
          className="relative z-10 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border border-white/60 animate-fade-up bg-cover bg-center"
          style={{ backgroundImage: "url('/images/login-bg.jpg')" }}
        >
          <div className="absolute inset-0 bg-slate-950/35 backdrop-blur-[2px] pointer-events-none" />
          <div className="relative z-10 m-3 sm:m-4 bg-white/95 backdrop-blur-md rounded-2xl p-6 sm:p-7 shadow-xl border border-white/80">
            <div className="flex items-start justify-between gap-3 mb-5">
              <div>
                <h2
                  id="login-modal-title"
                  className="font-display text-2xl font-bold text-slate-900"
                >
                  Maligayang Pagbabalik!
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Mag-login sa iyong Bidang-Dila Student o Admin account.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Isara ang Log In"
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loginError && (
              <div
                role="alert"
                className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs sm:text-sm text-rose-700 font-medium"
              >
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="modal-identifier"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Email Address o Username
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="modal-identifier"
                    type="text"
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="username o email@school.edu.ph"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="modal-password"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    onClick={onClose}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
                  >
                    Nakalimutan ang password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="modal-password"
                    type={showLoginPass ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Ilagay ang iyong password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPass((prev) => !prev)}
                    aria-label={showLoginPass ? 'Itago ang password' : 'Ipakita ang password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Remember Me (Tandaan ako)</span>
              </label>

              <button
                type="submit"
                disabled={loginSubmitting}
                className="w-full py-3 px-4 rounded-xl bg-brand-gradient text-white font-semibold text-sm shadow-md shadow-blue-600/25 hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <span>{loginSubmitting ? 'Pumapasok...' : 'Log In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-slate-100 text-center">
              <p className="text-sm text-slate-600">
                Wala pang Student account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setLoginError(null);
                    onSwitchMode('signup');
                  }}
                  className="font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                >
                  Sign Up
                </button>
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="signup-modal-title"
          className="relative z-10 w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 sm:p-8 animate-fade-up max-h-[92vh] overflow-y-auto"
        >
          <div className="flex items-start justify-between gap-3 mb-5">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-2">
                <UserCheck className="w-3.5 h-3.5" />
                <span>Pagpaparehistro ng Mag-aaral</span>
              </div>
              <h2
                id="signup-modal-title"
                className="font-display text-2xl font-bold text-slate-900"
              >
                Gumawa ng Student Account
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Pagkatapos magrehistro, awtomatiko kang makakapasok sa iyong Student Dashboard.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Isara ang Sign Up"
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {regError && (
            <div
              role="alert"
              className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium"
            >
              {regError}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="signup-fullName"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Buong Pangalan (Full Name) *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="signup-fullName"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Maria Clara Santos"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="signup-studentId"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Student ID *
                </label>
                <div className="relative">
                  <BadgeCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="signup-studentId"
                    type="text"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="2026-00123"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                  />
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="signup-email"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="signup-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="maria.santos@school.edu.ph"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="signup-username"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Username *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="signup-username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="maria.santos"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                  />
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="signup-gradeLevel"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Baitang / Antas (Opsyonal)
                </label>
                <input
                  id="signup-gradeLevel"
                  type="text"
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value)}
                  placeholder="Hal. Baitang 10 / 1st Year"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                />
              </div>

              <div>
                <label
                  htmlFor="signup-section"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Seksyon (Opsyonal)
                </label>
                <input
                  id="signup-section"
                  type="text"
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  placeholder="Hal. Rizal"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="signup-password"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="signup-password"
                    type={showRegPass ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Min. 8 karakter"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPass((p) => !p)}
                    aria-label={showRegPass ? 'Itago ang password' : 'Ipakita ang password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showRegPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {regPassword.length > 0 && (
                  <div className="mt-2">
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${strengthColor}`}
                        style={{ width: `${(strength / 5) * 100}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Lakas ng password: <span className="font-semibold">{strengthLabel}</span>
                    </p>
                  </div>
                )}
              </div>

              <div>
                <label
                  htmlFor="signup-confirmPassword"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Kumpirmahin ang Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="signup-confirmPassword"
                    type={showRegConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulitin ang password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegConfirm((p) => !p)}
                    aria-label={
                      showRegConfirm
                        ? 'Itago ang kumpirmasyon ng password'
                        : 'Ipakita ang kumpirmasyon ng password'
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showRegConfirm ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {confirmPassword.length > 0 && regPassword === confirmPassword && (
                  <p className="text-[11px] text-emerald-600 mt-1 flex items-center gap-1 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Magkatugma ang password
                  </p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={regSubmitting}
              className="w-full mt-2 py-3 px-4 rounded-xl bg-brand-gradient text-white font-semibold text-sm shadow-md shadow-blue-600/25 hover:opacity-95 transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <span>
                {regSubmitting ? 'Ginagawa ang Account...' : 'Sign Up at Magpatuloy'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-600">
              Mayroon ka nang account?{' '}
              <button
                type="button"
                onClick={() => {
                  setRegError(null);
                  onSwitchMode('login');
                }}
                className="font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                Log In dito
              </button>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
