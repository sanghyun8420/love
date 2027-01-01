import React, { useState } from 'react'
import {
  ChevronRight,
  Pencil,
  MapPin,
  Plus,
  Mail,
  MailCheck,
  BellRing,
  Palette,
  Search,
  Heart,
  Footprints,
} from 'lucide-react'
import { LocationField, Meters } from './Presence'
import { placeLabel, roadName } from './road'
import { House } from './House'
import { Dish } from './Dishes'
import { Stone, Love, Book, Smile, Jewel, stones } from './Art'
import { activities, activityLimit, moods, rewardRules, displayDate } from './model'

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
  '게임 중': '🎮',
  '밥 먹는 중': '🍚',
  기타: '✏️',
  딸기: '🍓',
  주먹밥: '🍙',
  푸딩: '🍮',
  사과: '🍎',
  도넛: '🍩',
  피자: '🍕',
  엽떡: '🌶️',
  불고기: '🥩',
  비빔밥: '🥗',
  돈까스: '🍛',
  김밥: '🍙',
  라면: '🍜',
  초밥: '🍣',
  치킨: '🍗',
  햄버거: '🍔',
  만두: '🥟',
  김치찌개: '🍲',
  아이스크림: '🍦',
}
export function SymbolIcon({ value }) {
  if (['엽떡', '불고기', '비빔밥', '돈까스'].includes(value)) return <Dish name={value} />
  if (value === '공부 중') return <Book />
  if (value === '기분 좋아') return <Smile />
  return <span aria-hidden="true">{Object.hasOwn(symbols, value) ? symbols[value] : '💬'}</span>
}

export function Home({ me, other, db, open, action, go }) {
  const daily = db.daily?.entries.find((q) => q.date === db.now)
  return (
    <main className="home">
      <div className="together">
        <div className="couple">
          <span>{me.name}</span>
          <Love />
          <span>{other?.name || '짝꿍'}</span>
        </div>
        {other && (
          <button className="home-letter" onClick={() => go(3, true)} aria-label="하루 퀴즈 열기">
            <span>{daily?.mine ? <MailCheck size={22} /> : <Mail size={22} />}</span>
            <div>
              <b>하루 퀴즈</b>
              <small>
                {!daily
                  ? '지난 질문 돌아보기'
                  : daily.theirs
                    ? '둘의 답변 보기'
                    : daily.mine
                      ? '짝꿍의 답변을 기다려요'
                      : daily.replied
                        ? '짝꿍이 먼저 답했어요'
                        : '오늘의 질문이 도착했어요'}
              </small>
            </div>
            <ChevronRight size={18} />
          </button>
        )}
        {!other && (
          <button className="home-letter" onClick={() => open('pair')}>
            <Heart size={18} />
            초대코드로 연결하기
            <ChevronRight size={16} />
          </button>
        )}
      </div>
      <div className="activity-row">
        {[me, other].map((person, i) => {
          if (!person) return null
          const status = person.activity || (i ? '활동 미설정' : '활동 설정')
          return (
            <div key={person.code} className={'status-side p' + i}>
              <button
                className={
                  'bubble ' +
                  (person.message || person.place ? ' presence ' : '') +
                  (person.activity && !activities.includes(status) ? 'custom-bubble' : '')
                }
                title={status}
                aria-label={[person.pet, status, person.message, person.place]
                  .filter(Boolean)
                  .join(' · ')}
                onClick={() => open(i ? 'care1' : 'status')}
              >
                <span className="active-line">
                  {person.activity && <SymbolIcon value={status} />}
                  <span className="activity-text">{status}</span>
                  {!i && <Pencil size={14} />}
                </span>
                {person.message && <small className="say">{person.message}</small>}
                {person.place && (
                  <small className="where">
                    <MapPin size={12} />
                    <span>{person.place}</span>
                  </small>
                )}
              </button>
            </div>
          )
        })}
      </div>
      <House placed={db.house.placed} />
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
          return (
            <div className={'pet p' + i} key={i}>
              <button
                className="body"
                aria-label={person.pet + ' 돌보기'}
                onClick={() => open('care' + i)}
              >
                <div className="shadow" />
                <div className={effect ? 'bounce' : ''}>
                  <Stone {...person} showNeeds side={i} happy={!!effect} />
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
                  <span>
                    {person.pet}
                    {!i && <small>나</small>}
                  </span>
                  {other && <Meters person={person} />}
                </div>
              </button>
            </div>
          )
        })}
      </div>
    </main>
  )
}

export function Status({ me, change, close, saving, notify }) {
  const initial = me.activity && !activities.includes(me.activity) ? me.activity : ''
  const [message, write] = useState(me.message)
  const initialPlace = roadName(me.place) || me.place
  const [place, setPlace] = useState(initialPlace)
  const [locating, waitLocation] = useState(false)
  const [custom, setCustom] = useState(!!initial)
  const [text, setText] = useState(initial)
  function chooseActivity(value) {
    setCustom(false)
    change({ activity: value === me.activity ? '' : value })
  }
  async function finish(e) {
    e.preventDefault()
    if (saving || locating) return
    if (custom && !text.trim()) return notify('지금 하는 일을 적어 주세요.')
    const patch = {}
    if (custom && text.trim() !== me.activity) patch.activity = text.trim()
    if (place.trim() !== initialPlace) {
      if (place.trim() && !roadName(place))
        return notify('건물번호 없이 도로명만 적어 주세요. 예) 세종대로')
      patch.place = placeLabel(place)
    }
    if (message.trim() !== me.message) patch.message = message.trim()
    if (Object.keys(patch).length && !(await change(patch))) return
    close()
  }
  return (
    <form className="status-form" onSubmit={finish}>
      <h2>내 상태</h2>
      <p>기분은 돌멩이 표정으로, 활동은 말풍선으로 보여요.</p>
      <h3>지금 기분</h3>
      <div className="grid">
        {moods.map((value) => (
          <button
            type="button"
            key={value}
            aria-pressed={me.mood === value}
            className={'tile ' + (me.mood === value ? 'chosen' : '')}
            onClick={() => change({ mood: value })}
          >
            <Stone {...me} mood={value} />
            {value}
          </button>
        ))}
      </div>
      <label>
        상태 메시지
        <input
          name="message"
          maxLength={40}
          placeholder="예) 시험 끝나면 전화하자!"
          value={message}
          onChange={(e) => write(e.target.value)}
        />
      </label>
      <h3>
        지금 하는 일
        <button className="text" type="button" onClick={() => chooseActivity('')}>
          활동 해제
        </button>
      </h3>
      <div className="grid activities">
        {[...activities, '기타'].map((value) => {
          const isCustom = value === '기타'
          const selected = isCustom ? custom : !custom && me.activity === value
          return (
            <button
              key={value}
              type="button"
              aria-pressed={selected}
              className={'tile ' + (selected ? 'chosen' : '')}
              onClick={() => {
                if (isCustom) setCustom(true)
                else chooseActivity(value)
              }}
            >
              <SymbolIcon value={value} />
              {value}
            </button>
          )
        })}
      </div>
      {custom && (
        <label className="custom-activity">
          직접 입력{' '}
          <small>
            {text.length}/{activityLimit}
          </small>
          <input
            name="activity"
            maxLength={activityLimit}
            required
            autoFocus={!initial}
            autoComplete="off"
            placeholder="예) 친구랑 산책 중"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
      )}
      <LocationField value={place} set={setPlace} busy={locating} wait={waitLocation} />
      <button className="primary" disabled={!!saving || locating || (custom && !text.trim())}>
        완료
      </button>
    </form>
  )
}

export function Care({ me, person, side, open, send, notify }) {
  const [sent, setSent] = useState(0)
  async function summon() {
    if (await send({ type: 'summon' })) {
      setSent((n) => n + 1)
      notify(person.name + ' 님에게 소환 알림을 보냈어요.')
    }
  }
  return (
    <>
      <div className="mini">
        <Stone {...person} showNeeds side={side} />
      </div>
      <h2 className="center">{person.pet}</h2>
      <div className="summary expressions">
        {[person.mood, person.activity].filter(Boolean).map((s, i) => (
          <span key={i}>
            <SymbolIcon value={s} />
            {s}
          </span>
        ))}
      </div>
      {person.message && <p className="center">{person.message}</p>}
      {person.place && (
        <p className="center">
          <MapPin size={15} /> {person.place}
        </p>
      )}
      {side ? (
        <div className="grid">
          <button className="tile" onClick={() => open('pat' + side)}>
            <span aria-hidden="true">🫳🏻</span>쓰다듬기
          </button>
          <button className="tile" onClick={() => open('bath1')}>
            <span aria-hidden="true">🫧</span>샤워
          </button>
          <button className="tile" onClick={() => open('feed1')}>
            <span aria-hidden="true">🍚</span>밥 먹이기
          </button>
        </div>
      ) : (
        <div className="care-pair">
          <button className="tile" onClick={() => open('pat' + side)}>
            <span aria-hidden="true">🫳🏻</span>쓰다듬기
          </button>
          <button className="tile" onClick={() => open('workout')}>
            <Footprints />
            운동하기
          </button>
        </div>
      )}
      {!side ? (
        <>
          <button className="primary" onClick={() => open('status')}>
            내 상태 바꾸기
          </button>
          <button className="secondary" onClick={() => open('color')}>
            <Palette size={18} />
            색깔 바꾸기
          </button>
        </>
      ) : (
        <button className="primary" onClick={summon}>
          <BellRing size={18} />
          {person.gender === '여성' || (!person.gender && me.gender === '남성')
            ? '여자친구'
            : person.gender === '기타'
              ? '짝꿍'
              : '남자친구'}{' '}
          소환{' '}
          {sent > 0 && (
            <span aria-hidden="true" className="sent-count">
              × {sent}
            </span>
          )}
        </button>
      )}
      <button className="text snoop" onClick={() => open('info' + side)}>
        <Search size={16} />
        스토킹 하기
      </button>
    </>
  )
}

export function StoneInfo({ person, side, open }) {
  return (
    <>
      <div className="mini">
        <Stone {...person} showNeeds side={side} />
      </div>
      <h2 className="center">{person.name}의 정보</h2>
      <p className="center">직접 입력해 서로 공유한 정보예요.</p>
      <dl className="profile-list">
        {[
          ['돌멩이', person.pet],
          ['기분', person.mood],
          ['활동', person.activity],
          ['상태 메시지', person.message],
          ['대략적인 위치', person.place],
          ['생일', person.birth && displayDate(person.birth)],
          ['성별', person.gender],
          ['학교', person.school],
          ['집', person.home],
        ]
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
      </dl>
      {!side && (
        <button className="primary" onClick={() => open('profile')}>
          내 정보 수정
        </button>
      )}
    </>
  )
}
export function StoneColor({ me, change, saving, close }) {
  const [color, set] = useState(me.color)
  return (
    <>
      <h2>돌멩이 색깔</h2>
      <div className="mini">
        <Stone {...me} color={color} />
      </div>
      <div className="swatches">
        {stones.map((c) => (
          <button
            key={c}
            className={'tile ' + (color === c ? 'chosen' : '')}
            aria-pressed={color === c}
            onClick={() => set(c)}
          >
            <Stone color={c} />
            {c}
          </button>
        ))}
      </div>
      <button
        className="primary"
        disabled={!!saving}
        onClick={async () => {
          if (await change({ color })) close()
        }}
      >
        이 색으로 바꾸기
      </button>
    </>
  )
}
export function Gems({ me, db, go }) {
  const earned = me.rewards?.date === db.now ? me.rewards : {}
  return (
    <>
      <h2>보석하트</h2>
      <div className="balance">
        <Jewel />
        {me.gems}개
      </div>
      <p>게임 보상은 횟수 제한 없이 쌓여요. 오늘의 횟수는 한국 시간 밤 12시에 초기화돼요.</p>
      <dl className="profile-list">
        {Object.entries(rewardRules).map(([kind, [label, value, max]]) => (
          <div key={kind}>
            <dt>{label}</dt>
            <dd>
              +{value}개　{earned[kind] || 0}
              {max ? '/' + max : ''}회
            </dd>
          </div>
        ))}
      </dl>
      <button className="primary" onClick={() => go(2)}>
        간식 사러 가기
      </button>
    </>
  )
}
