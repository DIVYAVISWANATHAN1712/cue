import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { SquaresFour, Stack, SignOut, Kanban, Plus } from '@phosphor-icons/react'
import { useAuth } from '../hooks/useAuth'
import { useAction } from '../hooks/useResource'
import { ErrorText } from './Feedback'

export default function Shell() {
  const { user, logout } = useAuth()
  const action = useAction()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const board = pathname === '/applications' && new URLSearchParams(search).get('view') === 'board'
  return <div className="workspace">
    <a className="skip" href="#main">Skip to content</a>
    <aside className="sidebar">
      <Link className="wordmark" to="/dashboard">cue.</Link>
      <nav aria-label="Workspace">
        <NavLink to="/dashboard"><SquaresFour />Overview</NavLink>
        <Link to="/applications" aria-current={!board && pathname.startsWith('/applications') ? 'page' : undefined}><Stack />Applications</Link>
        <Link to="/applications?view=board" aria-current={board ? 'page' : undefined}><Kanban />Pipeline</Link>
      </nav>
      <div className="identity">
        <span className="initial">{user.name.slice(0, 1).toUpperCase()}</span>
        <span className="truncate">{user.name}</span>
        <button aria-label="Sign out" title="Sign out" disabled={action.busy}
          onClick={() => action.run(async () => { await logout(); navigate('/login', { replace: true }) })}><SignOut /></button>
      </div>
      <ErrorText message={action.error} />
    </aside>
    <main id="main" tabIndex={-1} key={pathname}>
      {(pathname === '/dashboard' || pathname === '/applications') && <div className="topline">
        <span>{new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(new Date())}</span>
        <Link className="button primary" to="/applications/new"><Plus weight="bold" />Add application</Link>
      </div>}
      <Outlet />
    </main>
  </div>
}
