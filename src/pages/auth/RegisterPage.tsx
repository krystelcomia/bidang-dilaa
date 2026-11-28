import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  User,
  X,
} from 'lucide-react';
import { AuthCardShell } from '../../components/AuthCardShell';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [email, setEmail] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showRecoveryCode, setShowRecoveryCode] = useState(true);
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
      !password ||
      !confirmPassword
    ) {
      setError('Pakipunan ang lahat ng kinakailangang field (*).');
      return;
    }
    if (!checks.length || !checks.upper || !checks.lower || !checks.digit) {
      setError(
        'Hindi pa kumpleto ang mga kailangan sa password. Tingnan ang pulang marka sa ibaba.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setError('Hindi magkatugma ang Password at Confirm Password.');
      return;
    }
    const cleanCode = recoveryCode.trim();
    if (cleanCode.length !== 6 || /\s/.test(cleanCode)) {
      setError(
        'Kinakailangan ang eksaktong 6-karakter na recovery code (walang puwang) para sa pag-reset ng password.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await register({
        fullName: fullName.trim(),
        studentId: studentId.trim(),
        email: email.trim(),
        password,
        confirmPassword,
        recoveryCode: cleanCode,
        gradeLevel: gradeLevel.trim(),
      });
      navigate('/login', {
        replace: true,
        state: {
          registeredNotice:
            result.message ||
            'Matagumpay na nagawa ang iyong Student Account! Maaari ka nang mag-Log In upang makapasok sa dashboard.',
          registeredEmail: email.trim(),
        },
      });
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
    <AuthCardShell
      badgeIcon={<GraduationCap className="w-3.5 h-3.5" />}
      badgeText="Pagpaparehistro ng Mag-aaral"
      title="Gumawa ng Student Account"
      subtitle="Gumawa ng iyong student account, pagkatapos ay mag-log in upang magsimula."
      cardWidthClass="max-w-xl"
      subtitleWidthClass="max-w-lg"
      headerSpacingClass="mb-7"
    >
      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl bg-rose-50/95 border border-rose-200 px-3.5 py-2.5 text-center text-xs sm:text-[13px] text-rose-700 font-medium"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="fullName"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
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
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300/70 bg-white/70 text-sm text-slate-900 placeholder:text-slate-500 hover:border-slate-300 hover:bg-white/85 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/15 transition-all"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="studentId"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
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
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300/70 bg-white/70 text-sm text-slate-900 placeholder:text-slate-500 hover:border-slate-300 hover:bg-white/85 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/15 transition-all"
              />
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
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
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300/70 bg-white/70 text-sm text-slate-900 placeholder:text-slate-500 hover:border-slate-300 hover:bg-white/85 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/15 transition-all"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="gradeLevel"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
            >
              Baitang / Antas <span className="text-slate-500 font-medium">(Opsyonal)</span>
            </label>
            <div className="relative group">
              <GraduationCap className="w-4 h-4 text-slate-400 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="gradeLevel"
                type="text"
                value={gradeLevel}
                onChange={(e) => setGradeLevel(e.target.value)}
                placeholder="Hal. Baitang 10 / 1st Year"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300/70 bg-white/70 text-sm text-slate-900 placeholder:text-slate-500 hover:border-slate-300 hover:bg-white/85 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/15 transition-all"
              />
            </div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="reg-password"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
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
                className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-300/70 bg-white/70 text-sm text-slate-900 placeholder:text-slate-500 hover:border-slate-300 hover:bg-white/85 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/15 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? 'Itago ang password' : 'Ipakita ang password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-white/70 transition cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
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
                className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-300/70 bg-white/70 text-sm text-slate-900 placeholder:text-slate-500 hover:border-slate-300 hover:bg-white/85 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/15 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((p) => !p)}
                aria-label={
                  showConfirm
                    ? 'Itago ang kumpirmasyon ng password'
                    : 'Ipakita ang kumpirmasyon ng password'
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-white/70 transition cursor-pointer"
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Password Requirements & 6-Character Recovery Code (revealed once a password is entered) */}
        {(password.length > 0 || confirmPassword.length > 0) && (
          <div className="space-y-3 animate-fade-up">
            <div className="rounded-2xl bg-white/75 border border-slate-200/85 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs">
                <span className="font-semibold text-slate-700 whitespace-nowrap">
                  Lakas:{' '}
                  <span
                    className={`font-bold ${
                      strength === 4
                        ? 'text-emerald-700'
                        : strength >= 2
                          ? 'text-amber-700'
                          : 'text-rose-700'
                    }`}
                  >
                    {strengthLabel}
                  </span>
                </span>

                {confirmPassword.length === 0 ? (
                  <span className="text-slate-500 font-medium whitespace-nowrap">
                    Itugma ang password
                  </span>
                ) : password === confirmPassword ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 whitespace-nowrap">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Magkatugma
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-rose-700 whitespace-nowrap">
                    <X className="w-3.5 h-3.5 shrink-0" /> Hindi magkatugma
                  </span>
                )}
              </div>

              <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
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
                        : 'bg-slate-200/80'
                    }`}
                  />
                ))}
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5 pt-0.5 text-[11px]">
                {[
                  { ok: checks.length, label: '8+ karakter' },
                  { ok: checks.upper, label: 'Malaking titik' },
                  { ok: checks.lower, label: 'Maliit na titik' },
                  { ok: checks.digit, label: 'Numero' },
                ].map((item) => {
                  const stateClass = item.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-rose-50 border-rose-200 text-rose-700 font-semibold';

                  return (
                    <span
                      key={item.label}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border font-medium transition-colors ${stateClass}`}
                    >
                      {item.ok ? (
                        <Check className="w-3 h-3 shrink-0" />
                      ) : (
                        <X className="w-3 h-3 shrink-0" />
                      )}
                      <span>{item.label}</span>
                    </span>
                  );
                })}
              </div>
            </div>

            {password.length > 0 && (
              <div className="rounded-2xl bg-blue-50/70 border border-blue-200/80 p-3.5 space-y-2.5 animate-fade-up">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="recoveryCode"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-800"
                  >
                    6-Karakter na Recovery Code *
                  </label>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                      recoveryCode.trim().length === 6 && !/\s/.test(recoveryCode.trim())
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {recoveryCode.trim().length}/6 karakter
                  </span>
                </div>

                <div className="relative group">
                  <KeyRound className="w-4 h-4 text-slate-400 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="recoveryCode"
                    type={showRecoveryCode ? 'text' : 'password'}
                    maxLength={6}
                    value={recoveryCode}
                    onChange={(e) => setRecoveryCode(e.target.value.replace(/\s/g, '').slice(0, 6))}
                    placeholder="Hal. Ab12Xy (eksaktong 6 karakter)"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300/80 bg-white text-sm font-mono tracking-wider text-slate-900 placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-500 focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/15 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRecoveryCode((prev) => !prev)}
                    aria-label={
                      showRecoveryCode ? 'Itago ang recovery code' : 'Ipakita ang recovery code'
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
                  >
                    {showRecoveryCode ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11.5px] text-amber-900 flex items-start gap-2 leading-snug">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Paalala:</strong> Huwag kalimutan ang iyong 6-karakter na code. Ito
                    lamang ang tanging paraan na magagamit upang ma-reset ang iyong password.
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full mt-1 py-3.5 px-5 rounded-xl bg-brand-gradient text-white font-semibold text-sm shadow-lg shadow-blue-600/25 hover:shadow-blue-600/35 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center disabled:opacity-60 cursor-pointer"
        >
          <span>{submitting ? 'Ginagawa ang Account...' : 'Gumawa ng Account'}</span>
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-slate-200/70 flex flex-wrap items-center justify-center gap-1.5 text-sm">
        <span className="text-slate-600">Mayroon ka nang Bidang-Dila account?</span>
        <Link
          to="/login"
          className="font-semibold text-blue-700 hover:text-blue-800 hover:underline"
        >
          Log In dito
        </Link>
      </div>
    </AuthCardShell>
  );
}
