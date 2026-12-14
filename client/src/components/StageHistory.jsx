import { Check } from '@phosphor-icons/react'
import { progress } from '../lib/applications'
import { deadline } from '../lib/dates'

export default function StageHistory({ item }) {
  return <section className="panel">
    <h2>Recruitment progress</h2>
    <ol className="journey">
      {progress(item).map(({ name, active, done, linked }) =>
        <li key={name} aria-current={active ? 'step' : undefined}
          className={[active ? 'active' : done ? 'done' : '', linked ? 'linked' : ''].join(' ')}>
          <span className="node">{done && <Check weight="bold" aria-hidden="true" />}</span>
          {name}{done && <span className="sr-only"> recorded earlier</span>}
        </li>)}
    </ol>
    <div className="current-stage">
      <p className="eyebrow">Current stage</p>
      <strong>{item.stage}</strong>
      {item.deadline && <p>Deadline · {deadline(item.deadline)} · {item.deadlineStatus}</p>}
    </div>
    <h2 className="mt-6">Stage history</h2>
    <ol>{item.stageHistory.map(({ previousStage, newStage, changedAt }, i) =>
      <li className="deadline-line" key={i}>
        <span>{previousStage ? previousStage + ' → ' : 'Started at '}{newStage}</span>
        <time className="supporting" dateTime={changedAt}>{deadline(changedAt)}</time>
      </li>)}</ol>
  </section>
}
