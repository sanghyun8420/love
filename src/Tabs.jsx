import React, { useState, useId } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  CalendarHeart,
  Pencil,
  CircleCheck,
  CircleX,
} from 'lucide-react'
import { Stone, Love } from './Art'
import { SymbolIcon } from './Home'
import { iso, delta, displayDate, add, countdown, foods, hats, themes } from './model'

const monthOf = (date) => date.slice(0, 7) + '-01'
export function Calendar({ me, other, days, open, now }) {
  const [selected, select] = useState(now)
  const first = monthOf(selected)
  const month = new Date(first)
  const move = (n) => iso(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + n, 1)))
  const milestones = Array.from({ length: Math.max(4, Math.ceil(days / 100) + 2) }, (_, i) => ({
    date: add(me.start, (i + 1) * 100 - 1),
    label: (i + 1) * 100 + '일',
  }))
  const year = selected.slice(0, 4)
  const events = [
    ...milestones,
    { date: me.start, label: '사귄 날' },
    ...[me, other]
      .filter((p) => p?.birth)
      .map((p) => ({ date: year + p.birth.slice(4), label: p.name + ' 생일' })),
  ]
  const special = events.filter((e) => e.date === selected)
  const jump = (d) => {
    select(d)
    document.querySelector('.content').scrollTo(0, 0)
  }
  return (
    <>
      <div className="title">
        <h1>우리 달력</h1>
        <button className="text" onClick={() => open('date')}>
          <Pencil size={15} />
          사귄 날
        </button>
      </div>
      <section className="card">
        <div className="month">
          <button aria-label="이전 달" onClick={() => select(move(-1))}>
            <ChevronLeft />
          </button>
          {year}년 {month.getUTCMonth() + 1}월
          <button aria-label="다음 달" onClick={() => select(move(1))}>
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
          {displayDate(selected)} ·{' '}
          {special.map((e) => e.label).join(' / ') ||
            (selected < me.start ? '만나기 전' : delta(selected, me.start) + 1 + '일째')}
          <button className="text" onClick={() => select(now)}>
            오늘
          </button>
        </div>
      </section>
      <h3>우리의 기념일</h3>
      <div className="events">
        {milestones.map(({ date, label }) => (
          <button key={date} className="row" onClick={() => jump(date)}>
            <Love /> {label}
            <small>{displayDate(date)}</small>
            <em>{countdown(delta(date, now))}</em>
          </button>
        ))}
      </div>
    </>
  )
}

const groups = ['먹거리', '옷 · 소품', '집 꾸미기']
export function Shop({ me, change, notify, send }) {
  const [category, set] = useState(0)
  async function choose(item, i) {
    if (!category) {
      if (!(await send({ type: 'stock', item }))) return
      notify(item + ' 1개를 냉장고에 넣었어요.')
    } else {
      if (!(await change({ [category === 1 ? 'accessory' : 'theme']: item }))) return
      notify('하트 탭에 적용했어요.')
    }
  }
  return (
    <>
      <div className="title">
        <h1>몽돌 상점</h1>
      </div>
      <div className={'scene field t' + themes.indexOf(me.theme)}>
        <Stone {...me} />
      </div>
      <div className="switch">
        {groups.map((x, i) => (
          <button className={category === i ? 'active' : ''} key={x} onClick={() => set(i)}>
            {x}
          </button>
        ))}
      </div>
      <p>
        {
          [
            '간식을 눌러 냉장고에 무료로 담아 보세요.',
            '원하는 소품을 눌러 바로 입혀 보세요.',
            '두 돌멩이가 지낼 곳을 골라 보세요.',
          ][category]
        }
      </p>
      <div className="grid shop">
        {[foods, hats, themes][category].map((item, i) => {
          const active = me.accessory === item || me.theme === item
          return (
            <button
              key={item}
              className={'tile ' + (active ? 'chosen' : '')}
              onClick={() => choose(item, i)}
            >
              {category === 0 ? (
                <SymbolIcon value={item} />
              ) : category === 1 ? (
                <Stone color={me.color} accessory={item} />
              ) : (
                <div className={'sample field t' + i} />
              )}
              {item}
              {category === 0 ? (
                <small>보유 {me.foods[i]}개 ＋</small>
              ) : (
                active && <Check size={15} />
              )}
            </button>
          )
        })}
      </div>
    </>
  )
}

function Quiz({ question, number, send, saving, expanded }) {
  const { title, time, author, own, answer, submission, id } = question
  const [show, setShow] = useState(expanded)
  const [text, setText] = useState('')
  const panel = useId()
  const status = submission ? (submission.correct ? 'right' : 'wrong') : own ? 'waiting' : 'ready'
  const badge = { right: '정답', wrong: '오답', waiting: '답변 대기', ready: '풀어보기' }[status]
  async function submit(e) {
    e.preventDefault()
    if (saving || !text.trim()) return
    await send({ type: 'submitAnswer', id, text: text.trim() })
  }
  return (
    <article className={'card quiz ' + status}>
      <button
        type="button"
        className="quiz-head"
        aria-expanded={show}
        aria-controls={panel}
        onClick={() => setShow(!show)}
      >
        <span className="quiz-meta">
          <span>
            Q.{number}　{own ? '내가 낸 문제' : author + '의 문제'} ·{' '}
            {new Date(time).toLocaleDateString('ko-KR')}
          </span>
          <span className="quiz-badge">
            {submission && (submission.correct ? <CircleCheck size={15} /> : <CircleX size={15} />)}
            {badge}
          </span>
        </span>
        <span className="quiz-title">
          {title}
          <ChevronRight size={20} />
        </span>
      </button>
      <div id={panel} hidden={!show}>
        {submission ? (
          <div role="status" className="quiz-answers">
            <div className="quiz-given">
              <span>{own ? '짝꿍의 답' : '내 답'}</span>
              <strong>{submission.text}</strong>
            </div>
            <div className="quiz-key">
              <span>정답</span>
              <strong>{answer}</strong>
            </div>
          </div>
        ) : own ? (
          <div className="quiz-pending">
            <span>내가 정한 정답</span>
            <strong>{answer}</strong>
            <p>짝꿍이 답을 제출하면 두 답을 함께 볼 수 있어요.</p>
          </div>
        ) : (
          <form className="quiz-form" onSubmit={submit}>
            <label htmlFor={panel + '-answer'}>내 답</label>
            <div>
              <input
                id={panel + '-answer'}
                name="response"
                placeholder="답을 입력해 주세요"
                value={text}
                onChange={(e) => setText(e.target.value)}
                autoComplete="off"
                required
                maxLength={100}
              />
              <button className="primary compact" disabled={!!saving || !text.trim()}>
                제출하기
              </button>
            </div>
            <p>한 번 제출하면 답을 바꿀 수 없어요.</p>
          </form>
        )}
      </div>
    </article>
  )
}

export function Questions({ me, other, open, send, saving }) {
  const list = [me, other]
    .filter(Boolean)
    .flatMap((p) => p.questions.map((q) => ({ ...q, author: p.name, own: p.code === me.code })))
    .sort((a, b) => b.time - a.time)
  return (
    <>
      <div className="title">
        <h1>우리의 문제</h1>
        <button className="primary compact" onClick={() => open('question')}>
          <Plus size={17} />
          문제 만들기
        </button>
      </div>
      <h3>쌓인 문제 {list.length}개</h3>
      {!list.length && (
        <div className="card center">
          <div className="mini">
            <Stone {...me} />
          </div>
          첫 번째 문제를 만들어 보세요.
        </div>
      )}
      {list.map((question, i) => (
        <Quiz
          key={question.id}
          question={question}
          number={list.length - i}
          send={send}
          saving={saving}
          expanded={i === 0 && !question.own && !question.submission}
        />
      ))}
    </>
  )
}

export function QuestionForm({ send, saving, close, notify }) {
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        const data = new FormData(e.target)
        const title = data.get('title').trim(),
          answer = data.get('answer').trim()
        if (!title || !answer) return notify('문제와 정답을 모두 적어 주세요.')
        if (!(await send({ type: 'question', title, answer }))) return
        close()
      }}
    >
      <h2>문제 만들기</h2>
      <p>짝꿍이 답을 제출한 뒤에만 정답이 공개돼요.</p>
      <label>
        문제
        <textarea placeholder="내가 가장 좋아하는 음식은?" name="title" required maxLength="180" />
      </label>
      <label>
        정답
        <input placeholder="정답을 적어 주세요" name="answer" required maxLength="100" />
      </label>
      <button className="primary" disabled={!!saving}>
        저장하기
      </button>
    </form>
  )
}
