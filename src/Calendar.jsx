import React, { useState } from 'react'
import {
  CalendarHeart,
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Cake,
  CalendarDays,
} from 'lucide-react'
import { Love } from './Art'
import { add, iso, delta, displayDate, countdown, anniversary, annualDate, specials } from './model'

function calendarItems({ me, other, db, now }, year) {
  const edited = new Set(db.calendar.map((e) => e.id))
  const end = Math.max(+now.slice(0, 4) + 2, year)
  const years = Math.max(0, end - Number(me.start.slice(0, 4)))
  const days = Math.max(10, Math.ceil(delta(end + '-12-31', me.start) / 100))
  const ids = [
    ...specials.map((n) => 'day-' + n),
    ...Array.from({ length: days }, (_, i) => 'day-' + 100 * (i + 1)),
    ...Array.from({ length: Math.min(200, years) }, (_, i) => 'year-' + (i + 1)),
  ]
  const items = ids
    .filter((id) => !edited.has(id))
    .map((id) => anniversary(me.start, id))
    .filter(Boolean)
  const yearsToShow = new Set([year, +now.slice(0, 4), +now.slice(0, 4) + 1])
  for (const event of db.calendar) {
    if (event.hidden) continue
    if (!event.annual) items.push({ ...event, custom: true })
    else
      for (const y of yearsToShow) {
        const date = annualDate(event.date, y)
        if (date >= event.date) items.push({ ...event, custom: true, date, original: event.date })
      }
  }
  for (const p of [me, other])
    if (p?.birth) {
      for (const y of yearsToShow) {
        const date = annualDate(p.birth, y)
        if (date >= p.birth)
          items.push({ id: 'birth-' + p.code, date, title: p.name + ' 생일', birthday: true })
      }
    }
  return items.sort(
    (a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || ''),
  )
}

export function Calendar(props) {
  const { now, other, open, me } = props
  const [selected, select] = useState(now)
  const first = selected.slice(0, 7) + '-01'
  const month = new Date(first)
  const year = month.getUTCFullYear()
  const move = (n) => iso(new Date(Date.UTC(year, month.getUTCMonth() + n, 1)))
  const events = calendarItems(props, year)
  const special = events.filter((e) => e.date === selected)
  const jump = (d) => {
    select(d)
    document.querySelector('.content').scrollTo(0, 0)
  }
  function edit(event) {
    if (!other) return open('pair')
    open('schedule', { ...event, date: event.original || event.date, onSave: jump })
  }
  const upcoming = events
    .filter((e) => e.date >= now)
    .filter((e, i, arr) => arr.findIndex((item) => item.id === e.id) === i)
  const list = (entries) => (
    <div className="events agenda">
      {entries.map((e) => (
        <button className="row" key={e.id + e.date} onClick={() => jump(e.date)}>
          {e.birthday ? <Cake /> : e.custom ? <CalendarDays /> : <Love />}
          <span>
            {e.title}
            <small>
              {displayDate(e.date)} {e.time}
            </small>
          </span>
          <em>{countdown(delta(e.date, now))}</em>
        </button>
      ))}
    </div>
  )
  return (
    <>
      <div className="title">
        <h1>우리 달력</h1>
        <button className="primary compact" onClick={() => edit({ date: selected })}>
          <Plus size={17} />
          일정 추가
        </button>
      </div>
      <section className="card date-card">
        <div className="month">
          <button
            aria-label="이전 달"
            disabled={first === '1900-01-01'}
            onClick={() => select(move(-1))}
          >
            <ChevronLeft />
          </button>
          {year}년 {month.getUTCMonth() + 1}월
          <button
            aria-label="다음 달"
            disabled={first === '2200-12-01'}
            onClick={() => select(move(1))}
          >
            <ChevronRight />
          </button>
        </div>
        <div className="dates">
          {[...'일월화수목금토'].map((d) => (
            <b key={d}>{d}</b>
          ))}
          {Array.from({ length: month.getUTCDay() }, (_, i) => (
            <span key={i} />
          ))}
          {Array.from({ length: delta(move(1), first) }, (_, i) => {
            const date = add(first, i)
            return (
              <button
                key={date}
                aria-pressed={selected === date}
                className={(date === selected ? 'selected ' : '') + (date === now ? 'today' : '')}
                onClick={() => select(date)}
              >
                {i + 1}
                {events.some((e) => e.date === date) && <Love />}
              </button>
            )
          })}
        </div>
        <div className="dateinfo">
          <CalendarHeart size={19} />
          {displayDate(selected)}
          <button className="text" onClick={() => jump(now)}>
            오늘
          </button>
        </div>
        {special.length ? (
          special.map((e) => (
            <button
              key={e.id}
              className="agenda-entry"
              disabled={e.birthday && e.id !== 'birth-' + me.code}
              onClick={() => (e.birthday ? open('profile') : edit(e))}
            >
              <span>
                {e.time} {e.title}
                {e.memo && <small>{e.memo}</small>}
                {e.annual && <small>매년 반복</small>}
              </span>
              {(!e.birthday || e.id === 'birth-' + me.code) && <Pencil size={16} />}
            </button>
          ))
        ) : (
          <button className="add-hint" onClick={() => edit({ date: selected })}>
            <Plus size={16} />이 날에 일정 남기기
          </button>
        )}
      </section>
      {upcoming.some((e) => e.custom || e.birthday) && (
        <>
          <h3>다가오는 일정</h3>
          {list(upcoming.filter((e) => e.custom || e.birthday).slice(0, 8))}
        </>
      )}
      <h3>우리의 기념일</h3>
      {list(upcoming.filter((e) => !e.custom && !e.birthday).slice(0, 16))}
    </>
  )
}

export function EventForm({ draft, send, saving, close, notify }) {
  const [confirm, ask] = useState(false)
  async function save(e) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget))
    if (!f.title.trim()) return notify('일정 이름을 적어 주세요.')
    if (
      await send({
        type: 'saveEvent',
        id: draft.id,
        revision: draft.revision,
        ...f,
        annual: !!f.annual,
      })
    ) {
      draft.onSave(f.date)
      close()
      notify('우리 달력에 저장했어요.')
    }
  }
  async function remove() {
    if (!confirm) return ask(true)
    if (await send({ type: 'removeEvent', id: draft.id, revision: draft.revision })) close()
  }
  return (
    <form onSubmit={save}>
      <h2>{draft.id ? '일정 편집' : '일정 추가'}</h2>
      <p>두 사람 모두 이 일정을 보고 수정할 수 있어요.</p>
      <label>
        일정 이름
        <input
          name="title"
          required
          maxLength={60}
          defaultValue={draft.title}
          placeholder="영화 데이트, 친구 생일"
        />
      </label>
      <div className="fields">
        <label>
          날짜
          <input
            name="date"
            type="date"
            min="1900-01-01"
            max="2200-12-31"
            required
            defaultValue={draft.date}
          />
        </label>
        <label>
          시간 (선택)
          <input name="time" type="time" defaultValue={draft.time} />
        </label>
      </div>
      <label className="repeat">
        <input type="checkbox" name="annual" defaultChecked={draft.annual} />
        매년 반복
      </label>
      <label>
        메모
        <textarea
          name="memo"
          maxLength={240}
          defaultValue={draft.memo}
          placeholder="약속 장소나 챙길 것"
        />
      </label>
      <button className="primary" disabled={!!saving}>
        저장하기
      </button>
      {draft.id && (
        <button className="text remove" type="button" disabled={!!saving} onClick={remove}>
          {confirm ? '한 번 더 누르면 둘의 달력에서 삭제돼요' : '일정 삭제'}
        </button>
      )}
    </form>
  )
}
