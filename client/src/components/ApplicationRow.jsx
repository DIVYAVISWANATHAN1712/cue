import { Link } from 'react-router-dom'
import { CaretRight } from '@phosphor-icons/react'
import StageBadge from './StageBadge'
import { deadline } from '../lib/dates'
import { stages } from '../lib/applications'

export default function ApplicationRow({ item }) {
  const { company, role, stage, _id } = item
  return <Link to={'/applications/' + _id} className="record">
    <span className="initial">{company.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase()}</span>
    <span className="min-w-0"><strong>{company}</strong><span className="block supporting">{role}</span></span>
    <StageBadge stage={stage} />
    <span className="mini" aria-hidden="true">{stages.map(s =>
      <i key={s} className={s === stage ? 'current' : ''} />)}</span>
    <span className={item.deadlineStatus === 'overdue' ? 'error' : 'supporting'}>
      {item.deadlineStatus === 'overdue' && 'Overdue · '}{deadline(item.deadline)}
    </span>
    <CaretRight />
  </Link>
}
