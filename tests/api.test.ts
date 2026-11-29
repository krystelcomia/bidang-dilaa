import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import type { AddressInfo } from 'node:net';
import type http from 'node:http';
import { createApp } from '../server/app.js';
import { verifyPassword } from '../server/auth.js';
import { closeDb, getDb } from '../server/db.js';
import { initDatabase, resetSeedCache } from '../server/seed.js';

let server: http.Server;
let baseUrl = '';
let tempDir = '';

class CookieClient {
  private cookies = new Map<string, string>();

  async fetch(urlPath: string, init: RequestInit = {}): Promise<Response> {
    const headers = new Headers(init.headers);
    if (this.cookies.size > 0) {
      const cookieHeader = Array.from(this.cookies.entries())
        .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
        .join('; ');
      headers.set('Cookie', cookieHeader);
    }
    const res = await fetch(`${baseUrl}${urlPath}`, { ...init, headers });
    const setCookies =
      typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
    for (const sc of setCookies) {
      const [pair] = sc.split(';');
      const eq = pair.indexOf('=');
      if (eq !== -1) {
        const key = pair.slice(0, eq).trim();
        const val = decodeURIComponent(pair.slice(eq + 1).trim());
        if (!val || sc.toLowerCase().includes('max-age=0')) {
          this.cookies.delete(key);
        } else {
          this.cookies.set(key, val);
        }
      }
    }
    return res;
  }

  async json<T>(urlPath: string, init: RequestInit = {}): Promise<{ status: number; data: T }> {
    const headers = new Headers(init.headers);
    if (!(init.body instanceof FormData) && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    const res = await this.fetch(urlPath, { ...init, headers });
    const data = (await res.json()) as T;
    return { status: res.status, data };
  }
}

function createSilentWavBuffer(): Buffer {
  // Valid 44-byte WAV header + 1600 bytes of PCM audio samples
  const dataSize = 1600;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM chunk size
  buf.writeUInt16LE(1, 20); // PCM format
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(8000, 24); // sample rate
  buf.writeUInt32LE(8000, 28); // byte rate
  buf.writeUInt16LE(1, 32); // block align
  buf.writeUInt16LE(8, 34); // bits per sample
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);
  return buf;
}

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bidang-dila-test-'));
  process.env.DATABASE_PATH = path.join(tempDir, 'test.db');
  process.env.AUDIO_STORAGE_DIR = path.join(tempDir, 'audio');
  delete process.env.DATABASE_URL;
  delete process.env.POSTGRES_URL;
  delete process.env.BLOB_READ_WRITE_TOKEN;
  process.env.ADMIN_EMAIL = 'admin.test@bidangdila.edu.ph';
  process.env.ADMIN_USERNAME = 'admintest';
  process.env.ADMIN_PASSWORD = 'AdminTest@2026!';
  resetSeedCache();
  await initDatabase();

  const app = createApp();
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => {
      const addr = server.address() as AddressInfo;
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
  await closeDb();
  fs.rmSync(tempDir, { recursive: true, force: true });
});

test('End-to-end Bidang-Dila auth, RBAC, Tagalog question delivery, voice upload, evaluation & reports', async () => {
  const student1 = new CookieClient();
  const student2 = new CookieClient();
  const admin = new CookieClient();

  // 0. Health & Vercel rewrite path normalization checks
  const healthRes = await student1.json<{ ok: boolean; database: string; audioStorage: string }>(
    '/api/health'
  );
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.data.ok, true);

  const vpathHealthRes = await student1.json<{ ok: boolean }>('/api/index?__vpath=health');
  assert.equal(vpathHealthRes.status, 200);
  assert.equal(vpathHealthRes.data.ok, true);

  // 1. Login before account creation is rejected; register student 1 does NOT auto-login
  const preRegLogin = await student1.json<{ error: string }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      identifier: 'juan@school.edu.ph',
      password: 'Student@2026',
    }),
  });
  assert.equal(preRegLogin.status, 401);

  // Registration requires exact 6-character recovery code
  const regNoCode = await student1.json<{ error: string }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Juan Dela Cruz',
      studentId: '2026-0001',
      email: 'juan@school.edu.ph',
      username: 'juandc',
      password: 'Student@2026',
      confirmPassword: 'Student@2026',
    }),
  });
  assert.equal(regNoCode.status, 400);

  const regRes = await student1.json<{
    requiresLogin: boolean;
    message: string;
    user: { id: number; role: string; studentIdNumber: string };
  }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Juan Dela Cruz',
      studentId: '2026-0001',
      email: 'juan@school.edu.ph',
      username: 'juandc',
      password: 'Student@2026',
      confirmPassword: 'Student@2026',
      recoveryCode: 'JnD206',
      gradeLevel: 'Baitang 10',
      section: 'Rizal',
    }),
  });
  assert.equal(regRes.status, 201);
  assert.equal(regRes.data.requiresLogin, true);
  assert.ok(regRes.data.message);
  assert.equal(regRes.data.user.role, 'student');
  assert.equal(regRes.data.user.studentIdNumber, '2026-0001');

  // Verify student1 is NOT automatically authenticated after registration
  const unauthMe = await student1.json<{ user: null }>('/api/auth/me');
  assert.equal(unauthMe.status, 200);
  assert.equal(unauthMe.data.user, null);
  const unauthDash = await student1.json('/api/student/dashboard');
  assert.equal(unauthDash.status, 401);

  // Student 1 logs in via the login endpoint
  const loginRes1 = await student1.json<{ user: { id: number; username: string } }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      identifier: 'juan@school.edu.ph',
      password: 'Student@2026',
      rememberMe: true,
    }),
  });
  assert.equal(loginRes1.status, 200);
  assert.equal(loginRes1.data.user.username, 'juandc');

  // 2. Duplicate email / username / studentId rejected
  const dupRes = await student2.json<{ error: string }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Duplicate User',
      studentId: '2026-0001',
      email: 'other@school.edu.ph',
      username: 'otheruser',
      password: 'Student@2026',
      confirmPassword: 'Student@2026',
      recoveryCode: 'Dup206',
    }),
  });
  assert.equal(dupRes.status, 409);

  // Register student 2 legitimately without username or section (auto-generates unique username)
  const reg2 = await student2.json<{
    requiresLogin: boolean;
    user: { id: number; username: string; section: string };
  }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Maria Santos',
      studentId: '2026-0002',
      email: 'maria@school.edu.ph',
      password: 'Student@2026',
      confirmPassword: 'Student@2026',
      recoveryCode: 'MrS206',
    }),
  });
  assert.equal(reg2.status, 201);
  assert.equal(reg2.data.requiresLogin, true);
  assert.equal(reg2.data.user.username, 'maria');
  assert.equal(reg2.data.user.section, '');

  // Student 2 also cannot access portal until logging in
  const stu2BeforeLogin = await student2.json('/api/student/questions');
  assert.equal(stu2BeforeLogin.status, 401);

  const loginRes2 = await student2.json<{ user: { id: number } }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      identifier: 'maria@school.edu.ph',
      password: 'Student@2026',
      rememberMe: true,
    }),
  });
  assert.equal(loginRes2.status, 200);

  // 3. Session persistence check (/api/auth/me)
  const me1 = await student1.json<{ user: { username: string; role: string } }>('/api/auth/me');
  assert.equal(me1.status, 200);
  assert.equal(me1.data.user.username, 'juandc');

  // 4. RBAC check: student cannot access admin endpoints
  const forbiddenAdmin = await student1.json('/api/admin/dashboard');
  assert.equal(forbiddenAdmin.status, 403);

  // 5. Student dashboard delivers an active published random Tagalog question
  const stuDash = await student1.json<{
    assignedQuestion: { id: number; title: string; content: string } | null;
    stats: { totalQuestionsAnswered: number; pendingQuestions: number };
  }>('/api/student/dashboard');
  assert.equal(stuDash.status, 200);
  assert.ok(stuDash.data.assignedQuestion);
  const assignedQId = stuDash.data.assignedQuestion!.id;
  assert.equal(stuDash.data.stats.totalQuestionsAnswered, 0);
  assert.ok(stuDash.data.stats.pendingQuestions >= 12);

  // 6. Student submits voice recording + Tagalog transcription
  const wavBuf = createSilentWavBuffer();
  const form = new FormData();
  form.append('audio', new Blob([wavBuf], { type: 'audio/wav' }), 'sagot.wav');
  form.append('questionId', String(assignedQId));
  form.append('durationSeconds', '12');
  form.append(
    'rawTranscript',
    'Mahalaga ang pagtutulungan sa paaralan upang umunlad ang bawat mag-aaral.'
  );
  form.append(
    'finalTranscript',
    'Mahalaga ang pagtutulungan sa paaralan upang umunlad ang bawat mag-aaral.'
  );
  form.append('languageCode', 'fil-PH');
  form.append('recognitionMethod', 'web_speech_fil_ph');
  form.append('wasEdited', 'false');

  const uploadRes = await student1.fetch('/api/student/responses', {
    method: 'POST',
    body: form,
  });
  assert.equal(uploadRes.status, 201);
  const uploaded = (await uploadRes.json()) as { id: number };
  assert.ok(uploaded.id > 0);

  // 7. Duplicate submission for same question blocked
  const formDup = new FormData();
  formDup.append('audio', new Blob([wavBuf], { type: 'audio/wav' }), 'sagot2.wav');
  formDup.append('questionId', String(assignedQId));
  formDup.append('durationSeconds', '5');
  formDup.append('finalTranscript', 'Pang-alawang subok.');
  const dupSubmit = await student1.fetch('/api/student/responses', {
    method: 'POST',
    body: formDup,
  });
  assert.equal(dupSubmit.status, 409);

  // 8. Student 2 cannot listen to Student 1's audio recording
  const unauthorizedAudio = await student2.fetch(`/api/responses/${uploaded.id}/audio`);
  assert.equal(unauthorizedAudio.status, 403);

  // Student 1 CAN stream their own audio with Range support (206)
  const ownAudio = await student1.fetch(`/api/responses/${uploaded.id}/audio`, {
    headers: { Range: 'bytes=0-99' },
  });
  assert.equal(ownAudio.status, 206);
  const ownChunk = Buffer.from(await ownAudio.arrayBuffer());
  assert.equal(ownChunk.length, 100);

  // 9. Admin logs in and verifies notifications + question management + evaluation
  const adminLogin = await admin.json<{ user: { role: string } }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      identifier: 'admintest',
      password: 'AdminTest@2026!',
      rememberMe: true,
    }),
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.data.user.role, 'admin');

  const adminDash = await admin.json<{
    stats: {
      totalRegisteredStudents: number;
      totalSubmittedResponses: number;
      pendingEvaluations: number;
      unreadNotifications: number;
    };
  }>('/api/admin/dashboard');
  assert.equal(adminDash.data.stats.totalRegisteredStudents, 2);
  assert.equal(adminDash.data.stats.totalSubmittedResponses, 1);
  assert.equal(adminDash.data.stats.pendingEvaluations, 1);
  assert.ok(adminDash.data.stats.unreadNotifications >= 3);

  // Admin creates a new Filipino question
  const catRes = await admin.json<{ categories: Array<{ id: number; name: string }> }>(
    '/api/admin/categories'
  );
  const newQ = await admin.json<{ question: { id: number; title: string } }>('/api/admin/questions', {
    method: 'POST',
    body: JSON.stringify({
      title: 'Wikang Filipino sa Makabagong Panahon',
      content: 'Paano mo mapapanatiling buhay ang wikang Filipino sa social media?',
      categoryId: catRes.data.categories[0].id,
      difficulty: 'Intermediate',
      status: 'active',
      isPublished: true,
      prepSeconds: 15,
    }),
  });
  assert.equal(newQ.status, 201);

  // Admin streams student audio directly
  const adminAudio = await admin.fetch(`/api/responses/${uploaded.id}/audio`);
  assert.equal(adminAudio.status, 200);
  assert.equal((await adminAudio.arrayBuffer()).byteLength, wavBuf.byteLength);

  // Admin evaluates student response
  const evalRes = await admin.json('/api/admin/responses/' + uploaded.id + '/evaluate', {
    method: 'PUT',
    body: JSON.stringify({
      score: 92,
      criteriaScores: { katatasan: 23, nilalaman: 28, balarila: 23, kumpiyansa: 18 },
      ratingLabel: 'Napakahusay',
      status: 'evaluated',
      feedbackText: 'Napakalinaw ng bigkas at maayos ang organisasyon ng ideya.',
      allowResubmit: false,
    }),
  });
  assert.equal(evalRes.status, 200);

  // Student sees evaluation & feedback
  const stuResponses = await student1.json<{
    responses: Array<{ id: number; score: number; feedback_text: string; evaluation_status: string }>;
  }>('/api/student/responses');
  assert.equal(stuResponses.data.responses[0].score, 92);
  assert.equal(stuResponses.data.responses[0].evaluation_status, 'evaluated');
  assert.match(stuResponses.data.responses[0].feedback_text, /Napakalinaw/);

  // 10. Reports & Real Excel / PDF Exports
  const reportJson = await admin.json<{
    summary: { evaluatedCount: number; averageScore: number };
  }>('/api/admin/reports');
  assert.equal(reportJson.data.summary.evaluatedCount, 1);
  assert.equal(reportJson.data.summary.averageScore, 92);

  const xlsxRes = await admin.fetch('/api/admin/reports/export?format=xlsx');
  assert.equal(xlsxRes.status, 200);
  const xlsxBuf = Buffer.from(await xlsxRes.arrayBuffer());
  assert.equal(xlsxBuf.subarray(0, 2).toString('hex'), '504b'); // PK zip header

  const pdfRes = await admin.fetch('/api/admin/reports/export?format=pdf');
  assert.equal(pdfRes.status, 200);
  const pdfBuf = Buffer.from(await pdfRes.arrayBuffer());
  assert.equal(pdfBuf.subarray(0, 5).toString('utf8'), '%PDF-');

  // 11. Recovery Code view in Profile + Forgot Password & Reset Password verification
  const viewedCodeRes = await student1.json<{ recoveryCode: string }>('/api/student/recovery-code');
  assert.equal(viewedCodeRes.status, 200);
  assert.equal(viewedCodeRes.data.recoveryCode, 'JnD206');

  // Inaccurate recovery code must be rejected (401); exact case mismatch also rejected
  const wrongCodeRes = await student1.json<{ error: string }>('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'juandc', recoveryCode: 'jnd206' }),
  });
  assert.equal(wrongCodeRes.status, 401);

  const fpRes = await student1.json<{ devResetUrl?: string; resetUrl?: string; verified?: boolean }>(
    '/api/auth/forgot-password',
    {
      method: 'POST',
      body: JSON.stringify({
        identifier: 'juandc',
        recoveryCode: viewedCodeRes.data.recoveryCode,
      }),
    }
  );
  assert.equal(fpRes.status, 200);
  assert.equal(fpRes.data.verified, true);
  const resolvedResetUrl = fpRes.data.resetUrl || fpRes.data.devResetUrl;
  assert.ok(resolvedResetUrl);
  const resetToken = new URL('http://localhost' + resolvedResetUrl!).searchParams.get('token');
  assert.ok(resetToken);

  const rpRes = await student1.json('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({
      token: resetToken,
      password: 'NewStudent@2026',
      confirmPassword: 'NewStudent@2026',
    }),
  });
  assert.equal(rpRes.status, 200);

  // Old session invalidated; login with new password works
  const oldSessCheck = await student1.json('/api/auth/me');
  assert.equal((oldSessCheck.data as { user: null }).user, null);

  const relogin = await student1.json<{ user: { username: string } }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'juan@school.edu.ph', password: 'NewStudent@2026' }),
  });
  assert.equal(relogin.status, 200);
  assert.equal(relogin.data.user.username, 'juandc');

  // 12. Admin edits & unpublishes question, switches to manual mode, assigns + allows resubmit
  const unpub = await admin.json<{ question: { is_published: number } }>(
    `/api/admin/questions/${newQ.data.question.id}`,
    {
      method: 'PATCH',
      body: JSON.stringify({
        title: 'Wikang Filipino Ngayon',
        isPublished: false,
      }),
    }
  );
  assert.equal(unpub.status, 200);
  assert.equal(unpub.data.question.is_published, 0);

  const hiddenFromStu = await student1.json(`/api/student/questions/${newQ.data.question.id}`);
  assert.equal(hiddenFromStu.status, 404);

  // Allow resubmit on the previously answered question & verify attempt #2 succeeds
  const allowRes = await admin.json(
    `/api/admin/responses/${uploaded.id}/evaluate`,
    {
      method: 'PUT',
      body: JSON.stringify({
        score: 88,
        status: 'needs_revision',
        feedbackText: 'Subukan muling mag-record nang mas malinaw.',
        allowResubmit: true,
      }),
    }
  );
  assert.equal(allowRes.status, 200);

  const formAttempt2 = new FormData();
  formAttempt2.append('audio', new Blob([wavBuf], { type: 'audio/wav' }), 'sagot-retry.wav');
  formAttempt2.append('questionId', String(assignedQId));
  formAttempt2.append('durationSeconds', '15');
  formAttempt2.append('finalTranscript', 'Pangalawang sagot na mas maayos at malinaw.');
  const retryUpload = await student1.fetch('/api/student/responses', {
    method: 'POST',
    body: formAttempt2,
  });
  assert.equal(retryUpload.status, 201);

  // Switch assignment mode to manual and assign question to student 2
  const settingsRes = await admin.json<{ settings: { question_assignment_mode: string } }>(
    '/api/admin/settings',
    {
      method: 'PUT',
      body: JSON.stringify({ questionAssignmentMode: 'manual', defaultPrepSeconds: 10 }),
    }
  );
  assert.equal(settingsRes.status, 200);
  assert.equal(settingsRes.data.settings.question_assignment_mode, 'manual');

  const stu2Empty = await student2.json<{ questions: unknown[] }>('/api/student/questions');
  assert.equal(stu2Empty.data.questions.length, 0);

  const assignRes = await admin.json<{ assignedCount: number }>(
    `/api/admin/questions/${assignedQId}/assign`,
    {
      method: 'POST',
      body: JSON.stringify({ studentIds: [reg2.data.user.id] }),
    }
  );
  assert.equal(assignRes.status, 200);
  assert.equal(assignRes.data.assignedCount, 1);

  const stu2Assigned = await student2.json<{ questions: Array<{ id: number }> }>(
    '/api/student/questions'
  );
  assert.equal(stu2Assigned.data.questions.length, 1);

  // 13. Admin deactivates student 1 -> session revoked immediately & login blocked
  const deact = await admin.json(`/api/admin/students/${regRes.data.user.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'inactive' }),
  });
  assert.equal(deact.status, 200);

  const revokedSess = await student1.json('/api/student/dashboard');
  assert.equal(revokedSess.status, 401);

  const blockedLogin = await student1.json('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: 'juandc', password: 'NewStudent@2026' }),
  });
  assert.equal(blockedLogin.status, 403);

  // 14. Admin deletes student 1 & deletes temporary question cleanly
  const delStu = await admin.json(`/api/admin/students/${regRes.data.user.id}`, {
    method: 'DELETE',
  });
  assert.equal(delStu.status, 200);

  const delQ = await admin.json(`/api/admin/questions/${newQ.data.question.id}`, {
    method: 'DELETE',
  });
  assert.equal(delQ.status, 200);

  // 15. Student Message/Request -> Admin Approve/Reject Only workflow
  const req1Create = await student2.json<{ request: { id: number; status: string } }>(
    '/api/student/requests',
    {
      method: 'POST',
      body: JSON.stringify({
        requestType: 'inquiry',
        subject: 'Tanong tungkol sa gawain',
        message: 'Puwede po bang malaman kung bukas na ang bagong tanong?',
      }),
    }
  );
  assert.equal(req1Create.status, 201);
  assert.equal(req1Create.data.request.status, 'pending');

  const req2Create = await student2.json<{ request: { id: number; status: string } }>(
    '/api/student/requests',
    {
      method: 'POST',
      body: JSON.stringify({
        requestType: 'issue',
        subject: 'Problema sa mikropono',
        message: 'Hindi gumana ang mikropono ko sa unang subok.',
      }),
    }
  );
  assert.equal(req2Create.status, 201);

  const adminReqs = await admin.json<{
    requests: Array<{ id: number; status: string; subject: string }>;
    counts: { pending: number };
  }>('/api/admin/requests');
  assert.equal(adminReqs.status, 200);
  assert.equal(adminReqs.data.counts.pending, 2);

  const invalidDecision = await admin.json(
    `/api/admin/requests/${req1Create.data.request.id}/decision`,
    {
      method: 'PATCH',
      body: JSON.stringify({ decision: 'custom_reply' }),
    }
  );
  assert.equal(invalidDecision.status, 400);

  const approveRes = await admin.json<{ ok: boolean; request: { status: string } }>(
    `/api/admin/requests/${req1Create.data.request.id}/decision`,
    {
      method: 'PATCH',
      body: JSON.stringify({ decision: 'approved' }),
    }
  );
  assert.equal(approveRes.status, 200);
  assert.equal(approveRes.data.request.status, 'approved');

  const rejectRes = await admin.json<{ ok: boolean; request: { status: string } }>(
    `/api/admin/requests/${req2Create.data.request.id}/decision`,
    {
      method: 'PATCH',
      body: JSON.stringify({ decision: 'rejected' }),
    }
  );
  assert.equal(rejectRes.status, 200);
  assert.equal(rejectRes.data.request.status, 'rejected');

  const stu2Reqs = await student2.json<{
    requests: Array<{ id: number; status: string }>;
  }>('/api/student/requests');
  assert.equal(stu2Reqs.status, 200);
  const stu2Approved = stu2Reqs.data.requests.find((r) => r.id === req1Create.data.request.id);
  const stu2Rejected = stu2Reqs.data.requests.find((r) => r.id === req2Create.data.request.id);
  assert.equal(stu2Approved?.status, 'approved');
  assert.equal(stu2Rejected?.status, 'rejected');

  // 16. Admin notifications read-all & logs check
  const markReadAll = await admin.json('/api/admin/notifications/read-all', { method: 'PATCH' });
  assert.equal(markReadAll.status, 200);
  const logsRes = await admin.json<{ logs: Array<{ action: string }> }>('/api/admin/logs');
  assert.ok(logsRes.data.logs.length > 5);
});

test('Legacy default admin migrates to admin@bidangdila.ph and logs in cleanly', async () => {
  const db = await getDb();
  await db.run("UPDATE users SET email = 'admin@bidangdila.edu.ph' WHERE role = 'admin'");

  delete process.env.ADMIN_EMAIL;
  delete process.env.ADMIN_USERNAME;
  delete process.env.ADMIN_PASSWORD;
  resetSeedCache();
  await initDatabase();

  const migratedAdmin = await db.get<{ email: string; password_hash: string }>(
    "SELECT email, password_hash FROM users WHERE role = 'admin' LIMIT 1"
  );
  assert.equal(migratedAdmin?.email, 'admin@bidangdila.ph');
  assert.equal(verifyPassword('BidangDilaAdmin#2026', migratedAdmin?.password_hash ?? ''), true);

  const client = new CookieClient();
  const loginRes = await client.json<{ user: { role: string; email: string } }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      identifier: 'admin@bidangdila.ph',
      password: 'BidangDilaAdmin#2026',
      rememberMe: false,
    }),
  });
  assert.equal(loginRes.status, 200);
  assert.equal(loginRes.data.user.role, 'admin');
  assert.equal(loginRes.data.user.email, 'admin@bidangdila.ph');
});

test('Continuous Start Speaking session, history persistence, and Admin Correct/Incorrect feedback sync', async () => {
  const stuClient = new CookieClient();
  const admClient = new CookieClient();
  const wavBuf = createSilentWavBuffer();

  // Ensure Admin switches assignment mode back to random & logs in
  const admLogin = await admClient.json('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      identifier: 'admin@bidangdila.ph',
      password: 'BidangDilaAdmin#2026',
    }),
  });
  assert.equal(admLogin.status, 200);

  await admClient.json('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify({ questionAssignmentMode: 'random', defaultPrepSeconds: 15 }),
  });

  // Register & log in a fresh student
  const regRes = await stuClient.json<{ requiresLogin: boolean; user: { id: number } }>(
    '/api/auth/register',
    {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Liza Soberano',
        studentId: '2026-0777',
        email: 'liza@school.edu.ph',
        password: 'Student@2026',
        confirmPassword: 'Student@2026',
        recoveryCode: 'Liz777',
        gradeLevel: 'Baitang 10',
      }),
    }
  );
  assert.equal(regRes.status, 201);

  const stuLogin = await stuClient.json('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      identifier: 'liza@school.edu.ph',
      password: 'Student@2026',
    }),
  });
  assert.equal(stuLogin.status, 200);

  // 1. Entering Start Speaking immediately provides active session + question
  const start1 = await stuClient.json<{
    session: { id: number };
    question: { id: number; title: string };
    currentResponses: unknown[];
    sessionsHistory: unknown[];
  }>('/api/student/speaking-sessions/start', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  assert.equal(start1.status, 200);
  assert.ok(start1.data.session?.id > 0);
  assert.ok(start1.data.question?.id > 0);
  const sess1Id = start1.data.session.id;

  // 2. Submit two consecutive continuous responses in Session 1
  const q1Id = start1.data.question.id;
  const form1 = new FormData();
  form1.append('audio', new Blob([wavBuf], { type: 'audio/wav' }), 's1.wav');
  form1.append('questionId', String(q1Id));
  form1.append('speakingSessionId', String(sess1Id));
  form1.append('continuous', 'true');
  form1.append('durationSeconds', '10');
  form1.append('finalTranscript', 'Unang tuloy-tuloy na sagot sa Tagalog.');

  const sub1 = await stuClient.json<{
    id: number;
    response: { id: number; speaking_session_id: number; question_id: number };
    nextQuestion: { id: number } | null;
  }>('/api/student/responses', { method: 'POST', body: form1 });
  assert.equal(sub1.status, 201);
  assert.equal(sub1.data.response.speaking_session_id, sess1Id);
  assert.ok(sub1.data.nextQuestion?.id);
  assert.notEqual(sub1.data.nextQuestion!.id, q1Id);

  const q2Id = sub1.data.nextQuestion!.id;
  const form2 = new FormData();
  form2.append('audio', new Blob([wavBuf], { type: 'audio/wav' }), 's2.wav');
  form2.append('questionId', String(q2Id));
  form2.append('speakingSessionId', String(sess1Id));
  form2.append('continuous', 'true');
  form2.append('durationSeconds', '11');
  form2.append('finalTranscript', 'Pangalawang sagot sa parehong sesyon.');

  const sub2 = await stuClient.json<{
    id: number;
    response: { id: number; speaking_session_id: number };
  }>('/api/student/responses', { method: 'POST', body: form2 });
  assert.equal(sub2.status, 201);

  // 3. Admin sees both student responses immediately in shared DB and grades 1 Correct + 1 Incorrect
  const admList = await admClient.json<{ responses: Array<{ id: number }> }>(
    `/api/admin/responses?studentUserId=${regRes.data.user.id}`
  );
  assert.equal(admList.status, 200);
  assert.equal(admList.data.responses.length, 2);

  const evalCorrect = await admClient.json(`/api/admin/responses/${sub1.data.id}/evaluate`, {
    method: 'PUT',
    body: JSON.stringify({
      score: 95,
      isCorrect: true,
      status: 'evaluated',
      feedbackText: 'Tumpak at napakalinaw ng paliwanag.',
    }),
  });
  assert.equal(evalCorrect.status, 200);

  const evalIncorrect = await admClient.json(`/api/admin/responses/${sub2.data.id}/evaluate`, {
    method: 'PUT',
    body: JSON.stringify({
      score: 55,
      isCorrect: false,
      status: 'evaluated',
      feedbackText: 'Kailangan pang dagdagan ng tiyak na halimbawa.',
    }),
  });
  assert.equal(evalIncorrect.status, 200);

  // 3b. Question-specific Admin endpoint returns complete answer details for that question
  const qDetailRes = await admClient.json<{
    question: { id: number; response_count: number; unique_students_count: number };
    responses: Array<{
      id: number;
      question_id: number;
      student_name: string;
      final_transcript: string;
      is_correct: number | null;
      feedback_text: string | null;
      word_count: number;
    }>;
  }>(`/api/admin/questions/${q1Id}`);
  assert.equal(qDetailRes.status, 200);
  assert.ok(qDetailRes.data.question.response_count >= 1);
  assert.ok(qDetailRes.data.question.unique_students_count >= 1);
  const lizaQ1Answer = qDetailRes.data.responses.find((r) => r.id === sub1.data.id);
  assert.ok(lizaQ1Answer);
  assert.equal(lizaQ1Answer!.question_id, q1Id);
  assert.equal(lizaQ1Answer!.student_name, 'Liza Soberano');
  assert.equal(lizaQ1Answer!.is_correct, 1);
  assert.match(lizaQ1Answer!.feedback_text ?? '', /Tumpak/);

  // 4. Student navigates away & returns to Start Speaking -> previous session moves to history with counts & Correct/Incorrect verdicts
  const start2 = await stuClient.json<{
    session: { id: number };
    question: { id: number };
    sessionsHistory: Array<{
      id: number;
      started_at: string;
      answered_count: number;
      correct_count: number;
      incorrect_count: number;
      responses: Array<{ id: number; is_correct: number | null; feedback_text: string }>;
    }>;
    overallStats: {
      totalSessions: number;
      totalAnswered: number;
      totalCorrect: number;
      totalIncorrect: number;
    };
  }>('/api/student/speaking-sessions/start', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  assert.equal(start2.status, 200);
  assert.notEqual(start2.data.session.id, sess1Id);
  assert.equal(start2.data.sessionsHistory.length, 1);
  assert.equal(start2.data.sessionsHistory[0].answered_count, 2);
  assert.equal(start2.data.sessionsHistory[0].correct_count, 1);
  assert.equal(start2.data.sessionsHistory[0].incorrect_count, 1);
  assert.ok(start2.data.sessionsHistory[0].started_at);
  assert.equal(start2.data.overallStats.totalAnswered, 2);
  assert.equal(start2.data.overallStats.totalCorrect, 1);
  assert.equal(start2.data.overallStats.totalIncorrect, 1);

  const r1Hist = start2.data.sessionsHistory[0].responses.find((r) => r.id === sub1.data.id);
  const r2Hist = start2.data.sessionsHistory[0].responses.find((r) => r.id === sub2.data.id);
  assert.equal(r1Hist?.is_correct, 1);
  assert.match(r1Hist?.feedback_text ?? '', /Tumpak/);
  assert.equal(r2Hist?.is_correct, 0);
  assert.match(r2Hist?.feedback_text ?? '', /halimbawa/);

  // 5. Admin creates a new question -> immediately appears in active student account (both random and manual modes)
  const adminCats = await admClient.json<{ categories: Array<{ id: number }> }>('/api/admin/categories');
  assert.ok(adminCats.data.categories.length > 0);
  const createdQ = await admClient.json<{
    question: { id: number; title: string; target_grade_level: string };
    assignedCount: number;
  }>('/api/admin/questions', {
    method: 'POST',
    body: JSON.stringify({
      title: 'Bagong Tanong Mula sa Admin',
      content: 'Ano ang kahalagahan ng disiplina sa online na pag-aaral?',
      categoryId: adminCats.data.categories[0].id,
      difficulty: 'Intermediate',
      targetGradeLevel: 'Pangkalahatan',
      status: 'active',
      isPublished: true,
      prepSeconds: 20,
      assignToStudents: true,
    }),
  });
  assert.equal(createdQ.status, 201);
  assert.ok(createdQ.data.assignedCount >= 1);

  const stuQuestionsAfterAdd = await stuClient.json<{
    questions: Array<{ id: number; title: string }>;
  }>('/api/student/questions');
  assert.equal(stuQuestionsAfterAdd.status, 200);
  assert.ok(
    stuQuestionsAfterAdd.data.questions.some((q) => q.id === createdQ.data.question.id)
  );

  // Also test quick unpublish -> hidden from student -> re-publish -> visible again, then delete
  const quickUnpub = await admClient.json<{ question: { is_published: number } }>(
    `/api/admin/questions/${createdQ.data.question.id}`,
    { method: 'PATCH', body: JSON.stringify({ isPublished: false }) }
  );
  assert.equal(quickUnpub.status, 200);
  assert.equal(quickUnpub.data.question.is_published, 0);

  const stuHiddenCheck = await stuClient.json<{ questions: Array<{ id: number }> }>(
    '/api/student/questions'
  );
  assert.equal(
    stuHiddenCheck.data.questions.some((q) => q.id === createdQ.data.question.id),
    false
  );

  await admClient.json(`/api/admin/questions/${createdQ.data.question.id}`, {
    method: 'DELETE',
  });

  // 6. Voice upload handles diverse browser container MIMEs and saves byte-for-byte for Admin playback & review
  const voiceSamples = [
    { filename: 'safari-voice.m4a', type: 'audio/mp4;codecs=mp4a.40.2', transcript: 'Unang boses mula sa browser.' },
    { filename: 'fallback-voice.webm', type: 'application/octet-stream', transcript: 'Pangalawang boses na walang mimetype.' },
  ];
  for (const sample of voiceSamples) {
    const startSampleSess = await stuClient.json<{ session: { id: number }; question: { id: number } }>(
      '/api/student/speaking-sessions/start',
      { method: 'POST', body: JSON.stringify({}) }
    );
    assert.equal(startSampleSess.status, 200);
    const vf = new FormData();
    vf.append('audio', new Blob([wavBuf], { type: sample.type }), sample.filename);
    vf.append('questionId', String(startSampleSess.data.question.id));
    vf.append('speakingSessionId', String(startSampleSess.data.session.id));
    vf.append('continuous', 'true');
    vf.append('durationSeconds', '7');
    vf.append('finalTranscript', sample.transcript);

    const vUp = await stuClient.json<{ id: number; response: { id: number } }>(
      '/api/student/responses',
      { method: 'POST', body: vf }
    );
    assert.equal(vUp.status, 201);

    const admDash = await admClient.json<{
      recentPendingResponses: Array<{ id: number }>;
    }>('/api/admin/dashboard');
    assert.ok(admDash.data.recentPendingResponses.some((r) => r.id === vUp.data.id));

    const admAll = await admClient.json<{
      responses: Array<{ id: number; final_transcript: string }>;
    }>(`/api/admin/responses?studentUserId=${regRes.data.user.id}`);
    const savedForAdmin = admAll.data.responses.find((r) => r.id === vUp.data.id);
    assert.ok(savedForAdmin);
    assert.equal(savedForAdmin!.final_transcript, sample.transcript);

    const admAudio = await admClient.fetch(`/api/responses/${vUp.data.id}/audio`);
    assert.equal(admAudio.status, 200);
    const audioArr = Buffer.from(await admAudio.arrayBuffer());
    assert.equal(audioArr.equals(wavBuf), true);
  }

  // Clean up test student
  await admClient.json(`/api/admin/students/${regRes.data.user.id}`, { method: 'DELETE' });
});
