import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, ExternalLink, FolderKanban } from 'lucide-react'
import {
  Button,
  Card,
  DifficultyBadge,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Spinner,
  StatusBadge,
  SuccessBanner,
  XPBadge,
} from '../../components/ui'
import {
  completeTopic,
  fetchMyTopicProgress,
  fetchProblemsWithMyProgress,
  fetchTopicById,
  fetchTopicResources,
} from '../../services/api'
import type { ProblemWithProgress, Topic, TopicResource } from '../../types'
import { formatISTDate, isSafeHttpUrl } from '../../utils/date'

export function TopicDetail({ overrideTopicId }: { overrideTopicId?: string }) {
  const { id: routeId } = useParams<{ id: string }>()
  const topicId = overrideTopicId ?? routeId

  const [topic, setTopic] = useState<Topic | null>(null)
  const [resources, setResources] = useState<TopicResource[]>([])
  const [problems, setProblems] = useState<ProblemWithProgress[]>([])
  const [completed, setCompleted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [completing, setCompleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!topicId) return
    let active = true
    Promise.all([
      fetchTopicById(topicId),
      fetchTopicResources(topicId),
      fetchProblemsWithMyProgress(topicId),
      fetchMyTopicProgress(),
    ]).then(([t, r, p, doneSet]) => {
      if (!active) return
      setTopic(t)
      setResources(r)
      setProblems(p)
      setCompleted(doneSet.has(topicId))
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [topicId])

  async function handleCompleteTopic() {
    if (!topicId) return
    setError(null)
    setNotice(null)
    setCompleting(true)
    const res = await completeTopic(topicId)
    setCompleting(false)
    if (!res.ok) {
      setError(res.error ?? 'Could not mark topic complete.')
      return
    }
    setCompleted(true)
    setNotice(
      res.xp_awarded
        ? 'Topic completed! +15 XP awarded.'
        : 'Topic already marked complete (XP is awarded once).'
    )
  }

  if (loading) return <Spinner label="Loading topic details…" />

  if (!topic) {
    return (
      <EmptyState
        title="Topic not found"
        message="This topic is either unpublished or does not exist."
        action={
          <Link to="/topics">
            <Button variant="secondary">Back to Topics</Button>
          </Link>
        }
      />
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Day ${topic.day_number}: ${topic.title}`}
        subtitle={`Scheduled ${formatISTDate(topic.scheduled_date)}${
          topic.deadline ? ` · Deadline ${formatISTDate(topic.deadline)}` : ''
        }`}
        actions={
          <>
            <Link to="/topics">
              <Button variant="secondary">
                <ArrowLeft className="h-4 w-4" />
                All Topics
              </Button>
            </Link>
            <Button
              variant={completed ? 'success' : 'primary'}
              onClick={() => void handleCompleteTopic()}
              disabled={completing || completed}
            >
              <CheckCircle2 className="h-4 w-4" />
              {completed ? 'Topic Completed (+15 XP)' : completing ? 'Saving…' : 'Mark Topic Complete (+15 XP)'}
            </Button>
          </>
        }
      />

      {error && <ErrorBanner message={error} />}
      {notice && <SuccessBanner message={notice} />}

      <Card className="p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <DifficultyBadge level={topic.difficulty} />
          <StatusBadge solved={completed} label={completed ? 'Completed' : 'In Progress'} />
        </div>

        {topic.description && <p className="text-sm text-slate-300">{topic.description}</p>}

        {topic.objectives.length > 0 && (
          <div>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-violet-300">
              Learning Objectives
            </h2>
            <ul className="space-y-1.5 text-sm text-slate-200">
              {topic.objectives.map((obj, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {topic.content && (
          <div className="border-t border-white/10 pt-4">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-violet-300">
              Lesson Notes
            </h2>
            <div className="whitespace-pre-wrap rounded-xl border border-white/10 bg-[#080b16] p-4 text-sm leading-relaxed text-slate-200">
              {topic.content}
            </div>
          </div>
        )}
      </Card>

      <Card className="p-6">
        <div className="mb-4 flex items-center gap-2">
          <FolderKanban className="h-4 w-4 text-cyan-400" />
          <h2 className="text-base font-semibold text-slate-100">Learning Materials</h2>
        </div>
        {resources.length === 0 ? (
          <p className="py-4 text-sm text-slate-400">No learning resources attached to this topic yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {resources.map((r) => (
              <div
                key={r.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-4"
              >
                <div>
                  <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-medium capitalize text-cyan-300">
                    {r.resource_type}
                  </span>
                  <h3 className="mt-2 text-sm font-semibold text-slate-100">{r.title}</h3>
                  {r.description && <p className="mt-1 text-xs text-slate-400">{r.description}</p>}
                </div>
                {isSafeHttpUrl(r.url) && (
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-200 hover:bg-violet-500/20"
                  >
                    Open
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-100">Assigned Practice Problems</h2>
          <Link to="/problems" className="text-xs font-medium text-violet-400 hover:text-violet-300">
            Submit solutions →
          </Link>
        </div>
        {problems.length === 0 ? (
          <p className="py-4 text-sm text-slate-400">No practice problems assigned for this topic yet.</p>
        ) : (
          <div className="space-y-3">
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
                  <p className="mt-1 text-xs text-slate-400">{p.description}</p>
                </div>
                <div className="flex items-center gap-2.5">
                  <StatusBadge solved={Boolean(p.progress?.solved)} />
                  {p.external_url && isSafeHttpUrl(p.external_url) && (
                    <a
                      href={p.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-violet-500/40"
                    >
                      Open Problem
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
  )
}
