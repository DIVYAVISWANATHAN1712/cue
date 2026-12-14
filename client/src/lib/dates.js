export function deadline(value) {
  return value ? new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium', timeStyle: 'short',
  }).format(new Date(value)) : 'No deadline'
}

export function localInput(value) {
  if (!value) return ''
  const date = new Date(value)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function deadlineValue(value) {
  if (!value) return null
  const date = new Date(value)
  if (!Number.isFinite(+date) || localInput(date) !== value) throw new Error('Choose a valid local deadline.')
  if (+date < Date.now()) throw new Error('Choose a future deadline or clear the field.')
  return date.toISOString()
}
