import { useCallback, useEffect, useRef, useState } from 'react'

export function useResource(load, refreshKey = 0) {
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState({})
  const reload = useCallback(() => setRevision(n => n + 1), [])
  useEffect(() => {
    const controller = new AbortController()
    const finish = value => {
      if (!controller.signal.aborted) setResult({ load, revision, refreshKey, ...value })
    }
    load(controller.signal).then(data => finish({ data }), error => finish({ error }))
    return () => controller.abort()
  }, [load, revision, refreshKey])
  const ready = result.load === load && result.revision === revision && result.refreshKey === refreshKey
  return { ...(ready ? result : {}), loading: !ready, reload }
}

export function useAction() {
  const locked = useRef(false)
  const [state, setState] = useState({})
  async function run(action) {
    if (locked.current) return
    locked.current = true
    setState({ busy: true })
    try {
      await action()
      setState({})
    } catch (error) {
      setState({ error: error.message, code: error.code })
    } finally {
      locked.current = false
    }
  }
  return { ...state, run }
}
