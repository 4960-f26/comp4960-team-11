import { useRef, useState, type FormEvent } from 'react'
import { roleLabels, signIn, type StaffUser } from './authApi'

export function SignInPage({ onSignedIn }: { onSignedIn: (user: StaffUser) => void }) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const usernameInput = useRef<HTMLInputElement>(null)
  const passwordInput = useRef<HTMLInputElement>(null)

  function selectTestRole(role: string) {
    if (usernameInput.current) usernameInput.current.value = `test_${role}`
    if (passwordInput.current) {
      passwordInput.current.value = ''
      passwordInput.current.focus()
    }
    setError('')
  }

  async function authenticate(username: string, password: string) {
    setPending(true)
    setError('')
    try {
      onSignedIn(await signIn(username, password))
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to sign in.')
    } finally {
      setPending(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    void authenticate(String(data.get('username')), String(data.get('password')))
  }

  return (
    <main className="page-shell">
      <form className="sign-in-card" onSubmit={submit}>
        <h1>Staff sign-in</h1>
        <label>
          Username
          <input ref={usernameInput} name="username" autoComplete="username" required maxLength={100} />
        </label>
        <label>
          Password
          <input ref={passwordInput} name="password" type="password" autoComplete="current-password" required maxLength={1024} />
        </label>
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
        <fieldset className="demo-sign-in" disabled={pending}>
          <legend>Test sign-in</legend>
          <div>
            {Object.entries(roleLabels).map(([role, label]) => (
              <button key={role} type="button" onClick={() => selectTestRole(role)}>
                {label}
              </button>
            ))}
          </div>
        </fieldset>
      </form>
    </main>
  )
}
