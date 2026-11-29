import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import {
  getClientIp,
  hashPassword,
  logActivity,
  notifyAllAdmins,
  requireStudent,
  validatePasswordStrength,
  verifyPassword,
  type AuthRequest,
} from '../auth.js';
import { getDb, nowIso } from '../db.js';
import { getGradeTierLabel, inferGradeTier, type GradeTier } from '../gradeLevel.js';
import { getSystemSettings } from '../seed.js';
import { deleteAudioFiles, saveAudioFile } from '../storage.js';

const router = Router();
router.use(requireStudent);

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/webm;codecs=opus',
  'video/webm',
  'video/mp4',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/mpeg',
  'audio/mp3',
  'audio/ogg',
  'audio/ogg;codecs=opus',
  'application/ogg',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/flac',
  'audio/3gpp',
]);

const ALLOWED_AUDIO_EXTS = new Set(['.webm', '.ogg', '.m4a', '.mp4', '.mp3', '.wav', '.aac', '.flac']);

function inferExtension(mimeType: string, originalName: string): string {
  const lowerMime = mimeType.toLowerCase();
  if (lowerMime.includes('webm')) return '.webm';
  if (lowerMime.includes('ogg')) return '.ogg';
  if (lowerMime.includes('mp4') || lowerMime.includes('m4a') || lowerMime.includes('aac')) {
    return '.m4a';
  }
  if (lowerMime.includes('mpeg') || lowerMime.includes('mp3')) return '.mp3';
  if (lowerMime.includes('wav')) return '.wav';
  if (lowerMime.includes('flac')) return '.flac';
  const ext = path.extname(originalName).toLowerCase();
  return ALLOWED_AUDIO_EXTS.has(ext) ? ext : '.webm';
}

function resolveCanonicalAudioMime(mimeType: string, ext: string): string {
  const clean = mimeType.toLowerCase().trim();
  if (clean && clean !== 'application/octet-stream') {
    return mimeType;
  }
  if (ext === '.m4a' || ext === '.mp4') return 'audio/mp4';
  if (ext === '.ogg') return 'audio/ogg';
  if (ext === '.mp3') return 'audio/mpeg';
  if (ext === '.wav') return 'audio/wav';
  if (ext === '.aac') return 'audio/aac';
  return 'audio/webm';
}

function isAllowedAudioMime(mimeType: string, originalName: string): boolean {
  const lower = mimeType.toLowerCase().trim();
  const base = lower.split(';')[0].trim();
  if (ALLOWED_AUDIO_MIMES.has(lower) || ALLOWED_AUDIO_MIMES.has(base)) {
    return true;
  }
  if (base.startsWith('audio/')) {
    return true;
  }
  if (base === 'application/octet-stream') {
    const ext = path.extname(originalName).toLowerCase();
    return ALLOWED_AUDIO_EXTS.has(ext);
  }
  return false;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024,
  },
});

async function getStudentGradeContext(
  db: Awaited<ReturnType<typeof getDb>>,
  studentUserId: number
): Promise<{ gradeLevel: string; gradeTier: GradeTier; gradeTierLabel: string }> {
  const profile = await db.get<{ grade_level: string }>(
    'SELECT grade_level FROM student_profiles WHERE user_id = ?',
    studentUserId
  );
  const gradeLevel = String(profile?.grade_level ?? '').trim();
  const gradeTier = inferGradeTier(gradeLevel);
  return {
    gradeLevel,
    gradeTier,
    gradeTierLabel: getGradeTierLabel(gradeTier),
  };
}

async function pickAndAssignRandomQuestion(
  studentUserId: number,
  excludeQuestionId?: number,
  allowCycle = false
): Promise<Record<string, unknown> | null> {
  const db = await getDb();
  const { gradeTier } = await getStudentGradeContext(db, studentUserId);

  const existingQuery = excludeQuestionId
    ? `SELECT
         sqa.id AS assignment_id,
         sqa.assignment_mode,
         sqa.status AS assignment_status,
         sqa.allow_resubmit,
         q.id,
         q.title,
         q.content,
         q.difficulty,
         q.target_grade_level,
         q.prep_seconds,
         q.created_at,
         qc.id AS category_id,
         qc.name AS category_name
       FROM student_question_assignments sqa
       JOIN questions q ON q.id = sqa.question_id
       JOIN question_categories qc ON qc.id = q.category_id
       WHERE sqa.student_user_id = ?
         AND (sqa.status IN ('pending', 'in_progress') OR sqa.allow_resubmit = 1)
         AND q.status = 'active'
         AND q.is_published = 1
         AND q.id != ?
       ORDER BY sqa.assigned_at DESC
       LIMIT 1`
    : `SELECT
         sqa.id AS assignment_id,
         sqa.assignment_mode,
         sqa.status AS assignment_status,
         sqa.allow_resubmit,
         q.id,
         q.title,
         q.content,
         q.difficulty,
         q.target_grade_level,
         q.prep_seconds,
         q.created_at,
         qc.id AS category_id,
         qc.name AS category_name
       FROM student_question_assignments sqa
       JOIN questions q ON q.id = sqa.question_id
       JOIN question_categories qc ON qc.id = q.category_id
       WHERE sqa.student_user_id = ?
         AND (sqa.status IN ('pending', 'in_progress') OR sqa.allow_resubmit = 1)
         AND q.status = 'active'
         AND q.is_published = 1
       ORDER BY sqa.assigned_at DESC
       LIMIT 1`;

  const existing = excludeQuestionId
    ? await db.get<Record<string, unknown>>(existingQuery, studentUserId, excludeQuestionId)
    : await db.get<Record<string, unknown>>(existingQuery, studentUserId);

  const settings = await getSystemSettings();
  if (settings.question_assignment_mode !== 'random') {
    if (existing) return existing;
    if (excludeQuestionId) {
      return (
        (await db.get<Record<string, unknown>>(
          `SELECT
             sqa.id AS assignment_id,
             sqa.assignment_mode,
             sqa.status AS assignment_status,
             sqa.allow_resubmit,
             q.id,
             q.title,
             q.content,
             q.difficulty,
             q.target_grade_level,
             q.prep_seconds,
             q.created_at,
             qc.id AS category_id,
             qc.name AS category_name
           FROM student_question_assignments sqa
           JOIN questions q ON q.id = sqa.question_id
           JOIN question_categories qc ON qc.id = q.category_id
           WHERE sqa.student_user_id = ?
             AND (sqa.status IN ('pending', 'in_progress') OR sqa.allow_resubmit = 1)
             AND q.status = 'active'
             AND q.is_published = 1
           ORDER BY sqa.assigned_at DESC
           LIMIT 1`,
          studentUserId
        )) ?? null
      );
    }
    return null;
  }

  // Keep existing assignment unless a better grade-matched random prompt is available
  if (existing && !excludeQuestionId) {
    const existingTier = String(existing.target_grade_level ?? '');
    const needsGradeRealign =
      existing.assignment_mode === 'random' &&
      gradeTier !== 'Pangkalahatan' &&
      existingTier !== gradeTier;
    if (!needsGradeRealign) {
      return existing;
    }
  }

  const candidateSql = excludeQuestionId
    ? `SELECT
         q.id,
         q.title,
         q.content,
         q.difficulty,
         q.target_grade_level,
         q.prep_seconds,
         q.created_at,
         qc.id AS category_id,
         qc.name AS category_name
       FROM questions q
       JOIN question_categories qc ON qc.id = q.category_id
       WHERE q.status = 'active'
         AND q.is_published = 1
         AND q.id != ?
         AND q.id NOT IN (
           SELECT vr.question_id FROM voice_responses vr WHERE vr.student_user_id = ?
         )
       ORDER BY
         CASE
           WHEN q.target_grade_level = ? THEN 0
           WHEN q.target_grade_level IN ('', 'Pangkalahatan') THEN 1
           ELSE 2
         END,
         RANDOM()
       LIMIT 1`
    : `SELECT
         q.id,
         q.title,
         q.content,
         q.difficulty,
         q.target_grade_level,
         q.prep_seconds,
         q.created_at,
         qc.id AS category_id,
         qc.name AS category_name
       FROM questions q
       JOIN question_categories qc ON qc.id = q.category_id
       WHERE q.status = 'active'
         AND q.is_published = 1
         AND q.id NOT IN (
           SELECT vr.question_id FROM voice_responses vr WHERE vr.student_user_id = ?
         )
       ORDER BY
         CASE
           WHEN q.target_grade_level = ? THEN 0
           WHEN q.target_grade_level IN ('', 'Pangkalahatan') THEN 1
           ELSE 2
         END,
         RANDOM()
       LIMIT 1`;

  let candidate = excludeQuestionId
    ? await db.get<Record<string, unknown>>(candidateSql, excludeQuestionId, studentUserId, gradeTier)
    : await db.get<Record<string, unknown>>(candidateSql, studentUserId, gradeTier);

  // Continuous speaking mode: cycle published questions even after all unique ones are answered once
  if (!candidate && allowCycle) {
    if (excludeQuestionId) {
      candidate = await db.get<Record<string, unknown>>(
        `SELECT
           q.id,
           q.title,
           q.content,
           q.difficulty,
           q.target_grade_level,
           q.prep_seconds,
           q.created_at,
           qc.id AS category_id,
           qc.name AS category_name
         FROM questions q
         JOIN question_categories qc ON qc.id = q.category_id
         WHERE q.status = 'active'
           AND q.is_published = 1
           AND q.id != ?
         ORDER BY
           (SELECT COUNT(*) FROM voice_responses vr WHERE vr.student_user_id = ? AND vr.question_id = q.id) ASC,
           CASE
             WHEN q.target_grade_level = ? THEN 0
             WHEN q.target_grade_level IN ('', 'Pangkalahatan') THEN 1
             ELSE 2
           END,
           RANDOM()
         LIMIT 1`,
        excludeQuestionId,
        studentUserId,
        gradeTier
      );
    }

    if (!candidate) {
      candidate = await db.get<Record<string, unknown>>(
        `SELECT
           q.id,
           q.title,
           q.content,
           q.difficulty,
           q.target_grade_level,
           q.prep_seconds,
           q.created_at,
           qc.id AS category_id,
           qc.name AS category_name
         FROM questions q
         JOIN question_categories qc ON qc.id = q.category_id
         WHERE q.status = 'active'
           AND q.is_published = 1
         ORDER BY
           (SELECT COUNT(*) FROM voice_responses vr WHERE vr.student_user_id = ? AND vr.question_id = q.id) ASC,
           CASE
             WHEN q.target_grade_level = ? THEN 0
             WHEN q.target_grade_level IN ('', 'Pangkalahatan') THEN 1
             ELSE 2
           END,
           RANDOM()
         LIMIT 1`,
        studentUserId,
        gradeTier
      );
    }
  }

  if (!candidate) {
    return existing ?? null;
  }

  if (existing && Number(existing.id) === Number(candidate.id) && !excludeQuestionId) {
    return existing;
  }

  if (excludeQuestionId || existing?.assignment_mode === 'random') {
    await db.run(
      `DELETE FROM student_question_assignments
       WHERE student_user_id = ? AND question_id = ? AND assignment_mode = 'random' AND status = 'pending'`,
      studentUserId,
      excludeQuestionId ?? Number(existing!.id)
    );
  }

  await db.run(
    `INSERT INTO student_question_assignments (student_user_id, question_id, assignment_mode, status, assigned_at)
     VALUES (?, ?, 'random', 'pending', ?)
     ON CONFLICT (student_user_id, question_id) DO NOTHING`,
    studentUserId,
    Number(candidate.id),
    nowIso()
  );

  const assigned = await db.get<Record<string, unknown>>(
    `SELECT
       sqa.id AS assignment_id,
       sqa.assignment_mode,
       sqa.status AS assignment_status,
       sqa.allow_resubmit,
       q.id,
       q.title,
       q.content,
       q.difficulty,
       q.target_grade_level,
       q.prep_seconds,
       q.created_at,
       qc.id AS category_id,
       qc.name AS category_name
     FROM student_question_assignments sqa
     JOIN questions q ON q.id = sqa.question_id
     JOIN question_categories qc ON qc.id = q.category_id
     WHERE sqa.student_user_id = ? AND sqa.question_id = ?`,
    studentUserId,
    Number(candidate.id)
  );

  return assigned ?? null;
}

const STUDENT_RESPONSE_SELECT = `
  SELECT
    vr.id,
    vr.student_user_id,
    vr.question_id,
    vr.speaking_session_id,
    vr.attempt_number,
    vr.duration_seconds,
    vr.status,
    vr.submitted_at,
    q.title AS question_title,
    q.content AS question_content,
    q.difficulty,
    qc.name AS category_name,
    afr.mime_type,
    afr.file_size_bytes,
    t.raw_transcript,
    t.final_transcript,
    t.language_code,
    t.recognition_method,
    t.word_count,
    t.was_edited,
    e.score,
    e.is_correct,
    e.rating_label,
    e.criteria_scores_json,
    e.status AS evaluation_status,
    e.evaluated_at,
    af.feedback_text,
    COALESCE(sqa.allow_resubmit, 0) AS allow_resubmit
  FROM voice_responses vr
  JOIN questions q ON q.id = vr.question_id
  JOIN question_categories qc ON qc.id = q.category_id
  LEFT JOIN audio_file_references afr ON afr.response_id = vr.id
  LEFT JOIN transcriptions t ON t.response_id = vr.id
  LEFT JOIN evaluations e ON e.response_id = vr.id
  LEFT JOIN admin_feedback af ON af.response_id = vr.id
  LEFT JOIN student_question_assignments sqa ON sqa.id = vr.assignment_id
`;

function normalizeStudentResponseRow(row: Record<string, unknown>) {
  return {
    ...row,
    id: Number(row.id),
    student_user_id: Number(row.student_user_id ?? 0),
    question_id: Number(row.question_id),
    speaking_session_id:
      row.speaking_session_id !== null && row.speaking_session_id !== undefined
        ? Number(row.speaking_session_id)
        : null,
    attempt_number: Number(row.attempt_number ?? 1),
    duration_seconds: Number(row.duration_seconds ?? 0),
    word_count: Number(row.word_count ?? 0),
    was_edited: Number(row.was_edited ?? 0),
    allow_resubmit: Number(row.allow_resubmit ?? 0),
    score: row.score !== null && row.score !== undefined ? Number(row.score) : null,
    is_correct:
      row.is_correct !== null && row.is_correct !== undefined ? Number(row.is_correct) : null,
    submitted_at: String(row.submitted_at ?? ''),
  };
}

async function getStudentSpeakingBundle(
  db: Awaited<ReturnType<typeof getDb>>,
  userId: number,
  activeSessionId?: number | null
) {
  const sessionRows = await db.all<{
    id: number;
    student_user_id: number;
    status: 'active' | 'ended';
    started_at: string;
    ended_at: string | null;
    last_activity_at: string;
  }>(
    `SELECT id, student_user_id, status, started_at, ended_at, last_activity_at
     FROM speaking_sessions
     WHERE student_user_id = ?
     ORDER BY started_at DESC, id DESC`,
    userId
  );

  const rawResponses = await db.all<Record<string, unknown>>(
    `${STUDENT_RESPONSE_SELECT}
     WHERE vr.student_user_id = ?
     ORDER BY vr.submitted_at DESC, vr.id DESC`,
    userId
  );
  const allResponses = rawResponses.map(normalizeStudentResponseRow);

  const bySessionId = new Map<number, typeof allResponses>();
  const legacyResponses: typeof allResponses = [];
  for (const resp of allResponses) {
    if (resp.speaking_session_id) {
      const list = bySessionId.get(resp.speaking_session_id) ?? [];
      list.push(resp);
      bySessionId.set(resp.speaking_session_id, list);
    } else {
      legacyResponses.push(resp);
    }
  }

  const buildSummary = (
    sessionRow: {
      id: number;
      student_user_id: number;
      status: 'active' | 'ended';
      started_at: string;
      ended_at: string | null;
      last_activity_at: string;
    },
    resps: typeof allResponses
  ) => ({
    id: Number(sessionRow.id),
    student_user_id: Number(sessionRow.student_user_id),
    status: sessionRow.status,
    started_at: sessionRow.started_at,
    ended_at: sessionRow.ended_at,
    last_activity_at: sessionRow.last_activity_at,
    answered_count: resps.length,
    correct_count: resps.filter((r) => r.is_correct === 1).length,
    incorrect_count: resps.filter((r) => r.is_correct === 0).length,
    pending_count: resps.filter((r) => r.is_correct !== 1 && r.is_correct !== 0).length,
    responses: resps,
  });

  const resolvedActiveRow = activeSessionId
    ? sessionRows.find((s) => Number(s.id) === Number(activeSessionId)) ?? null
    : sessionRows.find((s) => s.status === 'active') ?? null;
  const resolvedActiveId = resolvedActiveRow ? Number(resolvedActiveRow.id) : null;
  const currentResponses = resolvedActiveId ? bySessionId.get(resolvedActiveId) ?? [] : [];

  const sessionsHistory = sessionRows
    .filter((s) => {
      const sid = Number(s.id);
      if (resolvedActiveId && sid === resolvedActiveId) return false;
      return (bySessionId.get(sid)?.length ?? 0) > 0;
    })
    .map((s) => buildSummary(s, bySessionId.get(Number(s.id)) ?? []));

  if (legacyResponses.length > 0) {
    sessionsHistory.push(
      buildSummary(
        {
          id: 0,
          student_user_id: userId,
          status: 'ended',
          started_at: legacyResponses[legacyResponses.length - 1].submitted_at as string,
          ended_at: legacyResponses[0].submitted_at as string,
          last_activity_at: legacyResponses[0].submitted_at as string,
        },
        legacyResponses
      )
    );
  }

  const totalSessions = sessionsHistory.length + (currentResponses.length > 0 ? 1 : 0);
  const totalAnswered = allResponses.length;
  const totalCorrect = allResponses.filter((r) => r.is_correct === 1).length;
  const totalIncorrect = allResponses.filter((r) => r.is_correct === 0).length;
  const totalPending = allResponses.filter(
    (r) => r.is_correct !== 1 && r.is_correct !== 0
  ).length;

  return {
    activeSession: resolvedActiveRow
      ? buildSummary(resolvedActiveRow, currentResponses)
      : null,
    currentResponses,
    sessionsHistory,
    overallStats: {
      totalSessions,
      totalAnswered,
      totalCorrect,
      totalIncorrect,
      totalPending,
    },
  };
}

router.get('/dashboard', async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const db = await getDb();
  const settings = await getSystemSettings();
  const { gradeLevel, gradeTier, gradeTierLabel } = await getStudentGradeContext(db, userId);

  const totalPublished = Number(
    (
      await db.get<{ cnt: number | string }>(
        "SELECT COUNT(*) AS cnt FROM questions WHERE status = 'active' AND is_published = 1"
      )
    )?.cnt ?? 0
  );

  const answeredDistinct = Number(
    (
      await db.get<{ cnt: number | string }>(
        'SELECT COUNT(DISTINCT question_id) AS cnt FROM voice_responses WHERE student_user_id = ?',
        userId
      )
    )?.cnt ?? 0
  );

  const completedActivities = Number(
    (
      await db.get<{ cnt: number | string }>(
        'SELECT COUNT(*) AS cnt FROM voice_responses WHERE student_user_id = ?',
        userId
      )
    )?.cnt ?? 0
  );

  let pendingQuestions = 0;
  if (settings.question_assignment_mode === 'random') {
    pendingQuestions = Number(
      (
        await db.get<{ cnt: number | string }>(
          `SELECT COUNT(*) AS cnt
           FROM questions
           WHERE status = 'active' AND is_published = 1
             AND id NOT IN (SELECT question_id FROM voice_responses WHERE student_user_id = ?)`,
          userId
        )
      )?.cnt ?? 0
    );
  } else {
    pendingQuestions = Number(
      (
        await db.get<{ cnt: number | string }>(
          `SELECT COUNT(*) AS cnt
           FROM student_question_assignments sqa
           JOIN questions q ON q.id = sqa.question_id
           WHERE sqa.student_user_id = ?
             AND (sqa.status IN ('pending', 'in_progress') OR sqa.allow_resubmit = 1)
             AND q.status = 'active' AND q.is_published = 1`,
          userId
        )
      )?.cnt ?? 0
    );
  }

  const assignedQuestion = await pickAndAssignRandomQuestion(userId);

  const recentResponsesRaw = await db.all<Record<string, unknown>>(
    `SELECT
       vr.id,
       vr.question_id,
       vr.duration_seconds,
       vr.status,
       vr.submitted_at,
       q.title AS question_title,
       q.content AS question_content,
       qc.name AS category_name,
       t.final_transcript,
       e.score,
       e.is_correct,
       e.rating_label,
       e.status AS evaluation_status
     FROM voice_responses vr
     JOIN questions q ON q.id = vr.question_id
     JOIN question_categories qc ON qc.id = q.category_id
     LEFT JOIN transcriptions t ON t.response_id = vr.id
     LEFT JOIN evaluations e ON e.response_id = vr.id
     WHERE vr.student_user_id = ?
     ORDER BY vr.submitted_at DESC
     LIMIT 5`,
    userId
  );
  const recentResponses = recentResponsesRaw.map((r) => ({
    ...r,
    score: r.score !== null && r.score !== undefined ? Number(r.score) : null,
    is_correct: r.is_correct !== null && r.is_correct !== undefined ? Number(r.is_correct) : null,
  }));

  const unreadNotifications = Number(
    (
      await db.get<{ cnt: number | string }>(
        'SELECT COUNT(*) AS cnt FROM notifications WHERE recipient_user_id = ? AND is_read = 0',
        userId
      )
    )?.cnt ?? 0
  );

  res.json({
    assignmentMode: settings.question_assignment_mode,
    defaultPrepSeconds: settings.default_prep_seconds,
    studentGradeLevel: gradeLevel,
    gradeTier,
    gradeTierLabel,
    stats: {
      totalQuestionsAnswered: answeredDistinct,
      completedActivities,
      pendingQuestions,
      totalSpeakingActivities:
        settings.question_assignment_mode === 'random'
          ? totalPublished
          : answeredDistinct + pendingQuestions,
    },
    assignedQuestion,
    recentResponses,
    unreadNotifications,
  });
});

router.post('/questions/next-random', async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const settings = await getSystemSettings();
  if (settings.question_assignment_mode !== 'random') {
    res.status(400).json({
      error: 'Nakaset ang sistema sa Manual Question Assignment ng Admin.',
    });
    return;
  }
  const currentId = Number(req.body?.excludeQuestionId) || undefined;
  const allowCycle = Boolean(req.body?.continuous);
  const nextQuestion = await pickAndAssignRandomQuestion(userId, currentId, allowCycle);
  res.json({ assignedQuestion: nextQuestion });
});

async function startOrRotateSpeakingSession(
  db: Awaited<ReturnType<typeof getDb>>,
  userId: number,
  options?: { initialQuestionId?: number }
) {
  const now = nowIso();
  const activeSessions = await db.all<{ id: number; cnt: number | string }>(
    `SELECT ss.id, COUNT(vr.id) AS cnt
     FROM speaking_sessions ss
     LEFT JOIN voice_responses vr ON vr.speaking_session_id = ss.id
     WHERE ss.student_user_id = ? AND ss.status = 'active'
     GROUP BY ss.id
     ORDER BY ss.started_at DESC, ss.id DESC`,
    userId
  );

  let sessionId: number | null = null;
  for (const s of activeSessions) {
    const sid = Number(s.id);
    if (Number(s.cnt ?? 0) > 0) {
      await db.run(
        "UPDATE speaking_sessions SET status = 'ended', ended_at = last_activity_at WHERE id = ?",
        sid
      );
    } else if (sessionId === null) {
      sessionId = sid;
      await db.run(
        'UPDATE speaking_sessions SET started_at = ?, last_activity_at = ? WHERE id = ?',
        now,
        now,
        sid
      );
    } else {
      await db.run('DELETE FROM speaking_sessions WHERE id = ?', sid);
    }
  }

  if (sessionId === null) {
    const inserted = await db.get<{ id: number }>(
      `INSERT INTO speaking_sessions (student_user_id, status, started_at, last_activity_at)
       VALUES (?, 'active', ?, ?)
       RETURNING id`,
      userId,
      now,
      now
    );
    sessionId = Number(inserted!.id);
  }

  const settings = await getSystemSettings();
  let question: Record<string, unknown> | null = null;
  if (options?.initialQuestionId) {
    const requested = await db.get<Record<string, unknown>>(
      `SELECT
         sqa.id AS assignment_id,
         sqa.assignment_mode,
         sqa.status AS assignment_status,
         sqa.allow_resubmit,
         q.id,
         q.title,
         q.content,
         q.difficulty,
         q.target_grade_level,
         q.prep_seconds,
         q.created_at,
         qc.id AS category_id,
         qc.name AS category_name
       FROM questions q
       JOIN question_categories qc ON qc.id = q.category_id
       LEFT JOIN student_question_assignments sqa
         ON sqa.question_id = q.id AND sqa.student_user_id = ?
       WHERE q.id = ? AND q.status = 'active' AND q.is_published = 1`,
      userId,
      options.initialQuestionId
    );
    if (requested) {
      const canUse =
        settings.question_assignment_mode === 'random' || Boolean(requested.assignment_id);
      if (canUse) {
        question = requested;
      }
    }
  }

  if (!question) {
    question = await pickAndAssignRandomQuestion(userId, undefined, true);
  }

  const bundle = await getStudentSpeakingBundle(db, userId, sessionId);
  return {
    assignmentMode: settings.question_assignment_mode,
    session: bundle.activeSession,
    question,
    currentResponses: bundle.currentResponses,
    sessionsHistory: bundle.sessionsHistory,
    overallStats: bundle.overallStats,
    settings: {
      defaultPrepSeconds: settings.default_prep_seconds,
      allowTranscriptEditBeforeSubmit: settings.allow_transcript_edit_before_submit,
    },
  };
}

router.post('/speaking-sessions/start', async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const db = await getDb();
  const rawQid = Number(req.body?.initialQuestionId);
  const payload = await startOrRotateSpeakingSession(db, userId, {
    initialQuestionId: Number.isInteger(rawQid) && rawQid > 0 ? rawQid : undefined,
  });
  res.json(payload);
});

router.get('/speaking-sessions/history', async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const db = await getDb();
  const qSessionId = Number(req.query.sessionId);
  const bundle = await getStudentSpeakingBundle(
    db,
    userId,
    Number.isInteger(qSessionId) && qSessionId > 0 ? qSessionId : undefined
  );
  res.json(bundle);
});

router.post('/speaking-sessions/:id/finish', async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const sessionId = Number(req.params.id);
  const db = await getDb();
  if (Number.isInteger(sessionId) && sessionId > 0) {
    const owned = await db.get<{ id: number }>(
      'SELECT id FROM speaking_sessions WHERE id = ? AND student_user_id = ?',
      sessionId,
      userId
    );
    if (owned) {
      const countRow = await db.get<{ cnt: number | string }>(
        'SELECT COUNT(*) AS cnt FROM voice_responses WHERE speaking_session_id = ?',
        sessionId
      );
      if (Number(countRow?.cnt ?? 0) > 0) {
        await db.run(
          "UPDATE speaking_sessions SET status = 'ended', ended_at = ? WHERE id = ?",
          nowIso(),
          sessionId
        );
      }
    }
  }
  const payload = await startOrRotateSpeakingSession(db, userId);
  res.json(payload);
});

router.get('/questions', async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const db = await getDb();
  const settings = await getSystemSettings();
  const { gradeTier } = await getStudentGradeContext(db, userId);
  const { categoryId, difficulty, status, search } = req.query;

  const categories = await db.all(
    'SELECT id, name, slug FROM question_categories ORDER BY name ASC'
  );

  let rows: Array<Record<string, unknown>>;
  if (settings.question_assignment_mode === 'random') {
    rows = await db.all(
      `SELECT
         q.id,
         q.title,
         q.content,
         q.difficulty,
         q.target_grade_level,
         q.prep_seconds,
         q.created_at,
         qc.id AS category_id,
         qc.name AS category_name,
         sqa.id AS assignment_id,
         sqa.assignment_mode,
         COALESCE(sqa.status, 'available') AS assignment_status,
         COALESCE(sqa.allow_resubmit, 0) AS allow_resubmit,
         (SELECT COUNT(*) FROM voice_responses vr WHERE vr.student_user_id = ? AND vr.question_id = q.id) AS attempt_count,
         (SELECT MAX(submitted_at) FROM voice_responses vr WHERE vr.student_user_id = ? AND vr.question_id = q.id) AS last_submitted_at
       FROM questions q
       JOIN question_categories qc ON qc.id = q.category_id
       LEFT JOIN student_question_assignments sqa
         ON sqa.question_id = q.id AND sqa.student_user_id = ?
       WHERE q.status = 'active' AND q.is_published = 1
       ORDER BY q.created_at DESC, q.id DESC`,
      userId,
      userId,
      userId
    );
  } else {
    rows = await db.all(
      `SELECT
         q.id,
         q.title,
         q.content,
         q.difficulty,
         q.target_grade_level,
         q.prep_seconds,
         q.created_at,
         qc.id AS category_id,
         qc.name AS category_name,
         sqa.id AS assignment_id,
         sqa.assignment_mode,
         sqa.status AS assignment_status,
         sqa.allow_resubmit,
         (SELECT COUNT(*) FROM voice_responses vr WHERE vr.student_user_id = ? AND vr.question_id = q.id) AS attempt_count,
         (SELECT MAX(submitted_at) FROM voice_responses vr WHERE vr.student_user_id = ? AND vr.question_id = q.id) AS last_submitted_at
       FROM student_question_assignments sqa
       JOIN questions q ON q.id = sqa.question_id
       JOIN question_categories qc ON qc.id = q.category_id
       WHERE sqa.student_user_id = ?
         AND q.status = 'active' AND q.is_published = 1
       ORDER BY sqa.assigned_at DESC, q.id DESC`,
      userId,
      userId,
      userId
    );
  }

  const normalized = rows.map((r) => ({
    ...r,
    attempt_count: Number(r.attempt_count ?? 0),
    allow_resubmit: Number(r.allow_resubmit ?? 0),
  }));

  const gradeRank = (target: unknown) => {
    const t = String(target ?? '');
    if (t === gradeTier) return 0;
    if (!t || t === 'Pangkalahatan') return 1;
    return 2;
  };

  normalized.sort((a, b) => {
    const aDone = a.attempt_count > 0 && a.allow_resubmit !== 1 ? 1 : 0;
    const bDone = b.attempt_count > 0 && b.allow_resubmit !== 1 ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;
    const aManual = (a as Record<string, unknown>).assignment_mode === 'manual' ? 0 : 1;
    const bManual = (b as Record<string, unknown>).assignment_mode === 'manual' ? 0 : 1;
    if (aManual !== bManual) return aManual - bManual;
    return (
      gradeRank((a as Record<string, unknown>).target_grade_level) -
      gradeRank((b as Record<string, unknown>).target_grade_level)
    );
  });

  const filtered = normalized.filter((r) => {
    const row = r as Record<string, unknown>;
    if (categoryId && String(row.category_id) !== String(categoryId)) return false;
    if (difficulty && String(row.difficulty) !== String(difficulty)) return false;
    const isAnswered = r.attempt_count > 0 && r.allow_resubmit !== 1;
    if (status === 'pending' && isAnswered) return false;
    if (status === 'answered' && !isAnswered) return false;
    if (typeof search === 'string' && search.trim()) {
      const term = search.trim().toLowerCase();
      const hay = `${row.title} ${row.content} ${row.category_name}`.toLowerCase();
      if (!hay.includes(term)) return false;
    }
    return true;
  });

  res.json({
    assignmentMode: settings.question_assignment_mode,
    categories,
    questions: filtered,
  });
});

router.get('/questions/:questionId', async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const questionId = Number(req.params.questionId);
  if (!Number.isInteger(questionId) || questionId <= 0) {
    res.status(400).json({ error: 'Hindi wastong question ID.' });
    return;
  }

  const db = await getDb();
  const settings = await getSystemSettings();

  const question = await db.get<Record<string, unknown>>(
    `SELECT
       q.id,
       q.title,
       q.content,
       q.difficulty,
       q.status,
       q.is_published,
       q.prep_seconds,
       q.created_at,
       qc.id AS category_id,
       qc.name AS category_name
     FROM questions q
     JOIN question_categories qc ON qc.id = q.category_id
     WHERE q.id = ?`,
    questionId
  );

  if (!question || question.status !== 'active' || Number(question.is_published) !== 1) {
    res.status(404).json({ error: 'Hindi available o hindi naka-publish ang tanong na ito.' });
    return;
  }

  const assignment = await db.get<{
    id: number;
    assignment_mode: string;
    status: string;
    allow_resubmit: number;
  }>(
    `SELECT id, assignment_mode, status, allow_resubmit
     FROM student_question_assignments
     WHERE student_user_id = ? AND question_id = ?`,
    userId,
    questionId
  );

  if (settings.question_assignment_mode === 'manual' && !assignment) {
    res.status(403).json({ error: 'Ang tanong na ito ay hindi nakatalaga sa iyo.' });
    return;
  }

  const existingResponse = await db.get<{ cnt: number | string }>(
    'SELECT COUNT(*) AS cnt FROM voice_responses WHERE student_user_id = ? AND question_id = ?',
    userId,
    questionId
  );

  const alreadySubmitted = Number(existingResponse?.cnt ?? 0) > 0;
  const allowResubmit = assignment ? Number(assignment.allow_resubmit) === 1 : false;

  res.json({
    question,
    assignment: assignment ?? null,
    canAnswer: !alreadySubmitted || allowResubmit,
    alreadySubmitted,
    allowResubmit,
    settings: {
      defaultPrepSeconds: settings.default_prep_seconds,
      allowTranscriptEditBeforeSubmit: settings.allow_transcript_edit_before_submit,
    },
  });
});

router.post('/responses', upload.single('audio'), async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const file = req.file;
  const questionId = Number(req.body?.questionId);
  const durationSeconds = Math.max(0, Number(req.body?.durationSeconds) || 0);
  const rawTranscript = typeof req.body?.rawTranscript === 'string' ? req.body.rawTranscript.trim() : '';
  const finalTranscript =
    typeof req.body?.finalTranscript === 'string' ? req.body.finalTranscript.trim() : '';
  const languageCode =
    typeof req.body?.languageCode === 'string' && req.body.languageCode.trim()
      ? req.body.languageCode.trim()
      : 'fil-PH';
  const recognitionMethod =
    typeof req.body?.recognitionMethod === 'string' && req.body.recognitionMethod.trim()
      ? req.body.recognitionMethod.trim()
      : 'web_speech_fil_ph';
  const wasEdited = req.body?.wasEdited === 'true' || req.body?.wasEdited === true ? 1 : 0;
  const rawSpeakingSessionId = Number(req.body?.speakingSessionId);
  const speakingSessionIdInput =
    Number.isInteger(rawSpeakingSessionId) && rawSpeakingSessionId > 0
      ? rawSpeakingSessionId
      : null;
  const continuousFlag =
    req.body?.continuous === 'true' || req.body?.continuous === true;

  if (!file || file.size === 0) {
    res.status(400).json({ error: 'Kinakailangan ang na-record na boses bago magsumite.' });
    return;
  }
  if (!isAllowedAudioMime(file.mimetype, file.originalname)) {
    res.status(400).json({ error: `Hindi sinusuportahang uri ng audio file (${file.mimetype}).` });
    return;
  }
  if (!Number.isInteger(questionId) || questionId <= 0) {
    res.status(400).json({ error: 'Hindi wastong question ID.' });
    return;
  }

  const db = await getDb();
  const settings = await getSystemSettings();

  let validSessionId: number | null = null;
  if (speakingSessionIdInput) {
    const sess = await db.get<{ id: number }>(
      'SELECT id FROM speaking_sessions WHERE id = ? AND student_user_id = ?',
      speakingSessionIdInput,
      userId
    );
    if (sess) {
      validSessionId = Number(sess.id);
    }
  }
  if (continuousFlag && !validSessionId) {
    const fallbackSess = await db.get<{ id: number }>(
      `SELECT id FROM speaking_sessions
       WHERE student_user_id = ? AND status = 'active'
       ORDER BY started_at DESC, id DESC LIMIT 1`,
      userId
    );
    if (fallbackSess) {
      validSessionId = Number(fallbackSess.id);
    } else {
      const createdSess = await db.get<{ id: number }>(
        `INSERT INTO speaking_sessions (student_user_id, status, started_at, last_activity_at)
         VALUES (?, 'active', ?, ?)
         RETURNING id`,
        userId,
        nowIso(),
        nowIso()
      );
      validSessionId = Number(createdSess!.id);
    }
  }

  const question = await db.get<{ id: number; title: string }>(
    "SELECT id, title FROM questions WHERE id = ? AND status = 'active' AND is_published = 1",
    questionId
  );

  if (!question) {
    res.status(404).json({ error: 'Hindi available ang tanong na ito.' });
    return;
  }

  const assignment = await db.get<{ id: number; allow_resubmit: number }>(
    'SELECT id, allow_resubmit FROM student_question_assignments WHERE student_user_id = ? AND question_id = ?',
    userId,
    questionId
  );

  if (settings.question_assignment_mode === 'manual' && !assignment) {
    res.status(403).json({ error: 'Hindi nakatalaga sa iyo ang tanong na ito.' });
    return;
  }

  const existingAttempts = Number(
    (
      await db.get<{ cnt: number | string }>(
        'SELECT COUNT(*) AS cnt FROM voice_responses WHERE student_user_id = ? AND question_id = ?',
        userId,
        questionId
      )
    )?.cnt ?? 0
  );

  const allowContinuousRandomAttempt =
    continuousFlag && validSessionId !== null && settings.question_assignment_mode === 'random';

  if (
    existingAttempts > 0 &&
    !allowContinuousRandomAttempt &&
    (!assignment || Number(assignment.allow_resubmit) !== 1)
  ) {
    res.status(409).json({
      error:
        'Nakapagsumite ka na ng sagot para sa tanong na ito. Maaari lamang magsumite muli kung pinahintulutan ng Admin.',
    });
    return;
  }

  const effectiveFinal = finalTranscript || rawTranscript;
  const effectiveRaw = rawTranscript || finalTranscript;
  const wordCount = effectiveFinal
    ? effectiveFinal.split(/\s+/).filter(Boolean).length
    : 0;

  const ext = inferExtension(file.mimetype, file.originalname);
  const effectiveMime = resolveCanonicalAudioMime(file.mimetype, ext);
  const { storageKey } = await saveAudioFile({
    buffer: file.buffer,
    mimeType: effectiveMime,
    extension: ext,
  });

  const now = nowIso();
  let responseId = 0;

  try {
    responseId = await db.transaction(async (tx) => {
      let assignmentId = assignment?.id ?? null;
      if (!assignmentId) {
        const assignRes = await tx.get<{ id: number }>(
          `INSERT INTO student_question_assignments (student_user_id, question_id, assignment_mode, status, assigned_at, completed_at)
           VALUES (?, ?, 'random', 'completed', ?, ?)
           ON CONFLICT(student_user_id, question_id) DO UPDATE SET
             status = 'completed',
             allow_resubmit = 0,
             completed_at = ?
           RETURNING id`,
          userId,
          questionId,
          now,
          now,
          now
        );
        assignmentId = Number(assignRes!.id);
      } else {
        await tx.run(
          `UPDATE student_question_assignments
           SET status = 'completed', allow_resubmit = 0, completed_at = ?
           WHERE id = ?`,
          now,
          assignmentId
        );
      }

      const respRow = await tx.get<{ id: number }>(
        `INSERT INTO voice_responses (student_user_id, question_id, assignment_id, speaking_session_id, attempt_number, duration_seconds, status, submitted_at)
         VALUES (?, ?, ?, ?, ?, ?, 'pending_review', ?)
         RETURNING id`,
        userId,
        questionId,
        assignmentId,
        validSessionId,
        existingAttempts + 1,
        durationSeconds,
        now
      );

      if (validSessionId) {
        await tx.run(
          "UPDATE speaking_sessions SET last_activity_at = ?, status = 'active', ended_at = NULL WHERE id = ?",
          now,
          validSessionId
        );
      }

      const newRespId = Number(respRow!.id);

      await tx.run(
        `INSERT INTO audio_file_references (response_id, storage_key, original_filename, mime_type, file_size_bytes, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        newRespId,
        storageKey,
        file.originalname || `recording${ext}`,
        effectiveMime,
        file.size,
        now
      );

      await tx.run(
        `INSERT INTO transcriptions (response_id, raw_transcript, final_transcript, language_code, recognition_method, word_count, was_edited, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        newRespId,
        effectiveRaw,
        effectiveFinal,
        languageCode,
        recognitionMethod,
        wordCount,
        wasEdited,
        now,
        now
      );

      await tx.run(
        `INSERT INTO evaluations (response_id, status, criteria_scores_json, evaluated_at, updated_at)
         VALUES (?, 'pending', '{}', ?, ?)`,
        newRespId,
        now,
        now
      );

      return newRespId;
    });
  } catch (err) {
    await deleteAudioFiles([storageKey]);
    throw err;
  }

  await notifyAllAdmins({
    type: 'new_response',
    title: 'Bagong Tugon sa Pagsasalita',
    message: `Nagsumite si ${req.user!.fullName} ng voice response para sa "${question.title}" at naghihintay ng pagsusuri.`,
    relatedEntityType: 'response',
    relatedEntityId: responseId,
  });

  await logActivity({
    actorUserId: userId,
    actorRole: 'student',
    action: 'voice_response_submitted',
    entityType: 'voice_response',
    entityId: responseId,
    details: {
      questionId,
      durationSeconds,
      wordCount,
      recognitionMethod,
      attemptNumber: existingAttempts + 1,
    },
    ipAddress: getClientIp(req),
  });

  const createdRow = await db.get<Record<string, unknown>>(
    `${STUDENT_RESPONSE_SELECT} WHERE vr.id = ? AND vr.student_user_id = ?`,
    responseId,
    userId
  );
  const nextQuestion = validSessionId
    ? await pickAndAssignRandomQuestion(userId, questionId, true)
    : null;

  res.status(201).json({
    id: responseId,
    message: 'Matagumpay na naisumite ang iyong sagot at voice recording!',
    response: createdRow ? normalizeStudentResponseRow(createdRow) : null,
    nextQuestion,
  });
});

router.get('/responses', async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const db = await getDb();

  const rows = await db.all<Record<string, unknown>>(
    `${STUDENT_RESPONSE_SELECT}
     WHERE vr.student_user_id = ?
     ORDER BY vr.submitted_at DESC, vr.id DESC`,
    userId
  );

  res.json({ responses: rows.map(normalizeStudentResponseRow) });
});

router.get('/responses/:id', async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const responseId = Number(req.params.id);
  const db = await getDb();

  const row = await db.get<Record<string, unknown>>(
    `${STUDENT_RESPONSE_SELECT} WHERE vr.id = ? AND vr.student_user_id = ?`,
    responseId,
    userId
  );

  if (!row) {
    res.status(404).json({ error: 'Hindi nahanap ang tugon.' });
    return;
  }

  res.json({ response: normalizeStudentResponseRow(row) });
});

router.get('/history', async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const db = await getDb();

  const rawSummary = await db.get<Record<string, unknown>>(
    `SELECT
       COUNT(vr.id) AS total_submissions,
       COALESCE(SUM(vr.duration_seconds), 0) AS total_duration_seconds,
       COALESCE(SUM(t.word_count), 0) AS total_words,
       AVG(CASE WHEN e.status = 'evaluated' THEN e.score END) AS average_score
     FROM voice_responses vr
     LEFT JOIN transcriptions t ON t.response_id = vr.id
     LEFT JOIN evaluations e ON e.response_id = vr.id
     WHERE vr.student_user_id = ?`,
    userId
  );

  const summary = {
    total_submissions: Number(rawSummary?.total_submissions ?? 0),
    total_duration_seconds: Number(rawSummary?.total_duration_seconds ?? 0),
    total_words: Number(rawSummary?.total_words ?? 0),
    average_score:
      rawSummary?.average_score !== null && rawSummary?.average_score !== undefined
        ? Number(rawSummary.average_score)
        : null,
  };

  const rawCategories = await db.all<Record<string, unknown>>(
    `SELECT
       qc.name AS category_name,
       COUNT(vr.id) AS count,
       AVG(CASE WHEN e.status = 'evaluated' THEN e.score END) AS avg_score
     FROM voice_responses vr
     JOIN questions q ON q.id = vr.question_id
     JOIN question_categories qc ON qc.id = q.category_id
     LEFT JOIN evaluations e ON e.response_id = vr.id
     WHERE vr.student_user_id = ?
     GROUP BY qc.id, qc.name
     ORDER BY count DESC`,
    userId
  );

  const categoryBreakdown = rawCategories.map((c) => ({
    category_name: String(c.category_name),
    count: Number(c.count ?? 0),
    avg_score: c.avg_score !== null && c.avg_score !== undefined ? Number(c.avg_score) : null,
  }));

  const logs = await db.all(
    `SELECT id, action, entity_type, entity_id, details_json, created_at
     FROM activity_logs
     WHERE actor_user_id = ?
     ORDER BY created_at DESC
     LIMIT 50`,
    userId
  );

  const rawTimeline = await db.all<Record<string, unknown>>(
    `SELECT
       vr.id,
       vr.submitted_at,
       vr.duration_seconds,
       vr.status,
       q.title AS question_title,
       qc.name AS category_name,
       e.score,
       e.is_correct,
       e.rating_label,
       e.status AS evaluation_status,
       e.evaluated_at
     FROM voice_responses vr
     JOIN questions q ON q.id = vr.question_id
     JOIN question_categories qc ON qc.id = q.category_id
     LEFT JOIN evaluations e ON e.response_id = vr.id
     WHERE vr.student_user_id = ?
     ORDER BY vr.submitted_at DESC`,
    userId
  );
  const timeline = rawTimeline.map((item) => ({
    ...item,
    score: item.score !== null && item.score !== undefined ? Number(item.score) : null,
    is_correct:
      item.is_correct !== null && item.is_correct !== undefined ? Number(item.is_correct) : null,
  }));

  res.json({ summary, categoryBreakdown, logs, timeline });
});

router.get('/notifications', async (req: AuthRequest, res) => {
  const db = await getDb();
  const notifications = await db.all(
    `SELECT id, type, title, message, related_entity_type, related_entity_id, is_read, created_at
     FROM notifications
     WHERE recipient_user_id = ?
     ORDER BY created_at DESC
     LIMIT 40`,
    req.user!.id
  );

  res.json({ notifications });
});

router.patch('/notifications/:id/read', async (req: AuthRequest, res) => {
  const db = await getDb();
  await db.run(
    'UPDATE notifications SET is_read = 1 WHERE id = ? AND recipient_user_id = ?',
    Number(req.params.id),
    req.user!.id
  );
  res.json({ ok: true });
});

router.patch('/notifications/read-all', async (req: AuthRequest, res) => {
  const db = await getDb();
  await db.run('UPDATE notifications SET is_read = 1 WHERE recipient_user_id = ?', req.user!.id);
  res.json({ ok: true });
});

router.get('/recovery-code', async (req: AuthRequest, res) => {
  const db = await getDb();
  const row = await db.get<{ recovery_code: string }>(
    'SELECT recovery_code FROM users WHERE id = ?',
    req.user!.id
  );
  res.json({
    recoveryCode: String(row?.recovery_code ?? ''),
  });
});

router.patch('/profile', async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { fullName, email, username, gradeLevel, section, bio, avatarColor } = req.body ?? {};
  const cleanName = typeof fullName === 'string' ? fullName.trim() : req.user!.fullName;
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : req.user!.email;
  const cleanUsername =
    typeof username === 'string' ? username.trim().toLowerCase() : req.user!.username;

  if (!cleanName || !cleanEmail || !cleanUsername) {
    res.status(400).json({ error: 'Hindi maaaring walang laman ang pangalan, email, o username.' });
    return;
  }

  const db = await getDb();
  if (await db.get('SELECT id FROM users WHERE email = ? AND id != ?', cleanEmail, userId)) {
    res.status(409).json({ error: 'Ginagamit na ng iba ang email address na ito.' });
    return;
  }
  if (await db.get('SELECT id FROM users WHERE username = ? AND id != ?', cleanUsername, userId)) {
    res.status(409).json({ error: 'Ginagamit na ng iba ang username na ito.' });
    return;
  }

  const now = nowIso();
  await db.transaction(async (tx) => {
    await tx.run(
      `UPDATE users
       SET full_name = ?, email = ?, username = ?, updated_at = ?
       WHERE id = ?`,
      cleanName,
      cleanEmail,
      cleanUsername,
      now,
      userId
    );

    await tx.run(
      `UPDATE student_profiles
       SET grade_level = ?, section = ?, bio = ?, avatar_color = ?, updated_at = ?
       WHERE user_id = ?`,
      typeof gradeLevel === 'string' ? gradeLevel.trim() : req.user!.gradeLevel ?? '',
      typeof section === 'string' ? section.trim() : req.user!.section ?? '',
      typeof bio === 'string' ? bio.trim() : req.user!.bio ?? '',
      typeof avatarColor === 'string' ? avatarColor.trim() : req.user!.avatarColor ?? '#2563EB',
      now,
      userId
    );
  });

  await logActivity({
    actorUserId: userId,
    actorRole: 'student',
    action: 'profile_updated',
    entityType: 'user',
    entityId: userId,
    ipAddress: getClientIp(req),
  });

  res.json({ ok: true, message: 'Na-update na ang iyong profile.' });
});

router.post('/change-password', async (req: AuthRequest, res) => {
  const userId = req.user!.id;
  const { currentPassword, newPassword, confirmPassword } = req.body ?? {};
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || typeof confirmPassword !== 'string') {
    res.status(400).json({ error: 'Pakipunan ang lahat ng password field.' });
    return;
  }

  const db = await getDb();
  const row = await db.get<{ password_hash: string }>(
    'SELECT password_hash FROM users WHERE id = ?',
    userId
  );
  if (!row || !verifyPassword(currentPassword, row.password_hash)) {
    res.status(400).json({ error: 'Mali ang kasalukuyang password.' });
    return;
  }

  const errMsg = validatePasswordStrength(newPassword);
  if (errMsg) {
    res.status(400).json({ error: errMsg });
    return;
  }
  if (newPassword !== confirmPassword) {
    res.status(400).json({ error: 'Hindi magkatugma ang bagong password at kumpirmasyon.' });
    return;
  }

  await db.run(
    'UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?',
    hashPassword(newPassword),
    nowIso(),
    userId
  );

  await logActivity({
    actorUserId: userId,
    actorRole: 'student',
    action: 'password_changed',
    entityType: 'user',
    entityId: userId,
    ipAddress: getClientIp(req),
  });

  res.json({ ok: true, message: 'Matagumpay na napalitan ang password.' });
});

router.get('/requests', async (req: AuthRequest, res) => {
  const db = await getDb();
  const requests = await db.all<Record<string, unknown>>(
    `SELECT
       id,
       student_user_id,
       request_type,
       subject,
       message,
       status,
       decided_at,
       created_at,
       updated_at
     FROM student_requests
     WHERE student_user_id = ?
     ORDER BY created_at DESC`,
    req.user!.id
  );

  res.json({ requests });
});

router.post('/requests', async (req: AuthRequest, res) => {
  const { requestType, subject, message } = req.body ?? {};
  const cleanType =
    requestType === 'inquiry' ||
    requestType === 'issue' ||
    requestType === 'request' ||
    requestType === 'other'
      ? requestType
      : 'inquiry';
  const cleanSubject = typeof subject === 'string' ? subject.trim() : '';
  const cleanMessage = typeof message === 'string' ? message.trim() : '';

  if (cleanSubject.length < 3) {
    res.status(400).json({ error: 'Ilagay ang paksa ng iyong mensahe (min. 3 karakter).' });
    return;
  }
  if (cleanSubject.length > 150) {
    res.status(400).json({ error: 'Ang paksa ay hindi maaaring lumagpas sa 150 karakter.' });
    return;
  }
  if (cleanMessage.length < 5) {
    res.status(400).json({ error: 'Ilagay ang detalye ng iyong mensahe o kahilingan.' });
    return;
  }
  if (cleanMessage.length > 2000) {
    res.status(400).json({ error: 'Ang mensahe ay hindi maaaring lumagpas sa 2000 karakter.' });
    return;
  }

  const db = await getDb();
  const now = nowIso();
  const inserted = await db.get<{ id: number }>(
    `INSERT INTO student_requests (student_user_id, request_type, subject, message, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'pending', ?, ?)
     RETURNING id`,
    req.user!.id,
    cleanType,
    cleanSubject,
    cleanMessage,
    now,
    now
  );

  const newId = Number(inserted!.id);
  const created = await db.get(
    `SELECT
       id,
       student_user_id,
       request_type,
       subject,
       message,
       status,
       decided_at,
       created_at,
       updated_at
     FROM student_requests
     WHERE id = ?`,
    newId
  );

  await notifyAllAdmins({
    type: 'student_request',
    title: 'Bagong Mensahe / Kahilingan',
    message: `${req.user!.fullName} (${req.user!.studentIdNumber || 'Mag-aaral'}): "${cleanSubject}"`,
    relatedEntityType: 'student_request',
    relatedEntityId: newId,
  });

  await logActivity({
    actorUserId: req.user!.id,
    actorRole: 'student',
    action: 'student_request_submitted',
    entityType: 'student_request',
    entityId: newId,
    details: { requestType: cleanType, subject: cleanSubject },
    ipAddress: getClientIp(req),
  });

  res.status(201).json({
    request: created,
    message: 'Naipadala na sa Admin ang iyong mensahe o kahilingan.',
  });
});

export default router;
