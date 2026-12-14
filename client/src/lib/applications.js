export const stages = ['Applied', 'Assessment', 'Interview', 'Offer', 'Rejected']
export const types = ['Internship', 'Full-time']
export const sorts = ['createdAt', 'applicationDate', 'deadline', 'company']
export const alerts = ['upcoming', 'overdue', 'none']

export function filters(params) {
  const query = { page: 1, limit: 10, sortBy: 'createdAt', sortOrder: 'desc' }
  const search = params.get('search')?.trim().slice(0, 100)
  if (search) query.search = search
  for (const [key, choices] of Object.entries({
    stage: stages, employmentType: types, deadlineStatus: alerts, sortBy: sorts, sortOrder: ['asc', 'desc'],
  })) {
    if (choices.includes(params.get(key))) query[key] = params.get(key)
  }
  const page = Number(params.get('page'))
  if (Number.isInteger(page) && page > 0 && page <= 10000) query.page = page
  return query
}

export function progress({ stage, stageHistory }) {
  const path = stages.slice(0, 4)
  if (stage === 'Rejected') {
    const previous = stageHistory.at(-1)?.previousStage
    const end = path.indexOf(previous)
    path.splice(end < 0 ? 0 : end + 1)
    path.push(stage)
  }
  const current = path.indexOf(stage)
  // Use the latest entries up to the current position. Reverse corrections
  // never turn the stage we moved back from into a completed step.
  return path.map((name, i) => {
    const entry = stageHistory.findLast(step => step.newStage === name)
    const done = i < current && Boolean(entry)
    return { name, done, active: name === stage,
      linked: i > 0 && i <= current && entry?.previousStage === path[i - 1] &&
        stageHistory.some(step => step.newStage === path[i - 1]) }
  })
}
