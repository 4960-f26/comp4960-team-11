import { useState, type FormEvent } from 'react'
import { signIn, type StaffUser } from './authApi'

export function SignInPage({ onSignedIn }: { onSignedIn: (user: StaffUser) => void }) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setPending(true)
    setError('')
    try {
      onSignedIn(await signIn(String(data.get('username')), String(data.get('password'))))
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Unable to sign in.')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="page-shell">
      <form className="sign-in-card" onSubmit={submit}>
        <h1>Staff sign-in</h1>
        <label>
          Username
          <input name="username" autoComplete="username" required maxLength={100} />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="current-password" required maxLength={1024} />
        </label>
        {error && <p role="alert">{error}</p>}
        <button type="submit" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  )
}
