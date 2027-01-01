import { Cloud, Planet } from './ThemePiece'
import React, { useState, useEffect } from 'react'
import { needs } from './model'

export function useNeeds(show, fedAt, washedAt, dirtExtra) {
  const [, tick] = useState(0)
  useEffect(() => {
    if (!show) return
    const timer = setInterval(() => tick((t) => t + 1), 60000)
    return () => clearInterval(timer)
  }, [show])
  return show ? needs({ fedAt, washedAt, dirtExtra }) : { hunger: 0, dirt: 0 }
}
export function Smudges({ dirt }) {
  if (dirt < 66) return null
  return (
    <g fill="#80583c" opacity=".56" className="mud">
      <path d="M22 122Q-2 88 48 82C65 64 93 88 75 102C92 120 63 122 59 113Q49 135 22 122ZM183 180Q179 163 203 168Q226 145 241 171Q260 208 216 213Q203 219 202 200Q180 205 183 180Z" />
      <circle cx="79" cy="126" r="5" />
      <circle cx="169" cy="188" r="5" />
      <circle cx="182" cy="208" r="7" />
      {dirt >= 88 && (
        <>
          <path d="M128 73C126 58 147 49 166 65Q211 51 204 91Q199 107 175 94C146 109 144 77 128 73ZM10 186Q22 153 44 177Q66 172 70 195Q75 203 46 220H10Z" />
          <circle cx="142" cy="100" r="6" />
          <circle cx="86" cy="196" r="4" />
        </>
      )}
    </g>
  )
}
export function Signals({ dirt, hunger, side }) {
  return (
    <>
      {dirt >= 66 && (
        <g transform={side ? 'translate(250 111)' : 'translate(0 111)'}>
          <g className="gnat" stroke="#6e5646" strokeWidth="2.7">
            <ellipse cx="-6" cy="-9" rx="5.5" ry="8" fill="#fffaf1" transform="rotate(-17)" />
            <ellipse cx="6" cy="-9" rx="5.5" ry="8" fill="#fffaf1" transform="rotate(17)" />
            <ellipse rx="8" ry="6" fill="#624d43" />
            <path d="M-5 12q-21 6 0 14" strokeDasharray="3 5" fill="none" />
          </g>
        </g>
      )}
      {hunger >= 66 && (
        <g transform={side ? 'translate(223 31)' : 'translate(27 31)'}>
          <g className="hungry-sign" strokeWidth="3.5" stroke="#9c6545" fill="#fffcf2">
            <circle r="24" />
            <circle cx={side ? -14 : 14} cy="25" r="4" />
            <path d="M-11 10V2Q-19-5-12-11Q-2-19 11-12Q20-7 12 2V10Q0 14-11 10Z" fill="#f7ac59" />
            <path d="M-7 7V0Q-14-6-6-9Q3-13 9-7Q12-5 7 0V7Z" fill="#ffefc7" stroke="none" />
          </g>
        </g>
      )}
    </>
  )
}

export function Outfit({ item }) {
  if (!item || item === '기본 몸통') return null
  const colors = {
    우주복: '#e8ecff',
    '은하 망토': '#6b65ac',
    '하늘 멜빵': '#8ac8f6',
    '무지개 니트': '#ffd7bf',
    세일러복: '#5c90ca',
    '딸기 앞치마': '#f58994',
    '꿀벌 옷': '#ffc649',
    '민트 니트': '#7cc4ac',
  }
  return (
    <g stroke="#695253" strokeWidth="3.6">
      {item !== '나비넥타이' && <path d="M-30 166Q125 212 280 166V232H-30Z" fill={colors[item]} />}
      {item === '우주복' && (
        <>
          <path d="M72 185l8 37m97-37-9 37" stroke="#7681b7" strokeWidth="10" />
          <rect x="104" y="192" width="42" height="26" rx="6" fill="#6573ab" />
          <circle cx="115" cy="205" r="5" fill="#ff8791" stroke="none" />
          <path d="M127 202h10m-10 7h10" stroke="white" />
        </>
      )}
      {item === '은하 망토' && (
        <>
          <path d="M28 176Q125 217 222 176" fill="none" stroke="#ffe7a9" strokeWidth="6" />
          <Planet x={125} y={203} k={0.72} />
        </>
      )}
      {item === '하늘 멜빵' && (
        <>
          <path d="M61 184l25 35m103-35-25 35" stroke="#4a82bb" strokeWidth="12" />
          <Cloud x={125} y={204} k={0.8} />
          {[79, 171].map((x) => (
            <circle key={x} cx={x} cy="206" r="6" fill="#ffd171" />
          ))}
        </>
      )}
      {item === '무지개 니트' &&
        ['#ff939f', '#ffcf75', '#7fd3bc', '#89ace6'].map((color, i) => (
          <path
            key={color}
            d="M12 177Q125 217 238 177"
            transform={'translate(0 ' + i * 7 + ')'}
            stroke={color}
            strokeWidth="7"
            fill="none"
          />
        ))}
      {item === '세일러복' && <path d="M40 185Q125 200 212 185L142 213H107Z" fill="#fff8eb" />}
      {item === '나비넥타이' && (
        <path d="M12 190Q125 214 238 190" strokeWidth="7" stroke="#c76872" fill="none" />
      )}
      {['세일러복', '나비넥타이'].includes(item) && (
        <g fill="#f3677b" transform="translate(125 203) scale(.75)">
          <path d="M0 0Q-45-37-37 0Q-45 32 0 6Q45 32 37 0Q45-37 0 0Z" />
          <rect x="-10" y="-10" width="20" height="20" rx="7" />
        </g>
      )}
      {item === '민트 니트' && (
        <path
          d="M39 191l10 12 11-10 11 13 11-10 11 13 11-10 11 12 11-12 11 12 11-12 11 10 11-13 11 10 11-13 11 10 11-12"
          fill="none"
          stroke="#eaffdc"
          strokeWidth="6"
        />
      )}
      {item === '꿀벌 옷' && (
        <path d="M18 194Q125 220 232 194" stroke="#593e37" strokeWidth="10" fill="none" />
      )}
      {item === '딸기 앞치마' && (
        <>
          <path d="M81 188q44 6 88 0l-12 36H93Z" fill="#fff3e8" stroke="none" />
          <path d="M125 215q-25-20 0-19q25-1 0 19" stroke="none" fill="#ed5364" />
          <path d="M119 194l6 4 6-4" stroke="#699e6b" />
        </>
      )}
    </g>
  )
}
export function ExtraHat({ type }) {
  switch (type) {
    case '우주 안테나':
      return (
        <g fill="#9889dd">
          <path d="M72 72Q108 20 178 70Q138 42 72 72" />
          <path d="M126 53V26" />
          <circle cx="126" cy="20" r="14" fill="#ff867a" />
          <circle cx="121" cy="15" r="4" fill="white" stroke="none" />
          {[42, 206].map((x) => (
            <rect key={x} x={x - 12} y="81" width="24" height="43" rx="9" />
          ))}
        </g>
      )
    case '토성 모자':
      return <Planet x={123} y={45} k={1.95} />
    case '구름 왕관':
      return (
        <g>
          <path d="M96 47L82 14l27 12 16-21 14 21 28-12-12 35z" fill="#ffdb73" />
          <Cloud x={125} y={53} k={1.48} />
        </g>
      )
    case '비행 고글':
      return (
        <g fill="#a56b56">
          <path d="M42 91Q96 12 211 91L211 75Q111-3 42 76Z" />
          {[90, 160].map((x) => (
            <g key={x} transform={'translate(' + x + ' 57)'}>
              <rect x="-31" y="-19" width="62" height="39" rx="16" fill="#ffd785" />
              <rect x="-22" y="-12" width="44" height="25" rx="9" fill="#89cae7" />
              <path d="M-13 3l8-8M0 4l7-7" stroke="white" />
            </g>
          ))}
        </g>
      )
    case '토끼 귀':
      return (
        <g fill="#fff8ef">
          {[-1, 1].map((s) => (
            <g key={s} transform={'translate(' + (125 + s * 23) + ' 39) rotate(' + s * 15 + ')'}>
              <ellipse rx="16" ry="34" />
              <ellipse rx="8" ry="23" stroke="none" fill="#fbb3c2" />
            </g>
          ))}
          <path d="M68 75Q121 48 182 75Q185 54 124 48Q63 57 68 75Z" />
        </g>
      )
    case '곰돌이 귀':
      return (
        <g fill="#bc8062">
          {[63, 184].map((x) => (
            <g key={x}>
              <circle cx={x} cy="68" r="26" />
              <circle cx={x} cy="68" r="13" fill="#ffcf9e" />
            </g>
          ))}
          <path d="M45 94Q121 39 205 94Q147 16 45 94Z" />
        </g>
      )
    case '체리 리본':
      return (
        <g transform="translate(147 65) rotate(12)" fill="#fd8498">
          <path d="M0 1L-52 33L-43 5Q-68-55 0-9Q68-55 43 5L52 33Z" />
          <path d="M0 0Q-43-21-45 8Q-40 24 0 6Q40 24 45 8Q43-21 0 0" fill="#ffb6be" />
          <rect x="-13" y="-15" width="26" height="30" rx="9" />
        </g>
      )
    case '헤드폰':
      return (
        <g fill="#8185d0">
          <path d="M18 147C5 0 242 0 232 147H219C218 18 32 23 31 147Z" />
          {[21, 229].map((x) => (
            <g key={x}>
              <rect x={x - 16} y="120" width="32" height="49" rx="14" />
              <path d={'M' + (x - 6) + ' 145h12m-6-6v12'} stroke="white" />
            </g>
          ))}
        </g>
      )
    case '아기 오리':
      return (
        <g fill="#ffdc66">
          <path d="M95 66Q74 61 76 40L95 43Q93 10 126 11Q160 11 156 45L176 41Q171 69 145 66Z" />
          <circle cx="114" cy="33" r="3" />
          <circle cx="140" cy="33" r="3" />
          <ellipse cx="127" cy="43" rx="11" ry="6" fill="#fc9553" />
        </g>
      )
    case '별밤 모자':
      return (
        <g fill="#8582ce">
          <path d="M60 70Q112-40 203 48Q165 38 151 70Z" />
          <path d="M53 77Q105 53 159 73L163 53Q115 32 51 59Z" fill="#fffbec" />
          <circle cx="202" cy="50" r="14" fill="#fffde5" />
          <path
            d="M114 10l6 11 11 2-9 8 2 10-10-5-10 5 2-10-9-8 11-2Z"
            fill="#ffdc67"
            stroke="none"
          />
        </g>
      )
    default:
      return null
  }
}
