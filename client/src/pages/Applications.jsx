import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { cue } from '../api/cue'
import { filters } from '../lib/applications'
import { useResource } from '../hooks/useResource'
import { Feedback } from '../components/Feedback'
import ApplicationRow from '../components/ApplicationRow'
import Filters from '../components/Filters'
import PipelineBoard from '../components/PipelineBoard'

export default function Applications() {
  const [params, setParams] = useSearchParams()
  const board = params.get('view') === 'board'
  const query = useMemo(() => filters(params), [params])
  function change(key, value) {
    const next = new URLSearchParams(params)
    next.delete('page')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next)
  }
  return <div className="stack">
    <div className="actions justify-between">
      <h1 className="editorial">Applications</h1>
      <div className="flex gap-1">{['List', 'Board'].map((name, i) =>
        <button key={name} className="button" aria-pressed={board === Boolean(i)}
          onClick={() => change('view', i ? 'board' : '')}>{name}</button>)}</div>
    </div>
    <Filters query={query} change={change} clear={() => setParams(board ? { view: 'board' } : {})} />
    {board ? <PipelineBoard key={params.toString()} query={query} /> : <List query={query} change={change} />}
  </div>
}

function List({ query, change }) {
  const resource = useResource(useCallback(signal => cue.list(query, signal), [query]))
  if (!resource.data) return <Feedback resource={resource} />
  const { items, pagination: { page, total, totalPages } } = resource.data
  return <section className="panel">
    <h2 aria-live="polite">{total} {total === 1 ? 'application' : 'applications'}</h2>
    {items.map(item => <ApplicationRow key={item._id} item={item} />)}
    {!items.length && <p className="empty">No applications here. Adjust filters or add an application.</p>}
    {(totalPages > 1 || page > 1) && <div className="actions justify-between mt-4">
      <button className="button" disabled={page <= 1} onClick={() => change('page', page-1)}>Previous</button>
      <span>Page {page} of {totalPages}</span>
      <button className="button" disabled={page >= totalPages} onClick={() => change('page', page+1)}>Next</button>
    </div>}
  </section>
}
