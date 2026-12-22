import { useEffect, useState } from 'react'
import { BarChart3, CheckCircle2, Code2, Users, Zap } from 'lucide-react'
import { Card, EmptyState, PageHeader, Spinner, StatCard } from '../../components/ui'
import { fetchGroupAnalytics } from '../../services/api'
import type { GroupAnalyticsData } from '../../types'

export function GroupAnalytics() {
  const [data, setData] = useState<GroupAnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    fetchGroupAnalytics().then((res) => {
      if (!active) return
      setData(res)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  if (loading) return <Spinner label="Calculating group analytics…" />
  if (!data) return null

  const { stats, topicBreakdown, difficultyBreakdown, dailyXP } = data
  const maxDailyXP = Math.max(1, ...dailyXP.map((d) => d.xp))
  const hasAnyXP = dailyXP.some((d) => d.xp > 0)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Group Analytics"
        subtitle="Real-time cohort performance calculated from Supabase activity records (IST)."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Group XP"
          value={stats.totalXP}
          icon={<Zap className="h-5 w-5" />}
        />
        <StatCard
          label="Group Completion"
          value={`${stats.groupCompletion}%`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="text-emerald-400"
        />
        <StatCard
          label="Active Students"
          value={stats.studentCount}
          icon={<Users className="h-5 w-5" />}
          accent="text-cyan-400"
        />
        <StatCard
          label="Total Problems"
          value={stats.totalProblems}
          icon={<Code2 className="h-5 w-5" />}
          accent="text-blue-400"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 7-Day IST XP Activity */}
        <Card className="p-6">
          <h2 className="mb-4 text-base font-semibold text-slate-100">Last 7 Days XP Activity (IST)</h2>
          {!hasAnyXP ? (
            <div className="py-12 text-center text-sm text-slate-400">
              Waiting for your first activity.
            </div>
          ) : (
            <div className="flex h-48 items-end justify-between gap-3 pt-4">
              {dailyXP.map((d) => {
                const heightPct = Math.round((d.xp / maxDailyXP) * 100)
                return (
                  <div key={d.date} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-[11px] font-mono text-violet-300">{d.xp}</span>
                    <div className="flex h-32 w-full items-end rounded-lg bg-white/[0.03] p-1">
                      <div
                        className="w-full rounded-md bg-gradient-to-t from-violet-600 to-cyan-400 transition-all duration-500"
                        style={{ height: `${Math.max(d.xp > 0 ? 8 : 0, heightPct)}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-slate-400">{d.label}</span>
                  </div>
                )
              })}
            </div>
          )}
        </Card>

        {/* Difficulty Breakdown */}
        <Card className="p-6">
          <h2 className="mb-4 text-base font-semibold text-slate-100">Problems by Difficulty</h2>
          {stats.totalProblems === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No practice problems assigned yet.
            </div>
          ) : (
            <div className="space-y-4">
              {difficultyBreakdown.map((row) => {
                const maxPossible = Math.max(1, row.total * Math.max(1, stats.studentCount))
                const pct = Math.round((row.solved / maxPossible) * 100)
                return (
                  <div key={row.difficulty} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="capitalize font-medium text-slate-200">{row.difficulty}</span>
                      <span className="text-xs text-slate-400">
                        {row.total} problems · {row.solved} student solves ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/5">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-cyan-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Topic Breakdown */}
      {topicBreakdown.length === 0 ? (
        <EmptyState
          title="No analytics data yet."
          message="Publish topics and assign problems to track cohort completion across lessons."
          icon={<BarChart3 className="h-7 w-7" />}
        />
      ) : (
        <Card className="p-6">
          <h2 className="mb-4 text-base font-semibold text-slate-100">Topic-by-Topic Completion</h2>
          <div className="space-y-3">
            {topicBreakdown.map((t) => (
              <div
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3"
              >
                <div>
                  <span className="font-mono text-xs text-violet-400">Day {t.day_number}</span>
                  <span className="ml-2.5 text-sm font-medium text-slate-100">{t.title}</span>
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-400">
                  <span>
                    Topic completions: <strong className="text-slate-200">{t.completedCount}/{t.studentCount}</strong>
                  </span>
                  <span>
                    Problem solves: <strong className="text-cyan-300">{t.solvedCount}</strong> ({t.problemCount} assigned)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
