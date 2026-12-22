import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Code2, ExternalLink, Flame, Target, Trophy, Zap } from 'lucide-react'
import {
  Button,
  Card,
  DifficultyBadge,
  EmptyState,
  PageHeader,
  ProgressRing,
  Spinner,
  StatCard,
  StatusBadge,
  XPBadge,
} from '../../components/ui'
import {
  fetchLeaderboard,
  fetchMyStats,
  fetchProblemsWithMyProgress,
  fetchTodaysMission,
} from '../../services/api'
import type { LeaderboardRow, ProblemWithProgress, StudentStats, Topic } from '../../types'
import { formatISTDate, isSafeHttpUrl } from '../../utils/date'

export function StudentDashboard() {
  const [stats, setStats] = useState<StudentStats | null>(null)
  const [mission, setMission] = useState<Topic | null>(null)
  const [problems, setProblems] = useState<ProblemWithProgress[]>([])
  const [leaderboard, setLeaderboard] = useState<LeaderboardRow[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([
      fetchMyStats(),
      fetchTodaysMission(),
      fetchProblemsWithMyProgress(),
      fetchLeaderboard(),
    ]).then(([s, m, p, lb]) => {
      if (!active) return
      setStats(s)
      setMission(m)
      setProblems(m ? p.filter((item) => item.topic_id === m.id) : p)
      setLeaderboard(lb)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  if (loading) return <Spinner label="Loading your dashboard…" />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle="Track your daily C programming mission, practice problems, and genuine XP."
        actions={
          <Link to="/problems">
            <Button>
              <Code2 className="h-4 w-4" />
              Practice Problems
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Study Streak"
          value={`${stats?.streak ?? 0} days`}
          sublabel="Consecutive active days (IST)"
          icon={<Flame className="h-5 w-5" />}
          accent="text-cyan-400"
        />
        <StatCard
          label="Total XP"
          value={stats?.totalXP ?? 0}
          sublabel={`${stats?.weeklyXP ?? 0} XP earned this week`}
          icon={<Zap className="h-5 w-5" />}
          accent="text-violet-400"
        />
        <StatCard
          label="Problems Solved"
          value={`${stats?.solvedProblems ?? 0}/${stats?.totalProblems ?? 0}`}
          sublabel={`${stats?.pendingProblems ?? 0} pending`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="text-emerald-400"
        />
        <StatCard
          label="Progress"
          value={`${stats?.completion ?? 0}%`}
          sublabel={`${stats?.completedTopics ?? 0}/${stats?.totalPublishedTopics ?? 0} topics completed`}
          icon={<Target className="h-5 w-5" />}
          accent="text-blue-400"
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
                {mission.deadline && (
                  <span className="text-xs text-slate-400">
                    Deadline: {formatISTDate(mission.deadline)}
                  </span>
                )}
              </div>
              <h2 className="mt-3 text-xl font-bold text-slate-100">
                Today&apos;s Mission: {mission.title}
              </h2>
              {mission.description && (
                <p className="mt-2 text-sm text-slate-300">{mission.description}</p>
              )}
              {mission.objectives.length > 0 && (
                <ul className="mt-4 space-y-1.5 text-sm text-slate-300">
                  {mission.objectives.slice(0, 3).map((obj, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to="/mission">
                  <Button>
                    Open Today&apos;s Mission
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/topics">
                  <Button variant="secondary">All Topics</Button>
                </Link>
              </div>
            </Card>
          ) : (
            <EmptyState
              title="No missions published yet."
              message="Your learning journey starts here. Once the Admin publishes today's C topic, it will appear right here."
              icon={<Target className="h-7 w-7" />}
            />
          )}

          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-100">
                {mission ? "Today's Practice Problems" : 'Practice Problems'}
              </h2>
              <Link to="/problems" className="text-xs font-medium text-violet-400 hover:text-violet-300">
                View all →
              </Link>
            </div>
            {problems.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm font-medium text-slate-300">No practice problems assigned.</p>
                <p className="mt-1 text-xs text-slate-500">
                  Assigned coding problems for today&apos;s topic will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {problems.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-slate-100">{p.title}</span>
                        <DifficultyBadge level={p.difficulty} />
                        <XPBadge xp={p.xp_reward} />
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-1">{p.description}</p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <StatusBadge solved={Boolean(p.progress?.solved)} />
                      {p.external_url && isSafeHttpUrl(p.external_url) && (
                        <a
                          href={p.external_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-violet-500/40"
                        >
                          Solve
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6 text-center">
            <h2 className="text-base font-semibold text-slate-100">Your Progress</h2>
            <div className="my-5 flex justify-center">
              <ProgressRing percent={stats?.completion ?? 0} />
            </div>
            <div className="grid grid-cols-2 gap-3 text-left">
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                <p className="text-[11px] uppercase text-slate-400">Solved</p>
                <p className="mt-1 text-lg font-bold text-emerald-400">{stats?.solvedProblems ?? 0}</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                <p className="text-[11px] uppercase text-slate-400">Pending</p>
                <p className="mt-1 text-lg font-bold text-amber-300">{stats?.pendingProblems ?? 0}</p>
              </div>
            </div>
            <Link to="/progress" className="mt-4 block">
              <Button variant="secondary" className="w-full">
                View Detailed Progress
              </Button>
            </Link>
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
