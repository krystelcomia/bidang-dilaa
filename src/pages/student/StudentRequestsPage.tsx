import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Inbox,
  Send,
  XCircle,
} from 'lucide-react';
import { DashboardLayout } from '../../components/Layout';
import { apiFetch, ApiError, formatDateTime } from '../../lib/api';
import type {
  StudentRequestItem,
  StudentRequestStatus,
  StudentRequestType,
} from '../../lib/types';

const TYPE_META: Record<StudentRequestType, { label: string; classes: string }> = {
  inquiry: {
    label: 'Pagtatanong (Inquiry)',
    classes: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  issue: {
    label: 'Ulat ng Problema',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  request: {
    label: 'Kahilingan',
    classes: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  other: {
    label: 'Iba pa',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

function getDecisionBadge(status: StudentRequestStatus) {
  if (status === 'approved') {
    return {
      label: 'Approved',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      Icon: CheckCircle2,
    };
  }
  if (status === 'rejected') {
    return {
      label: 'Rejected',
      classes: 'bg-rose-50 text-rose-700 border-rose-200',
      Icon: XCircle,
    };
  }
  return {
    label: 'Naghihintay',
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
    Icon: Clock,
  };
}

export function StudentRequestsPage() {
  const [requests, setRequests] = useState<StudentRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | StudentRequestStatus>('all');

  const [requestType, setRequestType] = useState<StudentRequestType>('inquiry');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<string | null>(null);
  const [submitErr, setSubmitErr] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ requests: StudentRequestItem[] }>('/api/student/requests');
      setRequests(res.requests);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitMsg(null);
    setSubmitErr(null);

    if (subject.trim().length < 3) {
      setSubmitErr('Ilagay ang paksa ng iyong mensahe (hindi bababa sa 3 karakter).');
      return;
    }
    if (message.trim().length < 5) {
      setSubmitErr('Ilagay ang kumpletong detalye ng iyong mensahe o kahilingan.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ request: StudentRequestItem; message: string }>(
        '/api/student/requests',
        {
          method: 'POST',
          body: JSON.stringify({
            requestType,
            subject: subject.trim(),
            message: message.trim(),
          }),
        }
      );
      setRequests((prev) => [res.request, ...prev]);
      setSubject('');
      setMessage('');
      setRequestType('inquiry');
      setSubmitMsg(res.message || 'Naipadala na sa Admin ang iyong mensahe.');
    } catch (err) {
      setSubmitErr(err instanceof ApiError ? err.message : 'Hindi naipadala ang mensahe.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredRequests =
    statusFilter === 'all' ? requests : requests.filter((r) => r.status === statusFilter);

  const pendingCount = requests.filter((r) => r.status === 'pending').length;
  const approvedCount = requests.filter((r) => r.status === 'approved').length;
  const rejectedCount = requests.filter((r) => r.status === 'rejected').length;

  return (
    <DashboardLayout
      pageTitle="Mensahe / Kahilingan"
      pageSubtitle="Magpadala ng katanungan, ulat ng problema, o kahilingan sa tagapangasiwa"
    >
      <div className="mb-5">
        <h2 className="font-display text-[20px] sm:text-[22px] font-extrabold text-slate-900">
          Mensahe at Kahilingan sa Admin
        </h2>
        <p className="text-[12.5px] text-slate-500 mt-0.5">
          Magtanong, mag-ulat ng teknikal na problema, o magsumite ng kahilingan. Ang tugon mula sa
          tagapangasiwa ay desisyong <strong className="text-emerald-700">Approved</strong> o{' '}
          <strong className="text-rose-700">Rejected</strong> lamang.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Compose Card */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-[15px] font-bold text-slate-900">
                Bagong Mensahe / Kahilingan
              </h3>
              <p className="text-[11px] text-slate-500">Direktang ipapadala sa Admin</p>
            </div>
          </div>

          {submitMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-[12px] font-medium text-emerald-800">
              {submitMsg}
            </div>
          )}
          {submitErr && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-[12px] font-medium text-rose-700">
              {submitErr}
            </div>
          )}

          <div>
            <label
              htmlFor="student-req-type"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Uri ng Mensahe
            </label>
            <select
              id="student-req-type"
              name="requestType"
              value={requestType}
              onChange={(e) => setRequestType(e.target.value as StudentRequestType)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-[13px] text-slate-800 focus:outline-none focus:border-blue-500"
            >
              <option value="inquiry">Pagtatanong (Inquiry)</option>
              <option value="issue">Ulat ng Problema</option>
              <option value="request">Kahilingan (Hal. Muling Pagkuha / Account)</option>
              <option value="other">Ibang Paksa</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="student-req-subject"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Paksa
            </label>
            <input
              id="student-req-subject"
              name="subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={150}
              placeholder="Hal. Humihingi ng pagkakataong sumagot muli"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label
              htmlFor="student-req-message"
              className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Detalye ng Mensahe
            </label>
            <textarea
              id="student-req-message"
              name="message"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={2000}
              placeholder="Ipaliwanag nang malinaw ang iyong tanong, problema, o kahilingan..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:border-blue-500 resize-y"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-gradient text-white font-semibold text-[13px] shadow-sm shadow-blue-600/20 hover:opacity-95 disabled:opacity-60 transition cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Ipinapadala...' : 'Ipadala sa Admin'}</span>
          </button>
        </form>

        {/* Sent Messages & Admin Decisions */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-display text-[15.5px] font-bold text-slate-900">
                Mga Naipadalang Mensahe at Desisyon
              </h3>
              <p className="text-[11px] text-slate-500">
                Makikita rito kung Approved o Rejected ang bawat mensahe mo.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1 rounded-lg cursor-pointer transition ${
                  statusFilter === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Lahat ({requests.length})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('pending')}
                className={`px-3 py-1 rounded-lg cursor-pointer transition ${
                  statusFilter === 'pending'
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Naghihintay ({pendingCount})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('approved')}
                className={`px-3 py-1 rounded-lg cursor-pointer transition ${
                  statusFilter === 'approved'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Approved ({approvedCount})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('rejected')}
                className={`px-3 py-1 rounded-lg cursor-pointer transition ${
                  statusFilter === 'rejected'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Rejected ({rejectedCount})
              </button>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-[13px] text-slate-400">
              Nilo-load ang iyong mga mensahe...
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="py-12 px-4 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200">
              <Inbox className="w-9 h-9 text-slate-300 mx-auto mb-2" />
              <p className="text-[13px] font-semibold text-slate-700">
                Wala pang mensahe o kahilingan sa listahang ito
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Gamitin ang form sa kaliwa upang magpadala ng mensahe sa tagapangasiwa.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRequests.map((item) => {
                const typeMeta = TYPE_META[item.request_type] || TYPE_META.other;
                const badge = getDecisionBadge(item.status);
                const BadgeIcon = badge.Icon;
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-200/80 p-4 hover:border-blue-200 transition"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-[10.5px] font-semibold ${typeMeta.classes}`}
                      >
                        {typeMeta.label}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${badge.classes}`}
                      >
                        <BadgeIcon className="w-3.5 h-3.5" />
                        <span>{badge.label}</span>
                      </span>
                    </div>

                    <div className="text-[13.5px] font-bold text-slate-900">{item.subject}</div>
                    <p className="text-[12.5px] text-slate-600 mt-1 whitespace-pre-wrap leading-relaxed">
                      {item.message}
                    </p>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                      <span>Ipinadala: {formatDateTime(item.created_at)}</span>
                      {item.status !== 'pending' && item.decided_at && (
                        <span
                          className={`font-semibold ${
                            item.status === 'approved' ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          Desisyon ng Admin: {badge.label} ({formatDateTime(item.decided_at)})
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
