import React from 'react'
import { House } from './House'
import { interior } from './catalog'

const designs = new Map(interior.map(([name, , , design]) => [name, design]))
export function roomLook(placed, room) {
  return {
    'data-wall': designs.get(placed[room + 'Wall']),
    'data-floor': designs.get(placed[room + 'Floor']),
    'data-fixture':
      room === 'living'
        ? undefined
        : designs.get(placed[room === 'bath' ? 'bathTub' : 'kitchenTop']),
  }
}

function ShelfArt({ design }) {
  const cafe = design === 'cafe'
  const sea = design === 'sea'
  return (
    <svg
      viewBox="0 0 120 61"
      fill="none"
      stroke="#775342"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {design === 'bakery' ? (
        <>
          <path d="M6 43h47l-7 14H12z" fill="#e8a465" />
          <path d="M10 43q-3-13 8-14-2-10 10-10 12-1 11 10 14-1 10 14z" fill="#fff0d5" />
          <path d="M19 29q10 4 18 0" />
          <circle cx="28" cy="15" r="7" fill="#ef7b7e" />
          <path d="M29 9q2-6 9-6" />
          <path d="M65 25h44v25q0 8-8 8H73q-8 0-8-8z" fill="#f28684" />
          <path d="M61 24l6-11h40l7 11q-5 11-13 2-6 8-13 0-7 8-13 0-8 8-14-2z" fill="#ffebca" />
          <path d="M87 50q-20-11-8-15 5-2 8 4 6-9 12-2 4 5-12 13" stroke="none" fill="#fff2d3" />
        </>
      ) : cafe ? (
        <>
          <path d="M8 57l3-47h40l3 47z" fill="#abceb1" />
          <path d="M10 16h40M8 50h45" />
          <ellipse cx="31" cy="33" rx="8" ry="11" fill="#ac7754" transform="rotate(32 31 33)" />
          <path d="M35 24q-8 6-5 11t-4 7" />
          <path d="M101 32q19-6 14 9-2 7-17 6" strokeWidth="5" />
          <path d="M61 27h44q0 29-12 29H74Q61 56 61 27" fill="#ffdfa6" />
          <ellipse cx="83" cy="27" rx="22" ry="5" fill="#b47b59" />
          <path d="M75 18q5-5 1-8m12 8q-4-6 1-13M63 58h45" />
        </>
      ) : sea ? (
        <>
          <path
            d="M11 48V30q-10-15-1-17t10 10v13h7V12q5-15 11 0v14q8-4 8-10t8-4q5 16-15 25v16z"
            fill="#fa928e"
          />
          <path
            d="M87 58Q51 54 55 37q2-7 9-7 0-11 12-11 5-14 19-3 11 0 11 11 13 2 9 14-3 13-28 17"
            fill="#ffd6dd"
          />
          <path d="M64 31l19 21-7-32m12 31 7-34m-4 35 15-23" stroke="#de928f" />
          <path d="M4 47q19-9 51 0l-6 11H12z" fill="#a5d7df" />
        </>
      ) : (
        <>
          <path d="M30 45Q-6 31 5 11q20 2 25 34" fill="#92c88b" />
          <path d="M30 40Q19 5 41 3q7 17-11 37M29 40q13-24 32-21-3 21-32 21" fill="#aed385" />
          <path d="M10 38h44l-5 20H15z" fill="#e9b180" />
          {[0, 1, 2].map((i) => (
            <rect
              key={i}
              x={62 + i * 4}
              width={54 - i * 8}
              height="14"
              y={44 - i * 14}
              rx="7"
              fill={['#fdf1d4', '#a0d9cb', '#fff0e2'][i]}
            />
          ))}
          <path d="M76 38h33m-29-14h24" stroke="#c28870" />
        </>
      )}
    </svg>
  )
}

export function Decor({ bath, shelf }) {
  return (
    <div className="decor" aria-hidden="true">
      <div className="room-window">
        <i />
        <i />
        <b>🪴</b>
      </div>
      <div className="shelf">
        {shelf ? (
          <ShelfArt design={designs.get(shelf)} />
        ) : bath ? (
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
export function Tub() {
  return (
    <div className="tub" aria-hidden="true">
      <span>🐥</span>
    </div>
  )
}

export function RoomPreview({ room = 'living', placed }) {
  const bath = room === 'bath'
  return (
    <div className={'room-preview mini-' + room} {...roomLook(placed, room)} aria-hidden="true">
      {room === 'living' ? (
        <House placed={placed} />
      ) : (
        <div className="mini-room">
          <Decor bath={bath} shelf={placed[room + 'Shelf']} />
          {bath ? (
            <>
              <div className="tub-back" />
              <Tub />
            </>
          ) : (
            <>
              <div className="counter" />
              <div className="plate" />
            </>
          )}
        </div>
      )}
    </div>
  )
}
export function Swatch({ record }) {
  const [, slot, , design] = record
  if (slot.endsWith('Shelf'))
    return (
      <div className="finish-sample shelf-art">
        <ShelfArt design={design} />
      </div>
    )
  if (slot === 'bathTub')
    return (
      <div className="finish-sample" data-fixture={design}>
        <Tub />
      </div>
    )
  if (slot === 'kitchenTop')
    return (
      <div className="finish-sample" data-fixture={design}>
        <div className="counter" />
      </div>
    )
  return (
    <div
      className="finish-sample"
      data-wall={slot === 'wall' ? design : undefined}
      data-floor={slot === 'floor' ? design : undefined}
    />
  )
}
