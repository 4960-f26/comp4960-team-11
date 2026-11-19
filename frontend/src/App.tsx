import { useEffect, useState } from 'react'
import { AppHeader, type AppPage } from './components/AppHeader/AppHeader'
import { NewReferralPage } from './features/referrals/pages/NewReferralPage/NewReferralPage'
import { ReferralsPage } from './features/referrals/pages/ReferralsPage/ReferralsPage'
import './App.css'

function pageFromHash(): AppPage {
  return window.location.hash === '#referrals' ? 'referrals' : 'new'
}

export default function App() {
  const [activePage, setActivePage] = useState<AppPage>(pageFromHash)

  useEffect(() => {
    function handleHashChange() {
      setActivePage(pageFromHash())
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  return (
    <div className="app-shell">
      <AppHeader activePage={activePage} />
      {activePage === 'referrals' ? <ReferralsPage /> : <NewReferralPage />}
    </div>
  )
}
