import { Link } from 'react-router-dom'
import { Clock, ArrowUpRight } from '@phosphor-icons/react'
import { deadline } from '../lib/dates'

export function Featured({ item }) {
  return <section className="panel featured">
    <h2 className="eyebrow">Up next</h2>
    {item ? <>
      <h3>{item.company}</h3><p>{item.role}</p>
      <div className="actions my-6"><Clock size={20} />{deadline(item.deadline)}</div>
      <Link className="button" to={'/applications/' + item._id}>View application <ArrowUpRight /></Link>
    </> : <><h3>Room to plan</h3><p>No upcoming active deadline. Review your applications or add the next opportunity.</p>
      <Link className="button mt-6" to="/applications">View applications</Link></>}
  </section>
}

export function DeadlinePanel({ status, items, count }) {
  return <section className="panel">
    <div className="actions justify-between"><h2>{status === 'upcoming' ? 'Next 72 hours' : 'Overdue'} · {count}</h2>
      {count > 0 && <Link to={'/applications?deadlineStatus=' + status + '&sortBy=deadline&sortOrder=asc'}>View all</Link>}
    </div>
    {items.length ? items.map(item => <Link key={item._id} className="deadline-line" to={'/applications/' + item._id}>
      <span><strong>{item.company}</strong> · {item.role}</span>
      <span className="supporting">{deadline(item.deadline)}</span>
    </Link>) : <p className="supporting mt-4">{status === 'upcoming' ? 'Nothing due in the next three days.' : 'No overdue deadlines.'}</p>}
  </section>
}
