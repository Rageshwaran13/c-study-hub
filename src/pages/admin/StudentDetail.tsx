import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Award, CheckCircle2, ExternalLink, Flame, Zap } from 'lucide-react'
import {
  Button,
  Card,
  DifficultyBadge,
  EmptyState,
  ErrorBanner,
  PageHeader,
  ProgressRing,
  Spinner,
  StatCard,
  StatusBadge,
  SuccessBanner,
  XPBadge,
} from '../../components/ui'
import { awardWeeklyChallenge, fetchStudentDetail } from '../../services/api'
import type { StudentDetailData } from '../../types'
import { formatISTDateTime, isSafeHttpUrl } from '../../utils/date'

export function StudentDetail() {
  const { id } = useParams<{ id: string }>()
  const [detail, setDetail] = useState<StudentDetailData | null>(null)
  const [loading, setLoading] = useState(true)
  const [awarding, setAwarding] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function load() {
    if (!id) return
    const data = await fetchStudentDetail(id)
    setDetail(data)
    setLoading(false)
  }

  useEffect(() => {
    if (!id) return
    let active = true
    fetchStudentDetail(id).then((data) => {
      if (!active) return
      setDetail(data)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [id])

  async function handleAwardWeekly() {
    if (!id) return
    setError(null)
    setNotice(null)
    setAwarding(true)
    const res = await awardWeeklyChallenge(id)
    setAwarding(false)
    if (!res.ok) {
      setError(res.error ?? 'Could not award weekly challenge XP.')
      return
    }
    if (res.duplicate) {
      setNotice('Weekly challenge (+50 XP) was already awarded to this student this week.')
    } else {
      setNotice('Awarded +50 XP for Weekly Challenge.')
    }
    await load()
  }

  if (loading) return <Spinner label="Loading student progress…" />

  if (!detail) {
    return (
      <EmptyState
        title="Student not found"
        message="This student profile does not exist or could not be loaded."
        action={
          <Link to="/admin/students">
            <Button variant="secondary">Back to Students</Button>
          </Link>
        }
      />
    )
  }

  const { profile, stats, problems, xpHistory } = detail

  return (
    <div className="space-y-6">
      <PageHeader
        title={profile.name || profile.email}
        subtitle={`${profile.email} · Individual Student Progress`}
        actions={
          <>
            <Link to="/admin/students">
              <Button variant="secondary">
                <ArrowLeft className="h-4 w-4" />
                All Students
              </Button>
            </Link>
            <Button onClick={() => void handleAwardWeekly()} disabled={awarding}>
              <Award className="h-4 w-4" />
              {awarding ? 'Awarding…' : 'Award Weekly Challenge (+50 XP)'}
            </Button>
          </>
        }
      />

      {error && <ErrorBanner message={error} />}
      {notice && <SuccessBanner message={notice} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total XP" value={stats.totalXP} icon={<Zap className="h-5 w-5" />} />
        <StatCard
          label="Study Streak"
          value={`${stats.streak}d`}
          icon={<Flame className="h-5 w-5" />}
          accent="text-cyan-400"
        />
        <StatCard
          label="Problems Solved"
          value={`${stats.solvedProblems}/${stats.totalProblems}`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="text-emerald-400"
        />
        <StatCard
          label="Topics Completed"
          value={`${stats.completedTopics}/${stats.totalPublishedTopics}`}
          accent="text-blue-400"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-6 text-center">
          <h2 className="text-base font-semibold text-slate-100">Overall Completion</h2>
          <div className="my-5 flex justify-center">
            <ProgressRing percent={stats.completion} />
          </div>
          <p className="text-xs text-slate-400">
            {stats.solvedProblems} solved · {stats.pendingProblems} pending
          </p>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <h2 className="mb-4 text-base font-semibold text-slate-100">Practice Problem Submissions</h2>
          {problems.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">No practice problems assigned yet.</p>
          ) : (
            <div className="space-y-2.5">
              {problems.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-medium text-slate-100">{p.title}</span>
                      <DifficultyBadge level={p.difficulty} />
                      <XPBadge xp={p.xp_reward} />
                    </div>
                    {p.progress?.submitted_url && isSafeHttpUrl(p.progress.submitted_url) && (
                      <a
                        href={p.progress.submitted_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-xs text-cyan-300 hover:text-cyan-200"
                      >
                        Submitted Solution
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  <StatusBadge solved={Boolean(p.progress?.solved)} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="mb-4 text-base font-semibold text-slate-100">XP Transaction History</h2>
        {xpHistory.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">No XP transactions recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {xpHistory.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] px-4 py-2.5 text-sm"
              >
                <div>
                  <span className="font-medium capitalize text-slate-200">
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
