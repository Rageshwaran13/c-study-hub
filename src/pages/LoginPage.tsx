import { useState, type FormEvent } from 'react'
import { KeyRound, Lock, Mail, ShieldCheck, Terminal, UserPlus } from 'lucide-react'
import { Button, Card, ErrorBanner, Input, SuccessBanner } from '../components/ui'
import { useAuth } from '../hooks/useAuth'
import { isSupabaseConfigured, supa } from '../lib/supabase'
import { checkInvitation } from '../services/api'

type AuthView = 'login' | 'forgot' | 'invite'

export function LoginPage() {
  const { recoveryMode, clearRecoveryMode, refreshProfile } = useAuth()
  const [view, setView] = useState<AuthView>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  function switchView(next: AuthView) {
    setView(next)
    setError(null)
    setNotice(null)
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    if (!isSupabaseConfigured) {
      setError('Supabase environment variables are not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.')
      return
    }
    setLoading(true)
    try {
      const { error: authErr } = await supa.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (authErr) throw authErr
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed. Check your email and password.')
    } finally {
      setLoading(false)
    }
  }

  async function handleForgotPassword(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    if (!isSupabaseConfigured) {
      setError('Supabase environment variables are not configured yet.')
      return
    }
    setLoading(true)
    try {
      const { error: resetErr } = await supa.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      })
      if (resetErr) throw resetErr
      setNotice('Password recovery link sent. Check your email inbox.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send recovery email.')
    } finally {
      setLoading(false)
    }
  }

  async function handleInvitedActivation(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    if (!isSupabaseConfigured) {
      setError('Supabase environment variables are not configured yet.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setLoading(true)
    try {
      const cleanEmail = email.trim().toLowerCase()
      const invited = await checkInvitation(cleanEmail)
      if (!invited) {
        setError('This email does not have a pending Admin invitation. Ask the Admin to invite you first.')
        return
      }
      const { error: signUpErr } = await supa.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: name.trim() ? { name: name.trim() } : undefined,
          emailRedirectTo: window.location.origin,
        },
      })
      if (signUpErr) throw signUpErr
      setNotice('Account created. Check your email to confirm if required, or sign in now.')
      setView('login')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Activation failed.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSetNewPassword(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setLoading(true)
    try {
      const { error: updErr } = await supa.auth.updateUser({
        password,
        data: name.trim() ? { name: name.trim() } : undefined,
      })
      if (updErr) throw updErr
      if (name.trim()) {
        await supa.rpc('update_my_name', { p_name: name.trim() })
      }
      await refreshProfile()
      clearRecoveryMode()
      window.history.replaceState({}, document.title, window.location.pathname)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="cyber-grid relative flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-blue-600 font-mono text-2xl font-bold text-white shadow-[0_0_30px_rgba(139,92,246,0.5)]">
            C
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-100">
            C<span className="text-violet-400">Study</span> Hub
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Seven Members. One Goal. Master C Programming.
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <strong className="font-semibold">Setup required:</strong> Set{' '}
            <code className="font-mono text-amber-100">VITE_SUPABASE_URL</code> and{' '}
            <code className="font-mono text-amber-100">VITE_SUPABASE_ANON_KEY</code> in{' '}
            <code className="font-mono text-amber-100">.env.local</code> or Vercel Environment Variables to enable live authentication.
          </div>
        )}

        <Card className="border-violet-500/25 p-7 sm:p-8">
          {recoveryMode ? (
            <form onSubmit={handleSetNewPassword} className="space-y-4">
              <div className="flex items-center gap-2 text-violet-300">
                <KeyRound className="h-5 w-5" />
                <h2 className="text-lg font-semibold text-slate-100">Set Your Password</h2>
              </div>
              <p className="text-xs text-slate-400">
                Complete your invitation or password recovery by choosing a strong password.
              </p>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Display Name (optional)</label>
                <Input
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">New Password</label>
                <Input
                  type="password"
                  placeholder="Minimum 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-300">Confirm Password</label>
                <Input
                  type="password"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              {error && <ErrorBanner message={error} />}
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? 'Saving…' : 'Save Password & Continue'}
              </Button>
            </form>
          ) : (
            <>
              <div className="mb-6 grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-[#080b16] p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => switchView('login')}
                  className={`rounded-lg py-2 transition-colors cursor-pointer ${
                    view === 'login'
                      ? 'bg-violet-600/25 text-violet-200 border border-violet-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => switchView('invite')}
                  className={`rounded-lg py-2 transition-colors cursor-pointer ${
                    view === 'invite'
                      ? 'bg-violet-600/25 text-violet-200 border border-violet-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Invited Join
                </button>
                <button
                  type="button"
                  onClick={() => switchView('forgot')}
                  className={`rounded-lg py-2 transition-colors cursor-pointer ${
                    view === 'forgot'
                      ? 'bg-violet-600/25 text-violet-200 border border-violet-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Reset
                </button>
              </div>

              {error && <div className="mb-4"><ErrorBanner message={error} /></div>}
              {notice && <div className="mb-4"><SuccessBanner message={notice} /></div>}

              {view === 'login' && (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label htmlFor="login-email" className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                      <Mail className="h-3.5 w-3.5 text-violet-400" />
                      Email Address
                    </label>
                    <Input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      placeholder="member@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="login-password" className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                      <Lock className="h-3.5 w-3.5 text-violet-400" />
                      Password
                    </label>
                    <Input
                      id="login-password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" disabled={loading} className="w-full">
                    {loading ? 'Signing in…' : 'Sign In to Study Hub'}
                  </Button>
                </form>
              )}

              {view === 'invite' && (
                <form onSubmit={handleInvitedActivation} className="space-y-4">
                  <div className="flex items-center gap-2 rounded-xl border border-cyan-500/25 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-200">
                    <UserPlus className="h-4 w-4 shrink-0 text-cyan-400" />
                    <span>Private cohort: only emails invited by the Admin can activate an account.</span>
                  </div>
                  <div>
                    <label htmlFor="invite-name" className="mb-1.5 block text-xs font-medium text-slate-300">
                      Full Name
                    </label>
                    <Input
                      id="invite-name"
                      type="text"
                      placeholder="Your display name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="invite-email" className="mb-1.5 block text-xs font-medium text-slate-300">
                      Invited Email Address
                    </label>
                    <Input
                      id="invite-email"
                      type="email"
                      placeholder="invited@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="invite-password" className="mb-1.5 block text-xs font-medium text-slate-300">
                      Create Password
                    </label>
                    <Input
                      id="invite-password"
                      type="password"
                      placeholder="Minimum 8 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" disabled={loading} className="w-full">
                    {loading ? 'Verifying invitation…' : 'Activate Invited Account'}
                  </Button>
                </form>
              )}

              {view === 'forgot' && (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <p className="text-xs text-slate-400">
                    Enter your registered email address and we will send a password recovery link.
                  </p>
                  <div>
                    <label htmlFor="reset-email" className="mb-1.5 block text-xs font-medium text-slate-300">
                      Email Address
                    </label>
                    <Input
                      id="reset-email"
                      type="email"
                      placeholder="member@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" disabled={loading} className="w-full">
                    {loading ? 'Sending link…' : 'Send Recovery Link'}
                  </Button>
                </form>
              )}
            </>
          )}
        </Card>

        <div className="flex items-center justify-center gap-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Invite-only private cohort
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Terminal className="h-3.5 w-3.5 text-violet-400" />
            IST (Asia/Kolkata)
          </span>
        </div>
      </div>
    </div>
  )
}
