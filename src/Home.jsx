import React from 'react'
import { ChevronRight, Pencil, Plus } from 'lucide-react'
import { Stone, Love, Book, Smile } from './Art'
import { activities, moods, foods } from './model'

export const symbols = {
  '보고 싶어': '💌',
  설레: '💗',
  피곤해: '🥱',
  속상해: '🥺',
  화났어: '😤',
  '학원에 있어': '🏫',
  '외출 중': '👟',
  바빠: '⏳',
  '쉬는 중': '🍵',
  '자는 중': '💤',
  딸기: '🍓',
  주먹밥: '🍙',
  푸딩: '🍮',
  사과: '🍎',
  도넛: '🍩',
  피자: '🍕',
}
export function SymbolIcon({ value }) {
  if (value === '공부 중') return <Book />
  if (value === '기분 좋아') return <Smile />
  return <span aria-hidden="true">{symbols[value]}</span>
}

export function Home({ me, other, days, open, action, go }) {
  const milestone = Math.ceil(days / 100) * 100
  return (
    <main className="home">
      <button className="together" onClick={() => go(1)} aria-label="기념일 달력 열기">
        <div className="couple">
          {me.name}
          <Love />
          {other?.name || '짝꿍'}
        </div>
        <div className="day">
          <strong className={days > 9999 ? 'long' : ''}>{days}</strong>일째
        </div>
        <div className="since">
          {milestone === days
            ? '오늘은 우리의 기념일!'
            : milestone + '일까지 ' + (milestone - days) + '일'}{' '}
          <ChevronRight size={16} />
        </div>
      </button>
      <div className="pets">
        {other && (
          <div className="floating">
            <Love />
          </div>
        )}
        {[me, other].map((person, i) => {
          if (!person)
            return (
              <button className="connect" key={i} onClick={() => open('pair')}>
                <Plus />
                짝꿍 연결
              </button>
            )
          const effect = action?.target === i && action
          const status = person.activity || person.mood
          return (
            <div className={'pet p' + i} key={i}>
              <button className="bubble" onClick={() => open(i ? 'care1' : 'status')}>
                <SymbolIcon value={status} />
                {status}
                {!i && <Pencil size={14} />}
              </button>
              <button
                className="body"
                aria-label={person.pet + ' 돌보기'}
                onClick={() => open('care' + i)}
              >
                <div className="shadow" />
                <div className={effect ? 'bounce' : ''}>
                  <Stone {...person} side={i} happy={!!effect} />
                </div>
                {effect && (
                  <div className={'effect ' + effect.kind} key={effect.key}>
                    {effect.kind === 'pat'
                      ? '🫳🏻'
                      : effect.kind === 'wash'
                        ? '🫧'
                        : symbols[effect.kind]}
                    <Love />
                    <Love />
                  </div>
                )}
                <div className="name">
                  {person.pet}
                  {!i && <small>나</small>}
                </div>
              </button>
            </div>
          )
        })}
      </div>
    </main>
  )
}

export function Status({ me, change, close }) {
  return (
    <>
      <h2>내 상태</h2>
      <p>활동을 선택하면 기분 대신 말풍선에 보여요.</p>
      {[
        ['지금 기분', moods, 'mood'],
        ['지금 하는 일', activities, 'activity'],
      ].map(([title, list, key]) => (
        <section key={key}>
          <h3>
            {title}
            {key === 'activity' && (
              <button className="text" onClick={() => change({ activity: '' })}>
                활동 해제
              </button>
            )}
          </h3>
          <div className="grid">
            {list.map((value) => (
              <button
                key={value}
                className={'tile ' + (me[key] === value ? 'chosen' : '')}
                onClick={() => change({ [key]: value === me.activity ? '' : value })}
              >
                <SymbolIcon value={value} />
                {value}
              </button>
            ))}
          </div>
        </section>
      ))}
      <button className="primary" onClick={close}>
        완료
      </button>
    </>
  )
}

export function Care({ person, side, open, play }) {
  return (
    <>
      <div className="mini">
        <Stone {...person} side={side} />
      </div>
      <h2 className="center">{person.pet}</h2>
      <div className="summary">
        {[person.mood, person.activity].filter(Boolean).map((s) => (
          <span key={s}>
            <SymbolIcon value={s} />
            {s}
          </span>
        ))}
      </div>
      <div className="grid">
        <button className="tile" onClick={() => play('pat')}>
          <span>🫳🏻</span>쓰다듬기
        </button>
        <button className="tile" onClick={() => open('bath' + side)}>
          <span>🫧</span>샤워
        </button>
        <button className="tile" onClick={() => open('feed' + side)}>
          <span>🍚</span>밥 먹이기
        </button>
      </div>
      {!side && (
        <button className="primary" onClick={() => open('status')}>
          내 상태 바꾸기
        </button>
      )}
    </>
  )
}

export function Bath({ person, side, play }) {
  return (
    <>
      <h2>욕실</h2>
      <div className="bath">
        <span>🚿</span>
        <Stone {...person} side={side} />
        <span>🫧</span>
        <span>🫧</span>
      </div>
      <button className="primary" onClick={() => play('wash')}>
        깨끗하게 씻기기
      </button>
    </>
  )
}

export function Fridge({ me, person, play, go }) {
  return (
    <>
      <h2>냉장고</h2>
      <p>{person.pet}에게 줄 간식을 골라 보세요.</p>
      <div className="grid">
        {foods.map((f, i) => (
          <button className="tile" key={f} disabled={!me.foods[i]} onClick={() => play(f)}>
            <SymbolIcon value={f} />
            {f} · {me.foods[i]}개
          </button>
        ))}
      </div>
      <button className="primary" onClick={() => go(2)}>
        상점에서 채우기
      </button>
    </>
  )
}
