import React, { useState } from 'react'
import {
  ChevronRight,
  Copy,
  Smartphone,
  UserRound,
  HeartHandshake,
  CalendarHeart,
} from 'lucide-react'
import { stones, Stone } from './Art'
import { today, displayDate } from './model'

import { startLogin } from './Install'

export function Settings({ me, other, open }) {
  return (
    <>
      <h2>설정</h2>
      <div className="events">
        {[
          [UserRound, '내 정보와 돌멩이', 'profile', me.name],
          [HeartHandshake, '커플 연결', 'pair', other?.name || '미연결'],
          [CalendarHeart, '사귄 날', 'date', displayDate(me.start)],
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
        초대받은 두 계정에서만 이용할 수 있어요. 두 화면을 열어두면 변경 내용이 자동으로 반영돼요.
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

function Login() {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  async function login(e) {
    e.preventDefault()
    setBusy(true)
    const key = e.target.elements.entry.value.trim()
    try {
      const r = await fetch('/api/login', {
        method: 'POST',
        headers: { 'x-mongdol': '1' },
        body: key,
      })
      if (r.ok) {
        startLogin()
        location.reload()
        return
      }
      setMessage('개인 키를 다시 확인해 주세요.')
    } catch {
      setMessage('연결을 확인해 주세요.')
    }
    setBusy(false)
  }
  return (
    <form onSubmit={login}>
      <p>두 사람에게 각각 발급된 개인 키로 로그인해 주세요.</p>
      <label>
        내 개인 키
        <input
          name="entry"
          type="password"
          autoComplete="current-password"
          placeholder="32자리 개인 키 붙여넣기"
          required
        />
      </label>
      {message && <p role="alert">{message}</p>}
      <button className="primary" disabled={busy}>
        {busy ? '확인 중…' : '로그인'}
      </button>
    </form>
  )
}

export function Auth({ db, issue, send, saving, toast }) {
  const joining = db?.join === 'partner'
  function submit(e) {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.target))
    send({ type: 'join', ...values, code: values.code?.trim().toUpperCase() })
  }
  return (
    <main className="app onboarding">
      <div className="field landscape" />
      <div className="card intro">
        <div className="mini">
          <Stone accessory="새싹" />
        </div>
        <h1>{!db || db.login ? '우리 둘의 공간' : joining ? '짝꿍과 연결하기' : '우리의 시작'}</h1>
        {db?.login ? (
          <Login />
        ) : db ? (
          <form onSubmit={submit}>
            <p>
              {joining
                ? '먼저 가입한 짝꿍의 화면에 보이는 코드를 입력해 주세요.'
                : '처음 사귄 날을 알려 주세요. 다음 화면에서 짝꿍에게 줄 코드가 생겨요.'}
            </p>
            <label>
              내 이름
              <input required name="name" maxLength="8" placeholder="짝꿍에게 보일 이름" />
            </label>
            {joining ? (
              <label>
                짝꿍의 코드
                <input
                  required
                  name="code"
                  maxLength="6"
                  minLength="6"
                  placeholder="영문과 숫자 6자리"
                  autoCapitalize="characters"
                />
              </label>
            ) : (
              <DateField me={{ start: '' }} />
            )}
            <button className="primary" disabled={!!saving}>
              {saving ? '저장 중…' : joining ? '연결하기' : '시작하기'}
            </button>
          </form>
        ) : (
          <>
            <p>{issue || '우리의 공간을 열고 있어요…'}</p>
            {issue && (
              <button className="secondary" onClick={() => location.reload()}>
                다시 시도
              </button>
            )}
          </>
        )}
        {toast && <p role="status">{toast}</p>}
      </div>
    </main>
  )
}

export function Pair({ me, other, copy, open }) {
  return (
    <>
      <h2>{other ? '우리 둘' : '짝꿍 연결'}</h2>
      {other ? (
        <>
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
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <p key={k}>
                {k}　{v}
              </p>
            ))}
        </>
      ) : (
        <p>이 사이트에 초대받은 짝꿍이 자기 계정으로 접속한 뒤 아래 코드를 입력하면 연결돼요.</p>
      )}
      <h3>내 코드</h3>
      <button className="secondary code" onClick={copy}>
        {me.code}
        <Copy size={19} />
      </button>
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
