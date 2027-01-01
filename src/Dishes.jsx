import React from 'react'
const meals = ['엽떡', '불고기', '비빔밥', '돈까스']
export function Dish({ name }) {
  const n = meals.indexOf(name)
  return (
    <svg
      viewBox="0 0 110 95"
      className="dish"
      aria-hidden="true"
      stroke="#74483f"
      strokeWidth="2.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <ellipse cx="55" cy="82" rx="34" ry="6" fill="#71514823" stroke="none" />
      {n < 0 ? (
        <Special name={name} />
      ) : n === 3 ? (
        <>
          <ellipse cx="55" cy="54" rx="51" ry="29" fill="#b8dbef" />
          <ellipse cx="55" cy="49" rx="51" ry="29" fill="#fafaff" />
          <path d="M16 43q-10-13 5-16q4-10 12-4q10-6 13 9l-10 19Z" fill="#a1d66b" />
          <path d="M57 44Q55 19 78 19Q98 20 99 44Q84 56 57 44" fill="#fffceb" />
          <g transform="rotate(-9 54 51)">
            <path d="M17 44Q25 30 69 34Q94 35 91 52Q85 69 27 65Q12 62 17 44Z" fill="#df943d" />
            <path d="M33 35L29 64M50 34L47 65M68 34L65 65M82 37L80 62" />
            <path d="M25 48Q35 42 43 50T64 49T82 47" stroke="#894533" strokeWidth="6" fill="none" />
          </g>
        </>
      ) : (
        <>
          <path d="M6 45Q11 87 55 84Q96 88 104 45Z" fill={['#ff9284', '#c7e1ff', '#9cdbbc'][n]} />
          <ellipse cx="55" cy="42" rx="49" ry="26" fill="#fffbed" />
          <ellipse
            cx="55"
            cy="42"
            rx="43"
            ry="21"
            fill={['#e9492e', '#905237', '#fff2cc'][n]}
            strokeWidth="2"
          />
          {n === 0 && (
            <>
              {[
                [18, 31, 27],
                [40, 26, 12],
                [58, 47, -39],
                [31, 49, -11],
                [64, 30, 9],
                [44, 39, 23],
              ].map(([x, y, r], i) => (
                <rect
                  key={i}
                  x={x}
                  y={y}
                  width="25"
                  height="10"
                  rx="5"
                  transform={'rotate(' + r + ' ' + x + ' ' + y + ')'}
                  fill="#ff9161"
                  stroke="#aa3629"
                  strokeWidth="2"
                />
              ))}
              <ellipse cx="79" cy="40" rx="11" ry="9.5" fill="#fff9d8" />
              <circle cx="79" cy="40" r="5" stroke="none" fill="#ffbf44" />
              <path d="M31 24l7 7M52 39l3-8M29 51l5-3" stroke="#4c9540" strokeWidth="5" />
            </>
          )}
          {n === 1 && (
            <>
              {[21, 42, 65].map((x) => (
                <g key={x} transform={'translate(' + x + ' 27)'}>
                  <path d="M0 18Q-5 5 6 4Q20-7 24 9L21 21Q16 34 0 18" fill="#c58252" />
                  <path d="M5 16l13 -9M9 21l10-7" stroke="#975136" />
                  <path d="M9 9l2 -2M18 2l2-1" stroke="#ffe49b" />
                </g>
              ))}
              <path
                d="M32 26Q30 42 46 42M62 46L74 26"
                stroke="#98d875"
                strokeWidth="5"
                fill="none"
              />
            </>
          )}
          {n === 2 && (
            <>
              <path d="M20 42L31 29M26 48L39 32M32 53L45 39" stroke="#60a844" strokeWidth="6" />
              <path d="M63 27L86 37M61 34L85 45M58 42L80 51" stroke="#ff8c4f" strokeWidth="6" />
              <path d="M43 50L64 55M47 44L69 49" stroke="#b77b4c" strokeWidth="7" />
              <path
                d="M34 34Q30 17 50 20Q61 12 68 24Q84 34 68 42Q54 55 43 44Q32 44 34 34Z"
                fill="#fff"
              />
              <ellipse
                cx="54"
                cy="32"
                rx="10"
                ry="9"
                fill="#ffca3c"
                stroke="#f29d20"
                strokeWidth="2"
              />
            </>
          )}
          <path d="M26 66Q31 73 41 74" stroke="#ffffffe0" strokeWidth="4" />
        </>
      )}
    </svg>
  )
}

function Special({ name }) {
  if (name.endsWith('콘'))
    return (
      <g fill={name === '딸기 콘' ? '#ff9bb0' : '#ad6850'}>
        <path d="M32 43h46L59 86q-4 7-8 0z" fill="#ffc579" />
        <path d="M44 49l20 24m-16 4 20-26m-30 8 23-7" fill="none" stroke="#d78a4e" />
        <path d="M25 42q0-32 30-32t30 32q-2 17-14 8-13 14-20 1-11 15-15 0-9 5-11-9" />
        <path d="M39 28q4-7 11-7" stroke="white" />
        <circle cx="60" cy="11" r="7" fill="#ff6465" />
      </g>
    )
  if (name === '딸기우유')
    return (
      <g>
        <path d="M26 32l13-19h33l12 19v50H26Z" fill="#ffe5d5" />
        <path d="M26 32h58v50H26Z" fill="#ffabbc" />
        <path d="M39 13V4h33v9M69 32l3-19m-3 19v50" fill="#ffaabc" />
        <path d="M47 71Q17 43 47 47Q75 43 47 71" fill="#ef5559" />
        <path d="M42 43l6 6 6-6" stroke="#65a572" />
      </g>
    )
  if (name === '치즈 피자')
    return (
      <g>
        <path d="M14 25Q55-3 97 25L55 87Z" fill="#fdcd57" />
        <path d="M13 29Q55 6 96 29Q107 16 88 11Q51-4 17 12Q4 16 13 29" fill="#df8d4e" />
        <path d="M24 31l11 14v15q4 9 8-2l11 17 30-44" fill="#ffec89" stroke="none" />
        {[
          [36, 32],
          [72, 32],
          [55, 54],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="8" fill="#eb6651" />
        ))}
      </g>
    )
  if (name === '양념치킨')
    return (
      <g transform="rotate(-38 55 49)">
        <path d="M48 46H21q-12-14-14 0-10 11 2 15 11 8 14-5h25" fill="white" />
        <path d="M31 49Q31 32 58 24Q100 10 103 45Q109 78 73 75Q34 73 31 49Z" fill="#df6241" />
        <path
          d="M53 39q20-17 36-7M68 56l3 2m8-10 3-1m-37 7 3-1"
          fill="none"
          stroke="#ffda94"
          strokeWidth="4"
        />
      </g>
    )
  const colors = {
    짜장면: '#49312b',
    짬뽕: '#f0763e',
    볶음밥: '#f7bf5b',
    연어덮밥: '#ffac7b',
    마라탕: '#c34d2b',
    우동: '#dda157',
    냉면: '#c9d1b7',
    민트초코: '#83d8b9',
    '망고 젤라토': '#ffc443',
  }
  const sweet = ['민트초코', '망고 젤라토'].includes(name)
  return (
    <g>
      <path d="M7 43q6 42 48 42t48-42" fill={sweet ? '#e5d4ff' : '#9ed1eb'} />
      <ellipse cx="55" cy="43" rx="49" ry="22" fill="#fff6e7" />
      {sweet ? (
        <g fill={colors[name]}>
          {[
            [56, 24],
            [35, 39],
            [73, 39],
          ].map(([x, y]) => (
            <g key={x}>
              <circle cx={x} cy={y} r="20" />
              <path
                d={'M' + (x - 10) + ' ' + y + 'l3-6m9-2 4 6m-4 10 4-3'}
                stroke={name === '민트초코' ? '#573330' : '#fff9c9'}
                strokeWidth="5"
              />
            </g>
          ))}
        </g>
      ) : (
        <>
          <ellipse cx="55" cy="44" rx="42" ry="17" fill={colors[name]} />
          {[32, 40, 48].map((y) => (
            <path
              key={y}
              d={'M25 ' + y + 'q10-7 22 1t19 0t16 0'}
              fill="none"
              stroke={name === '연어덮밥' ? '#fff2de' : '#ffd790'}
              strokeWidth="4"
            />
          ))}
          <ellipse cx="69" cy="34" rx="16" ry="11" fill="#fff9e2" />
          <circle cx="68" cy="34" r="6" fill="#ffb52f" stroke="none" />
          <path d="M33 20l12 13m-7-17 14 12m-26 1 13 11" stroke="#60914f" strokeWidth="5" />
          <path d="M76 44l23-38M80 46l25-32" fill="none" />
        </>
      )}
    </g>
  )
}
