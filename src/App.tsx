import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { HomePage } from './pages/HomePage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { ActivityHistoryPage } from './pages/student/ActivityHistoryPage';
import { MyQuestionsPage } from './pages/student/MyQuestionsPage';
import { MyResponsesPage } from './pages/student/MyResponsesPage';
import { SpeakingActivityPage } from './pages/student/SpeakingActivityPage';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { StudentProfilePage } from './pages/student/StudentProfilePage';
import { StudentRequestsPage } from './pages/student/StudentRequestsPage';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminLogsPage } from './pages/admin/AdminLogsPage';
import { AdminNotificationsPage } from './pages/admin/AdminNotificationsPage';
import { AdminQuestionResponsesPage } from './pages/admin/AdminQuestionResponsesPage';
import { AdminQuestionsPage } from './pages/admin/AdminQuestionsPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminRequestsPage } from './pages/admin/AdminRequestsPage';
import { AdminResponseDetailPage } from './pages/admin/AdminResponseDetailPage';
import { AdminResponsesPage } from './pages/admin/AdminResponsesPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminStudentsPage } from './pages/admin/AdminStudentsPage';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />

          {/* Dedicated Auth Routes */}
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicOnlyRoute>
                <RegisterPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <PublicOnlyRoute>
                <ForgotPasswordPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/reset-password"
            element={
              <PublicOnlyRoute>
                <ResetPasswordPage />
              </PublicOnlyRoute>
            }
          />

          {/* Student Portal Routes */}
          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute allowedRole="student">
                <StudentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/speak"
            element={
              <ProtectedRoute allowedRole="student">
                <SpeakingActivityPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/speak/:questionId"
            element={
              <ProtectedRoute allowedRole="student">
                <SpeakingActivityPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/questions"
            element={
              <ProtectedRoute allowedRole="student">
                <MyQuestionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/responses"
            element={
              <ProtectedRoute allowedRole="student">
                <MyResponsesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/history"
            element={
              <ProtectedRoute allowedRole="student">
                <ActivityHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/profile"
            element={
              <ProtectedRoute allowedRole="student">
                <StudentProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/requests"
            element={
              <ProtectedRoute allowedRole="student">
                <StudentRequestsPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Portal Routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/students"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminStudentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/questions"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminQuestionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/questions/:id/responses"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminQuestionResponsesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/responses"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminResponsesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/evaluations"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminResponsesPage
                  defaultStatus="pending_review"
                  pageTitle="Response Evaluation"
                  pageSubtitle="Mga nakabinbing sagot ng mag-aaral na naghihintay ng marka at puna"
                />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/responses/:id"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminResponseDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/requests"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminRequestsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/notifications"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminNotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/logs"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminLogsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute allowedRole="admin">
                <AdminSettingsPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
