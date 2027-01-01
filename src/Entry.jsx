import React, { useState } from 'react'
import { Eye, EyeOff, UserRound } from 'lucide-react'
import { Stone, Love } from './Art'
import { startLogin } from './Install'
import { DateField, Invitation } from './Account'
import { House } from './House'
import { homeState } from './catalog'
import { today } from './model'

function EntryCard({ title, children, compact = false }) {
  return (
    <main className="app onboarding">
      <div className="entry-house">
        <House placed={homeState().placed} />
      </div>
      <section className={'card intro ' + (compact ? 'compact-intro' : '')}>
        <div className="entry-art" aria-hidden="true">
          <Stone accessory="새싹" />
          <Love />
          <Stone color="크림" accessory="꽃핀" side={1} />
        </div>
        <h1>{title}</h1>
        {children}
      </section>
    </main>
  )
}

function Password({ confirm = false, login = false }) {
  const [shown, show] = useState(false)
  return (
    <div className="password-input">
      <label>
        {confirm ? '비밀번호 확인' : '비밀번호'}
        <input
          name={confirm ? 'confirm' : 'password'}
          type={shown ? 'text' : 'password'}
          required
          minLength={8}
          maxLength={128}
          autoComplete={login ? 'current-password' : 'new-password'}
          placeholder={
            login ? '비밀번호 입력' : confirm ? '한 번 더 입력해 주세요' : '8자 이상 입력해 주세요'
          }
        />
      </label>
      <button
        type="button"
        aria-label={(confirm ? '확인용 ' : '') + '비밀번호 ' + (shown ? '숨기기' : '보기')}
        onClick={() => show(!shown)}
      >
        {shown ? <EyeOff size={19} /> : <Eye size={19} />}
      </button>
    </div>
  )
}

function Username({ value }) {
  return (
    <label>
      아이디
      <input
        name="username"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck="false"
        required
        defaultValue={value}
        pattern="[A-Za-z0-9_]{4,24}"
        title="영문, 숫자, 밑줄 4~24자"
        placeholder="영문, 숫자, 밑줄 4~24자"
        maxLength={24}
      />
    </label>
  )
}
export function Auth({ db, issue }) {
  const [step, setStep] = useState('login')
  const [profile, save] = useState({})
  const [error, warn] = useState('')
  const [busy, setBusy] = useState(false)
  function go(next) {
    warn('')
    setStep(next)
  }
  if (!db)
    return (
      <EntryCard title="우리 둘의 공간">
        <p>{issue || '우리의 공간을 열고 있어요…'}</p>
        {issue && (
          <button className="secondary" onClick={() => location.reload()}>
            다시 시도
          </button>
        )}
      </EntryCard>
    )
  const login = step === 'login',
    info = step === 'info'
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    const values = Object.fromEntries(new FormData(e.currentTarget))
    warn('')
    if (info) {
      if (!values.name.trim()) return warn('이름을 입력해 주세요.')
      save(values)
      go('password')
      return
    }
    if (!values.password.trim()) return warn('비밀번호에 공백만 사용할 수 없어요.')
    if (!login && values.confirm !== values.password) return warn('비밀번호가 서로 달라요.')
    setBusy(true)
    try {
      const r = await fetch(login ? '/api/login' : '/api/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-mongdol': '1' },
        body: JSON.stringify(login ? values : { ...profile, password: values.password }),
      })
      const data = await r.json()
      if (!r.ok) {
        if (!login && r.status === 409) setStep('info')
        warn(data.error || '입력한 정보를 확인해 주세요.')
        setBusy(false)
        return
      }
      startLogin()
      if (!login) history.replaceState(null, '', location.pathname + '#invite')
      location.reload()
    } catch {
      warn('연결을 확인한 뒤 다시 시도해 주세요.')
      setBusy(false)
    }
  }
  return (
    <EntryCard
      title={login ? '우리 둘의 공간' : info ? '내 정보 입력' : '비밀번호 설정'}
      compact={!login}
    >
      {login ? (
        <p>로그인하고 우리 돌멩이를 만나 보세요.</p>
      ) : (
        <div className="signup-progress" aria-label={info ? '1단계 내 정보' : '2단계 비밀번호'}>
          <span className="done" />
          <span className={info ? '' : 'done'} />
          <span />
        </div>
      )}
      <form key={step} onSubmit={submit}>
        {(login || info) && <Username value={login ? '' : profile.username} />}
        {info ? (
          <>
            <label>
              내 이름
              <input
                name="name"
                placeholder="짝꿍에게 보일 이름"
                defaultValue={profile.name}
                required
                maxLength={8}
              />
            </label>
            <DateField me={{ start: profile.start || '' }} />
            <details className="extra-info">
              <summary>
                추가 정보 <small>선택</small>
              </summary>
              <label>
                생일
                <input
                  type="date"
                  name="birth"
                  min="1900-01-01"
                  max={today()}
                  defaultValue={profile.birth}
                />
              </label>
              <label>
                성별
                <select name="gender" defaultValue={profile.gender || ''}>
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
                  maxLength={80}
                  defaultValue={profile.school}
                  placeholder="학교명 또는 주소"
                />
              </label>
              <label>
                집 위치
                <input
                  name="home"
                  maxLength={80}
                  defaultValue={profile.home}
                  placeholder="집 주소"
                />
              </label>
              <p>입력한 정보는 연결한 짝꿍과 공유돼요.</p>
            </details>
          </>
        ) : (
          <>
            {!login && (
              <>
                <p>{profile.name} 님의 계정에 쓸 비밀번호를 정해 주세요.</p>
                <input
                  readOnly
                  hidden
                  autoComplete="username"
                  name="username"
                  value={profile.username}
                />
              </>
            )}
            <Password login={login} />
            {!login && <Password confirm />}
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="primary">
          {busy ? '확인 중…' : login ? '로그인' : info ? '다음' : '가입하고 초대코드 받기'}
        </button>
      </form>
      {login ? (
        <button className="secondary" onClick={() => go('info')}>
          <UserRound size={17} />
          회원가입
        </button>
      ) : (
        <button className="text" disabled={busy} onClick={() => go(info ? 'login' : 'info')}>
          {info ? '로그인으로 돌아가기' : '이전 단계'}
        </button>
      )}
    </EntryCard>
  )
}

export function Welcome({ toast, ...shared }) {
  return (
    <EntryCard title="내 초대코드">
      <div className="signup-progress" aria-label="3단계 초대코드">
        <span className="done" />
        <span className="done" />
        <span className="done" />
      </div>
      <Invitation {...shared} />
      {toast && <p role="alert">{toast}</p>}
    </EntryCard>
  )
}
