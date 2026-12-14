import { useCallback } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { cue } from '../api/cue'
import { useAction, useResource } from '../hooks/useResource'
import { stages, types } from '../lib/applications'
import { deadlineValue, localInput } from '../lib/dates'
import { Field } from '../components/Fields'
import { Feedback, ErrorText } from '../components/Feedback'

export default function ApplicationForm() {
  const { id } = useParams()
  const resource = useResource(useCallback(signal =>
    id ? cue.detail(id, signal) : Promise.resolve({}), [id]))
  if (!resource.data) return <Feedback resource={resource} />
  return <Editor key={id} record={resource.data} />
}

function Editor({ record }) {
  const action = useAction()
  const navigate = useNavigate()
  const id = record._id
  const back = id ? '/applications/' + id : '/applications'
  const date = record.applicationDate?.slice(0, 10) || localInput(new Date()).slice(0, 10)
  const due = localInput(record.deadline)

  function save(event) {
    event.preventDefault()
    const values = Object.fromEntries(new FormData(event.currentTarget))
    action.run(async () => {
      const fields = {}
      for (const [key, value] of Object.entries(values)) {
        const text = value.trim()
        if (key === 'deadline') {
          if (value !== due) fields.deadline = deadlineValue(value)
        } else if (key === 'applicationDate') {
          if (!id || value !== date) fields.applicationDate = value
        } else if (!id || text !== record[key]) fields[key] = text
      }
      if (!values.company.trim() || !values.role.trim()) throw new Error('Enter a company and role.')
      if (fields.applicationUrl && !/^https?:\/\//i.test(fields.applicationUrl)) throw new Error('Use an HTTP or HTTPS link.')
      if (!Object.keys(fields).length) return navigate(back)
      const saved = id ? await cue.update(id, fields) : await cue.create(fields)
      navigate('/applications/' + saved._id, { replace: true })
    })
  }

  return <form className="stack editor" onSubmit={save}>
    <Link to={back}>← Cancel</Link>
    <h1 className="editorial">{id ? 'Edit application' : 'Add application'}</h1>
    <section className="pair panel">
      {['company', 'role'].map(key => <Field key={key} label={key === 'role' ? 'Role' : 'Company'}>
        <input name={key} required maxLength={120} defaultValue={record[key]} />
      </Field>)}
      <Field label="Employment type"><select name="employmentType" defaultValue={record.employmentType}>
        {types.map(type => <option key={type}>{type}</option>)}</select></Field>
      <Field label="Stage"><select name="stage" defaultValue={record.stage}>
        {stages.map(stage => <option key={stage}>{stage}</option>)}</select></Field>
      <Field label="Application date"><input name="applicationDate" required type="date"
        min="2000-01-01" max="2099-12-31" defaultValue={date} /></Field>
      <Field label="Deadline (optional)" hint={'Local time · ' + Intl.DateTimeFormat().resolvedOptions().timeZone}>
        <input name="deadline" type="datetime-local" defaultValue={due} max="2099-12-31T23:59" /></Field>
      <Field label="Compensation (optional)"><input name="compensation" maxLength={100} defaultValue={record.compensation} /></Field>
      <Field label="Application URL (optional)"><input name="applicationUrl" type="url" maxLength={2048}
        placeholder="https://" defaultValue={record.applicationUrl} /></Field>
    </section>
    <ErrorText message={action.error} />
    <div className="actions"><button className="button primary" disabled={action.busy}>
      {action.busy ? 'Saving…' : id ? 'Save changes' : 'Add application'}</button>
      {action.code === 'CONFLICT' && <Link to={back}>Review latest application</Link>}</div>
  </form>
}
