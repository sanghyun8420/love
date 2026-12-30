import React, { useState } from 'react'
import {
  Heart,
  Copy,
  Check,
  ChevronRight,
  Smartphone,
  BellRing,
  UserRound,
  HeartHandshake,
  CalendarHeart,
} from 'lucide-react'
import { stones, Stone } from './Art'
import { today, displayDate } from './model'

export function Invitation({ me, send, saving, close }) {
  const [copied, mark] = useState(false)
  const [error, warn] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(me.code)
      mark(true)
      setTimeout(() => mark(false), 1800)
    } catch {
      warn('초대코드를 길게 눌러 복사해 주세요.')
    }
  }
  async function submit(e) {
    e.preventDefault()
    if (saving) return
    const code = e.target.code.value.trim().toUpperCase()
    if (code === me.code) return warn('내 초대코드예요. 짝꿍의 코드를 입력해 주세요.')
    warn('')
    if (await send({ type: 'connect', code })) close()
  }
  return (
    <div className="invitation">
      <p>
        이 코드를 짝꿍에게만 알려 주세요.
        <br />둘 중 한 명만 상대방 코드를 입력하면 돼요.
      </p>
      <button className="secondary code" onClick={copy} aria-label="내 초대코드 복사">
        <span>{me.code}</span>
        {copied ? <Check size={20} /> : <Copy size={20} />}
      </button>
      {copied && <p role="status">복사했어요!</p>}
      <form onSubmit={submit}>
        <label>
          짝꿍의 초대코드
          <input
            name="code"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck="false"
            required
            minLength={6}
            maxLength={6}
            placeholder="6자리 코드 입력"
            onChange={() => warn('')}
          />
        </label>
        <p className="pair-hint">
          연결하면 서로의 프로필과 문제가 공유되고, 코드 주인이 정한 사귄 날이 적용돼요.
        </p>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={!!saving}>
          <Heart size={17} />
          연결하기
        </button>
      </form>
      <button className="text" onClick={close}>
        나중에 연결하기
      </button>
    </div>
  )
}

export function Settings({ me, other, open, push }) {
  return (
    <>
      <h2>설정</h2>
      <div className="events">
        {[
          [UserRound, '내 정보와 돌멩이', 'profile', me.name],
          [HeartHandshake, '커플 연결', 'pair', other?.name || '미연결'],
          [CalendarHeart, '사귄 날', 'date', displayDate(me.start)],
          [BellRing, '알림 설정', 'alerts', push.enabled ? '켜짐' : '꺼짐'],
          [Smartphone, '홈 화면에 추가', 'install'],
        ].map(([Icon, label, path, hint]) => (
          <button key={path} className="row" onClick={() => open(path)}>
            <Icon size={21} />
            {label}
            <small>{hint}</small>
            <ChevronRight size={17} />
          </button>
        ))}
      </div>
      <p>
        우리 기록은 연결된 두 사람만 볼 수 있어요. 두 화면을 열어두면 변경 내용이 자동으로 반영돼요.
      </p>
      <button
        className="text"
        onClick={async () => {
          try {
            const r = await fetch('/api/logout', { method: 'POST', headers: { 'x-mongdol': '1' } })
            if (!r.ok) throw new Error()
            location.reload()
          } catch {
            window.alert('로그아웃하지 못했어요. 연결을 확인해 주세요.')
          }
        }}
      >
        로그아웃
      </button>
    </>
  )
}

export function Pair({ me, other, open, send, saving, close }) {
  if (!other)
    return (
      <>
        <h2>내 초대코드</h2>
        <Invitation me={me} send={send} saving={saving} close={close} />
      </>
    )
  return (
    <>
      <h2>우리 둘</h2>
      <div className="summary">
        {me.name}
        <span>♥</span>
        {other.name}
      </div>
      <p>{other.name} 님과 연결되어 있어요.</p>
      {[
        ['생일', other.birth],
        ['학교', other.school],
        ['집', other.home],
      ]
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <p key={label}>
            {label}　{value}
          </p>
        ))}
      <button className="primary" onClick={() => open('profile')}>
        내 정보와 돌멩이 설정
      </button>
    </>
  )
}

export function DateField({ me }) {
  return (
    <label>
      사귄 날
      <input
        name="start"
        type="date"
        defaultValue={me.start}
        max={today()}
        min="1900-01-01"
        required
      />
    </label>
  )
}

export function Profile({ me, change, close, notify, saving }) {
  const [color, setColor] = useState(me.color)
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        const data = Object.fromEntries(new FormData(e.target))
        if (!data.pet.trim()) return notify('돌멩이 이름을 적어 주세요.')
        if (!data.name.trim()) return notify('이름을 입력해 주세요.')
        if (e.target.start.value === e.target.start.defaultValue) delete data.start
        if (!(await change({ ...data, color }))) return
        close()
        notify('내 정보를 저장했어요.')
      }}
    >
      <h2>{me.name}의 정보</h2>
      <p>입력한 정보는 연결된 짝꿍과 공유돼요. 학교와 집은 선택 사항이에요.</p>
      <div className="swatches">
        {stones.map((c) => (
          <button
            type="button"
            className={'tile ' + (color === c ? 'chosen' : '')}
            onClick={() => setColor(c)}
            key={c}
          >
            <Stone color={c} accessory={me.accessory} />
            {c}
          </button>
        ))}
      </div>
      <label>
        내 이름
        <input name="name" required maxLength="8" defaultValue={me.name} />
      </label>
      <label>
        돌멩이 이름
        <input name="pet" required maxLength="6" defaultValue={me.pet} />
      </label>
      <DateField me={me} />
      <div className="fields">
        <label>
          생일
          <input name="birth" type="date" defaultValue={me.birth} max={today()} />
        </label>
        <label>
          성별
          <select name="gender" defaultValue={me.gender}>
            <option value="">선택 안 함</option>
            <option>여성</option>
            <option>남성</option>
            <option>기타</option>
          </select>
        </label>
        <label>
          학교 위치
          <input
            name="school"
            placeholder="학교명 또는 주소"
            maxLength="80"
            defaultValue={me.school}
          />
        </label>
        <label>
          집 위치
          <input name="home" placeholder="집 주소" maxLength="80" defaultValue={me.home} />
        </label>
      </div>
      <button className="primary" disabled={!!saving}>
        저장하기
      </button>
    </form>
  )
}
