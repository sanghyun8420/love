import React, { useState, useEffect, useRef } from 'react'
import {
  Warehouse,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Check,
  ArrowBigRight,
  ArrowBigLeft,
  Timer,
  RotateCcw,
  RotateCw,
} from 'lucide-react'
import { Jewel } from './Art'
import { Scores } from './Garden'
import {
  cars,
  garageStart,
  tracks,
  upgrades,
  specs,
  startDrive,
  advanceDrive,
  physicsVersion,
  liftWarning,
  flipBonus,
  wrapAngle,
  roadPitch,
  stepMs,
} from './drive'
import { drawCar, drawRoad } from './roadArt'
import './drive.css'

function Garage({ garage, me, send, saving, back }) {
  const [index, select] = useState(() => cars.findIndex((car) => car.id === garage.selected))
  const car = cars[index],
    level = garage.levels[car.id],
    have = level !== undefined
  const active = car.id === garage.selected
  const [confirm, ask] = useState(null)
  const art = useRef()
  useEffect(() => {
    const ctx = art.current.getContext('2d')
    ctx.setTransform(4, 0, 0, 4, 108, 292)
    ctx.clearRect(-27, -73, 120, 96)
    drawCar(ctx, car)
  }, [car])
  const current = specs(car, level ?? 0),
    next = level < upgrades.length ? specs(car, level + 1) : null
  const price = have ? upgrades[level] : car.price
  const cost = price - (me.gems ?? 0)
  async function apply(mode) {
    const command = mode === 'select' ? { type: 'garage', mode, car: car.id } : confirm
    if (await send(command)) ask(null)
  }
  function change(d) {
    select((index + d + cars.length) % cars.length)
    ask(null)
  }
  return (
    <section className="garage">
      <div className="title">
        <button className="text" onClick={back} aria-label="코스로 돌아가기">
          <ChevronLeft />
          코스
        </button>
      </div>
      <div className="garage-heading">
        <h2>내 차고</h2>
        <b>
          <Jewel />
          {me.gems.toLocaleString()}
        </b>
      </div>
      <div className="turntable">
        <button aria-label="이전 차" onClick={() => change(-1)}>
          <ChevronLeft />
        </button>
        <canvas ref={art} width="480" height="384" role="img" aria-label={car.name} />
        <button aria-label="다음 차" onClick={() => change(1)}>
          <ChevronRight />
        </button>
      </div>
      <div className="car-tabs">
        {cars.map((v, i) => (
          <button
            key={v.id}
            aria-label={v.name}
            aria-pressed={index === i}
            onClick={() => change(i - index)}
            style={{ background: v.paint }}
          >
            {v.id === garage.selected && <Check size={16} />}
          </button>
        ))}
      </div>
      <h3>
        {car.name} <small>{active ? '탑승 중' : have ? '보유 중' : '미보유'}</small>
      </h3>
      {have && (
        <div className="levels" aria-label={'강화 ' + level + '단계'}>
          {upgrades.map((_, i) => (
            <i key={i} className={i < level ? 'lit' : ''} />
          ))}
          <b>{level} / 10</b>
        </div>
      )}
      <dl>
        {[
          ['최고 속도', 'top', 'km/h', 3.6],
          ['가속력', 'power', 'm/s²', 1],
          ['평지 균형', 'balanceTime', '초', 1],
        ].map(([label, key, unit, m]) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>
              {(current[key] * m).toFixed(key === 'balanceTime' ? 2 : 1)}
              {next && <em> → {(next[key] * m).toFixed(key === 'balanceTime' ? 2 : 1)}</em>} {unit}
            </dd>
          </div>
        ))}
      </dl>
      {confirm ? (
        <>
          <p>
            {car.name} {have ? level + 1 + '단계로 강화' : '구매 후 탑승'} · 보석하트{' '}
            {confirm.price.toLocaleString()}개를 쓸까요?
          </p>
          <div className="garage-actions">
            <button onClick={() => ask(null)}>취소</button>
            <button className="primary" disabled={!!saving} onClick={() => apply(confirm.mode)}>
              확인
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="garage-actions">
            {have && !active && (
              <button disabled={!!saving} onClick={() => apply('select')}>
                탑승
              </button>
            )}
            {price ? (
              <button
                className="primary"
                disabled={!!saving || cost > 0}
                onClick={() =>
                  ask({ type: 'garage', mode: have ? 'upgrade' : 'buy', price, level, car: car.id })
                }
              >
                <Jewel />
                {price.toLocaleString()} · {have ? '강화하고 탑승' : '구매하고 탑승'}
              </button>
            ) : (
              <b>최고 단계 달성!</b>
            )}
          </div>
          {cost > 0 && <p>보석하트 {cost.toLocaleString()}개가 더 필요해요.</p>}
        </>
      )}
    </section>
  )
}

function Pedal({ gas, controls, airborne }) {
  const key = gas ? 'gas' : 'brake'
  const release = (e) => {
    if (controls.current[key] === e.pointerId) delete controls.current[key]
  }
  return (
    <button
      className={key}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.currentTarget.setPointerCapture(e.pointerId)
        controls.current[key] = e.pointerId
      }}
      onPointerCancel={release}
      onPointerUp={release}
      onLostPointerCapture={release}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') controls.current[key] = 'key'
      }}
      onKeyUp={() => delete controls.current[key]}
      onBlur={() => {
        if (controls.current[key] === 'key') delete controls.current[key]
      }}
    >
      {airborne ? (
        gas ? (
          <>
            <RotateCcw /> 뒤로 회전
          </>
        ) : (
          <>
            <RotateCw /> 앞으로 회전
          </>
        )
      ) : gas ? (
        <>
          <ArrowBigRight />
          가속
        </>
      ) : (
        <>
          <ArrowBigLeft />
          브레이크 · 후진
        </>
      )}
    </button>
  )
}
export function Drive(props) {
  const { me, saving, send, pulse } = props
  const garage = me.garage ?? garageStart()
  const [phase, show] = useState('ready')
  const [track, choose] = useState(tracks[0].id)
  const [airborne, setAirborne] = useState(false)
  const [motion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)'))
  const [record, setRecord] = useState(null)
  const [savingResult, mark] = useState('')
  const liveScore = useRef(),
    pressed = useRef(null),
    meter = useRef(),
    remaining = useRef()
  const scene = useRef(),
    controls = useRef({}),
    run = useRef(null)
  const clock = useRef(),
    meters = useRef(),
    speed = useRef(),
    gems = useRef(),
    warning = useRef(),
    reward = useRef(),
    trick = useRef()
  const running = phase === 'running'
  const busy = running || phase === 'paused' || phase === 'loading'
  const car = garage.selected,
    level = garage.levels[car]
  function paint(s, pose = s, brake = false, impact = 0) {
    drawRoad(scene.current, s, pose, brake, 0, {
      motion: !motion.matches,
      impact: motion.matches ? 0 : impact,
    })
    clock.current.textContent = Math.ceil((s.ticks * stepMs) / 1000) + '초'
    meters.current.textContent = Math.floor(s.x) + 'm'
    if (liveScore.current) liveScore.current.textContent = s.score.toLocaleString()
    speed.current.textContent = Math.round(s.v * 3.6) + ' km/h'
    gems.current.textContent = s.gems
    if (meter.current) {
      const delta = wrapAngle(pose.angle - roadPitch(pose.x, s.track))
      const percent = s.air
        ? 50 + Math.max(-48, Math.min(48, (delta * 100) / Math.PI))
        : Math.min(100, 100 * s.stress)
      meter.current.style.setProperty('--position', percent + '%')
      const upcoming = s.items[s.next]
      remaining.current.textContent = upcoming
        ? (upcoming.type === 'clock' ? '시계' : '보석') +
          '까지 ' +
          Math.ceil(upcoming.x - s.x) +
          'm'
        : '결승 구간'
    }
    const badge = warning.current
    badge.hidden = !!s.over || (!s.air && s.stress < liftWarning)
    if (s.air) {
      const turns = Math.floor(Math.abs(pose.angle - s.startAngle) / (2 * Math.PI))
      badge.textContent = turns ? turns + '바퀴 회전!' : '공중 ' + s.air.toFixed(1) + '초'
    } else if (!badge.hidden) badge.textContent = '앞바퀴가 떠요! 가속을 놓아요'
  }
  function announce(badge, text) {
    badge.getAnimations().forEach((a) => a.cancel())
    badge.textContent = text
    badge.animate(
      [
        { opacity: 1 },
        { opacity: 1, offset: 0.5 },
        { opacity: 0, transform: motion.matches ? 'none' : 'translateY(-6px)' },
      ],
      1050,
    )
  }
  async function save(cmd) {
    mark('saving')
    const ok = await send(cmd)
    mark(ok ? 'saved' : 'error')
  }
  function finish(stop) {
    const r = run.current
    if (!r || r.done) return
    r.done = true
    const s = r.state
    const cmd = { type: 'finishDrive', id: r.id, inputs: r.inputs, stop }
    if (s.over === 'flip') pulse('flip')
    setAirborne(false)
    setRecord({
      score: s.score,
      gems: s.gems,
      reason: s.over,
      crash: s.crash,
      flips: s.flips,
      jumps: s.jumps,
      cmd,
    })
    show('done')
    if (r.inputs) save(cmd)
    else mark('saved')
  }
  async function begin() {
    if (saving) return
    run.current = null
    show('loading')
    if (await send({ type: 'startDrive', track, physics: physicsVersion })) {
      setRecord(null)
      mark('')
      show('running')
    } else show('ready')
  }
  useEffect(() => {
    if (phase === 'done' && record?.reason === 'flip' && !motion.matches) {
      let frame
      const state = run.current.state
      const start = performance.now()
      function tumble(now) {
        const t = Math.min(1, Math.max(0, now - start) / 450)
        drawRoad(scene.current, state, state, false, t)
        if (t < 1) frame = requestAnimationFrame(tumble)
      }
      frame = requestAnimationFrame(tumble)
      return () => cancelAnimationFrame(frame)
    }
    if (phase === 'ready') {
      paint(startDrive({ id: 'abc11223', track, car, level }))
    }
  }, [phase, track, car, level])
  useEffect(() => {
    if (!running) return
    if (!run.current) {
      if (!me.ride) {
        show('ready')
        return
      }
      run.current = { id: me.ride.id, state: startDrive(me.ride), inputs: '' }
    }
    const r = run.current,
      s = r.state
    let raf,
      prev = performance.now(),
      acc = 0,
      landedAt = -1000
    const previous = { x: s.x, y: s.y, angle: s.angle }
    function loop(now) {
      acc += Math.min(250, Math.max(0, now - prev))
      prev = now
      const { gas, brake, right, left } = controls.current
      const pedal = brake != null || left ? '2' : gas != null || right ? '1' : '0'
      while (acc >= stepMs) {
        acc -= stepMs
        previous.x = s.x
        previous.y = s.y
        previous.angle = s.angle
        const wasAir = !!s.air
        r.inputs += pedal
        const item = advanceDrive(s, pedal)
        if (wasAir !== !!s.air) setAirborne(!!s.air)
        if (!wasAir && s.air) pulse('jump')
        const landing = s.landing
        if (landing && landing.time > 0.12) {
          landedAt = now
          pulse(landing.flips ? 'stunt' : 'touchDown')
          if (landing.flips) {
            const direction = landing.backward ? '뒤로' : '앞으로'
            announce(
              trick.current,
              `${direction} ${landing.flips}바퀴 +${landing.flips * flipBonus}점`,
            )
          } else if (landing.perfect) announce(trick.current, '깔끔한 착지!')
        }
        if (item) {
          pulse(item)
          announce(reward.current, item === 'gem' ? '보석하트 +1' : '시간 +5초')
        }
        if (s.over) {
          paint(s)
          finish(false)
          return
        }
      }
      const f = acc / stepMs
      paint(
        s,
        {
          x: previous.x + (s.x - previous.x) * f,
          y: previous.y + (s.y - previous.y) * f,
          angle: previous.angle + wrapAngle(s.angle - previous.angle) * f,
        },
        pedal === '2',
        Math.max(0, 1 - (now - landedAt) / 350),
      )
      raf = requestAnimationFrame(loop)
    }
    function key(e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault()
        controls.current[e.key === 'ArrowRight' ? 'right' : 'left'] = e.type === 'keydown'
      }
    }
    function pause() {
      if (!r.done) show('paused')
    }
    function hide() {
      if (document.hidden) pause()
    }
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('blur', pause)
    document.addEventListener('visibilitychange', hide)
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      controls.current = {}
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('blur', pause)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [running])
  useEffect(
    () => () => {
      const r = run.current
      if (r && !r.done && r.inputs)
        send({ type: 'finishDrive', id: r.id, inputs: r.inputs, stop: true })
    },
    [],
  )
  if (phase === 'garage')
    return (
      <div className="garden">
        <Garage {...props} garage={garage} back={() => show('ready')} />
      </div>
    )
  return (
    <section
      className="garden drive"
      data-air={airborne}
      data-editing={busy || undefined}
      onPointerDownCapture={(e) => {
        pressed.current = e.target.closest('button')
      }}
      onClickCapture={(e) => {
        // A touch that ends after a crash must not tap the new replay button.
        if (e.detail && pressed.current !== e.target.closest('button')) {
          e.stopPropagation()
          e.preventDefault()
        }
      }}
    >
      <div className="title">
        {busy ? (
          <button
            className="text"
            aria-label={running ? '일시 정지' : '계속 달리기'}
            disabled={phase === 'loading'}
            onClick={() => show(running ? 'paused' : 'running')}
          >
            {running ? <Pause /> : <Play />}
          </button>
        ) : (
          <button
            className="text"
            disabled={!!saving}
            aria-label="차고"
            onClick={() => show('garage')}
          >
            <Warehouse />
            차고
          </button>
        )}
      </div>
      <Scores
        me={me}
        other={props.other}
        open={props.open}
        liveScore={busy ? liveScore : null}
        field="drive"
      />
      {phase === 'ready' && (
        <div className="routes">
          {tracks.map((t) => (
            <button key={t.id} aria-pressed={t.id === track} onClick={() => choose(t.id)}>
              {t.name}
            </button>
          ))}
        </div>
      )}
      <div className="drive-scene">
        <canvas ref={scene} width="960" height="690" aria-label="몽돌 드라이브" />
        <div className="dashboard">
          <b>
            <Timer size={16} />
            <span ref={clock} />
          </b>
          <b ref={meters} />
          <b>
            <Jewel />
            <span ref={gems} />
          </b>
        </div>
        <b className="velocity" ref={speed} />
        <b className="warning" hidden ref={warning} />
        <b className="pickup" ref={reward} />
        <b className="pickup trick" ref={trick} />
        {phase === 'paused' && (
          <div className="race-result">
            <h3>잠시 멈췄어요</h3>
            <button className="primary" onClick={() => show('running')}>
              계속 달리기
            </button>
            <button className="text" onClick={() => finish(true)}>
              여기까지 저장
            </button>
          </div>
        )}
        {phase === 'done' && record && (
          <div className={'race-result ' + record.reason} role="status">
            <h3>
              {record.reason === 'flip'
                ? {
                    roof: '지붕으로 착지했어요!',
                    nose: '앞으로 고꾸라졌어요!',
                    tail: '뒤로 넘어졌어요!',
                    wheelie: '가속하다 뒤집혔어요!',
                  }[record.crash]
                : record.reason === 'time'
                  ? '시간이 다 됐어요!'
                  : '주행 완료'}
            </h3>
            <strong>{record.score.toLocaleString()}점</strong>
            {record.crash === 'wheelie' && <small>앞바퀴가 들리면 가속을 잠깐 놓아요.</small>}
            {record.jumps > 0 && (
              <small>
                점프 {record.jumps}회
                {record.flips > 0 && ' · 회전 보너스 +' + record.flips * flipBonus + '점'}
              </small>
            )}
            {savingResult === 'error' ? (
              <button className="text" onClick={() => save(record.cmd)}>
                다시 저장
              </button>
            ) : (
              <span>
                {savingResult === 'saving' ? '기록 저장 중…' : '보석하트 +' + record.gems + '개'}
              </span>
            )}
          </div>
        )}
      </div>
      {busy && (
        <div className="drive-balance">
          <b>{airborne ? '착지 각도' : '앞바퀴'}</b>
          <div>
            <i ref={meter} />
          </div>
          <span ref={remaining} />
        </div>
      )}
      {busy ? (
        <div className="pedals">
          <Pedal airborne={airborne} controls={controls} />
          <Pedal airborne={airborne} controls={controls} gas />
        </div>
      ) : (
        <div className="race-actions">
          <button onClick={() => show(phase === 'done' ? 'ready' : 'garage')} disabled={!!saving}>
            {phase === 'done' ? (
              '코스 선택'
            ) : (
              <>
                {cars.find((v) => v.id === car).name} · {level}단계
              </>
            )}
          </button>
          <button className="primary" disabled={!!saving} onClick={begin}>
            {phase === 'done' ? (
              <>
                <RotateCcw size={18} />
                다시 달리기
              </>
            ) : (
              <>
                <Play size={18} fill="white" />
                출발
              </>
            )}
          </button>
        </div>
      )}
      <p className="garden-hint">
        {busy
          ? airborne
            ? '손을 떼면 회전이 느려져요. 초록색에 맞춰 착지해요.'
            : '앞바퀴가 들리면 가속을 놓거나 브레이크를 밟아요.'
          : '1m당 1점 · 회전 착지 +' + flipBonus + '점 · 시계 +5초'}
      </p>
      {!busy && (
        <p className="drive-help">
          가속을 계속 누르면 평지에서도 뒤집혀요. 점프하면 왼쪽은 앞회전, 오른쪽은 뒤회전! 키보드는
          ←, →로 조작해요.
        </p>
      )}
    </section>
  )
}
