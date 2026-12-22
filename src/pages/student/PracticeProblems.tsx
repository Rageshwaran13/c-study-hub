import { useEffect, useState } from 'react'
import { CheckCircle2, Code2, ExternalLink, Info } from 'lucide-react'
import {
  Button,
  Card,
  DifficultyBadge,
  EmptyState,
  ErrorBanner,
  Input,
  PageHeader,
  Select,
  Spinner,
  StatusBadge,
  SuccessBanner,
  XPBadge,
} from '../../components/ui'
import { fetchProblemsWithMyProgress, markProblemSolved } from '../../services/api'
import type { ProblemWithProgress } from '../../types'
import { formatISTDate, isDeadlinePassed, isSafeHttpUrl } from '../../utils/date'

export function PracticeProblems() {
  const [problems, setProblems] = useState<ProblemWithProgress[]>([])
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'solved'>('all')
  const [diffFilter, setDiffFilter] = useState<'all' | 'easy' | 'medium' | 'hard'>('all')
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [submittingId, setSubmittingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function load() {
    const data = await fetchProblemsWithMyProgress()
    setProblems(data)
    const initialUrls: Record<string, string> = {}
    for (const p of data) {
      if (p.progress?.submitted_url) initialUrls[p.id] = p.progress.submitted_url
    }
    setUrls(initialUrls)
    setLoading(false)
  }

  useEffect(() => {
    let active = true
    fetchProblemsWithMyProgress().then((data) => {
      if (!active) return
      setProblems(data)
      const initialUrls: Record<string, string> = {}
      for (const p of data) {
        if (p.progress?.submitted_url) initialUrls[p.id] = p.progress.submitted_url
      }
      setUrls(initialUrls)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  async function handleMarkSolved(p: ProblemWithProgress) {
    setError(null)
    setNotice(null)
    const submittedUrl = (urls[p.id] ?? '').trim()
    if (submittedUrl && !isSafeHttpUrl(submittedUrl)) {
      setError('Solution URL must start with http:// or https:// (e.g. GitHub or Gist link).')
      return
    }
    setSubmittingId(p.id)
    const res = await markProblemSolved(p.id, submittedUrl || undefined)
    setSubmittingId(null)
    if (!res.ok) {
      setError(res.error ?? 'Could not update problem status.')
      return
    }
    if (res.xp_awarded) {
      setNotice(`Marked "${p.title}" as solved! +${res.xp ?? p.xp_reward} XP awarded.`)
    } else {
      setNotice(`Updated "${p.title}" submission (XP is awarded once per problem).`)
    }
    await load()
  }

  if (loading) return <Spinner label="Loading practice problems…" />

  const filtered = problems.filter((p) => {
    const solved = Boolean(p.progress?.solved)
    if (statusFilter === 'pending' && solved) return false
    if (statusFilter === 'solved' && !solved) return false
    if (diffFilter !== 'all' && p.difficulty !== diffFilter) return false
    return true
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Practice Problems"
        subtitle="Solve problems on external coding platforms, optionally attach your GitHub/Gist link, and mark solved."
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-blue-500/25 bg-blue-500/10 px-4 py-3 text-xs text-blue-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
        <span>
          External coding submissions are self-reported and tracked for study accountability — C Study Hub does not run an automated C compiler or judge external links.
        </span>
      </div>

      {error && <ErrorBanner message={error} />}
      {notice && <SuccessBanner message={notice} />}

      {problems.length > 0 && (
        <div className="flex flex-wrap gap-3">
          <div className="w-44">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            >
              <option value="all">All Statuses ({problems.length})</option>
              <option value="pending">Pending</option>
              <option value="solved">Solved</option>
            </Select>
          </div>
          <div className="w-44">
            <Select
              value={diffFilter}
              onChange={(e) => setDiffFilter(e.target.value as typeof diffFilter)}
            >
              <option value="all">All Difficulties</option>
              <option value="easy">Easy (10 XP)</option>
              <option value="medium">Medium (20 XP)</option>
              <option value="hard">Hard (30 XP)</option>
            </Select>
          </div>
        </div>
      )}

      {problems.length === 0 ? (
        <EmptyState
          title="No practice problems assigned."
          message="Once the Admin publishes topics with practice problems, they will appear here."
          icon={<Code2 className="h-7 w-7" />}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No matching problems"
          message="Try clearing your status or difficulty filters."
          icon={<Code2 className="h-7 w-7" />}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((p) => {
            const solved = Boolean(p.progress?.solved)
            const overdue = !solved && isDeadlinePassed(p.deadline)
            return (
              <Card key={p.id} className="p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-base font-semibold text-slate-100">{p.title}</h3>
                      <DifficultyBadge level={p.difficulty} />
                      <XPBadge xp={p.xp_reward} />
                      <StatusBadge solved={solved} />
                      {overdue && (
                        <span className="rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[11px] text-red-300">
                          Past deadline
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-300">{p.description}</p>
                    <p className="text-xs text-slate-500">
                      {p.topic_day ? `Day ${p.topic_day}: ${p.topic_title}` : ''}
                      {p.deadline ? ` · Deadline: ${formatISTDate(p.deadline)}` : ''}
                    </p>
                  </div>

                  {p.external_url && isSafeHttpUrl(p.external_url) && (
                    <a
                      href={p.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/10 px-3.5 py-2 text-xs font-medium text-violet-200 hover:bg-violet-500/20"
                    >
                      Open External Problem
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                <div className="flex flex-col gap-3 border-t border-white/10 pt-3 sm:flex-row sm:items-center">
                  <Input
                    type="url"
                    placeholder="Optional GitHub / Gist solution URL (https://...)"
                    value={urls[p.id] ?? ''}
                    onChange={(e) => setUrls({ ...urls, [p.id]: e.target.value })}
                    className="flex-1"
                  />
                  <Button
                    variant={solved ? 'secondary' : 'primary'}
                    onClick={() => void handleMarkSolved(p)}
                    disabled={submittingId === p.id}
                    className="shrink-0"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {submittingId === p.id
                      ? 'Saving…'
                      : solved
                        ? 'Update Solution Link'
                        : `Mark as Solved (+${p.xp_reward} XP)`}
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
