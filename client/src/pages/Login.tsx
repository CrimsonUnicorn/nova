import { useState } from 'react'
import Brand from '../components/Brand'
import ThemeToggle from '../components/ThemeToggle'
import Skeleton from '../components/Skeleton'
import { Link, Navigate } from 'react-router-dom'

import { loginUser } from '../services/authService'
import { useAuth } from '../context/AuthContext'

function Login() {
  const { user, loading: sessionLoading, login } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedEmail = email.trim()

    if (!trimmedEmail) {
      setError('Email is required')
      return
    }

    if (!password) {
      setError('Password is required')
      return
    }

    setError('')
    setLoading(true)

    try {
      const data = await loginUser(trimmedEmail, password)

      login(data.user, data.token)
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message)
      } else {
        setError('Login failed')
      }
    } finally {
      setLoading(false)
    }
  }

  if (sessionLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas">
        <Skeleton label="Loading workspace..." className="w-64" rows={3} />
      </div>
    )
  }

  if (user) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Brand />
        <ThemeToggle />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-md rounded-xl border border-line bg-surface p-6 sm:p-8">
          <div className="mb-8">
            <h1 className="text-3xl font-semibold tracking-tight text-ink">
              Welcome back
            </h1>

            <p className="mt-2 text-sm leading-6 text-secondary">
              Login to continue to your workspace.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-5"
          >
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-ink"
              >
                Email
              </label>

              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                className="field"
                placeholder="you@example.com"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-ink"
              >
                Password
              </label>

              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                className="field"
                placeholder="Your password"
              />
            </div>

            {error && (
              <div className="rounded-lg border border-error-line bg-error-soft p-3">
                <p className="text-sm text-error">
                  {error}
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="button-primary w-full"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-secondary">
            Don't have an account?{' '}
            <Link
              to="/register"
              className="font-medium text-brand transition-colors hover:text-brand-hover"
            >
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}

export default Login
