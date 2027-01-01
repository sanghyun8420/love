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
      {n === 3 ? (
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
