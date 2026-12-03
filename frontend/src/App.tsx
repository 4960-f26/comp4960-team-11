import { useEffect, useState } from 'react'
import { AppHeader, type AppPage } from './components/AppHeader/AppHeader'
import { getSession, SESSION_EXPIRED, signOut, type StaffUser } from './features/auth/authApi'
import { SignInPage } from './features/auth/SignInPage'
import { NewReferralPage } from './features/referrals/pages/NewReferralPage/NewReferralPage'
import { ReferralsPage } from './features/referrals/pages/ReferralsPage/ReferralsPage'
import { StatusOverviewPage } from './features/referrals/pages/StatusOverviewPage/StatusOverviewPage'
import './App.css'

function pageFromHash(): AppPage {
  if (window.location.hash === '#referrals') return 'referrals'
  if (window.location.hash === '#status-overview') return 'statusOverview'
  return 'new'
}

export default function App() {
  const [activePage, setActivePage] = useState<AppPage>(pageFromHash)
  const [user, setUser] = useState<StaffUser | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [sessionError, setSessionError] = useState('')
  const [sessionAttempt, setSessionAttempt] = useState(0)
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')

  useEffect(() => {
    function handleHashChange() {
      setActivePage(pageFromHash())
    }
    function handleSessionExpired() {
      setUser(null)
    }
    window.addEventListener('hashchange', handleHashChange)
    window.addEventListener(SESSION_EXPIRED, handleSessionExpired)
    return () => {
      window.removeEventListener('hashchange', handleHashChange)
      window.removeEventListener(SESSION_EXPIRED, handleSessionExpired)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void getSession(controller.signal)
      .then((session) => {
        if (!controller.signal.aborted) setUser(session)
      })
      .catch(() => {
        if (!controller.signal.aborted) setSessionError('Unable to check your session.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setCheckingSession(false)
      })
    return () => controller.abort()
  }, [sessionAttempt])

  useEffect(() => {
    if (!user) return
    const timeout = window.setTimeout(() => setUser(null), Date.parse(user.expires_at) - Date.now())
    return () => window.clearTimeout(timeout)
  }, [user])

  async function handleSignOut() {
    setSigningOut(true)
    setSignOutError('')
    try {
      await signOut()
      setUser(null)
    } catch {
      setSignOutError('Unable to sign out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  const canSetWorkflow = user?.role === 'coordinator' || user?.role === 'admin'
  const canCreate = user?.role === 'front_desk' || canSetWorkflow
  const page = activePage === 'new' && !canCreate ? 'referrals' : activePage

  return (
    <div className="app-shell">
      <AppHeader
        activePage={page}
        canCreate={canCreate}
        onSignOut={() => void handleSignOut()}
        signingOut={signingOut}
        user={user}
      />
      {signOutError && user && <p className="page-shell" role="alert">{signOutError}</p>}
      {checkingSession ? (
        <main className="page-shell" role="status">Checking your session…</main>
      ) : sessionError ? (
        <main className="page-shell">
          <p role="alert">{sessionError}</p>
          <button onClick={() => {
            setCheckingSession(true)
            setSessionError('')
            setSessionAttempt((attempt) => attempt + 1)
          }}>Try again</button>
        </main>
      ) : user ? (
        page === 'new'
          ? <NewReferralPage showWorkflow={canSetWorkflow} />
          : page === 'statusOverview'
            ? <StatusOverviewPage showMonthlyReport={user.role === 'manager' || user.role === 'admin'} />
            : <ReferralsPage role={user.role} />
      ) : (
        <SignInPage onSignedIn={setUser} />
      )}
    </div>
  )
}
