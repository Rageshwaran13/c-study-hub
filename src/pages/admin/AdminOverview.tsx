import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, CheckCircle2, Code2, Plus, Trophy, Users } from 'lucide-react'
import {
  Button,
  Card,
  DifficultyBadge,
  EmptyState,
  PageHeader,
  ProgressRing,
  Spinner,
  StatCard,
} from '../../components/ui'
import {
  fetchDashboardStats,
  fetchLeaderboard,
  fetchStudents,
  fetchTodaysMission,
} from '../../services/api'
import type { DashboardStats, LeaderboardRow, StudentRow, Topic } from '../../types'
import { formatISTDate } from '../../utils/date'

export function AdminOverview() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [mission, setMission] = useState<Topic | null>(null)
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([])
  const [students, setStudents] = useState<StudentRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([
      fetchDashboardStats(),
      fetchTodaysMission(),
      fetchLeaderboard(),
      fetchStudents(),
    ]).then(([s, m, lb, st]) => {
      if (!active) return
      setStats(s)
      setMission(m)
      setLeaderboard(lb)
      setStudents(st)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  if (loading) return <Spinner label="Loading admin overview…" />

  const hasActivity = (stats?.solvedProblems ?? 0) > 0 || (stats?.completedTopics ?? 0) > 0

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Overview"
        subtitle="Live cohort metrics derived strictly from Supabase records."
        actions={
          <>
            <Link to="/admin/topics">
              <Button>
                <Plus className="h-4 w-4" />
                Manage Topics
              </Button>
            </Link>
            <Link to="/admin/problems">
              <Button variant="secondary">
                <Code2 className="h-4 w-4" />
                Manage Problems
              </Button>
            </Link>
            <Link to="/admin/students">
              <Button variant="secondary">
                <Users className="h-4 w-4" />
                Invite Students
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Registered Members"
          value={stats?.totalMembers ?? 0}
          sublabel={`${stats?.studentCount ?? 0} students registered`}
          icon={<Users className="h-5 w-5" />}
          accent="text-cyan-400"
        />
        <StatCard
          label="Published Topics"
          value={stats?.publishedTopics ?? 0}
          sublabel={`${stats?.totalTopics ?? 0} total topics`}
          icon={<BookOpen className="h-5 w-5" />}
          accent="text-violet-400"
        />
        <StatCard
          label="Practice Problems"
          value={stats?.totalProblems ?? 0}
          sublabel={`${stats?.solvedProblems ?? 0} completions logged`}
          icon={<Code2 className="h-5 w-5" />}
          accent="text-blue-400"
        />
        <StatCard
          label="Completed Problems"
          value={stats?.solvedProblems ?? 0}
          sublabel={hasActivity ? `${stats?.groupCompletion ?? 0}% group completion` : 'No activity yet'}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="text-emerald-400"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {mission ? (
            <Card className="p-6 border-violet-500/25">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-lg bg-violet-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-violet-300">
                    Day {mission.day_number}
                  </span>
                  <DifficultyBadge level={mission.difficulty} />
                </div>
                <span className="text-xs text-slate-400">
                  Scheduled {formatISTDate(mission.scheduled_date)}
                </span>
              </div>
              <h2 className="mt-3 text-xl font-bold text-slate-100">{mission.title}</h2>
              {mission.description && (
                <p className="mt-2 text-sm text-slate-300">{mission.description}</p>
              )}
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to="/admin/topics">
                  <Button variant="secondary">Edit Topic</Button>
                </Link>
                <Link to="/admin/resources">
                  <Button variant="ghost">Manage Resources</Button>
                </Link>
              </div>
            </Card>
          ) : (
            <EmptyState
              title="No missions published yet."
              message="Create and publish your first daily C programming topic so students see Today's Mission."
              action={
                <Link to="/admin/topics">
                  <Button>
                    <Plus className="h-4 w-4" />
                    Create First Topic
                  </Button>
                </Link>
              }
            />
          )}

          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-100">Student Progress</h2>
              <Link to="/admin/students" className="text-xs font-medium text-violet-400 hover:text-violet-300">
                View all →
              </Link>
            </div>
            {students.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                No students registered yet. Invite your 6 study group members from Students & Invites.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/10 text-xs uppercase text-slate-400">
                      <th className="pb-2.5 font-medium">Student</th>
                      <th className="pb-2.5 font-medium">Solved</th>
                      <th className="pb-2.5 font-medium">Topics</th>
                      <th className="pb-2.5 font-medium">XP</th>
                      <th className="pb-2.5 font-medium">Streak</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {students.map((s) => (
                      <tr key={s.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 font-medium text-slate-200">
                          <Link to={`/admin/students/${s.id}`} className="hover:text-violet-300">
                            {s.name || s.email}
                          </Link>
                        </td>
                        <td className="py-3 text-slate-300">{s.solved_problems}</td>
                        <td className="py-3 text-slate-300">{s.completed_topics}</td>
                        <td className="py-3 font-semibold text-violet-300">{s.total_xp} XP</td>
                        <td className="py-3 text-cyan-300">{s.streak}d</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6 text-center">
            <h2 className="text-base font-semibold text-slate-100">Group Progress</h2>
            <div className="my-5 flex justify-center">
              <ProgressRing percent={stats?.groupCompletion ?? 0} />
            </div>
            <p className="text-xs text-slate-400">
              {hasActivity
                ? `${stats?.solvedProblems ?? 0} problems solved across ${stats?.studentCount ?? 0} students`
                : 'No activity yet.'}
            </p>
          </Card>

          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-violet-400" />
                <h2 className="text-base font-semibold text-slate-100">Group Leaderboard</h2>
              </div>
              <Link to="/leaderboard" className="text-xs font-medium text-violet-400 hover:text-violet-300">
                Full board →
              </Link>
            </div>
            {leaderboard.length === 0 || leaderboard.every((r) => r.total_xp === 0) ? (
              <p className="py-6 text-center text-sm text-slate-400">
                No leaderboard rankings available yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {leaderboard.slice(0, 5).map((row, idx) => (
                  <div
                    key={row.id}
                    className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-violet-400">#{idx + 1}</span>
                      <span className="text-sm font-medium text-slate-200">{row.name || 'Student'}</span>
                    </div>
                    <span className="text-xs font-semibold text-cyan-300">{row.total_xp} XP</span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
