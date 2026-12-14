import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { cue } from '../api/cue'
import { stages } from '../lib/applications'
import { deadline } from '../lib/dates'
import { useAction, useResource } from '../hooks/useResource'
import StageBadge from './StageBadge'
import { Feedback, ErrorText } from './Feedback'

export default function PipelineBoard({ query }) {
  const [revision, setRevision] = useState(0)
  const [notice, setNotice] = useState('')
  const action = useAction()
  function move(item, stage) {
    action.run(async () => {
      setNotice('')
      const saved = await cue.update(item._id, { stage })
      setNotice(saved.company + ' moved to ' + saved.stage)
      setRevision(r => r + 1)
    })
  }
  return <section aria-label="Pipeline">
    <p role="status">{action.busy ? 'Moving…' : notice}</p>
    <ErrorText message={action.error} />
    {action.error && <button className="button" onClick={() => setRevision(r => r + 1)}>Reload board</button>}
    <div className="board">
      {(query.stage ? [query.stage] : stages).map(stage =>
        <Column key={stage} stage={stage} query={query} revision={revision} move={move} busy={action.busy} />)}
    </div>
  </section>
}

function Column({ query, revision, stage, move, busy }) {
  const [page, setPage] = useState(1)
  const load = useCallback(async signal => {
    const params = { ...query, stage, page, limit: 6 }
    const data = await cue.list(params, signal)
    if (page > 1 && !data.items.length && data.pagination.totalPages) {
      return cue.list({ ...params, page: data.pagination.totalPages }, signal)
    }
    return data
  }, [query, stage, page])
  const resource = useResource(load, revision)
  const pagination = resource.data?.pagination
  return <section className="column">
    <h2><StageBadge stage={stage} /> {pagination?.total}</h2>
    <Feedback resource={resource} />
    {resource.data?.items.length === 0 && <p className="empty">No matches</p>}
    {resource.data?.items.map(item => <article className="panel" key={item._id}>
      <Link to={'/applications/' + item._id}><strong>{item.company}</strong><br />{item.role}</Link>
      <p className="supporting my-3">{deadline(item.deadline)}</p>
      <select aria-label={'Move ' + item.company + ' ' + item.role} value={stage} disabled={busy}
        onChange={e => move(item, e.target.value)}>
        {stages.map(value => <option key={value}>{value}</option>)}
      </select>
    </article>)}
    {pagination?.totalPages > 1 && <div className="actions justify-between">
      <button className="button" disabled={pagination.page === 1} onClick={() => setPage(pagination.page - 1)}>Prev</button>
      <span>{pagination.page}/{pagination.totalPages}</span>
      <button className="button" disabled={pagination.page >= pagination.totalPages} onClick={() => setPage(pagination.page + 1)}>Next</button>
    </div>}
  </section>
}
