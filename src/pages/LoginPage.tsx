import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { BrandMark, EyeIcon } from '../components/layout/icons'
import styles from './LoginPage.module.scss'

/** "Welcome to the Crowd Management System": email + password sign-in. */
export function LoginPage() {
  const { token, login, logoutReason } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  if (token) return <Navigate to={from} replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Enter your login ID and password.')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setSubmitting(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.backdrop} aria-hidden>
        <span className={styles.blobA} />
        <span className={styles.blobB} />
        <span className={styles.blobC} />
      </div>

      <section className={styles.hero}>
        <h1>
          Welcome to the <br />
          Crowd Management System
        </h1>
        <p>Live occupancy, footfall, dwell time and demographics for every site, in one place.</p>
      </section>

      <div className={styles.card}>
        <div className={styles.cardHead}>
          <BrandMark />
          <span>Crowd Insights</span>
        </div>

        <form className={styles.form} onSubmit={onSubmit} noValidate>
          {logoutReason === 'expired' && !error && (
            <p className={styles.notice} role="status">
              Your session expired. Please log in again.
            </p>
          )}

          <div className={styles.field}>
            <label htmlFor="email">
              Log In <span aria-hidden>*</span>
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!error}
              aria-describedby={error ? 'login-error' : undefined}
              required
              autoFocus
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="password">
              Password <span aria-hidden>*</span>
            </label>
            <div className={styles.passwordWrap}>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={!!error}
                aria-describedby={error ? 'login-error' : undefined}
                required
              />
              <button
                type="button"
                className={styles.reveal}
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
              >
                <EyeIcon off={showPassword} />
              </button>
            </div>
          </div>

          {error && (
            <p id="login-error" className={styles.error} role="alert">
              {error}
            </p>
          )}

          <button type="submit" className={styles.submit} disabled={submitting}>
            {submitting && <span className={styles.spinner} aria-hidden />}
            {submitting ? 'Signing in…' : 'Login'}
          </button>
        </form>
      </div>
    </div>
  )
}
