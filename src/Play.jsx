import React, { useState, useRef, useEffect } from 'react'
import { ChevronsLeftRight, Play, RotateCw, Heart, Check, Footprints } from 'lucide-react'
import { Stone, Love, usePlumpness } from './Art'
import { stageAt, rounds, maxRounds, unlockedRounds, graceMs, targetAt } from './balance'
import { maxPlump, needs } from './model'

export function Pat({ person, side, send, close }) {
  const point = useRef(null),
    distance = useRef(0),
    paid = useRef(false)
  const [amount, setAmount] = useState(0),
    [done, setDone] = useState(false)
  const [happy, setHappy] = useState(false),
    [hearts, setHearts] = useState([])
  const timer = useRef(null)
  const nextHeart = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  async function stroke(delta, x, y) {
    distance.current = Math.min(1, distance.current + delta)
    setAmount(distance.current)
    setHappy(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setHappy(false), 450)
    const id = ++nextHeart.current
    setHearts((h) => [...h.slice(-5), { x, y, id }])
    if (distance.current < 1 || paid.current) return
    paid.current = true
    if (await send({ type: 'care', target: person.code, kind: 'pat' })) setDone(true)
    else {
      paid.current = false
      distance.current = 0
      setAmount(0)
    }
  }
  function move(e) {
    const prev = point.current
    if (prev?.id !== e.pointerId) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width,
      y = (e.clientY - r.top) / r.height
    if (((x - 0.5) / 0.52) ** 2 + ((y - 0.62) / 0.42) ** 2 > 1) {
      prev.x = null
      return
    }
    const d = prev.x === null ? 0 : Math.hypot(e.clientX - prev.x, e.clientY - prev.y)
    if (d < 4 && prev.x !== null) return
    point.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
    if (d) stroke(Math.min(0.08, d / r.width / 2), x, y)
  }
  function release() {
    point.current = null
  }
  return (
    <section className="training">
      <h2>쓰다듬기</h2>
      <p aria-live="polite">
        {done ? person.pet + '의 기분이 좋아졌어요!' : '돌멩이 위로 손가락을 살살 움직여 주세요.'}
      </p>
      <div className="pat-zone">
        <button
          className="rub-pet"
          aria-label={person.pet + ' 쓰다듬기'}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            point.current = { id: e.pointerId, x: null }
            move(e)
          }}
          onPointerMove={move}
          onPointerUp={release}
          onPointerCancel={release}
          onLostPointerCapture={release}
          onContextMenu={(e) => e.preventDefault()}
          onClick={(e) => {
            if (!e.detail) stroke(0.2, 0.5, 0.46)
          }}
        >
          <Stone {...person} showNeeds side={side} happy={happy || done} />
          {hearts.map((h) => (
            <span
              aria-hidden="true"
              key={h.id}
              style={{ left: h.x * 100 + '%', top: h.y * 100 + '%' }}
            >
              <Love />
            </span>
          ))}
        </button>
      </div>
      <div className="training-line">
        <Heart fill="#ff879f" stroke="#ff879f" size={18} />
        <progress value={amount} max="1" aria-label="쓰다듬기 진행률" />
        {Math.floor(amount * 100)}%
      </div>
      {done && (
        <button className="primary" onClick={close}>
          완료
        </button>
      )}
    </section>
  )
}

function Treadmill({ me, running, finished, lean, speed }) {
  return (
    <div
      className={'gym' + (running ? ' moving' : '')}
      style={{ '--lean': lean + 'deg', '--stride': (0.28 * 32) / speed + 's' }}
    >
      <div className="gym-window" />
      <div className="gym-clock">
        <Footprints size={21} />
      </div>
      <div className="machine">
        <svg
          viewBox="0 0 330 200"
          fill="none"
          stroke="#48536b"
          strokeWidth="4"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <ellipse cx="161" cy="186" rx="146" ry="10" fill="#885e4225" stroke="none" />
          <rect x="36" y="167" width="22" height="17" rx="6" fill="#62748e" />
          <rect x="257" y="167" width="22" height="17" rx="6" fill="#62748e" />
          <rect x="16" y="145" width="287" height="30" rx="15" fill="#a9bbcc" />
          <rect x="23" y="149" width="269" height="17" rx="8" fill="#56637e" />
          <path
            className="belt"
            d="M31 155h253"
            strokeDasharray="13 14"
            strokeWidth="6"
            stroke="#b2cfdf"
          />
          <path d="M264 145L285 59H298L281 148Z" fill="#e2ebf1" />
          <path d="M246 139H285Q302 139 303 158H246Z" fill="#f88984" />
          <path d="M225 87H270L292 64" strokeWidth="11" />
          <path d="M223 87H253" stroke="#f88984" strokeWidth="12" />
          <g transform="rotate(16 292 52)">
            <rect x="271" y="24" width="40" height="48" rx="9" fill="#859ab8" />
            <rect x="277" y="30" width="28" height="23" rx="4" fill="#314353" stroke="none" />
            <path d="M280 43h5l3-6 5 10 4-6h5" strokeWidth="2" stroke="#92f6c7" />
            <circle cx="291" cy="62" r="4" fill="#ffab73" stroke="none" />
          </g>
        </svg>
        <div className="run-body">
          <i />
          <i />
          <div>
            <Stone {...me} happy={finished} />
          </div>
        </div>
      </div>
    </div>
  )
}

export function Workout({ me, send, saving, close }) {
  const level = usePlumpness(me)
  const [phase, setPhase] = useState('idle'),
    [before, setBefore] = useState(level)
  const [count, setCount] = useState(0)
  const [position, move] = useState(50)
  const gauge = useRef(null)
  const target = useRef(null),
    x = useRef(50),
    run = useRef(null)
  const active = phase === 'running'
  const limit = unlockedRounds(me.runWins)
  const [choice, choose] = useState(null)
  const [completed, setCompleted] = useState(0)
  const goal = active ? (me.workout?.goal ?? rounds) : (choice ?? limit)
  const wins = active ? me.workout?.wins : me.runWins
  const stage = stageAt(Math.min(count, goal - 1), wins)
  const finished = phase === 'done'
  const dots = finished || phase === 'saving' ? completed : goal
  async function start() {
    if (saving) return
    setPhase('loading')
    if (await send({ type: 'startRun', goal })) {
      setCompleted(goal)
      setBefore(level)
      setCount(0)
      x.current = 50
      move(50)
      if (gauge.current) gauge.current.value = 0
      setPhase('running')
    } else setPhase('idle')
  }
  const id = me.workout?.id
  useEffect(() => {
    if (!active) return
    if (!id) {
      setPhase('idle')
      return
    }
    if (!run.current || run.current.id !== id) {
      run.current = { id, base: performance.now(), holds: [], samples: [] }
      setCount(0)
    }
    const game = run.current
    let frame
    function tick(now) {
      const t = Math.max(0, Math.floor(now - game.base))
      const round = game.holds.length
      const { center, direction } = targetAt(id, round, t, wins)
      const { radius, hold } = stageAt(round, wins)
      const samples = game.samples
      const lane = target.current
      lane.style.left = center + '%'
      lane.dataset.direction = direction === 1 ? 'right' : 'left'
      const last = samples.at(-1)?.[0] ?? -Infinity
      if (document.hidden || t - last > graceMs) {
        samples.length = 0
        gauge.current.value = 0
      }
      const inZone = !document.hidden && Math.abs(x.current - center) <= radius
      lane.dataset.tracking = String(inZone)
      if (inZone) {
        const elapsed = t - (samples[0]?.[0] ?? t)
        gauge.current.value = Math.min(100, (elapsed / hold) * 100)
        // Capture a short trace, not a request per frame. If the finger slips,
        // keep earlier completed stages, restarting only this hold.
        if (!samples.length || t - last >= 90 || elapsed >= hold) samples.push([t, x.current])
        if (elapsed >= hold) {
          game.holds.push(samples)
          game.samples = []
          setCount(game.holds.length)
          if (game.holds.length === goal) {
            setPhase('saving')
            send({ type: 'finishRun', id, holds: game.holds }).then((ok) => {
              if (ok) choose(null)
              else setCount(0)
              setPhase(ok ? 'done' : 'idle')
            })
            return
          }
          gauge.current.value = 0
        }
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [active, id, goal, wins])
  return (
    <section className="training">
      <h2>러닝머신</h2>
      <div className="training-line">
        통통함{' '}
        <b>
          {level} / {maxPlump}
        </b>
        <span
          className={'success-dots' + (dots > 6 ? ' extended' : '')}
          aria-label={'균형 성공 ' + count + '회'}
        >
          {Array.from({ length: dots }, (_, i) => (
            <i key={i} className={i < count ? 'lit' : ''}>
              {i < count ? <Check size={13} /> : i + 1}
            </i>
          ))}
        </span>
      </div>
      <Treadmill
        me={me}
        running={active}
        speed={stage.speed}
        finished={finished}
        lean={active ? (position - 50) * 0.24 : 0}
      />
      <h3 aria-live="polite">
        {finished
          ? level < before
            ? '통통함이 ' + (before - level) + '단계 줄었어요!'
            : '가볍게 한 바퀴, 운동 끝!'
          : active
            ? '균형 잡기 · ' + count + ' / ' + goal
            : phase === 'saving'
              ? '운동 기록 저장 중…'
              : level
                ? '균형을 ' +
                  goal +
                  '번 잡으면 ' +
                  Math.min(level, Math.floor(goal / rounds)) +
                  '단계 가벼워져요.'
                : '지금은 가장 가벼워요. 연습해 볼까요?'}
      </h3>
      <p>
        {finished
          ? '운동 ' + me.runWins + '세트 완료 · 더러움 ' + needs(me).dirt + '%'
          : active
            ? '속도 ' +
              (stage.speed / 32).toFixed(2) +
              '배 · 민트색 구간을 ' +
              stage.hold / 1000 +
              '초간 따라가요.'
            : '분홍 공으로 민트색 구간을 따라가요. 성공할수록 빨라져요.'}
      </p>
      {(phase === 'idle' || finished) && (
        <div className="run-choice">
          <span>
            {finished || limit === maxRounds
              ? '이제 최대 ' + limit + '회까지 가능해요'
              : '완주하면 ' + (limit + 1) + '회까지 열려요'}
          </span>
          {limit > rounds && (
            <label>
              목표
              <select
                aria-label="운동 목표 횟수"
                value={goal}
                onChange={(e) => choose(Number(e.target.value))}
              >
                {Array.from({ length: limit - rounds + 1 }, (_, i) => (
                  <option key={i} value={rounds + i}>
                    {rounds + i}회
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}
      {!finished && (
        <>
          <div className="balance-track">
            <div className="target-lane" ref={target} style={{ width: stage.radius * 2 + '%' }}>
              <ChevronsLeftRight />
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              aria-label="균형 잡기"
              value={position}
              disabled={!active}
              onKeyDown={(e) => {
                if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
                e.preventDefault()
                x.current = Math.max(0, Math.min(100, x.current + (e.key === 'ArrowLeft' ? -3 : 3)))
                move(x.current)
              }}
              onChange={(e) => {
                x.current = Number(e.target.value)
                move(x.current)
              }}
            />
          </div>
          <progress aria-label="균형 유지" ref={gauge} value={0} max="100" />
        </>
      )}
      {active ? (
        <button
          className="secondary"
          onClick={() => {
            setPhase('idle')
            setCount(0)
            move(50)
            gauge.current.value = 0
            target.current.style.left = '26%'
            delete target.current.dataset.tracking
            delete target.current.dataset.direction
          }}
        >
          운동 멈추기
        </button>
      ) : (
        <>
          <button
            disabled={!!saving || phase === 'loading' || phase === 'saving'}
            className="primary"
            onClick={start}
          >
            {finished ? <RotateCw size={17} /> : <Play size={17} />}
            {finished ? '한 번 더' : '운동 시작'}
          </button>
          {finished && (
            <button className="secondary" onClick={close}>
              집으로
            </button>
          )}
        </>
      )}
    </section>
  )
}
