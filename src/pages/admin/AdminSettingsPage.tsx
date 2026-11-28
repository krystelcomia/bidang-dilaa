import React, { useEffect, useState } from 'react';
import { KeyRound, Plus, Save, Settings as SettingsIcon, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../components/Layout';
import { Modal } from '../../components/Modal';
import { ThemeToggleCard } from '../../components/ThemeToggleCard';
import { apiFetch, ApiError } from '../../lib/api';
import type { EvaluationCriterion } from '../../lib/types';

interface AdminSettingsState {
  question_assignment_mode: 'random' | 'manual';
  default_prep_seconds: number;
  allow_transcript_edit_before_submit: boolean;
  evaluation_criteria: EvaluationCriterion[];
}

export function AdminSettingsPage() {
  const [settings, setSettings] = useState<AdminSettingsState | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [deletingCriterionIdx, setDeletingCriterionIdx] = useState<number | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passMsg, setPassMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    apiFetch<{ settings: AdminSettingsState }>('/api/admin/settings').then((res) =>
      setSettings(res.settings)
    );
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setMsg(null);
    setSaving(true);
    try {
      const res = await apiFetch<{ settings: AdminSettingsState; message: string }>(
        '/api/admin/settings',
        {
          method: 'PUT',
          body: JSON.stringify({
            questionAssignmentMode: settings.question_assignment_mode,
            defaultPrepSeconds: settings.default_prep_seconds,
            allowTranscriptEditBeforeSubmit: settings.allow_transcript_edit_before_submit,
            evaluationCriteria: settings.evaluation_criteria,
          }),
        }
      );
      setSettings(res.settings);
      setMsg({ type: 'ok', text: res.message });
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'Hindi ma-save ang settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const addCriterion = () => {
    if (!settings) return;
    setSettings({
      ...settings,
      evaluation_criteria: [
        ...settings.evaluation_criteria,
        {
          key: `pamantayan_${settings.evaluation_criteria.length + 1}`,
          label: 'Bagong Pamantayan',
          description: '',
          maxScore: 20,
        },
      ],
    });
  };

  const updateCriterion = (idx: number, patch: Partial<EvaluationCriterion>) => {
    if (!settings) return;
    const next = [...settings.evaluation_criteria];
    next[idx] = { ...next[idx], ...patch };
    setSettings({ ...settings, evaluation_criteria: next });
  };

  const removeCriterion = (idx: number) => {
    if (!settings || settings.evaluation_criteria.length <= 1) return;
    setSettings({
      ...settings,
      evaluation_criteria: settings.evaluation_criteria.filter((_, i) => i !== idx),
    });
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/admin/change-password', {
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
    }
  };

  return (
    <DashboardLayout
      pageTitle="Platform Settings"
      pageSubtitle="I-configure ang question delivery, preparation timer, at rubric criteria"
    >
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-slate-100 dark:border-slate-800">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <SettingsIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                Mga Panuntunan sa Pagtatasa
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                I-configure ang paghahatid ng mga tanong at pamantayan sa pagmamarka.
              </p>
            </div>
          </div>

          {msg && (
            <div
              className={`mb-5 rounded-xl px-4 py-3 text-sm font-medium border ${
                msg.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {msg.text}
            </div>
          )}

          {!settings ? (
            <p className="text-sm text-slate-400">Nilo-load ang settings...</p>
          ) : (
            <form onSubmit={handleSaveSettings} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    Question Assignment Mode
                  </label>
                  <select
                    value={settings.question_assignment_mode}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        question_assignment_mode: e.target.value as 'random' | 'manual',
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 focus:outline-none focus:border-blue-600"
                  >
                    <option value="random">Random Assignment (Awtomatiko)</option>
                    <option value="manual">Manual Assignment (Itinalaga ng Admin)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    Default Preparation Timer (Segundo)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={180}
                    value={settings.default_prep_seconds}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        default_prep_seconds: Number(e.target.value),
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm bg-white dark:bg-slate-950 focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>

              <label className="flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 px-4 py-3 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.allow_transcript_edit_before_submit}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      allow_transcript_edit_before_submit: e.target.checked,
                    })
                  }
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 shrink-0"
                />
                <span>
                  Payagan ang mag-aaral na i-edit ang nabuong Tagalog transcription bago isumite
                </span>
              </label>

              {/* Evaluation Criteria Builder */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display font-bold text-sm text-slate-900 dark:text-slate-100">
                      Mga Pamantayan sa Pagmamarka (Configurable Rubric)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Kabuuang puntos:{' '}
                      <strong>
                        {settings.evaluation_criteria.reduce((a, c) => a + Number(c.maxScore || 0), 0)}
                      </strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addCriterion}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Magdagdag</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {settings.evaluation_criteria.map((c, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/60 p-4 space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-8">
                          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            Pamagat ng Pamantayan
                          </label>
                          <input
                            type="text"
                            value={c.label}
                            onChange={(e) => updateCriterion(idx, { label: e.target.value })}
                            placeholder="Pamagat ng Pamantayan"
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            Max Puntos
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={100}
                            value={c.maxScore}
                            onChange={(e) =>
                              updateCriterion(idx, { maxScore: Number(e.target.value) })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-center font-bold"
                          />
                        </div>
                        <div className="sm:col-span-1 flex justify-end">
                          {settings.evaluation_criteria.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setDeletingCriterionIdx(idx)}
                              className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Tanggalin"
                              aria-label="Tanggalin ang pamantayan"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                      <input
                        type="text"
                        value={c.description}
                        onChange={(e) => updateCriterion(idx, { description: e.target.value })}
                        placeholder="Paglalarawan (opsyonal)"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-600 dark:text-slate-300"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold shadow-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Sine-save...' : 'I-save ang mga Setting'}</span>
              </button>
            </form>
          )}
        </div>

        {/* Right Stack: Dark Mode Setting + Admin Change Password */}
        <div className="lg:col-span-4 space-y-6">
          <ThemeToggleCard />

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-700/80 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 pb-3.5 mb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4" />
              </div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Admin Security / Password
              </h2>
            </div>

            {passMsg && (
              <div
                className={`mb-4 rounded-xl px-3.5 py-2.5 text-xs font-medium border ${
                  passMsg.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {passMsg.text}
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Kasalukuyang Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Bagong Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Kumpirmahin ang Bagong Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:border-blue-600"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-sm font-semibold hover:bg-slate-800 dark:hover:bg-blue-500 transition cursor-pointer"
              >
                Palitan ang Password
              </button>
            </form>
          </div>
        </div>
      </div>
      <Modal
        open={deletingCriterionIdx !== null}
        onClose={() => setDeletingCriterionIdx(null)}
        title="Kumpirmahin ang Pagbura"
      >
        <p className="text-sm text-slate-600 mb-5">
          Sigurado ka bang nais mong tanggalin ang pamantayang{' '}
          <strong>
            {deletingCriterionIdx !== null
              ? settings?.evaluation_criteria[deletingCriterionIdx]?.label || 'ito'
              : ''}
          </strong>
          ?
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setDeletingCriterionIdx(null)}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold cursor-pointer"
          >
            Kanselahin
          </button>
          <button
            type="button"
            onClick={() => {
              if (deletingCriterionIdx !== null) {
                removeCriterion(deletingCriterionIdx);
                setDeletingCriterionIdx(null);
              }
            }}
            className="px-5 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 cursor-pointer"
          >
            Oo, Tanggalin
          </button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
