import React from 'react'

export function Planet({ x = 0, y = 0, k = 1 }) {
  return (
    <g
      transform={'translate(' + x + ' ' + y + ') scale(' + k + ') rotate(-18)'}
      stroke="#54507b"
      strokeWidth="2.4"
    >
      <ellipse rx="29" ry="8" fill="#ffdc8d" />
      <circle r="18" fill="#bb9bfe" />
      <path d="M-14-9h28m-28 18h26" stroke="#ffdacb" strokeWidth="4" />
      <path d="M-29 0C-29 13 29 13 29 0L23-4Q23 4 0 4T-23-4Z" fill="#ffdc8d" />
    </g>
  )
}
export function Cloud({ x = 0, y = 0, k = 1 }) {
  return (
    <g
      transform={'translate(' + x + ' ' + y + ') scale(' + k + ')'}
      stroke="#547ba0"
      strokeWidth="2.4"
    >
      <path d="M-17 13C-35 12-32-9-17-7C-11-28 12-26 16-8C34-9 35 11 18 13Z" fill="#fffdf6" />
      <path d="M-21 8H20" stroke="#c2e6fc" strokeWidth="4" />
    </g>
  )
}
const star = 'M0-9l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1Z'
export const ThemePiece = React.memo(function ThemePiece({ slot, space }) {
  const main = space ? '#8784d6' : '#a6d9fa',
    trim = space ? '#534b81' : '#5478a2',
    deep = space ? '#484975' : '#7bbacf'
  const Icon = space ? Planet : Cloud
  const motifs = {
    sofa: (
      <>
        <path d="M23 64v22h10l5-22m96 0 6 22h10V66" fill={trim} />
        <rect x="11" y="18" width="152" height="55" rx="25" fill={deep} />
        {space ? (
          <path d="M12 50Q9 17 41 14Q84-12 132 14Q161 16 162 50Z" fill={main} />
        ) : (
          <path d="M11 54Q1 22 35 18Q60-12 87 13Q118-10 139 19Q176 21 161 60Z" fill="#fffdf5" />
        )}
        {[31, 67, 107, 143].map((x, i) => (
          <path
            key={x}
            d={star}
            transform={'translate(' + x + ' ' + (i === 0 || i === 3 ? 33 : 24) + ') scale(.7)'}
            fill="#ffe981"
            stroke="none"
          />
        ))}
        <rect x="6" y="49" width="162" height="30" rx="13" fill={main} />
        <rect x="15" y="46" width="144" height="19" rx="9" fill={space ? '#c6bafa' : 'white'} />
        <path d="M87 48v14M32 52h43m20 0h45" stroke={space ? '#e9dcff' : '#c2ebff'} />
        <Icon x={50} y={42} k={0.68} />
        <g transform="translate(124 39) rotate(15)">
          <rect
            x="-16"
            y="-14"
            width="32"
            height="30"
            rx="8"
            fill={space ? '#ffbfbc' : '#ffe494'}
          />
          <path d={star} fill="#fff9d8" />
        </g>
        {[2, 148].map((x) => (
          <rect key={x} x={x} y="39" rx="12" width="24" height="40" fill={main} />
        ))}
      </>
    ),
    tv: (
      <>
        <path d="M38 75h40M58 66v9" strokeWidth="5" />
        <rect x="2" y="5" width="112" height="64" rx="12" fill={main} />
        <rect x="8" y="11" width="100" height="50" rx="8" fill={space ? '#323456' : '#7ed3ff'} />
        {space ? (
          <>
            <Planet x={58} y={36} k={1.1} />
            {[20, 86, 37, 94].map((x, i) => (
              <path
                key={x}
                d={star}
                transform={'translate(' + x + ' ' + (i % 2 ? 23 : 46) + ') scale(.5)'}
                fill="#fff6ac"
                stroke="none"
              />
            ))}
          </>
        ) : (
          <>
            {['#fa9e9b', '#ffe682', '#78cfac', '#9992ef'].map((color, i) => (
              <path
                key={i}
                d="M24 51a34 34 0 0 1 68 0"
                transform={'translate(0 ' + i * 5 + ')'}
                stroke={color}
                strokeWidth="6"
              />
            ))}
            <Cloud x={29} y={48} k={0.69} />
            <Cloud x={84} y={47} k={0.68} />
          </>
        )}
        <path d="M52 65h12" stroke="white" />
      </>
    ),
    console: (
      <>
        <rect x="2" y="6" width="56" height="33" rx="8" fill={main} />
        <rect x="12" y="9" width="35" height="25" rx="5" fill={deep} />
        <path d="M17 28l7-9 6 6 4-4 6 7" stroke={space ? '#ffd281' : '#8dfadc'} />
        <circle cx="34" cy="16" r="3" fill="white" stroke="none" />
        <path d="M5 20h5m-2-3v6M51 18v3" />
        <path d="M41 35q-1-20 12-15h9q13-6 14 17-1 9-10-1H52q-11 10-11-1Z" fill="#fffbec" />
        <path d="M49 26v6m-3-3h6" />
        <circle cx="67" cy="28" r="3" fill="#ff8c9c" />
      </>
    ),
    plant: space ? (
      <g>
        <ellipse cx="31" cy="102" rx="27" ry="5" fill={deep} />
        <path d="M17 60Q2 64 5 96L27 80H36L56 96Q60 67 42 60" fill={main} />
        <path d="M20 78q10 41 22 0" fill="#ffc663" />
        <path d="M16 80Q3 31 31 4Q58 30 46 80Z" fill="#fffdf2" />
        <path d="M17 26Q20 14 31 4Q41 13 45 26Z" fill="#ff9693" />
        <circle cx="31" cy="48" r="11" fill="#9fdaec" />
        <path d="M26 46l4-4" stroke="white" />
      </g>
    ) : (
      <g>
        <path d="M20 72C-38-19 104-19 41 72L36 90H25Z" fill="#ffb58e" />
        <path d="M26 72C-4-17 66-17 35 72Z" fill="#fff6d3" />
        <path d="M8 49Q28 59 53 49L41 72H20Z" fill="#faa2b6" />
        <rect x="19" y="84" width="24" height="20" rx="4" fill="#e6b179" />
        <Cloud x={43} y={22} k={0.48} />
      </g>
    ),
    lamp: (
      <>
        <rect x="5" y="123" width="40" height="8" rx="4" fill={main} />
        <path d="M25 122V48" strokeWidth="5" />
        <path d="M32 43v29" />
        <circle cx="32" cy="73" r="3" fill="#ffa975" />
        {space ? (
          <Planet x={25} y={32} k={0.8} />
        ) : (
          <g>
            <circle cx="25" cy="26" r="18" fill="#ffe482" />
            <Cloud x={24} y={40} k={0.77} />
          </g>
        )}
      </>
    ),
    art: (
      <>
        <rect x="2" y="3" width="56" height="52" rx="12" fill="#ffdf96" />
        <rect x="7" y="8" width="46" height="41" rx="7" fill={deep} />
        {space ? (
          <>
            <path d="M15 34l12-16 8 12 10 10-21-1Z" stroke="#fff7a9" />
            {[
              [15, 34],
              [27, 18],
              [35, 30],
              [45, 40],
              [24, 39],
            ].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="3" fill="white" stroke="none" />
            ))}
          </>
        ) : (
          <path d="M12 28l36-13-10 26-10-8-5 5v-7l18-12-20 10Z" fill="white" />
        )}
      </>
    ),
    rug: (
      <>
        <ellipse cx="171" cy="27" rx="168" ry="24" fill={main} />
        <ellipse
          cx="171"
          cy="27"
          rx="152"
          ry="18"
          fill={space ? '#626299' : '#fff6c9'}
          strokeDasharray="5 6"
        />
        {[77, 124, 171, 218, 265].map((x) => (
          <path
            key={x}
            d={star}
            fill={space ? '#ffde86' : '#faa4aa'}
            transform={'translate(' + x + ' 27) scale(1.25 .82)'}
          />
        ))}
      </>
    ),
    table: (
      <>
        <path d="M18 24v25h8l4-23m34 0 4 23h8V24" fill={deep} />
        <ellipse cx="47" cy="26" rx="45" ry="15" fill={main} />
        <ellipse cx="47" cy="21" rx="45" ry="14" fill={space ? '#dedbff' : 'white'} />
        <path d="M34 12h24q0 17-12 17T34 12m25 2q14 0 0 10" fill={space ? '#958cde' : '#ffdf97'} />
        <path d="M40 7q3-2 0-5m10 5q3-2 0-5" stroke="#fff8d1" strokeWidth="3" />
      </>
    ),
  }
  return <g stroke={trim}>{motifs[slot]}</g>
})
