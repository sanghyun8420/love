import React, { useRef, useState } from 'react'
import { RotateCcw, Star, Trophy } from 'lucide-react'
import { Stone } from './Art'
import { grip, snap } from './blockTouch'
import { shapes, size, squares } from './puzzle'

function Piece({ id }) {
  const shape = shapes[id]
  const cols = Math.max(...shape.map((p) => p[0])) + 1
  const rows = Math.max(...shape.map((p) => p[1])) + 1
  return (
    <span
      className="shape"
      style={{
        gridTemplateColumns: 'repeat(' + cols + ',1fr)',
        gridTemplateRows: 'repeat(' + rows + ',1fr)',
      }}
    >
      {shape.map(([x, y], i) => (
        <i
          key={i}
          className={'block b' + ((id % 6) + 1)}
          style={{ gridColumn: x + 1, gridRow: y + 1 }}
        />
      ))}
    </span>
  )
}
export function Blocks({ me, other, send, saving, open, notify }) {
  const g = me.game
  const [selection, choose] = useState(null)
  const [preview, setPreview] = useState(null)
  const [reset, ask] = useState(false)
  const [played, setPlayed] = useState(false)
  const grid = useRef(null),
    drag = useRef(null)
  const slot = g.tray[selection] === null ? null : selection
  const fits = slot === null ? null : squares(g.board, g.tray[slot], preview)
  const invalid =
    !fits && slot !== null && preview !== null
      ? shapes[g.tray[slot]]?.flatMap(([x, y]) =>
          (preview % size) + x < size ? [preview + x + y * size] : [],
        )
      : null
  const [moving, showDrag] = useState(null)
  const [pending, hold] = useState(null)
  const locked = useRef(false)
  const projected = pending?.turn === g.turn ? pending : null
  const flight = moving && moving.turn === g.turn && slot === moving.i ? moving : null
  function start(e, i) {
    if (saving || locked.current || drag.current || g.over || !e.isPrimary || e.button !== 0) return
    const origin = e.currentTarget.querySelector('.shape').getBoundingClientRect()
    const [first, second] = grid.current.children
    const { left, top, width: cell } = first.getBoundingClientRect()
    const pitch = second.getBoundingClientRect().left - left
    choose(i)
    setPreview(null)
    drag.current = {
      id: e.pointerId,
      i,
      x: e.clientX,
      y: e.clientY,
      turn: g.turn,
      anchor: grip(g.tray[i], origin, e.clientX, e.clientY),
      box: { left, top, pitch, cell },
      last: null,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function follow(e) {
    const d = drag.current
    if (d?.id !== e.pointerId || d.turn !== g.turn) return
    if (!d.active && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return
    d.active = true
    const { dx, dy } = d.anchor
    const { pitch, cell } = d.box
    d.last = snap(d.box, d.anchor, e.clientX, e.clientY, d.last)
    setPreview(d.last)
    showDrag({
      turn: d.turn,
      i: d.i,
      cell,
      pitch,
      x: e.clientX - dx * pitch - cell / 2,
      y: e.clientY - dy * pitch - cell / 2,
    })
  }
  function clear(e) {
    if (drag.current?.id !== e.pointerId) return
    drag.current = null
    showDrag(null)
    setPreview(null)
  }
  async function put(i, index) {
    if (saving || locked.current || g.over || reset) return
    if (i === null) return notify('아래에서 조각을 먼저 골라 주세요.')
    const cells = squares(g.board, g.tray[i], index)
    if (!cells) return notify('빈칸에 맞춰 놓아 주세요.')
    locked.current = true
    choose(null)
    hold({ turn: g.turn, slot: i, cells, color: (g.tray[i] % 6) + 1 })
    try {
      if (await send({ type: 'move', turn: g.turn, slot: i, index })) setPlayed(true)
      else choose(i)
    } finally {
      hold(null)
      locked.current = false
    }
  }
  function end(e) {
    const d = drag.current
    if (d?.id !== e.pointerId) return
    follow(e)
    clear(e)
    if (d.turn === g.turn && d.active && d.last !== null) put(d.i, d.last)
  }
  async function restart() {
    if (await send({ type: 'restart', turn: g.turn })) {
      choose(null)
      ask(false)
      setPlayed(false)
    }
  }
  return (
    <section className="garden">
      <div className="title">
        <h1>별돌 정원</h1>
        <button className="text" disabled={!!saving} onClick={() => ask(!reset)}>
          <RotateCcw size={15} />새 판
        </button>
      </div>
      <Scores {...{ me, other, open }} field="game" />
      <div className="garden-board">
        <div
          ref={grid}
          className="plots"
          onPointerLeave={() => {
            if (!drag.current) setPreview(null)
          }}
        >
          {g.board.map((value, i) => (
            <button
              key={i}
              aria-label={Math.floor(i / size) + 1 + '행 ' + ((i % size) + 1) + '열'}
              disabled={!!value || !!saving || reset || g.over}
              className={
                'plot ' +
                (value ? 'block b' + value : '') +
                (projected?.cells.includes(i) ? ' block b' + projected.color : '') +
                (fits?.includes(i) ? ' ghost b' + ((g.tray[slot] % 6) + 1) : '') +
                (invalid?.includes(i) ? ' invalid' : '')
              }
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse' && slot !== null) setPreview(i)
              }}
              onClick={() => {
                setPreview(null)
                put(slot, i)
              }}
            >
              {g.star === i && <Star size={20} fill="#ffe278" color="#ed9948" />}
              {played && g.cleared?.includes(i) && (
                <b key={g.turn} className="burst">
                  ✦
                </b>
              )}
            </button>
          ))}
        </div>
        {(g.over || reset) && (
          <div className="garden-overlay">
            <div className="card">
              <Stone {...me} happy />
              <h2>{g.over ? '정원 가득 ' + g.score + '점!' : '새 판을 시작할까요?'}</h2>
              <p>최고 기록 {g.best}점은 그대로 남아요.</p>
              <button className="primary" disabled={!!saving} onClick={restart}>
                다시 시작
              </button>
              {!g.over && (
                <button className="text" onClick={() => ask(false)}>
                  이어서 하기
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      {flight && !fits && (
        <div
          className="moving-piece"
          aria-hidden="true"
          style={{
            left: flight.x,
            top: flight.y,
            '--piece-size': flight.cell + 'px',
            '--piece-space': flight.pitch - flight.cell + 'px',
          }}
        >
          <Piece id={g.tray[slot]} />
        </div>
      )}
      <div className="rack" data-editing={slot !== null ? 'true' : undefined}>
        {g.tray.map((id, i) => (
          <button
            className={i === slot ? (flight ? 'chosen moving' : 'chosen') : ''}
            aria-label={'조각 ' + (i + 1)}
            aria-pressed={slot === i}
            key={i}
            disabled={id === null || g.over || !!saving || reset}
            onPointerDown={(e) => start(e, i)}
            onPointerMove={follow}
            onPointerUp={end}
            onPointerCancel={clear}
            onLostPointerCapture={clear}
            onContextMenu={(e) => e.preventDefault()}
            onClick={(e) => {
              if (!e.detail) choose(i)
            }}
          >
            {id !== null && projected?.slot !== i ? <Piece id={id} /> : <span>✓</span>}
          </button>
        ))}
      </div>
      <p className="garden-hint" aria-live="polite">
        {flight
          ? fits
            ? '색이 표시된 칸에 놓여요.'
            : '빈칸으로 옮겨 주세요.'
          : slot !== null
            ? '하얀 점을 놓을 빈칸을 눌러 주세요.'
            : g.combo
              ? g.combo + '연속 줄 완성!'
              : g.picked
                ? '별을 모았어요! +25점'
                : '조각을 끌어 놓거나 조각과 빈칸을 차례로 눌러요.'}
      </p>
      <details className="garden-rules">
        <summary>점수를 올리는 방법</summary>칸마다 5점, 별을 덮으면 25점을 더 받아요. 가로줄이나
        세로줄을 채우면 줄이 사라지고 한 줄에 50점부터 받아요. 연달아 지우면 줄마다 10점씩 더
        올라가요. 세 조각을 쓰면 새 조각이 나와요. 놓을 자리가 없으면 한 판이 끝나요.
      </details>
    </section>
  )
}

export function Scores({ me, other, open, field }) {
  return (
    <div className="scores">
      {[me, other].map((p, i) =>
        p ? (
          <div key={p.code} className={'score player' + i}>
            <Stone {...p} side={i} />
            <div>
              <span>
                {p.name}
                {!i ? ' · 나' : ''}
              </span>
              <strong>
                {p[field].score.toLocaleString()}
                <small>점</small>
              </strong>
              <small>
                <Trophy size={12} />
                최고 {p[field].best}
              </small>
            </div>
          </div>
        ) : (
          <button key={i} className="score" onClick={() => open('pair')}>
            짝꿍 연결
          </button>
        ),
      )}
    </div>
  )
}
