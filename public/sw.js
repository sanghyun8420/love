self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  const care = event.data?.text() === 'care'
  event.waitUntil(
    self.registration.showNotification(care ? '돌멩이가 기다려요' : '짝꿍이 소환했어요!', {
      body: care
        ? '짝꿍 돌멩이에게 식사나 샤워가 필요해요.'
        : '두 돌멩이가 기다리고 있어요. 하트 탭에서 만나요.',
      icon: '/icon-192.png',
      tag: care ? 'mongdol-care' : 'mongdol-summon',
      renotify: true,
    }),
  )
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const app = windows.find((w) => new URL(w.url).origin === self.location.origin)
      if (!app) return self.clients.openWindow('/')
      return app.focus()
    })(),
  )
})
