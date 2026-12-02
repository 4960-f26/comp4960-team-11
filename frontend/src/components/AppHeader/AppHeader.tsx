import { roleLabels, type StaffUser } from '../../features/auth/authApi'
import './AppHeader.css'

export type AppPage = 'new' | 'referrals' | 'statusOverview'

type AppHeaderProps = {
  activePage: AppPage
  canCreate?: boolean
  onSignOut?: () => void
  signingOut?: boolean
  user?: StaffUser | null
}

export function AppHeader({
  activePage,
  canCreate = true,
  onSignOut,
  signingOut,
  user,
}: AppHeaderProps) {
  return (
    <header className="site-header">
      <a className="brand" href={canCreate ? '#new' : '#referrals'} aria-label="CommunityCare home">
        <span className="brand-mark" aria-hidden="true">
          <span />
          <span />
        </span>
        <span>CommunityCare</span>
      </a>
      {user !== null && (
        <div className="header-actions">
          <nav className="primary-nav" aria-label="Primary navigation">
            {canCreate && (
              <a aria-current={activePage === 'new' ? 'page' : undefined} href="#new">
                New referral
              </a>
            )}
            <a aria-current={activePage === 'referrals' ? 'page' : undefined} href="#referrals">
              All referrals
            </a>
            <a
              aria-current={activePage === 'statusOverview' ? 'page' : undefined}
              href="#status-overview"
            >
              Status overview
            </a>
          </nav>
          <div className="staff-badge">
            <span className="staff-dot" aria-hidden="true" />
            {user ? `${user.full_name} · ${roleLabels[user.role]}` : 'Staff workspace'}
          </div>
          {user && (
            <button type="button" disabled={signingOut} onClick={onSignOut}>
              Sign out
            </button>
          )}
        </div>
      )}
    </header>
  )
}
