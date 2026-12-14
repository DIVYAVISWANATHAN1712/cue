import { Link, Navigate, useLocation } from 'react-router-dom'
import { ArrowRight } from '@phosphor-icons/react'
import { useAuth } from '../hooks/useAuth'
import { useAction } from '../hooks/useResource'
import { Field, Password } from '../components/Fields'
import { ErrorText } from '../components/Feedback'
import PathwayArt from '../components/PathwayArt'

export default function AuthPage({ register = false }) {
  const { user, authenticate } = useAuth()
  const action = useAction()
  const { state } = useLocation()
  if (user) return <Navigate replace to={state?.from || '/dashboard'} />

  function submit(event) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    action.run(async () => {
      if (register && (fields.name.trim().length < 2 || Array.from(fields.password).length < 12)) {
        throw new Error('Enter a name of at least 2 characters and a password of at least 12 characters.')
      }
      if (new TextEncoder().encode(fields.password).length > 72) throw new Error('Password exceeds 72 bytes.')
      await authenticate(register ? 'register' : 'login', fields)
    })
  }

  return <main className="auth">
    <section>
      <div className="wordmark">cue.</div>
      <form onSubmit={submit} className="stack">
        <header><h1 className="editorial">{register ? 'Create your account' : 'Welcome back'}</h1>
          <p className="supporting mt-2">{register ? 'Organize your applications in one place.' : 'Sign in to your workspace.'}</p></header>
        {register && <Field label="Name"><input name="name" autoComplete="name" maxLength={80} required /></Field>}
        <Field label="Email address"><input name="email" autoComplete="email" type="email" maxLength={254} required /></Field>
        <Password register={register} />
        <ErrorText message={action.error} />
        <button className="button primary" disabled={action.busy}>{action.busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <ArrowRight /></button>
        <p className="text-sm text-center supporting">{register ? 'Already registered?' : 'New to Cue?'}{' '}
          <Link state={state} to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</Link></p>
      </form>
      <p className="supporting text-sm">Know your next move.</p>
    </section>
    <PathwayArt />
  </main>
}
