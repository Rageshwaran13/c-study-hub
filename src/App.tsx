import { Routes, Route } from 'react-router-dom'
import './index.css'
import { AuthProvider, useAuth } from './context/AuthContext'
import { StudentDashboard } from './pages/student/StudentDashboard'
import { AdminDashboard } from './pages/AdminDashboard'
import { LoginPage } from './pages/LoginPage'

function AppContent() {
  const { user, profile, loading } = useAuth()

  if (loading) return <div>Loading auth...</div>
  if (!user) return <LoginPage />

  return <Routes>
    <Route path="/" element={profile?.role === 'admin' ? <AdminDashboard /> : <StudentDashboard />} />
    <Route path="/admin" element={profile?.role === 'admin' ? <AdminDashboard /> : <div>Access denied</div>} />
  </Routes>
}

function App() {
  return (
    <AuthProvider>
        <AppContent />
    </AuthProvider>
  )
}

export default App