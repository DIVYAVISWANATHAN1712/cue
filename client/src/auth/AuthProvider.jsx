import { useEffect, useState } from 'react'
import { AuthContext } from '../hooks/useAuth'
import { api } from '../api/client'

export default function AuthProvider({ children }) {
  const [user, setUser] = useState()
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.onExpire(() => setUser(null))
    async function initialize() {
      try {
        const data = await api.get('/auth/me').catch(error => {
          if (error.code === 'UNAUTHENTICATED') return { user: null }
          throw error
        })
        if (!active) return
        api.session(data.user)
        await api.refresh()
        if (active) setUser(data.user)
      } catch (error) {
        if (active) setError(error.message)
      }
    }
    initialize()
    return () => { active = false; api.onExpire(null) }
  }, [])

  async function authenticate(mode, fields) {
    const data = await api.write('post', '/auth/' + mode, fields)
    api.session(data.user, data.csrfToken)
    setUser(data.user)
  }

  async function logout() {
    await api.write('post', '/auth/logout')
    api.session(null)
    setUser(null)
    await api.refresh().catch(() => {}) // The next write can acquire an anonymous token.
  }

  if (error) return <main className="p-8" role="alert">{error} <button className="button" onClick={() => location.reload()}>Reload</button></main>
  if (user === undefined) return <p className="p-8" role="status">Opening Cue…</p>
  return <AuthContext.Provider value={{ user, authenticate, logout }}>{children}</AuthContext.Provider>
}
