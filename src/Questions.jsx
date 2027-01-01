import React, { useId, useState } from 'react'
import { Plus, ChevronRight, Pencil, Trash2, Check, CircleCheck, CircleX, Vote } from 'lucide-react'
import { Stone } from './Art'
import { Daily } from './Daily'

const kinds = { essay: '서술형', choice: '선택지', ox: 'OX 퀴즈' }
const answerName = (q) => (q.options ? '정답' : '모범 답안')
function flip(ids, index, single) {
  return single ? [index] : ids.includes(index) ? ids.filter((i) => i !== index) : [...ids, index]
}
function Quiz({ question: q, number, send, saving, expanded, open }) {
  const { title, time, author, own, answer, submission, id } = q
  const [show, setShow] = useState(expanded)
  const [text, setText] = useState('')
  const [ids, setIds] = useState([])
  const panel = useId()
  const status = submission ? (submission.correct ? 'right' : 'wrong') : own ? 'waiting' : 'ready'
  const badge = { right: '맞혔어요', wrong: '아쉬워요', waiting: '답변 대기', ready: '풀어보기' }[
    status
  ]
  async function submit(e) {
    e.preventDefault()
    if (saving || (q.options ? !ids.length : !text.trim())) return
    await send({ type: 'submitAnswer', id, revision: q.revision, text: text.trim(), ids })
  }
  return (
    <article className={'card quiz ' + status}>
      <button
        className="quiz-head"
        aria-expanded={show}
        aria-controls={panel}
        onClick={() => setShow(!show)}
      >
        <span className="quiz-meta">
          <span>
            Q.{number}　{own ? '내가 낸 문제' : author + '의 문제'} · {kinds[q.kind] || '추억'}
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
        <small className="quiz-date">{new Date(time).toLocaleDateString('ko-KR')}</small>
        {q.options && (own || submission) && (
          <div className="answer-list">
            {q.options.map((option, i) => (
              <div key={i} className={q.correctIds.includes(i) ? 'picked' : ''}>
                {i + 1}. {option}
                {q.correctIds.includes(i) && <Check size={16} />}
              </div>
            ))}
          </div>
        )}
        {submission ? (
          <div role="status" className="quiz-answers">
            <div className="quiz-given">
              <span>{own ? '짝꿍의 답' : '내 답'}</span>
              <strong>{submission.text}</strong>
            </div>
            <div className="quiz-key">
              <span>{answerName(q)}</span>
              <strong>{answer}</strong>
            </div>
          </div>
        ) : own ? (
          <div className="quiz-pending">
            <span>내가 정한 {answerName(q)}</span>
            <strong>{answer}</strong>
            <p>짝꿍이 답을 제출하면 두 답을 함께 볼 수 있어요.</p>
          </div>
        ) : (
          <form
            className={q.options ? 'quiz-pick' : 'quiz-form'}
            onSubmit={submit}
            data-editing={ids.length ? 'true' : undefined}
          >
            {q.options ? (
              <>
                <p>
                  {q.kind === 'ox' ? 'O와 X 중 하나를 고르세요.' : '맞는 보기를 모두 골라 주세요.'}
                </p>
                <div className={'answer-list ' + q.kind}>
                  {q.options.map((label, i) => (
                    <button
                      type="button"
                      key={i}
                      aria-pressed={ids.includes(i)}
                      onClick={() => setIds(flip(ids, i, q.kind === 'ox'))}
                    >
                      {q.kind === 'choice' && (
                        <i aria-hidden="true">{ids.includes(i) ? <Check size={15} /> : i + 1}</i>
                      )}
                      {label}
                    </button>
                  ))}
                </div>
                <button className="primary" disabled={!!saving || !ids.length}>
                  제출하기
                </button>
              </>
            ) : (
              <>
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
                    maxLength={q.kind ? 300 : 100}
                  />
                  <button className="primary compact" disabled={!!saving || !text.trim()}>
                    제출하기
                  </button>
                </div>
              </>
            )}
            <p>한 번 제출하면 답을 바꿀 수 없어요.</p>
          </form>
        )}
        {q.alternatives?.length > 0 && <p>함께 인정하는 답　{q.alternatives.join(' · ')}</p>}
        {own && q.kind && (
          <button className="secondary" onClick={() => open('question', q)}>
            <Pencil size={17} />
            {submission ? '수정해서 다시 내기' : '문제 수정'}
          </button>
        )}
      </div>
    </article>
  )
}

function Polls({ db, me, other, send, saving, open }) {
  return (
    <>
      <div className="title">
        <h1>둘만의 투표</h1>
        <button className="primary compact" onClick={() => open(other ? 'poll' : 'pair')}>
          <Plus size={17} />
          투표 만들기
        </button>
      </div>
      {!db.polls.length && (
        <div className="card poll-empty">
          <Vote size={38} />
          <h3>같이 정해 볼까요?</h3>
          <p>주말 데이트 장소나 저녁 메뉴를 올리고 둘이 한 표씩 골라요.</p>
        </div>
      )}
      {db.polls.map((p) => {
        const voted = Object.hasOwn(p.votes, me.code)
        return (
          <article className="card poll" key={p.id}>
            <small>
              {db.users[p.author].name}의 투표 · {Object.keys(p.votes).length}/2명 참여
            </small>
            <h3>{p.title}</h3>
            {p.options.map((label, i) => {
              const voters = [me, other].filter((u) => p.votes[u.code] === i)
              return (
                <button
                  key={i}
                  disabled={!!saving || voted}
                  aria-pressed={p.votes[me.code] === i}
                  onClick={() => send({ type: 'vote', id: p.id, choice: i })}
                >
                  <i style={{ width: voters.length * 50 + '%' }} />
                  <span>
                    {label}
                    <small>{voters.map((u) => u.name).join(' · ')}</small>
                  </span>
                  <b>{voters.length}표</b>
                </button>
              )
            })}
            <p>
              {voted
                ? '투표를 마쳤어요. 내 선택은 확정됐어요.'
                : '한 번 투표하면 선택을 바꿀 수 없어요.'}
            </p>
          </article>
        )
      })}
    </>
  )
}

export function Questions(props) {
  const { me, other, open, dailyMode, showDaily } = props
  const list = [me, other]
    .filter(Boolean)
    .flatMap((p) => p.questions.map((q) => ({ ...q, author: p.name, own: p.code === me.code })))
    .sort((a, b) => b.time - a.time)
  return (
    <>
      <div className="switch quiz-switch">
        {[
          [false, '우리 문제'],
          [true, '하루 퀴즈'],
          ['poll', '투표'],
        ].map(([key, label]) => (
          <button
            key={label}
            className={dailyMode === key ? 'active' : ''}
            onClick={() => showDaily(key)}
          >
            {label}
          </button>
        ))}
      </div>
      {dailyMode === 'poll' ? (
        <Polls {...props} />
      ) : dailyMode ? (
        <Daily {...props} />
      ) : (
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
          {list.map((q, i) => (
            <Quiz
              key={q.id + '-' + q.revision}
              {...props}
              question={q}
              number={list.length - i}
              expanded={i === 0 && !q.own && !q.submission}
            />
          ))}
        </>
      )}
    </>
  )
}

function Fields({ values, set, ids, select }) {
  const correct = !!select
  function remove(i) {
    set(values.filter((_, n) => n !== i))
    if (correct) select(ids.filter((n) => n !== i).map((n) => (n > i ? n - 1 : n)))
  }
  return (
    <>
      {values.map((value, i) => (
        <div className="option-field" key={i}>
          {correct && (
            <button
              type="button"
              aria-label={'보기 ' + (i + 1) + ' 정답 지정'}
              aria-pressed={ids.includes(i)}
              onClick={() => select(flip(ids, i, false))}
            >
              {ids.includes(i) ? <Check size={18} /> : i + 1}
            </button>
          )}
          <input
            aria-label={'보기 ' + (i + 1)}
            required
            placeholder={'보기 ' + (i + 1)}
            maxLength={60}
            value={value}
            onChange={(e) => set(values.map((v, n) => (n === i ? e.target.value : v)))}
          />
          {values.length > 2 && (
            <button
              type="button"
              aria-label={'보기 ' + (i + 1) + ' 삭제'}
              onClick={() => remove(i)}
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      ))}
      {values.length < 10 && (
        <button type="button" className="secondary" onClick={() => set([...values, ''])}>
          <Plus size={17} />
          보기 추가
        </button>
      )}
    </>
  )
}

export function QuestionForm({ send, saving, close, notify, draft, poll = false }) {
  const editing = draft && !draft.submission
  const [kind, setKind] = useState(draft?.kind || 'essay')
  const [options, setOptions] = useState(draft?.kind === 'choice' ? draft.options : ['', ''])
  const [ids, setIds] = useState(draft?.kind === 'choice' ? draft.correctIds : [])
  const [ox, setOx] = useState(draft?.kind === 'ox' ? draft.correctIds : [])
  const [answers, setAnswers] = useState(draft?.alternatives || [])
  const [answer, setAnswer] = useState(draft?.kind === 'essay' ? draft.answer : '')
  async function submit(e) {
    e.preventDefault()
    const title = e.currentTarget.elements.title.value.trim()
    if (!title || saving) return
    const selected = kind === 'ox' ? ox : ids
    if (!poll && kind !== 'essay' && !selected.length) return notify('정답을 선택해 주세요.')
    if ((kind === 'choice' || poll) && options.some((s) => !s.trim()))
      return notify('빈 보기를 채워 주세요.')
    const command = poll
      ? { type: 'poll', title, options }
      : {
          type: editing ? 'revise' : 'question',
          id: draft?.id,
          revision: draft?.revision,
          kind,
          title,
          options,
          correctIds: selected,
          answer,
          alternatives: answers.map((a) => a.trim()).filter(Boolean),
        }
    if (await send(command)) close()
  }
  return (
    <form className="composer" onSubmit={submit}>
      <h2>
        {poll
          ? '투표 만들기'
          : editing
            ? '문제 수정'
            : draft
              ? '수정해서 다시 내기'
              : '문제 만들기'}
      </h2>
      {!poll && (
        <div className="switch">
          {Object.entries(kinds).map(([id, label]) => (
            <button
              type="button"
              key={id}
              className={kind === id ? 'active' : ''}
              onClick={() => setKind(id)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {draft?.submission && <p>기존 문제와 답변은 추억으로 남겨 두고 새 문제를 만들어요.</p>}
      <label>
        {poll ? '투표 주제' : '문제'}
        <textarea
          name="title"
          defaultValue={draft?.title}
          required
          maxLength={poll ? 120 : 180}
          placeholder={poll ? '우리 주말에 뭐 할까?' : '짝꿍에게 묻고 싶은 건?'}
        />
      </label>
      {poll || kind === 'choice' ? (
        <>
          <p>
            {poll
              ? '한 사람에 한 표씩, 투표한 뒤에는 바꿀 수 없어요.'
              : '정답인 보기의 왼쪽 번호를 눌러 주세요. 여러 개를 선택할 수 있어요.'}
          </p>
          <Fields values={options} set={setOptions} ids={ids} select={poll ? null : setIds} />
        </>
      ) : kind === 'ox' ? (
        <>
          <h3>정답 선택</h3>
          <div className="answer-list ox">
            {['O', 'X'].map((v, i) => (
              <button
                aria-pressed={ox.includes(i)}
                key={v}
                type="button"
                onClick={() => setOx([i])}
              >
                {v}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <label>
            모범 답안
            <input
              name="answer"
              placeholder="모범 답안을 적어 주세요"
              required
              maxLength={300}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
            />
          </label>
          {answers.map((a, i) => (
            <div className="option-field" key={i}>
              <input
                aria-label={'인정 답안 ' + (i + 1)}
                placeholder="같은 뜻으로 인정할 답"
                maxLength={100}
                value={a}
                onChange={(e) => setAnswers(answers.map((v, n) => (n === i ? e.target.value : v)))}
              />
              <button
                type="button"
                aria-label="인정 답안 삭제"
                onClick={() => setAnswers(answers.filter((_, n) => n !== i))}
              >
                <Trash2 size={17} />
              </button>
            </div>
          ))}
          {answers.length < 4 && (
            <button
              type="button"
              className="secondary"
              onClick={() => setAnswers([...answers, ''])}
            >
              <Plus size={17} />
              인정 답안 추가
            </button>
          )}
        </>
      )}
      <button className="primary" disabled={!!saving}>
        {poll ? '투표 올리기' : '저장하기'}
      </button>
    </form>
  )
}
