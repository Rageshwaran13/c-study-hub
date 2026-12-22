import { useEffect, useState } from 'react'
import { ExternalLink, FolderKanban } from 'lucide-react'
import { Card, EmptyState, PageHeader, Select, Spinner } from '../../components/ui'
import { fetchTopicResources, fetchTopics } from '../../services/api'
import type { ResourceType, Topic, TopicResource } from '../../types'
import { isSafeHttpUrl } from '../../utils/date'

export function ResourcesPage() {
  const [topics, setTopics] = useState<Topic[]>([])
  const [resources, setResources] = useState<TopicResource[]>([])
  const [typeFilter, setTypeFilter] = useState<'all' | ResourceType>('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    Promise.all([fetchTopics(true), fetchTopicResources()]).then(([t, r]) => {
      if (!active) return
      setTopics(t)
      setResources(r)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  if (loading) return <Spinner label="Loading learning resources…" />

  const topicMap = new Map(topics.map((t) => [t.id, t]))
  const visible =
    typeFilter === 'all' ? resources : resources.filter((r) => r.resource_type === typeFilter)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Resources"
        subtitle="Curated C programming documentation, videos, PDFs, and references."
      />

      {resources.length > 0 && (
        <div className="w-52">
          <Select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
          >
            <option value="all">All Types ({resources.length})</option>
            <option value="documentation">Documentation</option>
            <option value="youtube">YouTube</option>
            <option value="pdf">PDF</option>
            <option value="website">Website</option>
            <option value="reference">Reference</option>
          </Select>
        </div>
      )}

      {visible.length === 0 ? (
        <EmptyState
          title="No learning resources available yet."
          message="Resources attached to published topics will appear here."
          icon={<FolderKanban className="h-7 w-7" />}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visible.map((r) => {
            const topic = topicMap.get(r.topic_id)
            return (
              <Card key={r.id} className="p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-xs font-medium capitalize text-cyan-300">
                      {r.resource_type}
                    </span>
                    {topic && (
                      <span className="text-xs text-slate-400">
                        Day {topic.day_number}: {topic.title}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2.5 text-base font-semibold text-slate-100">{r.title}</h3>
                  {r.description && <p className="mt-1 text-sm text-slate-400">{r.description}</p>}
                </div>
                {isSafeHttpUrl(r.url) && (
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-300 hover:text-violet-200"
                  >
                    Open Resource
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
