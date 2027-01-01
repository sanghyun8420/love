import React, { useEffect, useRef, useState } from 'react'
import { Blocks, Scores } from './Garden'
import { FRUITS, drawFruit } from './melon/fruits.js'
import { advance, restore, startTurn } from './melon/round'
import { RotateCcw, MoveHorizontal } from 'lucide-react'

function Melon(props) {
  const { me, send, saving } = props
  const game = me.melon
  const canvas = useRef(null),
    aim = useRef(300),
    playing = useRef(null)
  const [busy, setBusy] = useState(false)
  const [confirm, ask] = useState(false)
  const over = game.state?.state === 'over'
  const gameRef = useRef(game)
  gameRef.current = game
  useEffect(() => {
    const el = canvas.current
    const ctx = el.getContext('2d')
    let raf,
      prev = 0,
      cached,
      stamp
    function draw(now) {
      raf = requestAnimationFrame(draw)
      if (document.hidden) {
        prev = now
        return
      }
      const current = gameRef.current
      const play = playing.current
      const key = current.turn + '-' + aim.current
      if (!play && stamp === key) return
      if (!cached || cached.turn !== current.turn)
        cached = { turn: current.turn, world: restore(current) }
      let world = cached.world
      if (play) {
        world = play.world
        const elapsed = Math.min(64, Math.max(0, now - prev))
        play.time += elapsed
        while (play.time >= 1000 / 60 && !play.finished) {
          play.time -= 1000 / 60
          play.finished = !advance(world, ++play.frame)
        }
        if (play.finished && play.saved) {
          playing.current = null
          setBusy(false)
        }
      }
      stamp = play ? null : key
      prev = now
      if (!world) return
      ctx.setTransform(1.5, 0, 0, 1.5, 0, 0)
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
      if (!play && world.state === 'playing') {
        const r = FRUITS[current.current].radius
        const x = Math.min(592 - r, Math.max(8 + r, aim.current))
        ctx.strokeStyle = '#8acabb'
        ctx.beginPath()
        ctx.moveTo(x, 65)
        ctx.lineTo(x, 708)
        ctx.stroke()
        drawFruit(ctx, current.current, x, 46, r)
      }
      ctx.restore()
      for (const body of world.bodies) {
        drawFruit(ctx, body.level, body.x, body.y, body.r, body.angle)
      }
      if (play) {
        for (const p of play.effects) {
          const life = play.frame - p.frame
          if (life > 40) continue
          ctx.save()
          ctx.globalAlpha = 1 - life / 40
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
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])
  async function act(action) {
    if (playing.current || saving || confirm || over) return
    const play = { time: 0, frame: 0, effects: [], saved: false }
    play.world = restore(game, (p) => play.effects.push({ ...p, frame: play.frame }))
    if (!play.world || !startTurn(play.world, game, action, aim.current)) return
    setBusy(true)
    playing.current = play
    await send({ type: 'melon', action, x: aim.current, turn: game.turn })
    play.saved = true
  }
  function point(e) {
    const rect = e.currentTarget.getBoundingClientRect()
    aim.current = Math.min(600, Math.max(0, ((e.clientX - rect.left) * 600) / rect.width))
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
            point(e)
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={point}
          onPointerUp={(e) => {
            point(e)
            act('drop')
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
              e.preventDefault()
              aim.current = Math.max(
                0,
                Math.min(600, aim.current + (e.key === 'ArrowLeft' ? -20 : 20)),
              )
            }
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              act('drop')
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
        <strong>다음 과일　{FRUITS[game.next].name}</strong>
        <button
          onClick={() => act('shake')}
          disabled={!game.shakes || !game.state?.bodies.length || !!saving || busy || over}
        >
          <MoveHorizontal size={18} />
          흔들기 {game.shakes}
        </button>
      </div>
      <p className="garden-hint">
        손가락을 옮기고 떼면 과일이 떨어져요. 같은 과일 두 개를 합쳐 수박을 키워 보세요.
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
