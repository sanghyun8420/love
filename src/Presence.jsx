import React, { useEffect, useRef, useState } from 'react'
import { MapPin, LocateFixed, Utensils, Droplets } from 'lucide-react'
import { needs } from './model'

import { lookupRoads } from './streetMap'
import { roadName } from './road'

export function LocationField({ value, set, busy, wait }) {
  const [choices, show] = useState([])
  const [error, warn] = useState('')
  const controller = useRef(null)
  useEffect(() => () => controller.current?.abort(), [])
  async function locate() {
    if (busy) return
    warn('')
    show([])
    if (!navigator.geolocation) return warn('도로명을 직접 적어 주세요.')
    const abort = new AbortController()
    controller.current = abort
    wait(true)
    try {
      const { coords } = await new Promise((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 20000,
        }),
      )
      if (abort.signal.aborted) return
      const names = await lookupRoads(
        coords,
        AbortSignal.any([abort.signal, AbortSignal.timeout(10000)]),
      )
      if (abort.signal.aborted) return
      if (!names.length) return warn('주변 도로를 찾지 못했어요. 도로명을 직접 적어 주세요.')
      show(names)
      set(names[0])
    } catch (e) {
      if (!abort.signal.aborted)
        warn(
          e.code === 1
            ? '위치 권한이 꺼져 있어요. 도로명을 직접 적어 주세요.'
            : '지금 위치를 찾지 못했어요. 도로명을 직접 적어 주세요.',
        )
    } finally {
      if (!abort.signal.aborted) wait(false)
    }
  }
  return (
    <section className="location-field">
      <h3>
        <span>
          <MapPin size={17} />
          대략적인 위치
        </span>
        <button type="button" className="text" disabled={busy} onClick={locate}>
          <LocateFixed size={16} />
          {busy ? '찾는 중…' : '도로명 찾기'}
        </button>
      </h3>
      <input
        aria-label="공유할 도로명"
        value={value}
        onChange={(e) => {
          set(e.target.value)
          warn('')
        }}
        autoComplete="off"
        placeholder="예) 세종대로"
        maxLength={30}
        disabled={busy}
      />
      {choices.length > 0 && (
        <div className="street-suggestions">
          {choices.map((n) => (
            <button
              type="button"
              key={n}
              aria-pressed={n === roadName(value)}
              onClick={() => set(n)}
            >
              {n}
            </button>
          ))}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <p>건물번호를 빼고 도로명만 적어 주세요. 완료를 누르면 짝꿍에게 공유돼요.</p>
      {value && (
        <button
          type="button"
          className="text"
          disabled={busy}
          onClick={() => {
            set('')
            show([])
            warn('')
          }}
        >
          위치 지우기
        </button>
      )}
      <details className="map-credit">
        <summary>도로명 찾기는 주변 지도만 불러와요</summary>
        <p>
          찾기를 누르면 기기에서 한 번만 위치를 확인해요. 지도 서비스에는 약 2km 너비의 지도 구역을
          요청하고, 정확한 좌표는 기기에서만 사용해요. 가까운 도로가 다르면 직접 고쳐 주세요.
        </p>
        <p>
          <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">
            OpenFreeMap
          </a>{' '}
          ·{' '}
          <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">
            © OpenMapTiles
          </a>{' '}
          ·{' '}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            © OpenStreetMap
          </a>
        </p>
      </details>
    </section>
  )
}

export function Meters({ person }) {
  const [now, set] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => set(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [])
  const stats = needs(person, now)
  return (
    <span className="care-bars">
      {[
        [Utensils, '배고픔', stats.hunger],
        [Droplets, '더러움', stats.dirt],
      ].map(([Icon, label, value]) => (
        <span className={value >= 66 ? 'high' : ''} key={label} title={label + ' ' + value + '%'}>
          <Icon size={12} />
          {label}{' '}
          <i>
            <b style={{ width: value + '%' }} />
          </i>
          <em>{value}%</em>
        </span>
      ))}
    </span>
  )
}
