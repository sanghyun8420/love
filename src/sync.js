import { useEffect, useRef, useState } from 'react'

export function useCouple(notify) {
  const [db, setDb] = useState(null)
  const [issue, setIssue] = useState('')
  const [saving, setSaving] = useState(0)
  const latest = useRef(null),
    queue = useRef(Promise.resolve())
  // latest is always the server-confirmed room. Only game boards are projected,
  // never partner data, rewards or currency.
  const predicted = useRef({}),
    generation = useRef(0),
    inFlight = useRef(new Set())
  function display() {
    const data = latest.current
    if (!data) return
    const user = { ...data.users[data.current] }
    for (const [field, game] of Object.entries(predicted.current)) {
      if (game.turn > user[field].turn) user[field] = game
      else delete predicted.current[field]
    }
    setDb({ ...data, users: { ...data.users, [data.current]: user } })
  }
  async function request(command, gameMove = false) {
    const prev = latest.current
    const url =
      '/api/couple' + (!command && prev?.current ? '?v=' + prev.version + '&day=' + prev.now : '')
    try {
      const response = await fetch(url, {
        method: command ? 'POST' : 'GET',
        body: command ? JSON.stringify(command) : undefined,
        headers: command
          ? {
              'content-type': 'application/json',
              'x-mongdol': '1',
              ...(gameMove
                ? { 'x-mongdol-game': prev.current + '/' + prev.version + '/' + prev.now }
                : {}),
            }
          : { 'x-mongdol-me': prev?.current || '' },
        cache: 'no-store',
        signal: AbortSignal.timeout(12000),
      })
      if (response.status === 204) {
        setIssue('')
        return true
      }
      let data = await response.json()
      if (!response.ok) {
        if (response.status === 401) {
          latest.current = null
          predicted.current = {}
          generation.current++
          setDb({ login: true })
          setIssue('')
          return true
        } else if (!latest.current || (!command && response.status === 403)) {
          latest.current = null
          setDb(null)
          setIssue(data.error)
        } else if (command) notify(data.error)
        else setIssue(data.error)
        return false
      }
      if (data.gamePatch) {
        const { current, version, earned, gamePatch } = data
        data = {
          ...prev,
          version,
          earned,
          users: { ...prev.users, [current]: { ...prev.users[current], ...gamePatch } },
        }
      }
      if (command && data.earned) notify('보석하트 +' + data.earned + '개')
      if (!latest.current || latest.current.version <= data.version) {
        latest.current = data
        display()
      }
      setIssue('')
      return true
    } catch {
      if (command) notify('저장을 확인하지 못했어요. 연결 후 다시 확인해 주세요.')
      setIssue('연결을 다시 시도하고 있어요.')
      return false
    }
  }
  function send(command, gameMove = false) {
    const epoch = generation.current
    setSaving((n) => n + 1)
    queue.current = queue.current
      .then(async () => {
        if (!gameMove) return request(command)
        if (epoch !== generation.current || !latest.current) return false
        const saved = await request(command, true)
        if (!saved) {
          // A rejected move invalidates any subsequent local plays based on it.
          generation.current++
          predicted.current = {}
          display()
          if (latest.current) await request()
        }
        return saved
      })
      .finally(() => setSaving((n) => n - 1))
    return queue.current
  }
  function beginMove(command) {
    const field = command.type === 'melon' ? 'melon' : 'game'
    const epoch = generation.current
    const key = field + '/' + command.turn
    if (!latest.current || inFlight.current.has(key)) return null
    inFlight.current.add(key)
    send(command, true).finally(() => inFlight.current.delete(key))
    // Blocks finish immediately. The melon animation produces its snapshot
    // later, and an earlier server reply always wins over that snapshot.
    return (game) => {
      if (epoch !== generation.current || !latest.current) return false
      const confirmed = latest.current.users[latest.current.current][field]
      if (
        confirmed.turn < game.turn &&
        (!predicted.current[field] || predicted.current[field].turn < game.turn)
      ) {
        predicted.current[field] = game
        display()
      }
      return true
    }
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
  return { db, issue, saving, send, beginMove }
}
