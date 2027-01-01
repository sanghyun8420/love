import { ThemePiece } from './ThemePiece'
import React from 'react'
import { NewPiece } from './MoreFurniture'
import { furnishings, additions, themedFurniture } from './catalog'

const frames = {
  table: [176, 133, 94, 54],
  sofa: [37, 80, 174, 92],
  tv: [255, 47, 116, 80],
  console: [303, 131, 79, 43],
  plant: [376, 66, 61, 109],
  lamp: [0, 34, 50, 133],
  art: [191, 16, 60, 56],
  rug: [49, 133, 342, 54],
}
const Wood = '#925d47'
function Heart({ x = 0, y = 0, fill = '#fc8996' }) {
  return (
    <path
      transform={'translate(' + x + ' ' + y + ')'}
      fill={fill}
      d="M0 5C-15-3-6-11 0-5C6-11 15-3 0 5Z"
    />
  )
}
function Piece({ slot, name }) {
  const theme = themedFurniture.find(([label]) => label === name)?.[4]
  if (theme) return <ThemePiece slot={slot} space={theme === 'space'} />
  if (additions.some(([label]) => label === name)) return <NewPiece name={name} />
  if (slot === 'sofa') {
    const [fabric, base, trim] =
      name === '민트 소파'
        ? ['#91d3bc', '#6aad9a', '#497d72']
        : name === '딸기 소파'
          ? ['#f994a7', '#d76881', '#ae5162']
          : ['#ffba83', '#ec9461', '#bc684a']
    return (
      <g stroke={trim}>
        <path d="M14 74v13h9l3-13m121 0 2 13h9V74" fill="#b37b55" />
        <rect x="9" y="5" width="156" height="68" rx="20" fill={base} />
        {[14, 88].map((x) => (
          <g key={x}>
            <rect x={x} y="6" width="72" height="51" rx="14" fill={fabric} />
            <path
              d={'M' + (x + 7) + ' 18q3-7 13-7h37'}
              stroke="#fff4d9"
              opacity=".65"
              strokeWidth="3"
            />
            <circle cx={x + 36} cy="28" r="2" fill={base} stroke="none" />
          </g>
        ))}
        <g transform="translate(45 40) rotate(-14)">
          <rect x="-18" y="-16" width="35" height="34" rx="7" stroke="#c89763" fill="#fff2c8" />
          <Heart />
        </g>
        <g transform="translate(130 39) rotate(15)">
          <rect x="-18" y="-16" width="35" height="34" rx="7" stroke="#b47762" fill="#fff8ea" />
          <path d="M-11-13v28m11-28v28m11-28v28" stroke="#f4b893" strokeWidth="4" />
        </g>
        <rect x="7" y="55" width="160" height="24" rx="8" fill={base} />
        <rect x="14" y="49" width="146" height="18" rx="8" fill={fabric} />
        <path d="M87 51v14M23 54h54m19 0h54" stroke="#fff3cd" opacity=".65" />
        {[3, 150].map((x) => (
          <g key={x}>
            <rect x={x} y="38" width="21" height="41" rx="9" fill={fabric} />
            <path d={'M' + (x + 4) + ' 48q0-6 7-6'} stroke="#fff1ce" strokeWidth="3" />
          </g>
        ))}
      </g>
    )
  }
  if (slot === 'tv') {
    const retro = name === '레트로 TV'
    return (
      <g stroke="#554857">
        <path d="M24 66l-9 11m77-11 9 11" strokeWidth="4" />
        {retro && <path d="M58 16L42 2m16 14L70 3" />}
        <rect
          x="3"
          y={retro ? 15 : 6}
          width="110"
          height={retro ? 57 : 66}
          rx={retro ? 14 : 6}
          fill={retro ? '#efa977' : '#43485e'}
        />
        <g transform={retro ? 'translate(2 12) scale(.8 .8)' : 'translate(0 0)'}>
          <rect x="9" y="12" width="98" height="53" rx="5" fill="#a5dff3" stroke="none" />
          <circle cx="83" cy="29" r="10" fill="#ffed9a" stroke="none" />
          <path
            d="M9 54Q29 22 58 48Q84 35 107 48V61Q107 65 102 65H14Q9 65 9 61Z"
            stroke="none"
            fill="#6eada1"
          />
          <path
            d="M9 49Q38 57 51 53T107 51V61Q107 65 102 65H14Q9 65 9 61Z"
            fill="#a3d176"
            stroke="none"
          />
          <path d="M21 25q2-5 7-3q6-9 13 0q6-1 7 4H21" fill="white" stroke="none" />
          <path d="M15 40l20-22m-11 22 19-21" stroke="#fff6" strokeWidth="4" />
        </g>
        {retro && (
          <g fill="#fff1e0">
            <circle cx="99" cy="34" r="6" />
            <circle cx="99" cy="51" r="6" />
          </g>
        )}
      </g>
    )
  }
  if (slot === 'console')
    return (
      <g stroke="#454964">
        <path d="M9 4L28 6 32 38H6Z" fill="#3c4364" />
        <path d="M4 2Q11 6 14 5L11 39H5Q9 19 4 2ZM23 5L34 2Q29 23 35 39H25Z" fill="#fafaff" />
        <path d="M16 9l-2 24" stroke="#78bee7" />
        <path
          d="M35 37C29 45 25 32 32 20Q35 13 44 17H59Q72 10 76 33Q75 46 65 36L61 31H42Z"
          fill="#eff4fe"
        />
        <rect x="45" y="18" width="13" height="9" rx="3" fill="#4f556d" stroke="none" />
        <path d="M35 24h7m-3-3v6" strokeWidth="3" />
        <circle cx="64" cy="22" r="2" stroke="none" fill="#f98d97" />
        <circle cx="68" cy="26" r="2" fill="#7293dd" stroke="none" />
      </g>
    )
  if (slot === 'plant')
    return (
      <g>
        {name === '귤나무' ? (
          <g>
            <path d="M31 83V27" stroke={Wood} strokeWidth="6" />
            <path
              d="M6 31C1 11 22 0 34 7C55 3 63 27 55 37Q65 68 32 62Q0 67 6 31"
              fill="#72b784"
              stroke="#467a5c"
            />
            {[
              [15, 31],
              [37, 19],
              [42, 43],
              [22, 52],
            ].map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="6" fill="#ffbd45" stroke="#da8d39" />
            ))}
          </g>
        ) : (
          <g stroke="#588266" fill="#82be86">
            <path d="M31 87Q23 64 10 55M31 80L30 39M30 75L49 44" strokeWidth="3" />
            {[
              [12, 53, -38],
              [25, 35, -29],
              [46, 48, 37],
              [46, 66, 62],
              [15, 69, -60],
            ].map(([x, y, a]) => (
              <g key={y} transform={'translate(' + x + ' ' + y + ') rotate(' + a + ')'}>
                <ellipse rx="8" ry="15" />
                <path d="M0 11V-5" />
              </g>
            ))}
          </g>
        )}
        <path d="M11 79h39l-5 22q-11 7-28 0Z" fill="#ffe1b8" />
        <rect x="9" y="74" width="43" height="9" rx="4" fill="#ffffe4" />
        <Heart x={31} y={94} />
      </g>
    )
  if (slot === 'lamp')
    return (
      <g>
        <path d="M25 34v93" strokeWidth="4" />
        <ellipse cx="25" cy="127" rx="20" ry="4" fill="#d6945f" />
        <circle cx="25" cy="40" r="8" fill="#fffabe" stroke="#d5a656" />
        {name === '꽃 스탠드' ? (
          <path d="M3 37Q7 8 25 9Q43 6 47 37Q44 46 36 39Q26 46 17 39Q7 47 3 37Z" fill="#fc9ca1" />
        ) : (
          <path d="M10 39Q-5 25 11 21Q18-2 35 14Q45 13 44 23Q53 36 39 39Z" fill="#fffce6" />
        )}
        <path d="M37 43v16" />
        <circle cx="37" cy="61" r="3" fill="#e9ac58" />
      </g>
    )
  if (slot === 'art')
    return name === '별빛 시계' ? (
      <g>
        <circle cx="30" cy="28" r="24" fill="#e7ad6e" />
        <circle cx="30" cy="28" r="20" fill="#fff9df" stroke="none" />
        <path d="M30 15v13l10 4" strokeWidth="3" />
        <path d="M18 32l2 4 5 1-4 3 1 4-4-2-4 2 1-4-3-3 4-1Z" fill="#ffd05d" stroke="none" />
      </g>
    ) : (
      <g>
        <rect x="4" y="3" width="52" height="49" rx="5" fill="#c4835a" />
        <rect x="9" y="8" width="42" height="39" rx="2" fill="#fff8ea" />
        <Heart x={30} y={23} />
        <path d="M13 39Q20 16 31 39ZM28 39Q39 18 47 39Z" fill="#a8d6d7" stroke="#639498" />
      </g>
    )
  const tone = name === '하트 러그' ? '#f18b99' : name === '바다 러그' ? '#70bfc6' : '#ffe4ab'
  return (
    <g stroke="none">
      <ellipse cx="171" cy="27" rx="168" ry="26" fill={tone} />
      <ellipse
        cx="171"
        cy="27"
        rx="153"
        ry="21"
        fill="none"
        stroke="#fffae8"
        strokeWidth="2.5"
        strokeDasharray="6 6"
      />
      {[121, 171, 221].map((x) => (
        <Heart x={x} y={32} key={x} fill="#fff7e4" />
      ))}
    </g>
  )
}
export function Furniture({ item, placed = false }) {
  const slot = furnishings.find((f) => f[0] === item)?.[1]
  if (!slot) return null
  const [x, y, width, height] = frames[slot]
  return (
    <svg
      aria-hidden="true"
      {...(placed ? { x, y, width, height } : { className: 'furniture-icon' })}
      viewBox={'0 0 ' + width + ' ' + height}
      stroke={Wood}
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <Piece slot={slot} name={item} />
    </svg>
  )
}
export function House({ placed }) {
  const piece = (slot) => <Furniture item={placed[slot]} placed />
  return (
    <div className="room-set" aria-hidden="true">
      <div className="hardwood" />
      <svg
        className="room-picture"
        viewBox="0 0 440 192"
        preserveAspectRatio="xMidYMax meet"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g stroke="#b77858" strokeWidth="2.5">
          <rect x="51" y="9" width="128" height="101" rx="25" fill="#fff3dc" />
          <rect
            x="57"
            y="15"
            width="116"
            height="85"
            rx="19"
            fill="var(--window-sky,#a8e1f4)"
            stroke="#efbd90"
          />
          <path
            d="M65 49Q62 40 70 40Q81 26 90 40Q99 40 99 49M124 61q3-8 10-7q8-13 17 0q8-2 12 7"
            fill="#fffcf6"
            stroke="none"
          />
          <circle cx="144" cy="34" r="10" fill="#fff0a8" stroke="none" />
          <path
            d="M58 80Q70 62 97 75Q151 54 173 80V96H58Z"
            fill="var(--hills,#98c797)"
            stroke="none"
          />
          <path d="M114 17v80M58 64H172" stroke="#fff9ed" strokeWidth="6" />
          <path
            d="M43 13Q58 6 83 11Q75 49 60 60Q76 78 69 96Q58 106 41 98Q54 58 43 13ZM188 13Q171 6 149 11Q154 49 171 60Q156 78 165 96Q175 106 190 98Q179 58 188 13Z"
            fill="var(--drape,#f6a79d)"
            stroke="var(--hem,#d78977)"
          />
          <path
            d="M57 21Q61 40 53 56m122-36q-4 20 3 35M39 8H193"
            stroke="#ffe0c7"
            strokeWidth="4"
          />
          <path d="M48 60h16m104 0h15M37 8H194" strokeWidth="4" />
          <path d="M234 6q99 34 184 2" stroke="#b7886d" strokeWidth="1.5" />
          {['#f39e96', '#ffd682', '#9ed4bc', '#ff9e97', '#fcca8a', '#9dd1bd', '#f49d9f'].map(
            (c, i) => (
              <path
                key={i}
                d="M0 0l18 1-9 15Z"
                transform={
                  'translate(' +
                  (244 + i * 24) +
                  ' ' +
                  (10 + 13 * Math.sin(i * 0.51)) +
                  ') rotate(' +
                  (15 - 5 * i) +
                  ')'
                }
                fill={c}
                stroke="#fff3dd"
                strokeWidth="1.5"
              />
            ),
          )}
        </g>
        {piece('art')}
        {piece('rug')}
        <ellipse cx="123" cy="163" rx="91" ry="7" fill="#b6654829" />
        <ellipse cx="318" cy="163" rx="96" ry="6" fill="#b6654829" />
        <g stroke={Wood} strokeWidth="2.4">
          <path d="M249 147V164H258L262 147M372 147V164H364L359 147" fill="#b8774b" />
          <rect x="241" y="121" width="140" height="34" rx="4" fill="#e6a369" />
          <rect x="236" y="119" width="149" height="8" rx="3" fill="#ffd29a" />
          <rect x="246" y="131" width="63" height="20" rx="3" fill="#b7744d" />
          {['#b5dcc7', '#ffd384', '#f19986', '#fff4cf', '#90bcd2'].map((c, i) => (
            <rect
              key={i}
              x={252 + i * 9}
              y={i % 2 ? 135 : 132}
              width="8"
              height={i % 2 ? 15 : 18}
              rx="1"
              fill={c}
              stroke="none"
            />
          ))}
          <rect x="314" y="131" width="61" height="20" rx="3" fill="#ffca87" />
          <path d="M339 140h11" strokeWidth="4" />
          {!placed.tv && (
            <g>
              <rect x="263" y="52" width="99" height="57" rx="4" fill="#ffc589" />
              <rect x="268" y="57" width="89" height="47" rx="1" fill="#fff8e4" stroke="none" />
              <path d="M272 98q20-34 39-11q23-33 42 11" fill="#a2c9a6" stroke="none" />
              <circle cx="287" cy="71" r="9" fill="#ffba80" stroke="none" />
              <path d="M305 68l4 3 4-3" stroke="#bf895f" />
              <rect x="245" y="110" width="38" height="8" rx="3" fill="#9dcbbb" />
              <rect x="248" y="104" width="32" height="6" rx="2" fill="#f5ab9b" />
            </g>
          )}
        </g>
        {piece('tv')}
        {piece('lamp')}
        {piece('sofa')}
        {piece('plant')}
        {piece('console')}
        {piece('table')}
      </svg>
    </div>
  )
}
