import { useState } from 'react'
import { supa } from '../context/AuthContext'
import { Button, Input, Card } from '../components/ui'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login')

  const handleLogin = async () => {
    setLoading(true)
    setError(null)
    try {
      const { error } = await supa.auth.signInWithPassword({
        email,
        password,
      })
      if (error) throw error
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.')
    } finally {
      setLoading(false)
    }
  }

  const handleSignup = async () => {
    setLoading(true)
    setError(null)
    try {
      const { error } = await supa.auth.signUp({
        email,
        password,
      })
      if (error) throw error
    } catch (err: any) {
      setError(err.message || 'Signup failed.')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <div>Loading...</div>

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-6">
      <Card className="w-full max-w-md p-8">
        <h2 className="text-2xl font-bold text-purple-400 text-center mb-6">C Study Hub</h2>

        {/* Auth mode toggle */}
        <div className="flex mb-6 text-sm text-gray-400 cursor-pointer">
          <span
            onClick={() => setAuthMode('login')}
            className={authMode === 'login' ? 'font-medium text-purple-400' : 'text-gray-500'}
          >
            Login
          </span>
          <span
            onClick={() => setAuthMode('signup')}
            className={authMode === 'signup' ? 'font-medium text-purple-400' : 'text-gray-500'}
          >
            Create Account
          </span>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <Input
            placeholder="Email"
            value={email}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
            type="email"
            required
          />
          <Input
            placeholder="Password"
            value={password}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
            type="password"
            required
          />
          <Button variant="primary" type="submit" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
          {error && <p className="text-red-500 text-sm">{error}</p>}
        </form>

        {/* Signup Form */}
        {authMode === 'signup' && (
          <form onSubmit={handleSignup} className="space-y-4">
            <Input
              placeholder="Email"
              value={email}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
              type="email"
              required
            />
            <Input
              placeholder="Password"
              value={password}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
              type="password"
              required
            />
            <Button variant="primary" type="submit" disabled={loading}>
              {loading ? 'Creating account...' : 'Create Account'}
            </Button>
            {error && <p className="text-red-500 text-sm">{error}</p>}
          </form>
        )}

        <div className="text-center mt-6 text-sm text-gray-500">
          <a href="javascript:void(0)" className="hover:text-purple-400">
            Need an account? {' '}
            {authMode === 'login' ? 'Sign Up' : 'Log In'}
          </a>
        </div>
      </Card>
    </div>
  )
}