import { useState, type FormEvent } from 'react'
import { KeyRound, ShieldCheck, User } from 'lucide-react'
import {
  Button,
  Card,
  ErrorBanner,
  Input,
  PageHeader,
  SuccessBanner,
} from '../../components/ui'
import { useAuth } from '../../hooks/useAuth'
import { supa } from '../../lib/supabase'
import { updateMyName } from '../../services/api'
import { formatISTDate } from '../../utils/date'

export function ProfilePage() {
  const { profile, refreshProfile } = useAuth()
  const [name, setName] = useState(profile?.name ?? '')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingName, setSavingName] = useState(false)
  const [savingPass, setSavingPass] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function handleSaveName(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    setSavingName(true)
    const res = await updateMyName(name)
    setSavingName(false)
    if (!res.ok) {
      setError(res.error ?? 'Could not update display name.')
      return
    }
    await refreshProfile()
    setNotice('Display name updated.')
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setSavingPass(true)
    const { error: passErr } = await supa.auth.updateUser({ password: newPassword })
    setSavingPass(false)
    if (passErr) {
      setError(passErr.message)
      return
    }
    setNewPassword('')
    setConfirmPassword('')
    setNotice('Password updated successfully.')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        subtitle="Manage your display name and account security."
      />

      {error && <ErrorBanner message={error} />}
      {notice && <SuccessBanner message={notice} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-violet-400" />
            <h2 className="text-base font-semibold text-slate-100">Account Details</h2>
          </div>

          <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-400">Email</span>
              <span className="font-medium text-slate-100">{profile?.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Role</span>
              <span className="inline-flex items-center gap-1 font-medium capitalize text-violet-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                {profile?.role}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Joined</span>
              <span className="text-slate-200">{formatISTDate(profile?.created_at)}</span>
            </div>
          </div>

          <form onSubmit={handleSaveName} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Display Name</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your display name"
                required
              />
            </div>
            <Button type="submit" disabled={savingName}>
              {savingName ? 'Saving…' : 'Update Display Name'}
            </Button>
          </form>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-cyan-400" />
            <h2 className="text-base font-semibold text-slate-100">Change Password</h2>
          </div>
          <form onSubmit={handleChangePassword} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">New Password</label>
              <Input
                type="password"
                placeholder="Minimum 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Confirm Password</label>
              <Input
                type="password"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" variant="secondary" disabled={savingPass}>
              {savingPass ? 'Updating…' : 'Update Password'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  )
}
