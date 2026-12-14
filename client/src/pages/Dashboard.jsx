import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useResource } from '../hooks/useResource'
import { cue } from '../api/cue'
import ApplicationRow from '../components/ApplicationRow'
import { Featured, DeadlinePanel } from '../components/DeadlinePanel'
import StageDistribution from '../components/StageDistribution'
import { Feedback } from '../components/Feedback'

const recent = signal => cue.list({ limit: 5 }, signal)
async function nearest(signal) {
  // The API has no "later" filter. Skip inactive and past rows in deadline order.
  for (let page = 1; page <= 10000; page++) {
    const result = await cue.list({ page, limit: 100, sortBy: 'deadline', sortOrder: 'asc' }, signal)
    if (result.items.some(item => ['later', 'none'].includes(item.deadlineStatus)) ||
      page >= result.pagination.totalPages) return result
  }
  throw new Error('Deadline search exceeded the available pages.')
}

export default function Dashboard() {
  const { user } = useAuth()
  const summary = useResource(cue.dashboard)
  const list = useResource(recent)
  const data = summary.data
  return <div className="stack">
    <header>
      <p className="eyebrow mb-2">Hello, {user.name.split(' ')[0]}</p>
      <h1 className="editorial">Good things are <em>ahead.</em></h1>
      <p className="supporting mt-2">Every opportunity. Every round. All in one place.</p>
    </header>
    <Feedback resource={summary} />
    {data && <>
      <dl className="stats">
        {Object.entries({ Applications: data.total, Interviews: data.stageCounts.Interview,
          Offers: data.stageCounts.Offer, Overdue: data.overdueCount }).map(([label, n]) =>
          <div key={label}><dt>{label}</dt><dd>{n}</dd></div>)}
      </dl>
      <div className="feature-grid">
        {data.upcoming.length || !data.total ? <Featured item={data.upcoming[0]} /> : <LaterDeadline />}
        <StageDistribution counts={data.stageCounts} total={data.total} />
      </div>
      <div className="pair">
        {['overdue', 'upcoming'].map(status => <DeadlinePanel key={status} status={status}
          count={data[status + 'Count']} items={data[status].slice(0, 3)} />)}
      </div>
    </>}
    <section className="panel">
      <div className="actions justify-between"><h2>Recent applications</h2><Link to="/applications">Search & filter</Link></div>
      <Feedback resource={list} />
      {list.data?.items.map(item => <ApplicationRow item={item} key={item._id} />)}
      {list.data?.items.length === 0 && <p className="empty"><Link to="/applications/new">Add your first application</Link> to begin tracking your progress.</p>}
    </section>
  </div>
}

function LaterDeadline() {
  const result = useResource(nearest)
  if (!result.data) return <Feedback resource={result} />
  return <Featured item={result.data.items.find(item => item.deadlineStatus === 'later')} />
}
