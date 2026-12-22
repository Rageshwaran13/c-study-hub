import { useEffect, useState, type FormEvent } from 'react'
import { BookOpen, Edit3, Eye, EyeOff, Plus, Trash2 } from 'lucide-react'
import {
  Button,
  Card,
  DifficultyBadge,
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
import { deleteTopic, fetchTopics, setTopicPublished, upsertTopic } from '../../services/api'
import type { Difficulty, Topic } from '../../types'
import { formatISTDate, getTodayIST } from '../../utils/date'

type TopicForm = {
  id?: string
  day_number: string
  title: string
  description: string
  content: string
  objectives: string
  difficulty: Difficulty
  scheduled_date: string
  deadline: string
  published: boolean
}

function makeEmptyForm(nextDay: number): TopicForm {
  return {
    day_number: String(nextDay),
    title: '',
    description: '',
    content: '',
    objectives: '',
    difficulty: 'easy',
    scheduled_date: getTodayIST(),
    deadline: '',
    published: false,
  }
}

export function ManageTopics() {
  const [topics, setTopics] = useState<Topic[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<TopicForm>(() => makeEmptyForm(1))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function load() {
    const data = await fetchTopics(false)
    setTopics(data)
    setLoading(false)
  }

  useEffect(() => {
    let active = true
    fetchTopics(false).then((data) => {
      if (!active) return
      setTopics(data)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  function openCreate() {
    const maxDay = topics.reduce((m, t) => Math.max(m, t.day_number), 0)
    setForm(makeEmptyForm(maxDay + 1))
    setError(null)
    setModalOpen(true)
  }

  function openEdit(t: Topic) {
    setForm({
      id: t.id,
      day_number: String(t.day_number),
      title: t.title,
      description: t.description ?? '',
      content: t.content ?? '',
      objectives: (t.objectives ?? []).join('\n'),
      difficulty: t.difficulty,
      scheduled_date: t.scheduled_date,
      deadline: t.deadline ?? '',
      published: t.published,
    })
    setError(null)
    setModalOpen(true)
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    const dayNum = Number(form.day_number)
    if (!Number.isInteger(dayNum) || dayNum <= 0) {
      setError('Day number must be a positive integer.')
      return
    }
    if (!form.title.trim()) {
      setError('Topic title is required.')
      return
    }
    setSaving(true)
    const { error: saveErr } = await upsertTopic({
      id: form.id,
      day_number: dayNum,
      title: form.title.trim(),
      description: form.description.trim() || null,
      content: form.content.trim() || null,
      objectives: form.objectives
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      difficulty: form.difficulty,
      scheduled_date: form.scheduled_date,
      deadline: form.deadline || null,
      published: form.published,
    })
    setSaving(false)
    if (saveErr) {
      setError(saveErr)
      return
    }
    setModalOpen(false)
    setNotice(form.id ? 'Topic updated.' : 'Topic created.')
    await load()
  }

  async function handleTogglePublish(t: Topic) {
    setError(null)
    const { error: pubErr } = await setTopicPublished(t.id, !t.published)
    if (pubErr) {
      setError(pubErr)
      return
    }
    setNotice(t.published ? `"${t.title}" unpublished.` : `"${t.title}" published to students.`)
    await load()
  }

  async function handleDelete(t: Topic) {
    if (!window.confirm(`Delete Day ${t.day_number}: "${t.title}"? This also deletes its resources and problems.`)) {
      return
    }
    setError(null)
    const { error: delErr } = await deleteTopic(t.id)
    if (delErr) {
      setError(delErr)
      return
    }
    setNotice(`Deleted "${t.title}".`)
    await load()
  }

  if (loading) return <Spinner label="Loading topics…" />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Daily Topic Management"
        subtitle="Create, edit, publish, and schedule daily C programming lessons."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Create Topic
          </Button>
        }
      />

      {error && <ErrorBanner message={error} />}
      {notice && <SuccessBanner message={notice} />}

      {topics.length === 0 ? (
        <EmptyState
          title="No missions published yet."
          message="Create your first daily C programming lesson to start the curriculum."
          icon={<BookOpen className="h-7 w-7" />}
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Create First Topic
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {topics.map((t) => (
            <Card key={t.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-lg bg-violet-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-violet-300">
                      Day {t.day_number}
                    </span>
                    <h3 className="text-base font-semibold text-slate-100">{t.title}</h3>
                    <DifficultyBadge level={t.difficulty} />
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        t.published
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                          : 'border-slate-600 bg-slate-800/80 text-slate-400'
                      }`}
                    >
                      {t.published ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  {t.description && <p className="text-sm text-slate-400">{t.description}</p>}
                  <p className="text-xs text-slate-500">
                    Scheduled: {formatISTDate(t.scheduled_date)}
                    {t.deadline ? ` · Deadline: ${formatISTDate(t.deadline)}` : ''}
                    {t.objectives.length > 0 ? ` · ${t.objectives.length} objectives` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="secondary" onClick={() => openEdit(t)}>
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant={t.published ? 'ghost' : 'success'}
                    onClick={() => void handleTogglePublish(t)}
                  >
                    {t.published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    {t.published ? 'Unpublish' : 'Publish'}
                  </Button>
                  <Button variant="danger" onClick={() => void handleDelete(t)}>
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={form.id ? 'Edit Daily Topic' : 'Create Daily Topic'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && <ErrorBanner message={error} />}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Day Number</label>
              <Input
                type="number"
                min={1}
                value={form.day_number}
                onChange={(e) => setForm({ ...form, day_number: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Scheduled Date (IST)</label>
              <Input
                type="date"
                value={form.scheduled_date}
                onChange={(e) => setForm({ ...form, scheduled_date: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Deadline (optional)</label>
              <Input
                type="date"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-300">Topic Title</label>
              <Input
                placeholder="e.g. Pointers and Memory Addresses in C"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Difficulty</label>
              <Select
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value as Difficulty })}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </Select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Short Description</label>
            <Textarea
              rows={2}
              placeholder="Brief summary shown on Today's Mission card"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Learning Objectives (one per line)
            </label>
            <Textarea
              rows={3}
              placeholder={'Understand pointer declaration and dereferencing\nTrace memory addresses with & and *'}
              value={form.objectives}
              onChange={(e) => setForm({ ...form, objectives: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Detailed Lesson Content</label>
            <Textarea
              rows={6}
              placeholder="Full lesson notes, C syntax examples, and key takeaways"
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.published}
              onChange={(e) => setForm({ ...form, published: e.target.checked })}
              className="h-4 w-4 rounded border-white/20 bg-[#080b16] accent-violet-500"
            />
            Publish immediately so students can view this topic
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : form.id ? 'Save Changes' : 'Create Topic'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
