import type { ReactNode } from 'react'
import { Link, Navigate, Route, Routes } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { Button, EmptyState, Spinner } from './components/ui'
import { AuthProvider } from './context/AuthContext'
import { useAuth } from './hooks/useAuth'
import { AppShell } from './layouts/AppShell'
import { LoginPage } from './pages/LoginPage'
import { AdminOverview } from './pages/admin/AdminOverview'
import { GroupAnalytics } from './pages/admin/GroupAnalytics'
import { ManageProblems } from './pages/admin/ManageProblems'
import { ManageResources } from './pages/admin/ManageResources'
import { ManageStudents } from './pages/admin/ManageStudents'
import { ManageTopics } from './pages/admin/ManageTopics'
import { StudentDetail } from './pages/admin/StudentDetail'
import { LeaderboardPage } from './pages/shared/LeaderboardPage'
import { ProfilePage } from './pages/shared/ProfilePage'
import { MyProgress } from './pages/student/MyProgress'
import { PracticeProblems } from './pages/student/PracticeProblems'
import { ResourcesPage } from './pages/student/ResourcesPage'
import { StudentDashboard } from './pages/student/StudentDashboard'
import { TodaysMission } from './pages/student/TodaysMission'
import { TopicDetail } from './pages/student/TopicDetail'
import { TopicsList } from './pages/student/TopicsList'

function UnauthorizedView() {
  return (
    <EmptyState
      title="Access Denied"
      message="This section is restricted to the study group Admin."
      icon={<ShieldAlert className="h-7 w-7 text-red-400" />}
      action={
        <Link to="/">
          <Button variant="secondary">Return to Dashboard</Button>
        </Link>
      }
    />
  )
}

function AdminOnly({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth()
  return isAdmin ? <>{children}</> : <UnauthorizedView />
}

function AppContent() {
  const { user, profile, loading, isAdmin, recoveryMode } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070913]">
        <Spinner label="Restoring session…" />
      </div>
    )
  }

  if (!user || recoveryMode) {
    return <LoginPage />
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070913]">
        <Spinner label="Loading member profile…" />
      </div>
    )
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={isAdmin ? <AdminOverview /> : <StudentDashboard />} />

        {/* Admin Routes */}
        <Route path="/admin" element={<AdminOnly><AdminOverview /></AdminOnly>} />
        <Route path="/admin/topics" element={<AdminOnly><ManageTopics /></AdminOnly>} />
        <Route path="/admin/resources" element={<AdminOnly><ManageResources /></AdminOnly>} />
        <Route path="/admin/problems" element={<AdminOnly><ManageProblems /></AdminOnly>} />
        <Route path="/admin/students" element={<AdminOnly><ManageStudents /></AdminOnly>} />
        <Route path="/admin/students/:id" element={<AdminOnly><StudentDetail /></AdminOnly>} />
        <Route path="/admin/analytics" element={<AdminOnly><GroupAnalytics /></AdminOnly>} />

        {/* Student Routes */}
        <Route path="/mission" element={<TodaysMission />} />
        <Route path="/topics" element={<TopicsList />} />
        <Route path="/topics/:id" element={<TopicDetail />} />
        <Route path="/problems" element={<PracticeProblems />} />
        <Route path="/progress" element={<MyProgress />} />
        <Route path="/resources" element={<ResourcesPage />} />

        {/* Shared Routes */}
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/profile" element={<ProfilePage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
