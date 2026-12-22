import { useEffect, useState, type FormEvent } from 'react'
import { Edit3, ExternalLink, FolderKanban, Plus, Trash2 } from 'lucide-react'
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  Modal,
  PageHeader,
  Select,
  Spinner,
  SuccessBanner,
  Textarea,
} from '../../components/ui'
import {
  deleteResource,
  fetchTopicResources,
  fetchTopics,
  upsertResource,
} from '../../services/api'
import type { ResourceType, Topic, TopicResource } from '../../types'
import { isSafeHttpUrl } from '../../utils/date'

type ResourceForm = {
  id?: string
  topic_id: string
  title: string
  url: string
  resource_type: ResourceType
  description: string
}

export function ManageResources() {
  const [topics, setTopics] = useState<Topic[]>([])
  const [resources, setResources] = useState<TopicResource[]>([])
  const [filterTopicId, setFilterTopicId] = useState<string>('all')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<ResourceForm>({
    topic_id: '',
    title: '',
    url: '',
    resource_type: 'documentation',
    description: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function load() {
    const [t, r] = await Promise.all([fetchTopics(false), fetchTopicResources()])
    setTopics(t)
    setResources(r)
    setLoading(false)
  }

  useEffect(() => {
    let active = true
    Promise.all([fetchTopics(false), fetchTopicResources()]).then(([t, r]) => {
      if (!active) return
      setTopics(t)
      setResources(r)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  function openCreate() {
    setForm({
      topic_id: topics[0]?.id ?? '',
      title: '',
      url: '',
      resource_type: 'documentation',
      description: '',
    })
    setError(null)
    setModalOpen(true)
  }

  function openEdit(r: TopicResource) {
    setForm({
      id: r.id,
      topic_id: r.topic_id,
      title: r.title,
      url: r.url,
      resource_type: r.resource_type,
      description: r.description ?? '',
    })
    setError(null)
    setModalOpen(true)
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    if (!form.topic_id) {
      setError('Select an associated topic.')
      return
    }
    if (!isSafeHttpUrl(form.url)) {
      setError('Resource URL must start with http:// or https://')
      return
    }
    setSaving(true)
    const { error: saveErr } = await upsertResource({
      id: form.id,
      topic_id: form.topic_id,
      title: form.title.trim(),
      url: form.url.trim(),
      resource_type: form.resource_type,
      description: form.description.trim() || null,
    })
    setSaving(false)
    if (saveErr) {
      setError(saveErr)
      return
    }
    setModalOpen(false)
    setNotice(form.id ? 'Resource updated.' : 'Resource added.')
    await load()
  }

  async function handleDelete(r: TopicResource) {
    if (!window.confirm(`Delete resource "${r.title}"?`)) return
    const { error: delErr } = await deleteResource(r.id)
    if (delErr) {
      setError(delErr)
      return
    }
    setNotice(`Deleted "${r.title}".`)
    await load()
  }

  if (loading) return <Spinner label="Loading resources…" />

  const topicMap = new Map(topics.map((t) => [t.id, t]))
  const visible =
    filterTopicId === 'all' ? resources : resources.filter((r) => r.topic_id === filterTopicId)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Resource Management"
        subtitle="Attach documentation, YouTube videos, PDFs, and reference links to topics."
        actions={
          <Button onClick={openCreate} disabled={topics.length === 0}>
            <Plus className="h-4 w-4" />
            Add Resource
          </Button>
        }
      />

      {error && <ErrorBanner message={error} />}
      {notice && <SuccessBanner message={notice} />}

      {topics.length > 0 && (
        <div className="max-w-xs">
          <Select value={filterTopicId} onChange={(e) => setFilterTopicId(e.target.value)}>
            <option value="all">All Topics ({resources.length})</option>
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                Day {t.day_number}: {t.title}
              </option>
            ))}
          </Select>
        </div>
      )}

      {topics.length === 0 ? (
        <EmptyState
          title="Create a topic first."
          message="Learning resources attach to daily topics. Create a topic before adding resources."
          icon={<FolderKanban className="h-7 w-7" />}
        />
      ) : visible.length === 0 ? (
        <EmptyState
          title="No learning resources added yet."
          message="Add documentation, YouTube tutorials, PDFs, or reference links for your students."
          icon={<FolderKanban className="h-7 w-7" />}
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add First Resource
            </Button>
          }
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

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                  {isSafeHttpUrl(r.url) ? (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-300 hover:text-violet-200"
                    >
                      Open Link
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="text-xs text-slate-500">Invalid URL</span>
                  )}
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={() => openEdit(r)}>
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button variant="danger" onClick={() => void handleDelete(r)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={form.id ? 'Edit Learning Resource' : 'Add Learning Resource'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && <ErrorBanner message={error} />}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Associated Topic</label>
              <Select
                value={form.topic_id}
                onChange={(e) => setForm({ ...form, topic_id: e.target.value })}
                required
              >
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    Day {t.day_number}: {t.title}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Resource Type</label>
              <Select
                value={form.resource_type}
                onChange={(e) => setForm({ ...form, resource_type: e.target.value as ResourceType })}
              >
                <option value="documentation">Documentation</option>
                <option value="youtube">YouTube</option>
                <option value="pdf">PDF</option>
                <option value="website">Website</option>
                <option value="reference">Reference</option>
              </Select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Resource Title</label>
            <Input
              placeholder="e.g. Beej's Guide to C Programming — Pointers"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">URL</label>
            <Input
              type="url"
              placeholder="https://..."
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Description (optional)</label>
            <Textarea
              rows={3}
              placeholder="What students should focus on in this resource"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : form.id ? 'Save Changes' : 'Add Resource'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
