const preference = 'mongdol-game-vibration'
const patterns = {
  gem: [12, 28, 24],
  clock: 25,
  jump: 10,
  touchDown: 20,
  stunt: [18, 25, 34],
  flip: [48, 35, 68],
  place: 14,
  star: [14, 28, 20],
  line: [22, 30, 36],
  combo: [18, 24, 18, 24, 38],
  release: 9,
  land: 16,
  merge: 30,
  chain: [18, 26, 32],
  shake: [18, 36, 18, 36, 18],
}

// One controller per games screen, shared by both boards and the animation loop.
export function createHaptics(device = window) {
  const supported = typeof device.navigator?.vibrate === 'function'
  let enabled = supported
  try {
    enabled = supported && device.localStorage.getItem(preference) !== 'off'
  } catch {}
  let end = 0
  function stop() {
    if (end > performance.now()) {
      try {
        device.navigator.vibrate(0)
      } catch {}
    }
    end = 0
  }
  function pulse(event) {
    if (!enabled || device.document.hidden) return
    const pattern = patterns[event]
    const now = performance.now()
    // Multiple contacts can resolve in one burst. Let the current pulse finish.
    if (now < end) return
    try {
      if (device.navigator.vibrate(pattern)) {
        end = now + (Array.isArray(pattern) ? pattern.reduce((a, b) => a + b) : pattern)
      }
    } catch {}
  }
  return {
    supported,
    get enabled() {
      return enabled
    },
    toggle() {
      if (!supported) return false
      enabled = !enabled
      try {
        device.localStorage.setItem(preference, enabled ? 'on' : 'off')
      } catch {}
      if (enabled) pulse('place')
      else stop()
      return enabled
    },
    pulse,
    stop,
  }
}
