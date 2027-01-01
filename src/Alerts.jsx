import React, { useEffect, useState } from 'react'
import { BellRing, X } from 'lucide-react'
import { Love } from './Art'

const supportsPush =
  'serviceWorker' in navigator && 'Notification' in window && 'PushManager' in window
const ios =
  /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const installFirst =
  ios && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches
const permissionHelp = ios
  ? '아이폰 설정에서 알림을 열고 몽돌의 알림을 허용한 뒤 다시 눌러 주세요.'
  : '브라우저의 사이트 설정에서 이 사이트의 알림을 허용한 뒤 다시 눌러 주세요.'

function preference(code, value) {
  try {
    const key = 'mongdol-push-' + code
    if (value) localStorage.setItem(key, value)
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
async function request(body) {
  const response = await fetch('/api/push', {
    cache: 'no-store',
    signal: AbortSignal.timeout(12000),
    ...(body && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-mongdol': '1' },
      body: JSON.stringify(body),
    }),
  })
  const data = await response.json()
  if (!response.ok) throw Error(data.error)
  return data
}
async function subscribe(reg, publicKey, old, care = false) {
  const subscription =
    old ||
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey }))
  const keys = care ? subscription.toJSON().keys : null
  if (care && !keys?.p256dh) throw Error('missing subscription')
  await request({ enabled: true, endpoint: subscription.endpoint, care: keys })
}

export function useNotifications(code, notify) {
  const [config, set] = useState(null)
  const [busy, wait] = useState(false)
  const [message, warn] = useState('')
  const [hidden, hide] = useState(false)
  const [attempt, retry] = useState(0)
  useEffect(() => {
    let active = true
    set(null)
    warn('')
    if (!code) return
    const choice = preference(code)
    hide(choice === 'later' || choice === 'off')
    if (!supportsPush || installFirst) return
    async function load() {
      const ready = navigator.serviceWorker
        .register('/sw.js', { updateViaCache: 'none' })
        .then(() => navigator.serviceWorker.ready)
      const [data, reg] = await Promise.all([request(), ready])
      const old = await reg.pushManager.getSubscription()
      if (!active) return
      let enabled = data.enabled && !!old && Notification.permission === 'granted'
      if (!enabled && choice === 'on' && old && Notification.permission === 'granted') {
        await subscribe(reg, data.publicKey, old, preference(code + '-care') === 'on')
        data.care = preference(code + '-care') === 'on'
        enabled = true
      }
      if (active) {
        if (enabled) preference(code, 'on')
        set({ ...data, reg, enabled })
      }
    }
    load().catch(() => {
      if (active) warn('알림 설정을 불러오지 못했어요. 연결을 확인해 주세요.')
    })
    return () => {
      active = false
    }
  }, [code, attempt])
  async function toggle(withCare = false) {
    if (busy) return
    if (!config) {
      retry((n) => n + 1)
      return
    }
    const enabled = withCare || !config.enabled
    const care = withCare && !config.care
    wait(true)
    warn('')
    try {
      if (
        enabled &&
        Notification.permission !== 'granted' &&
        (await Notification.requestPermission()) !== 'granted'
      ) {
        warn(permissionHelp)
        notify('알림 권한을 허용해 주세요.')
        return
      }
      const old = await config.reg.pushManager.getSubscription()
      if (enabled) await subscribe(config.reg, config.publicKey, old, care)
      else {
        await request({ enabled: false })
        if (old) await old.unsubscribe().catch(() => {})
      }
      preference(code, enabled ? 'on' : 'off')
      hide(true)
      preference(code + '-care', care ? 'on' : 'off')
      set({ ...config, enabled, care })
      notify(
        withCare
          ? care
            ? '돌봄 알림을 켰어요.'
            : '돌봄 알림을 껐어요.'
          : enabled
            ? '이 기기에서 소환 알림을 켰어요.'
            : '이 기기에서 알림을 껐어요.',
      )
    } catch {
      warn('알림을 설정하지 못했어요. 기기 권한과 인터넷 연결을 확인해 주세요.')
      notify('알림 설정에서 다시 시도해 주세요.')
    } finally {
      wait(false)
    }
  }
  function dismiss() {
    hide(true)
    preference(code, 'later')
  }
  const help = installFirst
    ? 'Safari에서 홈 화면에 추가하고, 홈 화면의 몽돌 아이콘으로 열어 주세요.'
    : !supportsPush
      ? '이 브라우저는 기기 알림을 지원하지 않아요. 앱 안에서 소환을 확인할 수 있어요.'
      : Notification.permission === 'denied'
        ? permissionHelp
        : message
  return {
    busy,
    care: !!config?.care,
    enabled: !!config?.enabled,
    ready: !!config,
    hidden,
    help,
    toggle,
    dismiss,
  }
}

export function QuickAlerts({ push, open }) {
  if (push.hidden || push.enabled || (!push.ready && !push.help)) return null
  return (
    <div className="quick-alerts">
      <button disabled={push.busy} onClick={() => (push.help ? open('alerts') : push.toggle())}>
        <BellRing size={16} />
        {push.busy ? '설정 중…' : push.help ? '소환 알림 설정' : '소환 알림 켜기'}
      </button>
      <button disabled={push.busy} onClick={push.dismiss} aria-label="알림 설정 안내 닫기">
        <X size={16} />
      </button>
    </div>
  )
}

export function Alerts({ me, push, open }) {
  return (
    <>
      <h2>알림</h2>
      {installFirst ? (
        <button className="secondary" onClick={() => open('install')}>
          홈 화면에 추가하는 방법
        </button>
      ) : (
        supportsPush && (
          <button
            className="secondary"
            onClick={() => push.toggle()}
            disabled={push.busy || (!push.ready && !push.help)}
          >
            <BellRing size={18} />
            {push.busy
              ? '설정 중…'
              : !push.ready
                ? push.help
                  ? '다시 시도'
                  : '알림 설정 확인 중…'
                : push.enabled
                  ? push.care
                    ? '기기 알림 모두 끄기'
                    : '소환 알림 끄기'
                  : '소환 알림 켜기'}
          </button>
        )
      )}
      <p role="status">
        {push.help ||
          (push.enabled
            ? '앱이 닫혀 있어도 이 기기에서 소환 알림을 받아요.'
            : '짝꿍이 소환할 때 이 기기로 알림을 받아 보세요.')}
      </p>
      {push.ready && (
        <>
          <button className="secondary" disabled={push.busy} onClick={() => push.toggle(true)}>
            {push.care
              ? '돌봄 알림 끄기'
              : push.enabled
                ? '돌봄 알림 켜기'
                : '소환 · 돌봄 알림 함께 켜기'}
          </button>
          <p>
            짝꿍 돌멩이의 배고픔이나 더러움이 66% 이상이면 오전 8시부터 밤 10시 전까지 하루 한 번
            알려줘요. 한국 시간 기준이에요.
          </p>
        </>
      )}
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
