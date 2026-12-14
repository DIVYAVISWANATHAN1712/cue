import { useState } from 'react'
import { deadline } from '../lib/dates'
import { cue } from '../api/cue'
import ConfirmDialog from './ConfirmDialog'

export default function Notes({ item, mutate, busy }) {
  const [draft, setDraft] = useState('')
  function submit(event) {
    event.preventDefault()
    if (draft.trim()) mutate(async () => {
      const result = await cue.note(item._id, draft.trim())
      setDraft('')
      return result
    })
  }
  return <section className="panel">
    <h2>Round notes · {item.notes.length}</h2>
    <form className="grid gap-3 my-4" onSubmit={submit}>
      <textarea aria-label="New round note" placeholder="Add a round note…" rows={3}
        value={draft} onChange={e => setDraft(e.target.value)} maxLength={2000} required disabled={busy} />
      <button className="button justify-self-start" disabled={busy || !draft.trim()}>Add note</button>
    </form>
    {!item.notes.length && <p className="supporting">Keep questions and feedback here.</p>}
    {item.notes.map(note => <article className="note" key={note._id}>
      <p className="whitespace-pre-wrap">{note.content}</p>
      <div className="actions justify-between">
        <time className="supporting" dateTime={note.createdAt}>{deadline(note.createdAt)}</time>
        <ConfirmDialog label="Delete note" title="Delete this note?" busy={busy}
          onConfirm={() => mutate(() => cue.removeNote(item._id, note._id))}>This action cannot be undone.</ConfirmDialog>
      </div>
    </article>)}
  </section>
}
