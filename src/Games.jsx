import React, { useEffect, useRef, useState } from 'react'
import { Blocks, Scores } from './Garden'
import { FRUITS, drawFruit } from './melon/fruits.js'
import { advance, restore, startTurn, finishTurn } from './melon/round'
import { RotateCcw, MoveHorizontal, Gauge } from 'lucide-react'

// Cache each fruit's vector art once per canvas, then rotate the bitmap for
// each body. Rerasterizing every path and gradient dominated busy boards.
function makePainter(ctx) {
  const images = []
  return (level, x, y, r, angle = 0) => {
    let img = images[level]
    if (!img) {
      img = document.createElement('canvas')
      const extent = Math.ceil(r * 1.42)
      img.width = img.height = extent * 4
      drawFruit(img.getContext('2d'), level, extent * 2, extent * 2, r * 2)
      images[level] = img
    }
    const edge = img.width / 4
    ctx.save()
    ctx.translate(x, y)
    if (angle) ctx.rotate(angle)
    ctx.drawImage(img, -edge, -edge, 2 * edge, 2 * edge)
    ctx.restore()
  }
}

const speeds = [1, 1.2, 1.4, 1.7, 2.15]
const speedKey = 'mongdol-melon-speed'
function readSpeed() {
  try {
    const value = Number(localStorage.getItem(speedKey))
    if (speeds.includes(value)) return value
  } catch {}
  return 1.4
}

function Melon(props) {
  const { me, send, saving, beginMove } = props
  const game = me.melon
  const [speed, setSpeed] = useState(readSpeed)
  const rate = useRef(speed)
  function pace(e) {
    rate.current = Number(e.target.value)
    setSpeed(rate.current)
    try {
      localStorage.setItem(speedKey, String(rate.current))
    } catch {}
  }
  const canvas = useRef(null),
    aim = useRef(300),
    playing = useRef(null)
  const queued = useRef(null),
    pointer = useRef(null),
    wake = useRef(null)
  const [busy, setBusy] = useState(false)
  const [confirm, ask] = useState(false)
  const over = game.state?.state === 'over'
  const waiting = saving >= 6
  const gameRef = useRef(game)
  gameRef.current = game
  useEffect(() => {
    const el = canvas.current
    const ctx = el.getContext('2d')
    const fruit = makePainter(ctx)
    let raf = 0,
      cached
    function schedule() {
      if (!raf) raf = requestAnimationFrame(draw)
    }
    function draw(now) {
      raf = 0
      const current = gameRef.current
      const play = playing.current
      let world
      if (play) {
        world = play.world
        const dt = Math.min(64, Math.max(0, now - play.prev))
        play.prev = now
        // Preserve fixed physics steps and the full overflow countdown.
        play.time += dt * (world.danger ? 1 : rate.current)
        while (play.time >= 1000 / 60) {
          play.time -= 1000 / 60
          if (!advance(world, ++play.frame)) {
            const next = finishTurn(play.game, world, play.action)
            const valid = play.project(next)
            if (!valid || world.state === 'over') queued.current = null
            playing.current = null
            setBusy(false)
            break
          }
        }
        schedule()
      } else {
        if (!cached || cached.turn !== current.turn)
          cached = { turn: current.turn, world: restore(current) }
        world = cached.world
      }
      if (!world) return
      ctx.setTransform(el.width / 600, 0, 0, el.height / 720, 0, 0)
      ctx.clearRect(0, 0, 600, 720)
      ctx.save()
      ctx.strokeStyle = world.danger ? '#e74056' : '#f49d96'
      ctx.setLineDash([10, 8])
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(0, 90)
      ctx.lineTo(600, 90)
      ctx.stroke()
      ctx.fillStyle = '#db695f'
      ctx.font = 'bold 20px sans-serif'
      ctx.fillText('MAX', 14, 80)
      if ((!play || play.frame >= 26) && world.state === 'playing' && !world.danger) {
        const level = play
          ? play.action === 'drop'
            ? play.game.next
            : play.game.current
          : current.current
        const r = FRUITS[level].radius
        const x = Math.min(592 - r, Math.max(8 + r, queued.current?.x ?? aim.current))
        ctx.strokeStyle = queued.current ? '#ed8c99' : '#8acabb'
        ctx.beginPath()
        ctx.moveTo(x, 65)
        ctx.lineTo(x, 708)
        ctx.stroke()
        fruit(level, x, 46, r)
      }
      ctx.restore()
      for (const body of world.bodies) fruit(body.level, body.x, body.y, body.r, body.angle)
      if (play) {
        for (const p of play.effects) {
          const life = play.frame - p.frame
          if (life > 45) continue
          ctx.save()
          ctx.globalAlpha = 1 - life / 45
          ctx.font = '900 32px sans-serif'
          ctx.fillStyle = '#238b70'
          ctx.lineWidth = 6
          ctx.strokeStyle = 'white'
          ctx.strokeText('+' + p.points, p.x - 12, p.y - 26 - life)
          ctx.fillText('+' + p.points, p.x - 12, p.y - 26 - life)
          ctx.restore()
        }
      }
      if (world.danger && world.state === 'playing') {
        ctx.fillStyle = '#e06668'
        ctx.font = 'bold 38px sans-serif'
        ctx.fillText(Math.ceil((1 - world.danger) * 3) + '초', 260, 62)
      }
    }
    wake.current = schedule
    schedule()
    return () => {
      cancelAnimationFrame(raf)
      wake.current = null
    }
  }, [])
  useEffect(() => {
    wake.current?.()
  }, [game.turn])
  function act(action, x = aim.current) {
    if (confirm || over || waiting) return
    if (playing.current) {
      if (action === 'drop' && !playing.current.world.danger) queued.current = { x }
      return
    }
    const play = { time: 0, frame: 0, effects: [], game, action, prev: performance.now() }
    play.world = restore(game, (p) => play.effects.push({ ...p, frame: play.frame }))
    if (!play.world || !startTurn(play.world, game, action, x)) return
    play.project = beginMove({ type: 'melon', action, x, turn: game.turn })
    if (!play.project) return
    playing.current = play
    setBusy(true)
    wake.current?.()
  }
  useEffect(() => {
    if (!queued.current || busy || waiting) return
    const { x } = queued.current
    queued.current = null
    act('drop', x)
  }, [busy, waiting, game.turn])
  function point(e) {
    if (pointer.current !== e.pointerId && e.pointerType !== 'mouse') return
    const rect = e.currentTarget.getBoundingClientRect()
    aim.current = Math.min(600, Math.max(0, ((e.clientX - rect.left) * 600) / rect.width))
    wake.current?.()
  }
  return (
    <div className="garden orchard">
      <div className="title">
        <h1>수박정원</h1>
        <button className="text" onClick={() => ask(true)} disabled={busy || saving > 0}>
          <RotateCcw size={15} />새 판
        </button>
      </div>
      <Scores {...props} field="melon" />
      <div className="basket">
        <canvas
          ref={canvas}
          width="900"
          height="1080"
          tabIndex={0}
          role="button"
          aria-label="과일 놓기"
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            pointer.current = e.pointerId
            point(e)
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={point}
          onPointerCancel={(e) => {
            if (e.pointerId === pointer.current) pointer.current = null
          }}
          onLostPointerCapture={(e) => {
            if (e.pointerId === pointer.current) pointer.current = null
          }}
          onContextMenu={(e) => e.preventDefault()}
          onPointerUp={(e) => {
            if (e.pointerId !== pointer.current) return
            point(e)
            pointer.current = null
            act('drop')
          }}
          onKeyDown={(e) => {
            wake.current?.()
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault()
              aim.current = Math.max(
                0,
                Math.min(600, aim.current + (e.key === 'ArrowLeft' ? -20 : 20)),
              )
            }
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              if (!e.repeat) act('drop')
            }
          }}
        />
        {(confirm || (over && !busy)) && (
          <div className="garden-overlay">
            <div className="card">
              <h2>{over ? '이번 수확은 ' + game.score + '점!' : '새 과일을 심을까요?'}</h2>
              <p>최고 기록 {game.best}점은 남아요.</p>
              <button
                disabled={!!saving}
                className="primary"
                onClick={async () => {
                  if (await send({ type: 'melon', action: 'restart', turn: game.turn })) ask(false)
                }}
              >
                다시 시작
              </button>
              {!over && (
                <button className="text" onClick={() => ask(false)}>
                  이어서 하기
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      <div className="orchard-tools">
        <strong>
          다음 <span>과일 </span>
          {FRUITS[game.next].name}
        </strong>
        <label className="fruit-speed">
          <Gauge size={16} aria-hidden="true" />
          <select aria-label="과일 낙하 속도" value={speed} onChange={pace}>
            {speeds.map((n) => (
              <option key={n} value={n}>
                {n}배
              </option>
            ))}
          </select>
        </label>
        <button
          onClick={() => act('shake')}
          disabled={!game.shakes || !game.state?.bodies.length || waiting || busy || over}
        >
          <MoveHorizontal size={18} />
          흔들기 {game.shakes}
        </button>
      </div>
      <p className="garden-hint">
        {waiting
          ? '저장 중이에요…'
          : '손을 떼면 과일이 떨어져요. 같은 과일 한 쌍을 합칠 때마다 보석하트 +1'}
      </p>
    </div>
  )
}
export function Games(props) {
  const [melon, set] = useState(() => {
    try {
      return sessionStorage.getItem('mongdol-game') === 'melon'
    } catch {
      return false
    }
  })
  function game(value) {
    set(value)
    try {
      sessionStorage.setItem('mongdol-game', value ? 'melon' : 'blocks')
    } catch {}
  }
  return (
    <>
      <div className="switch game-switch">
        <button className={!melon ? 'active' : ''} onClick={() => game(false)}>
          ⭐ 별돌 정원
        </button>
        <button className={melon ? 'active' : ''} onClick={() => game(true)}>
          🍉 수박정원
        </button>
      </div>
      {melon ? <Melon {...props} /> : <Blocks {...props} />}
    </>
  )
}
