export function ErrorText({ message }) {
  return message ? <p className="error" role="alert">{message}</p> : null
}

export function Feedback({ resource }) {
  if (resource.loading) return <p role="status" className="empty">Loading…</p>
  if (resource.error) return <div className="empty">
    <ErrorText message={resource.error.message} />
    <button className="button" onClick={resource.reload}>Try again</button>
  </div>
  return null
}
