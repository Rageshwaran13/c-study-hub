import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen } from 'lucide-react'
import {
  Button,
  Card,
  DifficultyBadge,
  EmptyState,
  PageHeader,
  Spinner,
  StatusBadge,
} from '../../components/ui'
import { fetchMyTopicProgress, fetchTopics } from '../../services/api'
import type { Topic } from '../../types'
import { formatISTDate } from '../../utils/date'

export function TopicsList() {
  const [topics, setTopics] = useState<Topic[]>([])
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([fetchTopics(true), fetchMyTopicProgress()]).then(([t, done]) => {
      if (!active) return
      setTopics(t)
      setCompletedIds(done)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  if (loading) return <Spinner label="Loading published topics…" />

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Topics"
        subtitle="Published C programming lessons ordered from newest to oldest."
      />

      {topics.length === 0 ? (
        <EmptyState
          title="No missions published yet."
          message="Published daily C programming lessons will appear here."
          icon={<BookOpen className="h-7 w-7" />}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {topics.map((t) => {
            const done = completedIds.has(t.id)
            return (
              <Card key={t.id} className="p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-violet-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-violet-300">
                        Day {t.day_number}
                      </span>
                      <DifficultyBadge level={t.difficulty} />
                    </div>
                    <StatusBadge solved={done} label={done ? 'Completed' : 'Pending'} />
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-slate-100">{t.title}</h3>
                  {t.description && <p className="mt-1.5 text-sm text-slate-400">{t.description}</p>}
                </div>

                <div className="flex items-center justify-between border-t border-white/10 pt-3">
                  <span className="text-xs text-slate-500">
                    {formatISTDate(t.scheduled_date)}
                    {t.deadline ? ` · Due ${formatISTDate(t.deadline)}` : ''}
                  </span>
                  <Link to={`/topics/${t.id}`}>
                    <Button variant="secondary">
                      Open Lesson
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
