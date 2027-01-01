import { ExtraHat, Outfit, useNeeds, Smudges, Signals } from './StoneDetails'
import React, { useEffect, useId, useState } from 'react'
import { maxPlump, plumpLevel, digestMs } from './model'

export function Love({ className = '' }) {
  return (
    <svg viewBox="0 0 50 44" aria-hidden="true" className={className}>
      <path
        d="M25 41C19 38 2 27 2 14C2 1 18 -2 25 10C32 -2 49 1 48 15C47 26 33 37 25 41Z"
        fill="#ff869f"
        stroke="#f57591"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M8 13Q9 7 15 7" stroke="#ffced5" strokeWidth="4" strokeLinecap="round" fill="none" />
    </svg>
  )
}

export function Jewel() {
  return (
    <svg viewBox="0 0 32 29" className="jewel" aria-hidden="true" strokeLinejoin="round">
      <path
        d="M16 27L2 13V7L7 2H12L16 6L20 2H25L30 7V13Z"
        fill="#ff7b9a"
        stroke="#ca466a"
        strokeWidth="1.7"
      />
      <path d="M3 12L8 3L12 3L16 7L10 12Z" fill="#ffcada" />
      <path d="M16 7L21 3L25 3L29 12H22Z" fill="#ff9dbb" />
      <path d="M3 12H10L16 26L10 20Z" fill="#f25789" />
      <path d="M10 12L16 7L22 12L16 26Z" fill="#ffacc6" />
      <path d="M22 12L29 12L16 26Z" fill="#e83e6c" />
      <path d="M9 4L10 7L13 8L10 9L9 12L8 9L5 8L8 7Z" fill="white" />
    </svg>
  )
}
const colors = {
  포도: ['#fcf8ff', '#dfcdff', '#b59bde', '#9770b5', '#53445f'],
  레몬: ['#fffeeb', '#ffeb8a', '#eac262', '#d0974b', '#604c35'],
  모카: ['#ffebda', '#d69972', '#ae7659', '#955841', '#4e3833'],
  하늘: ['#ecfaff', '#a4dbff', '#77b6e5', '#538bb9', '#3e4f67'],
  구름: ['#f5f8fc', '#c2cddd', '#98a7bc', '#6d7e97', '#494856'],
  크림: ['#fffdf4', '#ffe9c8', '#e4bc96', '#c99873', '#594744'],
  딸기: ['#fff5f7', '#ffd2dc', '#e9a4bc', '#cc7596', '#59434f'],
  민트: ['#f3fffa', '#c8ebdf', '#99c5ba', '#64988a', '#414e4d'],
}
export { stoneColors as stones } from './model'

function Accessory({ type }) {
  switch (type) {
    case '새싹':
      return (
        <g stroke="#44503b" strokeWidth="4.2" fill="#a4d768" transform="rotate(-9 122 72)">
          <path d="M122 67Q123 50 119 40" fill="none" />
          <path d="M120 46Q87 49 85 19Q85 15 91 16Q117 17 120 46Z" />
          <path d="M121 47Q119 16 155 11Q163 10 161 18Q154 48 121 47Z" fill="#b6df77" />
          <path d="M122 45L139 31M118 44L105 33" fill="none" strokeWidth="2.5" stroke="#668447" />
        </g>
      )
    case '꽃핀':
      return (
        <g transform="translate(181 78) rotate(14)" stroke="#634745" strokeWidth="4">
          <path
            d="M-11 -14C-13 -37 14 -37 14 -14C33 -24 42 4 19 8C36 26 9 39 1 19C-8 40 -33 24 -17 8C-42 7 -33 -22 -11 -14Z"
            fill="#ff9fb0"
          />
          <circle r="10.3" fill="#ffdf79" />
          <circle cx="-3" cy="-3" r="3" fill="#fff5ac" stroke="none" />
        </g>
      )
    case '왕관':
      return (
        <g fill="#ffda6d" transform="rotate(9 140 60)">
          <path d="M105 64L94 20L122 36L137 9L151 37L180 20L170 67Z" />
          <circle cx="136" cy="48" fill="#ff88a0" r="6" strokeWidth="3" />
        </g>
      )
    case '목도리':
      return (
        <g fill="#ff8891">
          <path d="M57 200Q49 218 36 224L65 236Q80 225 81 208Z" />
          <path d="M14 174C63 202 193 202 236 174Q242 194 223 207C183 225 58 223 24 205Q11 196 14 174Z" />
          <path
            d="M42 189L40 209M74 197L71 216M107 200L106 218M142 200L143 218M175 197L178 216M207 189L210 209"
            stroke="#ffdad3"
            strokeWidth="8"
          />
        </g>
      )
    case '베레모':
      return (
        <g fill="#ff977e" transform="rotate(-13 93 69)">
          <path d="M90 26v-9" strokeWidth="8" />
          <path d="M39 68C15 8 164 9 147 67Q97 53 39 68Z" />
          <path d="M41 67Q92 53 146 66L142 77Q94 64 43 77Z" />
        </g>
      )
    default:
      return <ExtraHat type={type} />
  }
}

function Eyes({ mood, n, happy, hungry }) {
  if (happy) return <path d="M-7 2Q0 -13 7 2" fill="none" />
  if (hungry)
    return (
      <g>
        <path d={n < 0 ? 'M-10-17Q0-15 8-23' : 'M-8-23Q0-15 10-17'} fill="none" strokeWidth="3" />
        <ellipse rx="9" ry="11" />
        <circle cx="-3" cy="-5" r="4" fill="#fff" stroke="none" />
        <path d="M-6 6q6 5 12 0" fill="none" stroke="#a5cce7" strokeWidth="3" />
      </g>
    )
  if (mood === '설레')
    return (
      <g stroke="#b44363" strokeWidth="2.5">
        <path d="M0 10C-25 -7 -6 -17 0 -7C7 -17 25 -7 0 10Z" fill="#ff7090" />
        <path d="M-8 -4L-6 -6" stroke="#fff" />
      </g>
    )
  if (mood === '피곤해') return <path d="M-10 0 Q0 9 10 0" fill="none" />
  if (mood === '보고 싶어' || mood === '속상해')
    return (
      <g>
        <path
          d={n === 1 ? 'M-8 -21Q-1 -15 7 -15' : 'M8 -21Q1 -15 -7 -15'}
          strokeWidth="3"
          fill="none"
        />
        <ellipse rx="8" ry="10" stroke="none" />
        <g stroke="none" fill="white">
          <circle cx="-2" cy="-4" r="3.6" />
          <circle cx="3" cy="4" r="2" />
        </g>
        {mood === '속상해' && (
          <path d="M0 9Q-13 26 0 27Q13 26 0 9Z" fill="#aee3ff" stroke="#5f9ecb" strokeWidth="2" />
        )}
      </g>
    )
  return (
    <g>
      {mood === '화났어' && <path d={n === 1 ? 'M-9 -7L10 -16' : 'M9 -7L-10 -16'} fill="none" />}
      <g className="eye">
        <ellipse rx="6" ry="8.4" stroke="none" />
        <circle cx="-1.6" cy="-3.5" r="1.8" fill="white" stroke="none" />
      </g>
    </g>
  )
}
export function usePlumpness({ plump = 0, fedAt }) {
  const [, tick] = useState(0)
  const level = plumpLevel({ plump, fedAt })
  useEffect(() => {
    if (!level) return
    const next = fedAt + (plump - level + 1) * digestMs
    const timer = setTimeout(() => tick((n) => n + 1), Math.max(0, next - Date.now()) + 50)
    return () => clearTimeout(timer)
  }, [plump, level, fedAt])
  return level
}

// Round the sides and lower belly while keeping the base on the ground.
// Precompute the outlines so dragging food or the shower doesn't rebuild them.
function outlines(start, end) {
  const numbers = /-?\d+/g
  const target = end.match(numbers).map(Number)
  return Array.from({ length: maxPlump + 1 }, (_, level) => {
    let index = 0
    return start.replace(numbers, (raw) =>
      String(Math.round(+raw + ((target[index++] - raw) * level) / maxPlump)),
    )
  })
}
const silhouettes = [
  outlines(
    'M9 169C8 137 31 91 61 74C79 63 111 56 137 59C180 63 204 83 224 117C249 160 252 200 208 214C181 223 87 223 50 217C24 213 10 198 9 169Z',
    'M-18 150C-15 112 15 72 49 55C73 43 108 38 137 40C187 41 228 62 254 105C281 151 265 193 219 211C170 230 73 228 29 213C-2 203 -21 182 -18 150Z',
  ),
  outlines(
    'M11 171C7 140 26 106 50 83C72 61 98 55 131 58C180 59 213 91 231 131C254 183 233 210 195 217C161 224 87 222 54 216C29 212 14 198 11 171Z',
    'M-17 152C-19 113 7 80 42 59C67 44 94 37 131 39C192 40 238 65 260 114C284 167 253 201 209 215C160 230 79 228 33 213C0 202 -15 183 -17 152Z',
  ),
]
export function Stone({
  color = '구름',
  accessory,
  side = 0,
  happy = false,
  mood,
  plump,
  fedAt,
  washedAt,
  dirtExtra,
  outfit,
  showNeeds = false,
}) {
  const stats = useNeeds(showNeeds, fedAt, washedAt, dirtExtra)
  const hungry = !happy && stats.hunger >= 66
  const stage = usePlumpness({ plump, fedAt })
  const size = stage / maxPlump
  const mouths = {
    '보고 싶어': 'M-6 10Q0 4 6 10',
    속상해: 'M-11 13 Q0 0 11 13',
    화났어: 'M-12 11L-5 7L0 11L5 7L12 11',
    피곤해: 'M0 5a6 8 0 1 1 -0.1 0Z',
    설레: 'M-11 6Q0 10 11 6Q0 35 -11 6Z',
  }
  const id = useId().replaceAll(':', '')
  const [light, mid, dark, spot, outline] = colors[color]
  const shape = silhouettes[side ? 1 : 0][stage]
  const accessoryPosition =
    accessory === '목도리'
      ? 'translate(' + -23 * size + ' 0) scale(' + (1 + 0.184 * size) + ' 1)'
      : 'translate(' + (accessory === '꽃핀' ? 9 * size : 0) + ' ' + -16 * size + ')'
  return (
    <svg
      className="stone"
      data-plump={stage}
      style={{ '--roundness': size }}
      viewBox="0 0 250 230"
      aria-hidden="true"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <radialGradient id={id + 'shade'} cx=".42" cy=".19" r=".84">
          <stop stopColor={light} />
          <stop offset=".76" stopColor={mid} />
          <stop offset="1" stopColor={dark} />
        </radialGradient>
        <radialGradient id={id + 'pink'}>
          <stop stopColor="#ff8d9b" />
          <stop offset=".63" stopColor="#ffa0aa" stopOpacity=".84" />
          <stop offset="1" stopColor="#ffb1bb" stopOpacity="0" />
        </radialGradient>
        <filter id={id + 'grain'}>
          <feTurbulence baseFrequency=".51" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <clipPath id={id + 'clip'}>
          <path d={shape} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}clip)`}>
        <path d={shape} fill={`url(#${id}shade)`} />
        <path
          d="M9 143Q15 205 81 206Q242 219 238 144L259 226H-3Z"
          fill={dark}
          opacity=".47"
          transform={'translate(' + -30 * size + ' 0) scale(' + (1 + 0.24 * size) + ' 1)'}
        />
        <g transform={'translate(' + -9 * size + ' ' + -15 * size + ')'}>
          <path d="M45 113Q60 88 85 81" fill="none" stroke="#fff" opacity=".68" strokeWidth="11" />
          <ellipse cx="100" cy="76" rx="5" ry="4" fill="#fff" opacity=".65" />
        </g>
        {stage > 0 && (
          <g opacity={size}>
            <ellipse
              cx="125"
              cy="198"
              rx={55 + size * 26}
              ry={17 + size * 16}
              fill="#fff8ed"
              opacity=".63"
            />
            <path
              d="M110 196Q125 204 140 196"
              stroke={outline}
              strokeOpacity=".30"
              strokeWidth="3"
              fill="none"
            />
          </g>
        )}
        <g fill={spot} opacity=".42" transform={side ? 'translate(250 0) scale(-1 1)' : ''}>
          <ellipse cx="185" cy="101" rx="5" ry="4" transform="rotate(26 185 101)" />
          <circle cx="170" cy="103" r="2.5" />
          <circle cx="179" cy="91" r="2.4" />
          <ellipse cx="38" cy="170" rx="4.3" ry="3.4" />
          <circle cx="45" cy="181" r="2.6" />
          <circle cx="193" cy="194" r="2.7" />
          <ellipse cx="205" cy="190" rx="4.5" ry="3" />
        </g>
        <Outfit item={outfit} />
        <Smudges dirt={stats.dirt} />
        <rect
          x="-24"
          width="298"
          height="230"
          filter={`url(#${id}grain)`}
          opacity=".25"
          style={{ mixBlendMode: 'multiply' }}
        />
      </g>
      <path d={shape} fill="none" stroke={outline} strokeWidth="5" />
      <g
        transform={`translate(${side ? 111 : 139} ${147 - 14 * size})`}
        fill="#403638"
        stroke="#403638"
        strokeWidth="4.6"
      >
        {[-1, 1].map((n) => (
          <g key={n} transform={`translate(${n * 37} 0)`}>
            <g transform={`translate(${n * 17} 17)`}>
              <ellipse
                rx={23 + size * 10}
                ry={13 + size * 6}
                fill={`url(#${id}pink)`}
                stroke="none"
              />
              <path d="M-7 2l2 -5M0 2l2 -5M7 2l2 -5" stroke="#ef818b" strokeWidth="1.8" />
            </g>
            <Eyes hungry={hungry} n={n} mood={mood} happy={happy} />
          </g>
        ))}
        <path
          d={
            happy
              ? 'M-11 6 Q0 10 11 6 Q8 26 -4 21 Q-10 19 -11 6Z'
              : hungry
                ? 'M-11 13Q-8 5-4 10T3 10T11 13'
                : mouths[mood] || (side ? 'M-11 6 Q-7 15 0 8 Q7 15 11 6' : 'M-10 6 Q0 19 10 6')
          }
          fill={!hungry && (happy || mood === '설레' || mood === '피곤해') ? '#ff929d' : 'none'}
          strokeWidth="4"
        />
      </g>
      <g stroke={outline} strokeWidth="4.4" transform={accessoryPosition}>
        <Accessory type={accessory} />
      </g>
      <Signals {...stats} side={side} />
    </svg>
  )
}

export function Book() {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="#fffdf6"
      stroke="#5577aa"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M2 8Q9 5 16 10Q22 5 30 8V27Q22 25 16 29Q10 25 2 27Z" fill="#8fc1ff" />
      <path d="M4 5Q10 4 16 8Q22 4 28 5V23Q21 22 16 26Q10 22 4 23Z" />
      <path d="M16 8V26M7 11L12 12M7 15L11 16M20 12L25 11M20 16L24 15" />
    </svg>
  )
}
export function Smile() {
  return (
    <svg viewBox="0 0 32 32" fill="#ffda66" strokeLinecap="round">
      <circle cx="16" cy="16" r="13.7" stroke="#edb247" strokeWidth="1.5" />
      <path
        d="M9 14q2 -5 4 0M19 14q2 -5 4 0M12 18Q16 25 20 18"
        stroke="#6e492b"
        strokeWidth="2"
        fill="none"
      />
      <path d="M7 17h2M23 17h2" stroke="#ff977a" strokeWidth="3" />
    </svg>
  )
}
