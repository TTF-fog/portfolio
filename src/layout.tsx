import type { ReactNode } from 'react'
import { profile } from './content'
import { ThemeToggle } from './theme-toggle'

const homeUrl = import.meta.env.BASE_URL
export const projectsUrl = `${homeUrl}projects/`

export function Arrow() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M6 18 18 6M6 6h12v12" />
    </svg>
  )
}

export function Layout({ page, children }: { page: 'about' | 'projects'; children: ReactNode }) {
  return (
    <div className="site">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <nav aria-label="Main navigation" className="site-nav">
          <a href={homeUrl} aria-current={page === 'about' ? 'page' : undefined}>About</a>
          <a href={projectsUrl} aria-current={page === 'projects' ? 'page' : undefined}>Projects</a>
        </nav>
        <ThemeToggle />
      </header>
      <main id="main" tabIndex={-1}>{children}</main>
      <footer className="site-footer">
        <span>{profile.name}</span>
        <a href={`mailto:${profile.email}`}>{profile.email}<Arrow /></a>
      </footer>
    </div>
  )
}
