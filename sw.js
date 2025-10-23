// Nombre de la versión del caché
const CACHE_NAME = "pwa-tareas-v1";

// Archivos que se almacenarán en caché para funcionamiento offline
const urlsToCache = [
  "/",
  "/index.html",
  "/login.html",
  "/registro.html",
  "/app.html",
  "/css/styles.css",
  "/js/app.js",
  "/js/auth.js",
  "/icons/192.png",
  "/icons/512.png",
];

// INSTALACIÓN: Se ejecuta cuando el SW se instala por primera vez
self.addEventListener("install", (event) => {
  console.log("🔧 Service Worker: Instalando...");

  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        console.log("📦 Service Worker: Archivos almacenados en caché");
        return cache.addAll(urlsToCache);
      })
      .then(() => {
        // Forzar que el nuevo SW tome el control inmediatamente
        return self.skipWaiting();
      })
  );
});

// ACTIVACIÓN: Se ejecuta cuando el SW se activa
self.addEventListener("activate", (event) => {
  console.log("✅ Service Worker: Activado");

  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            // Eliminar cachés antiguos
            if (cacheName !== CACHE_NAME) {
              console.log(
                "🗑️ Service Worker: Eliminando caché antiguo:",
                cacheName
              );
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        // Tomar control de todas las páginas inmediatamente
        return self.clients.claim();
      })
  );
});

// FETCH: Intercepta todas las peticiones de red
self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches
      .match(event.request)
      .then((response) => {
        // Si está en caché, devolver la versión cacheada
        if (response) {
          console.log("📂 Desde caché:", event.request.url);
          return response;
        }

        // Si no está en caché, hacer petición a la red
        console.log("🌐 Desde red:", event.request.url);
        return fetch(event.request).then((response) => {
          // Cachear las nuevas respuestas (opcional)
          if (
            !response ||
            response.status !== 200 ||
            response.type !== "basic"
          ) {
            return response;
          }

          const responseToCache = response.clone();

          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });

          return response;
        });
      })
      .catch(() => {
        // Si falla la red y no está en caché, mostrar página offline
        return caches.match("/index.html");
      })
  );
});

// PUSH NOTIFICATIONS (opcional para futuras funcionalidades)
self.addEventListener("push", (event) => {
  const options = {
    body: event.data ? event.data.text() : "Nueva notificación",
    icon: "/icons/192.png",
    badge: "/icons/192.png",
    vibrate: [100, 50, 100],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1,
    },
  };

  event.waitUntil(
    self.registration.showNotification("Gestor de Tareas", options)
  );
});

// Click en notificación
self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  event.waitUntil(clients.openWindow("/"));
});
