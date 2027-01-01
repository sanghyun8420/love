import { useEffect, useRef } from 'react'

const tag = 'meta[name="mongdol-release"]'
const version = document.querySelector(tag)?.content
const restoreKey = 'mongdol-view-on-update'

export function previousView() {
  try {
    const saved = sessionStorage.getItem(restoreKey)
    sessionStorage.removeItem(restoreKey)
    if (saved) {
      const view = JSON.parse(saved)
      if (view.release === version && [0, 1, 2, 3, 4].includes(view.tab)) return view
    }
  } catch {
    /* The app can still update when session storage is unavailable. */
  }
  return { tab: 0, dailyMode: false }
}

function editing() {
  if (document.querySelector('dialog[open], .signup-progress,[data-editing=true]')) return true
  if (document.activeElement?.matches('input,textarea,select,[contenteditable]')) return true
  return Array.from(document.querySelectorAll('textarea,input')).some((field) => !!field.value)
}

export function useUpdates({ busy, tab, dailyMode }) {
  const state = useRef()
  state.current = { busy, tab, dailyMode }
  useEffect(() => {
    if (!version) return
    let alive = true,
      checking = false,
      pending = '',
      reloading = false
    function refresh() {
      if (
        !pending ||
        reloading ||
        document.hidden ||
        state.current.busy ||
        editing() ||
        !navigator.onLine
      )
        return
      try {
        sessionStorage.setItem(
          restoreKey,
          JSON.stringify({
            release: pending,
            tab: state.current.tab,
            dailyMode: state.current.dailyMode,
          }),
        )
      } catch {}
      reloading = true
      location.reload()
    }
    async function check() {
      if (document.hidden || checking || reloading || !navigator.onLine) return
      checking = true
      try {
        const response = await fetch('/', { cache: 'no-store', signal: AbortSignal.timeout(10000) })
        if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) return
        const html = await response.text()
        if (!alive) return
        const revision = new DOMParser()
          .parseFromString(html, 'text/html')
          .querySelector(tag)?.content
        if (!revision || revision === version) {
          pending = ''
          return
        }
        pending = revision
        refresh()
      } catch {
        /* Keep the current page until the server is reachable again. */
      } finally {
        checking = false
      }
    }
    // Recheck when returning from a suspended home screen app as well as on the timer.
    const poll = setInterval(check, 30000)
    const resume = setInterval(refresh, 1000)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('online', check)
    window.addEventListener('pageshow', check)
    return () => {
      alive = false
      clearInterval(poll)
      clearInterval(resume)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('online', check)
      window.removeEventListener('pageshow', check)
    }
  }, [])
}
