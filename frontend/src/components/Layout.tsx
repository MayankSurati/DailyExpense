import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import { useAuthActions, useSession } from '../lib/auth'

const links = [
  ['/', 'Dashboard', 'grid'],
  ['/expenses', 'Expenses', 'receipt'],
  ['/categories', 'Categories', 'tag'],
  ['/billing', 'Plan', 'card'],
]

function Icon({ name }: { name: string }) {
  const paths: Record<string, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    receipt: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6"/></>,
    tag: <><path d="M20 13 13 20l-9-9V4h7l9 9Z"/><circle cx="7.5" cy="7.5" r="1"/></>,
    card: <><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h4"/></>,
  }
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}

export default function Layout() {
  const { workspace, user } = useSession()
  const { signOut } = useAuthActions()
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">K</div>
          <div><strong>Kharcha</strong><span>{workspace.name}</span></div>
        </div>
        <nav className="nav-list">
          {links.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon name={icon} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div className="avatar">{user.name?.charAt(0).toUpperCase() ?? 'U'}</div>
          <div className="user-meta"><strong>{user.name}</strong><span>{workspace.plan === 'pro' ? 'Pro plan' : 'Free plan'}</span></div>
          <button onClick={signOut} className="signout" aria-label="Sign out" title="Sign out">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10 17l5-5-5-5M15 12H3M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/></svg>
          </button>
        </div>
      </aside>
      <main className="main-content">
        <div className="content-wrap"><Outlet /></div>
      </main>
    </div>
  )
}
