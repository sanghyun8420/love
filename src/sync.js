import { useEffect, useRef, useState } from 'react'

export function useCouple(notify) {
  const [db, setDb] = useState(null)
  const [issue, setIssue] = useState('')
  const [saving, setSaving] = useState(0)
  const latest = useRef(null),
    queue = useRef(Promise.resolve())
  async function request(command) {
    const prev = latest.current
    const url =
      '/api/couple' + (!command && prev?.current ? '?v=' + prev.version + '&day=' + prev.now : '')
    try {
      const response = await fetch(url, {
        method: command ? 'POST' : 'GET',
        body: command ? JSON.stringify(command) : undefined,
        headers: command
          ? { 'content-type': 'application/json', 'x-mongdol': '1' }
          : { 'x-mongdol-me': prev?.current || '' },
        cache: 'no-store',
        signal: AbortSignal.timeout(12000),
      })
      if (response.status === 204) {
        setIssue('')
        return true
      }
      const data = await response.json()
      if (!response.ok) {
        if (response.status === 401) {
          latest.current = null
          setDb({ login: true })
          setIssue('')
          return true
        } else if (response.status === 403 || !latest.current) {
          latest.current = null
          setDb(null)
          setIssue(data.error)
        } else if (command) notify(data.error)
        else setIssue(data.error)
        return false
      }
      if (command && data.earned) notify('보석하트 +' + data.earned + '개')
      if (!latest.current || latest.current.version <= data.version) {
        latest.current = data
        setDb(data)
      }
      setIssue('')
      return true
    } catch {
      if (command) notify('저장을 확인하지 못했어요. 연결 후 다시 확인해 주세요.')
      setIssue('연결을 다시 시도하고 있어요.')
      return false
    }
  }
  function send(command) {
    setSaving((n) => n + 1)
    queue.current = queue.current
      .then(() => request(command))
      .finally(() => setSaving((n) => n - 1))
    return queue.current
  }
  useEffect(() => {
    let busy = false,
      firstLoad = true
    async function sync() {
      if (document.hidden || busy || (!latest.current?.current && !firstLoad)) return
      busy = true
      if (await request()) firstLoad = false
      busy = false
    }
    sync()
    const handle = setInterval(sync, 2000)
    document.addEventListener('visibilitychange', sync)
    window.addEventListener('online', sync)
    return () => {
      clearInterval(handle)
      document.removeEventListener('visibilitychange', sync)
      window.removeEventListener('online', sync)
    }
  }, [])
  return { db, issue, saving, send }
}
