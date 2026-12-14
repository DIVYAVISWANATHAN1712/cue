import { Link } from 'react-router-dom'
import { stages } from '../lib/applications'

export default function StageDistribution({ counts, total }) {
  return <section className="panel distribution">
    <h2>Recruitment stages</h2>
    {stages.map(stage => <Link key={stage} data-stage={stage} to={'/applications?stage=' + stage}>
      <span>{stage}</span>
      <span className="track" aria-hidden="true"><i style={{ width: (total ? counts[stage] / total * 100 : 0) + '%' }} /></span>
      <strong>{counts[stage]}</strong>
    </Link>)}
  </section>
}
