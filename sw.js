// Service Worker untuk notifikasi Android

// Buat channel prioritas tinggi saat SW aktif (Android 8+)
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Cek dukungan NotificationChannel (Chrome Android)
    if (self.registration.notifications && 'NotificationChannel' in self) {
      try {
        const high = new NotificationChannel(
          'notif-penting',
          'Notifikasi Penting',
          { importance: NotificationChannel.IMPORTANCE_HIGH }
        );
        const normal = new NotificationChannel(
          'notif-biasa',
          'Notifikasi Biasa',
          { importance: NotificationChannel.IMPORTANCE_DEFAULT }
        );
        await self.registration.notifications.createNotificationChannel(high);
        await self.registration.notifications.createNotificationChannel(normal);
      } catch (e) {
        // Abaikan jika tidak didukung
        console.warn('Channel gagal:', e);
      }
    }
    await self.clients.claim();
  })());
});

// Klik notifikasi → buka/fokus tab
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/';
  event.waitUntil((async () => {
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url === url && 'focus' in c) return c.focus();
    }
    if (clients.openWindow) return clients.openWindow(url);
  })());
});

// (Opsional) Push dari server
self.addEventListener('push', (event) => {
  let payload = { title: 'Notifikasi', body: '', url: '/' };
  try { payload = { ...payload, ...event.data.json() }; } catch (e) {}
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: payload.icon,
      data: { url: payload.url },
      priority: 'high',
      channelId: 'notif-penting'
    })
  );
});