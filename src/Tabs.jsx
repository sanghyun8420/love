import React, { useState } from 'react'
import { Check } from 'lucide-react'
import { Stone, Jewel } from './Art'
import { SymbolIcon } from './Home'
import { prices, foods, hats, themes } from './model'

const groups = ['먹거리', '옷 · 소품', '집 꾸미기']
export function Shop({ me, change, notify, send, open, saving }) {
  const [category, set] = useState(0)
  async function choose(item, i) {
    if (!category) {
      if (me.gems < prices[i]) return open('gems')
      if (!(await send({ type: 'stock', item }))) return
      notify(item + ' 1개를 냉장고에 넣었어요.')
    } else {
      if (!(await change({ [category === 1 ? 'accessory' : 'theme']: item }))) return
      notify('하트 탭에 적용했어요.')
    }
  }
  return (
    <>
      <div className="title">
        <h1>몽돌 상점</h1>
        <button className="text" onClick={() => open('gems')}>
          <Jewel /> 보석하트 {me.gems}개
        </button>
      </div>
      <div className={'scene field t' + themes.indexOf(me.theme)}>
        <Stone {...me} />
      </div>
      <div className="switch">
        {groups.map((x, i) => (
          <button className={category === i ? 'active' : ''} key={x} onClick={() => set(i)}>
            {x}
          </button>
        ))}
      </div>
      <p>
        {
          [
            '보석하트로 음식을 사면 냉장고에 담겨요.',
            '원하는 소품을 눌러 바로 입혀 보세요.',
            '두 돌멩이가 지낼 곳을 골라 보세요.',
          ][category]
        }
      </p>
      <div className="grid shop">
        {[foods, hats, themes][category].map((item, i) => {
          const active = me.accessory === item || me.theme === item
          return (
            <button
              key={item}
              className={'tile ' + (active ? 'chosen' : '')}
              disabled={!!saving}
              onClick={() => choose(item, i)}
            >
              {category === 0 ? (
                <SymbolIcon value={item} />
              ) : category === 1 ? (
                <Stone color={me.color} accessory={item} />
              ) : (
                <div className={'sample field t' + i} />
              )}
              {item}
              {category === 0 ? (
                <>
                  <b className="price">
                    <Jewel />
                    {prices[i]}
                  </b>
                  <small>보유 {me.foods[i]}개</small>
                </>
              ) : (
                active && <Check size={15} />
              )}
            </button>
          )
        })}
      </div>
    </>
  )
}
