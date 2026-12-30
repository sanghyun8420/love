import React, { useEffect, useState } from 'react'
import { BellRing } from 'lucide-react'
import { Love } from './Art'

export function Alerts({ me }) {
  const [config, set] = useState(null)
  const [busy, wait] = useState(false)
  const [message, warn] = useState('')
  useEffect(() => {
    let mounted = true
    async function load() {
      if (!('serviceWorker' in navigator && 'Notification' in window && 'PushManager' in window))
        return warn(
          '휴대폰 알림은 지원하는 브라우저에서 켤 수 있어요. 아이폰에서는 홈 화면에 추가한 뒤 앱을 열어 주세요.',
        )
      const registration = await navigator.serviceWorker.register('/sw.js')
      const r = await fetch('/api/push')
      if (!r.ok) throw Error()
      const data = await r.json()
      const sub = await registration.pushManager.getSubscription()
      if (mounted)
        set({ ...data, enabled: data.enabled && !!sub && Notification.permission === 'granted' })
    }
    load().catch(() =>
      warn('기기 알림 설정을 불러오지 못했어요. 앱 안에서는 알림을 받을 수 있어요.'),
    )
    return () => {
      mounted = false
    }
  }, [])
  async function toggle() {
    wait(true)
    warn('')
    try {
      const enabled = !config.enabled
      if (enabled && (await Notification.requestPermission()) !== 'granted')
        return warn('기기 또는 브라우저 설정에서 이 사이트의 알림을 허용해 주세요.')
      const reg = await navigator.serviceWorker.ready
      const old = await reg.pushManager.getSubscription()
      const sub = enabled
        ? old ||
          (await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: config.publicKey,
          }))
        : null
      const r = await fetch('/api/push', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-mongdol': '1' },
        body: JSON.stringify({ enabled, endpoint: sub?.endpoint }),
      })
      const data = await r.json()
      if (!r.ok) return warn(data.error)
      if (!enabled && old) await old.unsubscribe()
      set({ ...config, enabled })
    } catch {
      warn('기기 알림을 설정하지 못했어요. 알림 권한과 인터넷 연결을 확인해 주세요.')
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <h2>알림</h2>
      {config && (
        <button className="secondary" onClick={toggle} disabled={busy}>
          <BellRing size={18} />
          소환 알림 {config.enabled ? '끄기' : '켜기'}
        </button>
      )}
      <p>
        {message ||
          '이 기기에서 소환 알림을 켜면 앱이 닫혀 있어도 받을 수 있어요. 다시 로그인하면 알림을 다시 켜 주세요.'}
      </p>
      {me.notices.length ? (
        me.notices.map((n) => (
          <p className="row" key={n}>
            <Love />
            {n}
          </p>
        ))
      ) : (
        <p>아직 알림이 없어요.</p>
      )}
    </>
  )
}
