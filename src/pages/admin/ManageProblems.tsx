import { useEffect, useState, type FormEvent } from 'react'
import { Code2, Edit3, ExternalLink, Plus, Trash2 } from 'lucide-react'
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
  XPBadge,
} from '../../components/ui'
import { deleteProblem, fetchProblems, fetchTopics, upsertProblem } from '../../services/api'
import type { Difficulty, Problem, Topic } from '../../types'
import { formatISTDate, isSafeHttpUrl } from '../../utils/date'
import { defaultXPForDifficulty } from '../../utils/gamification'

type ProblemForm = {
  id?: string
  topic_id: string
  title: string
  description: string
  external_url: string
  difficulty: Difficulty
  xp_reward: string
  deadline: string
}

export function ManageProblems() {
  const [topics, setTopics] = useState<Topic[]>([])
  const [problems, setProblems] = useState<Problem[]>([])
  const [filterTopicId, setFilterTopicId] = useState<string>('all')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState<ProblemForm>({
    topic_id: '',
    title: '',
    description: '',
    external_url: '',
    difficulty: 'easy',
    xp_reward: '10',
    deadline: '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function load() {
    const [t, p] = await Promise.all([fetchTopics(false), fetchProblems()])
    setTopics(t)
    setProblems(p)
    setLoading(false)
  }

  useEffect(() => {
    let active = true
    Promise.all([fetchTopics(false), fetchProblems()]).then(([t, p]) => {
      if (!active) return
      setTopics(t)
      setProblems(p)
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
      description: '',
      external_url: '',
      difficulty: 'easy',
      xp_reward: String(defaultXPForDifficulty('easy')),
      deadline: '',
    })
    setError(null)
    setModalOpen(true)
  }

  function openEdit(p: Problem) {
    setForm({
      id: p.id,
      topic_id: p.topic_id,
      title: p.title,
      description: p.description,
      external_url: p.external_url ?? '',
      difficulty: p.difficulty,
      xp_reward: String(p.xp_reward),
      deadline: p.deadline ?? '',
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
    if (form.external_url.trim() && !isSafeHttpUrl(form.external_url)) {
      setError('External URL must start with http:// or https://')
      return
    }
    const xp = Number(form.xp_reward)
    if (!Number.isInteger(xp) || xp <= 0) {
      setError('XP reward must be a positive integer.')
      return
    }
    setSaving(true)
    const { error: saveErr } = await upsertProblem({
      id: form.id,
      topic_id: form.topic_id,
      title: form.title.trim(),
      description: form.description.trim(),
      external_url: form.external_url.trim() || null,
      difficulty: form.difficulty,
      xp_reward: xp,
      deadline: form.deadline || null,
    })
    setSaving(false)
    if (saveErr) {
      setError(saveErr)
      return
    }
    setModalOpen(false)
    setNotice(form.id ? 'Problem updated.' : 'Problem created.')
    await load()
  }

  async function handleDelete(p: Problem) {
    if (!window.confirm(`Delete problem "${p.title}"?`)) return
    const { error: delErr } = await deleteProblem(p.id)
    if (delErr) {
      setError(delErr)
      return
    }
    setNotice(`Deleted "${p.title}".`)
    await load()
  }

  if (loading) return <Spinner label="Loading practice problems…" />

  const topicMap = new Map(topics.map((t) => [t.id, t]))
  const visible =
    filterTopicId === 'all' ? problems : problems.filter((p) => p.topic_id === filterTopicId)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Practice Problem Management"
        subtitle="Assign C coding problems linked to external platforms (Easy 10 XP · Medium 20 XP · Hard 30 XP)."
        actions={
          <Button onClick={openCreate} disabled={topics.length === 0}>
            <Plus className="h-4 w-4" />
            Add Problem
          </Button>
        }
      />

      {error && <ErrorBanner message={error} />}
      {notice && <SuccessBanner message={notice} />}

      {topics.length > 0 && (
        <div className="max-w-xs">
          <Select value={filterTopicId} onChange={(e) => setFilterTopicId(e.target.value)}>
            <option value="all">All Topics ({problems.length})</option>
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
          message="Practice problems belong to a daily topic. Create a topic before adding problems."
          icon={<Code2 className="h-7 w-7" />}
        />
      ) : visible.length === 0 ? (
        <EmptyState
          title="No practice problems assigned."
          message="Add C programming problems for students to solve and earn XP."
          icon={<Code2 className="h-7 w-7" />}
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add First Problem
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((p) => {
            const topic = topicMap.get(p.topic_id)
            return (
              <Card key={p.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-base font-semibold text-slate-100">{p.title}</h3>
                      <DifficultyBadge level={p.difficulty} />
                      <XPBadge xp={p.xp_reward} />
                    </div>
                    <p className="text-sm text-slate-400">{p.description}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      {topic && <span>Day {topic.day_number}: {topic.title}</span>}
                      {p.deadline && <span>· Deadline: {formatISTDate(p.deadline)}</span>}
                      {p.external_url && isSafeHttpUrl(p.external_url) && (
                        <a
                          href={p.external_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-violet-300 hover:text-violet-200"
                        >
                          External Problem
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button variant="secondary" onClick={() => openEdit(p)}>
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button variant="danger" onClick={() => void handleDelete(p)}>
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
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
        title={form.id ? 'Edit Practice Problem' : 'Add Practice Problem'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && <ErrorBanner message={error} />}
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
            <label className="mb-1 block text-xs font-medium text-slate-300">Problem Title</label>
            <Input
              placeholder="e.g. Swap Two Numbers Using Pointers"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Problem Description</label>
            <Textarea
              rows={3}
              placeholder="Problem statement, constraints, or instructions"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">External Problem URL</label>
            <Input
              type="url"
              placeholder="https://leetcode.com/problems/... or HackerRank / Codeforces link"
              value={form.external_url}
              onChange={(e) => setForm({ ...form, external_url: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Difficulty</label>
              <Select
                value={form.difficulty}
                onChange={(e) => {
                  const diff = e.target.value as Difficulty
                  setForm({
                    ...form,
                    difficulty: diff,
                    xp_reward: String(defaultXPForDifficulty(diff)),
                  })
                }}
              >
                <option value="easy">Easy (10 XP)</option>
                <option value="medium">Medium (20 XP)</option>
                <option value="hard">Hard (30 XP)</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">XP Reward</label>
              <Input
                type="number"
                min={1}
                value={form.xp_reward}
                onChange={(e) => setForm({ ...form, xp_reward: e.target.value })}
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

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : form.id ? 'Save Changes' : 'Add Problem'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
