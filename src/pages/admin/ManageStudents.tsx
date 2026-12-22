import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, MailPlus, Trash2, Users } from 'lucide-react'
import {
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  PageHeader,
  Spinner,
  SuccessBanner,
} from '../../components/ui'
import {
  createInvitationRecord,
  deleteInvitation,
  fetchInvitations,
  fetchStudents,
} from '../../services/api'
import type { Invitation, StudentRow } from '../../types'
import { formatISTDateTime } from '../../utils/date'

export function ManageStudents() {
  const [students, setStudents] = useState<StudentRow[]>([])
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function load() {
    const [st, inv] = await Promise.all([fetchStudents(), fetchInvitations()])
    setStudents(st)
    setInvitations(inv)
    setLoading(false)
  }

  useEffect(() => {
    let active = true
    Promise.all([fetchStudents(), fetchInvitations()]).then(([st, inv]) => {
      if (!active) return
      setStudents(st)
      setInvitations(inv)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  async function handleInvite(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    setSubmitting(true)
    const res = await createInvitationRecord(email, name)
    setSubmitting(false)
    if (!res.ok) {
      setError(res.error ?? 'Could not create invitation.')
      return
    }
    setEmail('')
    setName('')
    setNotice(
      res.emailSent
        ? 'Invitation email sent via Supabase Auth and recorded in the invite roster.'
        : 'Invitation recorded. The student can now activate via "Invited Join" on the login page (or send an email invite from Supabase Auth -> Users).'
    )
    await load()
  }

  async function handleRemoveInvite(inv: Invitation) {
    if (!window.confirm(`Remove invitation for ${inv.email}?`)) return
    const { error: delErr } = await deleteInvitation(inv.id)
    if (delErr) {
      setError(delErr)
      return
    }
    await load()
  }

  if (loading) return <Spinner label="Loading students and invitations…" />

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Management & Invitations"
        subtitle="Monitor genuine student progress and invite your 6 study group members."
      />

      {error && <ErrorBanner message={error} />}
      {notice && <SuccessBanner message={notice} />}

      {/* Invite Student Form */}
      <Card className="p-6 border-violet-500/25">
        <div className="mb-4 flex items-center gap-2">
          <MailPlus className="h-5 w-5 text-violet-400" />
          <h2 className="text-base font-semibold text-slate-100">Invite New Student</h2>
        </div>
        <form onSubmit={handleInvite} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input
            placeholder="Student full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            type="email"
            placeholder="student@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Button type="submit" disabled={submitting}>
            {submitting ? 'Inviting…' : 'Send / Record Invite'}
          </Button>
        </form>
      </Card>

      {/* Registered Students */}
      <Card className="p-6">
        <h2 className="mb-4 text-base font-semibold text-slate-100">
          Registered Students ({students.length})
        </h2>
        {students.length === 0 ? (
          <EmptyState
            title="No students registered yet."
            message="Once invited students activate their accounts, their real progress, XP, and streaks appear here."
            icon={<Users className="h-7 w-7" />}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase text-slate-400">
                  <th className="pb-3 font-medium">Student</th>
                  <th className="pb-3 font-medium">Topics</th>
                  <th className="pb-3 font-medium">Solved</th>
                  <th className="pb-3 font-medium">Pending</th>
                  <th className="pb-3 font-medium">Completion</th>
                  <th className="pb-3 font-medium">Total XP</th>
                  <th className="pb-3 font-medium">Streak</th>
                  <th className="pb-3 font-medium">Last Activity</th>
                  <th className="pb-3 font-medium text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5">
                      <div className="font-medium text-slate-100">{s.name || 'Unnamed'}</div>
                      <div className="text-xs text-slate-400">{s.email}</div>
                    </td>
                    <td className="py-3.5 text-slate-300">{s.completed_topics}</td>
                    <td className="py-3.5 text-emerald-400 font-medium">{s.solved_problems}</td>
                    <td className="py-3.5 text-amber-300">{s.pending_problems}</td>
                    <td className="py-3.5 text-slate-200">{s.completion_percent}%</td>
                    <td className="py-3.5 font-semibold text-violet-300">{s.total_xp} XP</td>
                    <td className="py-3.5 text-cyan-300">{s.streak}d</td>
                    <td className="py-3.5 text-xs text-slate-400">{formatISTDateTime(s.last_activity)}</td>
                    <td className="py-3.5 text-right">
                      <Link
                        to={`/admin/students/${s.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-violet-200"
                      >
                        Details
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Invitations Roster */}
      <Card className="p-6">
        <h2 className="mb-4 text-base font-semibold text-slate-100">
          Invitation Roster ({invitations.length})
        </h2>
        {invitations.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">No invitations sent yet.</p>
        ) : (
          <div className="space-y-2.5">
            {invitations.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3"
              >
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-medium text-slate-100">{inv.name || inv.email}</span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${
                        inv.status === 'accepted'
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                          : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {inv.email} · Invited {formatISTDateTime(inv.created_at)}
                  </p>
                </div>
                <Button variant="danger" onClick={() => void handleRemoveInvite(inv)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}
