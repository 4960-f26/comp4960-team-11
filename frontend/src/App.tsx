import { useEffect, useState } from 'react'
import { AppHeader, type AppPage } from './components/AppHeader/AppHeader'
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
      {activePage === 'referrals' ? (
        <ReferralsPage />
      ) : activePage === 'statusOverview' ? (
        <StatusOverviewPage />
      ) : (
        <NewReferralPage />
      )}
    </div>
  )
}
