import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Languages,
  Lock,
  Mic,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';

const PORTAL_GUIDES = {
  student: {
    badge: 'Student Portal Access',
    title: 'Handa nang magsanay at magsalita sa wikang Filipino.',
    description:
      'Mag-log in upang masagutan ang mga nakatalagang tanong sa Tagalog, makita ang live speech transcription (fil-PH), at masubaybayan ang iyong marka at puna.',
    highlights: [
      {
        icon: Mic,
        title: 'Live Tagalog Speech-to-Text',
        text: 'Agarang pagkilala ng binibigkas na salitang Filipino habang nagre-record.',
      },
      {
        icon: Award,
        title: 'Puna at Marka ng Guro',
        text: 'Pakinggan muli ang iyong boses at tingnan ang detalyadong pagsusuri.',
      },
      {
        icon: ShieldCheck,
        title: 'Ligtas na Kasaysayan',
        text: 'Naka-imbak nang maayos ang bawat naisumiteng sagot at aktibidad.',
      },
    ],
  },
  admin: {
    badge: 'Admin & Educator Portal',
    title: 'Pamahalaan ang mga mag-aaral, tanong, at pagtatasa.',
    description:
      'Mag-log in bilang Admin upang lumikha ng mga tanong sa Tagalog, pakinggan ang voice recordings ng mga mag-aaral, magbigay ng marka, at mag-export ng ulat.',
    highlights: [
      {
        icon: Users,
        title: 'Pamamahala ng Mag-aaral',
        text: 'Tingnan, i-activate, at subaybayan ang pakikilahok ng bawat estudyante.',
      },
      {
        icon: Languages,
        title: 'Audio Playback Studio',
        text: 'Direktang pakinggan ang boses at ihambing sa awtomatikong transkripsyon.',
      },
      {
        icon: ShieldCheck,
        title: 'Analytics at Exports',
        text: 'May real-time na tsart at ma-e-export na Excel (.xlsx) at PDF reports.',
      },
    ],
  },
};

const EQ_HEIGHTS = [28, 52, 38, 76, 48, 92, 64, 40, 82, 56, 95, 68, 44, 78, 50, 86, 60, 36, 72];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [portalPreview, setPortalPreview] = useState<'student' | 'admin'>('student');

  const activeGuide = PORTAL_GUIDES[portalPreview];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!identifier.trim() || !password) {
      setError('Pakilagay ang iyong email o username at password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedUser = await login(identifier.trim(), password, rememberMe);
      navigate(loggedUser.role === 'admin' ? '/admin/dashboard' : '/student/dashboard', {
        replace: true,
      });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Hindi matagumpay ang pag-login. Pakisubukan muli.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="flex-1 grid lg:grid-cols-12 bg-slate-950">
        {/* Left Creative Blue Showcase Panel */}
        <div className="lg:col-span-6 xl:col-span-7 bg-hero-mesh text-white p-7 sm:p-10 lg:p-12 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute inset-0 bg-dot-grid opacity-55 pointer-events-none" />
          <div className="absolute -right-24 -top-24 w-96 h-96 rounded-full bg-sky-400/15 blur-3xl pointer-events-none" />
          <div className="absolute -left-24 bottom-8 w-80 h-80 rounded-full bg-indigo-400/20 blur-3xl pointer-events-none" />

          <svg
            viewBox="0 0 500 500"
            className="absolute -right-24 bottom-[-7rem] w-[28rem] h-[28rem] text-sky-300/10 pointer-events-none"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="250" cy="250" r="95" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="250" cy="250" r="145" stroke="currentColor" strokeWidth="1" strokeDasharray="6 6" />
            <circle cx="250" cy="250" r="195" stroke="currentColor" strokeWidth="1" />
          </svg>

          <div className="relative z-10 max-w-2xl my-auto space-y-6 py-4">
            {/* Portal Role Guide Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-400/15 border border-sky-300/30 text-xs font-semibold text-sky-100 backdrop-blur-sm">
                <Sparkles className="w-3.5 h-3.5 text-sky-300" />
                <span>{activeGuide.badge}</span>
              </div>

              <div className="inline-flex rounded-full bg-white/10 border border-white/20 p-1 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => setPortalPreview('student')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                    portalPreview === 'student'
                      ? 'bg-white text-blue-800 shadow-xs'
                      : 'text-blue-100 hover:text-white'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Mag-aaral</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPortalPreview('admin')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                    portalPreview === 'admin'
                      ? 'bg-white text-blue-800 shadow-xs'
                      : 'text-blue-100 hover:text-white'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Admin / Guro</span>
                </button>
              </div>
            </div>

            <div>
              <h1 className="font-display text-3xl sm:text-4xl xl:text-[2.65rem] font-extrabold leading-[1.12] tracking-tight">
                {activeGuide.title}
              </h1>
              <p className="mt-3 text-blue-100/90 text-sm sm:text-base leading-relaxed max-w-xl">
                {activeGuide.description}
              </p>
            </div>

            {/* Live Acoustic Status Bar */}
            <div className="rounded-2xl bg-white/[0.09] border border-white/20 backdrop-blur-xl p-4 shadow-xl shadow-blue-950/30">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shrink-0 shadow-md shadow-sky-500/30">
                  <Mic className="w-5 h-5 text-white" />
                </div>
                <div
                  className="flex items-center justify-between gap-1 h-7 flex-1 min-w-0 overflow-hidden"
                  aria-hidden="true"
                >
                  {EQ_HEIGHTS.map((h, i) => (
                    <span
                      key={i}
                      className="w-1.5 rounded-full bg-gradient-to-t from-blue-400 to-sky-200 animate-eq-bar shrink-0"
                      style={{
                        height: `${h}%`,
                        animationDelay: `${i * 0.07}s`,
                      }}
                    />
                  ))}
                </div>
                <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/15 border border-emerald-300/30 text-[11px] font-semibold text-emerald-200 shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>fil-PH Engine Ready</span>
                </span>
              </div>
            </div>

            {/* 3 Highlight Cards */}
            <div className="grid sm:grid-cols-3 gap-3.5">
              {activeGuide.highlights.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl bg-white/[0.09] hover:bg-white/[0.14] border border-white/15 p-4 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5"
                  >
                    <div className="w-8 h-8 rounded-xl bg-sky-400/20 border border-sky-300/25 text-sky-200 flex items-center justify-center mb-2.5">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="font-display font-bold text-sm text-white">{item.title}</div>
                    <p className="text-xs text-blue-100/85 mt-1 leading-relaxed">{item.text}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Login Form Panel with Student Illustration Background */}
        <div
          className="lg:col-span-6 xl:col-span-5 relative flex items-center justify-center p-6 sm:p-10 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/images/login-bg.jpg')" }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950/35 via-blue-950/20 to-slate-900/40 backdrop-blur-[1.5px] pointer-events-none" />

          <div className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-md rounded-3xl shadow-2xl shadow-blue-950/30 border border-white/80 p-7 sm:p-9 animate-fade-up">
            <div className="mb-7">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Maligayang Pagbabalik!
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Mag-log in sa iyong Bidang-Dila Student o Admin account.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="identifier"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Email Address o Username
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="identifier"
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
                    htmlFor="password"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
                  >
                    Nakalimutan ang password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Ilagay ang iyong password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Itago ang password' : 'Ipakita ang password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
                disabled={submitting}
                className="w-full py-3 px-4 rounded-xl bg-brand-gradient text-white font-semibold text-sm shadow-md shadow-blue-600/25 hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <span>{submitting ? 'Pumapasok...' : 'Log In'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-7 pt-6 border-t border-slate-100 text-center">
              <p className="text-sm text-slate-600">
                Wala pang Student account?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-blue-600 hover:text-blue-700 hover:underline"
                >
                  Sign Up
                </Link>
              </p>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
