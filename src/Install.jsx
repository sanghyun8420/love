import React, { useEffect, useRef, useState } from 'react'
import { Download, Share, EllipsisVertical, Smartphone } from 'lucide-react'

const offered = 'mongdol-install-offered'
const installed = 'mongdol-installed'
let promptEvent = null
const appMode = window.matchMedia(
  '(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)',
)

function remembered(storage, key) {
  try {
    return window[storage].getItem(key) === 'yes'
  } catch {
    return false
  }
}
function remember(storage, key, yes = true) {
  try {
    if (yes) window[storage].setItem(key, 'yes')
    else window[storage].removeItem(key)
  } catch {
    /* Browsers can block storage in private mode. */
  }
}
export function startLogin() {
  remember('sessionStorage', offered, false)
}
function runningAsApp() {
  return appMode.matches || navigator.standalone === true
}
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  promptEvent = event
  remember('localStorage', installed, false)
})
window.addEventListener('appinstalled', () => {
  promptEvent = null
  remember('localStorage', installed)
})

function Steps() {
  const ios =
    /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const android = /Android/i.test(navigator.userAgent)
  if (ios)
    return (
      <>
        <h3>
          <Share size={20} /> iPhone · Safari
        </h3>
        <p>
          Safari에서 공유 버튼을 누른 뒤 <b>홈 화면에 추가</b>를 선택하고 <b>추가</b>를 눌러 주세요.
        </p>
        <p>메뉴에 없다면 공유 목록 아래의 ‘동작 편집’을 확인해 주세요.</p>
      </>
    )
  if (android)
    return (
      <>
        <h3>
          <EllipsisVertical size={20} /> Android · Chrome
        </h3>
        <p>
          Chrome 오른쪽 위 메뉴에서 <b>홈 화면에 추가</b>를 누르고 <b>설치</b> 또는{' '}
          <b>바로가기 만들기</b>를 선택해 주세요.
        </p>
      </>
    )
  return (
    <>
      <h3>
        <Download size={20} /> 컴퓨터
      </h3>
      <p>Chrome이나 Edge에서 주소창의 설치 아이콘 또는 브라우저 메뉴의 앱 설치를 선택해 주세요.</p>
      <h3>
        <Smartphone size={20} /> 휴대폰
      </h3>
      <p>
        아이폰은 Safari의 공유 버튼, 안드로이드는 Chrome의 메뉴에서 <b>홈 화면에 추가</b>를 선택해
        주세요.
      </p>
    </>
  )
}

export function Install({ offer = false, close }) {
  const [tips, setTips] = useState(!offer && !promptEvent)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(runningAsApp)
  useEffect(() => {
    function finish() {
      if (offer) close()
      else setDone(true)
    }
    window.addEventListener('appinstalled', finish)
    return () => window.removeEventListener('appinstalled', finish)
  }, [offer, close])
  async function add() {
    const event = promptEvent
    if (!event) {
      setTips(true)
      return
    }
    promptEvent = null
    setBusy(true)
    try {
      const result = await event.prompt()
      const choice = result || (await event.userChoice)
      if (choice?.outcome === 'accepted') {
        remember('localStorage', installed)
        if (offer) close()
        else setDone(true)
      } else if (offer) close()
      else setTips(true)
    } catch {
      setTips(true)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="install-panel">
      <img src="/icon-192.png" width="74" height="74" alt="" />
      <h2 id="install-heading">
        {done
          ? '홈 화면에 추가했어요'
          : tips
            ? '홈 화면에 추가하는 방법'
            : '배경화면에 추가할까요?'}
      </h2>
      {done ? (
        <p>이제 몽돌 아이콘을 눌러 바로 열 수 있어요.</p>
      ) : tips ? (
        <Steps />
      ) : (
        <p>홈 화면에서 몽돌을 한 번에 열 수 있어요.</p>
      )}
      {tips || done ? (
        <button className="primary" onClick={close}>
          확인
        </button>
      ) : (
        <>
          <button className="primary" onClick={add} disabled={busy}>
            <Download size={20} />
            추가하기
          </button>
          <button className="later" onClick={close}>
            나중에
          </button>
        </>
      )}
    </div>
  )
}

export function InstallOffer() {
  const dialog = useRef()
  const [show, setShow] = useState(
    () =>
      !runningAsApp() &&
      !remembered('localStorage', installed) &&
      !remembered('sessionStorage', offered),
  )
  useEffect(() => {
    if (!show) return
    const el = dialog.current
    el.showModal()
    remember('sessionStorage', offered)
    return () => el.close()
  }, [show])
  if (!show) return null
  const close = () => setShow(false)
  return (
    <dialog
      ref={dialog}
      aria-labelledby="install-heading"
      onCancel={close}
      onClick={(event) => {
        if (event.target === dialog.current) close()
      }}
    >
      <div className="sheet">
        <Install offer close={close} />
      </div>
    </dialog>
  )
}
