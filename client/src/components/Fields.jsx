import { Eye, EyeSlash } from '@phosphor-icons/react'
import { useId, useState } from 'react'

export function Field({ label, hint, children }) {
  return <label className="field"><span>{label}</span>{children}
    {hint && <small>{hint}</small>}</label>
}

export function Password({ register }) {
  const [show, setShow] = useState(false)
  const id = useId()
  return <div className="field">
    <label htmlFor={id}>Password</label>
    <div className="password">
      <input id={id} name="password" type={show ? 'text' : 'password'} required
        autoComplete={register ? 'new-password' : 'current-password'} />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? <EyeSlash /> : <Eye />}
      </button>
    </div>
    {register && <small>At least 12 characters, up to 72 bytes.</small>}
  </div>
}
