import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Mic,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');
  const [section, setSection] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const checks = useMemo(
    () => ({
      length: password.length >= 8,
      upper: /[A-Z]/.test(password),
      lower: /[a-z]/.test(password),
      digit: /[0-9]/.test(password),
    }),
    [password]
  );

  const strength = Object.values(checks).filter(Boolean).length;
  const strengthLabel =
    strength <= 1
      ? 'Mahina'
      : strength === 2
        ? 'Katamtaman'
        : strength === 3
          ? 'Maayos'
          : 'Matibay';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (
      !fullName.trim() ||
      !studentId.trim() ||
      !email.trim() ||
      !username.trim() ||
      !password ||
      !confirmPassword
    ) {
      setError('Pakipunan ang lahat ng kinakailangang field (*).');
      return;
    }
    if (!checks.length || !checks.upper || !checks.lower || !checks.digit) {
      setError(
        'Ang password ay dapat may 8+ karakter at may malaking titik, maliit na titik, at numero.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setError('Hindi magkatugma ang Password at Confirm Password.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: fullName.trim(),
        studentId: studentId.trim(),
        email: email.trim(),
        username: username.trim(),
        password,
        confirmPassword,
        gradeLevel: gradeLevel.trim(),
        section: section.trim(),
      });
      navigate('/student/dashboard', { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Hindi matagumpay ang pagrehistro. Pakisubukan muli.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <section className="flex-1 bg-gradient-to-br from-slate-50 via-blue-50/50 to-sky-50/60 py-8 sm:py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
        <div className="w-full max-w-6xl bg-white rounded-[2rem] shadow-2xl shadow-blue-950/10 border border-slate-200/80 overflow-hidden grid lg:grid-cols-12 animate-fade-up">
          {/* Left Student Onboarding Showcase Panel */}
          <div className="lg:col-span-5 bg-hero-mesh text-white p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute inset-0 bg-dot-grid opacity-50 pointer-events-none" />
            <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-sky-400/20 blur-3xl pointer-events-none" />
            <div className="absolute -left-20 bottom-0 w-72 h-72 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />

            <div className="relative z-10 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 backdrop-blur-md text-xs font-semibold text-sky-100">
                <Sparkles className="w-3.5 h-3.5 text-sky-300" />
                <span>Pagpaparehistro ng Mag-aaral</span>
              </div>

              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
                  Simulan ang iyong pagsasanay sa Bidang-Dila.
                </h1>
                <p className="mt-2.5 text-sm text-blue-100/90 leading-relaxed">
                  Gumawa ng iyong student account sa loob ng ilang segundo at dumiretso agad sa
                  iyong Student Dashboard.
                </p>
              </div>

              {/* Framed Visual Card */}
              <div className="relative rounded-2xl overflow-hidden border border-white/20 bg-slate-900 shadow-lg aspect-[16/10]">
                <img
                  src="/images/login-bg.jpg"
                  alt="Mag-aaral na nagsasanay sa Bidang-Dila"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-xs text-white font-semibold">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/70 backdrop-blur-md border border-white/15">
                    <Mic className="w-3.5 h-3.5 text-sky-300" />
                    <span>Tagalog Voice Assessment</span>
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-300/30 text-emerald-200 backdrop-blur-md">
                    fil-PH
                  </span>
                </div>
              </div>

              {/* 3 Quick Onboarding Steps */}
              <div className="rounded-2xl bg-white/[0.09] border border-white/15 p-4 backdrop-blur-md space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-200">
                  <GraduationCap className="w-4 h-4" />
                  <span>Ano ang makukuha mo?</span>
                </div>
                <div className="space-y-2.5 text-xs text-blue-100/95">
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-white/15 text-white font-bold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <span>Awtomatikong pagpasok sa dashboard pagkatapos mag-Sign Up.</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-white/15 text-white font-bold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <span>Real-time na Tagalog speech-to-text at pag-record ng boses.</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-white/15 text-white font-bold flex items-center justify-center shrink-0">
                      3
                    </span>
                    <span>Personal na kasaysayan, marka, at komento mula sa Admin.</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-6 pt-4 border-t border-white/15 flex items-center gap-2 text-xs text-blue-100/85">
              <ShieldCheck className="w-4 h-4 text-sky-300 shrink-0" />
              <span>Para sa mga mag-aaral lamang ang self-registration na ito.</span>
            </div>
          </div>

          {/* Right Professional Sign Up Form */}
          <div className="lg:col-span-7 p-7 sm:p-10 lg:p-11 flex flex-col justify-center bg-white">
            <div className="w-full max-w-xl mx-auto">
              {/* Segmented Auth Mode Switcher */}
              <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 border border-slate-200/80 mb-6">
                <Link
                  to="/login"
                  className="py-2 rounded-xl text-slate-500 hover:text-slate-900 font-semibold text-xs sm:text-sm text-center transition"
                >
                  Log In
                </Link>
                <div className="py-2 rounded-xl bg-white text-slate-900 font-bold text-xs sm:text-sm text-center shadow-xs">
                  Sign Up
                </div>
              </div>

              <div className="mb-6">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Gumawa ng Student Account
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Punan ang mga impormasyon sa ibaba upang masimulan ang iyong mga gawain.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-5 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="fullName"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                    >
                      Buong Pangalan *
                    </label>
                    <div className="relative group">
                      <User className="w-4 h-4 text-slate-400 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="fullName"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Maria Clara Santos"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/12 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="studentId"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                    >
                      Student ID *
                    </label>
                    <div className="relative group">
                      <BadgeCheck className="w-4 h-4 text-slate-400 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="studentId"
                        type="text"
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        placeholder="2026-00123"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/12 transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="email"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                    >
                      Email Address *
                    </label>
                    <div className="relative group">
                      <Mail className="w-4 h-4 text-slate-400 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="maria@school.edu.ph"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/12 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="username"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                    >
                      Username *
                    </label>
                    <div className="relative group">
                      <User className="w-4 h-4 text-slate-400 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="username"
                        type="text"
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="maria.santos"
                        className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/12 transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="gradeLevel"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                    >
                      Baitang / Antas <span className="text-slate-400 font-normal">(Opsyonal)</span>
                    </label>
                    <input
                      id="gradeLevel"
                      type="text"
                      value={gradeLevel}
                      onChange={(e) => setGradeLevel(e.target.value)}
                      placeholder="Hal. Baitang 10 / 1st Year"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/12 transition-all"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="section"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                    >
                      Seksyon <span className="text-slate-400 font-normal">(Opsyonal)</span>
                    </label>
                    <input
                      id="section"
                      type="text"
                      value={section}
                      onChange={(e) => setSection(e.target.value)}
                      placeholder="Hal. Rizal"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/12 transition-all"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                    >
                      Password *
                    </label>
                    <div className="relative group">
                      <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="reg-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min. 8 karakter"
                        className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/12 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        aria-label={showPassword ? 'Itago ang password' : 'Ipakita ang password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                    >
                      Kumpirmahin ang Password *
                    </label>
                    <div className="relative group">
                      <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="confirmPassword"
                        type={showConfirm ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ulitin ang password"
                        className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/12 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((p) => !p)}
                        aria-label={
                          showConfirm
                            ? 'Itago ang kumpirmasyon ng password'
                            : 'Ipakita ang kumpirmasyon ng password'
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                      >
                        {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Segmented Password Strength & Checklist */}
                {password.length > 0 && (
                  <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">Lakas ng Password</span>
                      <span
                        className={`font-bold ${
                          strength === 4
                            ? 'text-emerald-600'
                            : strength >= 2
                              ? 'text-amber-600'
                              : 'text-rose-600'
                        }`}
                      >
                        {strengthLabel}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((bar) => (
                        <div
                          key={bar}
                          className={`h-1.5 rounded-full transition-colors ${
                            strength >= bar
                              ? strength === 4
                                ? 'bg-emerald-500'
                                : strength >= 2
                                  ? 'bg-amber-500'
                                  : 'bg-rose-500'
                              : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 pt-0.5 text-[11px]">
                      {[
                        { ok: checks.length, label: '8+ karakter' },
                        { ok: checks.upper, label: 'Malaking titik' },
                        { ok: checks.lower, label: 'Maliit na titik' },
                        { ok: checks.digit, label: 'Numero' },
                      ].map((item) => (
                        <span
                          key={item.label}
                          className={`inline-flex items-center gap-1 font-medium ${
                            item.ok ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                          <span>{item.label}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {confirmPassword.length > 0 && password === confirmPassword && (
                  <p className="text-xs text-emerald-600 flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="w-4 h-4" /> Magkatugma ang password
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full mt-2 py-3.5 px-5 rounded-xl bg-brand-gradient text-white font-semibold text-sm shadow-lg shadow-blue-600/25 hover:shadow-blue-600/35 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <span>{submitting ? 'Ginagawa ang Account...' : 'Gumawa ng Account at Magpatuloy'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-slate-500">Mayroon ka nang Bidang-Dila account?</span>
                <Link
                  to="/login"
                  className="font-semibold text-blue-600 hover:text-blue-700 hover:underline inline-flex items-center gap-1"
                >
                  <span>Log In dito</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
