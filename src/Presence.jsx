import React, { useEffect, useState } from 'react'
import { MapPin, LocateFixed, Utensils, Droplets } from 'lucide-react'
import { needs } from './model'

// Nearest city centre, computed on device. No coordinates leave this component.
const centres = [
  ['서울', 37.566, 126.978],
  ['인천', 37.45, 126.7],
  ['수원', 37.26, 127.03],
  ['성남', 37.42, 127.13],
  ['고양', 37.66, 126.83],
  ['용인', 37.24, 127.18],
  ['남양주', 37.64, 127.21],
  ['부천', 37.5, 126.77],
  ['안양', 37.39, 126.95],
  ['의정부', 37.74, 127.04],
  ['김포', 37.61, 126.72],
  ['파주', 37.76, 126.78],
  ['안산', 37.32, 126.83],
  ['평택', 36.99, 127.11],
  ['화성', 37.2, 126.83],
  ['오산', 37.15, 127.08],
  ['시흥', 37.38, 126.8],
  ['하남', 37.54, 127.21],
  ['구리', 37.59, 127.13],
  ['춘천', 37.88, 127.73],
  ['원주', 37.34, 127.92],
  ['강릉', 37.75, 128.88],
  ['속초', 38.2, 128.59],
  ['동해', 37.52, 129.11],
  ['대전', 36.35, 127.38],
  ['세종', 36.48, 127.29],
  ['천안', 36.81, 127.15],
  ['아산', 36.79, 127.0],
  ['청주', 36.64, 127.49],
  ['충주', 36.99, 127.93],
  ['서산', 36.78, 126.45],
  ['공주', 36.45, 127.12],
  ['광주', 35.16, 126.85],
  ['전주', 35.82, 127.14],
  ['익산', 35.95, 126.96],
  ['군산', 35.97, 126.74],
  ['목포', 34.81, 126.39],
  ['여수', 34.76, 127.66],
  ['순천', 34.95, 127.49],
  ['부산', 35.18, 129.08],
  ['울산', 35.54, 129.31],
  ['대구', 35.87, 128.6],
  ['창원', 35.23, 128.68],
  ['김해', 35.23, 128.89],
  ['양산', 35.34, 129.04],
  ['포항', 36.02, 129.34],
  ['경주', 35.86, 129.22],
  ['진주', 35.18, 128.11],
  ['구미', 36.12, 128.34],
  ['안동', 36.57, 128.73],
  ['제주', 33.5, 126.53],
  ['서귀포', 33.25, 126.56],
]
export function LocationField({ value, set, notify }) {
  const [busy, wait] = useState(false)
  function locate() {
    if (!navigator.geolocation) return notify('직접 지역을 입력해 주세요.')
    wait(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        wait(false)
        const city = centres
          .map(([name, lat, lon]) => [
            name,
            Math.hypot(111 * (coords.latitude - lat), 88 * (coords.longitude - lon)),
          ])
          .sort((a, b) => a[1] - b[1])[0]
        if (city[1] > 25) return notify('가까운 도시를 찾지 못했어요. 지역을 입력해 주세요.')
        set(city[0] + ' 근처')
      },
      () => {
        wait(false)
        notify('위치를 확인하지 못했어요. 지역을 직접 적어 주세요.')
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    )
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
          {busy ? '확인 중…' : '한 번 찾기'}
        </button>
      </h3>
      <input
        aria-label="공유할 지역"
        value={value}
        onChange={(e) => set(e.target.value)}
        placeholder="예) 수원 근처"
        maxLength={20}
        disabled={busy}
      />
      <p>완료를 누르면 입력한 지역만 공유해요. 비워 두면 공유가 해제돼요.</p>
      {value && (
        <button type="button" className="text" onClick={() => set('')}>
          지역 지우기
        </button>
      )}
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
