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
      <section className={styles.showcase}>
        <div className={styles.brandRow}>
          <BrandMark />
          <span>Crowd Insights</span>
        </div>
        <CrowdFlow />
        <div className={styles.hero}>
          <h1>
            Welcome to the <br />
            Crowd Management System
          </h1>
          <p>Live occupancy, footfall, dwell time and demographics for every site, in one place.</p>
        </div>
      </section>

      <div className={styles.panel}>
        <div className={styles.card}>
          <h2 className={styles.formTitle}>Sign in</h2>
          <p className={styles.formSub}>Use the account provided for your venue.</p>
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
    </div>
  )
}

/**
 * Decorative crowd flow: dots stream along three lanes through a glowing
 * "gate", hinting at what the product measures. Pure SVG + CSS animation.
 */
function CrowdFlow() {
  const dots = Array.from({ length: 27 }, (_, i) => ({
    lane: i % 3,
    delay: -((i * 1.37) % 9),
    duration: 7 + ((i * 7) % 5),
    r: 3 + (i % 4) * 0.8,
    jitter: ((i * 13) % 9) - 4,
  }))
  return (
    <svg className={styles.flow} viewBox="0 0 600 240" aria-hidden>
      {[60, 120, 180].map((y) => (
        <line key={y} x1="0" x2="600" y1={y} y2={y} className={styles.lane} />
      ))}
      <rect x="296" y="30" width="8" height="180" rx="4" className={styles.gate} />
      {dots.map((d, i) => (
        <circle
          key={i}
          cy={60 + d.lane * 60 + d.jitter}
          r={d.r}
          className={styles.dot}
          style={{ animationDelay: `${d.delay}s`, animationDuration: `${d.duration}s` }}
        />
      ))}
    </svg>
  )
}
