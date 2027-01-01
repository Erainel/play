// Notifications push (chargé par le service worker de l'app).
self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { data = { body: event.data && event.data.text() } }
  event.waitUntil(self.registration.showNotification(data.title || 'play', {
    body: data.body || '',
    icon: '/play/icons/icon-192.png',
    badge: '/play/icons/icon-192.png',
    tag: 'classement',
    renotify: true,
    data: { url: data.url || '/play/#/classement' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.url || '/play/', self.location.origin).href
  event.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const w of wins) {
      if (w.url.startsWith(self.location.origin + '/play/')) { await w.focus(); return w.navigate(url).catch(() => {}) }
    }
    return self.clients.openWindow(url)
  })())
})
