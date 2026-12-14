import { useCallback, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { cue } from '../api/cue'
import { stages } from '../lib/applications'
import { useAction, useResource } from '../hooks/useResource'
import StageHistory from '../components/StageHistory'
import Notes from '../components/Notes'
import ConfirmDialog from '../components/ConfirmDialog'
import { Feedback, ErrorText } from '../components/Feedback'

export default function ApplicationDetail() {
  const { id } = useParams()
  const resource = useResource(useCallback(signal => cue.detail(id, signal), [id]))
  return <div className="stack">
    <Link to="/applications">← Applications</Link>
    <Feedback resource={resource} />
    {resource.data && <Detail key={id} initial={resource.data} reload={resource.reload} />}
  </div>
}

function Detail({ initial, reload }) {
  const [item, setItem] = useState(initial)
  const navigate = useNavigate()
  const action = useAction()
  const mutate = request => action.run(async () => setItem(await request()))
  const remove = () => action.run(async () => {
    await cue.remove(item._id)
    navigate('/applications', { replace: true })
  })
  return <>
    <header>
      <h1 className="editorial">{item.company}</h1>
      <p className="mt-2">{item.role} · {item.employmentType}</p>
      <p className="supporting text-sm mt-2">Applied {item.applicationDate.slice(0, 10)}
        {item.compensation && ' · ' + item.compensation}</p>
      {/^https?:\/\//i.test(item.applicationUrl) &&
        <a href={item.applicationUrl} target="_blank" rel="noopener noreferrer">Open application link ↗</a>}
    </header>
    <div className="actions">
      <select className="stage-picker" value={item.stage} aria-label="Change stage" disabled={action.busy}
        onChange={event => { const stage = event.target.value; mutate(() => cue.update(item._id, { stage })) }}>
        {stages.map(stage => <option key={stage}>{stage}</option>)}
      </select>
      <Link className="button" to="edit">Edit application</Link>
      <ConfirmDialog label="Delete application" title="Delete this application?" busy={action.busy} onConfirm={remove}>
        {item.company} · {item.role} and all associated history and notes will be removed.
      </ConfirmDialog>
    </div>
    <div aria-live="polite" className="text-sm">
      {action.busy ? 'Saving…' : item !== initial && !action.error ? 'Changes saved.' : null}
      <ErrorText message={action.error} />
      {action.error && <button className="button" onClick={reload}>Reload application</button>}
    </div>
    <div className="feature-grid items-start">
      <StageHistory item={item} />
      <Notes item={item} mutate={mutate} busy={action.busy} />
    </div>
  </>
}
