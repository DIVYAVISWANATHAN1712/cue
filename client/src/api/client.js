import axios from 'axios'

export function createClient(send = axios.create({ baseURL: '/api', timeout: 15000 })) {
  let token, pending, owner, expired
  let generation = 0

  function session(user, csrfToken) {
    generation++
    pending = undefined
    owner = user?.id
    token = csrfToken
  }

  function expire() {
    session(null)
    expired?.()
  }

  async function request(config) {
    const version = generation
    try {
      const { data } = await send(config)
      if (!data?.success) throw new Error()
      return data.data
    } catch (cause) {
      const status = cause.response?.status
      const error = cause.response?.data?.error
      if (version === generation && owner && status === 401 && error?.code === 'UNAUTHENTICATED') expire()
      const message = status && status < 500 && error?.message
        ? error.message : 'Request failed. Check your connection and refresh before trying again.'
      throw Object.assign(new Error(message), { code: error?.code, status })
    }
  }

  const get = (url, params, signal) => request({ method: 'get', url, params, signal })

  function refresh() {
    const version = generation
    const expected = owner
    token = undefined
    pending ??= get('/auth/csrf').then(async data => {
      // A failed identity check must leave no usable token for the next write.
      if (version !== generation) return
      if (expected && (await get('/auth/me')).user.id !== expected) {
        if (version === generation) expire()
        throw new Error('Session changed. Please sign in again.')
      }
      if (version === generation) token = data.csrfToken
    }).finally(() => {
      if (version === generation) pending = undefined
    })
    return pending
  }

  async function write(method, url, data) {
    const version = generation
    const changed = () => new Error('Session changed. Please sign in again.')
    const submit = () => {
      if (version !== generation) throw changed()
      return request({ method, url, data, headers: { 'X-CSRF-Token': token } })
    }
    if (!token) await refresh()
    try {
      return await submit()
    } catch (error) {
      if (version !== generation || error.status !== 403 || error.code !== 'CSRF_TOKEN_INVALID') throw error
      await refresh()
      return submit()
    }
  }
  return { get, write, session, refresh, onExpire: fn => { expired = fn } }
}

export const api = createClient()
