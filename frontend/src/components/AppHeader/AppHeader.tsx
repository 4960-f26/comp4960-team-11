import './AppHeader.css'

export type AppPage = 'new' | 'referrals' | 'statusOverview'

type AppHeaderProps = {
  activePage: AppPage
}

export function AppHeader({ activePage }: AppHeaderProps) {
  return (
    <header className="site-header">
      <a className="brand" href="#new" aria-label="CommunityCare home">
        <span className="brand-mark" aria-hidden="true">
          <span />
          <span />
        </span>
        <span>CommunityCare</span>
      </a>
      <div className="header-actions">
        <nav className="primary-nav" aria-label="Primary navigation">
          <a aria-current={activePage === 'new' ? 'page' : undefined} href="#new">
            New referral
          </a>
          <a
            aria-current={activePage === 'referrals' ? 'page' : undefined}
            href="#referrals"
          >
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
          Staff workspace
        </div>
      </div>
    </header>
  )
}
