import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '@/hooks/use-auth';
import { SocketProvider } from '@/hooks/use-socket';
import { ProtectedRoute, GuestRoute, AdminRoute, AdminGuestRoute } from '@/components/layout/protected-route';
import { AppLayout } from '@/layouts';
import { AdminLayout } from '@/layouts/admin-layout';
import LandingPage from '@/pages/landing';
import LoginPage from '@/pages/login';
import RegisterPage from '@/pages/register';
import ForgotPasswordPage from '@/pages/forgot-password';
import ResetPasswordPage from '@/pages/reset-password';
import DashboardPage from '@/pages/dashboard';
import BrowsePage from '@/pages/browse';
import FindStudentsPage from '@/pages/find-students';
import MatchesPage from '@/pages/matches';
import MatchDetailPage from '@/pages/match-detail';
import ExchangeRequestsPage from '@/pages/exchange-requests';
import ExchangeRequestDetailPage from '@/pages/exchange-request-detail';
import SkillsPage from '@/pages/skills';
import SkillFormPage from '@/pages/skill-form';
import SkillDetailPage from '@/pages/skill-detail';
import LearningGoalsPage from '@/pages/learning-goals';
import GoalFormPage from '@/pages/goal-form';
import SessionsPage from '@/pages/sessions';
import SessionFormPage from '@/pages/session-form';
import SessionDetailPage from '@/pages/session-detail';
import ReviewsPage from '@/pages/reviews';
import MessagesPage from '@/pages/messages';
import NotificationsPage from '@/pages/notifications';
import ProfilePage from '@/pages/profile';
import EditProfilePage from '@/pages/edit-profile';
import SettingsPage from '@/pages/settings';
import AchievementsPage from '@/pages/achievements';
import VerifyCertificatePage from '@/pages/verify-certificate';
import AdminLoginPage from '@/pages/admin/login';
import AdminOverviewPage from '@/pages/admin/overview';
import AdminStudentsPage from '@/pages/admin/students';
import AdminCategoriesPage from '@/pages/admin/categories';
import AdminExchangesPage from '@/pages/admin/exchanges';
import AdminReportsPage from '@/pages/admin/reports';
import AdminActivityPage from '@/pages/admin/activity';
import AdminAnalyticsPage from '@/pages/admin/analytics';
import AdminSettingsPage from '@/pages/admin/settings';
import PrivacyPage from '@/pages/privacy';
import TermsPage from '@/pages/terms';
import NotFoundPage from '@/pages/not-found';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <Routes>
          {/* Public routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
          <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
          <Route path="/forgot-password" element={<GuestRoute><ForgotPasswordPage /></GuestRoute>} />
          <Route path="/reset-password" element={<GuestRoute><ResetPasswordPage /></GuestRoute>} />
          <Route path="/verify" element={<VerifyCertificatePage />} />
          <Route path="/verify/:code" element={<VerifyCertificatePage />} />

          {/* Protected app routes */}
          <Route path="/app" element={<ProtectedRoute><AppLayout><DashboardPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/browse" element={<ProtectedRoute><AppLayout><BrowsePage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/students" element={<ProtectedRoute><AppLayout><FindStudentsPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/matches" element={<ProtectedRoute><AppLayout><MatchesPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/matches/:studentId" element={<ProtectedRoute><AppLayout><MatchDetailPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/requests" element={<ProtectedRoute><AppLayout><ExchangeRequestsPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/requests/:id" element={<ProtectedRoute><AppLayout><ExchangeRequestDetailPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/skills" element={<ProtectedRoute><AppLayout><SkillsPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/skills/new" element={<ProtectedRoute><AppLayout><SkillFormPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/skills/:id/edit" element={<ProtectedRoute><AppLayout><SkillFormPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/skills/:id" element={<ProtectedRoute><AppLayout><SkillDetailPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/goals" element={<ProtectedRoute><AppLayout><LearningGoalsPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/goals/new" element={<ProtectedRoute><AppLayout><GoalFormPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/goals/:id/edit" element={<ProtectedRoute><AppLayout><GoalFormPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/sessions" element={<ProtectedRoute><AppLayout><SessionsPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/sessions/new" element={<ProtectedRoute><AppLayout><SessionFormPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/sessions/:id" element={<ProtectedRoute><AppLayout><SessionDetailPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/sessions/:id/reschedule" element={<ProtectedRoute><AppLayout><SessionFormPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/reviews" element={<ProtectedRoute><AppLayout><ReviewsPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/messages" element={<ProtectedRoute><AppLayout><MessagesPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/notifications" element={<ProtectedRoute><AppLayout><NotificationsPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/profile" element={<ProtectedRoute><AppLayout><ProfilePage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/profile/edit" element={<ProtectedRoute><AppLayout><EditProfilePage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/settings" element={<ProtectedRoute><AppLayout><SettingsPage /></AppLayout></ProtectedRoute>} />
          <Route path="/app/achievements" element={<ProtectedRoute><AppLayout><AchievementsPage /></AppLayout></ProtectedRoute>} />

          {/* Admin routes */}
          <Route path="/admin/login" element={<AdminGuestRoute><AdminLoginPage /></AdminGuestRoute>} />
          <Route path="/admin" element={<AdminRoute><AdminLayout><AdminOverviewPage /></AdminLayout></AdminRoute>} />
          <Route path="/admin/students" element={<AdminRoute><AdminLayout><AdminStudentsPage /></AdminLayout></AdminRoute>} />
          <Route path="/admin/categories" element={<AdminRoute><AdminLayout><AdminCategoriesPage /></AdminLayout></AdminRoute>} />
          <Route path="/admin/exchanges" element={<AdminRoute><AdminLayout><AdminExchangesPage /></AdminLayout></AdminRoute>} />
          <Route path="/admin/reports" element={<AdminRoute><AdminLayout><AdminReportsPage /></AdminLayout></AdminRoute>} />
          <Route path="/admin/activity" element={<AdminRoute><AdminLayout><AdminActivityPage /></AdminLayout></AdminRoute>} />
          <Route path="/admin/analytics" element={<AdminRoute><AdminLayout><AdminAnalyticsPage /></AdminLayout></AdminRoute>} />
          <Route path="/admin/settings" element={<AdminRoute><AdminLayout><AdminSettingsPage /></AdminLayout></AdminRoute>} />

          {/* Fallback 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
