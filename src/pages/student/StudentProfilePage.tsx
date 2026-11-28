import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Save,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { DashboardLayout } from '../../components/Layout';
import { ThemeToggleCard } from '../../components/ThemeToggleCard';
import { useAuth } from '../../context/AuthContext';
import { apiFetch, ApiError } from '../../lib/api';

const INPUT_CLASS =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/15 transition';

const LABEL_CLASS =
  'block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5';

export function StudentProfilePage() {
  const { user, refreshUser } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [username, setUsername] = useState(user?.username || '');
  const [gradeLevel, setGradeLevel] = useState(user?.gradeLevel || '');
  const [section, setSection] = useState(user?.section || '');
  const [bio, setBio] = useState(user?.bio || '');

  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [recoveryCode, setRecoveryCode] = useState<string>('');
  const [recoveryLoading, setRecoveryLoading] = useState(true);
  const [showRecoveryCode, setShowRecoveryCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passSaving, setPassSaving] = useState(false);
  const [passMsg, setPassMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    setRecoveryLoading(true);
    apiFetch<{ recoveryCode: string }>('/api/student/recovery-code')
      .then((res) => {
        if (active) setRecoveryCode(res.recoveryCode || '');
      })
      .finally(() => {
        if (active) setRecoveryLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileSaving(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/student/profile', {
        method: 'PATCH',
        body: JSON.stringify({ fullName, email, username, gradeLevel, section, bio }),
      });
      await refreshUser();
      setProfileMsg({ type: 'ok', text: res.message });
    } catch (err) {
      setProfileMsg({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Hindi ma-update ang profile.',
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    setPassSaving(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/student/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPassMsg({ type: 'ok', text: res.message });
    } catch (err) {
      setPassMsg({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Hindi napalitan ang password.',
      });
    } finally {
      setPassSaving(false);
    }
  };

  const handleCopyCode = async () => {
    if (!recoveryCode) return;
    try {
      await navigator.clipboard.writeText(recoveryCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // fallback ignore
    }
  };

  return (
    <DashboardLayout
      pageTitle="Profile and Settings"
      pageSubtitle="Pamahalaan ang iyong personal na impormasyon at seguridad ng account"
    >
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Profile Form Card */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-slate-100 dark:border-slate-800">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                Impormasyon ng Mag-aaral
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                I-update ang iyong pangalan, email, antas, at maikling pagpapakilala.
              </p>
            </div>
          </div>

          {profileMsg && (
            <div
              className={`mb-5 rounded-xl px-4 py-3 text-sm font-medium border ${
                profileMsg.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {profileMsg.text}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div>
                <label htmlFor="prof-student-id" className={LABEL_CLASS}>
                  Student ID (Hindi mababago)
                </label>
                <input
                  id="prof-student-id"
                  type="text"
                  disabled
                  value={user?.studentIdNumber || ''}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-sm font-mono text-slate-500 dark:text-slate-400"
                />
              </div>
              <div>
                <label htmlFor="prof-fullname" className={LABEL_CLASS}>
                  Buong Pangalan
                </label>
                <input
                  id="prof-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div>
                <label htmlFor="prof-email" className={LABEL_CLASS}>
                  Email Address
                </label>
                <input
                  id="prof-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="prof-username" className={LABEL_CLASS}>
                  Username
                </label>
                <input
                  id="prof-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div>
                <label htmlFor="prof-grade" className={LABEL_CLASS}>
                  Baitang / Antas
                </label>
                <input
                  id="prof-grade"
                  type="text"
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="prof-section" className={LABEL_CLASS}>
                  Seksyon
                </label>
                <input
                  id="prof-section"
                  type="text"
                  value={section}
                  onChange={(e) => setSection(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div>
              <label htmlFor="prof-bio" className={LABEL_CLASS}>
                Maikling Pagpapakilala (Bio)
              </label>
              <textarea
                id="prof-bio"
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Mga layunin mo sa paglinang ng iyong kakayahan sa pagsasalita..."
                className={INPUT_CLASS}
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={profileSaving}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{profileSaving ? 'Sine-save...' : 'I-save ang Profile'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Theme Toggle + 6-Char Recovery Code + Change Password */}
        <div className="lg:col-span-5 space-y-6">
          {/* Dark Mode Setting */}
          <ThemeToggleCard />

          {/* 6-Character Password Recovery Code Card */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 p-6 shadow-xs space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  6-Karakter na Recovery Code
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  Ang eksaktong code na inilagay mo noong ginawa ang iyong account.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3.5 flex items-center justify-between gap-3">
              <div
                data-testid="student-recovery-code-display"
                className="font-mono text-base sm:text-lg font-extrabold tracking-[0.26em] text-slate-900 dark:text-slate-100 select-all min-w-0 truncate"
              >
                {recoveryLoading
                  ? '······'
                  : !recoveryCode
                    ? 'Wala pa'
                    : showRecoveryCode
                      ? recoveryCode
                      : '••••••'}
              </div>

              {recoveryCode && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    data-testid="toggle-recovery-code"
                    onClick={() => setShowRecoveryCode((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-blue-50 hover:text-blue-700 transition cursor-pointer"
                  >
                    {showRecoveryCode ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Itago</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Ipakita</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    data-testid="copy-recovery-code"
                    onClick={() => void handleCopyCode()}
                    aria-label="Kopyahin ang recovery code"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-blue-50 hover:text-blue-700 transition cursor-pointer"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Nakopya</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Kopyahin</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900 flex items-start gap-2 leading-snug">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Paalala:</strong> Huwag kalimutan ang code na ito. Ito lamang ang tanging
                paraan upang ma-reset ang iyong password kung makalimutan mo ito.
              </span>
            </div>
          </div>

          {/* Change Password Card */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 pb-3.5 mb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4" />
              </div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Palitan ang Password
              </h2>
            </div>

            {passMsg && (
              <div
                className={`mb-4 rounded-xl px-4 py-3 text-sm font-medium border ${
                  passMsg.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {passMsg.text}
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label htmlFor="prof-cur-pass" className={LABEL_CLASS}>
                  Kasalukuyang Password
                </label>
                <input
                  id="prof-cur-pass"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="prof-new-pass" className={LABEL_CLASS}>
                  Bagong Password
                </label>
                <input
                  id="prof-new-pass"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label htmlFor="prof-confirm-pass" className={LABEL_CLASS}>
                  Kumpirmahin ang Bagong Password
                </label>
                <input
                  id="prof-confirm-pass"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              <button
                type="submit"
                disabled={passSaving}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-sm font-semibold hover:bg-slate-800 dark:hover:bg-blue-500 transition disabled:opacity-60 cursor-pointer"
              >
                {passSaving ? 'Pinapalitan...' : 'I-update ang Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
