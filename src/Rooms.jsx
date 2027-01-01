import React, { useState, useRef, useEffect } from 'react'
import { ArrowLeft, ArrowDown, Store, Check } from 'lucide-react'
import { Stone } from './Art'
import { SymbolIcon } from './Home'
import { foods } from './model'

function Shower() {
  return (
    <svg viewBox="0 0 150 100" stroke="#496e91" strokeWidth="3.6" strokeLinejoin="round">
      <rect x="58" y="3" width="34" height="20" rx="8" fill="#85b1ce" />
      <path d="M15 65Q23 15 75 15T135 65" fill="#bcdff1" />
      <path
        d="M36 41Q45 28 57 28"
        stroke="#fff"
        strokeWidth="8"
        fill="none"
        strokeLinecap="round"
      />
      <rect x="6" y="55" width="138" height="22" rx="11" fill="#e6f5ff" />
      <ellipse cx="75" cy="74" rx="66" ry="15" fill="#82b4d9" />
      {[28, 44, 60, 75, 90, 106, 122].map((x) => (
        <ellipse key={x} cx={x} cy="75" rx="3.4" ry="2.4" fill="#385370" stroke="none" />
      ))}
    </svg>
  )
}
function Decor({ bath }) {
  return (
    <div className="decor" aria-hidden="true">
      <div className="room-window">
        <i />
        <i />
        <b>🪴</b>
      </div>
      <div className="shelf">
        {bath ? (
          <>
            <i />
            <i />
            <i />
          </>
        ) : (
          <>
            <span>🫙</span>
            <span>🌿</span>
            <span>☕</span>
          </>
        )}
      </div>
      {bath ? (
        <div className="towel">
          <i />
        </div>
      ) : (
        <div className="pans">
          <i />
          <i />
        </div>
      )}
    </div>
  )
}
function Wash({ other, complete, busy, done }) {
  const [foam, bubble] = useState([])
  const [pull, lower] = useState(0)
  const [flow, spray] = useState(false)
  const finger = useRef(null),
    handle = useRef(null),
    timer = useRef(null)
  const full = foam.length >= 18
  useEffect(() => () => clearTimeout(timer.current), [])
  function rub(e) {
    if (!finger.current || done || flow || busy) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - r.left,
      y = e.clientY - r.top
    const d = Math.hypot(x - finger.current.x, y - finger.current.y)
    if (x < 0 || y < r.height * 0.18 || x > r.width || y > r.height || d < 6) return
    finger.current = { x, y }
    bubble((old) =>
      [
        ...old,
        ...Array.from({ length: Math.min(6, Math.ceil(d / 14)) }, () => ({
          x: (100 * x) / r.width + Math.random() * 16 - 8,
          y: (100 * y) / r.height + Math.random() * 17 - 8,
          w: 8 + Math.random() * 12,
        })),
      ].slice(-50),
    )
  }
  function water() {
    if (flow || busy || done) return
    const ready = full
    spray(true)
    timer.current = setTimeout(
      async () => {
        if (ready && (await complete('wash'))) bubble([])
        spray(false)
      },
      ready ? 1500 : 850,
    )
  }
  return (
    <>
      <div className="room-hint" aria-live="polite">
        {done
          ? '뽀송뽀송해졌어요!'
          : flow
            ? '시원하게 헹구는 중…'
            : full
              ? '위에 있는 샤워기를 아래로 당겨요'
              : '돌멩이를 문질러 거품을 내 주세요'}
        <div className="soap-meter">
          <i style={{ width: (done ? 100 : Math.min(100, (foam.length / 18) * 100)) + '%' }} />
        </div>
      </div>
      <div className="room-play">
        <Decor bath />
        <button
          aria-label="샤워기 당기기"
          className="shower-handle"
          disabled={flow || busy || done}
          style={{ '--pull': (flow ? 32 : pull) + 'px' }}
          onPointerDown={(e) => {
            handle.current = e.clientY
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            if (handle.current !== null)
              lower(Math.max(0, Math.min(72, e.clientY - handle.current)))
          }}
          onPointerUp={(e) => {
            if (handle.current !== null && e.clientY - handle.current > 24) water()
            handle.current = null
            lower(0)
          }}
          onPointerCancel={() => {
            handle.current = null
            lower(0)
          }}
          onClick={(e) => {
            if (!e.detail) water()
          }}
        >
          <Shower />
          {!flow && !done && <ArrowDown size={25} />}
        </button>
        {flow && (
          <div className="water">
            {Array.from({ length: 13 }, (_, i) => (
              <i key={i} style={{ '--i': i - 6, animationDelay: -i * 0.067 + 's' }} />
            ))}
          </div>
        )}
        <div className="tub-back" />
        <button
          className={'room-stone rub ' + (flow && full ? 'rinsing' : '')}
          aria-label="돌멩이 문지르기"
          disabled={done || flow || busy}
          onPointerDown={(e) => {
            finger.current = { x: -10, y: -10 }
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={rub}
          onPointerUp={() => (finger.current = null)}
          onPointerCancel={() => (finger.current = null)}
          onClick={(e) => {
            if (!e.detail)
              bubble((b) =>
                b
                  .concat(
                    Array.from({ length: 6 }, () => ({
                      x: 16 + Math.random() * 70,
                      y: 33 + Math.random() * 44,
                      w: 16,
                    })),
                  )
                  .slice(-50),
              )
          }}
        >
          <Stone {...other} side={1} happy={done || flow || full} />
          <div className="suds">
            {foam.map((f, i) => (
              <i key={i} style={{ left: f.x + '%', top: f.y + '%', width: f.w + '%' }} />
            ))}
          </div>
        </button>
        <div className="tub">
          <span>🐥</span>
        </div>
      </div>
      <div className="room-tip">
        {done
          ? '샤워를 마쳤어요.'
          : full
            ? '샤워기를 꾹 잡고 아래로 쭉!'
            : '손가락으로 돌멩이를 쓱쓱 문질러요.'}
      </div>
    </>
  )
}

function Kitchen({ other, me, complete, busy, done, shop, notify }) {
  const [food, pick] = useState(null)
  const [drag, move] = useState(null)
  const rock = useRef(null)
  const [near, aim] = useState(false)
  const point = useRef(null)
  const available = foods.map((_, i) => i).filter((i) => me.foods[i])
  const selected = available.includes(food) ? food : available[0]
  function inside(e) {
    const r = rock.current.getBoundingClientRect()
    return (
      e.clientX > r.left &&
      e.clientX < r.right &&
      e.clientY > r.top + r.height * 0.18 &&
      e.clientY < r.bottom
    )
  }
  function eat() {
    if (!busy && !done && selected != null) complete(foods[selected])
  }
  return (
    <>
      <div className="room-hint" aria-live="polite">
        {done
          ? '냠냠, 맛있었어요!'
          : !available.length
            ? '냉장고가 비었어요'
            : near
              ? '여기서 놓아 주세요!'
              : '접시의 음식을 돌멩이 입으로 옮겨요'}
      </div>
      <div className="room-play">
        <Decor />
        <div className="counter" />
        <button
          ref={rock}
          aria-label="돌멩이에게 먹이기"
          className={'room-stone dining ' + (near ? 'expecting' : '') + (done ? ' satisfied' : '')}
          disabled={done || busy || !available.length}
          onClick={eat}
        >
          <Stone {...other} side={1} happy={near || busy || done} />
          {done && <span className="yum">♥</span>}
        </button>
        <div className="plate" />
        {!done && selected != null && (
          <button
            aria-label={foods[selected] + ' 집기'}
            className="meal"
            disabled={busy}
            onPointerDown={(e) => {
              point.current = e.pointerId
              e.currentTarget.setPointerCapture(e.pointerId)
              move({ x: e.clientX, y: e.clientY })
            }}
            onPointerMove={(e) => {
              if (point.current === e.pointerId) {
                move({ x: e.clientX, y: e.clientY })
                aim(inside(e))
              }
            }}
            onPointerUp={(e) => {
              point.current = null
              move(null)
              aim(false)
              if (inside(e)) eat()
            }}
            onPointerCancel={() => {
              point.current = null
              move(null)
              aim(false)
            }}
            onClick={(e) => {
              if (!e.detail) notify('돌멩이를 눌러 먹여 주세요.')
            }}
          >
            <div
              style={
                drag
                  ? {
                      position: 'fixed',
                      top: drag.y,
                      left: drag.x,
                      translate: '-50% -50%',
                      zIndex: 15,
                    }
                  : undefined
              }
            >
              <SymbolIcon value={foods[selected]} />
            </div>
          </button>
        )}
      </div>
      {!done && (
        <div className="pantry">
          <h3>
            냉장고
            <button className="text" onClick={shop}>
              <Store size={16} />
              상점
            </button>
          </h3>
          {available.length ? (
            <div className="food-list">
              {available.map((i) => (
                <button
                  key={i}
                  disabled={busy}
                  aria-pressed={i === selected}
                  onClick={() => pick(i)}
                >
                  <SymbolIcon value={foods[i]} />
                  <b>{foods[i]}</b>
                  <small>{me.foods[i]}개</small>
                </button>
              ))}
            </div>
          ) : (
            <button onClick={shop} className="secondary">
              상점에서 음식 사기
            </button>
          )}
        </div>
      )}
    </>
  )
}

export function CareRoom({ bath, other, me, send, go, toast, notify }) {
  const [done, finish] = useState(false),
    [busy, wait] = useState(false)
  const working = useRef(false)
  const next = useRef(0)
  useEffect(() => {
    history.pushState({ room: true }, '')
    function back() {
      go(next.current)
    }
    function escape(e) {
      if (e.key === 'Escape') history.back()
    }
    window.addEventListener('popstate', back)
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('popstate', back)
      window.removeEventListener('keydown', escape)
    }
  }, [])
  function leave(tab = 0) {
    next.current = tab
    history.back()
  }
  async function complete(kind) {
    if (working.current || done) return false
    working.current = true
    wait(true)
    const ok = await send({ type: 'care', target: other.code, kind })
    finish(ok)
    wait(false)
    working.current = false
    return ok
  }
  const Scene = bath ? Wash : Kitchen
  return (
    <main className={'care-room ' + (bath ? 'washroom' : 'kitchen')}>
      <div className="room-top">
        <button aria-label="뒤로가기" onClick={() => leave()}>
          <ArrowLeft />
        </button>
        <h1>
          {other.pet}의 {bath ? '샤워실' : '주방'}
        </h1>
      </div>
      <Scene {...{ me, other, complete, done, busy, notify }} shop={() => leave(2)} />
      {done && (
        <button className="primary room-done" onClick={() => leave()}>
          <Check size={18} />
          하트로 돌아가기
        </button>
      )}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </main>
  )
}
