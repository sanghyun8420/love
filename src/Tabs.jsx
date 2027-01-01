import { foodGroups, menu } from './food.js'
import React, { useState } from 'react'
import {
  Check,
  Shirt,
  Sofa,
  Utensils,
  Package,
  ChevronRight,
  PaintRoller,
  Bath,
  CookingPot,
} from 'lucide-react'
import { Stone, Jewel } from './Art'
import { SymbolIcon } from './Home'
import { prices, foods } from './model'
import { clothes, furnishings, isOwned, rooms, roomSlot, interior } from './catalog'
import { Furniture } from './House'
import { RoomPreview, Swatch } from './Interior'

const groups = [
  ['음식', Utensils],
  ['옷', Shirt],
  ['가구', Sofa],
  ['꾸미기', PaintRoller],
]
function Price({ value }) {
  return (
    <b className="price">
      <Jewel />
      {value}
    </b>
  )
}
export function Shop({ db, me, notify, send, open, saving }) {
  const [category, set] = useState(0)
  const [foodType, chooseFood] = useState(0)
  const [collection, pickCollection] = useState('')
  const [mine, filter] = useState(false)
  const [room, setRoom] = useState('living')
  const decorating = category === 3
  const shared = category >= 2
  const stock = decorating
    ? interior.filter((record) => roomSlot(record, room))
    : shared
      ? furnishings
      : clothes
  const themeItems = stock.filter((record) => record[4] === collection)
  const sample = Object.fromEntries(
    themeItems
      .slice()
      .reverse()
      .map((record) => [roomSlot(record, room), record[0]]),
  )
  const visibleStock = collection ? themeItems : stock
  const owned = shared ? db.house.owned : (me.wardrobe ?? [])
  async function buyFood(item, i) {
    if (me.gems < prices[i])
      return notify('보석하트가 ' + (prices[i] - me.gems) + '개 더 필요해요.')
    if (await send({ type: 'stock', item, price: prices[i] }))
      notify(item + ' 1개를 냉장고에 넣었어요.')
  }
  return (
    <section className="storefront">
      <div className="title">
        <h1>몽돌 상점</h1>
        <button className="text" onClick={() => open('gems')}>
          <Jewel /> {me.gems}개 <ChevronRight size={15} />
        </button>
      </div>
      <div className="switch">
        {groups.map(([title, Icon], i) => (
          <button
            key={title}
            aria-pressed={category === i}
            className={category === i ? 'active' : ''}
            onClick={() => {
              set(i)
              if (i === 0) pickCollection('')
              filter(false)
            }}
          >
            <Icon size={17} />
            {title}
          </button>
        ))}
      </div>
      {category === 0 && (
        <div className="food-tabs" role="group" aria-label="음식 종류">
          {foodGroups.map((label, i) => (
            <button key={label} aria-pressed={foodType === i} onClick={() => chooseFood(i)}>
              {label}
            </button>
          ))}
        </div>
      )}
      {category !== 0 && (
        <div className="collection" role="group" aria-label="테마">
          {[
            ['', '전체'],
            ['space', '우주'],
            ['sky', '하늘'],
          ].map(([key, label]) => (
            <button
              key={key}
              aria-label={label}
              aria-pressed={collection === key}
              onClick={() => {
                pickCollection(key)
                filter(false)
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {shared ? (
        <>
          {decorating && (
            <div className="room-picker" role="group" aria-label="꾸밀 방">
              {Object.entries(rooms).map(([key, label]) => {
                const Icon = { living: Sofa, kitchen: CookingPot, bath: Bath }[key]
                return (
                  <button key={key} aria-pressed={room === key} onClick={() => setRoom(key)}>
                    <Icon size={16} />
                    {label}
                  </button>
                )
              })}
            </div>
          )}
          <RoomPreview
            placed={collection ? { ...db.house.placed, ...sample } : db.house.placed}
            room={decorating ? room : 'living'}
          />
        </>
      ) : category === 1 ? (
        <div className="fitting">
          <Stone {...me} {...sample} />
        </div>
      ) : null}
      <div className="store-note">
        <p>
          {collection
            ? '테마 미리보기 · 하나씩 골라 적용해요.'
            : [
                '음식을 누르면 보석하트로 사서 냉장고에 담아요.',
                '모자와 옷을 하나씩 골라 입혀요.',
                '한 번 사면 둘 다 배치할 수 있어요.',
                '벽지와 바닥은 한 번 사면 모든 방에서 써요.',
              ][category]}
        </p>
        {category !== 0 && (
          <button aria-pressed={mine} onClick={() => filter(!mine)}>
            <Package size={15} />
            보유만
          </button>
        )}
      </div>
      {mine && !visibleStock.some((record) => isOwned(record, owned)) && (
        <p className="center">이 테마에는 아직 보유한 물건이 없어요.</p>
      )}
      <div className="grid shop">
        {category === 0
          ? foods.map(
              (item, i) =>
                menu[i][2] === foodType && (
                  <button
                    key={item}
                    className="tile"
                    disabled={!!saving}
                    onClick={() => buyFood(item, i)}
                  >
                    <SymbolIcon value={item} />
                    {item}
                    <Price value={prices[i]} />
                    <small>보유 {me.foods[i]}개</small>
                  </button>
                ),
            )
          : visibleStock
              .filter((record) => !mine || isOwned(record, owned))
              .map((record, i, visible) => {
                const [name, kind, price] = record
                const slot = roomSlot(record, room)
                const group = (item) =>
                  item === 'wall' ? '벽지' : item === 'floor' ? '바닥' : rooms[room] + ' 소품'
                const heading = decorating && (!i || group(visible[i - 1][1]) !== group(kind))
                const active = (shared ? db.house.placed[slot] : (me[slot] ?? '기본 몸통')) === name
                const have = isOwned(record, owned)
                return (
                  <React.Fragment key={name}>
                    {heading && <h3 className="finish-heading">{group(kind)}</h3>}
                    <button
                      className={'tile' + (active ? ' chosen' : '')}
                      onClick={() =>
                        open('preview', { shared, record, room: decorating ? room : undefined })
                      }
                    >
                      {decorating ? (
                        <Swatch record={record} />
                      ) : shared ? (
                        <Furniture item={name} />
                      ) : (
                        <Stone color={me.color} {...{ [slot]: name }} />
                      )}
                      {name}
                      {!!record[4] && !have && (
                        <span className="new-stock" aria-hidden="true">
                          NEW
                        </span>
                      )}
                      {active && <Check size={15} />}
                      {have ? (
                        <small>
                          {active ? (shared ? '배치 중' : '착용 중') : price ? '보유 중' : '기본'}
                        </small>
                      ) : (
                        <Price value={price} />
                      )}
                    </button>
                  </React.Fragment>
                )
              })}
      </div>
    </section>
  )
}
export function Preview({ db, me, send, saving, draft, close, notify }) {
  const { shared, record, room } = draft
  const [name, , price] = record
  const slot = roomSlot(record, room)
  const have = isOwned(record, shared ? db.house.owned : (me.wardrobe ?? []))
  const active = (shared ? db.house.placed[slot] : (me[slot] ?? '기본 몸통')) === name
  const mode = have ? (active && shared ? 'remove' : 'equip') : 'buy'
  const short = !have && me.gems < price
  async function apply() {
    if (await send({ type: shared ? 'furnish' : 'dress', mode, item: name, price, room })) {
      close()
      notify(
        room
          ? rooms[room] + (mode === 'remove' ? ' 기본 디자인으로 돌아왔어요.' : '에 적용했어요.')
          : mode === 'remove'
            ? '가구를 보관했어요.'
            : shared
              ? '두 사람의 집에 놓았어요.'
              : '돌멩이에게 입혔어요.',
      )
    }
  }
  return (
    <div className="item-preview">
      <h2>{name}</h2>
      {shared ? (
        <RoomPreview room={room} placed={{ ...db.house.placed, [slot]: name }} />
      ) : (
        <div className="fitting">
          <Stone {...me} {...{ [slot]: name }} />
        </div>
      )}
      <p>
        {short
          ? '보석하트가 ' + (price - me.gems) + '개 더 필요해요.'
          : room
            ? active
              ? rooms[room] + '에 적용 중이에요. 기본으로 바꿔도 보유한 디자인은 남아요.'
              : '둘이 쓰는 ' + rooms[room] + '에 적용해요. 다른 방은 그대로예요.'
            : shared
              ? active
                ? '보관한 가구는 언제든 다시 꺼낼 수 있어요.'
                : db.house.placed[slot]
                  ? '지금 놓인 ' + db.house.placed[slot] + ' 대신 배치해요. 기존 가구는 보관돼요.'
                  : '구매하면 두 사람의 집에 바로 배치돼요.'
              : '나머지 소품은 그대로 유지돼요.'}
      </p>
      {active && !shared ? (
        <button className="secondary" onClick={close}>
          착용 중 · 닫기
        </button>
      ) : (
        <button className="primary" disabled={!!saving || short} onClick={apply}>
          {!have && <Price value={price} />}
          {room
            ? mode === 'remove'
              ? '기본으로 되돌리기'
              : (have ? '' : '구매하고 ') + '적용하기'
            : mode === 'remove'
              ? '보관하기'
              : (have ? '' : '구매하고 ') + (shared ? '배치하기' : '입히기')}
        </button>
      )}
    </div>
  )
}
