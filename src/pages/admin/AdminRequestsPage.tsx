import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Inbox,
  Search,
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

export function AdminRequestsPage() {
  const [requests, setRequests] = useState<StudentRequestItem[]>([]);
  const [counts, setCounts] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'' | StudentRequestStatus>('');
  const [decidingId, setDecidingId] = useState<number | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (search.trim()) params.set('q', search.trim());

    try {
      const res = await apiFetch<{
        requests: StudentRequestItem[];
        counts: { total: number; pending: number; approved: number; rejected: number };
      }>(`/api/admin/requests?${params.toString()}`);
      setRequests(res.requests);
      setCounts(res.counts);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handleDecision = async (requestId: number, decision: 'approved' | 'rejected') => {
    setActionMsg(null);
    setActionErr(null);
    setDecidingId(requestId);
    try {
      const res = await apiFetch<{
        ok: boolean;
        request: StudentRequestItem;
        message: string;
      }>(`/api/admin/requests/${requestId}/decision`, {
        method: 'PATCH',
        body: JSON.stringify({ decision }),
      });
      setActionMsg(res.message);
      void loadRequests();
    } catch (err) {
      setActionErr(err instanceof ApiError ? err.message : 'Hindi na-save ang desisyon.');
    } finally {
      setDecidingId(null);
    }
  };

  return (
    <DashboardLayout
      pageTitle="Mensahe / Kahilingan"
      pageSubtitle="Suriin ang mga katanungan, ulat, at kahilingan mula sa mga mag-aaral"
    >
      <div className="mb-5">
        <h2 className="font-display text-[20px] sm:text-[22px] font-extrabold text-slate-900">
          Mga Mensahe at Kahilingan ng Mag-aaral
        </h2>
        <p className="text-[12.5px] text-slate-500 mt-0.5">
          Piliin lamang ang <strong className="text-emerald-700">Approve</strong> o{' '}
          <strong className="text-rose-700">Reject</strong> para sa bawat mensahe mula sa mag-aaral.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
            Kabuuang Mensahe
          </div>
          <div className="font-display text-[24px] font-extrabold text-slate-900 mt-1">
            {counts.total}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-amber-200/80 p-4 shadow-xs">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-amber-700">
            Naghihintay ng Desisyon
          </div>
          <div className="font-display text-[24px] font-extrabold text-amber-700 mt-1">
            {counts.pending}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-200/80 p-4 shadow-xs">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700">
            Approved
          </div>
          <div className="font-display text-[24px] font-extrabold text-emerald-700 mt-1">
            {counts.approved}
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-rose-200/80 p-4 shadow-xs">
          <div className="text-[10.5px] font-bold uppercase tracking-wider text-rose-700">
            Rejected
          </div>
          <div className="font-display text-[24px] font-extrabold text-rose-700 mt-1">
            {counts.rejected}
          </div>
        </div>
      </div>

      {actionMsg && (
        <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-[12.5px] font-medium text-emerald-800 flex items-center justify-between">
          <span>{actionMsg}</span>
          <button
            type="button"
            onClick={() => setActionMsg(null)}
            className="text-[11px] font-bold underline cursor-pointer"
          >
            Isara
          </button>
        </div>
      )}
      {actionErr && (
        <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-[12.5px] font-medium text-rose-700">
          {actionErr}
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[230px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            name="searchRequests"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Maghanap gamit ang pangalan ng mag-aaral, paksa, o nilalaman..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-[13px] focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex flex-wrap gap-1.5 text-[11.5px] font-semibold">
          {(
            [
              { value: '', label: 'Lahat' },
              { value: 'pending', label: 'Naghihintay' },
              { value: 'approved', label: 'Approved' },
              { value: 'rejected', label: 'Rejected' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`px-3.5 py-1.5 rounded-xl transition cursor-pointer ${
                statusFilter === tab.value
                  ? 'bg-brand-gradient text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Incoming Messages List (Strictly Approve / Reject decisions only) */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-[13px] text-slate-400">
          Nilo-load ang mga mensahe at kahilingan...
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
          <Inbox className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-[13.5px] font-semibold text-slate-700">
            Walang nahanap na mensahe o kahilingan
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {requests.map((item) => {
            const typeMeta = TYPE_META[item.request_type] || TYPE_META.other;
            const busy = decidingId === item.id;
            return (
              <div
                key={item.id}
                className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[10.5px] font-semibold ${typeMeta.classes}`}
                    >
                      {typeMeta.label}
                    </span>
                    {item.status === 'pending' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border bg-amber-50 text-amber-700 border-amber-200 text-[10.5px] font-bold">
                        <Clock className="w-3 h-3" />
                        <span>Naghihintay</span>
                      </span>
                    ) : item.status === 'approved' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border bg-emerald-50 text-emerald-700 border-emerald-200 text-[10.5px] font-bold">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Approved</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border bg-rose-50 text-rose-700 border-rose-200 text-[10.5px] font-bold">
                        <XCircle className="w-3 h-3" />
                        <span>Rejected</span>
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400">
                      • {formatDateTime(item.created_at)}
                    </span>
                  </div>

                  <div className="text-[12px] font-semibold text-blue-700">
                    {item.student_name || 'Mag-aaral'}{' '}
                    <span className="text-slate-400 font-normal">
                      ({item.student_id_number || '—'}
                      {item.grade_level ? ` • ${item.grade_level}` : ''}
                      {item.student_email ? ` • ${item.student_email}` : ''})
                    </span>
                  </div>

                  <h3 className="font-display text-[15px] font-bold text-slate-900 mt-1">
                    {item.subject}
                  </h3>
                  <p className="text-[12.5px] text-slate-600 mt-1 whitespace-pre-wrap leading-relaxed">
                    {item.message}
                  </p>
                </div>

                {/* Approve / Reject buttons ONLY (no free-text reply box) */}
                <div className="shrink-0 flex flex-wrap items-center gap-2 lg:pl-4 lg:border-l border-slate-100">
                  {item.status === 'pending' ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDecision(item.id, 'approved')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-[12.5px] font-semibold shadow-xs hover:bg-emerald-700 disabled:opacity-60 transition cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDecision(item.id, 'rejected')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-[12.5px] font-semibold shadow-xs hover:bg-rose-700 disabled:opacity-60 transition cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Reject</span>
                      </button>
                    </>
                  ) : (
                    <div className="text-right">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-[12px] font-bold ${
                          item.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {item.status === 'approved' ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <XCircle className="w-4 h-4" />
                        )}
                        <span>{item.status === 'approved' ? 'Approved' : 'Rejected'}</span>
                      </span>
                      {item.decided_at && (
                        <div className="text-[10.5px] text-slate-400 mt-1">
                          {formatDateTime(item.decided_at)}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
