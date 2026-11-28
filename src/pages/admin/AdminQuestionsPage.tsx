import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  CheckCircle2,
  Edit2,
  Eye,
  EyeOff,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { DashboardLayout } from '../../components/Layout';
import { Modal } from '../../components/Modal';
import {
  apiFetch,
  ApiError,
  formatDateTime,
  getDifficultyBadgeClasses,
} from '../../lib/api';
import type { QuestionCategory, QuestionDifficulty, QuestionStatus } from '../../lib/types';

interface AdminQuestionRow {
  id: number;
  title: string;
  content: string;
  category_id: number;
  category_name: string;
  difficulty: QuestionDifficulty;
  target_grade_level?: string;
  status: QuestionStatus;
  is_published: number;
  prep_seconds: number;
  created_at: string;
  response_count: number;
  unique_students_count: number;
}

export function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<AdminQuestionRow[]>([]);
  const [categories, setCategories] = useState<QuestionCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [form, setForm] = useState({
    title: '',
    content: '',
    categoryId: '',
    difficulty: 'Intermediate' as QuestionDifficulty,
    targetGradeLevel: 'Pangkalahatan',
    status: 'active' as QuestionStatus,
    isPublished: true,
    prepSeconds: 15,
    assignToStudents: true,
  });
  const [formError, setFormError] = useState<string | null>(null);

  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [savingCategory, setSavingCategory] = useState(false);

  const [assignModalQ, setAssignModalQ] = useState<AdminQuestionRow | null>(null);
  const [studentsList, setStudentsList] = useState<
    Array<{ id: number; full_name: string; student_id_number: string; status: string }>
  >([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);
  const [assignAllActive, setAssignAllActive] = useState(false);
  const [assignAllowResubmit, setAssignAllowResubmit] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState<string | null>(null);

  const [patchingId, setPatchingId] = useState<number | null>(null);
  const [deletingQ, setDeletingQ] = useState<AdminQuestionRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    try {
      const res = await apiFetch<{ categories: QuestionCategory[] }>('/api/admin/categories');
      setCategories(res.categories);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Hindi ma-load ang mga kategorya.');
    }
  }, []);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setActionError(null);
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (categoryId) params.set('categoryId', categoryId);
    if (difficulty) params.set('difficulty', difficulty);
    if (statusFilter) params.set('status', statusFilter);

    try {
      const res = await apiFetch<{ questions: AdminQuestionRow[] }>(
        `/api/admin/questions?${params.toString()}`
      );
      setQuestions(res.questions);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Hindi ma-load ang mga tanong.');
    } finally {
      setLoading(false);
    }
  }, [search, categoryId, difficulty, statusFilter]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  const openCreateModal = () => {
    setEditingId(null);
    setFormError(null);
    setAddingCategory(false);
    setNewCategoryName('');
    setForm({
      title: '',
      content: '',
      categoryId: categories[0] ? String(categories[0].id) : '',
      difficulty: 'Intermediate',
      targetGradeLevel: 'Pangkalahatan',
      status: 'active',
      isPublished: true,
      prepSeconds: 15,
      assignToStudents: true,
    });
    setFormOpen(true);
  };

  const openEditModal = (q: AdminQuestionRow) => {
    setEditingId(q.id);
    setFormError(null);
    setAddingCategory(false);
    setNewCategoryName('');
    setForm({
      title: q.title,
      content: q.content,
      categoryId: String(q.category_id),
      difficulty: q.difficulty,
      targetGradeLevel: q.target_grade_level || 'Pangkalahatan',
      status: q.status,
      isPublished: Number(q.is_published) === 1,
      prepSeconds: q.prep_seconds,
      assignToStudents: false,
    });
    setFormOpen(true);
  };

  const handleCreateCategory = async () => {
    const clean = newCategoryName.trim();
    if (!clean) {
      setFormError('Ilagay ang pangalan ng bagong kategorya.');
      return;
    }
    setSavingCategory(true);
    setFormError(null);
    try {
      const res = await apiFetch<{ category: QuestionCategory }>('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify({ name: clean }),
      });
      await loadCategories();
      setForm((f) => ({ ...f, categoryId: String(res.category.id) }));
      setNewCategoryName('');
      setAddingCategory(false);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Hindi maidagdag ang kategorya.');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.title.trim() || !form.content.trim() || !form.categoryId) {
      setFormError('Pakipunan ang pamagat, tanong sa Filipino, at kategorya.');
      return;
    }

    setSavingQuestion(true);
    try {
      const payload = {
        ...form,
        categoryId: Number(form.categoryId),
        prepSeconds: Number(form.prepSeconds),
      };
      if (editingId) {
        await apiFetch(`/api/admin/questions/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setToast('Na-update na ang tanong.');
      } else {
        const res = await apiFetch<{ assignedCount?: number }>('/api/admin/questions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        const assignedCount = Number(res.assignedCount ?? 0);
        setToast(
          assignedCount > 0
            ? `Matagumpay na naidagdag ang bagong tanong at naipadala sa ${assignedCount} aktibong mag-aaral!`
            : 'Matagumpay na naidagdag ang bagong tanong.'
        );
      }
      setFormOpen(false);
      await loadQuestions();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Hindi ma-save ang tanong.');
    } finally {
      setSavingQuestion(false);
    }
  };

  const quickPatch = async (q: AdminQuestionRow, patch: Record<string, unknown>, msg: string) => {
    setPatchingId(q.id);
    setActionError(null);
    try {
      await apiFetch(`/api/admin/questions/${q.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setToast(msg);
      await loadQuestions();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Hindi ma-update ang tanong.');
    } finally {
      setPatchingId(null);
    }
  };

  const openAssignModal = async (q: AdminQuestionRow) => {
    setAssignModalQ(q);
    setSelectedStudentIds([]);
    setAssignAllActive(false);
    setAssignAllowResubmit(false);
    setAssignError(null);
    setLoadingStudents(true);
    try {
      const res = await apiFetch<{
        students: Array<{ id: number; full_name: string; student_id_number: string; status: string }>;
      }>('/api/admin/students?status=active');
      setStudentsList(res.students);
    } catch (err) {
      setStudentsList([]);
      setAssignError(
        err instanceof ApiError ? err.message : 'Hindi ma-load ang listahan ng mga mag-aaral.'
      );
    } finally {
      setLoadingStudents(false);
    }
  };

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalQ) return;
    if (!assignAllActive && selectedStudentIds.length === 0) {
      setAssignError('Pumili ng kahit isang aktibong mag-aaral o piliin ang LAHAT.');
      return;
    }
    setAssigning(true);
    setAssignError(null);
    try {
      const res = await apiFetch<{ message: string }>(`/api/admin/questions/${assignModalQ.id}/assign`, {
        method: 'POST',
        body: JSON.stringify({
          assignAllActive,
          studentIds: selectedStudentIds,
          allowResubmit: assignAllowResubmit,
        }),
      });
      setAssignModalQ(null);
      setToast(res.message);
    } catch (err) {
      setAssignError(err instanceof ApiError ? err.message : 'Hindi maitalaga ang tanong.');
    } finally {
      setAssigning(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingQ) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await apiFetch(`/api/admin/questions/${deletingQ.id}`, { method: 'DELETE' });
      setDeletingQ(null);
      setToast('Nabura na ang tanong.');
      await loadQuestions();
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'Hindi mabura ang tanong.');
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilter = Boolean(search.trim() || categoryId || difficulty || statusFilter);

  return (
    <DashboardLayout
      pageTitle="Question Management"
      pageSubtitle="Lumikha, mag-publish, at pamahalaan ang mga tanong sa wikang Filipino"
    >
      {toast && (
        <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between">
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-xs font-bold underline cursor-pointer"
          >
            Isara
          </button>
        </div>
      )}

      {actionError && (
        <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 flex items-center justify-between">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-xs font-bold underline cursor-pointer"
          >
            Isara
          </button>
        </div>
      )}

      {/* Top Controls */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-6 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="admin-questions-search"
              name="searchQuestions"
              type="text"
              aria-label="Maghanap ng tanong"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Maghanap ng tanong..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>

          <select
            aria-label="Salain ayon sa kategorya"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="">Lahat ng Kategorya</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Salain ayon sa antas"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="">Lahat ng Antas</option>
            <option value="Easy">Easy</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>

          <select
            aria-label="Salain ayon sa status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
          >
            <option value="">Lahat ng Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="archived">Archived</option>
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategoryId('');
                setDifficulty('');
                setStatusFilter('');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>I-reset</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold shadow-sm hover:opacity-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Bagong Tanong</span>
        </button>
      </div>

      {/* Questions List */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-400">
          Nilo-load ang mga tanong...
        </div>
      ) : questions.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-500">
          Walang tanong na tumugma sa iyong filter.
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q) => (
            <div
              key={q.id}
              className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-xs hover:border-blue-200 transition"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold">
                      {q.category_name}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-xs font-semibold ${getDifficultyBadgeClasses(
                        q.difficulty
                      )}`}
                    >
                      {q.difficulty}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                        q.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : q.status === 'archived'
                            ? 'bg-slate-100 text-slate-600 border-slate-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {q.status.toUpperCase()}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        Number(q.is_published) === 1
                          ? 'bg-sky-50 text-sky-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {Number(q.is_published) === 1 ? 'Published' : 'Draft / Unpublished'}
                    </span>
                    {q.target_grade_level && (
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold">
                        {q.target_grade_level}
                      </span>
                    )}
                  </div>

                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {q.title}
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900">“{q.content}”</h3>
                  <div className="text-xs text-slate-500 flex flex-wrap gap-4">
                    <span>Nalikha: {formatDateTime(q.created_at)}</span>
                    <span>Oras ng Paghahanda: {q.prep_seconds}s</span>
                    <Link
                      to={`/admin/questions/${q.id}/responses`}
                      className="text-blue-600 font-semibold hover:underline inline-flex items-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>
                        {q.unique_students_count} mag-aaral sumagot ({q.response_count} tugon)
                      </span>
                    </Link>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={patchingId === q.id}
                    onClick={() => void openAssignModal(q)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-200 bg-blue-50/70 text-blue-700 text-xs font-semibold hover:bg-blue-100 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Italaga</span>
                  </button>
                  <button
                    type="button"
                    disabled={patchingId === q.id}
                    onClick={() =>
                      void quickPatch(
                        q,
                        { isPublished: Number(q.is_published) !== 1 },
                        Number(q.is_published) === 1
                          ? 'Na-unpublish ang tanong.'
                          : 'Na-publish na ang tanong para sa mga mag-aaral!'
                      )
                    }
                    title={Number(q.is_published) === 1 ? 'I-unpublish' : 'I-publish'}
                    aria-label={Number(q.is_published) === 1 ? 'I-unpublish' : 'I-publish'}
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-blue-700 hover:border-blue-300 disabled:opacity-50 cursor-pointer"
                  >
                    {Number(q.is_published) === 1 ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={patchingId === q.id}
                    onClick={() =>
                      void quickPatch(
                        q,
                        { status: q.status === 'active' ? 'archived' : 'active' },
                        q.status === 'active' ? 'Nai-archive ang tanong.' : 'Na-activate muli ang tanong.'
                      )
                    }
                    title={q.status === 'active' ? 'I-archive' : 'I-activate'}
                    aria-label={q.status === 'active' ? 'I-archive' : 'I-activate'}
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-amber-700 hover:border-amber-300 disabled:opacity-50 cursor-pointer"
                  >
                    {q.status === 'active' ? (
                      <Archive className="w-4 h-4" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={patchingId === q.id}
                    onClick={() => openEditModal(q)}
                    title="I-edit"
                    aria-label="I-edit ang tanong"
                    className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-blue-700 hover:border-blue-300 disabled:opacity-50 cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={patchingId === q.id}
                    onClick={() => {
                      setDeleteError(null);
                      setDeletingQ(q);
                    }}
                    title="Burahin"
                    aria-label="Burahin ang tanong"
                    className="p-2 rounded-xl border border-slate-200 text-rose-600 hover:bg-rose-50 hover:border-rose-300 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Question Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'I-edit ang Tanong (Tagalog)' : 'Magdagdag ng Bagong Tanong (Tagalog)'}
        subtitle="Siguraduhing natural at wasto ang balarilang Filipino ng tanong."
      >
        <form onSubmit={handleSaveQuestion} className="space-y-3">
          {formError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Pamagat ng Tanong (Question Title)
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="Hal. Kahalagahan ng Wikang Pambansa"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Nilalaman ng Tanong sa Filipino (Question Content)
            </label>
            <textarea
              rows={2}
              value={form.content}
              onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
              placeholder="Hal. Bakit mahalagang mahalin at gamitin ang wikang Filipino sa makabagong panahon?"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="block text-xs font-semibold text-slate-600">Kategorya</label>
                <button
                  type="button"
                  onClick={() => setAddingCategory((prev) => !prev)}
                  className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                >
                  {addingCategory ? 'Kanselahin' : '+ Bagong Kategorya'}
                </button>
              </div>
              {addingCategory ? (
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="Pangalan ng kategorya"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <button
                    type="button"
                    disabled={savingCategory}
                    onClick={() => void handleCreateCategory()}
                    className="px-3 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    {savingCategory ? '...' : 'Idagdag'}
                  </button>
                </div>
              ) : (
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Antas ng Hirap (Difficulty)
              </label>
              <select
                value={form.difficulty}
                onChange={(e) =>
                  setForm((f) => ({ ...f, difficulty: e.target.value as QuestionDifficulty }))
                }
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Easy">Easy</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Angkop na Antas ng Mag-aaral
              </label>
              <select
                value={form.targetGradeLevel}
                onChange={(e) =>
                  setForm((f) => ({ ...f, targetGradeLevel: e.target.value }))
                }
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Pangkalahatan">Pangkalahatan (Lahat)</option>
                <option value="JHS">Junior High School (JHS)</option>
                <option value="SHS">Senior High School (SHS)</option>
                <option value="Kolehiyo">Kolehiyo</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((f) => ({ ...f, status: e.target.value as QuestionStatus }))
                }
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Oras ng Paghahanda (Segundo)
              </label>
              <input
                type="number"
                min={0}
                max={180}
                value={form.prepSeconds}
                onChange={(e) => setForm((f) => ({ ...f, prepSeconds: Number(e.target.value) }))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isPublished}
                onChange={(e) => setForm((f) => ({ ...f, isPublished: e.target.checked }))}
                className="rounded border-slate-300 text-blue-600"
              />
              <span>I-publish agad upang makita at masagutan ng mga mag-aaral</span>
            </label>

            {!editingId && form.isPublished && form.status === 'active' && (
              <label className="flex items-center gap-2 text-sm text-blue-700 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.assignToStudents}
                  onChange={(e) => setForm((f) => ({ ...f, assignToStudents: e.target.checked }))}
                  className="rounded border-blue-300 text-blue-600"
                />
                <span>Italaga at abisuhan agad ang lahat ng aktibong mag-aaral</span>
              </label>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={savingQuestion}
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold cursor-pointer"
            >
              Kanselahin
            </button>
            <button
              type="submit"
              disabled={savingQuestion}
              className="px-6 py-2 rounded-xl bg-brand-gradient text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {savingQuestion
                ? 'Sine-save...'
                : editingId
                  ? 'I-update ang Tanong'
                  : 'I-save at Idagdag'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign Question Modal */}
      <Modal
        open={Boolean(assignModalQ)}
        onClose={() => !assigning && setAssignModalQ(null)}
        title={`Italaga ang Tanong: ${assignModalQ?.title || ''}`}
      >
        <form onSubmit={handleAssignSubmit} className="space-y-4">
          {assignError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {assignError}
            </div>
          )}

          <label className="flex items-center gap-2 text-sm font-semibold text-blue-700 cursor-pointer p-3 rounded-xl bg-blue-50 border border-blue-200">
            <input
              type="checkbox"
              checked={assignAllActive}
              onChange={(e) => setAssignAllActive(e.target.checked)}
              className="rounded border-blue-300 text-blue-600"
            />
            <span>Italaga sa LAHAT ng aktibong mag-aaral ({studentsList.length})</span>
          </label>

          {!assignAllActive && (
            <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
              {loadingStudents ? (
                <p className="p-4 text-xs text-slate-400 text-center">
                  Nilo-load ang mga aktibong mag-aaral...
                </p>
              ) : studentsList.length === 0 ? (
                <p className="p-4 text-xs text-slate-500 text-center">
                  Walang aktibong rehistradong mag-aaral.
                </p>
              ) : (
                studentsList.map((s) => {
                  const checked = selectedStudentIds.includes(s.id);
                  return (
                    <label
                      key={s.id}
                      className="flex items-center gap-3 px-3.5 py-2.5 text-sm hover:bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedStudentIds((prev) =>
                            checked ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                          )
                        }
                        className="rounded border-slate-300 text-blue-600"
                      />
                      <span className="font-medium text-slate-800">{s.full_name}</span>
                      <span className="text-xs text-slate-400 ml-auto">{s.student_id_number}</span>
                    </label>
                  );
                })
              )}
            </div>
          )}

          <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={assignAllowResubmit}
              onChange={(e) => setAssignAllowResubmit(e.target.checked)}
              className="rounded border-slate-300 text-blue-600"
            />
            <span>Payagan ang muling pagsusumite kung nasagutan na dati</span>
          </label>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={assigning}
              onClick={() => setAssignModalQ(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold cursor-pointer"
            >
              Isara
            </button>
            <button
              type="submit"
              disabled={assigning || loadingStudents}
              className="px-5 py-2 rounded-xl bg-brand-gradient text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {assigning ? 'Itinatalaga...' : 'Kumpirmahin ang Pagtatalaga'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <Modal
        open={Boolean(deletingQ)}
        onClose={() => !deleting && setDeletingQ(null)}
        title="Kumpirmahin ang Pagbura ng Tanong"
      >
        {deleteError && (
          <div className="mb-3 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
            {deleteError}
          </div>
        )}
        <p className="text-sm text-slate-600 mb-5">
          Sigurado ka bang nais mong burahin ang tanong na <strong>{deletingQ?.title}</strong>?
          Mabubura rin ang kaugnay nitong mga tugon at audio recording.
        </p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={deleting}
            onClick={() => setDeletingQ(null)}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold cursor-pointer"
          >
            Kanselahin
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() => void handleDelete()}
            className="px-5 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
          >
            {deleting ? 'Binubura...' : 'Oo, Burahin'}
          </button>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
