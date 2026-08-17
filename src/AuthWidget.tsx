import { useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { useAuth } from './AuthContext'

type Mode = 'signin' | 'signup'

export default function AuthWidget() {
  const { user, loading, login, signup, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    function handleClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [menuOpen])

  useEffect(() => {
    if (!open) return
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open])

  function openModal(initialMode: Mode) {
    setMode(initialMode)
    setError(null)
    setEmail('')
    setPassword('')
    setOpen(true)
  }

  async function handleSubmit(event: SyntheticEvent) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      if (mode === 'signin') {
        await login(email, password)
      } else {
        await signup(email, password)
      }
      setOpen(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="auth-placeholder" />
  }

  if (user) {
    return (
      <div className="auth-widget" ref={menuRef}>
        <button
          className="auth-avatar"
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Account menu"
        >
          {user.email[0]?.toUpperCase()}
        </button>
        {menuOpen && (
          <div className="auth-menu">
            <p className="auth-menu-email">{user.email}</p>
            <button
              type="button"
              onClick={async () => {
                setMenuOpen(false)
                await logout()
              }}
            >
              Sign Out
            </button>
          </div>
        )}
      </div>
    )
  }

  return (
    <>
      <button className="auth-signin" onClick={() => openModal('signin')}>
        Sign In
      </button>

      {open && (
        <div className="auth-overlay" onClick={() => setOpen(false)}>
          <div className="auth-modal" onClick={(e) => e.stopPropagation()}>
            <button className="auth-close" onClick={() => setOpen(false)} aria-label="Close">
              ×
            </button>
            <h2>{mode === 'signin' ? 'Sign In' : 'Create Account'}</h2>
            <p className="auth-modal-subtitle">
              {mode === 'signin' ? 'Sign in with your Flight Tracker account.' : 'One account, encrypted and yours.'}
            </p>

            <form onSubmit={handleSubmit}>
              <label className="auth-field">
                <span>Email</span>
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label className="auth-field">
                <span>Password</span>
                <input
                  type="password"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>

              {error && <p className="form-error">{error}</p>}

              <button className="search-button auth-submit" type="submit" disabled={submitting}>
                {submitting ? 'Please wait…' : mode === 'signin' ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            <button className="auth-switch" onClick={() => openModal(mode === 'signin' ? 'signup' : 'signin')}>
              {mode === 'signin' ? "Don't have an account? Create one" : 'Already have an account? Sign in'}
            </button>
          </div>
        </div>
      )}
    </>
  )
}
