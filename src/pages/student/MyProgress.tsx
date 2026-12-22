import { useEffect, useState } from 'react'
import { Award, CheckCircle2, Flame, Sparkles, Zap } from 'lucide-react'
import {
  Card,
  EmptyState,
  PageHeader,
  ProgressRing,
  Spinner,
  StatCard,
  XPBadge,
} from '../../components/ui'
import { fetchMyStats, fetchMyXPHistory } from '../../services/api'
import type { StudentStats, XPTransaction } from '../../types'
import { formatISTDateTime } from '../../utils/date'
import { computeAchievements } from '../../utils/gamification'

export function MyProgress() {
  const [stats, setStats] = useState<StudentStats | null>(null)
  const [history, setHistory] = useState<XPTransaction[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([fetchMyStats(), fetchMyXPHistory()]).then(([s, h]) => {
      if (!active) return
      setStats(s)
      setHistory(h)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  if (loading) return <Spinner label="Loading your progress…" />
  if (!stats) return null

  const badges = computeAchievements(stats)

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Progress"
        subtitle="Genuine XP, daily streak, achievement badges, and completion history."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total XP" value={stats.totalXP} icon={<Zap className="h-5 w-5" />} />
        <StatCard
          label="Daily Streak"
          value={`${stats.streak} days`}
          icon={<Flame className="h-5 w-5" />}
          accent="text-cyan-400"
        />
        <StatCard
          label="Solved Problems"
          value={`${stats.solvedProblems}/${stats.totalProblems}`}
          sublabel={`${stats.pendingProblems} pending`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="text-emerald-400"
        />
        <StatCard
          label="Completed Topics"
          value={`${stats.completedTopics}/${stats.totalPublishedTopics}`}
          icon={<Sparkles className="h-5 w-5" />}
          accent="text-blue-400"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-6 text-center">
          <h2 className="text-base font-semibold text-slate-100">Completion Rate</h2>
          <div className="my-6 flex justify-center">
            <ProgressRing percent={stats.completion} size={144} />
          </div>
          <p className="text-xs text-slate-400">
            {stats.totalProblems === 0
              ? 'No practice problems assigned yet.'
              : `${stats.solvedProblems} of ${stats.totalProblems} assigned problems solved`}
          </p>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <Award className="h-4 w-4 text-violet-400" />
            <h2 className="text-base font-semibold text-slate-100">Achievement Badges</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {badges.map((b) => (
              <div
                key={b.id}
                className={`rounded-xl border p-4 transition-colors ${
                  b.earned
                    ? 'border-violet-500/40 bg-violet-500/10'
                    : 'border-white/10 bg-white/[0.02] opacity-70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-100">{b.title}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      b.earned
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    {b.earned ? 'Unlocked' : b.progressText}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-400">{b.description}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="mb-4 text-base font-semibold text-slate-100">XP Transaction History</h2>
        {history.length === 0 ? (
          <EmptyState
            title="Waiting for your first activity."
            message="Solve a practice problem or complete a daily topic to earn your first XP."
          />
        ) : (
          <div className="space-y-2">
            {history.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3 text-sm"
              >
                <div>
                  <span className="font-medium capitalize text-slate-100">
                    {tx.reason.replace('_', ' ')}
                  </span>
                  <span className="ml-3 text-xs text-slate-500">{formatISTDateTime(tx.created_at)}</span>
                </div>
                <XPBadge xp={tx.amount} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
