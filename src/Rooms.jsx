import { foodGroups, menu } from './food.js'
import React, { useState, useRef, useEffect } from 'react'
import { Move, Store, Droplets } from 'lucide-react'
import { Stone, usePlumpness } from './Art'
import { SymbolIcon } from './Home'
import { foods, maxPlump, needs } from './model'
import { Decor, Tub, roomLook } from './Interior'

// Fast drags can suppress the following click. Consume the tap at touchend so
// it never clicks through into the screen underneath when the room closes.
function useRoomTap(action) {
  const start = useRef(null)
  return {
    onTouchStart(e) {
      start.current = e.touches.length === 1 ? e.touches[0] : null
    },
    onTouchCancel() {
      start.current = null
    },
    onTouchEnd(e) {
      const from = start.current
      start.current = null
      if (!from || !e.cancelable) return
      e.preventDefault()
      const to = e.changedTouches[0]
      if (
        !e.currentTarget.disabled &&
        to.identifier === from.identifier &&
        Math.hypot(from.clientX - to.clientX, from.clientY - to.clientY) <= 14
      )
        action()
    },
    onClick: action,
  }
}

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
function Wash({ shelf, other, complete, busy, done }) {
  const [foam, bubble] = useState([])
  const [pos, setPos] = useState({ x: 50, y: 10 })
  const [flow, spray] = useState(false)
  const toggleWater = useRoomTap(() => spray((v) => !v))
  const [rinsed, setRinsed] = useState(0)
  const [held, hold] = useState(false)
  const room = useRef(null),
    rock = useRef(null),
    head = useRef(null)
  const finger = useRef(null),
    handle = useRef(null),
    timer = useRef(null)
  const full = foam.length >= 18
  useEffect(() => () => clearTimeout(timer.current), [])
  // Accumulate rinse time only while the moving spray actually reaches the stone.
  useEffect(() => {
    if (!flow || !full || busy || done) return
    const id = setInterval(() => {
      const target = rock.current.getBoundingClientRect()
      const nozzle = head.current.getBoundingClientRect()
      const y = nozzle.top + nozzle.height * 0.82
      const x = nozzle.left + nozzle.width / 2
      const splash = nozzle.width * 0.28 + Math.max(0, target.top + target.height * 0.6 - y) * 0.12
      if (
        y < target.top + target.height * 0.85 &&
        x + splash > target.left + target.width * 0.12 &&
        x - splash < target.right - target.width * 0.12
      ) {
        setRinsed((n) => Math.min(100, n + 5))
      }
    }, 50)
    return () => clearInterval(id)
  }, [flow, full, busy, done])
  const finishing = useRef(false)
  useEffect(() => {
    if (rinsed < 100 || done || finishing.current) return
    // Completing the wash pays once. The shower keeps running independently.
    finishing.current = true
    clearTimeout(timer.current)
    spray(true)
    complete('wash').then((ok) => {
      if (ok) bubble([])
      else {
        setRinsed(0)
        finishing.current = false
        if (!handle.current) spray(false)
      }
    })
  }, [rinsed, done, complete])
  function startWater(e) {
    if (handle.current || !e.isPrimary || e.button !== 0) return
    clearTimeout(timer.current)
    const r = head.current.getBoundingClientRect()
    handle.current = {
      id: e.pointerId,
      x: e.clientX - r.left - r.width / 2,
      y: e.clientY - r.top - r.height / 2,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    hold(true)
    spray(true)
  }
  function moveWater(e) {
    const d = handle.current
    if (d?.id !== e.pointerId) return
    const box = room.current.getBoundingClientRect(),
      r = head.current.getBoundingClientRect()
    const x = Math.max(r.width / 2, Math.min(box.width - r.width / 2, e.clientX - box.left - d.x))
    const y = Math.max(
      r.height / 2,
      Math.min(box.height * 0.84 - r.height / 2, e.clientY - box.top - d.y),
    )
    setPos({ x: (100 * x) / box.width, y: (100 * y) / box.height })
  }
  function stopWater(cancelled = false) {
    handle.current = null
    hold(false)
    clearTimeout(timer.current)
    if (finishing.current) return
    if (cancelled) {
      spray(false)
      return
    }
    timer.current = setTimeout(() => spray(false), 1300)
  }
  function release(e) {
    if (e.pointerId !== handle.current?.id) return
    moveWater(e)
    stopWater()
  }
  function cancel(e) {
    if (e.pointerId === handle.current?.id) stopWater(true)
  }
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
  return (
    <>
      <div className="room-hint" aria-live="polite">
        {done
          ? '뽀송뽀송해졌어요!'
          : full
            ? flow
              ? '돌멩이에 물을 뿌려 주세요'
              : '샤워기를 잡고 거품을 헹궈요'
            : '돌멩이를 문질러 거품을 내 주세요'}
        <div className="soap-meter">
          <i
            style={{
              width: (done ? 100 : full ? rinsed : (foam.length / 18) * 100) + '%',
              background: full || done ? '#38b8b0' : undefined,
            }}
          />
        </div>
      </div>
      <div
        className="room-play"
        ref={room}
        style={{ '--head-x': pos.x + '%', '--head-y': pos.y + '%' }}
      >
        <Decor bath shelf={shelf} />
        <svg className="hose" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {['#668dab', '#b9d8ee', '#e2f4ff'].map((color, i) => (
            <path
              key={i}
              d={
                'M50 -3 C50 ' +
                pos.y * 0.52 +
                ' ' +
                pos.x +
                ' ' +
                pos.y * 0.24 +
                ' ' +
                pos.x +
                ' ' +
                pos.y
              }
              stroke={color}
              strokeWidth={[16, 11, 3][i]}
              vectorEffect="non-scaling-stroke"
              fill="none"
            />
          ))}
        </svg>
        <button
          ref={head}
          aria-label="샤워기 움직이기"
          className={'shower-handle' + (held ? ' held' : '')}
          onPointerDown={startWater}
          onPointerMove={moveWater}
          onPointerUp={release}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
          onContextMenu={(e) => e.preventDefault()}
          onClick={(e) => {
            if (!e.detail && !handle.current) {
              if (!done) setPos({ x: 50, y: 20 })
              spray(true)
              stopWater()
            }
          }}
        >
          <Shower />
          {!flow && pos.y < 30 && <Move size={24} />}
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
          ref={rock}
          className="room-stone rub"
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
          <Stone showNeeds {...other} side={1} happy={done || flow || full} />
          <div
            className="suds"
            style={{ opacity: 1 - rinsed / 100, translate: '0 ' + rinsed * 0.25 + '%' }}
          >
            {foam.map((f, i) => (
              <i key={i} style={{ left: f.x + '%', top: f.y + '%', width: f.w + '%' }} />
            ))}
          </div>
        </button>
        <Tub />
      </div>
      <div className="room-tip">
        {done ? (
          <button className="water-toggle" {...toggleWater}>
            <Droplets size={19} />
            {flow ? '물 끄기' : '물 켜기'}
          </button>
        ) : full ? (
          '샤워기를 원하는 곳으로 끌어 보세요.'
        ) : (
          '손가락으로 돌멩이를 쓱쓱 문질러요.'
        )}
      </div>
    </>
  )
}

function Kitchen({ shelf, other, me, complete, busy, shop, notify }) {
  const level = usePlumpness(other)
  const [last, ate] = useState(null)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  const [food, pick] = useState(null)
  const [drag, move] = useState(null)
  const rock = useRef(null)
  const [near, aim] = useState(false)
  const point = useRef(null)
  const [foodType, setFoodType] = useState(-1)
  const stocked = foods.map((_, i) => i).filter((i) => me.foods[i])
  const types = [...new Set(stocked.map((i) => menu[i][2]))].sort()
  const type = types.length > 1 && types.includes(foodType) ? foodType : -1
  const available = stocked.filter((i) => type === -1 || menu[i][2] === type)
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
  async function eat() {
    if (busy || selected == null) return
    const meal = foods[selected]
    if (await complete(meal)) {
      clearTimeout(timer.current)
      ate(meal)
      timer.current = setTimeout(() => ate(null), 1300)
    }
  }
  const feedTap = useRoomTap(eat)
  function drop(e) {
    if (e.pointerId !== point.current) return
    release(e)
    if (inside(e)) eat()
  }
  function release(e) {
    if (e.pointerId !== point.current) return
    point.current = null
    move(null)
    aim(false)
  }
  return (
    <>
      <div className="room-hint" aria-live="polite">
        {near
          ? '여기서 놓아 주세요!'
          : !available.length
            ? '냉장고가 비었어요'
            : last && !drag
              ? level === maxPlump
                ? '배가 빵빵해졌어요! 더러움 ' + needs(other).dirt + '%'
                : last + ' 냠냠! 통통함 +1 · 더러움 ' + needs(other).dirt + '%'
              : '접시의 음식을 돌멩이 입으로 옮겨요'}
      </div>
      <div className="room-play">
        <Decor shelf={shelf} />
        <div className="counter" />
        <button
          ref={rock}
          aria-label="돌멩이에게 먹이기"
          className={'room-stone dining ' + (near ? 'expecting' : '')}
          disabled={busy || !available.length}
          {...feedTap}
        >
          <Stone showNeeds {...other} side={1} happy={!!(near || busy || last)} />
          {last && <span className="yum">♥</span>}
        </button>
        <div className="plate" />
        {selected != null && (
          <button
            aria-label={foods[selected] + ' 집기'}
            className="meal"
            disabled={busy}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button !== 0 || point.current != null) return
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
            onPointerUp={drop}
            onPointerCancel={release}
            onLostPointerCapture={release}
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
      <div className="pantry">
        <h3>
          냉장고
          <span
            className="round-meter"
            role="meter"
            aria-label="통통함"
            aria-valuenow={level}
            aria-valuemin={0}
            aria-valuemax={maxPlump}
          >
            통통함
            {Array.from({ length: maxPlump }, (_, i) => (
              <i key={i} className={i < level ? 'filled' : ''} />
            ))}
          </span>
          <button className="text" onClick={shop}>
            <Store size={16} />
            상점
          </button>
        </h3>
        {types.length > 1 && (
          <select
            className="fridge-filter"
            value={type}
            aria-label="냉장고 음식 종류"
            onChange={(e) => {
              pick(null)
              setFoodType(Number(e.target.value))
            }}
          >
            <option value="-1">전체 음식</option>
            {types.map((i) => (
              <option value={i} key={i}>
                {foodGroups[i]}
              </option>
            ))}
          </select>
        )}
        {available.length ? (
          <div className="food-list">
            {available.map((i) => (
              <button key={i} disabled={busy} aria-pressed={i === selected} onClick={() => pick(i)}>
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
    </>
  )
}

export function CareRoom({ db, bath, other, me, send, go, toast, notify }) {
  const [done, finish] = useState(false),
    [busy, wait] = useState(false)
  const working = useRef(false)
  const leaving = useRef(false)
  useEffect(() => {
    if (!history.state?.room) history.pushState({ room: true }, '')
    function back() {
      if (!leaving.current) go(0)
    }
    function escape(e) {
      if (e.key === 'Escape') leave()
    }
    window.addEventListener('popstate', back)
    window.addEventListener('keydown', escape)
    return () => {
      window.removeEventListener('popstate', back)
      window.removeEventListener('keydown', escape)
    }
  }, [])
  function leave(tab = 0) {
    if (leaving.current) return
    leaving.current = true
    go(tab)
    if (history.state?.room) history.back()
  }
  async function complete(kind) {
    if (working.current || done) return false
    working.current = true
    wait(true)
    const ok = await send({ type: 'care', target: other.code, kind })
    if (bath) finish(ok)
    wait(false)
    working.current = false
    return ok
  }
  const backTap = useRoomTap(() => leave())
  const Scene = bath ? Wash : Kitchen
  const room = bath ? 'bath' : 'kitchen'
  const { placed } = db.house
  const reward = toast?.match(/^보석하트 \+(\d+)개$/)
  return (
    <main {...roomLook(placed, room)} className={'care-room ' + (bath ? 'washroom' : 'kitchen')}>
      <div className="room-top">
        <button {...backTap}>돌아가기</button>
        <h1>
          {other.pet}의 {bath ? '샤워실' : '주방'}
        </h1>
        {reward && (
          <span className="room-reward" role="status" aria-label={toast}>
            💗 +{reward[1]}
          </span>
        )}
      </div>
      <Scene
        shelf={placed[room + 'Shelf']}
        {...{ me, other, complete, done, busy, notify }}
        shop={() => leave(2)}
      />
      {toast && !reward && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </main>
  )
}
