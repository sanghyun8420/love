import React from 'react'

function Flower({ x, y, r = 1, color = '#fff0cf' }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ') scale(' + r + ')'} stroke="none" fill={color}>
      {Array.from({ length: 6 }, (_, i) => (
        <ellipse key={i} transform={'rotate(' + i * 60 + ')'} cy="-6" rx="4.6" ry="6" />
      ))}
      <circle r="4" fill="#ffbd53" />
    </g>
  )
}
function Star({ x, y, scale = 1 }) {
  return (
    <path
      transform={'translate(' + x + ' ' + y + ') scale(' + scale + ')'}
      d="M0-9L3-3L10-2L5 2L6 9L0 6L-6 9L-5 2L-10-2L-3-3Z"
      stroke="none"
      fill="#ffdb7e"
    />
  )
}
function LowTable({ cake }) {
  return (
    <g>
      <path d="M12 32L9 50H17L22 34M73 32L77 50H86L83 32" fill="#b87f58" />
      <rect x="3" y="22" width="88" height="15" rx="7" fill="#cc865e" />
      <ellipse cx="47" cy="24" rx="44" ry="9" fill="#ffddab" />
      {cake ? (
        <g>
          <ellipse cx="47" cy="24" rx="28" ry="6" fill="#fff5de" stroke="#c98e77" />
          <path d="M26 9V22Q46 30 68 22V9Z" fill="#ffa5b2" />
          <path d="M27 16Q48 24 67 16" stroke="#ffeace" strokeWidth="4" />
          <path
            d="M26 10C26 3 68 3 68 10V14Q64 20 59 14Q55 22 48 16Q40 22 38 15Q30 19 26 14Z"
            fill="#fffcf1"
          />
          {[35, 47, 59].map((x, i) => (
            <g key={x} transform={'translate(' + x + ' ' + (i === 1 ? 6 : 8) + ')'}>
              <circle r="4.5" fill="#ff626d" stroke="#c94d54" strokeWidth="1.6" />
              <path d="M-2-4h4" stroke="#6ca36e" />
            </g>
          ))}
        </g>
      ) : (
        <g>
          <path d="M28 12Q10-1 12 14Q13 22 29 21M45 10L62 6L48 21" fill="#aacfc1" />
          <rect x="21" y="7" width="32" height="19" rx="9" fill="#9bd6c6" />
          <ellipse cx="37" cy="7" rx="12" ry="3" fill="#eaffed" />
          <circle cx="37" cy="3" r="2" fill="#f7b571" />
          <Flower x={37} y={17} r={0.58} />
          <path d="M59 17h15l-2 9q-6 5-11 0ZM75 19q9 0-1 7" fill="#fffded" />
          <ellipse cx="66" cy="17" rx="7" ry="2" fill="#d28c50" />
        </g>
      )}
    </g>
  )
}
export function NewPiece({ name }) {
  switch (name) {
    case '낮잠 침대':
      return (
        <g>
          <path
            d="M6 82V13Q7 4 16 4H24Q31 4 31 14V65H158V43Q158 35 165 35Q171 35 171 43V86H158V76H18V86H6Z"
            fill="#d69462"
          />
          <rect x="13" y="37" width="144" height="33" rx="11" fill="#fff7df" />
          <rect
            x="19"
            y="24"
            width="47"
            height="21"
            rx="10"
            transform="rotate(11 42 35)"
            fill="#fff6ee"
          />
          <path
            d="M56 40Q58 23 81 25H132Q158 25 156 46V66Q153 78 147 71Q136 81 127 72Q117 81 107 72Q93 82 82 73Q67 82 56 71Z"
            fill="#bcb5ec"
            stroke="#80668d"
          />
          <path d="M74 29Q64 42 69 68" stroke="#fff0ee" strokeWidth="5" />
          {[87, 111, 135].map((x, i) => (
            <Flower key={x} x={x} y={i % 2 ? 56 : 40} r={0.75} />
          ))}
          <path d="M31 55H48" stroke="#e5c699" strokeWidth="4" />
        </g>
      )
    case '별빛 피아노':
      return (
        <g stroke="#53465d">
          <path d="M9 9H165V81H153V75H21V81H9Z" fill="#7c719c" />
          <rect x="5" y="4" width="164" height="10" rx="3" fill="#ad9bca" />
          <rect x="16" y="19" width="142" height="25" rx="4" fill="#61577e" />
          <Star x={38} y={31} />
          <Star x={136} y={31} />
          <path d="M64 19Q76 14 87 20Q100 14 110 19V39Q97 33 87 40Q78 34 64 39Z" fill="#fff4df" />
          <path d="M87 20V38M72 25h8m-8 5h9m13-5h10m-10 5h7" strokeWidth="1.8" />
          <rect x="7" y="44" width="160" height="18" rx="2" fill="#fff9e8" />
          {Array.from({ length: 17 }, (_, i) => (
            <path key={i} d={'M' + (16 + i * 9) + ' 45V61'} strokeWidth="1.2" />
          ))}
          {Array.from({ length: 17 }, (_, i) =>
            [2, 6].includes(i % 7) ? null : (
              <rect
                key={i}
                x={13 + i * 9}
                y="45"
                width="6"
                height="10"
                rx="1"
                fill="#443751"
                stroke="none"
              />
            ),
          )}
          <path d="M63 79v9m48-9v9" strokeWidth="6" />
          <rect x="55" y="68" width="64" height="13" rx="6" fill="#f1979e" />
        </g>
      )
    case '열대어 수조':
      return (
        <g stroke="#386f7f">
          <rect x="7" y="8" width="102" height="66" rx="6" fill="#b7eef5" />
          <path d="M10 22Q24 18 40 22T74 22T106 22V67H10Z" fill="#72cddf" stroke="none" />
          <path
            d="M15 68Q31 61 18 35M23 65L36 48M90 68Q79 55 97 42"
            stroke="#42968a"
            strokeWidth="6"
          />
          <path d="M9 61Q22 57 47 62Q75 68 106 58V70H9Z" fill="#ffdf98" stroke="none" />
          {[
            [46, 35, 1, '#ff925c'],
            [73, 50, -0.8, '#fbd854'],
          ].map(([x, y, k, c]) => (
            <g
              key={x}
              transform={'translate(' + x + ' ' + y + ') scale(' + k + ' ' + Math.abs(k) + ')'}
              stroke="#ac623e"
            >
              <path d="M-8 0L-18-7V7Z" fill={c} />
              <ellipse rx="13" ry="8" fill={c} />
              <path d="M-2-6v12" stroke="white" strokeWidth="4" />
              <circle cx="7" cy="-1" r="1.7" fill="#37314c" stroke="none" />
            </g>
          ))}
          <g stroke="white" strokeWidth="1.7">
            <circle cx="69" cy="26" r="3" />
            <circle cx="80" cy="19" r="2" />
            <circle cx="44" cy="50" r="2" />
          </g>
          <rect x="4" y="6" width="108" height="9" rx="4" fill="#5590a6" />
          <rect x="5" y="68" width="106" height="9" rx="3" fill="#5590a6" />
        </g>
      )
    case '빈티지 오디오':
      return (
        <g>
          <rect x="4" y="22" width="108" height="52" rx="6" fill="#d9946d" />
          <rect x="4" y="20" width="108" height="7" rx="3" fill="#ffcd8a" />
          {[23, 93].map((x) => (
            <g key={x}>
              <circle cx={x} cy="49" r="15" fill="#574957" />
              <circle cx={x} cy="49" r="9" fill="#817186" stroke="#bda19b" />
              <circle cx={x} cy="49" r="4" fill="#4c4053" stroke="none" />
            </g>
          ))}
          <rect x="42" y="32" width="32" height="35" rx="4" fill="#fff2c9" />
          <rect x="46" y="37" width="24" height="9" rx="2" fill="#7fb3ad" />
          <circle cx="52" cy="56" r="5" fill="#e29965" />
          <circle cx="65" cy="56" r="5" fill="#d88c6a" />
          <path d="M32 19L67 3" stroke="#655a5a" strokeWidth="3" />
          <circle cx="68" cy="3" r="1.8" fill="#fb9759" />
        </g>
      )
    case '레코드 플레이어':
      return (
        <g>
          <rect x="4" y="10" width="71" height="30" rx="5" fill="#e5936a" />
          <rect x="4" y="5" width="71" height="28" rx="5" fill="#f9d29f" />
          <ellipse cx="30" cy="18" rx="20" ry="12" fill="#43394b" stroke="#523948" />
          <ellipse cx="30" cy="18" rx="14" ry="8" stroke="#82768a" strokeWidth="1.5" />
          <ellipse cx="30" cy="18" rx="7" ry="4" fill="#ff8190" stroke="none" />
          <path d="M62 12L52 24H42" stroke="#534352" strokeWidth="4" />
          <circle cx="62" cy="12" r="4" fill="#ff9f80" />
        </g>
      )
    case '미니 책장':
      return (
        <g>
          <rect x="5" y="13" width="51" height="89" rx="4" fill="#ffc486" />
          <rect x="2" y="9" width="57" height="8" rx="2" fill="#bc815e" />
          {[22, 49, 76].map((y, j) => (
            <g key={y}>
              <rect x="10" y={y} width="41" height="20" rx="1" fill="#b37759" />
              {['#ffd77e', '#8dd4c1', '#fff1dd', '#f4978f', '#96bbdb'].map((color, i) => (
                <rect
                  key={i}
                  x={12 + i * 7.5}
                  y={y + 1 + ((i + j) % 3) * 2}
                  width="6.5"
                  height={19 - ((i + j) % 3) * 2}
                  fill={color}
                  stroke="none"
                  rx="1"
                />
              ))}
            </g>
          ))}
        </g>
      )
    case '고양이 타워':
      return (
        <g>
          <rect x="4" y="94" width="53" height="10" rx="4" fill="#edbc88" />
          <path d="M20 91V32M40 93V51" strokeWidth="9" stroke="#c58754" />
          <rect x="7" y="60" width="46" height="33" rx="8" fill="#ffdaaa" />
          <path d="M19 92V81a11 11 0 0 1 22 0V92" fill="#905c48" />
          <rect x="27" y="42" width="31" height="8" rx="3" fill="#f2ad83" />
          <path d="M8 27Q4 16 9 7L18 13Q24 11 30 13L40 7Q45 17 41 27Z" fill="#fff0ce" />
          <path d="M14 19l5 1m10 0 5-1m-11 4h2" stroke="#533a36" />
          <rect x="3" y="27" width="43" height="9" rx="4" fill="#fb9a85" />
        </g>
      )
    case '버섯 조명':
      return (
        <g>
          <ellipse cx="25" cy="127" rx="20" ry="4" fill="#ce955d" />
          <path d="M25 122V49" stroke="#965d3a" strokeWidth="6" />
          <path d="M14 46L10 67Q25 77 40 67L35 46" fill="#fff5c5" />
          <path d="M2 43C5 7 43 7 48 43Q48 55 25 52Q2 54 2 43Z" fill="#f5796e" />
          <g fill="#fff5dc" stroke="none">
            <circle cx="25" cy="26" r="6" />
            <circle cx="12" cy="40" r="4" />
            <circle cx="37" cy="40" r="5" />
          </g>
          <path d="M21 60v2m8-2v2" />
        </g>
      )
    case '뻐꾸기시계':
      return (
        <g>
          <path d="M30 40V50" />
          <circle cx="30" cy="50" r="4" fill="#ffd770" />
          <path d="M11 19L30 3L49 19V40H11Z" fill="#e49565" />
          <path d="M5 23L30 3L55 23" strokeWidth="6" />
          <circle cx="30" cy="27" r="11" fill="#fff5d3" />
          <path d="M30 20V27L35 29" stroke="#625273" />
        </g>
      )
    case '꽃밭 러그':
      return (
        <g stroke="none">
          <ellipse cx="171" cy="27" rx="168" ry="26" fill="#93b97d" />
          <ellipse cx="171" cy="27" rx="155" ry="22" fill="#b8dc96" />
          {[43, 77, 122, 171, 220, 265, 299].map((x, i) => (
            <Flower
              key={x}
              x={x}
              y={i % 2 ? 38 : 29}
              r={0.72}
              color={i % 2 ? '#fffadf' : '#ffabb0'}
            />
          ))}
        </g>
      )
    case '다과 테이블':
    case '딸기 케이크상':
      return <LowTable cake={name === '딸기 케이크상'} />
    default:
      return null
  }
}
