import { MagnifyingGlass } from '@phosphor-icons/react'
import { stages, types, alerts } from '../lib/applications'

export default function Filters({ query, change, clear }) {
  return <form className="filters" role="search" onSubmit={e => {
    e.preventDefault()
    change('search', e.currentTarget.elements.search.value.trim())
  }}>
    <div className="flex">
      <input key={query.search || ''} type="search" name="search" aria-label="Search company or role"
        placeholder="Company or role" maxLength={100} defaultValue={query.search} />
      <button className="button" aria-label="Search"><MagnifyingGlass /></button>
    </div>
    {Object.entries({ stage: ['All stages', ...stages], employmentType: ['All types', ...types],
      deadlineStatus: ['All deadlines', ...alerts] }).map(([key, [title, ...options]]) =>
      <select key={key} aria-label={title} value={query[key] || ''} onChange={e => change(key, e.target.value)}>
        <option value="">{title}</option>{options.map(value => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}
      </select>)}
    <select aria-label="Sort by" value={query.sortBy} onChange={e => change('sortBy', e.target.value)}>
      <option value="createdAt">Date added</option><option value="applicationDate">Applied on</option>
      <option value="company">Company</option><option value="deadline">Deadline</option>
    </select>
    <select aria-label="Sort direction" value={query.sortOrder} onChange={e => change('sortOrder', e.target.value)}>
      <option value="asc">Ascending</option><option value="desc">Descending</option>
    </select>
    <button type="button" className="button" onClick={clear}>Reset</button>
  </form>
}
