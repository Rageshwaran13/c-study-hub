import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  BarChart3,
  BookOpen,
  Code2,
  Flame,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  User,
  Users,
  X,
  Zap,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { fetchMyStats } from '../services/api'
import { formatISTHeaderDate } from '../utils/date'

type NavItem = {
  to: string
  label: string
  icon: ReactNode
  end?: boolean
}

export function AppShell({ children }: { children: ReactNode }) {
  const { profile, isAdmin, signOut } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [xp, setXp] = useState(0)
  const [streak, setStreak] = useState(0)
  const location = useLocation()

  useEffect(() => {
    if (isAdmin) return
    let active = true
    fetchMyStats().then((s) => {
      if (!active) return
      setXp(s.totalXP)
      setStreak(s.streak)
    })
    return () => {
      active = false
    }
  }, [isAdmin, location.pathname])

  const studentNav: NavItem[] = [
    { to: '/', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: '/mission', label: "Today's Mission", icon: <Target className="h-4 w-4" /> },
    { to: '/topics', label: 'Topics', icon: <BookOpen className="h-4 w-4" /> },
    { to: '/problems', label: 'Practice Problems', icon: <Code2 className="h-4 w-4" /> },
    { to: '/progress', label: 'My Progress', icon: <Sparkles className="h-4 w-4" /> },
    { to: '/leaderboard', label: 'Leaderboard', icon: <Trophy className="h-4 w-4" /> },
    { to: '/resources', label: 'Resources', icon: <FolderKanban className="h-4 w-4" /> },
    { to: '/profile', label: 'My Profile', icon: <User className="h-4 w-4" /> },
  ]

  const adminNav: NavItem[] = [
    { to: '/', label: 'Admin Overview', icon: <LayoutDashboard className="h-4 w-4" />, end: true },
    { to: '/admin/topics', label: 'Topics', icon: <BookOpen className="h-4 w-4" /> },
    { to: '/admin/resources', label: 'Resources', icon: <FolderKanban className="h-4 w-4" /> },
    { to: '/admin/problems', label: 'Practice Problems', icon: <Code2 className="h-4 w-4" /> },
    { to: '/admin/students', label: 'Students & Invites', icon: <Users className="h-4 w-4" /> },
    { to: '/admin/analytics', label: 'Group Analytics', icon: <BarChart3 className="h-4 w-4" /> },
    { to: '/leaderboard', label: 'Leaderboard', icon: <Trophy className="h-4 w-4" /> },
    { to: '/profile', label: 'My Profile', icon: <User className="h-4 w-4" /> },
  ]

  const navItems = isAdmin ? adminNav : studentNav
  const displayName = profile?.name || profile?.email?.split('@')[0] || 'Member'

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 font-mono text-lg font-bold text-white shadow-[0_0_20px_rgba(139,92,246,0.45)]">
            C
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-slate-100">
              C<span className="text-violet-400">Study</span> Hub
            </div>
            <div className="text-[11px] text-slate-400">C Programming Study Group</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 lg:hidden cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'border border-violet-500/40 bg-gradient-to-r from-violet-600/25 to-blue-600/15 text-white shadow-[0_0_16px_rgba(139,92,246,0.2)]'
                  : 'border border-transparent text-slate-400 hover:bg-white/5 hover:text-slate-100'
              }`
            }
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 p-4 space-y-3">
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-500/20 text-sm font-semibold text-violet-300">
            {displayName.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-100">{displayName}</p>
            <p className="truncate text-xs text-slate-400">{profile?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void signOut()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-300 transition-colors hover:bg-red-500/20 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen flex bg-[#070913] text-slate-100">
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 border-r border-white/10 bg-[#0a0d1a]/95 backdrop-blur-xl">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-white/10 bg-[#0a0d1a]">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-white/10 bg-[#070913]/85 px-4 py-3.5 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation"
                className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 lg:hidden cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-semibold text-slate-100 sm:text-lg">
                    Welcome back, {displayName}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                      isAdmin
                        ? 'border-violet-500/40 bg-violet-500/15 text-violet-300'
                        : 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                    }`}
                  >
                    {isAdmin && <ShieldCheck className="h-3 w-3" />}
                    {isAdmin ? 'Admin' : 'Student'}
                  </span>
                </div>
                <p className="text-xs text-slate-400">{formatISTHeaderDate()} (IST)</p>
              </div>
            </div>

            {!isAdmin && (
              <div className="flex items-center gap-2.5">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-300">
                  <Zap className="h-3.5 w-3.5 text-violet-400" />
                  {xp} XP
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
                  <Flame className="h-3.5 w-3.5 text-cyan-400" />
                  {streak}d streak
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  )
}
