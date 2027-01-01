import React, { useState, useRef, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Heart,
  CalendarDays,
  Gamepad2,
  Store,
  MessageCircleQuestionMark,
  Settings as Gear,
  Bell,
  Copy,
  X,
} from 'lucide-react'
import { Jewel, Love } from './Art'
import { Home, Status, Care, Gems, StoneInfo, StoneColor } from './Home'
import { Calendar, EventForm } from './Calendar'
import { Alerts, QuickAlerts, useNotifications } from './Alerts'
import { previousView, useUpdates } from './updates'
import { DailyForm } from './Daily'
import { Shop, Preview } from './Tabs'
import { Questions, QuestionForm } from './Questions'
import { CareRoom } from './Rooms'
import { Games } from './Games'
import { Install, InstallOffer } from './Install'
import { Settings, Pair, Profile, DateField } from './Account'
import { delta } from './model'
import { Workout, Pat } from './Play'
import '@fontsource/jua'
import '@fontsource-variable/nunito'
import 'pretendard/dist/web/variable/pretendardvariable.css'
import './style.css'
import './garden.css'
import './rooms.css'
import './questions.css'
import './presence.css'
import './living.css'
import './interior.css'
import { roomLook } from './Interior'

import { Auth, Welcome } from './Entry'
import { useCouple } from './sync'
const tabs = [
  [Heart, '하트'],
  [CalendarDays, '달력'],
  [Store, '상점'],
  [MessageCircleQuestionMark, '문제'],
  [Gamepad2, '게임'],
]

function Sheet({ close, children, toast }) {
  const ref = useRef()
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label="몽돌"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="sheet">
        <button className="close" aria-label="닫기" onClick={close}>
          <X size={21} />
        </button>
        {children}
      </div>
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </dialog>
  )
}

function App() {
  const { db, issue, saving, send, beginMove } = useCouple(notify)
  const [page, setPage] = useState('')
  const [welcome, setWelcome] = useState(() => location.hash === '#invite')
  useEffect(() => {
    if (welcome) history.replaceState(null, '', location.pathname)
  }, [welcome])
  const [view] = useState(previousView)
  const [tab, setTab] = useState(view.tab)
  const [draft, setDraft] = useState(null)
  const [dailyMode, showDaily] = useState(view.dailyMode)
  const [toast, setToast] = useState('')
  const [action, animate] = useState(null)
  const timer = useRef(),
    effect = useRef()
  function notify(s) {
    clearTimeout(timer.current)
    setToast(s)
    timer.current = setTimeout(() => setToast(''), 2200)
  }
  const push = useNotifications(db?.current, notify)
  useUpdates({
    busy: !!saving || push.busy || page === 'bath1' || page === 'feed1',
    tab,
    dailyMode,
  })
  const lastSummon = useRef()
  useEffect(() => {
    if (!db?.current) return
    const me = db.users[db.current]
    const key = me.summoned?.key || ''
    if (
      key &&
      key !== lastSummon.current &&
      me.unread &&
      !me.summoned.seen &&
      (lastSummon.current !== undefined || Date.now() - me.summoned.time < 300000)
    ) {
      notify((me.summoned.message || db.users[me.partner].name + ' 님이 소환했어요!') + ' 💌')
    }
    lastSummon.current = key
  }, [db])
  const lastEvent = useRef()
  useEffect(() => {
    if (!db?.current) return
    const e = db.event
    if (
      lastEvent.current !== undefined &&
      e &&
      e.key !== lastEvent.current &&
      Math.abs(Date.now() - e.time) < 15000
    ) {
      clearTimeout(effect.current)
      animate({ ...e, target: e.target === db.current ? 0 : 1 })
      effect.current = setTimeout(() => animate(null), 2300)
    }
    lastEvent.current = e?.key || null
  }, [db])
  if (!db?.current) return <Auth db={db} issue={issue} />
  const me = db.users[db.current],
    other = db.users[me.partner]
  const now = db.now
  const days = delta(now, me.start) + 1
  function change(patch) {
    return send({ type: 'edit', patch })
  }
  function open(next, details) {
    if (['schedule', 'question', 'poll', 'preview'].includes(next)) setDraft(details ?? null)
    if (next === 'alerts') change({ unread: false })
    setPage(next)
  }
  const close = () => open('')
  const go = (n, daily = false) => {
    showDaily(daily)
    setToast('')
    animate(null)
    setTab(n)
    close()
  }
  const side = Number(page.endsWith('1'))
  const person = side ? other : me

  async function copy() {
    try {
      await navigator.clipboard.writeText(me.code)
      notify('초대코드를 복사했어요.')
    } catch {
      notify('내 코드  ' + me.code)
    }
  }
  const shared = {
    me,
    other,
    db,
    send,
    saving,
    person,
    open,
    close,
    change,
    notify,
    side,
    go,
    copy,
    days,
    now,
    dailyMode,
    push,
    showDaily,
    draft,
  }
  if (welcome && !other)
    return <Welcome {...shared} toast={toast} close={() => setWelcome(false)} />
  if (other && (page === 'feed1' || page === 'bath1'))
    return <CareRoom {...shared} bath={page === 'bath1'} toast={toast} />
  function modal() {
    if (page.startsWith('pat')) return <Pat {...shared} />
    if (page === 'workout') return <Workout {...shared} />
    if (page.startsWith('info')) return <StoneInfo {...shared} />
    if (page.startsWith('care')) return <Care {...shared} />
    switch (page) {
      case 'preview':
        return <Preview {...shared} />
      case 'schedule':
        return <EventForm {...shared} />
      case 'gems':
        return <Gems {...shared} />
      case 'color':
        return <StoneColor {...shared} />
      case 'dailyAdd':
        return <DailyForm {...shared} />
      case 'status':
        return <Status {...shared} />
      case 'poll':
        return <QuestionForm {...shared} poll />
      case 'question':
        return <QuestionForm {...shared} />
      case 'settings':
        return <Settings {...shared} />
      case 'pair':
        return <Pair {...shared} />
      case 'install':
        return <Install close={close} />
      case 'profile':
        return <Profile {...shared} />
      case 'date':
        return (
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (await change({ start: e.target.start.value })) close()
            }}
          >
            <h2>우리의 시작</h2>
            <p>사귀기 시작한 날부터 1일로 계산해요.</p>
            <DateField me={me} />
            <button className="primary">저장하기</button>
          </form>
        )
      case 'alerts':
        return <Alerts {...shared} />
      default:
        return null
    }
  }
  return (
    <div
      className={'app ' + (tab ? 'inner' : 'living')}
      {...(tab ? {} : roomLook(db.house.placed, 'living'))}
    >
      <InstallOffer />
      {tab !== 0 && <div className="inside-wall" />}
      <header>
        <button
          className="startmark"
          aria-label={'D+' + days + ' 기념일 달력 열기'}
          onClick={() => go(1)}
        >
          <Love />
          D+{days}
        </button>
        {other ? (
          <button
            className="linked"
            onClick={() => open('gems')}
            aria-label={'보석하트 ' + me.gems + '개'}
          >
            <Jewel />
            {me.gems}
          </button>
        ) : (
          <div className="codepill">
            <button onClick={() => open('pair')}>
              초대코드 <b>{me.code}</b>
            </button>
            <button aria-label="초대코드 복사" onClick={copy}>
              <Copy size={16} />
            </button>
          </div>
        )}
        <button
          className={'round ' + (me.unread ? 'dot' : '')}
          aria-label="알림"
          onClick={() => open('alerts')}
        >
          <Bell />
        </button>
        <button className="round" aria-label="설정" onClick={() => open('settings')}>
          <Gear />
        </button>
      </header>
      {issue && (
        <div className="offline" role="status">
          {issue}
        </div>
      )}
      {tab ? (
        <main className="content" key={tab}>
          <div className="wrap">
            {tab === 1 ? (
              <Calendar {...shared} />
            ) : tab === 2 ? (
              <Shop {...shared} />
            ) : tab === 4 ? (
              <Games {...shared} beginMove={beginMove} />
            ) : (
              <Questions {...shared} />
            )}
          </div>
        </main>
      ) : (
        <Home {...shared} action={action} />
      )}
      {!tab && other && <QuickAlerts push={push} open={open} />}
      <nav aria-label="하단 메뉴">
        {tabs.map(([Icon, label], i) => (
          <button key={label} aria-current={tab === i ? 'page' : undefined} onClick={() => go(i)}>
            <Icon fill={i === 0 && tab === 0 ? 'currentColor' : 'none'} />
            {label}
          </button>
        ))}
      </nav>
      {page ? (
        <Sheet close={close} toast={toast} key={page}>
          {modal()}
        </Sheet>
      ) : (
        toast && (
          <div
            key={tab === 4 ? me.gems : 0}
            role="status"
            className={tab === 4 && toast.startsWith('보석하트 +') ? 'toast game-prize' : 'toast'}
          >
            {toast}
          </div>
        )
      )}
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
