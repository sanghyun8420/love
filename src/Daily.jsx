import React, { useState } from 'react'
import { ChevronRight, Mail, LockKeyhole, Plus } from 'lucide-react'
import { displayDate } from './model'
import { Stone } from './Art'

function Answer({ entry, me, other, send, saving }) {
  const [text, set] = useState('')
  const { mine, theirs, replied, date } = entry
  async function submit(e) {
    e.preventDefault()
    if (!text.trim() || saving) return
    if (await send({ type: 'dailyAnswer', date, text })) set('')
  }
  return (
    <>
      <h2 className="prompt">{entry.title}</h2>
      {mine ? (
        <div className="reply">
          <strong>{me.name} · 나</strong>
          {mine}
        </div>
      ) : (
        <form onSubmit={submit}>
          <textarea
            aria-label="하루 퀴즈 답변"
            placeholder="내 이야기를 적어 주세요"
            value={text}
            maxLength={500}
            required
            onChange={(e) => set(e.target.value)}
          />
          <button className="primary" disabled={!!saving || !text.trim()}>
            답변 남기기
          </button>
        </form>
      )}
      {theirs ? (
        <div className="reply partner">
          <strong>{other.name}</strong>
          {theirs}
        </div>
      ) : (
        <p className="lock">
          <LockKeyhole size={15} />
          {mine
            ? '짝꿍이 답하면 서로의 답변이 열려요.'
            : replied
              ? '짝꿍이 먼저 답했어요. 내 답을 남겨 볼까요?'
              : '둘 다 답하면 서로의 답변을 볼 수 있어요.'}
        </p>
      )}
    </>
  )
}

export function Daily(props) {
  const {
    db: { daily, now },
    other,
    open,
    me,
  } = props
  const [count, setCount] = useState(10)
  if (!other || !daily)
    return (
      <div className="card center">
        <div className="mini">
          <Stone {...me} />
        </div>
        짝꿍과 연결하면 하루에 한 가지씩
        <br />
        같은 질문에 답할 수 있어요.
        <button className="primary" onClick={() => open('pair')}>
          짝꿍 연결
        </button>
      </div>
    )
  const today = daily.entries.find((q) => q.date === now)
  const past = daily.entries.filter((q) => q.date < now).reverse()
  return (
    <>
      <article className="card letter">
        <div className="postmark">
          <Mail size={18} />
          오늘의 질문 <time>{displayDate(now)}</time>
        </div>
        {today ? (
          <Answer key={today.date} entry={today} {...props} />
        ) : (
          <p>준비된 질문을 모두 만났어요. 내일의 질문을 직접 적어 보세요.</p>
        )}
      </article>
      <div className="daily-note">한국 시간으로 밤 12시에 새 질문이 하나씩 열려요.</div>
      <button className="row queue" onClick={() => open('dailyAdd')}>
        <Plus size={19} />
        질문 추가하기 <small>다음 순서　{displayDate(daily.next)}</small>
        <ChevronRight size={16} />
      </button>
      {daily.queued.length > 0 && (
        <details className="card history">
          <summary>내가 예약한 질문 {daily.queued.length}개</summary>
          {daily.queued.map((q) => (
            <p key={q.date}>
              {displayDate(q.date)}　{q.title}
            </p>
          ))}
        </details>
      )}
      {past.length > 0 && (
        <>
          <h3>지난 질문 {past.length}개</h3>
          {past.slice(0, count).map((q) => (
            <details key={q.date} className="card history">
              <summary>
                <span>
                  {displayDate(q.date)} ·{' '}
                  {q.theirs ? '함께 답했어요' : q.mine ? '짝꿍 기다리는 중' : '답변하기'}
                </span>
                {q.title}
              </summary>
              <Answer entry={q} {...props} />
            </details>
          ))}
          {past.length > count && (
            <button className="secondary" onClick={() => setCount(count + 10)}>
              더 보기
            </button>
          )}
        </>
      )}
    </>
  )
}
export function DailyForm({ db, send, saving, close, notify }) {
  const [title, set] = useState('')
  async function submit(e) {
    e.preventDefault()
    if (saving || !title.trim()) return
    if (await send({ type: 'dailyAdd', title })) {
      close()
      notify('하루 퀴즈에 질문을 예약했어요.')
    }
  }
  return (
    <form onSubmit={submit}>
      <h2>질문 추가하기</h2>
      <p>
        다음 빈 날짜는 {displayDate(db.daily.next)}이에요. 내가 쓴 질문부터 열리고, 준비된 질문은
        하루씩 밀려요.
      </p>
      <label>
        둘에게 물어볼 질문
        <textarea
          value={title}
          onChange={(e) => set(e.target.value)}
          required
          maxLength={180}
          placeholder="우리만 아는 추억을 물어볼까요?"
        />
      </label>
      <button className="primary" disabled={!!saving || !title.trim()}>
        예약하기
      </button>
    </form>
  )
}
